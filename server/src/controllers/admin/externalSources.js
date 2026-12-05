import ExternalSource from '../../models/ExternalSource.js'
import { audit } from '../../services/audit.js'
import { conflict, notFound } from '../../utils/HttpError.js'

// GET /api/admin/external-sources (FR-AD5)
export async function listSources(req, res) {
  res.json({ data: await ExternalSource.find().sort({ name: 1 }) })
}

// PATCH /api/admin/external-sources/:id { status?, schedule? } (FR-AD5) - a disabled source stops importing; its listings stay
export async function updateSource(req, res) {
  const { status, schedule } = req.body
  const source = await ExternalSource.findByIdAndUpdate(req.params.id, req.body, { returnDocument: 'after', runValidators: true })
  if (!source) throw notFound('External source')
  await Promise.all([
    status && audit(req.user, status === 'enabled' ? 'Source enabled' : 'Source disabled', source.name),
    schedule && audit(req.user, 'Source schedule changed', `${source.name} - ${schedule}`),
  ])
  res.json(source)
}

// there is no real feed yet, so a sync only records that it ran and found nothing new (clears a failed sync)
const synced = () => ({ status: 'enabled', lastSyncAt: new Date(), lastError: null, lastErrorAt: null })

// POST /api/admin/external-sources/:id/sync (FR-AD5) - "Sync now", or "Retry" on a failed source
export async function syncSource(req, res) {
  const source = await ExternalSource.findById(req.params.id)
  if (!source) throw notFound('External source')
  if (source.status === 'disabled') throw conflict('Enable this source before syncing it.')
  const retry = source.status === 'error'
  await source.set(synced()).save()
  await audit(req.user, retry ? 'Source sync retried' : 'Source synced', source.name)
  res.json(source)
}

// POST /api/admin/external-sources/sync (FR-AD5) - every source that is not disabled
export async function syncAllSources(req, res) {
  const { modifiedCount } = await ExternalSource.updateMany({ status: { $ne: 'disabled' } }, synced())
  if (modifiedCount) await audit(req.user, 'All sources synced', `${modifiedCount} sources`)
  res.json({ data: await ExternalSource.find().sort({ name: 1 }), synced: modifiedCount })
}
