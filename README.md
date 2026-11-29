# Bocina

App del reto [101 great ideas](https://github.com/briandh5/101greatideas). Interfaz mobile-first para crear **stickers con sonido para WhatsApp**: eliges un video tuyo (grabado al momento o de la galería) o un GIF de GIPHY, le pones un MP3 de tu celular, lo recortas, le das forma y lo exportas listo para WhatsApp.

## Qué hace

- **Imagen:** grabar video con la cámara, elegir video/GIF de la galería, buscar en GIPHY o usar 3 ejemplos animados. Recorte arrastrable sobre la línea de tiempo y duración de 1 a 10 s.
- **Sonido:** subir MP3/M4A/WAV, elegir el tramo exacto sobre la forma de onda, volumen, mezclar con el audio original del video. Incluye 4 sonidos sintetizados con Web Audio.
- **Estilo:** cuadro, redondeado o círculo, borde blanco troquelado, fondo, zoom, encuadre arrastrando y texto con contorno.
- **Exportar:** graba el canvas 512 × 512 + audio en tiempo real con MediaRecorder (MP4 H.264/AAC cuando el navegador lo soporta, WebM si no), y además entrega el audio mezclado en WAV. Compartir con la hoja nativa (Web Share API) o descargar.

## Por qué se exporta como video

WhatsApp no permite que una web instale stickers directo. Los stickers con sonido se crean dentro de WhatsApp (Stickers → Crear → elegir un video → botón de audio → “Con sonido”). Bocina prepara ese video ya recortado, cuadrado y con su audio, y el WAV por si el editor de WhatsApp pide el sonido aparte.

## Correr

```bash
npm install
cp .env.example .env   # pon tu llave de GIPHY (developers.giphy.com)
npm run dev
npm run build          # Vercel la detecta como Vite
npm run artifact       # un solo HTML para vista previa
```

Variables: `VITE_GIPHY_KEY` (opcional; sin ella la búsqueda de GIFs muestra un aviso).

Stack: React 19 · Vite · Tailwind CSS · Framer Motion · Web Audio · MediaRecorder. Código en `src/Bocina.jsx`, `src/media.js` y `src/audio.js`.
