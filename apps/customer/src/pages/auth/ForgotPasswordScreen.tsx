import { useState } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { Mail } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { AuthFormStatus } from '../../components/auth/AuthFormStatus'
import { MobileScreen } from '../../components/layout/MobileScreen'
import { ScreenHeader } from '../../components/layout/ScreenHeader'
import { Button } from '../../components/ui/Button'
import { Input } from '../../components/ui/Input'
import { useNavigateBack } from '../../hooks/useNavigateBack'
import { toApiError } from '../../services/api'
import { authService } from '../../services/authService'
import {
  emailOnlySchema,
  type EmailOnlyValues,
} from '../../services/validation'

export function ForgotPasswordScreen() {
  const navigate = useNavigate()
  const goBack = useNavigateBack('/login')
  const [sentMessage, setSentMessage] = useState('')
  const [errorMessage, setErrorMessage] = useState('')
  const {
    formState: { errors, isSubmitting },
    handleSubmit,
    register,
    setError,
  } = useForm<EmailOnlyValues>({
    defaultValues: { email: '' },
    resolver: zodResolver(emailOnlySchema),
  })

  async function onSubmit(values: EmailOnlyValues) {
    setErrorMessage('')
    setSentMessage('')
    try {
      await authService.requestPasswordReset(values.email.trim())
      // The API deliberately does not reveal whether the account exists.
      setSentMessage(
        'If an account exists for that email address, a password reset link is on its way. Check your inbox and spam folder.',
      )
    } catch (error) {
      const apiError = toApiError(error)
      if (apiError.details?.email?.[0]) {
        setError('email', { message: apiError.details.email[0] })
        return
      }
      setErrorMessage(
        apiError.status === 429
          ? 'Too many requests. Please wait a minute and try again.'
          : apiError.message,
      )
    }
  }

  return (
    <MobileScreen width="narrow" aria-labelledby="forgot-password-title">
      <ScreenHeader className="pt-[52px]" onBack={goBack} showBackLabel />

      <section className="mt-7 md:mx-auto md:mt-6 md:max-w-xl md:rounded-[24px] md:border md:border-light-border md:bg-white md:p-10 md:shadow-card">
        <h1 className="text-[2rem] font-semibold" id="forgot-password-title">
          Forgot Password
        </h1>
        <p className="mt-2.5 text-sm leading-6 text-secondary-text">
          Enter the email address for your RasaLanka account and we&apos;ll
          send you a link to choose a new password.
        </p>

        <form
          className="mt-7 grid gap-5"
          noValidate
          onSubmit={handleSubmit(onSubmit)}
        >
          <Input
            autoComplete="email"
            endAdornment={
              <Mail aria-hidden="true" className="text-secondary-text/70" size={18} />
            }
            error={errors.email?.message}
            inputMode="email"
            label="Email"
            placeholder="Enter your email"
            type="email"
            {...register('email')}
          />

          {sentMessage && <AuthFormStatus tone="success">{sentMessage}</AuthFormStatus>}
          {errorMessage && <AuthFormStatus tone="error">{errorMessage}</AuthFormStatus>}

          <Button
            className="h-12 w-full text-sm"
            disabled={isSubmitting}
            size="lg"
            type="submit"
          >
            {isSubmitting ? 'Sending link…' : 'Send reset link'}
          </Button>
        </form>

        <p className="mt-6 text-center text-sm text-dark-text">
          Remembered it?{' '}
          <Button
            className="min-h-8 px-1 text-sm font-semibold text-terracotta"
            onClick={() => navigate('/login')}
            size="sm"
            variant="ghost"
          >
            Back to login
          </Button>
        </p>
      </section>
    </MobileScreen>
  )
}
