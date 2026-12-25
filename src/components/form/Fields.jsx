import { useId } from 'react'
import { useTranslation } from 'react-i18next'
import styles from './form.module.css'

export function FieldError({ id, problem }) {
  const { t } = useTranslation()
  if (!problem) return null
  const [key, values] = problem
  return <p id={id} className={styles.error}>{t(`errors.${key}`, values)}</p>
}

/** Label, control, hint and error, tied together for screen readers. */
export function Field({ label, hint, problem, optional, as: Tag = 'input', children, ...props }) {
  const { t } = useTranslation()
  const id = useId()
  const described = [hint && `${id}-hint`, problem && `${id}-error`].filter(Boolean).join(' ') || undefined
  const control = { id, className: styles.control, 'aria-invalid': Boolean(problem), 'aria-describedby': described, ...props }
  return (
    <div className={styles.field}>
      <label htmlFor={id} className={styles.label}>{label}{props.required && <span aria-hidden="true"> *</span>}{optional && <span className={styles.optional}> ({t('form.optional')})</span>}</label>
      {children ? <Tag {...control}>{children}</Tag> : <Tag {...control} />}
      {hint && <p id={`${id}-hint`} className={styles.hint}>{hint}</p>}
      <FieldError id={`${id}-error`} problem={problem} />
    </div>
  )
}

export const NumberField = props => <Field type="text" inputMode="decimal" autoComplete="off" dir="ltr" {...props} />

/** Radio buttons drawn as tiles. options: [{ value, label, hint, icon }]. With icons the tiles are pictures. */
export function Choice({ label, options, value, onChange, hint, problem }) {
  const id = useId()
  return (
    <fieldset className={styles.fieldset} aria-describedby={problem ? `${id}-error` : undefined}>
      <legend className={styles.label}>{label}</legend>
      <div className={styles.tiles}>
        {options.map(option => (
          <label key={option.value} className={styles.tile} data-picture={Boolean(option.icon) || undefined}>
            <input type="radio" name={id} value={option.value} checked={value === option.value} onChange={() => onChange(option.value)} />
            {option.icon && <span className={styles.tileIcon}><option.icon size={26} strokeWidth={1.7} aria-hidden="true" /></span>}
            <span className={styles.tileText}>
              <span className={styles.tileLabel}>{option.label}</span>
              {option.hint && <span className={styles.tileHint}>{option.hint}</span>}
            </span>
          </label>
        ))}
      </div>
      {hint && <p className={styles.hint}>{hint}</p>}
      <FieldError id={`${id}-error`} problem={problem} />
    </fieldset>
  )
}
