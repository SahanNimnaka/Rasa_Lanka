import { useQuery } from '@tanstack/react-query'
import { CheckCircle2, TriangleAlert } from 'lucide-react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { MobileScreen } from '../../components/layout/MobileScreen'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { LoadingIndicator } from '../../components/ui/LoadingIndicator'
import type { ApiError } from '../../services/api'
import { authService } from '../../services/authService'
import type { MessageResponse } from '../../types/auth'

/**
 * Handles `/verify-email/:id/:hash?expires=…&signature=…`, forwarding the
 * signed parameters unchanged to `GET /api/v1/auth/verify-email/{id}/{hash}`.
 * A query (not an effect) is used so React StrictMode and re-renders never
 * send the one-time request twice.
 */
export function VerifyEmailLinkScreen() {
  const navigate = useNavigate()
  const { hash = '', id = '' } = useParams()
  const [searchParams] = useSearchParams()
  const expires = searchParams.get('expires') ?? ''
  const signature = searchParams.get('signature') ?? ''
  const isComplete = Boolean(id && hash && expires && signature)

  const verification = useQuery<MessageResponse, ApiError>({
    queryKey: ['rasalanka', 'verify-email', id, hash, expires, signature],
    queryFn: () => authService.verifyEmail({ id, hash, expires, signature }),
    enabled: isComplete,
    retry: false,
    staleTime: Infinity,
    gcTime: Infinity,
  })

  const failed = !isComplete || verification.isError
  const alreadyVerified = verification.data?.message === 'Email already verified.'

  return (
    <MobileScreen width="narrow" aria-labelledby="verify-link-title">
      <section className="mt-16 md:mx-auto md:mt-6 md:max-w-xl md:rounded-[24px] md:border md:border-light-border md:bg-white md:p-10 md:shadow-card">
        <Card className="text-center">
          {isComplete && verification.isPending ? (
            <>
              <h1 className="text-xl font-semibold" id="verify-link-title">
                Verifying your email…
              </h1>
              <div className="mt-5">
                <LoadingIndicator label="Checking your verification link..." />
              </div>
            </>
          ) : failed ? (
            <>
              <TriangleAlert aria-hidden="true" className="mx-auto text-chilli-red" size={36} />
              <h1 className="mt-3 text-xl font-semibold" id="verify-link-title">
                Verification link not valid
              </h1>
              <p className="mt-2 text-sm leading-6 text-muted" role="alert">
                {!isComplete
                  ? 'This verification link is incomplete. Open the full link from your email.'
                  : verification.error?.status === 401
                    ? 'This verification link is invalid or has expired. Request a new verification email.'
                    : verification.error?.message}
              </p>
              <Button
                className="mt-5 w-full"
                onClick={() => navigate('/verify-email')}
              >
                Request a new link
              </Button>
            </>
          ) : (
            <>
              <CheckCircle2 aria-hidden="true" className="mx-auto text-fresh-green" size={36} />
              <h1 className="mt-3 text-xl font-semibold" id="verify-link-title">
                {alreadyVerified ? 'Email already verified' : 'Email verified'}
              </h1>
              <p className="mt-2 text-sm leading-6 text-muted" role="status">
                Your RasaLanka account is ready. Log in to save recipes and keep
                your cooking history.
              </p>
              <Button
                className="mt-5 w-full"
                onClick={() =>
                  navigate('/login', {
                    replace: true,
                    state: { notice: 'Email verified. You can now log in.' },
                  })
                }
              >
                Go to login
              </Button>
            </>
          )}
        </Card>
      </section>
    </MobileScreen>
  )
}
