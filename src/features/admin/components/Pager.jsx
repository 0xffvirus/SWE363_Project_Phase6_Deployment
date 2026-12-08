// "Page 2 of 5" with previous / next, under a paginated admin list
import { Button } from '../../../components/ui'

export default function Pager({ page, totalPages, total, onChange }) {
  if (!totalPages || totalPages <= 1) return null
  return (
    <div className="mt-3 flex items-center justify-between gap-3 text-xs text-muted">
      <span>
        Page {page} of {totalPages} · {total} total
      </span>
      <div className="flex gap-2">
        <Button variant="secondary" size="sm" disabled={page <= 1} onClick={() => onChange(page - 1)}>
          Previous
        </Button>
        <Button variant="secondary" size="sm" disabled={page >= totalPages} onClick={() => onChange(page + 1)}>
          Next
        </Button>
      </div>
    </div>
  )
}
