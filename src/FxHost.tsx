import { useEffect, useRef, useState } from 'react'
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

// Watches <html data-theme / data-fx> (the settings panel and the theme previews change them directly) and mounts what a theme needs.
export default function FxHost() {
  const read = () => document.documentElement.dataset.theme === 'matrix' && document.documentElement.dataset.fx === 'on'
  const [matrix, setMatrix] = useState(read)
  useEffect(() => {
    const obs = new MutationObserver(() => setMatrix(read()))
    obs.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme', 'data-fx'] })
    setMatrix(read())
    return () => obs.disconnect()
  }, [])
  return matrix ? <MatrixRain /> : null
}
