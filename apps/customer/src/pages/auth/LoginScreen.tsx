import { useState } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { Mail } from 'lucide-react'
import { useLocation, useNavigate } from 'react-router-dom'
import { AuthFormStatus } from '../../components/auth/AuthFormStatus'
import { AuthPlaceholderPanel } from '../../components/auth/AuthPlaceholderPanel'
import { PasswordInput } from '../../components/auth/PasswordInput'
import { MobileScreen } from '../../components/layout/MobileScreen'
import { BrandLogo } from '../../components/BrandLogo'
import { Button } from '../../components/ui/Button'
import { Input } from '../../components/ui/Input'
import { useAuth } from '../../context/authStore'
import { toApiError } from '../../services/api'
import { isEmailNotVerifiedError } from '../../services/authService'
import { loginSchema, type LoginValues } from '../../services/validation'
import { getPostAuthPath } from '../../utils/authRedirect'

interface LoginRouteState {
  notice?: string
}

export function LoginScreen() {
  const navigate = useNavigate()
  const location = useLocation()
  const { login, sessionExpired } = useAuth()
  const notice = (location.state as LoginRouteState | null)?.notice
  const [errorMessage, setErrorMessage] = useState('')
  const [unverifiedEmail, setUnverifiedEmail] = useState<string | null>(null)
  const {
    formState: { errors, isSubmitting },
    handleSubmit,
    register,
    setError,
  } = useForm<LoginValues>({
    defaultValues: { email: '', password: '' },
    resolver: zodResolver(loginSchema),
  })

  async function handleValidSubmit(values: LoginValues) {
    setErrorMessage('')
    setUnverifiedEmail(null)
    const email = values.email.trim()

    try {
      await login({ email, password: values.password })
      navigate(getPostAuthPath(location), { replace: true })
    } catch (error) {
      if (isEmailNotVerifiedError(error)) {
        setUnverifiedEmail(email)
        return
      }

      const apiError = toApiError(error)
      const details = apiError.details
      let fieldErrorShown = false

      if (details?.email?.[0]) {
        setError('email', { message: details.email[0] })
        fieldErrorShown = true
      }
      if (details?.password?.[0]) {
        setError('password', { message: details.password[0] })
        fieldErrorShown = true
      }

      if (!fieldErrorShown) {
        setErrorMessage(
          apiError.status === 429
            ? 'Too many login attempts. Please wait a minute and try again.'
            : apiError.status === 401
              ? 'The email or password is incorrect.'
              : apiError.message,
        )
      }
    }
  }

  return (
    <MobileScreen width="narrow" aria-labelledby="login-title">
      <div className="relative pt-10 md:hidden">
        <BrandLogo
          imageAlt="RasaLanka logo"
          showWordmark={false}
          size="lg"
          src="/rasalanka-logo.svg"
        />
      </div>

      <section className="mt-11 md:mx-auto md:mt-6 md:max-w-xl md:rounded-[24px] md:border md:border-light-border md:bg-white md:p-10 md:shadow-card">
        <h1 className="text-[2rem] font-semibold" id="login-title">
          Welcome Back
        </h1>
        <p className="mt-1.5 text-sm text-secondary-text">
          Log in to discover your next meal.
        </p>

        {sessionExpired && !notice && (
          <AuthFormStatus className="mt-5" tone="info">
            Your session has ended. Please log in again to continue.
          </AuthFormStatus>
        )}
        {notice && (
          <AuthFormStatus className="mt-5" tone="success">
            {notice}
          </AuthFormStatus>
        )}

        <form
          className="mt-7 grid gap-5"
          noValidate
          onSubmit={handleSubmit(handleValidSubmit)}
        >
          <Input
            autoComplete="email"
            endAdornment={
              <Mail
                aria-hidden="true"
                className="text-secondary-text/70"
                size={18}
              />
            }
            error={errors.email?.message}
            inputMode="email"
            label="Email"
            placeholder="Enter your email"
            type="email"
            {...register('email')}
          />

          <div>
            <PasswordInput
              autoComplete="current-password"
              error={errors.password?.message}
              label="Password"
              placeholder="Enter your password"
              {...register('password')}
            />
            <div className="mt-2 flex justify-end">
              <Button
                className="min-h-8 px-1 text-sm font-semibold text-terracotta"
                onClick={() => navigate('/forgot-password')}
                size="sm"
                variant="ghost"
              >
                Forgot Password
              </Button>
            </div>
          </div>

          {unverifiedEmail && (
            <AuthFormStatus tone="error">
              Your email address has not been verified yet. Open the link in
              the verification email, then log in.{' '}
              <Button
                className="min-h-7 px-1 text-sm font-semibold underline"
                onClick={() =>
                  navigate('/verify-email', { state: { email: unverifiedEmail } })
                }
                size="sm"
                variant="ghost"
              >
                Resend verification email
              </Button>
            </AuthFormStatus>
          )}
          {errorMessage && (
            <AuthFormStatus tone="error">{errorMessage}</AuthFormStatus>
          )}

          <Button
            className="h-12 w-full text-sm"
            disabled={isSubmitting}
            size="lg"
            type="submit"
          >
            {isSubmitting ? 'Signing in…' : 'Login'}
          </Button>
        </form>

        <p className="mt-9 text-center text-sm text-dark-text">
          Don&apos;t have an account?{' '}
          <Button
            className="min-h-8 px-1 text-sm font-semibold text-terracotta"
            onClick={() => navigate('/register')}
            size="sm"
            variant="ghost"
          >
            Sign up
          </Button>
        </p>

        <AuthPlaceholderPanel onOpenHome={() => navigate('/home')} />
      </section>
    </MobileScreen>
  )
}
