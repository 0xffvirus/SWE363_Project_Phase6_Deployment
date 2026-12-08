/*
  FR-A1 step 5: "Check your email to verify your account."
  There is no email service yet: when the server hands back the verify token (local dev / demo),
  a demo button opens the verification link. Otherwise the user just checks their inbox.
  /check-email?email=... with { verifyToken } in router state (from sign-up).
*/
import { useState } from 'react'
import { Link, useLocation, useSearchParams } from 'react-router-dom'
import { MailCheck } from 'lucide-react'
import { useAuth } from '../../../context/authContext'
import { useToast } from '../../../context/toastContext'
import { useDocumentTitle } from '../../../hooks/useDocumentTitle'
import { Alert, Button } from '../../../components/ui'
import { PATHS } from '../../../routes/paths'
import AuthHeading from '../components/AuthHeading'

export default function CheckEmailPage() {
  useDocumentTitle('Check your email')
  const [params] = useSearchParams()
  const location = useLocation()
  const { resendVerification } = useAuth()
  const toast = useToast()
  const [token, setToken] = useState(location.state?.verifyToken ?? null)
  const [sending, setSending] = useState(false)
  const email = params.get('email')
  const next = params.get('next')

  if (!email) {
    return (
      <>
        <AuthHeading title="Link not found" subtitle="We couldn't find this account." />
        <Button to={PATHS.signup}>Create an account</Button>
      </>
    )
  }

  const resend = async () => {
    setSending(true)
    const newToken = await resendVerification(email)
    setSending(false)
    if (newToken) setToken(newToken)
    toast.success('We sent a new verification link.')
  }

  return (
    <>
      <AuthHeading title="Check your inbox" subtitle={`We sent a verification link to ${email}.`} />
      <div className="rounded-xl border border-line bg-white p-6 text-center">
        <div className="mx-auto grid size-12 place-items-center rounded-full bg-primary-soft text-primary">
          <MailCheck className="size-5" />
        </div>
        <p className="mt-4 text-sm text-body">Check your email to verify your account.</p>
        {token && (
          <Button fullWidth size="lg" className="mt-5" to={`${PATHS.verifyEmail(token)}${next ? `?next=${encodeURIComponent(next)}` : ''}`}>
            Open verification link
          </Button>
        )}
        <button
          type="button"
          onClick={resend}
          disabled={sending}
          className="mt-4 text-sm font-semibold text-ink hover:text-primary disabled:opacity-50"
        >
          {sending ? 'Sending...' : 'Resend link'}
        </button>
      </div>
      {token && (
        <Alert tone="info" className="mt-4">
          Demo only: there is no email server yet, so the button above stands in for the link in the email.
        </Alert>
      )}
      <p className="mt-6 text-center text-sm text-body">
        Wrong email?{' '}
        <Link to={PATHS.signup} className="font-semibold text-primary hover:underline">
          Sign up again
        </Link>
      </p>
    </>
  )
}
