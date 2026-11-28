import { useEffect, useState } from 'react'

type IdleWindow = Window & {
  requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number
  cancelIdleCallback?: (handle: number) => void
}

// 过渡动画优先：先整页骨架扫描，等页面入场动画结束后再按批在空闲帧挂载重内容
export function useProgressive(total: number, batch = 2, initialDelay = 420) {
  const [count, setCount] = useState(0)

  useEffect(() => {
    setCount(0)
    if (total <= 0) return
    const w = window as IdleWindow
    let current = 0
    let cancelled = false
    let idleHandle = 0
    const step = () => {
      if (cancelled) return
      current = Math.min(total, current + batch)
      setCount(current)
      if (current < total) schedule()
    }
    const schedule = () => {
      idleHandle = w.requestIdleCallback ? w.requestIdleCallback(step, { timeout: 240 }) : window.setTimeout(step, 48)
    }
    const timer = window.setTimeout(schedule, initialDelay)
    return () => {
      cancelled = true
      window.clearTimeout(timer)
      if (w.cancelIdleCallback) w.cancelIdleCallback(idleHandle)
      else window.clearTimeout(idleHandle)
    }
  }, [total, batch, initialDelay])

  return count
}