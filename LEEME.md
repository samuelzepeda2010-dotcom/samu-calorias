# Samu Calorías — cómo publicarla como app propia

Con estos pasos tu app queda en un link tuyo, por ejemplo `samu-calorias.vercel.app`. Cualquiera puede abrirla sin cuenta de Claude e instalarla en su teléfono. Hazlo desde una computadora; toma unos 15 minutos.

## Archivos

- `index.html` — la app completa
- `api/analizar.js` — la parte del servidor que manda la foto a la IA
- `manifest.json`, `icon-192.png`, `icon-512.png` — para que se instale como app con su ícono

## 1. Saca tu clave de IA gratis (Gemini)

1. Entra a https://aistudio.google.com con una cuenta de Google.
2. Toca **Get API key** → **Create API key**.
3. Copia la clave y guárdala. **No la compartas ni la pegues en el código.**

El nivel gratuito tiene límites de fotos por minuto y por día, y no te cobra mientras no conectes una tarjeta. En el nivel gratuito, Google puede usar las fotos para mejorar sus productos.

## 2. Sube los archivos a GitHub

1. Crea una cuenta en https://github.com.
2. Toca **New repository**, ponle `samu-calorias` y créalo.
3. Toca **uploading an existing file** y arrastra todos los archivos de esta carpeta, incluida la carpeta `api`.
4. Toca **Commit changes**.

## 3. Publícala en Vercel

1. Entra a https://vercel.com y regístrate con tu cuenta de GitHub (el plan Hobby es gratis).
2. Toca **Add New → Project**, elige `samu-calorias` y toca **Import**.
3. Abre **Environment Variables** y agrega:
   - Name: `GEMINI_API_KEY`
   - Value: la clave del paso 1
4. Toca **Deploy**. En un minuto te da tu link.

## 4. Instálala en el teléfono

- **iPhone:** abre el link en Safari → botón Compartir → **Agregar a pantalla de inicio**.
- **Android:** abre el link en Chrome → menú ⋮ → **Instalar app** o **Agregar a pantalla principal**.

## Bueno saber

- Los datos de cada persona (perfil, comidas, historial) se guardan solo en su teléfono. Si borra los datos del navegador, se pierden.
- Si un día prefieres usar Claude en vez de Gemini, quita `GEMINI_API_KEY` y agrega `ANTHROPIC_API_KEY` con una clave de https://console.anthropic.com. La API de Claude se paga aparte, no viene en el plan Pro.
- Si Google cambia el nombre de su modelo y las fotos dejan de funcionar, agrega la variable `GEMINI_MODEL` con el nombre nuevo (lo ves en AI Studio).
- Las calorías son estimaciones. No es consejo médico.
