import { Alert, Button, Spinner } from '../../../components/ui'

// what the company pages show while a request loads, and when it fails
export function Loading({ label = 'Loading...' }) {
  return <Spinner label={label} className="justify-center py-16" />
}

export function LoadError({ error, onRetry }) {
  return (
    <Alert
      tone="danger"
      title="We couldn't load this page."
      action={
        onRetry && (
          <Button variant="secondary" size="sm" onClick={onRetry}>
            Try again
          </Button>
        )
      }
    >
      {error?.message}
    </Alert>
  )
}
