import { useState } from 'react'
import { useToast } from '../../../context/toastContext'
import { api, fieldErrors } from '../../../lib/api'
import { APP_STATUS, APP_STATUS_LIST } from '../../../lib/constants'
import { isValid, required, validatePastDate, validateUrl } from '../../../lib/validation'
import { Button, Input, Modal, Select, Textarea } from '../../../components/ui'

const today = () => new Date().toISOString().slice(0, 10)

/**
 * "Add external application" popup (FR-S9).
 * initial: optional { title, company, link, fromListingId } when opened from an external listing.
 * onAdded(record) gets the created record from the server.
 * Render it with a key so the form resets every time it opens.
 */
export default function ExternalApplicationModal({ open, onClose, onAdded, initial }) {
  const toast = useToast()
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState({
    title: initial?.title ?? '',
    company: initial?.company ?? '',
    link: initial?.link ?? '',
    appliedAt: today(),
    status: APP_STATUS.APPLIED,
    notes: '',
  })
  const [errors, setErrors] = useState({})
  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }))

  const save = async () => {
    const found = {
      title: required(form.title, 'Role title is required.'),
      company: required(form.company, 'Company is required.'),
      appliedAt: validatePastDate(form.appliedAt),
      link: validateUrl(form.link),
    }
    setErrors(found)
    if (!isValid(found)) {
      toast.error('Please fix the highlighted fields.')
      return
    }
    setSaving(true)
    try {
      const record = await api.post('/external-applications', {
        company: form.company.trim(),
        title: form.title.trim(),
        link: form.link.trim(),
        appliedAt: new Date(`${form.appliedAt}T12:00:00`).toISOString(),
        status: form.status,
        notes: form.notes.trim(),
        fromListingId: initial?.fromListingId ?? null,
      })
      toast.success('Application added.')
      onAdded?.(record)
      onClose()
    } catch (err) {
      setErrors(fieldErrors(err))
      toast.error(err.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Add external application"
      description="Track an application you completed on another site."
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={save} disabled={saving}>
            Add to tracker
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        <Input label="Role title" required placeholder="e.g. Business Analyst Intern" value={form.title} onChange={set('title')} error={errors.title} />
        <Input label="Company" required placeholder="Company name" value={form.company} onChange={set('company')} error={errors.company} />
        <Input label="Link" type="url" placeholder="https://" hint="Optional" value={form.link} onChange={set('link')} error={errors.link} />
        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Date applied"
            required
            type="date"
            max={today()}
            value={form.appliedAt}
            onChange={set('appliedAt')}
            error={errors.appliedAt}
          />
          <Select label="Status" options={APP_STATUS_LIST} value={form.status} onChange={set('status')} />
        </div>
        <Textarea label="Notes" rows={3} maxLength={500} placeholder="Optional" value={form.notes} onChange={set('notes')} />
      </div>
    </Modal>
  )
}
