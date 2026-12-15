// Panels for what an open-research backend adds to a campaign (`state.research`, docs/DATA_CONTRACT.md §9).
// Each panel renders only when its data exists; a code-optimisation campaign has none of it.
import { useState } from 'react'
import { useSim, tPlus, fmtNum } from './store'
import { GAPS, roleOf } from './data'
import { Icon, Pill, Gap, Term, Clamp, Id, verdictOf } from './ui'
import { ManualLink } from './tours/onboarding'

const stateTone = (s) => ({ supported: 'ok', upheld: 'ok', done: 'ok', refuted: 'bad', disputed: 'bad', failed: 'bad', abandoned: 'mute', retired: 'mute', proposed: 'accent', active: 'live', running: 'live' }[s] || 'mute')
const words = (s) => String(s).replace(/_/g, ' ')
const sha = (s) => (s ? String(s).slice(0, 12) : '—')

function Loading({ c, n }) {
  return !c.research.detailed && n > 0 ? <p className="muted pad-s">Loading…</p> : null
}

/** A long list shows its first rows and a toggle for the rest. */
function More({ items, first = 6, noun, children }) {
  const [all, setAll] = useState(false)
  const shown = all ? items : items.slice(0, first)
  return (
    <>
      {shown.map(children)}
      {items.length > first && <li className="more-row"><button type="button" className="link" onClick={() => setAll(!all)}>{all ? 'Show fewer' : `Show all ${items.length} ${noun}`}</button></li>}
    </>
  )
}

export function Protocol({ c }) {
  const r = c.research, p = r.protocol
  if (!p) return r.counts?.protocol ? <section className="card"><header className="card-h"><h2><Icon n="lock" />Frozen protocol</h2></header><Loading c={c} n={1} /></section> : null
  return (
    <section className="card">
      <header className="card-h"><h2><Icon n="lock" />Frozen protocol <ManualLink to="frozen-protocol" /></h2><span className="muted">the evaluation the agents designed, then <Term k="freeze">froze</Term> before research began</span></header>
      <dl className="kv kv3">
        <div><dt>Protocol sha256</dt><dd><Id v={p.sha} /></dd></div>
        <div><dt>Partitions sha256</dt><dd><Id v={p.partitionsSha} /></dd></div>
        <div><dt>Frozen at</dt><dd className="mono">{p.frozenAt != null ? tPlus(p.frozenAt) : '—'}</dd></div>
        <div><dt>Direction</dt><dd>{p.direction || '—'}</dd></div>
        <div><dt>Metric names</dt><dd className="mono">{p.metricNames?.join(', ') || '—'}</dd></div>
        <div><dt>Reserved for the next round</dt><dd>{p.reserved == null ? '—' : p.reserved ? <Pill tone="accent">yes</Pill> : <Pill>no</Pill>}</dd></div>
      </dl>
    </section>
  )
}

