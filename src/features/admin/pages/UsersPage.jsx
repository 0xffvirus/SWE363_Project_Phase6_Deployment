/*
  Admin - Users (screen 20, FR-AD2)
  Search students and companies, suspend (archives their content) or reactivate (restores it).
*/
import { useState } from 'react'
import { ChevronRight, Search, Users } from 'lucide-react'
import {
  Alert,
  Avatar,
  Badge,
  Button,
  ConfirmDialog,
  Drawer,
  EmptyState,
  Input,
  PageHeader,
  Select,
  Table,
  Td,
  Th,
} from '../../../components/ui'
import { useAuth } from '../../../context/authContext'
import { useToast } from '../../../context/toastContext'
import { useDocumentTitle } from '../../../hooks/useDocumentTitle'
import { useApi } from '../../../hooks/useApi'
import { api } from '../../../lib/api'
import { ACCOUNT_STATUS, ROLES } from '../../../lib/constants'
import { formatDate } from '../../../lib/format'
import DetailList from '../components/DetailList'
import LoadState from '../components/LoadState'
import Pager from '../components/Pager'

const ROLE_OPTIONS = [
  { value: ROLES.STUDENT, label: 'Student' },
  { value: ROLES.COMPANY, label: 'Company' },
]

const STATUS_OPTIONS = [
  { value: ACCOUNT_STATUS.ACTIVE, label: 'Active' },
  { value: ACCOUNT_STATUS.SUSPENDED, label: 'Suspended' },
  { value: ACCOUNT_STATUS.PENDING, label: 'Pending' },
  { value: ACCOUNT_STATUS.REJECTED, label: 'Rejected' },
  { value: ACCOUNT_STATUS.UNVERIFIED, label: 'Unverified' },
]

const statusTone = { active: 'success', suspended: 'danger' }
const statusLabel = (s) => STATUS_OPTIONS.find((o) => o.value === s)?.label ?? s
const roleLabel = (r) => ROLE_OPTIONS.find((o) => o.value === r)?.label ?? r

function AccountStatusBadge({ status }) {
  return <Badge tone={statusTone[status] ?? 'neutral'}>{statusLabel(status)}</Badge>
}

// details: GET /admin/users/:id -> { account, profile, applications | postings } (rows show '-' until it loads)
function UserDrawer({ account, details, isSelf, busy, onClose, onSuspend, onReactivate }) {
  const isStudent = account.role === ROLES.STUDENT
  const student = isStudent ? (details?.profile ?? {}) : null
  const company = isStudent ? null : details?.profile
  const suspended = account.status === ACCOUNT_STATUS.SUSPENDED

  const rows = isStudent
    ? [
        ['Email', account.email],
        ['University', student.university],
        ['Major', student.major],
        ['Phone', student.phone],
        ['Joined', formatDate(account.createdAt)],
        ['Applications', details?.applications],
      ]
    : [
        ['Email', account.email],
        ['Industry', company?.industry],
        ['City', company?.city],
        ['CR number', company?.crNumber],
        ['Joined', formatDate(account.createdAt)],
        ['Postings', details?.postings],
      ]

  return (
    <Drawer
      open
      onClose={onClose}
      footer={
        isSelf ? null : suspended ? (
          <Button className="flex-1" loading={busy} onClick={onReactivate}>
            Reactivate
          </Button>
        ) : (
          <Button className="flex-1" variant="danger" disabled={busy} onClick={onSuspend}>
            Suspend
          </Button>
        )
      }
    >
      <Avatar name={account.name} src={company?.logo} round={isStudent} size="lg" />
      <h2 className="mt-4 text-2xl font-bold">{account.name}</h2>
      <div className="mt-2 flex flex-wrap gap-2">
        <Badge>{roleLabel(account.role)}</Badge>
        <AccountStatusBadge status={account.status} />
      </div>

      {suspended && account.suspendReason && (
        <Alert tone="danger" title="Suspended" className="mt-4">
          {account.suspendReason}
        </Alert>
      )}

      <div className="mt-5 border-t border-line pt-5">
        <h3 className="text-lg font-bold">Details and activity</h3>
        <DetailList rows={rows} />
      </div>

      {!isSelf && (
        <p className="mt-4 text-xs text-muted">
          {account.role === ROLES.COMPANY
            ? 'Suspending a company logs it out and removes its open and closed postings. Reactivating restores them.'
            : 'Suspending a student logs them out and archives their applications. Reactivating restores them.'}
        </p>
      )}
    </Drawer>
  )
}

