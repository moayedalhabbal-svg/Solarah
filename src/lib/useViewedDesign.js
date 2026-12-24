import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useLocation, useSearchParams } from 'react-router-dom'
import { acceptAnswers, decodeAnswers } from './answers.js'
import { useDesign } from './DesignContext.jsx'
import { firstBadStep } from './validateAnswers.js'

const TYPING_PAUSE_MS = 500

/**
 * The design a results page shows: the visitor's own, one from a shared link (?d=), or a saved one
 * passed in the navigation state. Opened designs never overwrite the visitor's own answers.
 */
export function useViewedDesign() {
  const { answers: own, update: updateOwn, run, status, design, errors, calculatedFrom } = useDesign()
  const [search] = useSearchParams()
  const { state } = useLocation()
  const link = search.get('d'), passed = state?.answers
  const kind = link ? 'shared' : passed ? state.kind ?? 'saved' : 'own'
  const opened = useMemo(() => (link ? decodeAnswers(link) : passed ? acceptAnswers(passed) : null), [link, passed])
  const [changes, setChanges] = useState(null)
  const answers = useMemo(() => (kind === 'own' ? own : opened && { ...opened, ...changes }), [kind, own, opened, changes])
  const update = useCallback(change => (kind === 'own' ? updateOwn(change) : setChanges(c => ({ ...c, ...change }))), [kind, updateOwn])

  const problem = !answers ? 'badLink' : kind === 'own' && !answers.place ? 'none' : firstBadStep(answers) ? 'unfinished' : null
  const started = useRef(false)
  // Another opened design starts afresh, so the one before is never shown under its name.
  useEffect(() => { setChanges(null); started.current = false }, [opened])
  useEffect(() => {
    if (problem || calculatedFrom === answers) { started.current = true; return }
    // The first calculation starts at once. Later ones wait for a pause in typing.
    const wait = started.current ? TYPING_PAUSE_MS : 0
    const timer = setTimeout(() => { run(answers, { keep: started.current }); started.current = true }, wait)
    return () => clearTimeout(timer)
  }, [answers, problem, calculatedFrom, run])

  return { kind, answers, update, problem, status, design: calculatedFrom === answers || started.current ? design : null, errors, retry: () => run(answers) }
}
