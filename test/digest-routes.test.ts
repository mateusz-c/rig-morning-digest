import { mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { createApp } from '../src/app.js'

const config = { adapter: 'shim', installed: '2026-10-29T14:06:00+01:00', beatEverySeconds: 60, runsDir: 'runs' }

describe('digest routes', () => {
  const tmpRoot = join(process.cwd(), 'var/test-runs')
  const tmpConfig = { ...config, runsDir: tmpRoot }

  it('renders /digest/2026-10-28', async () => {
    process.env.LANE_MARKER = 'TEST-MARKER'
    const res = await createApp(config).request('/digest/2026-10-28')
    expect(res.status).toBe(200)
    const html = await res.text()
    expect(html).toContain('fixtures/refresh')
    expect(html).toContain('TEST-MARKER')
  })

  it('JSON matches page job order for 2026-10-28', async () => {
    const jsonRes = await createApp(config).request('/api/digest/2026-10-28')
    const json = (await jsonRes.json()) as { rows: { job: string }[] }
    const pageRes = await createApp(config).request('/digest/2026-10-28')
    const pageHtml = await pageRes.text()
    const jobs = json.rows.map((r) => r.job)
    for (const job of jobs) {
      expect(pageHtml).toContain(job)
    }
    const idx = jobs.map((job) => pageHtml.indexOf(job))
    expect(idx).toEqual([...idx].sort((a, b) => a - b))
  })

  it('status board links both nights to digests', async () => {
    const res = await createApp(config).request('/')
    const html = await res.text()
    expect(html).toContain('href="/digest/2026-10-28"')
    expect(html).toContain('href="/digest/2026-10-27"')
  })

  it('returns 404 for a night with no file', async () => {
    const res = await createApp(config).request('/digest/2099-01-01')
    expect(res.status).toBe(404)
  })

  it('renders nothing ran for an empty night file', async () => {
    mkdirSync(tmpRoot, { recursive: true })
    const night = '2099-12-31'
    writeFileSync(join(tmpRoot, `${night}.jsonl`), '')
    const res = await createApp(tmpConfig).request(`/digest/${night}`)
    expect(res.status).toBe(200)
    expect(await res.text()).toContain('nothing ran')
    rmSync(tmpRoot, { recursive: true, force: true })
  })

  it('skips a bad line in a temp runs dir', async () => {
    mkdirSync(tmpRoot, { recursive: true })
    const night = '2099-11-01'
    writeFileSync(
      join(tmpRoot, `${night}.jsonl`),
      '{"at":"2026-10-28T23:00:02+01:00","job":"demo/job","status":"ok","owner":"lane-07"}\nnot json\n',
    )
    const res = await createApp(tmpConfig).request(`/digest/${night}`)
    expect(res.status).toBe(200)
    const html = await res.text()
    expect(html).toContain('bad line')
    expect(html).toContain('demo/job')
    rmSync(tmpRoot, { recursive: true, force: true })
  })
})