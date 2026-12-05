/*
  Admin - Imported listings (screen 22, FR-AD4)
  Listings from the external job API wait here until the admin edits, publishes or rejects them.
*/
import { useState } from 'react'
import { Briefcase, Inbox, ShieldCheck } from 'lucide-react'
import { Badge, Button, ConfirmDialog, EmptyState, PageHeader, Select, Tabs } from '../../../components/ui'
import { useToast } from '../../../context/toastContext'
import { useDocumentTitle } from '../../../hooks/useDocumentTitle'
import { useApi } from '../../../hooks/useApi'
import { api } from '../../../lib/api'
import { formatDateTime, timeAgo } from '../../../lib/format'
import ImportEditModal from '../components/ImportEditModal'
import CompareModal from '../components/CompareModal'
import LoadState from '../components/LoadState'

const REQUIRED = ['title', 'companyName', 'city', 'trainingType', 'externalUrl']

const isMissingInfo = (item) => REQUIRED.some((key) => !String(item[key] ?? '').trim())

function reviewBadge(item) {
  if (item.status === 'published') return <Badge tone="success">Published</Badge>
  if (item.status === 'rejected') return <Badge tone="danger">Rejected</Badge>
  if (item.duplicateOf) return <Badge tone="danger">Possible duplicate</Badge>
  if (isMissingInfo(item)) return <Badge tone="warning">Missing info</Badge>
  return <Badge tone="info">Ready to review</Badge>
}

// a 400 from publish lists each missing field; show them all
const errorText = (err) => (err.details?.length ? err.details.map((d) => d.message).join(' ') : err.message)

export default function ImportedListingsPage() {
  useDocumentTitle('Imported listings')
  const toast = useToast()
  const [tab, setTab] = useState('new')
  const [sort, setSort] = useState('newest')
  const [editing, setEditing] = useState(null)
  const [comparing, setComparing] = useState(null)
  const [rejecting, setRejecting] = useState(null)
  const [busyId, setBusyId] = useState(null)

  const { data, error, loading, reload, setData } = useApi('/admin/imported-listings', { status: tab, sort })
  const visible = data?.data ?? []
  const count = (status) => data?.counts?.[status] ?? 0

  // publish / reject on the server (it checks the required fields and writes the audit log), then refresh list and counts
  const act = async (item, action, body, message) => {
    setBusyId(item.id)
    try {
      await api.post(`/admin/imported-listings/${item.id}/${action}`, body)
      toast.success(message)
      reload()
      return true
    } catch (err) {
      toast.error(errorText(err))
      return false
    } finally {
      setBusyId(null)
    }
  }

  const publish = (item) => act(item, 'publish', {}, 'Listing published. Students can now find it in search.')
  const reject = (item) => act(item, 'reject', undefined, 'Imported listing rejected.')

  // errors go back to the modal, which shows them on its fields
  const saveEdit = async (patch) => {
    const updated = await api.patch(`/admin/imported-listings/${editing.id}`, patch)
    setData((d) => ({ ...d, data: d.data.map((i) => (i.id === updated.id ? { ...updated, duplicateOf: i.duplicateOf } : i)) }))
    setEditing(null)
    toast.success('Imported listing updated.')
  }

  // keep imported: publish it and remove the older listing; keep existing: reject the import
  const keepImported = async () => {
    if (await act(comparing, 'publish', { replaceDuplicate: true }, 'Imported listing published and the older one removed.'))
      setComparing(null)
  }

  const keepExisting = async () => {
    if (await act(comparing, 'reject', undefined, 'Kept the existing listing. The import was rejected.')) setComparing(null)
  }

  const existing = comparing?.duplicateOf ?? null

  return (
    <>
      <PageHeader eyebrow="Admin console" title="Imported listings" subtitle="Review external opportunities before publishing them." />

      <div className="mb-6 inline-flex items-center gap-2 rounded-lg border border-line bg-[#efefec] px-3 py-2 text-xs text-body">
        <ShieldCheck className="size-3.5 text-muted" />
        Listings imported from the external job listing API. Review before publishing.
      </div>

      <div className="mb-3 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold">Review queue</h2>
          <p className="text-[11px] text-muted">
            {count('new')} listing{count('new') === 1 ? '' : 's'} waiting
          </p>
        </div>
        <Select
          aria-label="Sort"
          className="w-44"
          value={sort}
          onChange={(e) => setSort(e.target.value)}
          options={[
            { value: 'newest', label: 'Newest first' },
            { value: 'oldest', label: 'Oldest first' },
          ]}
        />
      </div>

      <Tabs
        className="mb-4"
        value={tab}
        onChange={setTab}
        options={[
          { value: 'new', label: 'Waiting', count: count('new') },
          { value: 'published', label: 'Published', count: count('published') },
          { value: 'rejected', label: 'Rejected', count: count('rejected') },
        ]}
      />

      <LoadState loading={loading} error={error} onRetry={reload}>
        <div className="overflow-hidden rounded-xl border border-line bg-white">
          {visible.length === 0 && (
            <EmptyState
              icon={Inbox}
              title={tab === 'new' ? 'Nothing waiting for review' : `No ${tab} listings`}
              message={tab === 'new' ? 'New imports from your sources will appear here.' : undefined}
            />
          )}
          {visible.map((item) => (
            <div key={item.id} className="flex flex-col gap-3 border-b border-line p-4 last:border-b-0 md:flex-row md:items-center">
              <div className="flex min-w-0 flex-1 items-start gap-3">
                <div className="grid size-10 shrink-0 place-items-center rounded-lg border border-line bg-[#f4f4f1] text-ink">
                  <Briefcase className="size-4" />
                </div>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-[14px] font-semibold text-ink">{item.title || 'Untitled listing'}</p>
                    <Badge className="border border-line bg-white">External</Badge>
                  </div>
                  <p className="text-xs text-muted">
                    {[item.companyName, item.city].filter(Boolean).join(' · ') || 'Company and city missing'}
                  </p>
                  <p className="mt-0.5 text-[11px] text-muted" title={formatDateTime(item.importedAt)}>
                    Imported {timeAgo(item.importedAt).toLowerCase()}
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2 md:justify-end">
                {reviewBadge(item)}
                {item.status === 'new' && (
                  <>
                    <Button variant="secondary" size="sm" onClick={() => setEditing(item)}>
                      Edit
                    </Button>
                    {item.duplicateOf && (
                      <Button variant="secondary" size="sm" onClick={() => setComparing(item)}>
                        Compare
                      </Button>
                    )}
                    <Button variant="secondary" size="sm" loading={busyId === item.id} onClick={() => publish(item)}>
                      Publish
                    </Button>
                    <Button variant="danger-outline" size="sm" disabled={busyId === item.id} onClick={() => setRejecting(item)}>
                      Reject
                    </Button>
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      </LoadState>

      {editing && <ImportEditModal key={editing.id} item={editing} onClose={() => setEditing(null)} onSave={saveEdit} />}

      {comparing && (
        <CompareModal
          item={comparing}
          existing={existing}
          companyName={existing?.companyName ?? ''}
          busy={busyId === comparing.id}
          onClose={() => setComparing(null)}
          onKeepImported={keepImported}
          onKeepExisting={keepExisting}
        />
      )}

      <ConfirmDialog
        open={!!rejecting}
        title="Reject this imported listing?"
        message={rejecting ? `"${rejecting.title}" won't be published. You can still see it in the Rejected tab.` : ''}
        confirmLabel="Reject"
        danger
        onCancel={() => setRejecting(null)}
        onConfirm={() => {
          reject(rejecting)
          setRejecting(null)
        }}
      />
    </>
  )
}