export function Ledger({ c }) {
  const r = c.research, list = r.ledger || []
  const n = r.counts?.ledger || list.length
  const [f, setF] = useState('all')
  if (!n) return null
  const count = (get) => list.reduce((acc, h) => { const k = get(h); if (k) acc[k] = (acc[k] || 0) + 1; return acc }, {})
  const states = count((h) => h.state || 'unknown'), checks = count((h) => h.check)
  const chips = [['all', 'All', list.length], ...Object.entries(states).map(([k, v]) => ['s:' + k, words(k), v, stateTone(k)]), ...Object.entries(checks).map(([k, v]) => ['c:' + k, `check ${words(k)}`, v, stateTone(k)])]
  const shown = list.filter((h) => f === 'all' || (f.startsWith('s:') ? (h.state || 'unknown') === f.slice(2) : h.check === f.slice(2)))
  return (
    <section className="card" data-tour="result-ledger">
      <header className="card-h">
        <h2><Icon n="doc" /><Term k="ledger">Hypothesis ledger</Term> <ManualLink to="candidates-and-ledger" /><Gap k="lineage" /></h2>
        <span className="muted">{n} scientific claim{n > 1 ? 's' : ''}, each with its fate · claims are not <Term k="candidate">candidates</Term></span>
      </header>
      <Loading c={c} n={n} />
      {list.length > 0 && (
        <div className="chips" role="tablist" aria-label="Filter claims">
          {chips.map(([k, l, v, tone]) => <button key={k} type="button" role="tab" aria-selected={f === k} className={`chip${f === k ? ' on' : ''}${tone ? ` t-${tone}` : ''}`} onClick={() => setF(k)}>{l}<b>{v}</b></button>)}
        </div>
      )}
      <ul className="ledger">
        <More key={f} items={shown} first={5} noun="claims">
          {(h, i) => (
            <li key={h.id || i} className={`t-${stateTone(h.state)}`}>
              <div className="ledger-h">
                {h.state && <Pill tone={stateTone(h.state)}>{words(h.state)}</Pill>}
                <span className="muted">second-agent check: {h.check ? <b className={`c-tone t-${stateTone(h.check)}`}>{words(h.check)}</b> : 'none recorded'}</span>
                <span className="muted">{h.author && `by ${h.author} · `}<Id v={h.id} n={10} /></span>
              </div>
              <Clamp text={h.statement || 'No statement was recorded.'} lines={3} className="ledger-s" />
              {(h.rationale || h.testPlan || h.history?.length > 0) && (
                <details>
                  <summary>Rationale, test plan and history{h.history?.length > 0 && ` · ${h.history.length} note${h.history.length > 1 ? 's' : ''}`}</summary>
                  {h.rationale && <div className="ledger-d"><span className="lab">Rationale</span><Clamp text={h.rationale} lines={4} /></div>}
                  {h.testPlan && <div className="ledger-d"><span className="lab">Test plan</span><Clamp text={h.testPlan} lines={4} /></div>}
                  {h.history?.length > 0 && (
                    <ol className="ledger-hist">
                      {h.history.map((x, j) => <li key={j}><time className="mono">{x.t != null ? tPlus(x.t) : '—'}</time><span>{x.state && <Pill tone={stateTone(x.state)}>{words(x.state)}</Pill>}{x.by && <small className="muted"> by {x.by}</small>}</span><Clamp text={x.note} lines={2} /></li>)}
                    </ol>
                  )}
                </details>
              )}
            </li>
          )}
        </More>
        {list.length > 0 && !shown.length && <li className="muted">No claim matches this filter.</li>}
      </ul>
    </section>
  )
}

const firstSentence = (t) => { const s = String(t).trim().split(/(?<=[.!?])\s|\n/)[0]; return s.length > 130 ? s.slice(0, 129) + '…' : s }

