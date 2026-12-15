#!/usr/bin/env node
// `npm run demo:export`: freeze what the API returns into static JSON for the read-only demo build.
//
//   public/demo/state.json              GET /api/state, as an operator sees it, then sanitised
//   public/demo/campaigns/<id>.json     GET /api/campaigns/<id>
//   public/demo/meta.json               when the snapshot was taken
//
// The same server modules that answer the API build the payloads, so the demo shows exactly what the console shows.
// Everything about people and access is removed HERE, not in the UI, and every exported string is then scanned:
// any hit fails the export with a non-zero exit. The snapshot publishes campaign content: read the report before
// committing it.
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { q, closeDb } from '../server/db.js'
import { buildState, campaignDetail } from '../server/state.js'

const OUT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'public', 'demo')
const DEMO_USER = { id: 'demo', name: 'Demo viewer', handle: 'demo', role: 'viewer', picture: null, email: 'demo@example.com', quota: 0, maxActive: 0, node: '', used: 0, status: 'active' }

/** Keys in a fixed order, so a re-export of unchanged data is byte-identical and a changed one diffs cleanly. */
function sorted(v) {
  if (Array.isArray(v)) return v.map(sorted)
  if (v && typeof v === 'object' && !(v instanceof Date)) return Object.fromEntries(Object.keys(v).sort().map((k) => [k, sorted(v[k])]))
  return v instanceof Date ? v.toISOString() : v
}

/** One neutral identity; no tokens, sessions, audit rows, enrollments, command queue or real quotas. */
function sanitiseState(state) {
  return {
    demo: true,
    version: 1,
    lab: { ...state.lab, name: 'Flow Research (demo snapshot)', agentSeenAt: null, version: 1 },
    me: { ...DEMO_USER, used: state.monthSpend ?? 0 },
    users: [{ ...DEMO_USER, used: state.monthSpend ?? 0 }],
    enrollments: [], tokens: [], audit: [],
    slots: state.slots,
    campaigns: state.campaigns.map((c) => ({ ...c, owner: DEMO_USER.id, pendingCommands: 0 })),
    usage: state.usage, refusedCalls: state.refusedCalls, monthSpend: state.monthSpend,
    mine: state.campaigns.map((c) => c.id),
  }
}

/* ---------- scan: nothing private may leave in any exported string ---------- */
const RULES = [
  ['local path', /\/Users\/|\/home\/|\/private\/|\/var\/folders/],
  ['console token', /art_[A-Za-z0-9_]{8,}/],
  ['API key', /sk-[A-Za-z0-9]{10,}/],
  ['GitHub token', /ghp_/],
  ['AWS key id', /AKIA/],
  ['bearer credential', /Bearer /],
  ['private key', /BEGIN .* PRIVATE KEY/],
  ['local test domain', /localhost\.test/],
  ['runtime token variable', /FLOW_TOKEN/],
]
const EMAIL = /[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}/g
// The demo identity, and addresses on domains reserved for documentation (RFC 2606): reported as placeholders, not failures.
const PLACEHOLDER = /@(example\.(com|org|net)|[a-z0-9.-]+\.example|[a-z0-9.-]+\.invalid)$/i

function scan(file, value, hits, notes, at = '$') {
  if (typeof value === 'string') {
    const excerpt = (i) => value.slice(Math.max(0, i - 20), i + 40).replace(/\s+/g, ' ')
    for (const [what, re] of RULES) { const m = re.exec(value); if (m) hits.push({ file, at, what, excerpt: excerpt(m.index) }) }
    for (const m of value.matchAll(EMAIL)) {
      if (m[0] === DEMO_USER.email) continue
      ;(PLACEHOLDER.test(m[0]) ? notes : hits).push({ file, at, what: PLACEHOLDER.test(m[0]) ? 'placeholder email' : 'email address', excerpt: excerpt(m.index) })
    }
  } else if (Array.isArray(value)) value.forEach((v, i) => scan(file, v, hits, notes, `${at}[${i}]`))
  else if (value && typeof value === 'object') for (const [k, v] of Object.entries(value)) { scan(file, k, hits, notes, `${at}.${k} (key)`); scan(file, v, hits, notes, `${at}.${k}`) }
}

async function main() {
  const [op] = await q(`select * from users where role = 'operator' and status = 'active' order by created_at limit 1`)
  if (!op) throw new Error('No active operator in this database: the state cannot be read as an operator.')
  const state = sanitiseState(await buildState(op, null))
  const files = { 'state.json': state }
  for (const c of state.campaigns) {
    if (!/^[A-Za-z0-9._-]+$/.test(c.id)) throw new Error(`Campaign id ${JSON.stringify(c.id)} is not safe as a file name`)
    files[`campaigns/${c.id}.json`] = await campaignDetail(c.id)
  }
  // The date of the newest campaign activity, not "now": an unchanged database re-exports byte-identically.
  const taken = state.campaigns.map((c) => c.updatedAt).filter(Boolean).map((d) => new Date(d).toISOString()).sort().pop() || null
  files['meta.json'] = { exportedAt: taken, campaigns: state.campaigns.length, note: 'Read-only snapshot of real research runs. Nothing here is live.' }

  const hits = [], notes = []
  const text = {}
  for (const [name, doc] of Object.entries(files)) {
    const clean = sorted(JSON.parse(JSON.stringify(doc)))
    scan(name, clean, hits, notes)
    text[name] = JSON.stringify(clean, null, 1) + '\n'
  }

  fs.rmSync(OUT, { recursive: true, force: true })
  fs.mkdirSync(path.join(OUT, 'campaigns'), { recursive: true })
  let bytes = 0, largest = ['', 0]
  for (const [name, body] of Object.entries(text)) {
    fs.writeFileSync(path.join(OUT, name), body)
    const n = Buffer.byteLength(body)
    bytes += n
    if (n > largest[1]) largest = [name, n]
  }
  console.log(`demo snapshot: ${Object.keys(text).length} files, ${bytes} bytes in ${path.relative(process.cwd(), OUT)} (largest ${largest[0]}, ${largest[1]} bytes)`)
  for (const n of notes) console.log(`note  ${n.what}  ${n.file}  ${n.at}  …${n.excerpt}…`)
  if (hits.length) {
    console.error(`\nSCAN FAILED: ${hits.length} hit(s). The files were written so they can be inspected; do NOT commit or publish them.`)
    for (const h of hits) console.error(`hit   ${h.what}  ${h.file}  ${h.at}  …${h.excerpt}…`)
    process.exitCode = 1
  } else console.log('scan: clean')
}

try { await main() } catch (e) { console.error(e.message); process.exitCode = 1 } finally { await closeDb() }
