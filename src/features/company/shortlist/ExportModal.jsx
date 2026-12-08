// FR-C9: export the short-listed applicants as CSV with a choice of columns (the server builds the file)
import { useState } from 'react'
import { Upload } from 'lucide-react'
import { Button, Checkbox, Modal } from '../../../components/ui'
import { cn } from '../../../lib/cn'

const EXPORT_COLUMNS = [
  { key: 'name', label: 'Name' },
  { key: 'university', label: 'University' },
  { key: 'major', label: 'Major' },
  { key: 'gpa', label: 'GPA' },
  { key: 'graduation', label: 'Graduation date' },
  { key: 'skills', label: 'Skills' },
  { key: 'email', label: 'Email' },
  { key: 'resume', label: 'Resume link' },
]

export default function ExportModal({ open, busy = false, onClose, onDownload }) {
  const [keys, setKeys] = useState(() => EXPORT_COLUMNS.map((c) => c.key))
  const [error, setError] = useState('')

  const toggle = (key) => {
    setError('')
    setKeys((cur) => (cur.includes(key) ? cur.filter((k) => k !== key) : [...cur, key]))
  }

  const download = () => {
    if (keys.length === 0) {
      setError('Select at least one column.')
      return
    }
    onDownload({ columns: EXPORT_COLUMNS.filter((c) => keys.includes(c.key)) })
  }

  return (
    <Modal open={open} onClose={onClose} size="sm">
      <div className="text-center">
        <div className="mx-auto grid size-12 place-items-center rounded-full bg-primary-soft text-primary">
          <Upload className="size-5" />
        </div>
        <h2 className="mt-3 text-2xl font-bold">Export short-listed applicants</h2>
        <p className="mt-1 text-sm text-muted">Choose the columns to include in the CSV file.</p>
      </div>

      <fieldset className={cn('mt-5 rounded-lg border px-4 pt-2 pb-3', error ? 'border-danger/50' : 'border-line')}>
        <legend className="px-1 text-[13px] font-semibold text-ink">Columns</legend>
        <div className="grid grid-cols-2 gap-x-4 gap-y-2">
          {EXPORT_COLUMNS.map((c) => (
            <Checkbox key={c.key} label={c.label} checked={keys.includes(c.key)} onChange={() => toggle(c.key)} />
          ))}
        </div>
      </fieldset>
      {error && (
        <p className="mt-1.5 text-xs text-danger" role="alert">
          {error}
        </p>
      )}

      <Button fullWidth size="lg" className="mt-5" onClick={download} loading={busy}>
        Download
      </Button>
    </Modal>
  )
}
