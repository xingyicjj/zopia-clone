import type { AssetJob } from '../types'
import { buildAuthorizedHeaders } from './session'

function getApiBaseUrl() {
  return import.meta.env.VITE_API_BASE_URL?.replace(/\/$/, '') ?? ''
}

async function readAssetJobResponse(path: string, init?: RequestInit) {
  const baseHeaders = await buildAuthorizedHeaders()
  const response = await fetch(`${getApiBaseUrl()}${path}`, {
    ...init,
    headers: {
      ...baseHeaders,
      ...(init?.headers ?? {}),
    },
  })

  if (!response.ok) {
    throw new Error(`Asset request failed: ${response.status}`)
  }

  return (await response.json()) as { jobs?: AssetJob[]; job?: AssetJob }
}

export async function pollAssetJobs(assetJobIds: string[]): Promise<AssetJob[]> {
  if (assetJobIds.length === 0) {
    return []
  }

  const payload = await readAssetJobResponse(
    `/api/assets/status?ids=${encodeURIComponent(assetJobIds.join(','))}`,
  )

  return payload.jobs ?? []
}

export async function refreshAssetJob(assetJobId: string): Promise<AssetJob> {
  const payload = await readAssetJobResponse('/api/assets/refresh', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ id: assetJobId }),
  })

  if (!payload.job) {
    throw new Error('Asset refresh did not return a job.')
  }

  return payload.job
}

export async function retryAssetJob(assetJobId: string): Promise<AssetJob> {
  const payload = await readAssetJobResponse('/api/assets/retry', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ id: assetJobId }),
  })

  if (!payload.job) {
    throw new Error('Asset retry did not return a job.')
  }

  return payload.job
}
