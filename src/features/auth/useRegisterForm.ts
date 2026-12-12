import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router'
import { authService } from '@/services/authService'
import { validateRegisterFields, type RegisterFieldErrors, type RegisterFields } from './registerForm'

type RegisterStatus = 'idle' | 'loading' | 'success' | 'error'

const INITIAL_FIELDS: RegisterFields = {
  firstName: '',
  lastName: '',
  email: '',
  username: '',
  password: '',
  confirmPassword: '',
}

export function useRegisterForm() {
  const navigate = useNavigate()
  const [fields, setFields] = useState<RegisterFields>(INITIAL_FIELDS)
  const [fieldErrors, setFieldErrors] = useState<RegisterFieldErrors>({})
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [status, setStatus] = useState<RegisterStatus>('idle')
  const [apiError, setApiError] = useState<string | null>(null)

  const firstNameRef = useRef<HTMLInputElement>(null)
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
      setFieldErrors((current) => ({ ...current, [field]: validateRegisterFields(nextFields)[field] }))
    }
    if (apiError) setApiError(null)
  }

  function blurField(field: keyof RegisterFields) {
    setFieldErrors((current) => ({ ...current, [field]: validateRegisterFields(fields)[field] }))
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (loading) return
    submitted.current = true

    const errors = validateRegisterFields(fields)
    setFieldErrors(errors)

    const firstErrorKey = (Object.keys(errors) as (keyof RegisterFieldErrors)[]).find((k) => errors[k])
    if (firstErrorKey) {
      if (firstErrorKey === 'firstName' || firstErrorKey === 'lastName') firstNameRef.current?.focus()
      return
    }

    setStatus('loading')
    setApiError(null)

    const controller = new AbortController()
    abortRef.current = controller

    try {
      await authService.register(
        {
          firstName: fields.firstName.trim(),
          lastName: fields.lastName.trim(),
          email: fields.email.trim(),
          username: fields.username.trim(),
          password: fields.password,
        },
        controller.signal,
      )
      setStatus('success')
      // Redirect to login with success state after a brief moment
      setTimeout(() => navigate('/login', { state: { registered: true } }), 1200)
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
    firstNameRef,
    errorRef,
    changeField,
    blurField,
    submit,
  }
}
