import { useId } from 'react'

export const isEmail = value => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim())

// A label tied to its input, select or textarea.
export default function FormField({ label, as: Tag = 'input', children, ...props }) {
  const id = useId()
  return (
    <div className="field">
      <label htmlFor={id}>{label}{props.required && <span aria-hidden="true"> *</span>}</label>
      {children ? <Tag id={id} {...props}>{children}</Tag> : <Tag id={id} {...props} />}
    </div>
  )
}
