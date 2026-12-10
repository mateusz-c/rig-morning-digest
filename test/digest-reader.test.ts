import { describe, expect, it } from 'vitest'
import { readNight } from '../src/digest/read-night.js'

describe('readNight', () => {
  it('reads runs/2026-10-28.jsonl into five jobs with one bad line', () => {
    const digest = readNight('runs', '2026-10-28')
    expect(digest).not.toBeNull()
    expect(digest!.badLines).toBe(1)
    expect(digest!.rows).toHaveLength(5)
    expect(digest!.rows.map((r) => r.job)).toEqual([
      'digest/render',
      'fixtures/refresh',
      'lane/sync',
      'notes/backup',
      'rig/rotate-logs',
    ])
    expect(digest!.rows.find((r) => r.job === 'digest/render')?.owner).toBeNull()
    expect(digest!.rows.find((r) => r.job === 'fixtures/refresh')?.retries).toBe(3)
    expect(digest!.rows.find((r) => r.job === 'notes/backup')?.lastStatus).toBe('fail')
  })

  it('returns null when the night file is missing', () => {
    expect(readNight('runs', '2099-01-01')).toBeNull()
  })
})