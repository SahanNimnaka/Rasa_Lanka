import { useState } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { MailCheck } from 'lucide-react'
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom'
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

interface VerifyEmailNoticeState {
  email?: string
  registered?: boolean
}

/**
 * Shown after registration and when login is refused for an unverified
 * address. Lets the customer request another verification email.
 */
export function VerifyEmailNoticeScreen() {
  const navigate = useNavigate()
  const location = useLocation()
  const [searchParams] = useSearchParams()
  const goBack = useNavigateBack('/login')
  const state = location.state as VerifyEmailNoticeState | null
  const initialEmail = state?.email ?? searchParams.get('email') ?? ''
  const [sentMessage, setSentMessage] = useState('')
  const [errorMessage, setErrorMessage] = useState('')
  const {
    formState: { errors, isSubmitting },
    handleSubmit,
    register,
    setError,
  } = useForm<EmailOnlyValues>({
    defaultValues: { email: initialEmail },
    resolver: zodResolver(emailOnlySchema),
  })

  async function onSubmit(values: EmailOnlyValues) {
    setSentMessage('')
    setErrorMessage('')
    try {
      // The API answers every address the same way, so the screen does too
      // and never reveals whether an account exists or is verified.
      await authService.resendVerificationEmail(values.email.trim())
      setSentMessage(
        'If that address has an unverified account, a new verification email has been sent.',
      )
    } catch (error) {
      const apiError = toApiError(error)
      if (apiError.details?.email?.[0]) {
        setError('email', { message: apiError.details.email[0] })
        return
      }
      setErrorMessage(
        apiError.status === 429
          ? 'Too many requests. Please wait a minute before asking for another email.'
          : apiError.message,
      )
    }
  }

  return (
    <MobileScreen width="narrow" aria-labelledby="verify-notice-title">
      <ScreenHeader className="pt-[52px]" onBack={goBack} showBackLabel />

      <section className="mt-7 md:mx-auto md:mt-6 md:max-w-xl md:rounded-[24px] md:border md:border-light-border md:bg-white md:p-10 md:shadow-card">
        <span className="flex h-14 w-14 items-center justify-center rounded-full bg-sage text-forest-green">
          <MailCheck aria-hidden="true" size={28} />
        </span>
        <h1 className="mt-5 text-[2rem] font-semibold" id="verify-notice-title">
          Verify Your Email
        </h1>
        <p className="mt-2.5 text-sm leading-6 text-secondary-text">
          {state?.registered
            ? 'Your account has been created. We sent a verification link to your email address. Open it to activate your account, then log in.'
            : 'Your email address must be verified before you can log in. Open the link we emailed you, or request a new one below.'}
        </p>

        <form
          className="mt-7 grid gap-5"
          noValidate
          onSubmit={handleSubmit(onSubmit)}
        >
          <Input
            autoComplete="email"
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
            variant="secondary"
          >
            {isSubmitting ? 'Sending…' : 'Resend verification email'}
          </Button>
        </form>

        <Button
          className="mt-4 h-12 w-full text-sm"
          onClick={() => navigate('/login')}
          size="lg"
        >
          Go to login
        </Button>
      </section>
    </MobileScreen>
  )
}
