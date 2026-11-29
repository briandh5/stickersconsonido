// Fuentes de imagen (video, GIF, ejemplos animados) y el dibujo del sticker a 512 × 512.
export const S = 512
const FUENTE = '"Bricolage Grotesque", system-ui, sans-serif'

function corazon(g, cx, cy, s) {
  g.beginPath()
  g.moveTo(cx, cy + s * 0.62)
  g.bezierCurveTo(cx - s * 1.15, cy - s * 0.05, cx - s * 0.62, cy - s * 0.95, cx, cy - s * 0.38)
  g.bezierCurveTo(cx + s * 0.62, cy - s * 0.95, cx + s * 1.15, cy - s * 0.05, cx, cy + s * 0.62)
  g.closePath()
}

export const DEMOS = [
  {
    id: 'jaja', nombre: 'HAHAHA', sonido: 'badum', color: '#FFC93C',
    dibujar(g, t) {
      g.fillStyle = '#FFC93C'; g.fillRect(0, 0, S, S)
      g.fillStyle = '#FFB000'
      for (let i = 0; i < 9; i++) { g.beginPath(); g.arc((i * 97 + t * 40) % (S + 80) - 40, 70 + ((i * 53) % 380), 18 + (i % 3) * 10, 0, 7); g.fill() }
      g.font = `800 112px ${FUENTE}`; g.textAlign = 'center'; g.textBaseline = 'middle'
      ;['H', 'A', 'H', 'A', 'H', 'A'].forEach((l, i) => {
        const fila = i < 3 ? 0 : 1, col = i % 3
        g.save(); g.translate(126 + col * 130, 190 + fila * 150 + Math.sin(t * 11 + i * 0.9) * 26)
        g.rotate(Math.sin(t * 8 + i) * 0.16)
        g.lineWidth = 16; g.lineJoin = 'round'; g.strokeStyle = '#fff'; g.strokeText(l, 0, 0)
        g.fillStyle = i % 2 ? '#FF4F2B' : '#1B1A3A'; g.fillText(l, 0, 0); g.restore()
      })
    },
  },
  {
    id: 'bocina', nombre: 'Air horn', sonido: 'bocina', color: '#3A4BFF',
    dibujar(g, t) {
      g.fillStyle = '#3A4BFF'; g.fillRect(0, 0, S, S)
      const tiembla = Math.sin(t * 70) * 3
      g.save(); g.translate(220 + tiembla, 280); g.rotate(-0.32)
      g.strokeStyle = '#fff'; g.lineCap = 'round'
      for (let k = 0; k < 3; k++) {
        const fase = (t * 1.4 + k / 3) % 1
        g.globalAlpha = 1 - fase; g.lineWidth = 16
        g.beginPath(); g.arc(120, 0, 50 + fase * 170, -0.7, 0.7); g.stroke()
      }
      g.globalAlpha = 1
      g.fillStyle = '#FF4F2B'; g.beginPath(); g.roundRect(-170, -62, 120, 124, 28); g.fill()
      g.fillStyle = '#fff'; g.fillRect(-150, -62, 18, 124)
      g.fillStyle = '#FFC93C'; g.beginPath(); g.moveTo(-56, -26); g.lineTo(110, -92); g.lineTo(110, 92); g.lineTo(-56, 26); g.closePath(); g.fill()
      g.fillStyle = '#fff'; g.beginPath(); g.ellipse(110, 0, 18, 92, 0, 0, 7); g.fill()
      g.restore()
    },
  },
  {
    id: 'latido', nombre: 'Heartbeat', sonido: 'latido', color: '#FF4F2B',
    dibujar(g, t) {
      g.fillStyle = '#FF4F2B'; g.fillRect(0, 0, S, S)
      const tt = t % 0.9, pulso = Math.max(Math.exp(-tt * 14), tt > 0.22 ? Math.exp(-(tt - 0.22) * 14) * 0.7 : 0)
      g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 10; g.lineCap = 'round'
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2, r1 = 175 + pulso * 20, r2 = r1 + 30 + pulso * 40
        g.beginPath(); g.moveTo(256 + Math.cos(a) * r1, 256 + Math.sin(a) * r1); g.lineTo(256 + Math.cos(a) * r2, 256 + Math.sin(a) * r2); g.stroke()
      }
      corazon(g, 256, 262, 150 * (1 + pulso * 0.18)); g.fillStyle = '#fff'; g.fill()
      corazon(g, 256, 262, 112 * (1 + pulso * 0.18)); g.fillStyle = '#1B1A3A'; g.fill()
    },
  },
]

export function fuenteDemo(demo) {
  const c = document.createElement('canvas'); c.width = c.height = S
  const g = c.getContext('2d')
  return { kind: 'demo', id: demo.id, nombre: `Example · ${demo.nombre}`, w: S, h: S, duration: Infinity, frame(t) { g.save(); demo.dibujar(g, t); g.restore(); return c } }
}

