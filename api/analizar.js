// Samu Calorías — función del servidor que analiza la foto con IA.
// Vercel la publica sola en /api/analizar. La clave de la IA vive en las
// variables de entorno de Vercel, nunca en el código ni en el teléfono.
//
// Usa Gemini si existe GEMINI_API_KEY (tiene nivel gratuito).
// Si no, usa Claude si existe ANTHROPIC_API_KEY (de pago).

const PROMPT = `Eres un nutriólogo. Mira la foto de comida y estima su contenido nutricional para la porción que se ve. Responde SOLO con JSON válido, en español, con esta forma: {"nombre":"nombre corto del platillo","items":[{"nombre":"ingrediente","porcion":"ej. 1 taza / 120 g","kcal":0}],"kcal":0,"proteina_g":0,"carbos_g":0,"grasa_g":0,"fibra_g":0,"azucar_g":0,"grasas_saludables":false,"ultraprocesado":false,"nota":"un consejo breve y amable"}. grasas_saludables es true si la grasa viene sobre todo de aguacate, nueces, semillas, aceite de oliva o pescado. Si no es comida, responde {"nombre":"","kcal":0,"items":[]}.`;

function sacarJSON(texto) {
  const a = texto.indexOf("{"), b = texto.lastIndexOf("}");
  if (a < 0 || b < a) throw new Error("La IA no devolvió JSON");
  return JSON.parse(texto.slice(a, b + 1));
}

async function conGemini(imagen) {
  // Si un modelo está saturado (503) o no existe, prueba el siguiente.
  const modelos = [process.env.GEMINI_MODEL, "gemini-flash-lite-latest", "gemini-flash-latest", "gemini-2.5-flash-lite"].filter(Boolean);
  let ultimo = "";
  for (const modelo of modelos) {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 20000);
    try {
      const r = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${modelo}:generateContent`,
        {
          method: "POST",
          signal: ctrl.signal,
          headers: { "Content-Type": "application/json", "x-goog-api-key": process.env.GEMINI_API_KEY },
          body: JSON.stringify({
            contents: [{ parts: [{ text: PROMPT }, { inline_data: { mime_type: "image/jpeg", data: imagen } }] }],
            generationConfig: { responseMimeType: "application/json", temperature: 0.2 },
          }),
        }
      );
      if (r.ok) {
        const j = await r.json();
        const texto = j?.candidates?.[0]?.content?.parts?.map(p => p.text || "").join("") || "";
        return sacarJSON(texto);
      }
      ultimo = modelo + " " + r.status + ": " + (await r.text()).slice(0, 200);
      console.error(ultimo);
      if (r.status === 400 || r.status === 401 || r.status === 403) break;
    } catch (e) {
      ultimo = modelo + ": " + e.message;
      console.error(ultimo);
    } finally {
      clearTimeout(t);
    }
  }
  const e = new Error("Gemini no respondió. " + ultimo);
  if (ultimo.includes(" 429")) e.status = 429;
  throw e;
}

async function conClaude(imagen) {
  const r = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": process.env.ANTHROPIC_API_KEY,
      "anthropic-version": "2023-06-01",
    },
    body: JSON.stringify({
      model: process.env.CLAUDE_MODEL || "claude-haiku-5-5",
      max_tokens: 800,
      messages: [{
        role: "user",
        content: [
          { type: "image", source: { type: "base64", media_type: "image/jpeg", data: imagen } },
          { type: "text", text: PROMPT },
        ],
      }],
    }),
  });
  if (r.status === 429) { const e = new Error("límite"); e.status = 429; throw e; }
  if (!r.ok) throw new Error("Claude " + r.status + ": " + (await r.text()).slice(0, 300));
  const j = await r.json();
  return sacarJSON((j.content || []).map(c => c.text || "").join(""));
}

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "Usa POST" });
  const imagen = req.body && req.body.imagen;
  if (typeof imagen !== "string" || imagen.length < 100 || imagen.length > 3_000_000) {
    return res.status(400).json({ error: "Falta la imagen o es muy grande" });
  }
  try {
    let datos;
    if (process.env.GEMINI_API_KEY) datos = await conGemini(imagen);
    else if (process.env.ANTHROPIC_API_KEY) datos = await conClaude(imagen);
    else return res.status(500).json({ error: "Falta configurar GEMINI_API_KEY en Vercel" });
    return res.status(200).json(datos);
  } catch (e) {
    console.error(e);
    return res.status(e.status === 429 ? 429 : 502).json({ error: "No se pudo analizar la foto" });
  }
}
