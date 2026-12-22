import { useEffect, useRef } from 'react'
import gsap from 'gsap'

export default function AnimatedNumber({ value, format, className = '' }) {
  const ref = useRef(null)
  const previous = useRef(value)
  const formatter = useRef(format)

  formatter.current = format

  useEffect(() => {
    const node = ref.current
    if (!node) return undefined
    const reduced = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches)
    if (reduced) {
      node.textContent = formatter.current(value)
      previous.current = value
      return undefined
    }
    const state = { value: previous.current }
    const tween = gsap.to(state, {
      value,
      duration: 0.55,
      ease: 'power2.out',
      onUpdate: () => {
        node.textContent = formatter.current(state.value)
      },
      onComplete: () => {
        node.textContent = formatter.current(value)
      },
    })
    previous.current = value
    return () => tween.kill()
  }, [value])

  return (
    <span ref={ref} className={className}>
      {format(value)}
    </span>
  )
}
