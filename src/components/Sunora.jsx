import { useState, useRef, useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { formatPayback } from '../lib/calculator'
import { buildSafeDesignSummary, hasOnlyDesignNumbers } from '../lib/aiDesignContext'
import styles from './Sunora.module.css'

export default function Sunora() {
  const { t, i18n } = useTranslation()
  const [open, setOpen] = useState(false)
  const [messages, setMessages] = useState([
    { role: 'assistant', text: t('sunora.greeting') }
  ])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [designFacts, setDesignFacts] = useState(null)
  const scrollRef = useRef(null)

  useEffect(() => {
    const handleDesignUpdate = event => setDesignFacts(event.detail)
    window.addEventListener('solarah:design-updated', handleDesignUpdate)
    return () => window.removeEventListener('solarah:design-updated', handleDesignUpdate)
  }, [])

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' })
  }, [messages, loading])

  const SUGGESTIONS = [
    t('sunora.suggestion1'),
    t('sunora.suggestion2'),
    t('sunora.suggestion3'),
    t('sunora.suggestion4'),
  ]

  const langName = i18n.language === 'ar' ? 'Arabic' : 'English'
  const SYSTEM_CONTEXT = `You are Sunora, the AI assistant of Solarah, a free website that gives a first estimate of a solar system.

What Solarah really does:
- Calculator with a guided mode and an expert mode. It estimates panel count, inverter size, battery size, cost, savings and payback. Money is in USD.
- Sun path page: the sun's position for a place and date.
- PDF report in English, and saved reports for signed-in users.
- Equipment page: links to some manufacturers. Solarah sells nothing and has no agreement with them.
- Design review page: a form to ask for a review. A reviewer is not always available.

Rules:
- Reply in ${langName}, in plain language, in under 100 words unless more is needed.
- Never invent engineers, customers, prices, products, partners or features. If something is not listed above, say Solarah does not offer it.
- The results are estimates from regional averages. Say so when it matters.
- Do not recalculate or invent results, and do not turn CO₂ into trees or cars. If payback is null, say exactly: "${formatPayback(null)}"
- Do not give wiring, installation or live-work instructions. Say that a qualified person must do electrical work, that panels are live in daylight, and to follow the manufacturer's manual and local rules.
- If you do not know, say so and suggest asking a qualified installer.`

  const send = async (text) => {
    const userMsg = text ?? input
    if (!userMsg.trim()) return
    setInput('')
    const newMessages = [...messages, { role: 'user', text: userMsg }]
    setMessages(newMessages)
    setLoading(true)

    try {
      const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
      const designContext = designFacts
        ? `\n\nAuthoritative computed design values: ${JSON.stringify(designFacts)}. Use ONLY these values for numerical claims; never invent or recalculate figures.`
        : '\n\nNo computed design is available. Avoid numerical claims and invite the user to run the calculator for system-specific figures.'
      const res = await fetch(`${supabaseUrl}/functions/v1/ai-proxy`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
        },
        body: JSON.stringify({
          stream: true,
          system: SYSTEM_CONTEXT + designContext,
          messages: newMessages.map(m => ({ role: m.role === 'assistant' ? 'assistant' : 'user', content: m.text }))
        })
      })
      
      if (!res.ok) {
        throw new Error(`API error: ${res.status}`)
      }
      
      const reader = res.body.getReader()
      const dec = new TextDecoder()
      let buf = '', full = ''
      
      while (true) {
        const { done, value } = await reader.read()
        if (done) break
        buf += dec.decode(value, { stream: true })
        const lines = buf.split('\n'); buf = lines.pop()
        
        for (const line of lines) {
          if (!line.startsWith('data: ')) continue
          const d = line.slice(6); if (d === '[DONE]') break
          try {
            const j = JSON.parse(d)
            const textDelta = j.candidates?.[0]?.content?.parts?.[0]?.text
            if (textDelta) full += textDelta
          } catch { /* incomplete stream line */ }
        }
      }
      const reply = designFacts
        ? full.trim() && hasOnlyDesignNumbers(full, designFacts) ? full : buildSafeDesignSummary(designFacts)
        : full.trim() && hasOnlyDesignNumbers(full, {}) ? full : t('sunora.errorMsg')
      if (reply !== full) console.warn('Sunora response included unsupported figures; using a safe response')
      setMessages(m => [...m, { role: 'assistant', text: reply }])
    } catch {
      setMessages(m => [...m, { role: 'assistant', text: t('sunora.errorMsg') }])
    }
    setLoading(false)
  }

  return (
    <>
      <button
        className={`${styles.bubble} ${open ? styles.bubbleOpen : ''}`}
        onClick={() => setOpen(o => !o)}
        aria-label={open ? 'Close Sunora assistant' : 'Open Sunora assistant'}
      >
        {open ? <i className="ti ti-x" aria-hidden="true" /> : <i className="ti ti-sparkles" aria-hidden="true" />}
      </button>

      {open && (
        <div className={styles.panel}>
          <div className={styles.header}>
            <div className={styles.headerIcon}><i className="ti ti-sparkles" aria-hidden="true" /></div>
            <div>
              <div className={styles.headerTitle}>{t('sunora.title')}</div>
              <div className={styles.headerSub}>{t('sunora.subtitle')}</div>
            </div>
          </div>

          <div className={styles.body} ref={scrollRef}>
            {messages.map((m, i) => (
              <div key={i} className={`${styles.msg} ${m.role === 'user' ? styles.msgUser : styles.msgBot}`}>
                {m.text}
              </div>
            ))}
            {loading && (
              <div className={`${styles.msg} ${styles.msgBot}`}>
                <span className={styles.dot} /><span className={styles.dot} /><span className={styles.dot} />
              </div>
            )}
            {messages.length === 1 && (
              <div className={styles.suggestions}>
                {SUGGESTIONS.map(s => (
                  <button key={s} className={styles.suggestion} onClick={() => send(s)}>{s}</button>
                ))}
              </div>
            )}
          </div>

          <div className={styles.inputRow}>
            <input
              placeholder={t('sunora.placeholder')}
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && send()}
            />
            <button className={styles.sendBtn} onClick={() => send()} disabled={loading} aria-label="Send message">
              <i className="ti ti-arrow-up" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}
    </>
  )
}
