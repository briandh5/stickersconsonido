import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { S, DEMOS, fuenteDemo, fuenteVideo, fuenteImagen, dibujarSticker, buscarGifs, hayGiphy } from './media.js'
import { SONIDOS, getCtx, sonidoEjemplo, conectar, mezclarWav, picos } from './audio.js'

const MAX_LEN = 10
const PASOS = [
  { id: 'imagen', nombre: 'Visual' },
  { id: 'sonido', nombre: 'Sound' },
  { id: 'estilo', nombre: 'Style' },
  { id: 'exportar', nombre: 'Export' },
]
const FONDOS = ['#FFFFFF', '#ECE5DD', '#FFC93C', '#3A4BFF', '#1B1A3A']
const ESTILO0 = { forma: 'redondo', borde: true, fondo: '#FFFFFF', zoom: 1, panX: 0, panY: 0, texto: '', textoPos: 'abajo', textoColor: '#FFFFFF' }
const seg = (v) => `${v.toFixed(1)} s`

function elegirMime() {
  if (!window.MediaRecorder || !HTMLCanvasElement.prototype.captureStream) return ''
  return ['video/mp4;codecs=avc1.42E01E,mp4a.40.2', 'video/mp4;codecs=avc1,mp4a', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm']
    .find((m) => MediaRecorder.isTypeSupported(m)) || ''
}

function descargar(blob, nombre) {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob); a.download = nombre
  document.body.appendChild(a); a.click(); a.remove()
}

const Icono = {
  bocina: (p) => (<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...p}><path d="M4 9h4l6-5v16l-6-5H4z" /><path d="M17.5 8.5a5 5 0 0 1 0 7M20 6a8.5 8.5 0 0 1 0 12" /></svg>),
  mudo: (p) => (<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...p}><path d="M4 9h4l6-5v16l-6-5H4z" /><path d="M17 9l5 6M22 9l-5 6" /></svg>),
  camara: (p) => (<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...p}><rect x="2" y="6" width="14" height="12" rx="3" /><path d="M16 10l6-3v10l-6-3" /></svg>),
  galeria: (p) => (<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...p}><rect x="3" y="3" width="18" height="18" rx="4" /><circle cx="9" cy="9" r="2" /><path d="M21 16l-5-5-9 10" /></svg>),
  lupa: (p) => (<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" {...p}><circle cx="11" cy="11" r="7" /><path d="M20 20l-4-4" /></svg>),
  nota: (p) => (<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...p}><path d="M9 18V5l12-2v13" /><circle cx="6" cy="18" r="3" /><circle cx="18" cy="16" r="3" /></svg>),
  compartir: (p) => (<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...p}><path d="M12 3v12M7 8l5-5 5 5" /><path d="M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6" /></svg>),
  bajar: (p) => (<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...p}><path d="M12 3v12M7 10l5 5 5-5" /><path d="M5 21h14" /></svg>),
}

// Ventana arrastrable sobre una línea de tiempo (recorte de video o tramo del MP3).
function Ventana({ duracion, inicio, largo, onChange, barras, etiqueta, id }) {
  const ref = useRef(null)
  const agarre = useRef(0)
  const ancho = Math.min(largo, duracion)
  const aX = (e) => { const r = ref.current.getBoundingClientRect(); return ((e.clientX - r.left) / r.width) * duracion }
  const mover = (e) => onChange(Math.max(0, Math.min(duracion - ancho, aX(e) - agarre.current)))
  const bajar = (e) => {
    ref.current.setPointerCapture(e.pointerId)
    const x = aX(e)
    agarre.current = x >= inicio && x <= inicio + ancho ? x - inicio : ancho / 2
    mover(e)
  }
  const tecla = (e) => {
    const d = e.key === 'ArrowRight' ? 0.1 : e.key === 'ArrowLeft' ? -0.1 : 0
    if (d) { e.preventDefault(); onChange(Math.max(0, Math.min(duracion - ancho, inicio + d))) }
  }
  return (
    <div>
      <div className="flex items-baseline justify-between">
        <span className="etq" id={`${id}-etq`}>{etiqueta}</span>
        <span className="font-mono text-xs text-tenue tabular-nums">{seg(inicio)} → {seg(inicio + ancho)} of {seg(duracion)}</span>
      </div>
      <div
        ref={ref} role="slider" tabIndex={0} aria-labelledby={`${id}-etq`} aria-valuemin={0} aria-valuemax={+(duracion - ancho).toFixed(1)} aria-valuenow={+inicio.toFixed(1)}
        onPointerDown={bajar} onPointerMove={(e) => e.buttons && mover(e)} onKeyDown={tecla}
        className="relative mt-2 h-16 cursor-grab touch-none select-none overflow-hidden rounded-2xl bg-suave active:cursor-grabbing"
        style={{ border: '1.5px solid var(--linea)' }}
      >
        <div className="absolute inset-x-2 inset-y-3 flex items-center gap-[2px]">
          {(barras || Array.from({ length: 60 }, (_, i) => 0.25 + 0.15 * Math.sin(i * 1.7))).map((v, i) => (
            <span key={i} className="flex-1 rounded-full bg-linea" style={{ height: `${Math.max(8, v * 100)}%` }} />
          ))}
        </div>
        <div className="absolute inset-y-0 rounded-xl" style={{ left: `${(inicio / duracion) * 100}%`, width: `${(ancho / duracion) * 100}%`, background: 'color-mix(in srgb, var(--acento) 22%, transparent)', border: '2.5px solid var(--acento)' }}>
          <span className="absolute -top-px left-1/2 -translate-x-1/2 rounded-b-md bg-acento px-1.5 font-mono text-[10px] font-medium text-white">{seg(ancho)}</span>
        </div>
      </div>
    </div>
  )
}

