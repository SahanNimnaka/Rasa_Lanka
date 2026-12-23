import { useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import { mfaService } from '../services'
import { Card } from '../components/ui/Card'
import { Input } from '../components/ui/Input'
import { Button } from '../components/ui/Button'
import { LoadingIndicator } from '../components/ui/LoadingIndicator'
import { toApiError } from '../services/api'

type Stage = 'password' | 'setup' | 'confirm' | 'complete' | 'error'

export function MfaEnrolPage() {
  const [stage, setStage] = useState<Stage>('password')
  const [password, setPassword] = useState('')
  const [totpCode, setTotpCode] = useState('')
  const [enrolmentSecret, setEnrolmentSecret] = useState('')
  const [qrCodeUrl, setQrCodeUrl] = useState('')
  const [error, setError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  const enrolMutation = useMutation({
    mutationFn: (pwd: string) => mfaService.enrol({ password: pwd }),
    onSuccess: (data) => {
      setEnrolmentSecret(data.secret)
      setQrCodeUrl(data.qr_code_url)
      setStage('setup')
      setError('')
    },
    onError: (caughtError) => {
      const apiError = toApiError(caughtError)
      setError(apiError.message)
      setIsSubmitting(false)
    },
  })

  const confirmMutation = useMutation({
    mutationFn: (payload: { secret: string; code: string }) =>
      mfaService.confirm(payload),
    onSuccess: () => {
      setStage('complete')
      setError('')
    },
    onError: (caughtError) => {
      const apiError = toApiError(caughtError)
      setError(apiError.message)
      setIsSubmitting(false)
    },
  })

  function handleEnrol() {
    setIsSubmitting(true)
    setError('')
    enrolMutation.mutate(password)
  }

  function handleConfirm() {
    setIsSubmitting(true)
    setError('')
    confirmMutation.mutate({ secret: enrolmentSecret, code: totpCode })
  }

  return (
    <div className="max-w-lg mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">MFA enrolment</h1>
        <p className="mt-0.5 text-sm text-muted">
          Set up multi-factor authentication for your admin account.
        </p>
      </div>

      {stage === 'password' && (
        <Card>
          <form onSubmit={(e) => { e.preventDefault(); handleEnrol() }}>
            <h3 className="font-medium text-foreground mb-4">
              Verify your password
            </h3>
            <p className="text-sm text-muted mb-4">
              Enter your current password to begin MFA enrolment.
            </p>
            <Input
              label="Password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
            {error && (
              <p className="mt-3 text-xs text-destructive">{error}</p>
            )}
            <Button
              type="submit"
              variant="secondary"
              disabled={isSubmitting || !password}
            >
              {isSubmitting ? 'Verifying…' : 'Continue'}
            </Button>
          </form>
        </Card>
      )}

      {stage === 'setup' && (
        <Card>
          <h3 className="font-medium text-foreground mb-4">
            Scan the QR code
          </h3>
          <p className="text-sm text-muted mb-4">
            Open your authenticator app (Google Authenticator, Authy, etc.) and
            scan the QR code below, or enter the secret key manually.
          </p>

          {qrCodeUrl ? (
            <div className="flex flex-col items-center mb-4">
              <img
                alt="MFA QR code"
                className="w-48 h-48 bg-white border border-light-border p-2 rounded-control"
                src={qrCodeUrl}
              />
              <p className="mt-2 text-xs text-muted">
                Scan with your authenticator app
              </p>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center min-h-[200px]">
              <LoadingIndicator label="Generating QR code…" />
            </div>
          )}

          <div className="bg-warm-cream/50 border border-light-border rounded-control p-4 mb-4">
            <p className="text-xs font-medium text-foreground mb-1">
              Secret key (enter manually if you cannot scan):
            </p>
            <p className="text-sm font-mono text-terracotta break-all">
              {enrolmentSecret}
            </p>
          </div>

          <Input
            label="Verification code"
            placeholder="6-digit code"
            value={totpCode}
            onChange={(e) => setTotpCode(e.target.value)}
            maxLength={6}
            required
          />
          {error && (
            <p className="mt-3 text-xs text-destructive">{error}</p>
          )}
          <div className="mt-4 flex gap-2">
            <Button
              onClick={handleConfirm}
              variant="secondary"
              disabled={isSubmitting || totpCode.length !== 6}
            >
              {isSubmitting ? 'Verifying…' : 'Confirm & Enable'}
            </Button>
            <Button
              variant="ghost"
              onClick={() => setStage('password')}
            >
              Cancel
            </Button>
          </div>
        </Card>
      )}

      {stage === 'complete' && (
        <Card className="bg-success/5 border border-success/10">
          <h3 className="font-medium text-success mb-2">
            MFA Enabled
          </h3>
          <p className="text-sm text-success/80">
            Multi-factor authentication is now active for your account. You
            will need to enter a verification code from your authenticator app
            on your next login.
          </p>
          <Button
            variant="secondary"
            onClick={() => window.location.reload()}
          >
            Return to Dashboard
          </Button>
        </Card>
      )}

      {stage === 'error' && (
        <Card className="bg-destructive/5 border border-destructive/10">
          <h3 className="font-medium text-destructive mb-2">
            Enrolment Failed
          </h3>
          <p className="text-sm text-destructive/80">{error}</p>
          <Button variant="secondary" onClick={() => setStage('password')}>
            Try Again
          </Button>
        </Card>
      )}
    </div>
  )
}
