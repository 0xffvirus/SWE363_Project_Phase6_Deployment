/*
  Shortlist workspace (screen 16, FR-C7, FR-C8, FR-AI3, FR-AI4, FR-AI5).
  Rendered by ApplicantsPage with three props:
    listing       the posting
    applications  every application of the posting, each { ...application, student }
    onChange      reloads both after the shortlist is approved
  Table changes show at once and are then saved through the shortlist-tables API.

  Three modes:
    1. posting open                -> lock card
    2. closed, shortlist not done  -> applicants pool + tables + assistant
    3. shortlist approved          -> summary card + read-only tables
*/
import { useMemo, useState } from 'react'
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  TouchSensor,
  pointerWithin,
  rectIntersection,
  useSensor,
  useSensors,
} from '@dnd-kit/core'
import { GripVertical } from 'lucide-react'
import { ConfirmDialog } from '../../../components/ui'
import { useToast } from '../../../context/toastContext'
import { useAiStatus } from '../../../hooks/useAiStatus'
import { useApi } from '../../../hooks/useApi'
import { api } from '../../../lib/api'
import { POSTING_STATUS } from '../../../lib/constants'
import { LoadError, Loading } from '../components/RequestState'
import { AI_LABEL, REASON_UNAVAILABLE, reasonFor } from './reasons'
import AddToTableModal from './AddToTableModal'
import ApplicantPool from './ApplicantPool'
import AssistantChat from './AssistantChat'
import TableNameModal from './TableNameModal'
import TablesPanel from './TablesPanel'
import { ApprovedCard, LockedCard } from './WorkspaceModes'
import {
  DEFAULT_COLUMNS,
  addToTable,
  deleteTable,
  insertTable,
  isUnderReview,
  isWithdrawn,
  makeTable,
  patchTable,
  removeFromTable,
  saveTables,
  sortApplications,
  sortTable,
} from './tableActions'

