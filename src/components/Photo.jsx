import { useState } from 'react'
import { PHOTOS } from '../lib/photos.js'

/** A decorative photo that fills its box. If it cannot load, the box keeps its own colour. */
export default function Photo({ name, className, eager = false }) {
  const [failed, setFailed] = useState(false)
  if (failed) return null
  const url = PHOTOS[name]
  return (
    <img className={className} src={url(1600)} srcSet={`${url(800)} 800w, ${url(1600)} 1600w, ${url(2400)} 2400w`} sizes="100vw" alt=""
      loading={eager ? 'eager' : 'lazy'} decoding="async" onError={() => setFailed(true)} />
  )
}