export default function UsersPage() {
  useDocumentTitle('Users')
  const { user } = useAuth()
  const toast = useToast()
  const [query, setQuery] = useState('')
  const [role, setRole] = useState('')
  const [status, setStatus] = useState('')
  const [page, setPage] = useState(1)
  const [selectedId, setSelectedId] = useState(null)
  const [suspending, setSuspending] = useState(false)
  const [busy, setBusy] = useState(false)

  const list = useApi('/admin/users', { q: query.trim(), role, status, page, limit: 50 })
  const detail = useApi(selectedId ? `/admin/users/${selectedId}` : null)
  const accounts = list.data?.data ?? []
  const selected = accounts.find((a) => a.id === selectedId) ?? null

  // a new filter starts again from page 1
  const filter = (set) => (e) => {
    set(e.target.value)
    setPage(1)
  }

  // the server locks the account out and archives / restores its content, then we show the new status
  const change = async (path, body, message) => {
    setBusy(true)
    try {
      const account = await api.post(`/admin/users/${selected.id}/${path}`, body)
      list.setData((d) => ({ ...d, data: d.data.map((a) => (a.id === account.id ? account : a)) }))
      detail.reload()
      toast.success(message)
    } catch (err) {
      toast.error(err.message)
    } finally {
      setBusy(false)
    }
  }

  const suspend = (reason) => {
    setSuspending(false)
    change('suspend', { reason }, `${selected.name} was suspended.`)
  }

  const reactivate = () => change('reactivate', undefined, `${selected.name} was reactivated.`)

  return (
    <>
      <PageHeader eyebrow="Admin console" title="Users" subtitle="Manage student and company access." />

      <div className="mb-4 grid gap-3 rounded-xl border border-line bg-white p-3 sm:grid-cols-[1fr_180px_180px]">
        <Input
          icon={Search}
          aria-label="Search name or email"
          placeholder="Search name or email"
          value={query}
          onChange={filter(setQuery)}
        />
        <Select aria-label="Role" value={role} onChange={filter(setRole)} options={ROLE_OPTIONS} placeholder="All roles" />
        <Select aria-label="Status" value={status} onChange={filter(setStatus)} options={STATUS_OPTIONS} placeholder="All statuses" />
      </div>

      <LoadState loading={list.loading} error={list.error} onRetry={list.reload}>
        {accounts.length === 0 ? (
          <div className="rounded-xl border border-line bg-white">
            <EmptyState icon={Users} title="No users found" message="Try a different search or filter." />
          </div>
        ) : (
          <Table>
            <thead>
              <tr>
                <Th>User</Th>
                <Th>Role</Th>
                <Th>Email</Th>
                <Th>Status</Th>
                <Th>Joined</Th>
                <Th>
                  <span className="sr-only">Open</span>
                </Th>
              </tr>
            </thead>
            <tbody>
              {accounts.map((a) => (
                <tr key={a.id} onClick={() => setSelectedId(a.id)} className="cursor-pointer hover:bg-canvas/60">
                  <Td>
                    <div className="flex items-center gap-3">
                      <Avatar name={a.name} round size="sm" />
                      <button
                        type="button"
                        className="text-left text-[13px] font-semibold text-ink hover:text-primary"
                        onClick={(e) => {
                          e.stopPropagation()
                          setSelectedId(a.id)
                        }}
                      >
                        {a.name}
                      </button>
                    </div>
                  </Td>
                  <Td className="text-[13px]">{roleLabel(a.role)}</Td>
                  <Td className="text-[13px]">{a.email}</Td>
                  <Td>
                    <AccountStatusBadge status={a.status} />
                  </Td>
                  <Td className="text-[13px] whitespace-nowrap">{formatDate(a.createdAt)}</Td>
                  <Td className="w-10 text-muted">
                    <ChevronRight className="size-4" />
                  </Td>
                </tr>
              ))}
            </tbody>
          </Table>
        )}
        <Pager {...list.data} onChange={setPage} />
      </LoadState>

      {selected && (
        <UserDrawer
          key={selected.id}
          account={selected}
          details={detail.data}
          busy={busy}
          isSelf={selected.id === user?.id}
          onClose={() => setSelectedId(null)}
          onSuspend={() => setSuspending(true)}
          onReactivate={reactivate}
        />
      )}

      <ConfirmDialog
        open={suspending}
        title={`Suspend ${selected?.name ?? 'this user'}?`}
        message="They will be logged out and won't be able to log in. Their content is archived until you reactivate them."
        confirmLabel="Suspend"
        danger
        requireReason
        reasonPlaceholder="Explain why this account is suspended."
        onCancel={() => setSuspending(false)}
        onConfirm={suspend}
      />
    </>
  )
}