export async function fuenteVideo(url, { nombre, cors } = {}) {
  const v = document.createElement('video')
  v.playsInline = true; v.muted = true; v.preload = 'auto'; v.setAttribute('playsinline', '')
  if (cors) v.crossOrigin = 'anonymous'
  await new Promise((res, rej) => {
    v.onloadeddata = res
    v.onerror = () => rej(new Error('Couldn’t open that video. Try an MP4 or MOV from your gallery.'))
    v.src = url; v.load()
  })
  let dur = v.duration
  if (!isFinite(dur)) { v.currentTime = 1e7; await new Promise((r) => (v.onseeked = r)); dur = v.duration; v.currentTime = 0 }
  return { kind: 'video', nombre, w: v.videoWidth, h: v.videoHeight, duration: isFinite(dur) ? dur : 10, el: v, frame() { return v } }
}

export async function fuenteImagen(file) {
  if ('ImageDecoder' in window && file.type === 'image/gif') {
    try {
      const dec = new window.ImageDecoder({ data: await file.arrayBuffer(), type: file.type })
      await dec.tracks.ready
      const n = Math.min(dec.tracks.selectedTrack.frameCount, 300)
      const cuadros = []; let t = 0
      for (let i = 0; i < n; i++) {
        const { image } = await dec.decode({ frameIndex: i })
        const d = (image.duration || 100000) / 1e6
        cuadros.push({ t, bmp: await createImageBitmap(image) }); image.close()
        t += d < 0.02 ? 0.1 : d
      }
      return {
        kind: 'gif', nombre: file.name, w: cuadros[0].bmp.width, h: cuadros[0].bmp.height, duration: t,
        frame(time) { const x = ((time % t) + t) % t; let f = cuadros[0]; for (const c of cuadros) { if (c.t <= x) f = c; else break } return f.bmp },
      }
    } catch { /* cae a la imagen simple */ }
  }
  const img = new Image(); img.src = URL.createObjectURL(file); await img.decode()
  img.style.cssText = 'position:fixed;left:-9999px;top:0;width:2px;height:2px;opacity:.01;pointer-events:none'
  document.body.appendChild(img)
  return { kind: 'gif', nombre: file.name, w: img.naturalWidth, h: img.naturalHeight, duration: Infinity, frame() { return img } }
}

export function dibujarSticker(g, src, srcTime, st) {
  g.clearRect(0, 0, S, S)
  g.fillStyle = st.fondo; g.fillRect(0, 0, S, S)
  const pad = st.forma === 'cuadro' ? 0 : 30
  const borde = st.borde && st.forma !== 'cuadro' ? 14 : 0
  const forma = (inset) => {
    const w = S - 2 * inset
    g.beginPath()
    if (st.forma === 'circulo') g.arc(S / 2, S / 2, w / 2, 0, Math.PI * 2)
    else if (st.forma === 'redondo' && g.roundRect) g.roundRect(inset, inset, w, w, w * 0.17)
    else g.rect(inset, inset, w, w)
  }
  if (borde) { g.save(); g.shadowColor = 'rgba(20,20,60,.25)'; g.shadowBlur = 18; g.shadowOffsetY = 6; forma(pad); g.fillStyle = '#fff'; g.fill(); g.restore() }
  g.save(); forma(pad + borde); g.clip()
  const img = src?.frame(srcTime)
  if (img && src.w) {
    const caja = S - 2 * (pad + borde)
    const k = Math.max(caja / src.w, caja / src.h) * st.zoom
    const dw = src.w * k, dh = src.h * k
    g.drawImage(img, S / 2 - dw / 2 + st.panX * ((dw - caja) / 2), S / 2 - dh / 2 + st.panY * ((dh - caja) / 2), dw, dh)
  } else { g.fillStyle = '#D3D6F3'; g.fillRect(0, 0, S, S) }
  g.restore()
  if (st.texto.trim()) {
    const txt = st.texto.trim().toUpperCase()
    let size = 78
    g.font = `800 ${size}px ${FUENTE}`
    while (g.measureText(txt).width > S - 100 && size > 28) { size -= 4; g.font = `800 ${size}px ${FUENTE}` }
    const margen = pad + borde + 18
    const y = st.textoPos === 'arriba' ? margen + size * 0.82 : S - margen - size * 0.12
    g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.lineJoin = 'round'
    g.lineWidth = size * 0.22; g.strokeStyle = st.textoColor === '#1B1A3A' ? '#fff' : '#1B1A3A'
    g.strokeText(txt, S / 2, y); g.fillStyle = st.textoColor; g.fillText(txt, S / 2, y)
  }
}

const GIPHY_KEY = import.meta.env.VITE_GIPHY_KEY || ''
export const hayGiphy = !!GIPHY_KEY

export async function buscarGifs(q) {
  if (!GIPHY_KEY) throw new Error('sin-llave')
  const base = q.trim()
    ? `https://api.giphy.com/v1/gifs/search?q=${encodeURIComponent(q)}&lang=en&`
    : 'https://api.giphy.com/v1/gifs/trending?'
  const r = await fetch(`${base}api_key=${GIPHY_KEY}&limit=24&rating=pg-13`)
  if (!r.ok) throw new Error('GIPHY didn’t respond')
  const j = await r.json()
  return j.data.map((d) => ({
    id: d.id, titulo: d.title || 'GIF',
    thumb: d.images.fixed_width_small?.url || d.images.fixed_width?.url,
    mp4: d.images.original?.mp4 || d.images.fixed_height?.mp4,
  })).filter((d) => d.mp4)
}
