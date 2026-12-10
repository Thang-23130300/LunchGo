type FieldProps = {
  id: string
  label: string
  required?: boolean
  value: string
  error?: string
  type?: string
  as?: 'input' | 'textarea'
  inputMode?: React.InputHTMLAttributes<HTMLInputElement>['inputMode']
  autoComplete?: string
  placeholder?: string
  onChange: (value: string) => void
  onBlur?: () => void
}

export default function FormField({
  id, label, required, value, error, type = 'text',
  as = 'input', inputMode, autoComplete, placeholder, onChange, onBlur,
}: FieldProps) {
  const invalid = !!error
  const commonProps = {
    id,
    value,
    autoComplete,
    placeholder,
    required,
    'aria-invalid': invalid || undefined,
    'aria-describedby': invalid ? `${id}-error` : undefined,
    className: `form-control${invalid ? ' is-invalid' : ''}`,
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      onChange(e.target.value),
    onBlur,
  }

  return (
    <div className="mb-3">
      <label htmlFor={id} className="form-label">
        {label}
        {required && <span className="required-mark" aria-hidden="true">*</span>}
      </label>
      {as === 'textarea' ? (
        <textarea {...commonProps} rows={3} />
      ) : (
        <input {...commonProps} type={type} inputMode={inputMode} />
      )}
      {invalid && (
        <div id={`${id}-error`} className="invalid-feedback">
          {error}
        </div>
      )}
    </div>
  )
}

