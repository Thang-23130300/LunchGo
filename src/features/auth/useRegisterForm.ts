import { useEffect, useRef, useState, type FormEvent } from 'react'
import { authService } from '@/services/authService'
import { validateRegisterFields, type RegisterFieldErrors, type RegisterFields } from './registerForm'

type RegisterStatus = 'idle' | 'loading' | 'success' | 'error'

const INITIAL_FIELDS: RegisterFields = {
  fullName: '',
  email: '',
  username: '',
  phone: '',
  password: '',
  confirmPassword: '',
}

export function useRegisterForm() {
  const [fields, setFields] = useState<RegisterFields>(INITIAL_FIELDS)
  const [fieldErrors, setFieldErrors] = useState<RegisterFieldErrors>({})
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [status, setStatus] = useState<RegisterStatus>('idle')
  const [apiError, setApiError] = useState<string | null>(null)

  const errorRef = useRef<HTMLDivElement>(null)
  const submitted = useRef(false)
  const abortRef = useRef<AbortController | null>(null)

  const loading = status === 'loading'

  useEffect(() => {
    return () => { abortRef.current?.abort() }
  }, [])

  useEffect(() => {
    if (apiError) errorRef.current?.focus()
  }, [apiError])

  function changeField(field: keyof RegisterFields, value: string) {
    const nextFields = { ...fields, [field]: value }
    setFields(nextFields)
    if (submitted.current || fieldErrors[field]) {
      const validation = validateRegisterFields(nextFields)
      setFieldErrors((current) => ({ ...current, [field]: validation[field],
        ...(field === 'password' && (submitted.current || fields.confirmPassword) ? { confirmPassword: validation.confirmPassword } : {}),
      }))
    }
    if (apiError) setApiError(null)
  }

  function blurField(field: keyof RegisterFields) {
    setFieldErrors((current) => ({ ...current, [field]: validateRegisterFields(fields)[field] }))
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (abortRef.current || status === 'success') return
    submitted.current = true

    const errors = validateRegisterFields(fields)
    setFieldErrors(errors)

    const firstInvalid = Array.from(event.currentTarget.elements).find((input) =>
      input instanceof HTMLInputElement && errors[input.name as keyof RegisterFieldErrors],
    )
    if (firstInvalid instanceof HTMLInputElement) {
      firstInvalid.focus()
      return
    }

    setStatus('loading')
    setApiError(null)

    const controller = new AbortController()
    abortRef.current = controller

    try {
      const [firstName, ...lastName] = fields.fullName.trim().split(/\s+/)
      await authService.register(
        {
          firstName: firstName!,
          lastName: lastName.join(' '),
          email: fields.email.trim(),
          username: fields.username.trim(),
          phone: fields.phone.trim(),
          password: fields.password,
        },
        controller.signal,
      )
      setStatus('success')
      setFields((current) => ({ ...current, password: '', confirmPassword: '' }))
    } catch (error) {
      if (controller.signal.aborted) return
      setStatus('error')
      const message =
        error instanceof Error ? error.message : 'Đăng ký thất bại. Vui lòng thử lại.'
      setApiError(message)
    } finally {
      if (abortRef.current === controller) abortRef.current = null
    }
  }

  return {
    fields,
    fieldErrors,
    loading,
    status,
    apiError,
    showPassword,
    setShowPassword,
    showConfirmPassword,
    setShowConfirmPassword,
    errorRef,
    changeField,
    blurField,
    submit,
  }
}
