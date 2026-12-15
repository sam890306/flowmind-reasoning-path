// Client store: polls the API, adapts its documents to the shapes the components render,
// and sends actions. Nothing here is simulated; with no data the console shows empty states.
import { useSyncExternalStore } from 'react'
import { BASE_ROLES, ROLES, vocab } from './data'

export const ACTIVE = ['plan', 'implement', 'screen', 'promote']
// Demo build (VITE_DEMO=1, see vite.demo.config.js): the console reads a frozen snapshot from ./demo/*.json,
// never calls /api, never polls and never writes. In the normal build this constant is false and the branches go.
export const DEMO = import.meta.env.VITE_DEMO === '1'
export const DEMO_WHY = 'Disabled in the demo'
const PHASES = ['enroll', 'create', 'provision', 'setup', 'research', 'finalize', 'verify', 'delivered']

export const S = {
  status: 'loading', // loading | signedout | pending | unconfigured | ready
  config: null, authError: null, online: true, toast: null,
  demo: null, role: 'viewer', me: null, profile: null, lab: { name: 'AutoResearch', slots: 9, coresPerSlot: 8, cpuBase: 8 },
  campaigns: [], users: [], enrollments: [], slots: [], ledger: [], audit: [], tokens: [], refusals: 0, refusedCalls: 0, monthSpend: null, agentSeenAt: null,
}

let version = 0, serverVersion = null, openId = null, detailFor = null, detailVersion = null, timer = null, raw = null
const details = {}
const subs = new Set()
const emit = () => { version++; subs.forEach((f) => f()) }
export function useSim() {
  useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f) }, () => version)
  return S
}

/* Demo: every read is a relative GET of a static file (works from any host and sub-path); every write is refused here. */
const snapshot = {}
function demoFile(name) {
  return (snapshot[name] ||= fetch('demo/' + name).then((r) => {
    if (!r.ok) throw Object.assign(new Error(`The demo snapshot is missing ${name}`), { status: r.status })
    return r.json()
  }))
}
async function demoCall(method, path) {
  if (method !== 'GET') throw Object.assign(new Error(DEMO_WHY), { status: 403 })
  const p = path.split('?')[0]
  if (p === '/config') return { demo: true }
  if (p === '/state') return demoFile('state.json')
  if (p === '/me') return (await demoFile('state.json')).me
  const m = /^\/campaigns\/([^/]+)$/.exec(p)
  if (m) return demoFile(`campaigns/${decodeURIComponent(m[1])}.json`)
  throw Object.assign(new Error('Not in the demo snapshot'), { status: 404 })
}

