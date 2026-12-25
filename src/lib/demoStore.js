// What someone tried in the demo marketplace and the demo calendar. It stays in this browser and
// is never sent anywhere, because the products and the engineers do not exist.
import { useCallback, useState } from 'react'
import { DEMO_ENGINEERS, DEMO_PRODUCTS } from '../data/demo.js'

const KEY = 'solarah-demo'
const EMPTY = { booking: null, list: [] }

function read() {
  try {
    const { booking, list } = JSON.parse(localStorage.getItem(KEY)) ?? {}
    const known = booking && DEMO_ENGINEERS.some(e => e.id === booking.engineer) && !Number.isNaN(Date.parse(booking.date))
    return { booking: known ? booking : null, list: Array.isArray(list) ? list.filter(id => DEMO_PRODUCTS.some(p => p.id === id)) : [] }
  } catch { return EMPTY }
}

export function useDemo() {
  const [demo, setDemo] = useState(read)
  const change = useCallback(part => setDemo(now => {
    const next = { ...now, ...part }
    try { localStorage.setItem(KEY, JSON.stringify(next)) } catch { /* private mode: it lasts for this visit */ }
    return next
  }), [])
  return [demo, change]
}
