import { useTranslation } from 'react-i18next'
import { currencyOf } from '../../lib/answers.js'
import { Choice, NumberField } from './Fields.jsx'
import { GOAL_ICONS } from './icons.js'
import styles from './form.module.css'

const BACKUP_SETS = [['small', '0.5'], ['medium', '2'], ['large', '4']]

export default function GoalStep({ answers: a, update, problems }) {
  const { t } = useTranslation()
  const expert = a.mode === 'expert'
  const offGrid = a.connection === 'offGrid'
  const number = key => ({ value: a[key], problem: problems[key], onChange: e => update({ [key]: e.target.value }) })
  return (
    <>
      {offGrid ? <p className={styles.note}>{t('form.offGridGoal')}</p> : (
        <Choice label={t('form.goal')} value={a.goal} onChange={goal => update({ goal })}
          options={['lowestCost', 'backup', 'maxSolar'].map(value => ({ value, icon: GOAL_ICONS[value], label: t(`form.goals.${value}`), hint: t(`form.goalHints.${value}`) }))} />
      )}
      {a.goal === 'backup' && !offGrid && (
        <>
          {a.sector === 'residential' && (
            <Choice label={t('form.backupKeep')} value={a.backupKw} onChange={backupKw => update({ backupKw })}
              options={BACKUP_SETS.map(([id, value]) => ({ value, label: t(`form.backupSets.${id}`) }))} />
          )}
          <div className={styles.pair}>
            <NumberField label={t('form.backupKw')} {...number('backupKw')} />
            <NumberField label={t('form.backupHours')} {...number('backupHours')} />
          </div>
        </>
      )}
      {expert && (
        <>
          {!offGrid && a.goal !== 'backup' && (
            <Choice label={t('form.battery')} value={a.battery} onChange={battery => update({ battery })}
              options={['auto', 'yes', 'no'].map(value => ({ value, label: t(`form.batteries.${value}`) }))} />
          )}
          <NumberField optional label={t('form.panelCount')} hint={t('form.panelCountHint')} {...number('panelCount')} />
          {!offGrid && <NumberField optional label={t('form.exportPrice', { currency: currencyOf(a) })} hint={t('form.exportHint')} {...number('exportPrice')} />}
          <div className={styles.pair}>
            <NumberField optional label={t('form.discountRate')} hint={t('form.discountHint')} {...number('discountRate')} />
            <NumberField optional label={t('form.escalation')} hint={t('form.escalationHint')} {...number('escalation')} />
          </div>
        </>
      )}
    </>
  )
}
