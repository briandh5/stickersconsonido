// Motor de audio: contexto compartido, sonidos de ejemplo sintetizados, mezcla y WAV.
let _ctx
export const getCtx = () => (_ctx ||= new (window.AudioContext || window.webkitAudioContext)())

function ruido(oc, dur) {
  const b = oc.createBuffer(1, Math.ceil(oc.sampleRate * dur), oc.sampleRate)
  const d = b.getChannelData(0)
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
  return b
}

async function sintetizar(dur, armar) {
  const sr = 44100
  const oc = new OfflineAudioContext(1, Math.ceil(sr * dur), sr)
  armar(oc)
  return oc.startRendering()
}

export const SONIDOS = [
  {
    id: 'bocina', nombre: 'Stadium air horn', dur: 1.6,
    armar(oc) {
      const out = oc.createGain(); out.gain.value = 0
      const lp = oc.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2800
      out.connect(lp); lp.connect(oc.destination)
      ;[311, 415, 466].forEach((f) => {
        const o = oc.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f
        const g = oc.createGain(); g.gain.value = 0.17
        o.connect(g); g.connect(out); o.start(0); o.stop(1.6)
      })
      ;[[0, 0.16], [0.24, 0.4], [0.5, 1.45]].forEach(([a, b]) => {
        out.gain.setValueAtTime(0, a); out.gain.linearRampToValueAtTime(1, a + 0.02)
        out.gain.setValueAtTime(1, b - 0.03); out.gain.linearRampToValueAtTime(0, b)
      })
    },
  },
  {
    id: 'badum', nombre: 'Ba-dum tss', dur: 1.9,
    armar(oc) {
      const tom = (t, f) => {
        const o = oc.createOscillator(); o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * 0.5, t + 0.25)
        const g = oc.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.9, t + 0.005); g.gain.exponentialRampToValueAtTime(0.001, t + 0.3)
        o.connect(g); g.connect(oc.destination); o.start(t); o.stop(t + 0.32)
      }
      tom(0, 220); tom(0.2, 160)
      const n = oc.createBufferSource(); n.buffer = ruido(oc, 1.4)
      const hp = oc.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 5000
      const g = oc.createGain(); g.gain.setValueAtTime(0.0001, 0.45); g.gain.exponentialRampToValueAtTime(0.55, 0.46); g.gain.exponentialRampToValueAtTime(0.001, 1.85)
      n.connect(hp); hp.connect(g); g.connect(oc.destination); n.start(0.45)
    },
  },
  {
    id: 'boing', nombre: 'Boing', dur: 0.9,
    armar(oc) {
      const o = oc.createOscillator(); o.frequency.setValueAtTime(140, 0); o.frequency.exponentialRampToValueAtTime(520, 0.7)
      const lfo = oc.createOscillator(); lfo.frequency.value = 14
      const lg = oc.createGain(); lg.gain.value = 60; lfo.connect(lg); lg.connect(o.frequency)
      const g = oc.createGain(); g.gain.setValueAtTime(0.7, 0); g.gain.exponentialRampToValueAtTime(0.001, 0.85)
      o.connect(g); g.connect(oc.destination); o.start(0); lfo.start(0); o.stop(0.9); lfo.stop(0.9)
    },
  },
  {
    id: 'latido', nombre: 'Heartbeat', dur: 1.8,
    armar(oc) {
      ;[0, 0.22, 0.9, 1.12].forEach((t, i) => {
        const o = oc.createOscillator(); o.frequency.setValueAtTime(75, t); o.frequency.exponentialRampToValueAtTime(40, t + 0.16)
        const g = oc.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(i % 2 ? 0.6 : 0.95, t + 0.01); g.gain.exponentialRampToValueAtTime(0.001, t + 0.2)
        o.connect(g); g.connect(oc.destination); o.start(t); o.stop(t + 0.22)
      })
    },
  },
]

const cache = {}
export async function sonidoEjemplo(id) {
  const s = SONIDOS.find((x) => x.id === id)
  return (cache[id] ||= sintetizar(s.dur, s.armar))
}

// Conecta el audio original del clip y el audio elegido a uno o varios destinos.
export function conectar(ctx, destinos, s, at) {
  const nodos = []
  const sumar = (buf, offset, vol) => {
    if (!buf || vol <= 0 || offset >= buf.duration) return
    const n = ctx.createBufferSource(); n.buffer = buf
    const g = ctx.createGain(); const fin = at + s.len
    g.gain.setValueAtTime(vol, at); g.gain.setValueAtTime(vol, Math.max(at, fin - 0.06)); g.gain.linearRampToValueAtTime(0, fin)
    n.connect(g); destinos.forEach((d) => g.connect(d))
    n.start(at, offset, s.len); nodos.push(n)
  }
  sumar(s.origBuf, s.src?.kind === 'video' ? s.trim : 0, s.volOrig)
  sumar(s.audio?.buf, s.audioStart, s.volAudio)
  return nodos
}

export async function mezclarWav(s) {
  const sr = 44100
  const oc = new OfflineAudioContext(2, Math.ceil(sr * s.len), sr)
  conectar(oc, [oc.destination], s, 0)
  return wav(await oc.startRendering())
}

function wav(buf) {
  const ch = buf.numberOfChannels, n = buf.length, sr = buf.sampleRate
  const dv = new DataView(new ArrayBuffer(44 + n * ch * 2))
  const str = (o, t) => [...t].forEach((c, i) => dv.setUint8(o + i, c.charCodeAt(0)))
  str(0, 'RIFF'); dv.setUint32(4, 36 + n * ch * 2, true); str(8, 'WAVE'); str(12, 'fmt ')
  dv.setUint32(16, 16, true); dv.setUint16(20, 1, true); dv.setUint16(22, ch, true); dv.setUint32(24, sr, true)
  dv.setUint32(28, sr * ch * 2, true); dv.setUint16(32, ch * 2, true); dv.setUint16(34, 16, true); str(36, 'data'); dv.setUint32(40, n * ch * 2, true)
  const datos = [...Array(ch)].map((_, c) => buf.getChannelData(c))
  let o = 44
  for (let i = 0; i < n; i++) for (let c = 0; c < ch; c++) { const v = Math.max(-1, Math.min(1, datos[c][i])); dv.setInt16(o, v < 0 ? v * 0x8000 : v * 0x7fff, true); o += 2 }
  return new Blob([dv], { type: 'audio/wav' })
}

export function picos(buf, barras = 96) {
  const d = buf.getChannelData(0), paso = Math.floor(d.length / barras) || 1
  const out = []
  for (let b = 0; b < barras; b++) { let m = 0; for (let i = b * paso; i < (b + 1) * paso && i < d.length; i += 16) m = Math.max(m, Math.abs(d[i])); out.push(m) }
  const max = Math.max(...out, 0.01)
  return out.map((v) => v / max)
}
