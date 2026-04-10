import { randomUUID } from 'node:crypto'
import type { AssetJob } from '../src/types.ts'
import type { RequestScope } from './auth.ts'
import type { QueueJobRecord } from './db.ts'
import { readDatabase, resetDatabase, updateDatabase } from './db.ts'
import { updateAssetJob } from './asset-store.ts'

const scheduledTimers = new Map<string, ReturnType<typeof setTimeout>>()

function clearScheduledTimer(queueJobId: string) {
  const timer = scheduledTimers.get(queueJobId)

  if (timer) {
    clearTimeout(timer)
    scheduledTimers.delete(queueJobId)
  }
}

function completeQueueJob(queueJobId: string) {
  updateDatabase((database) => {
    const queueJob = database.queueJobs.find((entry) => entry.id === queueJobId)

    if (queueJob) {
      queueJob.status = 'completed'
    }
  })
  clearScheduledTimer(queueJobId)
}

function failQueueJob(queueJobId: string, error: string) {
  updateDatabase((database) => {
    const queueJob = database.queueJobs.find((entry) => entry.id === queueJobId)

    if (queueJob) {
      queueJob.status = 'failed'
      queueJob.lastError = error
      queueJob.attempts += 1
    }
  })
  clearScheduledTimer(queueJobId)
}

function scheduleQueueRecord(record: QueueJobRecord) {
  clearScheduledTimer(record.id)
  const delay = Math.max(0, new Date(record.runAt).getTime() - Date.now())

  const timer = setTimeout(() => {
    try {
      const updated = updateAssetJob(
        record.assetJobId,
        {
          ownerId: record.ownerId,
          workspaceId: record.workspaceId,
        },
        record.patch,
      )

      if (!updated) {
        failQueueJob(record.id, `Asset job ${record.assetJobId} was not found.`)
        return
      }

      completeQueueJob(record.id)
    } catch (error) {
      failQueueJob(
        record.id,
        error instanceof Error ? error.message : 'Unknown queue processing error.',
      )
    }
  }, delay)

  scheduledTimers.set(record.id, timer)
}

export function startQueueWorker() {
  const database = readDatabase()

  for (const queueJob of database.queueJobs) {
    if (queueJob.status === 'pending') {
      scheduleQueueRecord(queueJob)
    }
  }
}

export function enqueueAssetTransition(
  scope: RequestScope,
  assetJob: AssetJob,
  patch: Partial<Omit<AssetJob, 'id' | 'createdAt' | 'ownerId' | 'workspaceId'>>,
  delayMs: number,
) {
  const record = updateDatabase((database) => {
    const queueRecord: QueueJobRecord = {
      id: `queue-${randomUUID()}`,
      kind: 'asset-transition',
      ownerId: scope.ownerId,
      workspaceId: scope.workspaceId,
      assetJobId: assetJob.id,
      runAt: new Date(Date.now() + delayMs).toISOString(),
      status: 'pending',
      attempts: 0,
      patch,
    }

    database.queueJobs.push(queueRecord)
    return queueRecord
  })

  scheduleQueueRecord(record)
  return record
}

export function resetQueueWorker() {
  for (const queueJobId of scheduledTimers.keys()) {
    clearScheduledTimer(queueJobId)
  }
  resetDatabase()
}
