// Spinner while a page's data loads, an error box (with retry) if it failed, else the page content
import { Alert, Button, Spinner } from '../../../components/ui'

export default function LoadState({ loading, error, onRetry, children }) {
  if (error) {
    return (
      <Alert
        tone="danger"
        title="Could not load this page"
        action={
          <Button variant="link" size="sm" onClick={onRetry}>
            Try again
          </Button>
        }
      >
        {error.message}
      </Alert>
    )
  }
  if (loading) return <Spinner className="justify-center py-16" label="Loading..." />
  return children
}