export function Review({ c }) {
  const r = c.research, v = r.review
  if (!v) return r.counts?.reviewed ? <section className="card"><header className="card-h"><h2><Icon n="q" />Paper review</h2></header><Loading c={c} n={1} /></section> : null
  const problems = v.problems || [], open = v.open ?? null
  // Only the count of open problems is sent: a single problem can be labelled only when all or none are open.
  const status = open === 0 ? ['resolved', 'ok'] : open != null && open >= problems.length ? ['still open', 'warn'] : null
  return (
    <section className="card" data-tour="result-review">
      <header className="card-h">
        <h2><Icon n="q" />Paper review <ManualLink to="paper-review" /></h2>
        <span className="muted">a <Term k="referee">referee</Term> read the paper before delivery · {problems.length} problem{problems.length === 1 ? '' : 's'} raised{open != null && ` · ${open} still open`}</span>
      </header>
      {open > 0
        ? <p className="notice review-open" role="alert"><Icon n="flag" s={14} /><span><b>{open} of {problems.length} problem{problems.length > 1 ? 's' : ''} still open at delivery.</b> Read the paper with them in mind.</span></p>
        : open === 0 && <p className="pad-s c-ok review-ok"><Icon n="check" s={14} /> No problem was left open at delivery.</p>}
      {v.summary && <div className="pad-s review-sum"><span className="lab">Referee's summary</span><Clamp text={v.summary} lines={3} /></div>}
      {problems.length > 0 && (
        <ol className="review-p">
          {problems.map((p, i) => (
            <li key={i}>
              <details>
                <summary><span className="review-n num">{i + 1}</span><span className="review-t">{firstSentence(p)}</span>{status ? <Pill tone={status[1]}>{status[0]}</Pill> : <span className="review-u"><Pill>status not sent</Pill>{i === 0 && <Gap k="reviewStatus" />}</span>}</summary>
                <p className="prose">{String(p).trim()}</p>
              </details>
            </li>
          ))}
        </ol>
      )}
      {(v.answer || v.recheck) && (
        <div className="review-qa">
          {v.answer && <div><span className="lab">Writer's answer</span><Clamp text={v.answer} lines={4} /></div>}
          {v.recheck && <div><span className="lab">Referee's recheck</span><Clamp text={v.recheck} lines={4} /></div>}
        </div>
      )}
    </section>
  )
}

export function Agents({ c }) {
  const r = c.research, list = r.agents || []
  const n = r.counts?.agents || list.length
  if (!n) return null
  return (
    <section className="card">
      <header className="card-h"><h2><Icon n="fleet" />Agents</h2><span className="muted">{n} spawned by the supervisor over the run</span></header>
      <Loading c={c} n={n} />
      {list.length > 0 && (
        <div className="tbl-wrap roster">
          <table className="tbl">
            <thead><tr><th>Agent</th><th>Role</th><th>Task</th><th>State</th><th>Turns</th></tr></thead>
            <tbody>
              {list.map((a, i) => (
                <tr key={a.id || i}>
                  <td>{a.id ? <Id v={a.id} n={10} /> : '—'}{a.parent && <small>from {a.parent}</small>}</td>
                  <td><span className={`role-dot t-${roleOf(a.role)[1]}`}><i />{a.role || '—'}</span></td>
                  <td className="task">{a.task ? <Clamp text={a.task} lines={2} /> : '—'}</td>
                  <td>{a.state ? <Pill tone={stateTone(a.state)}>{words(a.state)}</Pill> : '—'}</td>
                  <td className="num">{a.turns ?? '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}

export function Rounds({ c, go, to }) {
  const s = useSim()
  const rd = c.research.round
  if (!rd || !(rd.previous || rd.next || rd.decision || rd.lineage?.length)) return null
  const link = (id) => {
    const t = s.campaigns.find((x) => x.id === id)
    if (!t) return <span className="mono muted" title="This round is not in the console">{id}</span>
    const v = verdictOf(t)
    return <button type="button" className="round-l" onClick={() => go((to === 'r-' && t.life === 7 ? 'r-' : 'c-') + t.id)}><b>{t.name}</b>{v && <Pill tone={v.tone}>{v.label}</Pill>}</button>
  }
  return (
    <section className="card">
      <header className="card-h"><h2><Icon n="tree" />Round chain</h2><span className="muted">same programme, earlier and later rounds</span></header>
      <dl className="kv kv3">
        <div><dt>Previous round</dt><dd>{rd.previous ? link(rd.previous) : <span className="muted">none · this is the first round</span>}</dd></div>
        <div><dt>Writer's decision</dt><dd>{rd.decision ? <Pill tone={rd.decision === 'continue' ? 'accent' : 'mute'}>{words(rd.decision)}</Pill> : <span className="muted">not recorded</span>}</dd></div>
        <div><dt>Next round</dt><dd>{rd.next ? link(rd.next) : <span className="muted">{rd.decision === 'continue' ? 'decided, not started yet' : 'none'}</span>}</dd></div>
      </dl>
      {rd.lineage?.length > 0 && <ol className="lineage">{rd.lineage.map((id) => <li key={id}>{link(id)}</li>)}<li><b>this round</b></li></ol>}
    </section>
  )
}

export function Caveats({ c }) {
  const r = c.research, list = r.caveats || []
  const n = r.counts?.caveats || list.length
  if (!n) return null
  return (
    <section className="card">
      <header className="card-h"><h2><Icon n="flag" />Caveats</h2><span className="muted">attached to the result by the runtime</span></header>
      <Loading c={c} n={n} />
      <ul className="caveats">{list.map((x, i) => <li key={i}><Clamp text={x} lines={3} /></li>)}</ul>
    </section>
  )
}

/** Figures and artifacts by name. The files themselves are not uploaded, which the gap chips say. */
export function Named({ c }) {
  const r = c.research
  if (!r) return null
  const figs = r.figures || [], arts = r.artifacts || []
  const nf = r.counts?.figures || figs.length, na = r.counts?.artifacts || arts.length
  if (!nf && !na) return null
  return (
    <section className="card">
      <header className="card-h"><h2><Icon n="doc" />Figures and artifacts</h2><span className="muted">delivered alongside the paper · names only</span></header>
      <Loading c={c} n={nf + na} />
      <div className="two named">
        <div><span className="lab">Figures · {nf} <Gap k="figures" /></span><ul>{figs.map((f) => <li key={f} className="mono">{f}</li>)}{!nf && <li className="muted">none</li>}</ul></div>
        <div><span className="lab">Artifacts · {na} <Gap k="artifacts" /></span><ul>{arts.map((f) => <li key={f} className="mono">{f}</li>)}{!na && <li className="muted">none</li>}</ul></div>
      </div>
    </section>
  )
}

/** Backends and the settled / held / unknown-at-ceiling split of the spend. */
export function Backends({ c }) {
  const r = c.research
  if (!r || !(r.backends || r.spend)) return null
  const b = r.backends || {}, sp = r.spend
  const usd = (v) => (v == null ? '—' : '$' + v.toFixed(2))
  return (
    <section className="card">
      <header className="card-h"><h2><Icon n="cpu" />Backends and settled spend</h2><span className="muted">what really ran the experiments and the agents</span></header>
      <dl className="kv kv3">
        <div><dt>Execution backend</dt><dd className="mono">{b.execution || '—'}</dd></div>
        <div><dt>Agent backend</dt><dd className="mono">{b.agent || '—'}</dd></div>
        <div><dt>Backends</dt><dd className="mono">{[b.execution, b.agent].filter(Boolean).join(' / ') || '—'}</dd></div>
        {sp && <>
          <div><dt>Settled</dt><dd className="num">{usd(sp.settled)}</dd></div>
          <div><dt>Held (reserved, not settled)</dt><dd className="num">{usd(sp.held)}</dd></div>
          <div><dt>Unknown, counted at the ceiling</dt><dd className={`num${sp.unknownAtCeiling > 0 ? ' c-tone t-warn' : ''}`}>{usd(sp.unknownAtCeiling)}</dd></div>
        </>}
      </dl>
    </section>
  )
}

/** Held-out values and what the baseline was, as one line under a result. */
export function Compared({ c }) {
  const r = c.research
  if (!r) return null
  return (r.score != null || r.comparedAgainst) ? (
    <small className="muted">
      {r.score != null && <>held-out score {fmtNum(c.metric, r.score)}{r.baseline != null && <> against baseline {fmtNum(c.metric, r.baseline)}</>}</>}
      {r.comparedAgainst && <>{r.score != null && ' · '}compared against: {r.comparedAgainst}</>}
    </small>
  ) : null
}

/** Everything the research record holds for one campaign, in reading order. */
export function ResearchRecord({ c, go, to = 'c-', agents = true }) {
  if (!c.research) return null
  return (
    <>
      <h2 className="sect">Scrutiny<small>what limits the result and who checked it</small></h2>
      <Caveats c={c} />
      <Review c={c} />
      <Ledger c={c} />
      <h2 className="sect">How it was produced<small>the frozen evaluation and the programme this round belongs to</small></h2>
      <Protocol c={c} />
      <Rounds c={c} go={go} to={to} />
      {agents && <Agents c={c} />}
    </>
  )
}
export const hasRecord = (c) => {
  const r = c.research, n = r?.counts || {}
  return Boolean(r && (n.caveats || n.reviewed || n.protocol || n.ledger || n.agents || r.round))
}

/** Every marked gap in one place, to hand to the backend team. */
export function GapsCard() {
  const list = Object.entries(GAPS)
  return (
    <section className="card" id="gaps">
      <header className="card-h"><h2><Icon n="flag" />Gaps with the open-research backend <ManualLink to="what-you-can-control" /></h2><span className="muted">{list.length} features kept in the console that the research backend does not feed or obey yet · each is marked <Gap k="live" note="This is what a gap marker looks like." /> where it appears</span></header>
      <ol className="gaps">
        {list.map(([k, [what, why]]) => <li key={k}><b>{what}</b><span>{why}</span><code className="mono muted">{k}</code></li>)}
      </ol>
    </section>
  )
}