async function call(method, path, body) {
  if (DEMO) return demoCall(method, path)
  const res = await fetch('/api' + path, {
    method, credentials: 'same-origin',
    headers: { 'x-requested-with': 'autoresearch', ...(body ? { 'content-type': 'application/json' } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  })
  const data = await res.json().catch(() => ({ error: `HTTP ${res.status}` }))
  if (!res.ok) throw Object.assign(new Error(data.error || `HTTP ${res.status}`), { status: res.status, code: data.code, data })
  return data
}

/* ---------- API documents → component shapes ---------- */
const adaptHyp = (h) => ({
  ...h, t: h.title, p: h.progress ?? 0, prom: h.promoted, cost: h.cost ?? 0, plan: h.plan || [], files: h.files || [], marks: h.marks || {}, workers: h.workers || {},
  rejAt: h.rejection?.at, rej: h.rejection ? { d: h.rejection.summary, ev: h.rejection.evidence || [], lesson: h.rejection.lesson } : null,
})
function adaptCampaign(c) {
  const d = details[c.id]
  return {
    ...c, life: PHASES.indexOf(c.phase), lifeP: c.phaseProgress, act: c.activity, hyps: c.hypotheses.map(adaptHyp),
    roles: { agent2: 0, planner: 0, implementer: 0, reviewer: 0, ...c.spend },
    questions: c.questions.map((x) => ({ ...x, opts: x.options || [] })),
    events: d?.events || [], logs: d?.logs || {}, diff: d?.patchExcerpt || null, diffTruncated: d?.patchTruncated, reportText: d?.report || null,
    over: c.status !== 'running', live: c.status === 'running' && c.phase !== 'delivered',
    // list payload: small research fields and counts; the heavy parts arrive with the detail
    research: c.research ? { ...c.research, ...d?.research, detailed: Boolean(d) } : null,
  }
}
function apply(state) {
  Object.assign(S, {
    status: 'ready', online: true, role: state.me.role, me: state.me.id, profile: state.me, lab: state.lab, agentSeenAt: state.lab.agentSeenAt,
    users: state.users.map((u) => ({ quota: 0, used: 0, maxActive: 0, node: '', ...u })),
    enrollments: state.enrollments, slots: state.slots, refusals: state.lab.refusals, refusedCalls: state.refusedCalls, monthSpend: state.monthSpend ?? null,
    ledger: state.usage.map((l) => ({ id: l.id, camp: l.campaign, role: l.role, tok: l.tokens, usd: l.usd, status: l.status, at: l.at })),
    audit: state.audit, tokens: state.tokens, campaigns: state.campaigns.map(adaptCampaign),
  })
}

async function refresh(force) {
  try {
    const st = await call('GET', '/state' + (serverVersion != null && !force ? '?v=' + serverVersion : ''))
    const changed = !st.unchanged
    if (changed) { serverVersion = st.version; raw = st }
    let detailChanged = false
    if (openId && (detailFor !== openId || detailVersion !== serverVersion)) {
      try { details[openId] = await call('GET', '/campaigns/' + encodeURIComponent(openId)); detailChanged = true } catch { /* the campaign may be gone */ }
      detailFor = openId; detailVersion = serverVersion
    }
    const wasOffline = !S.online
    S.online = true
    if ((changed || detailChanged) && raw) apply(raw)
    else if (S.agentSeenAt !== st.agentSeenAt && st.unchanged) S.agentSeenAt = st.agentSeenAt
    else if (!wasOffline) return
    emit()
  } catch (e) {
    if (e.status === 401) { stop(); S.status = 'signedout' }
    else if (e.code === 'pending') S.status = 'pending'
    else if (e.code === 'not_configured') { stop(); S.status = 'unconfigured'; S.config = e.data.config }
    else S.online = false
    emit()
  }
}

function stop() { clearInterval(timer); timer = null }
function start() {
  stop()
  timer = setInterval(() => { if (!document.hidden) refresh() }, 2000)
}

export async function boot() {
  const err = new URLSearchParams(location.search).get('auth_error')
  if (err) { S.authError = err; history.replaceState(null, '', location.pathname + location.hash) }
  try { S.config = await call('GET', '/config') } catch { S.config = null }
  try {
    S.profile = await call('GET', '/me')
    S.me = S.profile.id; S.role = S.profile.role
  } catch (e) {
    S.status = e.code === 'not_configured' ? 'unconfigured' : e.status === 401 ? 'signedout' : 'unconfigured'
    if (e.data?.config) S.config = e.data.config
    return emit()
  }
  if (S.profile.role === 'pending') S.status = 'pending'
  if (DEMO) S.demo = await demoFile('meta.json').catch(() => ({}))
  await refresh(true)
  if (DEMO) return // a snapshot does not change: no polling
  start()
  document.addEventListener('visibilitychange', () => { if (!document.hidden && timer) refresh() })
}

export function watchCampaign(id) {
  if (openId === id) return
  openId = id
  if (id && S.status === 'ready') refresh(true)
}

/* ---------- metric helpers ---------- */
// A baseline of 0 (or none) means the metric is already a difference: gains are absolute changes in the
// metric's own unit and a percentage would mislead, so values and deltas are shown as plain numbers.
export const isAbs = (m) => !m.baseline
const nf = (m, v) => v.toLocaleString('en-US', { minimumFractionDigits: m.digits, maximumFractionDigits: m.digits })
export const fmtNum = (m, v) => (v == null ? '—' : nf(m, v) + m.unit)
const signed = (m, d) => (d >= 0 ? '+' : '−') + nf(m, Math.abs(d)) + m.unit
export function fmtVal(m, g) {
  if (isAbs(m)) return fmtNum(m, m.dir === 'down' ? -(g || 0) : g || 0)
  const v = m.dir === 'down' ? m.baseline * (1 - g) : m.baseline * (1 + g)
  return v.toLocaleString('en-US', { minimumFractionDigits: m.digits, maximumFractionDigits: m.digits }) + m.unit
}
export function fmtDelta(m, g) {
  if (g == null) return '—'
  if (isAbs(m)) return signed(m, m.dir === 'down' ? -g : g)
  const s = (Math.abs(g) * 100).toFixed(1) + '%'
  const up = g >= 0
  return m.dir === 'down' ? (up ? '−' : '+') + s : (up ? '+' : '−') + s
}
/** The delivered (held-out) result as text: real values when the research backend sent them, never a percentage on a zero baseline. */
export function resultOf(c) {
  const m = c.metric, r = c.research
  if (!r || r.score == null || r.baseline == null)
    return { base: fmtVal(m, 0), score: r && c.verified == null ? '—' : fmtVal(m, c.verified), delta: fmtDelta(m, c.verified), abs: isAbs(m) }
  const abs = isAbs(m) || !r.baseline
  // The delta is derived from the two values shown beside it, so the three can never disagree.
  const g = ((r.score - r.baseline) / Math.abs(r.baseline || 1)) * (m.dir === 'down' ? -1 : 1)
  return { base: fmtNum(m, r.baseline), score: fmtNum(m, r.score), delta: abs ? signed(m, r.score - r.baseline) : fmtDelta(m, g), abs }
}
/** Roles to show for one campaign: the original four for a code campaign, plus every other role that spent anything. */
export function rolesOf(c) {
  const research = vocab(c).kind !== 'code'
  const known = Object.keys(ROLES).filter((k) => (research ? c.roles[k] > 0 : BASE_ROLES.includes(k) || c.roles[k] > 0))
  return [...known, ...Object.keys(c.roles).filter((k) => !ROLES[k] && c.roles[k] > 0)]
}
export const spentOf = (c) => Object.values(c.roles).reduce((a, b) => a + b, 0)
export const tPlus = (s) => {
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60)
  return `T+${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`
}
export const userOf = (id) => S.users.find((u) => u.id === id) || { name: 'Former member', handle: 'unknown', quota: 0, used: 0, maxActive: 0 }
export const cpuRange = (slot) => `${S.lab.cpuBase + slot * S.lab.coresPerSlot}–${S.lab.cpuBase + (slot + 1) * S.lab.coresPerSlot - 1}`
export const ago = (iso) => {
  if (!iso) return 'never'
  const s = Math.max(0, (Date.now() - new Date(iso).getTime()) / 1000)
  return s < 90 ? 'just now' : s < 5400 ? `${Math.round(s / 60)} min ago` : s < 129600 ? `${Math.round(s / 3600)} h ago` : `${Math.round(s / 86400)} days ago`
}
export const agentUp = () => !DEMO && S.agentSeenAt && Date.now() - new Date(S.agentSeenAt).getTime() < 60_000

/* ---------- permissions (mirrors the server; the server is the one that enforces) ---------- */
export function can(action, c) {
  if (DEMO) return false // read-only: every write control stays visible and disabled
  const r = S.role
  if (action === 'control' && c?.over) return false
  if (r === 'operator') return true
  if (r === 'viewer') return false
  if (action === 'create' || action === 'download') return true
  if (action === 'control') return c && c.owner === S.me
  return false
}
export const whyNot = (action) =>
  DEMO ? DEMO_WHY : S.role === 'viewer' ? 'Viewers can only read. Ask an operator for the Member role.'
    : action === 'control' ? 'Members control only their own campaigns.' : 'Operators only.'

/* ---------- actions ---------- */
async function run(fn) {
  try { const r = await fn(); await refresh(true); return r }
  catch (e) {
    if (e.status === 401) { S.status = 'signedout'; emit(); return { error: e.message } }
    S.toast = { id: Date.now(), text: e.message }
    emit()
    return { error: e.message }
  }
}
const post = (c, action, body) => run(() => call('POST', `/campaigns/${encodeURIComponent(c.id)}/${action}`, body || {}))

export const act = {
  dismissToast() { S.toast = null; emit() },
  pause: (c) => post(c, c.paused ? 'resume' : 'pause'),
  finalize: (c) => post(c, 'finalize'),
  steer: (c, text) => post(c, 'steer', { text }),
  answer: (c, q, option) => post(c, 'answer', { question: q.id, option }),
  raiseCap: (c, by) => post(c, 'raise_cap', { by }),
  async create(cfg) {
    try { const r = await call('POST', '/campaigns', cfg); await refresh(true); return r }
    catch (e) { return { error: e.message } }
  },
  enroll: (e, approve, role) => run(() => call('POST', '/enrollments/' + e.id, { approve, role })),
  setUser: (u, patch) => run(() => call('PATCH', '/users/' + u.id, patch)),
  revoke: (t) => run(() => call('DELETE', '/tokens/' + t.id)),
  async createToken(name, scope) {
    try { const r = await call('POST', '/tokens', { name, scope }); refresh(true); return r }
    catch (e) { return { error: e.message } }
  },
  async setAsked(asked) { await call('PATCH', '/me', { asked }).catch(() => {}); S.profile = { ...S.profile, asked }; emit() },
  async devLogin(email, name) {
    try { await call('POST', '/auth/dev', { email, name }); location.reload() } catch (e) { S.authError = e.message; emit() }
  },
  async signOut() { if (DEMO) return; await call('POST', '/auth/logout').catch(() => {}); location.reload() },
  async fetchArtifact(c, which) {
    if (DEMO) { S.toast = { id: Date.now(), text: DEMO_WHY }; emit(); return }
    const res = await fetch(`/api/campaigns/${encodeURIComponent(c.id)}/${which}`, { credentials: 'same-origin' })
    if (!res.ok) { S.toast = { id: Date.now(), text: (await res.json().catch(() => ({}))).error || 'Download failed' }; emit(); return }
    const a = document.createElement('a')
    a.href = URL.createObjectURL(await res.blob())
    a.download = which === 'patch' ? vocab(c).patchFile(c) : vocab(c).reportFile(c)
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 2000)
  },
}

/* ---------- per-hypothesis run log, as pushed by the agent ---------- */
export const logFor = (c, hy) => (c.logs[hy.id] || []).map((l) => ({ st: l.stage, x: l.text, bad: l.level === 'bad', ok: l.level === 'ok' }))
