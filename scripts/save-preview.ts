import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { createApp } from '../src/app.js'
import { loadConfig } from '../src/config.js'

const night = process.argv[2] ?? '2026-10-28'
const out = resolve(process.argv[3] ?? `var/previews/digest-${night}.html`)

const res = await createApp(loadConfig()).request(`/digest/${night}`)
if (res.status !== 200) {
  console.error(`preview failed: HTTP ${res.status}`)
  process.exit(1)
}

mkdirSync(dirname(out), { recursive: true })
writeFileSync(out, await res.text())
console.log(out)