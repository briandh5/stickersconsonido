import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { S, DEMOS, fuenteDemo, fuenteVideo, fuenteImagen, dibujarSticker, buscarGifs, hayGiphy } from './media.js'
import { SONIDOS, getCtx, sonidoEjemplo, conectar, mezclarWav, picos } from './audio.js'

const MAX_LEN = 10
const PASOS = [
  { id: 'imagen', nombre: 'Imagen' },
  { id: 'sonido', nombre: 'Sonido' },
  { id: 'estilo', nombre: 'Estilo' },
  { id: 'exportar', nombre: 'Exportar' },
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
        <span className="font-mono text-xs text-tenue tabular-nums">{seg(inicio)} → {seg(inicio + ancho)} de {seg(duracion)}</span>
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
    setAviso(''); setCargando('Abriendo tu archivo…')
    try {
      if (file.type.startsWith('video/')) {
        const fuente = await fuenteVideo(URL.createObjectURL(file), { nombre: file.name })
        let buf = null
        if (file.size < 150e6) { try { buf = await getCtx().decodeAudioData(await file.arrayBuffer()) } catch { buf = null } }
        nuevaFuente(fuente, buf)
      } else if (file.type.startsWith('image/')) {
        nuevaFuente(await fuenteImagen(file))
      } else setAviso('Ese archivo no es un video ni un GIF.')
    } catch (e) { setAviso(e.message) }
    setCargando('')
  }

  const elegirGif = async (gif) => {
    setAviso(''); setCargando('Bajando el GIF…')
    try { nuevaFuente({ ...(await fuenteVideo(gif.mp4, { nombre: gif.titulo, cors: true })), kind: 'video' }) }
    catch { setAviso('No pude cargar ese GIF. Prueba con otro.') }
    setCargando('')
  }

  const buscar = async (q) => {
    setGifs((g) => ({ ...g, abierto: true, estado: 'buscando' }))
    try { const lista = await buscarGifs(q); setGifs((g) => ({ ...g, lista, estado: lista.length ? '' : 'vacio' })) }
    catch (e) { setGifs((g) => ({ ...g, lista: [], estado: e.message === 'sin-llave' ? 'sin-llave' : 'error' })) }
  }

  const subirAudio = async (file) => {
    if (!file) return
    setAviso(''); setCargando('Leyendo tu audio…')
    try {
      const buf = await getCtx().decodeAudioData(await file.arrayBuffer())
      setAudio({ buf, nombre: file.name.replace(/\.[^.]+$/, ''), id: 'archivo', picos: picos(buf) }); setAudioStart(0); setVolAudio(1); setVolOrig(0)
    } catch { setAviso('No pude leer ese audio. Usa un MP3, M4A o WAV.') }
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
    if (!mime) { setExp({ estado: 'error', progreso: 0, error: 'Este navegador no puede grabar video. Abre la app en Chrome (Android) o Safari (iPhone).' }); return }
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
      setExp({ estado: 'error', progreso: 0, error: `No se pudo grabar: ${e.message}` })
    }
    m.exportando = false; callarAudio(); reiniciar()
  }

  const compartir = async () => {
    const file = new File([exp.blob], `sticker-bocina.${exp.ext}`, { type: exp.blob.type })
    if (navigator.canShare?.({ files: [file] })) {
      try { await navigator.share({ files: [file], title: 'Sticker con sonido' }) }
      catch (e) { if (e.name !== 'AbortError') setAviso('No se pudo abrir el menú de compartir. Usa “Descargar video”.') }
    } else setAviso('Este navegador no deja compartir archivos. Usa “Descargar video” y búscalo en tu galería.')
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
            <p className="text-sm text-tenue">Stickers con sonido para WhatsApp</p>
          </div>
        </div>
        <span className="hidden font-mono text-xs text-tenue sm:block">512 × 512 · hasta {MAX_LEN} s</span>
      </header>

      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,440px)_minmax(0,1fr)] lg:items-start">
        {/* Vista previa */}
        <section className="lg:sticky lg:top-5" aria-label="Vista previa del sticker">
          <div className="troquel relative overflow-hidden p-4 sm:p-5" style={{ backgroundImage: 'radial-gradient(var(--linea) 1.2px, transparent 1.2px)', backgroundSize: '16px 16px' }}>
            <motion.div animate={sonando ? { rotate: [0, -2, 2, 0] } : { rotate: 0 }} transition={sonando ? { duration: 0.5, repeat: Infinity, repeatDelay: 0.6 } : {}} className="relative mx-auto w-full max-w-[360px]">
              <canvas ref={canvasRef} width={S} height={S} {...encuadre} className="block aspect-square w-full max-w-full cursor-move touch-none rounded-[18px] shadow-[0_10px_30px_-12px_rgba(27,26,58,.45)]" aria-label="Sticker animado; arrastra para encuadrar" />
              <span className="pointer-events-none absolute bottom-3 right-3 grid h-8 w-8 place-items-center rounded-full bg-black/55 text-white">{sonando ? <Icono.bocina width="16" height="16" /> : <Icono.mudo width="16" height="16" />}</span>
              {exp.estado === 'grabando' && <span className="absolute left-3 top-3 flex items-center gap-1.5 rounded-full bg-acento px-2.5 py-1 font-mono text-[11px] font-medium text-white"><span className="h-2 w-2 animate-pulse rounded-full bg-white" />GRABANDO</span>}
            </motion.div>
            <div className="mx-auto mt-4 h-1.5 w-full max-w-[360px] overflow-hidden rounded-full bg-linea"><div ref={barraRef} className="h-full origin-left bg-acento" /></div>
            <div className="mx-auto mt-4 flex max-w-[360px] items-center gap-3">
              <button type="button" onClick={alternarSonido} className={`btn ${sonando ? 'btn-tinta' : 'btn-acento'} flex-1`} aria-pressed={sonando}>
                {sonando ? <Icono.mudo /> : <Icono.bocina />}{sonando ? 'Silenciar' : 'Escuchar'}
              </button>
              <div className="min-w-0 text-right">
                <div className="font-mono text-sm tabular-nums">{seg(len)}</div>
                <div className="truncate text-xs text-tenue">{audio ? audio.nombre : origBuf && volOrig > 0 ? 'Audio original' : 'Sin sonido'}</div>
              </div>
            </div>
          </div>
          <p className="mt-2 text-center text-xs text-tenue">{src?.nombre || 'Elige una imagen'} · arrastra el sticker para encuadrar</p>
        </section>

        {/* Editor por pasos */}
        <section className="min-w-0">
          <nav className="grid grid-cols-4 gap-1.5 rounded-[18px] bg-superficie p-1.5" style={{ border: '1px solid var(--linea)' }} aria-label="Pasos">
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
                    <h2 className="font-display text-xl font-bold">¿Qué se va a mover?</h2>
                    <p className="mt-1 text-sm text-tenue">Graba un video, elige uno de tu galería o busca un GIF.</p>
                  </div>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                    <label className="btn btn-acento cursor-pointer"><Icono.camara />Grabar video<input type="file" accept="video/*" capture="user" className="sr-only" onChange={(e) => subirImagen(e.target.files[0])} /></label>
                    <label className="btn btn-borde cursor-pointer"><Icono.galeria />Desde galería<input type="file" accept="video/*,image/gif,image/webp,image/png,image/jpeg" className="sr-only" onChange={(e) => subirImagen(e.target.files[0])} /></label>
                    <button type="button" className="btn btn-borde" onClick={() => buscar(gifs.q)}><Icono.lupa />Buscar GIF</button>
                  </div>

                  {gifs.abierto && (
                    <div className="space-y-3">
                      <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); buscar(gifs.q) }}>
                        <input id="q-gif" value={gifs.q} onChange={(e) => setGifs((g) => ({ ...g, q: e.target.value }))} placeholder="Ej. risa, gol, perrito" className="min-w-0 flex-1 rounded-2xl bg-suave px-4 py-3 text-[15px] outline-none" style={{ border: '1.5px solid var(--linea)' }} />
                        <button className="btn btn-tinta" type="submit">Buscar</button>
                      </form>
                      {gifs.estado === 'buscando' && <p className="text-sm text-tenue">Buscando…</p>}
                      {gifs.estado === 'vacio' && <p className="text-sm text-tenue">Sin resultados. Prueba otra palabra.</p>}
                      {gifs.estado === 'error' && <p className="text-sm text-tenue">GIPHY no respondió. Revisa tu conexión o sube un GIF desde tu galería.</p>}
                      {gifs.estado === 'sin-llave' && (
                        <p className="rounded-2xl bg-suave p-3 text-sm text-tenue">La búsqueda de GIFs se conecta a GIPHY en la versión publicada. En esta vista previa no hay internet, así que usa un ejemplo o sube un GIF desde tu galería.</p>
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
                    <span className="etq">Ejemplos animados</span>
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
                    <Ventana id="recorte" etiqueta="Recorte del video" duracion={src.duration} inicio={trim} largo={len} onChange={setTrim} barras={picosOrig} />
                  )}
                  <Deslizador id="duracion" etiqueta="Duración del sticker" valor={Math.min(len, maxLen)} min={1} max={Math.max(1, maxLen)} paso={0.5} formato={seg}
                    onChange={(v) => { setLen(v); if (esVideo) setTrim((t) => Math.min(t, Math.max(0, src.duration - v))) }} />
                  <p className="-mt-3 text-xs text-tenue">Entre 1 y 3 segundos se siente más como sticker. El máximo es {MAX_LEN} s.</p>
                </>
              )}

              {paso === 'sonido' && (
                <>
                  <div>
                    <h2 className="font-display text-xl font-bold">¿Cómo va a sonar?</h2>
                    <p className="mt-1 text-sm text-tenue">Sube un MP3 de tu celular y elige el tramo exacto.</p>
                  </div>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    <label className="btn btn-acento cursor-pointer"><Icono.nota />Elegir MP3 del celular<input type="file" accept="audio/*,.mp3,.m4a,.wav,.aac,.ogg" className="sr-only" onChange={(e) => subirAudio(e.target.files[0])} /></label>
                    {audio && <button type="button" className="btn btn-borde" onClick={() => { setAudio(null); if (origBuf) setVolOrig(1) }}>Quitar audio</button>}
                  </div>
                  <div>
                    <span className="etq">Sonidos de ejemplo</span>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {SONIDOS.map((x) => (<button key={x.id} type="button" className="chip" aria-pressed={audio?.id === x.id} onClick={() => audioEjemplo(x.id)}>{x.nombre}</button>))}
                    </div>
                  </div>
                  {audio && (
                    <>
                      <Ventana id="tramo" etiqueta={`Tramo de “${audio.nombre}”`} duracion={Math.max(audio.buf.duration, 0.1)} inicio={audioStart} largo={len} onChange={setAudioStart} barras={audio.picos} />
                      <Deslizador id="vol-audio" etiqueta="Volumen de tu audio" valor={volAudio} min={0} max={1.5} paso={0.05} onChange={setVolAudio} formato={(v) => `${Math.round(v * 100)}%`} />
                    </>
                  )}
                  {origBuf ? (
                    <Deslizador id="vol-orig" etiqueta="Audio original del video" valor={volOrig} min={0} max={1.5} paso={0.05} onChange={setVolOrig} formato={(v) => (v === 0 ? 'apagado' : `${Math.round(v * 100)}%`)} />
                  ) : esVideo && <p className="text-xs text-tenue">Este clip no trae audio propio.</p>}
                  {!sonando && <button type="button" className="btn btn-tinta w-full" onClick={alternarSonido}><Icono.bocina />Escuchar cómo queda</button>}
                </>
              )}

              {paso === 'estilo' && (
                <>
                  <div>
                    <h2 className="font-display text-xl font-bold">Dale forma</h2>
                    <p className="mt-1 text-sm text-tenue">Recorte, borde blanco tipo sticker, fondo y un texto opcional.</p>
                  </div>
                  <div>
                    <span className="etq">Forma</span>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {[['cuadro', 'Cuadro completo'], ['redondo', 'Redondeado'], ['circulo', 'Círculo']].map(([id, n]) => (
                        <button key={id} type="button" className="chip" aria-pressed={estilo.forma === id} onClick={() => est({ forma: id })}>{n}</button>
                      ))}
                    </div>
                  </div>
                  {estilo.forma !== 'cuadro' && (
                    <div className="grid gap-4 sm:grid-cols-2">
                      <label className="flex items-center justify-between gap-3 rounded-2xl bg-suave px-4 py-3" htmlFor="borde">
                        <span className="text-sm font-medium">Borde blanco troquelado</span>
                        <input id="borde" type="checkbox" checked={estilo.borde} onChange={(e) => est({ borde: e.target.checked })} className="h-5 w-5 accent-[var(--acento)]" />
                      </label>
                      <div>
                        <span className="etq">Fondo</span>
                        <div className="mt-2 flex gap-2">
                          {FONDOS.map((c) => (<button key={c} type="button" aria-label={`Fondo ${c}`} aria-pressed={estilo.fondo === c} onClick={() => est({ fondo: c })} className="h-9 w-9 rounded-full" style={{ background: c, boxShadow: estilo.fondo === c ? '0 0 0 2.5px var(--superficie), 0 0 0 5px var(--tinta)' : 'inset 0 0 0 1.5px var(--linea)' }} />))}
                        </div>
                      </div>
                    </div>
                  )}
                  <Deslizador id="zoom" etiqueta="Acercar" valor={estilo.zoom} min={1} max={3} paso={0.05} onChange={(v) => est({ zoom: v })} formato={(v) => `${v.toFixed(2)}×`} />
                  <div>
                    <label htmlFor="texto" className="etq">Texto</label>
                    <input id="texto" value={estilo.texto} maxLength={24} onChange={(e) => est({ texto: e.target.value })} placeholder="Ej. ¡GOOOL!" className="mt-2 w-full rounded-2xl bg-suave px-4 py-3 text-[15px] outline-none" style={{ border: '1.5px solid var(--linea)' }} />
                    {estilo.texto && (
                      <div className="mt-3 flex flex-wrap gap-2">
                        {[['arriba', 'Arriba'], ['abajo', 'Abajo']].map(([id, n]) => (<button key={id} type="button" className="chip" aria-pressed={estilo.textoPos === id} onClick={() => est({ textoPos: id })}>{n}</button>))}
                        {[['#FFFFFF', 'Blanco'], ['#FFC93C', 'Amarillo'], ['#1B1A3A', 'Tinta']].map(([c, n]) => (<button key={c} type="button" className="chip flex items-center gap-2" aria-pressed={estilo.textoColor === c} onClick={() => est({ textoColor: c })}><span className="h-3.5 w-3.5 rounded-full" style={{ background: c, boxShadow: 'inset 0 0 0 1.5px var(--linea)' }} />{n}</button>))}
                      </div>
                    )}
                  </div>
                </>
              )}

              {paso === 'exportar' && (
                <>
                  <div>
                    <h2 className="font-display text-xl font-bold">Llévalo a WhatsApp</h2>
                    <p className="mt-1 text-sm text-tenue">Grabamos el sticker en tiempo real con su sonido y te damos el video listo para tu galería.</p>
                  </div>
                  <dl className="grid grid-cols-3 gap-2 text-center">
                    {[['Formato', esMp4 ? 'MP4' : mime ? 'WebM' : '—'], ['Tamaño', '512 px'], ['Duración', seg(len)]].map(([k, v]) => (
                      <div key={k} className="rounded-2xl bg-suave px-2 py-3"><dt className="etq">{k}</dt><dd className="mt-1 font-mono text-sm font-medium">{v}</dd></div>
                    ))}
                  </dl>
                  {mime && !esMp4 && <p className="text-xs text-tenue">Tu navegador graba en WebM. Para un MP4 que WhatsApp lea sin problema, abre Bocina en Chrome actualizado o en Safari.</p>}

                  <button type="button" className="btn btn-acento relative w-full overflow-hidden py-4 text-base" onClick={exportar} disabled={exp.estado === 'grabando'}>
                    {exp.estado === 'grabando' && <span className="absolute inset-y-0 left-0 bg-black/15" style={{ width: `${exp.progreso * 100}%` }} />}
                    <span className="relative">{exp.estado === 'grabando' ? `Grabando… ${Math.round(exp.progreso * 100)}%` : exp.blob ? 'Grabar de nuevo' : 'Crear sticker con sonido'}</span>
                  </button>
                  {exp.estado === 'error' && <p className="text-sm" style={{ color: 'var(--acento)' }}>{exp.error}</p>}

                  <AnimatePresence>
                    {exp.blob && exp.estado !== 'grabando' && (
                      <motion.div initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} className="space-y-3 rounded-[20px] bg-suave p-4">
                        <div className="flex items-center gap-4">
                          <video src={exp.url} controls playsInline loop className="h-28 w-28 shrink-0 rounded-2xl bg-black object-cover" />
                          <div className="min-w-0">
                            <p className="font-display text-lg font-bold">¡Listo!</p>
                            <p className="font-mono text-xs text-tenue">sticker-bocina.{exp.ext} · {(exp.blob.size / 1024).toFixed(0)} KB · {seg(exp.len)}</p>
                          </div>
                        </div>
                        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                          <button type="button" className="btn btn-tinta" onClick={compartir}><Icono.compartir />Compartir</button>
                          <button type="button" className="btn btn-borde" onClick={() => descargar(exp.blob, `sticker-bocina.${exp.ext}`)}><Icono.bajar />Descargar video</button>
                          <button type="button" className="btn btn-borde" onClick={() => descargar(exp.wav, 'sonido-sticker.wav')}><Icono.nota />Solo el audio</button>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>

                  <div>
                    <h3 className="font-display text-base font-bold">Cómo añadirlo a tu WhatsApp</h3>
                    <ol className="mt-3 space-y-3">
                      {[
                        ['Guárdalo en tu galería.', 'Toca Compartir y elige “Guardar video” (iPhone) o Descargar video (Android).'],
                        ['Abre un chat y toca el ícono de stickers.', 'Luego toca Crear (el botón +) y elige el video de Bocina.'],
                        ['Revisa el audio.', 'Si WhatsApp no toma el sonido del video, toca el botón de audio arriba del editor y elige “sonido-sticker.wav”.'],
                        ['Toca “Con sonido” y envíalo.', 'Ya enviado, mantenlo presionado y elige Añadir a favoritos para tenerlo siempre a la mano.'],
                      ].map(([a, b], i) => (
                        <li key={i} className="flex gap-3">
                          <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-tinta font-mono text-xs font-medium text-papel">{i + 1}</span>
                          <p className="text-sm"><span className="font-semibold">{a}</span> <span className="text-tenue">{b}</span></p>
                        </li>
                      ))}
                    </ol>
                    <p className="mt-4 rounded-2xl bg-suave p-3 text-xs leading-relaxed text-tenue">
                      WhatsApp no deja que una página web instale stickers directo en la app, por eso el último paso se hace dentro de WhatsApp. Los stickers con sonido se están liberando poco a poco, primero en Android; si aún no ves la opción de audio, actualiza WhatsApp y vuelve a intentarlo.
                    </p>
                  </div>
                </>
              )}

              {iPaso < PASOS.length - 1 && (
                <button type="button" className="btn btn-borde w-full" onClick={() => setPaso(PASOS[iPaso + 1].id)}>Siguiente: {PASOS[iPaso + 1].nombre} →</button>
              )}
            </motion.div>
          </AnimatePresence>
        </section>
      </div>
    </div>
  )
}
