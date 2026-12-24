import { useState, useRef, useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { ArrowUp, Sparkles, X } from 'lucide-react'
import { aiFacts, hasOnlyKnownNumbers } from '../lib/aiFacts.js'
import { useDesign } from '../lib/DesignContext.jsx'
import { useFormat } from '../lib/format.js'
import { verdictLines } from '../lib/verdict.js'
import styles from './Sunora.module.css'

// The server refuses longer talks and longer messages. See supabase/functions/ai-proxy.
const HISTORY = 8
const MAX_CHARS = 4000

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

  const send = async (text) => {
    const userMsg = text ?? input
    if (!userMsg.trim()) return
    setInput('')
    const newMessages = [...messages, { role: 'user', text: userMsg }]
    setMessages(newMessages)
    setLoading(true)

    try {
      const { askAssistant } = await import('../lib/supabase')
      const facts = design ? aiFacts(design) : null
      const answer = await askAssistant({
        language: i18n.language === 'ar' ? 'ar' : 'en', facts,
        messages: newMessages.slice(-HISTORY).map(m => ({ role: m.role, content: m.text.slice(0, MAX_CHARS) })),
      })
      let reply = { text: t('sunora.noNumbers') }
      if (hasOnlyKnownNumbers(answer.text, facts ?? {})) reply = { text: answer.text, source: t('sunora.byAi', answer) }
      else if (design) reply = { text: [t('sunora.safe'), ...verdictLines(design, t, f)].join('\n\n'), source: t('sunora.byCalculator') }
      setMessages(m => [...m, { role: 'assistant', ...reply }])
    } catch (error) {
      console.warn('The assistant did not answer:', error.message)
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
                {m.source && <p className={styles.source}>{m.source}</p>}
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
