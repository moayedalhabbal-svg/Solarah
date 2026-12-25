import { useTranslation } from 'react-i18next'
import { SHADING } from '../../data/assumptions.js'
import { MODULES } from '../../data/equipment.js'
import { Choice, Field, NumberField } from './Fields.jsx'
import { ROOF_ICONS } from './icons.js'
import styles from './form.module.css'

const DIRECTIONS = ['180', '135', '225', '90', '270', '45', '315', '0']

export default function RoofStep({ answers: a, update, problems }) {
  const { t } = useTranslation()
  const number = key => ({ value: a[key], problem: problems[key], onChange: e => update({ [key]: e.target.value }) })
  const best = t(`form.directions.${(a.place?.lat ?? 1) >= 0 ? 180 : 0}`)
  return (
    <>
      <Choice label={t('form.roofType')} value={a.roofType} onChange={roofType => update({ roofType })}
        options={['flat', 'pitched', 'ground'].map(value => ({ value, icon: ROOF_ICONS[value], label: t(`form.roofs.${value}`) }))} />
      <Choice label={t('form.roofKnown')} value={a.roofKnown} onChange={roofKnown => update({ roofKnown })} hint={a.roofKnown ? null : t('form.roofUnknownHint')}
        options={[{ value: true, label: t('form.yes') }, { value: false, label: t('form.no') }]} />
      {a.roofKnown && (
        <>
          <div className={styles.pair}>
            <NumberField label={t('form.roofWidth')} {...number('roofWidth')} />
            <NumberField label={t('form.roofDepth')} {...number('roofDepth')} />
          </div>
          <p className={styles.hint}>{t('form.roofSizeHint')}</p>
        </>
      )}
      <div className={styles.pair}>
        {(a.roofType === 'pitched' || a.mode === 'expert') && (
          <NumberField optional label={t(a.roofType === 'pitched' ? 'form.pitch' : 'form.tilt')} hint={t(a.roofType === 'pitched' ? 'form.pitchHint' : 'form.tiltHint')} {...number('tilt')} />
        )}
        {(a.roofType === 'pitched' || a.mode === 'expert') && (
          <Field as="select" label={t('form.direction')} value={a.azimuth} onChange={e => update({ azimuth: e.target.value })}>
            <option value="">{t('form.directionBest', { direction: best })}</option>
            {DIRECTIONS.map(d => <option key={d} value={d}>{t(`form.directions.${d}`)}</option>)}
          </Field>
        )}
      </div>
      <Choice label={t('form.shading')} value={a.shading} onChange={shading => update({ shading })}
        options={Object.keys(SHADING).map(value => ({ value, label: t(`form.shadings.${value}`) }))} />
      {a.mode === 'expert' && (
        <>
          <Field as="select" label={t('form.phases')} value={a.phases} onChange={e => update({ phases: e.target.value })}>
            <option value="">{t('form.phasesAuto')}</option>
            <option value="1">{t('form.phase1')}</option>
            <option value="3">{t('form.phase3')}</option>
          </Field>
          <div className={styles.pair}>
            <NumberField optional label={t('form.dcLength')} placeholder="20" {...number('dcLength')} />
            <NumberField optional label={t('form.acLength')} placeholder="15" {...number('acLength')} />
          </div>
          <div className={styles.pair}>
            <NumberField optional label={t('form.setback')} placeholder="0.5" {...number('setback')} />
            <Field as="select" label={t('form.module')} value={a.moduleId} onChange={e => update({ moduleId: e.target.value })}>
              <option value="">{t('form.moduleAuto')}</option>
              {MODULES.map(m => <option key={m.id} value={m.id}>{m.maker} {m.model} ({m.powerW} W)</option>)}
            </Field>
          </div>
        </>
      )}
    </>
  )
}
