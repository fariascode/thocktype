import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { reducedMotion } from './motion'

// Falling green characters behind the page for the Matrix theme. A canvas, because CSS can't draw real characters.
// Cheap on purpose: ~18 frames a second, one pixel per CSS pixel, faint, paused when the tab is hidden.
const CHARS = 'ｱｲｳｴｵｶｷｸｹｺｻｼｽｾｿﾀﾁﾂﾃﾄﾅﾆﾇﾈﾉﾊﾋﾌﾍﾎ0123456789'
const SIZE = 18

function MatrixRain() {
  const cv = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const canvas = cv.current!, ctx = canvas.getContext('2d')!
    let drops: number[] = [], timer = 0
    const resize = () => {
      canvas.width = innerWidth; canvas.height = innerHeight
      ctx.fillStyle = '#030b05'; ctx.fillRect(0, 0, canvas.width, canvas.height)
      drops = Array.from({ length: Math.ceil(canvas.width / SIZE) }, () => -Math.random() * 40)
    }
    const frame = () => {
      ctx.fillStyle = 'rgba(3, 11, 5, .13)' // each frame fades the last one: that is the trail
      ctx.fillRect(0, 0, canvas.width, canvas.height)
      ctx.font = `${SIZE - 2}px monospace`
      drops.forEach((y, i) => {
        const ch = CHARS[Math.floor(Math.random() * CHARS.length)]
        ctx.fillStyle = y % 7 < 1 ? '#d7ffe4' : '#2cff7a' // the head of a trail is brighter
        ctx.fillText(ch, i * SIZE, y * SIZE)
        drops[i] = y * SIZE > canvas.height && Math.random() > 0.975 ? 0 : y + 1
      })
    }
    const start = () => { if (!timer && !reducedMotion()) timer = window.setInterval(frame, 55) }
    const stop = () => { clearInterval(timer); timer = 0 }
    const onVisible = () => (document.hidden ? stop() : start())
    resize()
    if (reducedMotion()) for (let i = 0; i < 40; i++) frame() // a still picture of the rain
    else start()
    addEventListener('resize', resize)
    document.addEventListener('visibilitychange', onVisible)
    return () => { stop(); removeEventListener('resize', resize); document.removeEventListener('visibilitychange', onVisible) }
  }, [])
  return <canvas ref={cv} className="fx-matrix" aria-hidden />
}

// Sakura: 18 petals falling. Plain elements animated with transform only (src/index.css), so the browser handles them on the GPU and
// JavaScript does nothing after the first render. Values come from a fixed formula, so every visit looks the same.
const rnd = (i: number, n: number) => { const x = Math.sin(i * 12.9898 + n * 78.233) * 43758.5453; return x - Math.floor(x) }
const PETALS = Array.from({ length: 18 }, (_, i) => ({ x: rnd(i, 1) * 100, s: 12 + rnd(i, 2) * 14, d: 15 + rnd(i, 3) * 15, delay: -rnd(i, 4) * 30, drift: (rnd(i, 5) - 0.4) * 28, sw: 3 + rnd(i, 6) * 3 }))
function Petals() {
  return (
    <div className="fx-petals" aria-hidden>
      {PETALS.map((p, i) => (
        <i key={i} style={{ '--x': `${p.x}%`, '--s': `${p.s}px`, '--d': `${p.d}s`, '--delay': `${p.delay}s`, '--drift': `${p.drift}vw` } as CSSProperties}>
          <b style={{ '--sw': `${p.sw}s` } as CSSProperties} />
        </i>
      ))}
    </div>
  )
}

// Liquid glass: the light on a panel follows the pointer. One passive listener, one write per frame, only while that theme is on.
function useLiquidPointer(on: boolean) {
  useEffect(() => {
    if (!on) return
    let raf = 0, ev: PointerEvent | null = null
    const move = (e: PointerEvent) => {
      ev = e
      if (raf) return
      raf = requestAnimationFrame(() => {
        raf = 0
        const el = (ev?.target as Element | null)?.closest<HTMLElement>('.card, .status, .settings, .auth, .palette')
        if (!el || !ev) return
        const r = el.getBoundingClientRect()
        el.style.setProperty('--mx', `${ev.clientX - r.left}px`); el.style.setProperty('--my', `${ev.clientY - r.top}px`)
      })
    }
    document.addEventListener('pointermove', move, { passive: true })
    return () => { document.removeEventListener('pointermove', move); cancelAnimationFrame(raf) }
  }, [on])
}

// Watches <html data-theme / data-fx> (the settings panel and the theme previews change them directly) and mounts what a theme needs.
export default function FxHost() {
  const read = () => (document.documentElement.dataset.fx === 'on' ? document.documentElement.dataset.theme ?? '' : '')
  const [theme, setTheme] = useState(read) // the theme whose effects are running, or '' when effects are off
  useEffect(() => {
    const obs = new MutationObserver(() => setTheme(read()))
    obs.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme', 'data-fx'] })
    setTheme(read())
    return () => obs.disconnect()
  }, [])
  useLiquidPointer(theme === 'liquid')
  return theme === 'matrix' ? <MatrixRain /> : theme === 'sakura' ? <Petals /> : null
}
