/*
  Admin - Company requests (screen 19, FR-AD1)
  Pending company registrations: review in a drawer, approve or reject with a reason.
*/
import { useState } from 'react'
import { Building2, ChevronRight, FileText, ShieldCheck } from 'lucide-react'
import {
  Avatar,
  Badge,
  Button,
  Checkbox,
  ConfirmDialog,
  Drawer,
  EmptyState,
  Modal,
  PageHeader,
  Table,
  Td,
  Th,
} from '../../../components/ui'
import { useToast } from '../../../context/toastContext'
import { useDocumentTitle } from '../../../hooks/useDocumentTitle'
import { useApi } from '../../../hooks/useApi'
import { api } from '../../../lib/api'
import { formatDate } from '../../../lib/format'
import StatChip from '../components/StatChip'
import DetailList from '../components/DetailList'
import LoadState from '../components/LoadState'

const CHECKS = ['Company name matches CR', 'CR is active and valid', 'Contact email domain verified']

function RequestDrawer({ request, busy, onClose, onApprove, onReject }) {
  const [checks, setChecks] = useState([false, false, false])
  const [docOpen, setDocOpen] = useState(false)
  const { company } = request

  return (
    <Drawer
      open
      onClose={onClose}
      footer={
        <>
          <Button className="flex-1" loading={busy} onClick={onApprove}>
            Approve company
          </Button>
          <Button className="flex-1" variant="danger" disabled={busy} onClick={onReject}>
            Reject request
          </Button>
        </>
      }
    >
      <Avatar name={company.name} src={company.logo} size="lg" />
      <h2 className="mt-4 text-2xl font-bold">{company.name}</h2>
      <p className="text-xs text-muted">
        {company.industry} · {company.city}
      </p>
      <Badge tone="warning" className="mt-3">
        Pending review
      </Badge>

      <div className="mt-5 border-t border-line pt-5">
        <h3 className="text-lg font-bold">Registration details</h3>
        <DetailList
          rows={[
            ['CR number', company.crNumber],
            ['Submitted', formatDate(company.submittedAt ?? request.account.createdAt)],
            ['Contact person', company.contactPerson],
            ['Work email', company.email],
            ['Phone', company.phone],
          ]}
        />
      </div>

      <div className="mt-4 flex items-center gap-3 rounded-xl border border-line p-3">
        <FileText className="size-6 shrink-0 text-primary" />
        <div className="min-w-0 flex-1">
          <p className="text-[13px] font-semibold text-ink">Commercial Registration</p>
          <p className="truncate text-[11px] text-muted">CR_{company.crNumber}.pdf</p>
        </div>
        <Button variant="secondary" size="sm" onClick={() => setDocOpen(true)}>
          View document
        </Button>
      </div>

      <div className="mt-5 border-t border-line pt-5">
        <h3 className="text-lg font-bold">Verification checklist</h3>
        <div className="mt-2 space-y-2">
          {CHECKS.map((label, i) => (
            <Checkbox
              key={label}
              label={label}
              checked={checks[i]}
              onChange={(e) => setChecks((cur) => cur.map((v, j) => (j === i ? e.target.checked : v)))}
            />
          ))}
        </div>
      </div>

      <Modal open={docOpen} onClose={() => setDocOpen(false)} title="Commercial Registration" size="sm">
        <p className="text-sm text-body">Document preview is not available in the front-end prototype.</p>
        <p className="mt-3 rounded-lg bg-canvas px-3 py-2 text-sm">
          CR number: <span className="font-semibold text-ink">{company.crNumber}</span>
        </p>
      </Modal>
    </Drawer>
  )
}

export default function CompanyRequestsPage() {
  useDocumentTitle('Company requests')
  const { data, error, loading, reload } = useApi('/admin/company-requests')
  const toast = useToast()
  const [selectedId, setSelectedId] = useState(null)
  const [rejecting, setRejecting] = useState(false)
  const [busy, setBusy] = useState(false)

  const requests = data?.data ?? []
  const summary = data?.summary ?? {}
  const selected = requests.find((r) => r.account.id === selectedId) ?? null

  // approve / reject on the server (it notifies the company and writes the audit log), then refresh the list
  const decide = async (action, body, message) => {
    setBusy(true)
    try {
      await api.post(`/admin/company-requests/${selected.company.id}/${action}`, body)
      setSelectedId(null)
      toast.success(message)
      reload()
    } catch (err) {
      toast.error(err.message)
    } finally {
      setBusy(false)
    }
  }

  const approve = () => decide('approve', undefined, 'Company approved.')

  const reject = (reason) => {
    setRejecting(false)
    decide('reject', { reason }, 'Company request rejected.')
  }

  return (
    <>
      <PageHeader eyebrow="Admin console" title="Company requests" subtitle="Review and verify company registrations." />

      <div className="mb-5 flex flex-wrap gap-3">
        <StatChip value={summary.pending ?? '-'} label="Pending review" />
        <StatChip value={summary.approvedThisMonth ?? '-'} label="Approved this month" />
        <StatChip value={summary.rejectedThisMonth ?? '-'} label="Rejected this month" />
      </div>

      <LoadState loading={loading} error={error} onRetry={reload}>
        {requests.length === 0 ? (
          <div className="rounded-xl border border-line bg-white">
            <EmptyState icon={Building2} title="No pending requests" message="New company registrations will appear here." />
          </div>
        ) : (
          <Table>
            <thead>
              <tr>
                <Th>Company</Th>
                <Th>Industry</Th>
                <Th>City</Th>
                <Th>CR number</Th>
                <Th>Submitted</Th>
                <Th>
                  <span className="sr-only">Open</span>
                </Th>
              </tr>
            </thead>
            <tbody>
              {requests.map(({ account, company }) => (
                <tr key={account.id} onClick={() => setSelectedId(account.id)} className="cursor-pointer hover:bg-canvas/60">
                  <Td>
                    <div className="flex items-center gap-3">
                      <Avatar name={company.name} src={company.logo} />
                      <button
                        type="button"
                        className="text-left text-[13px] font-semibold text-ink hover:text-primary"
                        onClick={(e) => {
                          e.stopPropagation()
                          setSelectedId(account.id)
                        }}
                      >
                        {company.name}
                      </button>
                    </div>
                  </Td>
                  <Td className="text-[13px]">{company.industry}</Td>
                  <Td className="text-[13px]">{company.city}</Td>
                  <Td className="text-[13px]">{company.crNumber}</Td>
                  <Td className="text-[13px] whitespace-nowrap">{formatDate(company.submittedAt ?? account.createdAt)}</Td>
                  <Td className="w-10 text-muted">
                    <ChevronRight className="size-4" />
                  </Td>
                </tr>
              ))}
            </tbody>
          </Table>
        )}
      </LoadState>

      {selected && (
        <RequestDrawer
          key={selected.account.id}
          request={selected}
          busy={busy}
          onClose={() => setSelectedId(null)}
          onApprove={approve}
          onReject={() => setRejecting(true)}
        />
      )}

      <ConfirmDialog
        open={rejecting}
        title="Reject company request?"
        message="The reason will be included in the company's rejection notice."
        confirmLabel="Reject request"
        danger
        requireReason
        reasonPlaceholder="Provide a clear reason that will be shared with the user."
        onCancel={() => setRejecting(false)}
        onConfirm={reject}
      >
        <div className="mt-3 flex items-center gap-2 text-xs text-muted">
          <ShieldCheck className="size-3.5 text-primary" /> {selected?.company.name}
        </div>
      </ConfirmDialog>
    </>
  )
}
