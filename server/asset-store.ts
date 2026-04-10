import type { AssetJob, AssetJobStatus } from '../src/types.ts'
import { resetDatabase, updateDatabase } from './db.ts'
import type { RequestScope } from './auth.ts'

function matchesScope(job: AssetJob, scope: RequestScope) {
  return job.ownerId === scope.ownerId && job.workspaceId === scope.workspaceId
}

function cloneJob(job: AssetJob): AssetJob {
  return { ...job }
}

export function upsertAssetJob(job: AssetJob, scope: RequestScope) {
  return updateDatabase((database) => {
    const scopedJob: AssetJob = {
      ...job,
      ownerId: scope.ownerId,
      workspaceId: scope.workspaceId,
    }
    const index = database.assetJobs.findIndex(
      (entry) => entry.id === scopedJob.id && matchesScope(entry, scope),
    )

    if (index >= 0) {
      database.assetJobs[index] = cloneJob(scopedJob)
    } else {
      database.assetJobs.push(cloneJob(scopedJob))
    }

    return cloneJob(scopedJob)
  })
}

export function upsertAssetJobs(jobs: AssetJob[], scope: RequestScope) {
  return jobs.map((job) => upsertAssetJob(job, scope))
}

export function getAssetJob(id: string, scope: RequestScope) {
  return updateDatabase((database) => {
    const job = database.assetJobs.find(
      (entry) => entry.id === id && matchesScope(entry, scope),
    )

    return job ? cloneJob(job) : null
  })
}

export function getAssetJobs(ids: string[], scope: RequestScope) {
  return updateDatabase((database) =>
    ids
      .map((id) =>
        database.assetJobs.find((entry) => entry.id === id && matchesScope(entry, scope)),
      )
      .filter((job): job is AssetJob => Boolean(job))
      .map(cloneJob),
  )
}

export function updateAssetJob(
  id: string,
  scope: RequestScope,
  patch: Partial<Omit<AssetJob, 'id' | 'createdAt' | 'ownerId' | 'workspaceId'>>,
) {
  return updateDatabase((database) => {
    const currentIndex = database.assetJobs.findIndex(
      (entry) => entry.id === id && matchesScope(entry, scope),
    )

    if (currentIndex === -1) {
      return null
    }

    const current = database.assetJobs[currentIndex]
    const updated: AssetJob = {
      ...current,
      ...patch,
      updatedAt: new Date().toISOString(),
      ownerId: scope.ownerId,
      workspaceId: scope.workspaceId,
    }

    database.assetJobs[currentIndex] = updated
    return cloneJob(updated)
  })
}

export function transitionAssetJob(id: string, scope: RequestScope, status: AssetJobStatus) {
  return updateAssetJob(id, scope, { status })
}

export function resetAssetStore() {
  resetDatabase()
}
