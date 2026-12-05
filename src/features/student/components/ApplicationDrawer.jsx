/*
  Detail drawer of the applications tracker (FR-S5, FR-S8, FR-S9).
  Internal: timeline, details, screening answers, Withdraw / Decline offer.
  External: timeline, details, update status + notes, delete.
*/
import { useState } from 'react'
import { ExternalLink, Trash2 } from 'lucide-react'
import { useAuth } from '../../../context/authContext'
import { useToast } from '../../../context/toastContext'
import { api } from '../../../lib/api'
import { APP_STATUS, APP_STATUS_LIST } from '../../../lib/constants'
import { formatDate } from '../../../lib/format'
import { Avatar, Button, ConfirmDialog, Drawer, Select, StatusBadge, Textarea } from '../../../components/ui'
import ApplicationTimeline from './ApplicationTimeline'

const WITHDRAWABLE = [APP_STATUS.APPLIED, APP_STATUS.UNDER_REVIEW, APP_STATUS.SHORT_LISTED]

function DetailRow({ label, value }) {
  return (
    <div className="flex items-start justify-between gap-4 border-b border-line py-2.5 text-xs last:border-0">
      <dt className="text-muted">{label}</dt>
      <dd className="text-right font-semibold break-all text-ink">{value}</dd>
    </div>
  )
}

function Heading({ children }) {
  return <h3 className="text-lg font-bold">{children}</h3>
}

// status + notes form for an external application (keyed by id so it resets per application)
function ExternalEditor({ ext, onSaved }) {
  const toast = useToast()
  const [status, setStatus] = useState(ext.status)
  const [notes, setNotes] = useState(ext.notes ?? '')
  const [saving, setSaving] = useState(false)

  // the server adds the status change to the history
  const save = async () => {
    setSaving(true)
    try {
      await api.patch(`/external-applications/${ext.id}`, { status, notes: notes.trim() })
      toast.success('Application updated.')
      onSaved?.()
    } catch (err) {
      toast.error(err.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="flex flex-col gap-3">
      <Select label="Update status" options={APP_STATUS_LIST} value={status} onChange={(e) => setStatus(e.target.value)} />
      <Textarea label="Notes" rows={3} maxLength={500} value={notes} onChange={(e) => setNotes(e.target.value)} />
      <div>
        <Button onClick={save} disabled={saving}>
          Save
        </Button>
      </div>
    </div>
  )
}

/**
 * row: { kind: 'internal' | 'external', id, title, companyName, city, status, appliedAt, app?, ext?, listing? }
 * onChanged() is called after a change so the page can reload its lists.
 */
export default function ApplicationDrawer({ row, onClose, onChanged }) {
  const { profile } = useAuth()
  const toast = useToast()
  const [confirm, setConfirm] = useState(null) // 'withdraw' | 'decline' | 'delete'
  const [busy, setBusy] = useState(false)

  if (!row) return null
  const internal = row.kind === 'internal'
  const { app, ext, listing } = row
  const history = internal ? app.history : ext.history

  // the server changes the status and notifies the company (decline)
  const run = async (request, message, after) => {
    setConfirm(null)
    setBusy(true)
    try {
      await request()
      toast.success(message)
      after?.()
      onChanged?.()
    } catch (err) {
      toast.error(err.message)
    } finally {
      setBusy(false)
    }
  }
  const withdraw = () => run(() => api.post(`/applications/${app.id}/withdraw`), 'Application withdrawn.')
  const decline = () => run(() => api.post(`/applications/${app.id}/decline`), 'Offer declined. The company was notified.')
  const deleteExternal = () => run(() => api.del(`/external-applications/${ext.id}`), 'Application deleted.', onClose)

  let footer = null
  if (internal && WITHDRAWABLE.includes(app.status)) {
    footer = (
      <Button variant="danger-outline" fullWidth disabled={busy} onClick={() => setConfirm('withdraw')}>
        Withdraw application
      </Button>
    )
  } else if (internal && app.status === APP_STATUS.ACCEPTED) {
    footer = (
      <Button variant="danger-outline" fullWidth disabled={busy} onClick={() => setConfirm('decline')}>
        Decline offer
      </Button>
    )
  } else if (!internal) {
    footer = (
      <Button variant="danger-outline" icon={Trash2} fullWidth disabled={busy} onClick={() => setConfirm('delete')}>
        Delete from tracker
      </Button>
    )
  }

  const questions = listing?.screeningQuestions ?? []
  const answered = internal ? questions.filter((q) => app.answers?.[q.id]) : []

  return (
    <>
      <Drawer open onClose={onClose} footer={footer}>
        <Avatar name={row.companyName} size="lg" />
        <h2 className="mt-4 text-[26px] leading-tight font-bold">{row.title}</h2>
        <p className="mt-1 text-xs text-muted">{[row.companyName, row.city].filter(Boolean).join(' · ')}</p>
        <StatusBadge status={row.status} className="mt-3" />

        <div className="mt-6 border-t border-line pt-6">
          <Heading>Application progress</Heading>
          <div className="mt-4">
            <ApplicationTimeline history={history} status={row.status} />
          </div>
        </div>

        <div className="mt-6 border-t border-line pt-6">
          <Heading>Application details</Heading>
          <dl className="mt-2">
            <DetailRow label="Application ID" value={row.id.toUpperCase()} />
            {internal && <DetailRow label="Resume" value={profile.resume?.fileName ?? '-'} />}
            <DetailRow label="Source" value={internal ? 'Internal' : 'External'} />
            <DetailRow label="Date applied" value={formatDate(row.appliedAt)} />
            {!internal && ext.link && (
              <DetailRow
                label="Link"
                value={
                  <a href={ext.link} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-primary hover:underline">
                    Open posting <ExternalLink className="size-3" />
                  </a>
                }
              />
            )}
          </dl>
        </div>

        {answered.length > 0 && (
          <div className="mt-6 border-t border-line pt-6">
            <Heading>Screening answers</Heading>
            <dl className="mt-3 flex flex-col gap-3">
              {answered.map((q) => (
                <div key={q.id}>
                  <dt className="text-xs text-muted">{q.text}</dt>
                  <dd className="mt-0.5 text-[13px] whitespace-pre-line text-ink">{app.answers[q.id]}</dd>
                </div>
              ))}
            </dl>
          </div>
        )}

        {!internal && (
          <div className="mt-6 border-t border-line pt-6">
            <Heading>Update this application</Heading>
            <p className="mt-0.5 mb-3 text-xs text-muted">External applications are never updated automatically.</p>
            <ExternalEditor key={ext.id} ext={ext} onSaved={onChanged} />
          </div>
        )}
      </Drawer>

      <ConfirmDialog
        open={confirm === 'withdraw'}
        title="Withdraw application?"
        message="You won't be able to apply to this posting again."
        confirmLabel="Withdraw"
        danger
        onConfirm={withdraw}
        onCancel={() => setConfirm(null)}
      />
      <ConfirmDialog
        open={confirm === 'decline'}
        title="Decline offer?"
        message={`${row.companyName} will be notified that you declined the offer for ${row.title}. This can't be undone.`}
        confirmLabel="Decline offer"
        danger
        onConfirm={decline}
        onCancel={() => setConfirm(null)}
      />
      <ConfirmDialog
        open={confirm === 'delete'}
        title="Delete this application?"
        message="It will be removed from your tracker."
        confirmLabel="Delete"
        danger
        onConfirm={deleteExternal}
        onCancel={() => setConfirm(null)}
      />
    </>
  )
}