const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`

// drop on the table under the pointer (rows are wide, so comparing rectangles would miss)
const pointerFirst = (args) => {
  const hits = pointerWithin(args)
  return hits.length ? hits : rectIntersection(args)
}

export default function ShortlistWorkspace({ listing, applications, onChange }) {
  const toast = useToast()
  const [sort, setSort] = useState('appliedAt')
  const [selected, setSelected] = useState(() => new Set())
  const [nameModal, setNameModal] = useState(null) // { table } when renaming, { table: null } when creating
  const [addOpen, setAddOpen] = useState(false)
  const [deleting, setDeleting] = useState(null)
  const [dragLabel, setDragLabel] = useState('')
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 })
  const [approving, setApproving] = useState(null)
  const [showReasons, setShowReasons] = useState(false)
  const { aiAvailable } = useAiStatus()
  // FR-AI4 / FR-AI5: reasons are always labelled, and unavailable when the AI service is down
  const reasonOf = (app) =>
    aiAvailable ? `${AI_LABEL} · ${reasonFor(app.student, listing)}` : REASON_UNAVAILABLE
  // distance: clicks on checkboxes and links still work; delay: phones can still scroll
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 200, tolerance: 6 } }),
  )

  const tablesApi = useApi(listing.status === POSTING_STATUS.OPEN ? null : `/listings/${listing.id}/shortlist-tables`)
  const tables = useMemo(() => tablesApi.data?.data ?? [], [tablesApi.data])
  const appsById = useMemo(() => Object.fromEntries(applications.map((a) => [a.id, a])), [applications])
  const poolApps = useMemo(
    () => sortApplications(applications, sort, { newestFirst: true }),
    [applications, sort],
  )

  if (listing.status === POSTING_STATUS.OPEN) return <LockedCard />
  if (tablesApi.error) return <LoadError error={tablesApi.error} onRetry={tablesApi.reload} />
  if (!tablesApi.data) return <Loading />

  if (listing.shortlistApprovedAt) {
    return (
      <>
        <ApprovedCard listing={listing} applications={applications} />
        {tables.length > 0 && (
          <div className="mt-6 max-w-xl">
            <TablesPanel tables={tables} appsById={appsById} readOnly />
          </div>
        )}
      </>
    )
  }

  // show a table change at once, then save it; when saving fails, show what the server has.
  // Returns { localId: serverId } for new tables, or null on failure.
  const commit = async (change) => {
    const after = change({ shortlistTables: tables }).shortlistTables
    tablesApi.setData({ data: after })
    try {
      const saved = await saveTables(listing.id, tables, after)
      tablesApi.setData({ data: saved.tables })
      return saved.ids
    } catch (err) {
      toast.error(err.message)
      tablesApi.reload()
      return null
    }
  }

  // only applicants that can still be placed in a table
  const usableIds = (ids) => ids.filter((id) => appsById[id] && !isWithdrawn(appsById[id]))

  const toggle = (id) => {
    if (!usableIds([id]).length) return
    setSelected((cur) => {
      const next = new Set(cur)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  const createTable = async (name) => {
    setNameModal(null)
    if (await commit((cur) => insertTable(cur, makeTable(listing.id, name)))) toast.success(`Table "${name}" created.`)
  }

  const renameTable = async (table, name) => {
    setNameModal(null)
    if (await commit((cur) => patchTable(cur, table.id, { name }))) toast.success('Table renamed.')
  }

  const addSelected = async ({ tableId, newName }) => {
    const ids = usableIds([...selected])
    const name = newName ?? tables.find((t) => t.id === tableId)?.name ?? 'the table'
    setSelected(new Set())
    setAddOpen(false)
    const saved = await commit((cur) =>
      newName ? insertTable(cur, makeTable(listing.id, newName, 'company', ids)) : addToTable(cur, tableId, ids),
    )
    if (saved) toast.success(`Added ${plural(ids.length, 'applicant')} to ${name}.`)
  }

  // which application ids a drag carries: ticked rows travel together (multi-select drag)
  const draggedIds = (activeId) => {
    const [kind, ...rest] = String(activeId).split(':')
    if (kind === 'pool') {
      const appId = rest[0]
      return selected.has(appId) ? usableIds([...selected]) : usableIds([appId])
    }
    if (kind === 'table') return [rest[1]]
    return []
  }

  const handleDragEnd = async ({ active, over }) => {
    setDragLabel('')
    if (!over || !String(over.id).startsWith('drop:')) return
    const targetId = String(over.id).slice(5)
    const target = tables.find((t) => t.id === targetId)
    const ids = draggedIds(active.id)
    if (!target || ids.length === 0) return

    const [kind, sourceId] = String(active.id).split(':')
    if (kind === 'table') {
      if (sourceId === targetId) return
      const source = tables.find((t) => t.id === sourceId)
      if (await commit((cur) => addToTable(removeFromTable(cur, sourceId, ids), targetId, ids))) {
        toast.success(`Moved ${appsById[ids[0]]?.student?.name ?? 'applicant'} from ${source?.name} to ${target.name}.`)
      }
      return
    }
    const fresh = ids.filter((id) => !target.applicationIds.includes(id))
    if (fresh.length === 0) {
      toast.info(`Already in ${target.name}.`)
      return
    }
    if (selected.has(String(active.id).slice(5))) setSelected(new Set())
    if (await commit((cur) => addToTable(cur, targetId, fresh))) {
      toast.success(`Added ${plural(fresh.length, 'applicant')} to ${target.name}.`)
    }
  }

  const handleDragStart = ({ active, activatorEvent }) => {
    // keep the floating label under the cursor, even when a wide table row is dragged
    const rect = active.rect.current.initial
    const point = activatorEvent?.touches?.[0] ?? activatorEvent
    if (rect && point && 'clientX' in point) setDragOffset({ x: point.clientX - rect.left, y: point.clientY - rect.top })
    const ids = draggedIds(active.id)
    setDragLabel(ids.length > 1 ? `${ids.length} applicants` : (appsById[ids[0]]?.student?.name ?? 'Applicant'))
  }

  // FR-C8: N = table members Under Review, M = every other Under Review applicant (Withdrawn skipped)
  const shortlistSplit = (table) => {
    const members = new Set(table.applicationIds)
    const underReview = applications.filter(isUnderReview)
    return {
      shortlisted: underReview.filter((a) => members.has(a.id)).map((a) => a.id),
      others: underReview.filter((a) => !members.has(a.id)).map((a) => a.id),
    }
  }

  // FR-C8: the server short-lists the members, rejects the other Under Review applicants and notifies them
  const approveShortlist = async () => {
    const table = approving
    setApproving(null)
    try {
      await api.post(`/listings/${listing.id}/shortlist/approve`, { tableId: table.id })
      toast.success('Shortlist approved.')
      tablesApi.reload() // the chosen table is now marked as the shortlist
      onChange()
    } catch (err) {
      toast.error(err.message)
    }
  }

  const tableHandlers = (table) => ({
    onRename: () => setNameModal({ table }),
    onDelete: () => setDeleting(table),
    onSort: async (field) => {
      if (await commit((cur) => sortTable(cur, table.id, field, appsById))) toast.success(`${table.name} sorted.`)
    },
    onToggleColumn: (key) => {
      const current = table.columns ?? DEFAULT_COLUMNS
      const columns = current.includes(key) ? current.filter((c) => c !== key) : [...current, key]
      commit((cur) => patchTable(cur, table.id, { columns }))
    },
    onUseAsShortlist: () => setApproving(table),
    onRemoveRow: async (appId) => {
      if (await commit((cur) => removeFromTable(cur, table.id, [appId]))) {
        toast.info(`Removed ${appsById[appId]?.student?.name ?? 'applicant'} from ${table.name}.`)
      }
    },
  })

  return (
    <>
      <DndContext
        sensors={sensors}
        collisionDetection={pointerFirst}
        onDragStart={handleDragStart}
        onDragEnd={handleDragEnd}
        onDragCancel={() => setDragLabel('')}
      >
        <div className="mt-8 grid items-start gap-6 lg:grid-cols-[1fr_360px]">
          <ApplicantPool
            apps={poolApps}
            sort={sort}
            onSortChange={setSort}
            selected={selected}
            onToggle={toggle}
            onAddToTable={() => setAddOpen(true)}
          />
          <TablesPanel
            tables={tables}
            appsById={appsById}
            onNewTable={() => setNameModal({ table: null })}
            tableHandlers={tableHandlers}
            showReasons={showReasons}
            onToggleReasons={setShowReasons}
            reasonOf={reasonOf}
          />
        </div>
        <DragOverlay dropAnimation={null}>
          {dragLabel && (
            <div
              className="pointer-events-none inline-flex w-max items-center gap-2 rounded-lg bg-night px-3 py-2 text-xs font-semibold text-white shadow-xl"
              style={{ transform: `translate(${dragOffset.x - 12}px, ${dragOffset.y - 16}px)` }}
            >
              <GripVertical className="size-3.5" />
              {dragLabel}
            </div>
          )}
        </DragOverlay>
      </DndContext>

      <div className="mt-6">
        <AssistantChat listing={listing} applications={applications} tables={tables} commit={commit} />
      </div>

      {nameModal && (
        <TableNameModal
          open
          table={nameModal.table}
          tables={tables}
          onClose={() => setNameModal(null)}
          onSave={(name) => (nameModal.table ? renameTable(nameModal.table, name) : createTable(name))}
        />
      )}

      {addOpen && (
        <AddToTableModal
          open
          count={selected.size}
          tables={tables}
          onClose={() => setAddOpen(false)}
          onAdd={addSelected}
        />
      )}

      <ConfirmDialog
        open={!!approving}
        title="Use this table as the shortlist?"
        message={
          approving
            ? (() => {
                const { shortlisted, others } = shortlistSplit(approving)
                return `${plural(shortlisted.length, 'applicant')} will become Short-Listed. ${plural(others.length, 'applicant')} will be Rejected. This can't be undone.`
              })()
            : ''
        }
        confirmLabel="Confirm"
        onCancel={() => setApproving(null)}
        onConfirm={approveShortlist}
      />

      <ConfirmDialog
        open={!!deleting}
        title="Delete this table?"
        message={deleting ? `"${deleting.name}" will be deleted. The applicants stay in the applicants list.` : ''}
        confirmLabel="Delete table"
        danger
        onCancel={() => setDeleting(null)}
        onConfirm={async () => {
          const { id } = deleting
          setDeleting(null)
          if (await commit((cur) => deleteTable(cur, id))) toast.success('Table deleted.')
        }}
      />
    </>
  )
}
