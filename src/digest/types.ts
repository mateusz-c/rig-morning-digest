export type RunStatus = 'ok' | 'retry' | 'fail'

export type DigestRow = {
  job: string
  owner: string | null
  runs: number
  retries: number
  lastStatus: RunStatus
  lastError: string | null
  firstAt: string
  lastAt: string
}

export type NightDigest = {
  rows: DigestRow[]
  badLines: number
}

export type NightCounts = {
  ok: number
  retry: number
  fail: number
}