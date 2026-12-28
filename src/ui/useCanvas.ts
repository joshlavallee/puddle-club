import { useEffect, useRef } from 'react'

export interface CanvasFrame { pen: CanvasRenderingContext2D; width: number; height: number; time: number; delta: number; isCalm: boolean }

const calmQuery = window.matchMedia('(prefers-reduced-motion: reduce)')

/** A canvas that fills its box, stays sharp, and draws every frame until it leaves the page. */
export function useCanvas(draw: (frame: CanvasFrame) => void) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const drawRef = useRef(draw)
  useEffect(() => { drawRef.current = draw })
  useEffect(() => {
    const canvas = canvasRef.current
    const pen = canvas?.getContext('2d')
    if (!canvas || !pen) return
    const start = performance.now()
    let last = start
    let request = 0
    const step = (now: number) => {
      request = requestAnimationFrame(step)
      const { clientWidth: width, clientHeight: height } = canvas
      if (width === 0 || height === 0) return
      const scale = Math.min(window.devicePixelRatio, 2)
      const [wide, tall] = [Math.round(width * scale), Math.round(height * scale)]
      if (canvas.width !== wide || canvas.height !== tall) Object.assign(canvas, { width: wide, height: tall })
      pen.setTransform(scale, 0, 0, scale, 0, 0)
      drawRef.current({ pen, width, height, time: Math.max(now - start, 0) / 1000, delta: Math.min(Math.max(now - last, 0) / 1000, 0.1), isCalm: calmQuery.matches })
      last = now
    }
    request = requestAnimationFrame(step)
    return () => cancelAnimationFrame(request)
  }, [])
  return canvasRef
}