function Deslizador({ id, etiqueta, valor, min, max, paso, onChange, formato }) {
  return (
    <label htmlFor={id} className="block">
      <span className="flex items-baseline justify-between"><span className="etq">{etiqueta}</span><span className="font-mono text-xs tabular-nums text-tenue">{formato ? formato(valor) : valor}</span></span>
      <input id={id} type="range" min={min} max={max} step={paso} value={valor} onChange={(e) => onChange(+e.target.value)} className="mt-2" />
    </label>
  )
}

export default function Bocina() {
  const canvasRef = useRef(null)
  const barraRef = useRef(null)
  const [src, setSrc] = useState(null)
  const [len, setLen] = useState(3)
  const [trim, setTrim] = useState(0)
  const [origBuf, setOrigBuf] = useState(null)
  const [volOrig, setVolOrig] = useState(0)
  const [audio, setAudio] = useState(null)
  const [audioStart, setAudioStart] = useState(0)
  const [volAudio, setVolAudio] = useState(1)
  const [estilo, setEstilo] = useState(ESTILO0)
  const [sonando, setSonando] = useState(false)
  const [paso, setPaso] = useState('imagen')
  const [cargando, setCargando] = useState('')
  const [aviso, setAviso] = useState('')
  const [gifs, setGifs] = useState({ abierto: false, q: '', lista: [], estado: '' })
  const [exp, setExp] = useState({ estado: 'listo', progreso: 0 })

  const s = { src, len, trim, origBuf, volOrig, audio, audioStart, volAudio, estilo, sonando }
  const stRef = useRef(s); stRef.current = s
  const motor = useRef({ base: -1e9, exportando: false, nodos: [] })
  const mime = useMemo(elegirMime, [])
  const esMp4 = mime.startsWith('video/mp4')

  const callarAudio = () => { motor.current.nodos.forEach((n) => { try { n.stop() } catch { /* ya paró */ } }); motor.current.nodos = [] }
  const reiniciar = () => { motor.current.base = -1e9 }
  const est = (cambio) => setEstilo((e) => ({ ...e, ...cambio }))

  // Al reiniciar cada vuelta: regresa el video al recorte y vuelve a disparar el audio si está sonando.
  const vuelta = useCallback(() => {
    const st = stRef.current
    if (st.src?.kind === 'video') { const v = st.src.el; v.currentTime = st.trim; v.play().catch(() => {}) }
    callarAudio()
    if (st.sonando) { const ctx = getCtx(); motor.current.nodos = conectar(ctx, [ctx.destination], st, ctx.currentTime + 0.02) }
  }, [])

  useEffect(() => {
    const g = canvasRef.current.getContext('2d')
    let raf
    const ciclo = () => {
      raf = requestAnimationFrame(ciclo)
      const st = stRef.current, m = motor.current, ahora = performance.now() / 1000
      let t = ahora - m.base
      if (m.exportando) t = Math.max(0, Math.min(t, st.len))
      else if (t >= st.len || t < 0) { m.base = ahora; t = 0; vuelta() }
      const tf = st.src?.kind === 'video' ? st.src.el.currentTime : st.trim + t
      dibujarSticker(g, st.src, tf, st.estilo)
      if (barraRef.current) barraRef.current.style.transform = `scaleX(${t / st.len})`
    }
    ciclo()
    return () => cancelAnimationFrame(raf)
  }, [vuelta])

  useEffect(reiniciar, [src, trim, len, audio, audioStart, sonando, origBuf, volOrig, volAudio])
  useEffect(() => { if (!sonando) callarAudio() }, [sonando])

  // Estado inicial: ejemplo "JAJAJA" con ba-dum tss, listo para escucharse.
  useEffect(() => {
    let vivo = true
    setSrc(fuenteDemo(DEMOS[0]))
    sonidoEjemplo('badum').then((buf) => vivo && setAudio({ buf, nombre: 'Ba-dum tss', id: 'badum', picos: picos(buf) }))
    document.fonts?.load('800 40px "Bricolage Grotesque"')
    return () => { vivo = false }
  }, [])

  const nuevaFuente = (fuente, buf = null) => {
    if (src?.kind === 'video') src.el.pause()
    const audioDemo = !audio || SONIDOS.some((x) => x.id === audio.id)
    if (buf && audioDemo) setAudio(null)
    setSrc(fuente); setTrim(0); setOrigBuf(buf); setVolOrig(buf && audioDemo ? 1 : 0)
    setLen((l) => Math.min(l, isFinite(fuente.duration) && fuente.kind === 'video' ? Math.max(0.5, Math.floor(fuente.duration * 10) / 10) : MAX_LEN))
    est({ zoom: 1, panX: 0, panY: 0 }); setExp({ estado: 'listo', progreso: 0 })
  }

  const subirImagen = async (file) => {
    if (!file) return
    setAviso(''); setCargando('Opening your file…')
    try {
      if (file.type.startsWith('video/')) {
        const fuente = await fuenteVideo(URL.createObjectURL(file), { nombre: file.name })
        let buf = null
        if (file.size < 150e6) { try { buf = await getCtx().decodeAudioData(await file.arrayBuffer()) } catch { buf = null } }
        nuevaFuente(fuente, buf)
      } else if (file.type.startsWith('image/')) {
        nuevaFuente(await fuenteImagen(file))
      } else setAviso('That file isn’t a video or a GIF.')
    } catch (e) { setAviso(e.message) }
    setCargando('')
  }

  const elegirGif = async (gif) => {
    setAviso(''); setCargando('Loading the GIF…')
    try { nuevaFuente({ ...(await fuenteVideo(gif.mp4, { nombre: gif.titulo, cors: true })), kind: 'video' }) }
    catch { setAviso('Couldn’t load that GIF. Try another one.') }
    setCargando('')
  }

  const buscar = async (q) => {
    setGifs((g) => ({ ...g, abierto: true, estado: 'buscando' }))
    try { const lista = await buscarGifs(q); setGifs((g) => ({ ...g, lista, estado: lista.length ? '' : 'vacio' })) }
    catch (e) { setGifs((g) => ({ ...g, lista: [], estado: e.message === 'sin-llave' ? 'sin-llave' : 'error' })) }
  }

  const subirAudio = async (file) => {
    if (!file) return
    setAviso(''); setCargando('Reading your audio…')
    try {
      const buf = await getCtx().decodeAudioData(await file.arrayBuffer())
      setAudio({ buf, nombre: file.name.replace(/\.[^.]+$/, ''), id: 'archivo', picos: picos(buf) }); setAudioStart(0); setVolAudio(1); setVolOrig(0)
    } catch { setAviso('Couldn’t read that audio. Use an MP3, M4A or WAV.') }
    setCargando('')
  }

  const audioEjemplo = async (id) => {
    const buf = await sonidoEjemplo(id)
    setAudio({ buf, nombre: SONIDOS.find((x) => x.id === id).nombre, id, picos: picos(buf) }); setAudioStart(0); setVolAudio(1)
  }

  const alternarSonido = async () => { await getCtx().resume(); setSonando((v) => !v) }

  // Arrastrar la vista previa para encuadrar.
  const arrastre = useRef(null)
  const encuadre = {
    onPointerDown: (e) => { e.currentTarget.setPointerCapture(e.pointerId); arrastre.current = { x: e.clientX, y: e.clientY, w: e.currentTarget.getBoundingClientRect().width } },
    onPointerMove: (e) => {
      const a = arrastre.current; if (!a || !e.buttons) return
      const k = 2.4 / a.w
      setEstilo((st) => ({ ...st, panX: Math.max(-1, Math.min(1, st.panX + (e.clientX - a.x) * k)), panY: Math.max(-1, Math.min(1, st.panY + (e.clientY - a.y) * k)) }))
      a.x = e.clientX; a.y = e.clientY
    },
    onPointerUp: () => { arrastre.current = null },
  }

  const exportar = async () => {
    if (!mime) { setExp({ estado: 'error', progreso: 0, error: 'This browser can’t record video. Open the app in Chrome (Android) or Safari (iPhone).' }); return }
    const st = stRef.current, ctx = getCtx(), m = motor.current
    try {
      await ctx.resume()
      callarAudio(); m.exportando = true
      setExp({ estado: 'grabando', progreso: 0 })
      const dest = ctx.createMediaStreamDestination()
      const vstream = canvasRef.current.captureStream(30)
      const rec = new MediaRecorder(new MediaStream([...vstream.getVideoTracks(), ...dest.stream.getAudioTracks()]), { mimeType: mime, videoBitsPerSecond: 2_500_000, audioBitsPerSecond: 128_000 })
      const trozos = []
      rec.ondataavailable = (e) => e.data.size && trozos.push(e.data)
      const fin = new Promise((r) => (rec.onstop = r))
      if (st.src?.kind === 'video') { const v = st.src.el; v.pause(); v.currentTime = st.trim; await new Promise((r) => (v.onseeked = r)) }
      rec.start(250)
      if (st.src?.kind === 'video') st.src.el.play().catch(() => {})
      const at = ctx.currentTime + 0.05
      m.base = performance.now() / 1000 + 0.05
      m.nodos = conectar(ctx, st.sonando ? [dest, ctx.destination] : [dest], st, at)
      const t0 = performance.now()
      await new Promise((r) => {
        const tic = setInterval(() => {
          const p = Math.min(1, (performance.now() - t0) / (st.len * 1000 + 200))
          setExp((x) => ({ ...x, progreso: p }))
          if (p >= 1) { clearInterval(tic); r() }
        }, 80)
      })
      rec.stop(); await fin
      vstream.getTracks().forEach((t) => t.stop())
      const blob = new Blob(trozos, { type: mime.split(';')[0] })
      const wav = await mezclarWav(st)
      setExp({ estado: 'listo', progreso: 1, blob, url: URL.createObjectURL(blob), wav, ext: esMp4 ? 'mp4' : 'webm', len: st.len })
    } catch (e) {
      setExp({ estado: 'error', progreso: 0, error: `Recording failed: ${e.message}` })
    }
    m.exportando = false; callarAudio(); reiniciar()
  }

  const compartir = async () => {
    const file = new File([exp.blob], `sticker-bocina.${exp.ext}`, { type: exp.blob.type })
    if (navigator.canShare?.({ files: [file] })) {
      try { await navigator.share({ files: [file], title: 'Sticker with sound' }) }
      catch (e) { if (e.name !== 'AbortError') setAviso('Couldn’t open the share menu. Use “Download video”.') }
    } else setAviso('This browser can’t share files. Use “Download video” and find it in your gallery.')
  }

  const picosOrig = useMemo(() => (origBuf ? picos(origBuf, 60) : null), [origBuf])
  const esVideo = src?.kind === 'video'
  const maxLen = esVideo ? Math.min(MAX_LEN, Math.floor(src.duration * 10) / 10) : MAX_LEN
  const iPaso = PASOS.findIndex((p) => p.id === paso)

  return (
    <div className="gutter mx-auto min-h-full max-w-6xl pb-16 pt-5">
      <header className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <span className="grid h-11 w-11 place-items-center rounded-[14px] bg-acento text-white shadow-[0_3px_0_var(--tinta)]"><Icono.bocina width="24" height="24" /></span>
          <div>
            <h1 className="font-display text-[28px] font-extrabold leading-none tracking-tight">Bocina</h1>
            <p className="text-sm text-tenue">Stickers with sound for WhatsApp</p>
          </div>
        </div>
        <span className="hidden font-mono text-xs text-tenue sm:block">512 × 512 · up to {MAX_LEN} s</span>
      </header>

      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,440px)_minmax(0,1fr)] lg:items-start">
        {/* Vista previa */}
        <section className="lg:sticky lg:top-5" aria-label="Sticker preview">
          <div className="troquel relative overflow-hidden p-4 sm:p-5" style={{ backgroundImage: 'radial-gradient(var(--linea) 1.2px, transparent 1.2px)', backgroundSize: '16px 16px' }}>
            <motion.div animate={sonando ? { rotate: [0, -2, 2, 0] } : { rotate: 0 }} transition={sonando ? { duration: 0.5, repeat: Infinity, repeatDelay: 0.6 } : {}} className="relative mx-auto w-full max-w-[360px]">
              <canvas ref={canvasRef} width={S} height={S} {...encuadre} className="block aspect-square w-full max-w-full cursor-move touch-none rounded-[18px] shadow-[0_10px_30px_-12px_rgba(27,26,58,.45)]" aria-label="Animated sticker; drag to reframe" />
              <span className="pointer-events-none absolute bottom-3 right-3 grid h-8 w-8 place-items-center rounded-full bg-black/55 text-white">{sonando ? <Icono.bocina width="16" height="16" /> : <Icono.mudo width="16" height="16" />}</span>
              {exp.estado === 'grabando' && <span className="absolute left-3 top-3 flex items-center gap-1.5 rounded-full bg-acento px-2.5 py-1 font-mono text-[11px] font-medium text-white"><span className="h-2 w-2 animate-pulse rounded-full bg-white" />RECORDING</span>}
            </motion.div>
            <div className="mx-auto mt-4 h-1.5 w-full max-w-[360px] overflow-hidden rounded-full bg-linea"><div ref={barraRef} className="h-full origin-left bg-acento" /></div>
            <div className="mx-auto mt-4 flex max-w-[360px] items-center gap-3">
              <button type="button" onClick={alternarSonido} className={`btn ${sonando ? 'btn-tinta' : 'btn-acento'} flex-1`} aria-pressed={sonando}>
                {sonando ? <Icono.mudo /> : <Icono.bocina />}{sonando ? 'Mute' : 'Listen'}
              </button>
              <div className="min-w-0 text-right">
                <div className="font-mono text-sm tabular-nums">{seg(len)}</div>
                <div className="truncate text-xs text-tenue">{audio ? audio.nombre : origBuf && volOrig > 0 ? 'Original audio' : 'No sound'}</div>
              </div>
            </div>
          </div>
          <p className="mt-2 text-center text-xs text-tenue">{src?.nombre || 'Pick a visual'} · drag the sticker to reframe</p>
        </section>

        {/* Editor por pasos */}
        <section className="min-w-0">
          <nav className="grid grid-cols-4 gap-1.5 rounded-[18px] bg-superficie p-1.5" style={{ border: '1px solid var(--linea)' }} aria-label="Steps">
            {PASOS.map((p, i) => (
              <button key={p.id} type="button" onClick={() => setPaso(p.id)} aria-current={paso === p.id ? 'step' : undefined}
                className={`relative rounded-[13px] px-1 py-2.5 text-center text-sm font-semibold transition-colors ${paso === p.id ? 'text-white' : 'text-tenue hover:text-tinta'}`}>
                {paso === p.id && <motion.span layoutId="paso" className="absolute inset-0 rounded-[13px] bg-tinta" transition={{ type: 'spring', stiffness: 500, damping: 38 }} />}
                <span className="relative"><span className="mr-1 font-mono text-[11px] opacity-70">{i + 1}</span>{p.nombre}</span>
              </button>
            ))}
          </nav>

          <AnimatePresence>
            {(aviso || cargando) && (
              <motion.p initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="mt-3 rounded-2xl px-4 py-3 text-sm" style={{ background: aviso ? 'color-mix(in srgb, var(--acento) 14%, var(--superficie))' : 'var(--superficie)', border: '1px solid var(--linea)' }} role="status">
                {cargando || aviso}
              </motion.p>
            )}
          </AnimatePresence>

          <AnimatePresence mode="wait">
            <motion.div key={paso} initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -12 }} transition={{ duration: 0.18 }} className="troquel mt-3 space-y-6 p-5">
              {paso === 'imagen' && (
                <>
                  <div>
                    <h2 className="font-display text-xl font-bold">What’s going to move?</h2>
                    <p className="mt-1 text-sm text-tenue">Record a video, pick one from your gallery or search for a GIF.</p>
                  </div>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                    <label className="btn btn-acento cursor-pointer"><Icono.camara />Record video<input type="file" accept="video/*" capture="user" className="sr-only" onChange={(e) => subirImagen(e.target.files[0])} /></label>
                    <label className="btn btn-borde cursor-pointer"><Icono.galeria />From gallery<input type="file" accept="video/*,image/gif,image/webp,image/png,image/jpeg" className="sr-only" onChange={(e) => subirImagen(e.target.files[0])} /></label>
                    <button type="button" className="btn btn-borde" onClick={() => buscar(gifs.q)}><Icono.lupa />Search GIFs</button>
                  </div>

                  {gifs.abierto && (
                    <div className="space-y-3">
                      <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); buscar(gifs.q) }}>
                        <input id="q-gif" value={gifs.q} onChange={(e) => setGifs((g) => ({ ...g, q: e.target.value }))} placeholder="e.g. laugh, goal, puppy" className="min-w-0 flex-1 rounded-2xl bg-suave px-4 py-3 text-[15px] outline-none" style={{ border: '1.5px solid var(--linea)' }} />
                        <button className="btn btn-tinta" type="submit">Search</button>
                      </form>
                      {gifs.estado === 'buscando' && <p className="text-sm text-tenue">Searching…</p>}
                      {gifs.estado === 'vacio' && <p className="text-sm text-tenue">No results. Try another word.</p>}
                      {gifs.estado === 'error' && <p className="text-sm text-tenue">GIPHY didn’t respond. Check your connection or upload a GIF from your gallery.</p>}
                      {gifs.estado === 'sin-llave' && (
                        <p className="rounded-2xl bg-suave p-3 text-sm text-tenue">GIF search connects to GIPHY on the live site. This preview has no internet access, so use an example or upload a GIF from your gallery.</p>
                      )}
                      {gifs.lista.length > 0 && (
                        <>
                          <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                            {gifs.lista.map((g) => (
                              <button key={g.id} type="button" onClick={() => elegirGif(g)} className="aspect-square overflow-hidden rounded-xl bg-suave" title={g.titulo}>
                                <img src={g.thumb} alt={g.titulo} loading="lazy" className="h-full w-full object-cover" />
                              </button>
                            ))}
                          </div>
                          <p className="etq">Powered by GIPHY</p>
                        </>
                      )}
                    </div>
                  )}

                  <div>
                    <span className="etq">Animated examples</span>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {DEMOS.map((d) => (
                        <button key={d.id} type="button" className="chip flex items-center gap-2" aria-pressed={src?.id === d.id}
                          onClick={() => { nuevaFuente(fuenteDemo(d)); if (!audio || SONIDOS.some((x) => x.id === audio.id)) audioEjemplo(d.sonido) }}>
                          <span className="h-3.5 w-3.5 rounded-full" style={{ background: d.color }} />{d.nombre}
                        </button>
                      ))}
                    </div>
                  </div>

                  {esVideo && src.duration > len && (
                    <Ventana id="recorte" etiqueta="Video trim" duracion={src.duration} inicio={trim} largo={len} onChange={setTrim} barras={picosOrig} />
                  )}
                  <Deslizador id="duracion" etiqueta="Sticker length" valor={Math.min(len, maxLen)} min={1} max={Math.max(1, maxLen)} paso={0.5} formato={seg}
                    onChange={(v) => { setLen(v); if (esVideo) setTrim((t) => Math.min(t, Math.max(0, src.duration - v))) }} />
                  <p className="-mt-3 text-xs text-tenue">1 to 3 seconds feels most like a sticker. The maximum is {MAX_LEN} s.</p>
                </>
              )}

              {paso === 'sonido' && (
                <>
                  <div>
                    <h2 className="font-display text-xl font-bold">How will it sound?</h2>
                    <p className="mt-1 text-sm text-tenue">Upload an MP3 from your phone and pick the exact slice.</p>
                  </div>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    <label className="btn btn-acento cursor-pointer"><Icono.nota />Choose an MP3 from your phone<input type="file" accept="audio/*,.mp3,.m4a,.wav,.aac,.ogg" className="sr-only" onChange={(e) => subirAudio(e.target.files[0])} /></label>
                    {audio && <button type="button" className="btn btn-borde" onClick={() => { setAudio(null); if (origBuf) setVolOrig(1) }}>Remove audio</button>}
                  </div>
                  <div>
                    <span className="etq">Example sounds</span>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {SONIDOS.map((x) => (<button key={x.id} type="button" className="chip" aria-pressed={audio?.id === x.id} onClick={() => audioEjemplo(x.id)}>{x.nombre}</button>))}
                    </div>
                  </div>
                  {audio && (
                    <>
                      <Ventana id="tramo" etiqueta={`Slice of “${audio.nombre}”`} duracion={Math.max(audio.buf.duration, 0.1)} inicio={audioStart} largo={len} onChange={setAudioStart} barras={audio.picos} />
                      <Deslizador id="vol-audio" etiqueta="Your audio volume" valor={volAudio} min={0} max={1.5} paso={0.05} onChange={setVolAudio} formato={(v) => `${Math.round(v * 100)}%`} />
                    </>
                  )}
                  {origBuf ? (
                    <Deslizador id="vol-orig" etiqueta="Video’s original audio" valor={volOrig} min={0} max={1.5} paso={0.05} onChange={setVolOrig} formato={(v) => (v === 0 ? 'off' : `${Math.round(v * 100)}%`)} />
                  ) : esVideo && <p className="text-xs text-tenue">This clip has no audio of its own.</p>}
                  {!sonando && <button type="button" className="btn btn-tinta w-full" onClick={alternarSonido}><Icono.bocina />Hear how it sounds</button>}
                </>
              )}

              {paso === 'estilo' && (
                <>
                  <div>
                    <h2 className="font-display text-xl font-bold">Shape it</h2>
                    <p className="mt-1 text-sm text-tenue">Crop, white sticker border, background and an optional caption.</p>
                  </div>
                  <div>
                    <span className="etq">Shape</span>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {[['cuadro', 'Full square'], ['redondo', 'Rounded'], ['circulo', 'Circle']].map(([id, n]) => (
                        <button key={id} type="button" className="chip" aria-pressed={estilo.forma === id} onClick={() => est({ forma: id })}>{n}</button>
                      ))}
                    </div>
                  </div>
                  {estilo.forma !== 'cuadro' && (
                    <div className="grid gap-4 sm:grid-cols-2">
                      <label className="flex items-center justify-between gap-3 rounded-2xl bg-suave px-4 py-3" htmlFor="borde">
                        <span className="text-sm font-medium">White die-cut border</span>
                        <input id="borde" type="checkbox" checked={estilo.borde} onChange={(e) => est({ borde: e.target.checked })} className="h-5 w-5 accent-[var(--acento)]" />
                      </label>
                      <div>
                        <span className="etq">Background</span>
                        <div className="mt-2 flex gap-2">
                          {FONDOS.map((c) => (<button key={c} type="button" aria-label={`Background ${c}`} aria-pressed={estilo.fondo === c} onClick={() => est({ fondo: c })} className="h-9 w-9 rounded-full" style={{ background: c, boxShadow: estilo.fondo === c ? '0 0 0 2.5px var(--superficie), 0 0 0 5px var(--tinta)' : 'inset 0 0 0 1.5px var(--linea)' }} />))}
                        </div>
                      </div>
                    </div>
                  )}
                  <Deslizador id="zoom" etiqueta="Zoom" valor={estilo.zoom} min={1} max={3} paso={0.05} onChange={(v) => est({ zoom: v })} formato={(v) => `${v.toFixed(2)}×`} />
                  <div>
                    <label htmlFor="texto" className="etq">Caption</label>
                    <input id="texto" value={estilo.texto} maxLength={24} onChange={(e) => est({ texto: e.target.value })} placeholder="e.g. GOAL!" className="mt-2 w-full rounded-2xl bg-suave px-4 py-3 text-[15px] outline-none" style={{ border: '1.5px solid var(--linea)' }} />
                    {estilo.texto && (
                      <div className="mt-3 flex flex-wrap gap-2">
                        {[['arriba', 'Top'], ['abajo', 'Bottom']].map(([id, n]) => (<button key={id} type="button" className="chip" aria-pressed={estilo.textoPos === id} onClick={() => est({ textoPos: id })}>{n}</button>))}
                        {[['#FFFFFF', 'White'], ['#FFC93C', 'Yellow'], ['#1B1A3A', 'Ink']].map(([c, n]) => (<button key={c} type="button" className="chip flex items-center gap-2" aria-pressed={estilo.textoColor === c} onClick={() => est({ textoColor: c })}><span className="h-3.5 w-3.5 rounded-full" style={{ background: c, boxShadow: 'inset 0 0 0 1.5px var(--linea)' }} />{n}</button>))}
                      </div>
                    )}
                  </div>
                </>
              )}

              {paso === 'exportar' && (
                <>
                  <div>
                    <h2 className="font-display text-xl font-bold">Take it to WhatsApp</h2>
                    <p className="mt-1 text-sm text-tenue">We record the sticker in real time with its sound and hand you a video ready for your gallery.</p>
                  </div>
                  <dl className="grid grid-cols-3 gap-2 text-center">
                    {[['Format', esMp4 ? 'MP4' : mime ? 'WebM' : '—'], ['Size', '512 px'], ['Length', seg(len)]].map(([k, v]) => (
                      <div key={k} className="rounded-2xl bg-suave px-2 py-3"><dt className="etq">{k}</dt><dd className="mt-1 font-mono text-sm font-medium">{v}</dd></div>
                    ))}
                  </dl>
                  {mime && !esMp4 && <p className="text-xs text-tenue">Your browser records WebM. For an MP4 that WhatsApp reads reliably, open Bocina in an up-to-date Chrome or in Safari.</p>}

                  <button type="button" className="btn btn-acento relative w-full overflow-hidden py-4 text-base" onClick={exportar} disabled={exp.estado === 'grabando'}>
                    {exp.estado === 'grabando' && <span className="absolute inset-y-0 left-0 bg-black/15" style={{ width: `${exp.progreso * 100}%` }} />}
                    <span className="relative">{exp.estado === 'grabando' ? `Recording… ${Math.round(exp.progreso * 100)}%` : exp.blob ? 'Record again' : 'Create sticker with sound'}</span>
                  </button>
                  {exp.estado === 'error' && <p className="text-sm" style={{ color: 'var(--acento)' }}>{exp.error}</p>}

                  <AnimatePresence>
                    {exp.blob && exp.estado !== 'grabando' && (
                      <motion.div initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} className="space-y-3 rounded-[20px] bg-suave p-4">
                        <div className="flex items-center gap-4">
                          <video src={exp.url} controls playsInline loop className="h-28 w-28 shrink-0 rounded-2xl bg-black object-cover" />
                          <div className="min-w-0">
                            <p className="font-display text-lg font-bold">Done!</p>
                            <p className="font-mono text-xs text-tenue">sticker-bocina.{exp.ext} · {(exp.blob.size / 1024).toFixed(0)} KB · {seg(exp.len)}</p>
                          </div>
                        </div>
                        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                          <button type="button" className="btn btn-tinta" onClick={compartir}><Icono.compartir />Share</button>
                          <button type="button" className="btn btn-borde" onClick={() => descargar(exp.blob, `sticker-bocina.${exp.ext}`)}><Icono.bajar />Download video</button>
                          <button type="button" className="btn btn-borde" onClick={() => descargar(exp.wav, 'sticker-sound.wav')}><Icono.nota />Audio only</button>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>

                  <div>
                    <h3 className="font-display text-base font-bold">How to add it to WhatsApp</h3>
                    <ol className="mt-3 space-y-3">
                      {[
                        ['Save it to your gallery.', 'Tap Share and choose “Save Video” (iPhone), or tap Download video (Android).'],
                        ['Open a chat and tap the sticker icon.', 'Then tap Create (the + button) and pick the Bocina video.'],
                        ['Check the audio.', 'If WhatsApp doesn’t pick up the video’s sound, tap the audio button above the editor and choose “sticker-sound.wav”.'],
                        ['Tap “With sound” and send it.', 'Once sent, long-press it and choose Add to favorites to keep it handy.'],
                      ].map(([a, b], i) => (
                        <li key={i} className="flex gap-3">
                          <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-tinta font-mono text-xs font-medium text-papel">{i + 1}</span>
                          <p className="text-sm"><span className="font-semibold">{a}</span> <span className="text-tenue">{b}</span></p>
                        </li>
                      ))}
                    </ol>
                    <p className="mt-4 rounded-2xl bg-suave p-3 text-xs leading-relaxed text-tenue">
                      WhatsApp doesn’t let a website install stickers straight into the app, so the last step happens inside WhatsApp. Stickers with sound are rolling out gradually, Android first; if you don’t see the audio option yet, update WhatsApp and try again.
                    </p>
                  </div>
                </>
              )}

              {iPaso < PASOS.length - 1 && (
                <button type="button" className="btn btn-borde w-full" onClick={() => setPaso(PASOS[iPaso + 1].id)}>Next: {PASOS[iPaso + 1].nombre} →</button>
              )}
            </motion.div>
          </AnimatePresence>
        </section>
      </div>

      <footer className="mt-14 flex flex-wrap items-center justify-between gap-3 border-t pt-6 text-sm text-tenue" style={{ borderColor: 'var(--linea)' }}>
        <span><span className="font-display font-bold text-tinta">Bocina</span> · Stickers with sound for WhatsApp</span>
        <a href="https://www.linkedin.com/in/briandh5" target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded-full px-4 py-2 font-semibold text-tinta transition-colors hover:bg-superficie" style={{ border: '1.5px solid var(--linea)' }}>
          Contact creator <span aria-hidden="true">↗</span>
        </a>
      </footer>
    </div>
  )
}
