import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import type { DigestRow, NightCounts, NightDigest, RunStatus } from './types.js'

type LogLine = {
  at: string
  job: string
  status: RunStatus
  owner: string | null
  error?: string
}

function parseLine(line: string): LogLine | null {
  const trimmed = line.trim()
  if (!trimmed) return null
  try {
    const raw = JSON.parse(trimmed) as {
      at?: unknown
      job?: unknown
      status?: unknown
      owner?: unknown
      error?: unknown
    }
    if (typeof raw.at !== 'string' || typeof raw.job !== 'string') return null
    if (raw.status !== 'ok' && raw.status !== 'retry' && raw.status !== 'fail') return null
    const owner =
      raw.owner === null || raw.owner === undefined
        ? null
        : typeof raw.owner === 'string'
          ? raw.owner
          : null
    const error = typeof raw.error === 'string' ? raw.error : undefined
    return { at: raw.at, job: raw.job, status: raw.status, owner, error }
  } catch {
    return null
  }
}

function upsertRow(map: Map<string, DigestRow>, line: LogLine) {
  const existing = map.get(line.job)
  if (!existing) {
    map.set(line.job, {
      job: line.job,
      owner: line.owner,
      runs: 1,
      retries: line.status === 'retry' ? 1 : 0,
      lastStatus: line.status,
      lastError: line.error ?? null,
      firstAt: line.at,
      lastAt: line.at,
    })
    return
  }

  existing.runs += 1
  if (line.status === 'retry') existing.retries += 1
  if (line.at < existing.firstAt) existing.firstAt = line.at
  if (line.at > existing.lastAt) {
    existing.lastAt = line.at
    existing.lastStatus = line.status
    existing.lastError = line.error ?? null
    existing.owner = line.owner
  }
}

export function readNight(runsDir: string, night: string): NightDigest | null {
  const path = join(runsDir, `${night}.jsonl`)
  if (!existsSync(path)) return null

  const content = readFileSync(path, 'utf8')
  const map = new Map<string, DigestRow>()
  let badLines = 0

  for (const line of content.split('\n')) {
    const parsed = parseLine(line)
    if (!parsed) {
      if (line.trim()) badLines += 1
      continue
    }
    upsertRow(map, parsed)
  }

  const rows = [...map.values()].sort((a, b) => a.job.localeCompare(b.job))
  return { rows, badLines }
}

export function nightCounts(digest: NightDigest): NightCounts {
  let ok = 0
  let retry = 0
  let fail = 0
  for (const row of digest.rows) {
    if (row.lastStatus === 'ok') ok += 1
    if (row.lastStatus === 'retry') retry += 1
    if (row.lastStatus === 'fail') fail += 1
  }
  return { ok, retry, fail }
}