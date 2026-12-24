import { useTranslation } from 'react-i18next'
import { SHADING } from '../../data/assumptions.js'
import { currencyOf } from '../../lib/answers.js'
import { stepProblems, STEPS } from '../../lib/validateAnswers.js'
import { Field, NumberField } from '../form/Fields.jsx'
import form from '../form/form.module.css'
import styles from './result.module.css'

/** The inputs people most want to test, on the results page. Expert mode has more of them. */
export default function TryPanel({ answers: a, update, failed }) {
  const { t } = useTranslation()
  const currency = currencyOf(a)
  const problems = Object.assign({}, ...STEPS.map(step => stepProblems(step, a)))
  const number = key => ({ value: a[key], problem: problems[key], optional: true, onChange: e => update({ [key]: e.target.value }) })
  const expert = a.mode === 'expert', grid = a.connection !== 'offGrid'
  return (
    <div className={styles.try}>
      <h3>{t('result.assumptions.tryTitle')}</h3>
      <p className={styles.small}>{t('result.assumptions.tryHint')}</p>
      {failed && <p className={styles.alert} role="alert">{t('result.kept')} {failed}</p>}
      <div className={form.pair}>
        <NumberField label={t('form.price', { currency })} {...number('price')} />
        <Field as="select" label={t('form.shading')} value={a.shading} onChange={e => update({ shading: e.target.value })}>
          {Object.keys(SHADING).map(id => <option key={id} value={id}>{t(`form.shadings.${id}`)}</option>)}
        </Field>
        {expert && (
          <>
            {grid && <NumberField label={t('form.exportPrice', { currency })} {...number('exportPrice')} />}
            <NumberField label={t('form.panelCount')} {...number('panelCount')} />
            <NumberField label={t('form.discountRate')} placeholder="7" {...number('discountRate')} />
            <NumberField label={t('form.escalation')} placeholder="0" {...number('escalation')} />
            <NumberField label={t('form.dcLength')} placeholder="20" {...number('dcLength')} />
            <NumberField label={t('form.acLength')} placeholder="15" {...number('acLength')} />
          </>
        )}
      </div>
      {!expert && <button type="button" className={form.linkButton} onClick={() => update({ mode: 'expert' })}>{t('result.assumptions.more')}</button>}
    </div>
  )
}
