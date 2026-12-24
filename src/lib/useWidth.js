import { useEffect, useRef, useState } from 'react'

/** Width of an element in pixels, so chart text keeps its real size on every screen. */
export function useWidth() {
  const ref = useRef(null)
  const [width, setWidth] = useState(640)
  useEffect(() => {
    const measure = () => { if (ref.current?.clientWidth) setWidth(ref.current.clientWidth) }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(ref.current)
    return () => observer.disconnect()
  }, [])
  return [ref, width]
}
