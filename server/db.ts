import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import type {
  AssetJob,
  BaseRecord,
  EpisodeRecord,
  SessionRunRecord,
  SessionRecord,
  WorkspaceRecord,
} from '../src/types.ts'

export interface QueueJobRecord {
  id: string
  kind: 'asset-transition'
  ownerId: string
  workspaceId: string
  assetJobId: string
  runAt: string
  status: 'pending' | 'completed' | 'failed'
  attempts: number
  patch: Partial<Omit<AssetJob, 'id' | 'createdAt' | 'ownerId' | 'workspaceId'>>
  lastError?: string
}

export interface DatabaseSchema {
  assetJobs: AssetJob[]
  queueJobs: QueueJobRecord[]
  workspaces: WorkspaceRecord[]
  bases: BaseRecord[]
  episodes: EpisodeRecord[]
  sessions: SessionRecord[]
  sessionRuns: SessionRunRecord[]
}

const databaseDir = path.resolve(process.cwd(), '.zopia-data')
const databaseFile = path.resolve(databaseDir, 'db.json')

function ensureDatabaseFile() {
  if (!existsSync(databaseDir)) {
    mkdirSync(databaseDir, { recursive: true })
  }

  if (!existsSync(databaseFile)) {
    writeFileSync(
      databaseFile,
      JSON.stringify(
        {
          assetJobs: [],
          queueJobs: [],
          workspaces: [],
          bases: [],
          episodes: [],
          sessions: [],
          sessionRuns: [],
        } satisfies DatabaseSchema,
        null,
        2,
      ),
      'utf8',
    )
  }
}

export function readDatabase(): DatabaseSchema {
  ensureDatabaseFile()

  try {
    const raw = readFileSync(databaseFile, 'utf8')
    const parsed = JSON.parse(raw) as Partial<DatabaseSchema>

    return {
      assetJobs: Array.isArray(parsed.assetJobs) ? parsed.assetJobs : [],
      queueJobs: Array.isArray(parsed.queueJobs) ? parsed.queueJobs : [],
      workspaces: Array.isArray(parsed.workspaces) ? parsed.workspaces : [],
      bases: Array.isArray(parsed.bases) ? parsed.bases : [],
      episodes: Array.isArray(parsed.episodes) ? parsed.episodes : [],
      sessions: Array.isArray(parsed.sessions) ? parsed.sessions : [],
      sessionRuns: Array.isArray(parsed.sessionRuns) ? parsed.sessionRuns : [],
    }
  } catch {
    return {
      assetJobs: [],
      queueJobs: [],
      workspaces: [],
      bases: [],
      episodes: [],
      sessions: [],
      sessionRuns: [],
    }
  }
}

export function writeDatabase(database: DatabaseSchema) {
  ensureDatabaseFile()
  writeFileSync(databaseFile, JSON.stringify(database, null, 2), 'utf8')
}

export function updateDatabase<T>(updater: (database: DatabaseSchema) => T): T {
  const current = readDatabase()
  const result = updater(current)
  writeDatabase(current)
  return result
}

export function resetDatabase() {
  writeDatabase({
    assetJobs: [],
    queueJobs: [],
    workspaces: [],
    bases: [],
    episodes: [],
    sessions: [],
    sessionRuns: [],
  })
}
