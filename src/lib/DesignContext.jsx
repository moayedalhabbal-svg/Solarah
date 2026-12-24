import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { DEFAULT_ANSWERS, loadAnswers, storeAnswers, toEngineInputs } from './answers.js'

const DesignContext = createContext(null)
const IDLE = { status: 'idle', design: null, errors: [], calculatedFrom: null }

/** Loads the solar year and the engine on demand, then calculates. */
async function calculate(answers) {
  const inputs = toEngineInputs(answers)
  if (!answers.place) return { ok: false, errors: ['locationMissing'] }
  const [{ computeDesign }, { loadResource }] = await Promise.all([import('../engine/design.js'), import('../data/solarResource.js')])
  const resource = await loadResource(answers.place)
  return computeDesign(inputs, { resource })
}

/** Keeps the answers for the whole visit and holds the latest result. */
export function DesignProvider({ children }) {
  const [answers, setAnswers] = useState(loadAnswers)
  const [state, setState] = useState(IDLE)
  const latest = useRef(0)

  useEffect(() => { storeAnswers(answers) }, [answers])

  const update = useCallback(change => setAnswers(a => ({ ...a, ...change })), [])
  const replace = useCallback(next => setAnswers(next), [])
  const reset = useCallback(() => {
    setAnswers(a => ({ ...DEFAULT_ANSWERS, mode: a.mode }))
    setState(IDLE)
  }, [])

  /** `keep` leaves the last design on screen if the new answers cannot be calculated. */
  const run = useCallback(async (next, { keep = false } = {}) => {
    const id = ++latest.current
    setState(s => ({ ...s, status: 'loading', design: keep ? s.design : null }))
    let outcome
    try {
      const design = await calculate(next)
      outcome = design.ok ? { status: 'ready', design, errors: [] } : { status: 'invalid', design: null, errors: design.errors }
    } catch (error) {
      console.error('The design could not be calculated:', error)
      outcome = { status: 'error', design: null, errors: [] }
    }
    // A newer calculation has started, so this one is out of date.
    if (id !== latest.current) return
    setState(s => ({ ...outcome, design: outcome.design ?? (keep ? s.design : null), calculatedFrom: next }))
  }, [])

  const value = useMemo(() => ({ answers, update, replace, reset, run, ...state }), [answers, update, replace, reset, run, state])
  return <DesignContext.Provider value={value}>{children}</DesignContext.Provider>
}

export const useDesign = () => useContext(DesignContext)
