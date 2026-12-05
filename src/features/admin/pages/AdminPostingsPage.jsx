/*
  Admin - Postings (screen 21, FR-AD3)
  Every posting on the platform; the admin can remove one with a reason.
*/
import { useState } from 'react'
import { Briefcase, Search } from 'lucide-react'
import { Badge, Button, ConfirmDialog, EmptyState, Input, PageHeader, Select, Table, Td, Th } from '../../../components/ui'
import { useToast } from '../../../context/toastContext'
import { useDocumentTitle } from '../../../hooks/useDocumentTitle'
import { useApi } from '../../../hooks/useApi'
import { api } from '../../../lib/api'
import { LISTING_SOURCE, POSTING_STATUS, TRAINING_TYPES } from '../../../lib/constants'
import { formatDate } from '../../../lib/format'
import { PATHS } from '../../../routes/paths'
import LoadState from '../components/LoadState'
import Pager from '../components/Pager'

const STATUS_OPTIONS = [
  { value: POSTING_STATUS.OPEN, label: 'Open' },
  { value: POSTING_STATUS.CLOSED, label: 'Closed' },
  { value: POSTING_STATUS.REMOVED, label: 'Removed' },
]
const statusTone = { open: 'teal', closed: 'neutral', removed: 'danger' }

export default function AdminPostingsPage() {
  useDocumentTitle('Postings')
  const toast = useToast()
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState('')
  const [type, setType] = useState('')
  const [page, setPage] = useState(1)
  const [removing, setRemoving] = useState(null)
  const [busyId, setBusyId] = useState(null)

  const { data, error, loading, reload, setData } = useApi('/admin/listings', { q: query.trim(), status, type, page, limit: 50 })
  const postings = data?.data ?? []

  // a new filter starts again from page 1
  const filter = (set) => (e) => {
    set(e.target.value)
    setPage(1)
  }

  // the server hides it from students and notifies the company with the reason
  const remove = async (reason) => {
    const listing = removing
    setRemoving(null)
    setBusyId(listing.id)
    try {
      const updated = await api.post(`/admin/listings/${listing.id}/remove`, { reason })
      setData((d) => ({ ...d, data: d.data.map((l) => (l.id === updated.id ? { ...l, ...updated, company: l.company } : l)) }))
      toast.success('Posting removed.')
    } catch (err) {
      toast.error(err.message)
    } finally {
      setBusyId(null)
    }
  }

  return (
    <>
      <PageHeader eyebrow="Admin console" title="Postings" subtitle="Review and moderate all published opportunities." />

      <div className="mb-4 grid gap-3 rounded-xl border border-line bg-white p-3 sm:grid-cols-[1fr_180px_200px]">
        <Input
          icon={Search}
          aria-label="Search posting or company"
          placeholder="Search posting or company"
          value={query}
          onChange={filter(setQuery)}
        />
        <Select aria-label="Status" value={status} onChange={filter(setStatus)} options={STATUS_OPTIONS} placeholder="All statuses" />
        <Select
          aria-label="Training type"
          value={type}
          onChange={filter(setType)}
          options={TRAINING_TYPES}
          placeholder="All training types"
        />
      </div>

      <LoadState loading={loading} error={error} onRetry={reload}>
        {postings.length === 0 ? (
          <div className="rounded-xl border border-line bg-white">
            <EmptyState icon={Briefcase} title="No postings found" message="Try a different search or filter." />
          </div>
        ) : (
          <Table>
            <thead>
              <tr>
                <Th>Posting</Th>
                <Th>Company</Th>
                <Th>Status</Th>
                <Th>City</Th>
                <Th>Deadline</Th>
                <Th className="text-right">Actions</Th>
              </tr>
            </thead>
            <tbody>
              {postings.map((l) => (
                <tr key={l.id}>
                  <Td className="max-w-[280px]">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[13px] font-semibold text-ink">{l.title}</span>
                      {l.source === LISTING_SOURCE.EXTERNAL && <Badge className="border border-line bg-white">External</Badge>}
                    </div>
                    {l.status === POSTING_STATUS.REMOVED && l.removedReason && (
                      <p className="mt-0.5 text-[11px] text-danger">Removed: {l.removedReason}</p>
                    )}
                  </Td>
                  <Td className="text-[13px]">{l.company?.name ?? l.companyName}</Td>
                  <Td>
                    <Badge tone={statusTone[l.status] ?? 'neutral'}>
                      {STATUS_OPTIONS.find((s) => s.value === l.status)?.label ?? l.status}
                    </Badge>
                  </Td>
                  <Td className="text-[13px]">{l.city}</Td>
                  <Td className="text-[13px] whitespace-nowrap">{formatDate(l.deadline)}</Td>
                  <Td>
                    <div className="flex justify-end gap-2">
                      <Button variant="secondary" size="sm" to={PATHS.listing(l.id)}>
                        View
                      </Button>
                      <Button
                        variant="danger-outline"
                        size="sm"
                        disabled={l.status === POSTING_STATUS.REMOVED}
                        loading={busyId === l.id}
                        onClick={() => setRemoving(l)}
                      >
                        Remove
                      </Button>
                    </div>
                  </Td>
                </tr>
              ))}
            </tbody>
          </Table>
        )}
        <Pager {...data} onChange={setPage} />
      </LoadState>

      <ConfirmDialog
        open={!!removing}
        title="Remove this posting?"
        message={removing ? `"${removing.title}" will be hidden from students. The company will see your reason.` : ''}
        confirmLabel="Remove posting"
        danger
        requireReason
        reasonPlaceholder="Explain why this posting is removed."
        onCancel={() => setRemoving(null)}
        onConfirm={remove}
      />
    </>
  )
}
