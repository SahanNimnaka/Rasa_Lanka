import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { AxiosError, type AxiosResponse } from 'axios'
import { AuthContext, type AuthContextType } from '../context/authContext'
import { authService } from '../services'
import { LoginPage } from './LoginPage'

function apiFailure(message: string, status = 422): AxiosError {
  return new AxiosError('Request failed', 'ERR_BAD_REQUEST', undefined, undefined, {
    status,
    data: { success: false, error: { code: 'validation_failed', message } },
  } as AxiosResponse)
}

function renderLogin() {
  const completeLogin = vi.fn().mockResolvedValue(undefined)
  const value: AuthContextType = {
    user: null,
    isAuthenticated: false,
    isLoading: false,
    completeLogin,
    logout: vi.fn(),
    fetchUser: vi.fn(),
  }
  render(
    <AuthContext value={value}>
      <MemoryRouter>
        <LoginPage />
      </MemoryRouter>
    </AuthContext>,
  )
  return { completeLogin }
}

async function signIn() {
  const user = userEvent.setup()
  await user.type(screen.getByLabelText('Email'), 'admin@example.test')
  await user.type(screen.getByLabelText('Password'), 'a-long-password')
  await user.click(screen.getByRole('button', { name: 'Sign in' }))
  return user
}

describe('LoginPage', () => {
  it('signs in with email and password only when the API does not require MFA', async () => {
    vi.spyOn(authService, 'login').mockResolvedValue({
      mfa_required: false,
      id: 1,
      name: 'Admin',
      email: 'admin@example.test',
      role: 'super_admin',
    })
    const verify = vi.spyOn(authService, 'verifyMfa')
    const { completeLogin } = renderLogin()

    await signIn()

    await vi.waitFor(() => expect(completeLogin).toHaveBeenCalled())
    expect(verify).not.toHaveBeenCalled()
    expect(screen.queryByLabelText('Authentication code')).not.toBeInTheDocument()
  })

  it('asks for the authenticator code after the password, then signs in', async () => {
    const login = vi
      .spyOn(authService, 'login')
      .mockResolvedValue({ mfa_required: true, email: 'admin@example.test' })
    const verify = vi.spyOn(authService, 'verifyMfa').mockResolvedValue()
    const { completeLogin } = renderLogin()

    const user = await signIn()
    expect(login).toHaveBeenCalledWith({ email: 'admin@example.test', password: 'a-long-password' })

    await user.type(await screen.findByLabelText('Authentication code'), '123456')
    await user.click(screen.getByRole('button', { name: 'Verify' }))

    expect(verify).toHaveBeenCalledWith('123456')
    expect(completeLogin).toHaveBeenCalled()
  })

  it('walks a first-time admin through authenticator setup and shows recovery codes', async () => {
    vi.spyOn(authService, 'login').mockResolvedValue({ mfa_required: true, email: 'admin@example.test' })
    vi.spyOn(authService, 'verifyMfa').mockRejectedValue(apiFailure('MFA not enrolled.'))
    vi.spyOn(authService, 'startMfaEnrolment').mockResolvedValue({
      secret: 'JBSWY3DPEHPK3PXP',
      provisioning_uri: 'otpauth://totp/RasaLanka:admin@example.test?secret=JBSWY3DPEHPK3PXP',
    })
    const confirm = vi
      .spyOn(authService, 'confirmMfaEnrolment')
      .mockResolvedValue({ mfa_enabled: true, recovery_codes: ['AAAA-1111', 'BBBB-2222'] })
    const { completeLogin } = renderLogin()

    const user = await signIn()
    await user.type(await screen.findByLabelText('Authentication code'), '000000')
    await user.click(screen.getByRole('button', { name: 'Verify' }))

    expect(await screen.findByTestId('mfa-secret')).toHaveTextContent('JBSWY3DPEHPK3PXP')
    await user.type(screen.getByLabelText('Authentication code'), '654321')
    await user.click(screen.getByRole('button', { name: 'Confirm and continue' }))
    expect(confirm).toHaveBeenCalledWith('654321', 'a-long-password')

    expect(await screen.findByText('AAAA-1111')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'I have saved them, continue' }))
    expect(completeLogin).toHaveBeenCalled()
  })

  it('shows the API message when the code is wrong', async () => {
    vi.spyOn(authService, 'login').mockResolvedValue({ mfa_required: true, email: 'admin@example.test' })
    vi.spyOn(authService, 'verifyMfa').mockRejectedValue(apiFailure('Invalid MFA code.'))
    const { completeLogin } = renderLogin()

    const user = await signIn()
    await user.type(await screen.findByLabelText('Authentication code'), '111111')
    await user.click(screen.getByRole('button', { name: 'Verify' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Invalid MFA code.')
    expect(completeLogin).not.toHaveBeenCalled()
  })
})
