import { useState, useRef, useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { ArrowUp, Sparkles, X } from 'lucide-react'
import { aiFacts, hasOnlyKnownNumbers } from '../lib/aiFacts.js'
import { useDesign } from '../lib/DesignContext.jsx'
import { useFormat } from '../lib/format.js'
import { verdictLines } from '../lib/verdict.js'
import styles from './Sunora.module.css'

export default function Sunora() {
  const { t, i18n } = useTranslation()
  const [open, setOpen] = useState(false)
  const [messages, setMessages] = useState([
    { role: 'assistant', text: t('sunora.greeting') }
  ])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const { design } = useDesign()
  const f = useFormat()
  const scrollRef = useRef(null)
  const bubble = useRef(null)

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
- Calculator with a simple and an expert mode. It simulates every hour of a typical year with NASA POWER weather and compares sizes with and without a battery. Prices come from published ranges, in the user's local currency.
- Sun path page: the sun's position for a place and date.
- A report that can be saved as a PDF, a parts list, drawings, and saved designs for signed-in users.
- Equipment page: the real panels, inverters and batteries that the calculator checks designs with, with datasheet links. It is not a recommendation. Solarah sells nothing and has no agreement with any maker.
- Design review page: a form to ask for a review. A reviewer is not always available.

Rules:
- Reply in ${langName}${i18n.language === 'ar' ? ' (write the site name as سولارا)' : ''}, in plain language, in under 100 words unless more is needed.
- Never invent engineers, customers, prices, products, partners or features. If something is not listed above, say Solarah does not offer it.
- The results are a first estimate, not an engineering design. Say so when it matters.
- Do not recalculate or invent results, and do not turn CO₂ into trees or cars. If paybackYears is null, say that the price is not repaid within the study period.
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
      const facts = design ? aiFacts(design) : {}
      const designContext = design
        ? `\n\nThe computed design: ${JSON.stringify(facts)}. Use ONLY these values for numbers. Never invent or recalculate figures.`
        : '\n\nNo design is on the page. Avoid numbers and invite the user to run the calculator.'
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
      const trusted = full.trim() && hasOnlyKnownNumbers(full, facts)
      const reply = trusted ? full : design ? [t('sunora.safe'), ...verdictLines(design, t, f)].join('\n\n') : t('sunora.errorMsg')
      setMessages(m => [...m, { role: 'assistant', text: reply }])
    } catch {
      setMessages(m => [...m, { role: 'assistant', text: t('sunora.errorMsg') }])
    }
    setLoading(false)
  }

  return (
    <>
      <button
        ref={bubble}
        type="button"
        className={styles.bubble}
        onClick={() => setOpen(o => !o)}
        aria-expanded={open}
        aria-label={t(open ? 'sunora.close' : 'sunora.open')}
      >
        {open ? <X aria-hidden="true" /> : <Sparkles aria-hidden="true" />}
      </button>

      {open && (
        <section className={styles.panel} aria-label={t('sunora.title')} onKeyDown={e => { if (e.key === 'Escape') { setOpen(false); bubble.current?.focus() } }}>
          <div className={styles.header}>
            <h2>{t('sunora.title')}</h2>
            <p>{t('sunora.subtitle')}</p>
          </div>

          <div className={styles.body} ref={scrollRef} role="log" tabIndex={0} aria-label={t('sunora.title')}>
            {messages.map((m, i) => (
              <div key={i} className={`${styles.msg} ${m.role === 'user' ? styles.msgUser : styles.msgBot}`}>
                {m.text}
              </div>
            ))}
            {loading && (
              <div className={`${styles.msg} ${styles.msgBot}`} aria-label={t('app.loading')} role="status">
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
              maxLength={2000}
              aria-label={t('sunora.placeholder')}
              placeholder={t('sunora.placeholder')}
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && send()}
            />
            <button className={styles.sendBtn} onClick={() => send()} disabled={loading} aria-label={t('sunora.send')}>
              <ArrowUp size={18} aria-hidden="true" />
            </button>
          </div>
        </section>
      )}
    </>
  )
}
