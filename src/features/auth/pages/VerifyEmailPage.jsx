/*
  FR-A1 step 6: the user clicked the email link -> the server activates the account
  and logs them in, and they are taken to complete their profile.
  The server decides whether the link is still valid (single use).
*/
import { useState } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { CheckCircle2, Clock, Mail } from 'lucide-react'
import { useAuth } from '../../../context/authContext'
import { useToast } from '../../../context/toastContext'
import { useDocumentTitle } from '../../../hooks/useDocumentTitle'
import { validateEmail } from '../../../lib/validation'
import { Button, Input } from '../../../components/ui'
import { PATHS } from '../../../routes/paths'

export default function VerifyEmailPage() {
  useDocumentTitle('Verify your email')
  const { token } = useParams()
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const toast = useToast()
  const { verifyEmail, resendVerification } = useAuth()
  const [state, setState] = useState('confirm') // confirm | done | invalid
  const [pending, setPending] = useState(false)
  const [email, setEmail] = useState('')
  const [emailError, setEmailError] = useState('')
  const next = params.get('next')

  // a button, not on page load, so link scanners in mail apps don't use up the token
  const verify = async () => {
    setPending(true)
    const result = await verifyEmail(token)
    setPending(false)
    setState(result.ok ? 'done' : 'invalid')
  }

  const resend = async (e) => {
    e.preventDefault()
    const message = validateEmail(email)
    if (message) {
      setEmailError(message)
      return
    }
    setPending(true)
    const verifyToken = await resendVerification(email.trim())
    setPending(false)
    toast.success('We sent a new verification link.')
    navigate(`${PATHS.checkEmail(email.trim())}${next ? `&next=${encodeURIComponent(next)}` : ''}`, { state: { verifyToken } })
  }

  if (state === 'invalid') {
    return (
      <Card
        icon={Clock}
        tone="warning"
        title="This link is not valid"
        text="This link is not valid or was already used. Enter your email to get a new one."
      >
        <form onSubmit={resend} noValidate className="flex flex-col gap-3 text-left">
          <Input
            label="Email address"
            type="email"
            icon={Mail}
            placeholder="you@example.com"
            autoComplete="email"
            value={email}
            error={emailError}
            onChange={(e) => {
              setEmail(e.target.value)
              setEmailError('')
            }}
          />
          <Button type="submit" loading={pending}>
            Resend link
          </Button>
        </form>
      </Card>
    )
  }

  if (state === 'confirm') {
    return (
      <Card icon={CheckCircle2} title="Confirm your email" text="Confirm your email address to activate your account.">
        <Button size="lg" fullWidth loading={pending} onClick={verify}>
          Verify my email
        </Button>
      </Card>
    )
  }

  return (
    <Card
      icon={CheckCircle2}
      title="Your account is ready."
      text="Complete your profile so companies can learn about you and we can suggest matching training."
    >
      <div className="flex flex-col gap-2">
        <Button size="lg" fullWidth to={PATHS.student.profile}>
          Complete your profile
        </Button>
        {next && (
          <Button size="lg" variant="secondary" fullWidth to={next}>
            Back to the listing
          </Button>
        )}
      </div>
    </Card>
  )
}

function Card({ icon: Icon, tone = 'teal', title, text, children }) {
  const color = tone === 'warning' ? 'bg-warning-soft text-warning' : 'bg-primary-soft text-primary'
  return (
    <div className="rounded-xl border border-line bg-white p-6 text-center sm:p-10">
      <div className={`mx-auto grid size-14 place-items-center rounded-full ${color}`}>
        <Icon className="size-6" />
      </div>
      <h1 className="mt-5 text-3xl font-bold">{title}</h1>
      <p className="mx-auto mt-2 mb-7 max-w-sm text-sm text-body">{text}</p>
      {children}
    </div>
  )
}
