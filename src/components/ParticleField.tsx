'use client'

import { useEffect, useRef } from 'react'

type Point = { x: number; y: number; vx: number; vy: number; r: number; gold: boolean }
type Wave = { x: number; y: number; age: number }
type Spark = { x: number; y: number; vx: number; vy: number; age: number }

export default function ParticleField() {
  const canvas = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const el = canvas.current
    const host = el?.parentElement
    const context = el?.getContext('2d', { alpha: true })
    if (!el || !host || !context) return
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
    const coarse = window.matchMedia('(pointer: coarse)')
    let width = 0,
      height = 0,
      frame = 0,
      last = 0,
      visible = true
    let points: Point[] = [],
      waves: Wave[] = [],
      sparks: Spark[] = []
    let pointer = { x: -1000, y: -1000 }
    let seed = 94
    const random = () => {
      seed = (seed * 16807) % 2147483647
      return (seed - 1) / 2147483646
    }
    function paint(delta = 1) {
      if (!context) return
      context.clearRect(0, 0, width, height)
      for (const p of points) {
        if (!motion.matches) {
          const dx = p.x - pointer.x,
            dy = p.y - pointer.y,
            distance = Math.hypot(dx, dy)
          if (distance < 135 && distance > 1) {
            p.x += (dx / distance) * 1.2 * delta
            p.y += (dy / distance) * 1.2 * delta
          }
          p.x += p.vx * delta
          p.y += p.vy * delta
          if (p.x < 0) p.x = width
          if (p.x > width) p.x = 0
          if (p.y < 0) p.y = height
          if (p.y > height) p.y = 0
        }
        const proximity = Math.max(0, 1 - Math.hypot(p.x - pointer.x, p.y - pointer.y) / 180)
        context.beginPath()
        context.arc(p.x, p.y, p.r + proximity * 0.9, 0, Math.PI * 2)
        context.fillStyle = p.gold ? 'rgba(255,204,105,.84)' : 'rgba(151,199,255,.65)'
        context.fill()
      }
      for (let i = 0; i < points.length; i++)
        for (let j = i + 1; j < points.length; j++) {
          const a = points[i],
            b = points[j],
            distance = Math.hypot(a.x - b.x, a.y - b.y)
          if (distance > 116) continue
          context.beginPath()
          context.moveTo(a.x, a.y)
          context.lineTo(b.x, b.y)
          context.strokeStyle = 'rgba(144,195,255,' + 0.16 * (1 - distance / 116) + ')'
          context.lineWidth = 0.7
          context.stroke()
        }
      for (const w of waves) {
        w.age += delta
        context.beginPath()
        context.arc(w.x, w.y, 8 + w.age * 2.6, 0, Math.PI * 2)
        context.strokeStyle = 'rgba(255,204,105,' + Math.max(0, 1 - w.age / 45) * 0.6 + ')'
        context.lineWidth = 1.4
        context.stroke()
      }
      waves = waves.filter((w) => w.age < 45)
      for (const s of sparks) {
        s.age += delta
        s.x += s.vx * delta
        s.y += s.vy * delta
        context.beginPath()
        context.arc(s.x, s.y, 1.8, 0, Math.PI * 2)
        context.fillStyle = 'rgba(255,212,130,' + Math.max(0, 1 - s.age / 35) + ')'
        context.fill()
      }
      sparks = sparks.filter((s) => s.age < 35)
    }
    function loop(time: number) {
      if (!visible || document.hidden || motion.matches) {
        frame = 0
        return
      }
      if (time - last > 32) {
        paint(Math.min((time - last) / 33, 2))
        last = time
      }
      frame = requestAnimationFrame(loop)
    }
    const resume = () => {
      if (frame) cancelAnimationFrame(frame)
      frame = 0
      last = performance.now()
      if (visible && !document.hidden && !motion.matches) frame = requestAnimationFrame(loop)
      else paint(0)
    }
    const resize = () => {
      const rect = host.getBoundingClientRect()
      width = rect.width
      height = rect.height
      const scale = Math.min(window.devicePixelRatio || 1, 2)
      el.width = Math.round(width * scale)
      el.height = Math.round(height * scale)
      context.setTransform(scale, 0, 0, scale, 0, 0)
      seed = 94
      points = Array.from({ length: coarse.matches ? 28 : 65 }, () => ({
        x: random() * width,
        y: random() * height,
        vx: (random() - 0.5) * 0.24,
        vy: (random() - 0.5) * 0.24,
        r: 0.7 + random() * 1.2,
        gold: random() > 0.8,
      }))
      paint(0)
    }
    const move = (event: PointerEvent) => {
      if (motion.matches || coarse.matches) return
      const box = host.getBoundingClientRect()
      pointer = { x: event.clientX - box.left, y: event.clientY - box.top }
      host.style.setProperty('--mouse-x', (pointer.x / width) * 100 + '%')
      host.style.setProperty('--mouse-y', (pointer.y / height) * 100 + '%')
      host.style.setProperty('--tilt-x', (pointer.y / height - 0.5) * -5 + 'deg')
      host.style.setProperty('--tilt-y', (pointer.x / width - 0.5) * 8 + 'deg')
    }
    const leave = () => {
      pointer = { x: -1000, y: -1000 }
      host.style.setProperty('--tilt-x', '0deg')
      host.style.setProperty('--tilt-y', '0deg')
    }
    const click = (event: PointerEvent) => {
      if (motion.matches || (event.target as Element).closest('a,button')) return
      const rect = host.getBoundingClientRect(),
        x = event.clientX - rect.left,
        y = event.clientY - rect.top
      waves = [...waves.slice(-3), { x, y, age: 0 }]
      for (let i = 0; i < 12; i++) {
        const angle = (Math.PI * 2 * i) / 12
        sparks.push({ x, y, vx: Math.cos(angle) * 1.5, vy: Math.sin(angle) * 1.5, age: 0 })
      }
    }
    const ro = new ResizeObserver(resize)
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      resume()
    })
    ro.observe(host)
    io.observe(host)
    host.addEventListener('pointermove', move, { passive: true })
    host.addEventListener('pointerleave', leave)
    host.addEventListener('pointerdown', click, { passive: true })
    motion.addEventListener('change', resume)
    document.addEventListener('visibilitychange', resume)
    resize()
    resume()
    return () => {
      cancelAnimationFrame(frame)
      ro.disconnect()
      io.disconnect()
      host.removeEventListener('pointermove', move)
      host.removeEventListener('pointerleave', leave)
      host.removeEventListener('pointerdown', click)
      motion.removeEventListener('change', resume)
      document.removeEventListener('visibilitychange', resume)
    }
  }, [])
  return <canvas className="particle-field" ref={canvas} aria-hidden="true" />
}
