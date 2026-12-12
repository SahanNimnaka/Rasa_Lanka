import { useEffect, useState } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { Mail } from 'lucide-react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { AuthFormStatus } from '../../components/auth/AuthFormStatus'
import { PasswordInput } from '../../components/auth/PasswordInput'
import { MobileScreen } from '../../components/layout/MobileScreen'
import { ScreenHeader } from '../../components/layout/ScreenHeader'
import { Button } from '../../components/ui/Button'
import { Input } from '../../components/ui/Input'
import { useAuth } from '../../context/authStore'
import { useNavigateBack } from '../../hooks/useNavigateBack'
import { toApiError } from '../../services/api'
import { authService } from '../../services/authService'
import {
  PASSWORD_REQUIREMENT,
  resetPasswordSchema,
  type ResetPasswordValues,
} from '../../services/validation'

/**
 * Handles `/reset-password?token=…&email=…`. The token is only held in memory
 * and sent once to `POST /auth/password/reset`.
 *
 * Open to signed-in and signed-out customers alike: Profile can send a reset
 * link while the customer is signed in. A successful reset ends every session
 * on the server, so a signed-in customer's local state is refreshed (which
 * signs them out here too) before everyone is sent to the login page.
 */
export function ResetPasswordScreen() {
  const navigate = useNavigate()
  const { isAuthenticated, refresh } = useAuth()
  const goBack = useNavigateBack(isAuthenticated ? '/profile' : '/login')
  const [searchParams, setSearchParams] = useSearchParams()
  // Read the link once, then drop the token and email from the address bar
  // so they do not linger in history, screenshots or shared URLs.
  const [token] = useState(() => searchParams.get('token')?.trim() ?? '')
  const [emailFromLink] = useState(() => searchParams.get('email')?.trim() ?? '')
  useEffect(() => {
    if (searchParams.has('token') || searchParams.has('email')) {
      setSearchParams(new URLSearchParams(), { replace: true })
    }
  }, [searchParams, setSearchParams])
  const [errorMessage, setErrorMessage] = useState('')
  const {
    formState: { errors, isSubmitting },
    handleSubmit,
    register,
    setError,
  } = useForm<ResetPasswordValues>({
    defaultValues: { email: emailFromLink, password: '', confirmPassword: '' },
    resolver: zodResolver(resetPasswordSchema),
  })

  async function onSubmit(values: ResetPasswordValues) {
    setErrorMessage('')
    try {
      await authService.resetPassword({
        email: values.email.trim(),
        token,
        password: values.password,
        password_confirmation: values.confirmPassword,
      })
      if (isAuthenticated) {
        // The server revoked this session; /auth/me now fails and clears local state.
        await refresh()
      }
      navigate('/login', {
        replace: true,
        state: {
          notice: isAuthenticated
            ? 'Your password has been reset and you have been signed out. Log in with your new password.'
            : 'Your password has been reset. Log in with your new password.',
        },
      })
    } catch (error) {
      const apiError = toApiError(error)
      const details = apiError.details
      let fieldError = false
      if (details?.email?.[0]) {
        setError('email', { message: details.email[0] })
        fieldError = true
      }
      if (details?.password?.[0]) {
        setError('password', { message: details.password[0] })
        fieldError = true
      }
      if (fieldError) {
        return
      }
      setErrorMessage(
        apiError.status === 401
          ? 'This reset link is invalid or has expired. Request a new link and try again.'
          : apiError.status === 429
            ? 'Too many attempts. Please wait a minute and try again.'
            : apiError.message,
      )
    }
  }

  if (!token) {
    return (
      <MobileScreen width="narrow" aria-labelledby="reset-password-title">
        <ScreenHeader className="pt-[52px]" onBack={goBack} showBackLabel />
        <section className="mt-7 md:mx-auto md:mt-6 md:max-w-xl md:rounded-[24px] md:border md:border-light-border md:bg-white md:p-10 md:shadow-card">
          <h1 className="text-[2rem] font-semibold" id="reset-password-title">
            Reset link incomplete
          </h1>
          <AuthFormStatus className="mt-5" tone="error">
            This page needs the reset link from your email. Open the link from
            the email again, or request a new one.
          </AuthFormStatus>
          <Button
            className="mt-6 h-12 w-full text-sm"
            onClick={() => navigate('/forgot-password')}
            size="lg"
          >
            Request a new link
          </Button>
        </section>
      </MobileScreen>
    )
  }

  return (
    <MobileScreen width="narrow" aria-labelledby="reset-password-title">
      <ScreenHeader className="pt-[52px]" onBack={goBack} showBackLabel />

      <section className="mt-7 md:mx-auto md:mt-6 md:max-w-xl md:rounded-[24px] md:border md:border-light-border md:bg-white md:p-10 md:shadow-card">
        <h1 className="text-[2rem] font-semibold" id="reset-password-title">
          Choose a New Password
        </h1>
        <p className="mt-2.5 text-sm leading-6 text-secondary-text">
          {PASSWORD_REQUIREMENT}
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
            type="email"
            {...register('email')}
          />
          <PasswordInput
            autoComplete="new-password"
            error={errors.password?.message}
            label="New Password"
            placeholder="Create a new password"
            {...register('password')}
          />
          <PasswordInput
            autoComplete="new-password"
            error={errors.confirmPassword?.message}
            label="Confirm New Password"
            placeholder="Re-enter your new password"
            {...register('confirmPassword')}
          />

          {errorMessage && (
            <AuthFormStatus tone="error">
              {errorMessage}{' '}
              <Button
                className="min-h-7 px-1 text-sm font-semibold underline"
                onClick={() => navigate('/forgot-password')}
                size="sm"
                variant="ghost"
              >
                Request a new link
              </Button>
            </AuthFormStatus>
          )}

          <Button
            className="h-12 w-full text-sm"
            disabled={isSubmitting}
            size="lg"
            type="submit"
          >
            {isSubmitting ? 'Saving…' : 'Reset password'}
          </Button>
        </form>
      </section>
    </MobileScreen>
  )
}
