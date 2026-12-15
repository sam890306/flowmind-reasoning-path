// `state.research`: what an open-research backend adds to an ingest batch (docs/DATA_CONTRACT.md §9).
// Everything is optional; this module validates, caps and trims it before it is stored as one jsonb document.
import { HttpError } from './auth.js'

export const VERDICTS = ['better', 'no_evidence', 'worse', 'not_tested']
// Keys the list payload leaves out; they travel only with GET /api/campaigns/<id>.
export const RESEARCH_HEAVY = ['protocol', 'ledger', 'review', 'agents', 'caveats', 'figures', 'artifacts', 'benchmark']
export const RESEARCH_LIMITS = { ledger: 300, history: 20, agents: 200, caveats: 50, problems: 100, figures: 100, artifacts: 200, lineage: 50, metricNames: 20, measurements: 300, metricKeys: 80 }

const str = (v, max = 4000) => (v == null ? null : String(v).slice(0, max))
const num = (v) => (v == null || v === '' || Number.isNaN(Number(v)) ? null : Number(v))
const bool = (v) => (v == null ? null : Boolean(v))
const isObj = (v) => v != null && typeof v === 'object' && !Array.isArray(v)

function obj(v, path) {
  if (!isObj(v)) throw new HttpError(400, `${path} must be an object`)
  return v
}
function list(v, path, max, each) {
  if (!Array.isArray(v)) throw new HttpError(400, `${path} must be an array`)
  return v.slice(0, max).map((x, i) => each(x, `${path}[${i}]`)).filter((x) => x != null)
}
const strings = (v, path, max, len) => list(v, path, max, (x) => str(x, len))
/** Keep only the keys that carry a value, so a stored document never holds a null the UI must guard. */
const compact = (o) => Object.fromEntries(Object.entries(o).filter(([, v]) => v != null))

/** A { name: number } map as the evaluator reported it: finite numbers only, at most RESEARCH_LIMITS.metricKeys of them. */
function numbers(v, path) {
  obj(v, path)
  const out = {}
  for (const [k, x] of Object.entries(v)) {
    if (Object.keys(out).length >= RESEARCH_LIMITS.metricKeys) break
    if (typeof x === 'boolean' || x == null || x === '') continue
    const n = Number(x)
    if (Number.isFinite(n)) out[String(k).slice(0, 80)] = n
  }
  return out
}
const verdict = (v, path) => {
  if (!VERDICTS.includes(v)) throw new HttpError(400, `${path} must be one of ${VERDICTS.join(', ')} or null`)
  return v
}

export function isoDate(v, path) {
  const d = new Date(v)
  if (typeof v !== 'string' && typeof v !== 'number' || Number.isNaN(d.getTime())) throw new HttpError(400, `${path} must be an ISO-8601 date-time`)
  return d.toISOString()
}

const FIELDS = {
  kind: (v) => str(v, 40),
  verdict,
  score: num, baseline: num,
  comparedAgainst: (v) => str(v, 200),
  caveats: (v, p) => strings(v, p, RESEARCH_LIMITS.caveats, 1000),
  materials: (v, p) => { obj(v, p); return compact({ name: str(v.name, 200), digest: str(v.digest, 128) }) },
  protocol: (v, p) => {
    obj(v, p)
    return compact({
      sha: str(v.sha, 128), partitionsSha: str(v.partitionsSha, 128), frozenAt: num(v.frozenAt), metric: str(v.metric, 8000),
      direction: str(v.direction, 20), reserved: bool(v.reserved),
      metricNames: v.metricNames == null ? null : strings(v.metricNames, `${p}.metricNames`, RESEARCH_LIMITS.metricNames, 80),
    })
  },
  round: (v, p) => {
    obj(v, p)
    return compact({
      previous: str(v.previous, 80), next: str(v.next, 80), decision: str(v.decision, 40),
      lineage: v.lineage == null ? null : strings(v.lineage, `${p}.lineage`, RESEARCH_LIMITS.lineage, 80),
    })
  },
  ledger: (v, p) => list(v, p, RESEARCH_LIMITS.ledger, (e, ep) => {
    obj(e, ep)
    return compact({
      id: str(e.id, 80), author: str(e.author, 80), statement: str(e.statement), rationale: str(e.rationale), testPlan: str(e.testPlan),
      state: str(e.state, 40), check: str(e.check, 40),
      history: e.history == null ? null : list(e.history, `${ep}.history`, RESEARCH_LIMITS.history, (h, hp) => {
        obj(h, hp)
        return compact({ state: str(h.state, 40), by: str(h.by, 80), note: str(h.note, 2000), t: num(h.t) })
      }),
    })
  }),
  review: (v, p) => {
    obj(v, p)
    return compact({
      summary: str(v.summary), answer: str(v.answer, 8000), recheck: str(v.recheck, 8000), open: num(v.open),
      problems: v.problems == null ? null : strings(v.problems, `${p}.problems`, RESEARCH_LIMITS.problems, 2000),
    })
  },
  agents: (v, p) => list(v, p, RESEARCH_LIMITS.agents, (a, ap) => {
    obj(a, ap)
    return compact({ id: str(a.id, 80), role: str(a.role, 40), task: str(a.task, 1000), state: str(a.state, 40), turns: num(a.turns), parent: str(a.parent, 80) })
  }),
  // The campaign's own benchmark: every campaign designs its metric, so names and count of the numbers are free.
  benchmark: (v, p) => {
    obj(v, p)
    return compact({
      metricText: str(v.metricText, 8000), direction: str(v.direction, 20), score: num(v.score), baseline: num(v.baseline),
      verdict: v.verdict == null ? null : verdict(v.verdict, `${p}.verdict`), plain: str(v.plain, 2000),
      heldout: v.heldout == null ? null : numbers(v.heldout, `${p}.heldout`),
      heldoutBaseline: v.heldoutBaseline == null ? null : numbers(v.heldoutBaseline, `${p}.heldoutBaseline`),
      measurements: v.measurements == null ? null : list(v.measurements, `${p}.measurements`, RESEARCH_LIMITS.measurements, (m, mp) => {
        obj(m, mp)
        return compact({
          candidate: str(m.candidate, 80), hyp: str(m.hyp, 40), stage: str(m.stage, 40), score: num(m.score), t: num(m.t),
          verdict: m.verdict == null ? null : str(m.verdict, 40),
          metrics: m.metrics == null ? null : numbers(m.metrics, `${mp}.metrics`),
        })
      }),
    })
  },
  backends: (v, p) => { obj(v, p); return compact({ execution: str(v.execution, 80), agent: str(v.agent, 80) }) },
  spend: (v, p) => { obj(v, p); return compact({ settled: num(v.settled), held: num(v.held), unknownAtCeiling: num(v.unknownAtCeiling) }) },
  figures: (v, p) => strings(v, p, RESEARCH_LIMITS.figures, 200),
  artifacts: (v, p) => strings(v, p, RESEARCH_LIMITS.artifacts, 200),
  startedAt: isoDate, deliveredAt: isoDate,
}

/**
 * Shallow-merge a batch's `state.research` into the stored document: a key present in the batch replaces that key,
 * a key sent as null removes it, absent keys are kept. Unknown keys are dropped.
 */
export function mergeResearch(stored, incoming) {
  obj(incoming, 'state.research')
  const out = { ...(stored || {}) }
  for (const [k, clean] of Object.entries(FIELDS)) {
    if (incoming[k] === undefined) continue
    const v = incoming[k] === null ? null : clean(incoming[k], `state.research.${k}`)
    if (v == null) delete out[k]; else out[k] = v
  }
  return out
}
