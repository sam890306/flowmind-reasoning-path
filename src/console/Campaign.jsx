import { useEffect, useMemo, useState } from 'react'
import { AnimatePresence, LayoutGroup, motion } from 'framer-motion'
import { useSim, act, can, whyNot, spentOf, rolesOf, resultOf, fmtVal, fmtDelta, tPlus, userOf, cpuRange, logFor, ACTIVE } from './store'
import { ROLE_SHARE, roleOf, vocab, isResearch, reasonLabel } from './data'
import { Icon, Pill, Num, Ring, Bar, Btn, Avatar, campStatus, Level, stageTone, stageLabel, srcOf, Gap, Goal, Id, Term, Clamp, Emph, usd, VerdictPill, verdictOf } from './ui'
import Benchmark, { useReplay, viewAt, analysisOf } from './Benchmark'
import { sentence } from './metrics'
import { PageTour, TourButton } from './tours/onboarding'
import { ResearchRecord, Backends, Named, Compared, hasRecord } from './Research'

function RunJournal({ c, live, onPick, onViewHypotheses }) {
  const status = campStatus(c)
  const inFlight = c.live && live.length > 0
  const candidates = inFlight ? live : c.hyps.filter((h) => h.stage === 'kept' || h.stage === 'discarded')
  const picks = [...candidates]
    .sort((a, b) => (b.marks.end ?? b.marks.idea ?? 0) - (a.marks.end ?? a.marks.idea ?? 0) || b.n - a.n)
    .slice(0, 3)
  const last = c.events.findLast((event) => event.kind !== 'ambient' && event.text)
  const activity = c.act || (c.live ? 'Waiting for the first update.' : 'No activity summary was recorded.')
  const v = vocab(c), research = isResearch(c)
  const phase = c.live && v.life[c.life]?.k
  const linkedHypothesis = last?.hyp && c.hyps.some((h) => h.id === last.hyp)

  return (
    <section className="run-journal" aria-labelledby="run-journal-heading" data-tour="run-journal">
      <header className="run-journal-head">
        <h2 id="run-journal-heading">Run journal</h2>
        <p className="run-status"><Pill tone={status.tone} dot>{status.label}</Pill>{phase && <span>{phase}</span>}{research && <Gap k="phases" />}</p>
      </header>
      <dl className="run-entries">
        {(!last || (c.act && c.act !== last.text)) && <div><dt>Activity summary</dt><dd>{activity}</dd></div>}
        {last && <div>
          <dt><time>{tPlus(last.t)}</time>{last.src && <span>{srcOf(last.src, v)[0]}</span>}</dt>
          <dd>
            <span>{last.text}</span>
            {linkedHypothesis && <button type="button" className="link" onClick={() => onPick(last.hyp)}>Open {last.hyp}</button>}
          </dd>
        </div>}
      </dl>
      {c.hyps.length > 0 && (
        <div className="run-review">
          <div className="run-review-head">
            <h3>{inFlight ? 'In flight' : `${v.Attempts} to review`}</h3>
            <button type="button" className="more" onClick={onViewHypotheses}>All {v.attempts}</button>
          </div>
          {picks.length ? (
            <ul className="run-docket">
              {picks.map((h) => (
                <li key={h.id}>
                  <button type="button" onClick={() => onPick(h.id)}>
                    <span className="run-hyp-id">{h.id}</span>
                    <span className="run-hyp-title">{h.t}</span>
                    <Pill tone={research && h.stage === 'discarded' ? 'mute' : stageTone(h.stage)}>{stageLabel(h, v)}</Pill>
                  </button>
                </li>
              ))}
            </ul>
          ) : <p className="run-empty">No {v.attempts} ready to review.</p>}
        </div>
      )}
    </section>
  )
}

/* ------------------------------------------------------------------ */
/* Score over time: step line = best promoted, dots = each screening   */
/* ------------------------------------------------------------------ */
function ScoreChart({ c, onPick }) {
  const W = 640, H = 230, L = 52, R = 14, T = 14, B = 28
  const dots = c.hyps.filter((h) => h.screen != null && h.marks.promote || (h.screen != null && h.marks.end))
  const tMax = Math.max(c.elapsed, 3600)
  const gMax = Math.max(c.best, ...dots.map((h) => h.screen), 0.05) * 1.18
  const gMin = Math.min(0, ...dots.map((h) => h.screen)) * 1.3
  const x = (t) => L + (t / tMax) * (W - L - R)
  const y = (g) => T + (1 - (g - gMin) / (gMax - gMin)) * (H - T - B)
  let d = '', prev = null
  c.series.forEach((p) => { d += prev == null ? `M${x(p.t)},${y(p.best)}` : `H${x(p.t)}V${y(p.best)}`; prev = p })
  if (prev) d += `H${x(c.elapsed)}`
  const ticks = [0, 1, 2, 3, 4].map((i) => gMin + ((gMax - gMin) * i) / 4)
  const hours = Array.from({ length: Math.floor(tMax / 3600) + 1 }, (_, i) => i).filter((i, _, a) => a.length < 9 || i % 2 === 0)
  return (
    <svg className="chart" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Best promoted score over time">
      {ticks.map((g, i) => (
        <g key={i}><line x1={L} x2={W - R} y1={y(g)} y2={y(g)} className="grid" /><text x={L - 8} y={y(g) + 4} textAnchor="end" className="ax">{fmtDelta(c.metric, g)}</text></g>
      ))}
      <line x1={L} x2={W - R} y1={y(0)} y2={y(0)} className="zero" />
      {hours.map((hh) => <text key={hh} x={x(hh * 3600)} y={H - 8} textAnchor="middle" className="ax">{hh}h</text>)}
      {d && <path d={`${d}V${y(gMin)}H${x(c.series[0].t)}Z`} className="area" />}
      {d && <path d={d} className="line" fill="none" />}
      {dots.map((h) => (
        <g key={h.id} className={`pt pt-${h.stage}`} onClick={() => onPick(h.id)} tabIndex={0} role="button" aria-label={`${h.id} screening ${fmtDelta(c.metric, h.screen)}`} onKeyDown={(e) => e.key === 'Enter' && onPick(h.id)}>
          <circle cx={x(h.marks.promote || h.marks.end)} cy={y(h.screen)} r="9" className="hit" />
          <circle cx={x(h.marks.promote || h.marks.end)} cy={y(h.screen)} r="4.5" />
          <title>{h.id} · {h.t} · screening {fmtDelta(c.metric, h.screen)}</title>
        </g>
      ))}
      {prev && <circle cx={x(c.elapsed)} cy={y(c.best)} r="4" className="tip" />}
    </svg>
  )
}

/* ------------------------------------------------------------------ */
/* Hypotheses: board and lineage tree                                  */
/* ------------------------------------------------------------------ */
function HypCard({ c, h, onPick }) {
  const live = ACTIVE.includes(h.stage)
  const v = vocab(c)
  return (
    <motion.button layout layoutId={c.id + h.id} type="button" className={`hyp s-${h.stage}`} onClick={() => onPick(h.id)}
      initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ type: 'spring', stiffness: 380, damping: 34 }}>
      <span className="hyp-top"><b className="mono">{h.id}</b>{h.parent && <small className="mono">← {h.parent}</small>}
        {h.stage === 'kept' && <span className="c-ok num">{fmtDelta(c.metric, h.prom)}</span>}
        {h.stage === 'promote' && <span className="c-accent num">{fmtDelta(c.metric, h.screen)}</span>}
      </span>
      <span className="hyp-t">{h.t}</span>
      {live && <><Bar pct={h.p} tone={stageTone(h.stage)} live={!c.paused} /><small className="hyp-w mono">{h.workers[h.stage]}</small></>}
      {h.stage === 'discarded' && <small className="hyp-why"><Icon n="x" s={11} />{reasonLabel(h.fate, v)}</small>}
    </motion.button>
  )
}

function Board({ c, onPick }) {
  return (
    <LayoutGroup>
      <div className="board-wrap">
        <div className="board">
          {vocab(c).hstages.map((st) => {
            const list = c.hyps.filter((h) => h.stage === st.k)
            const shown = st.k === 'kept' || st.k === 'discarded' ? [...list].reverse() : list
            return (
              <section key={st.k} className={`col col-${st.k}`}>
                <header><b>{st.label}</b><span className="count">{list.length}</span><small>{st.hint}</small></header>
                <div className="col-b">
                  {shown.map((h) => <HypCard key={h.id} c={c} h={h} onPick={onPick} />)}
                  {!shown.length && <p className="empty">—</p>}
                </div>
              </section>
            )
          })}
        </div>
      </div>
    </LayoutGroup>
  )
}

function Tree({ c, onPick }) {
  const lay = useMemo(() => {
    const kids = { root: [] }
    c.hyps.forEach((h) => { kids[h.id] = [] })
    c.hyps.forEach((h) => (kids[h.parent && kids[h.parent] ? h.parent : 'root']).push(h.id))
    const pos = {}
    let row = 0
    const walk = (id, depth) => {
      const ch = kids[id]
      if (!ch.length) { pos[id] = { d: depth, r: row++ }; return }
      ch.forEach((k) => walk(k, depth + 1))
      pos[id] = { d: depth, r: (pos[ch[0]].r + pos[ch[ch.length - 1]].r) / 2 }
    }
    walk('root', 0)
    return { pos, rows: row, depth: Math.max(...Object.values(pos).map((p) => p.d)) }
  }, [c.hyps.length, c.id])
  const CW = 272, RH = 46, NW = 240, NH = 34
  const X = (d) => 12 + d * CW, Y = (r) => 14 + r * RH
  const W = X(lay.depth) + NW + 12, H = Y(lay.rows - 1) + NH + 14
  const v = vocab(c)
  return (
    <div className="tree-wrap">
      <svg className="tree" viewBox={`0 0 ${W} ${H}`} width={W} height={H} role="img" aria-label={`Lineage of ${v.attempts}`}>
        {c.hyps.map((h) => {
          const a = lay.pos[h.parent && lay.pos[h.parent] ? h.parent : 'root'], b = lay.pos[h.id]
          if (!b) return null
          const x1 = X(a.d) + (a.d === 0 ? 96 : NW), y1 = Y(a.r) + NH / 2, x2 = X(b.d), y2 = Y(b.r) + NH / 2, mx = (x1 + x2) / 2
          return <path key={h.id} d={`M${x1},${y1}C${mx},${y1} ${mx},${y2} ${x2},${y2}`} className={`tl s-${h.stage}`} fill="none" />
        })}
        <g className="troot"><rect x={X(0)} y={Y(lay.pos.root.r)} width="96" height={NH} rx="8" /><text x={X(0) + 12} y={Y(lay.pos.root.r) + 21}>Baseline</text></g>
        {c.hyps.map((h) => {
          const p = lay.pos[h.id]
          if (!p) return null
          return (
            <g key={h.id} className={`tnode s-${h.stage}`} onClick={() => onPick(h.id)} tabIndex={0} role="button" aria-label={`${h.id} ${h.t}`} onKeyDown={(e) => e.key === 'Enter' && onPick(h.id)}>
              <rect x={X(p.d)} y={Y(p.r)} width={NW} height={NH} rx="8" />
              <text x={X(p.d) + 10} y={Y(p.r) + 14} className="tid">{h.id} · {stageLabel(h, v)}</text>
              <text x={X(p.d) + 10} y={Y(p.r) + 27} className="ttl">{h.t.length > 40 ? h.t.slice(0, 39) + '…' : h.t}</text>
              <title>{h.t}</title>
            </g>
          )
        })}
      </svg>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Drawer: one hypothesis, from idea to verdict                        */
/* ------------------------------------------------------------------ */
function Drawer({ c, h, onClose, onPick }) {
  const m = c.metric
  const steps = ['plan', 'implement', 'screen', 'promote']
  const cur = h.stage === 'discarded' ? h.rejAt : h.stage
  const child = c.hyps.filter((x) => x.parent === h.id)
  const log = logFor(c, h)
  const v = vocab(c), research = isResearch(c)
  const stageName = (k) => v.hstages.find((s) => s.k === k)?.label
  const scale = Math.max(Math.abs(h.screen || 0), Math.abs(h.prom || 0), 0.05)
  const MBar = ({ label, g, k }) => (
    <div className="mrow">
      <span><Level k={k} /></span>
      <div className="mbar"><i className={g < 0 ? 'neg' : ''} style={{ width: `${(Math.abs(g) / scale) * 100}%` }} /></div>
      <b className="num">{fmtDelta(m, g)}</b><small className="num">{fmtVal(m, g)}</small>
    </div>
  )
  return (
    <motion.div className="scrim scrim-r" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose}>
      <motion.aside className="drawer" onClick={(e) => e.stopPropagation()} initial={{ x: 60, opacity: 0 }} animate={{ x: 0, opacity: 1 }} exit={{ x: 60, opacity: 0 }} transition={{ type: 'spring', stiffness: 320, damping: 34 }} aria-label={`${v.Attempt} ${h.id}`}>
        <header className="dr-h">
          <div><span className="mono muted">{h.id}{h.parent && <> · follows <button type="button" className="link" onClick={() => onPick(h.parent)}>{h.parent}</button></>}</span><h2>{h.t}</h2></div>
          <Btn icon="x" onClick={onClose} aria-label="Close" />
        </header>
        <div className="dr-b">
          <div className="dr-meta"><Pill tone={research && h.stage === 'discarded' ? 'mute' : stageTone(h.stage)} dot={ACTIVE.includes(h.stage)}>{stageLabel(h, v)}</Pill><span className="muted">cost ${h.cost.toFixed(2)}{research && <> <Gap k="candidateCost" /></>}</span><span className="muted">proposed {tPlus(h.marks.idea)}</span></div>

          {h.stage === 'discarded' && (
            <section className={`verdict ${research ? 'plain' : 'bad'}`}>
              <h3><Icon n="x" />{v.discardHead}{research && <Gap k="rejection" />}</h3>
              <p className="v-code">{reasonLabel(h.fate, v)} <span className="muted">· stopped in {stageName(h.rejAt)?.toLowerCase() || h.rejAt}</span></p>
              <p>{h.rej?.d}</p>
              <dl className="ev">{(h.rej?.ev || []).map(([k, val]) => <div key={k}><dt>{k}</dt><dd className="mono">{val}</dd></div>)}</dl>
              {h.rej?.lesson && <p className="lesson"><b>{v.lessonHead}</b>{h.rej.lesson}</p>}
              {child.length > 0 && <p className="follow">Follow-up: {child.map((x) => <button key={x.id} type="button" className="link" onClick={() => onPick(x.id)}>{x.id} · {x.t}</button>)}</p>}
            </section>
          )}
          {h.stage === 'kept' && (
            <section className="verdict ok">
              <h3><Icon n="check" />{v.keptTitle}</h3>
              <p>{v.keptText}</p>
            </section>
          )}

          <section><h3>{v.drawerWhy}</h3><p>{h.why}</p></section>
          <section><h3>Plan{research && <Gap k="candidateDetail" />}</h3><ol className="plan">{h.plan.map((p) => <li key={p}>{p}</li>)}</ol>{research && !h.plan.length && <p className="muted small">No plan was sent for this candidate.</p>}</section>

          <section>
            <h3>Path</h3>
            <ol className="path">
              {steps.map((st) => {
                const i = steps.indexOf(st), ci = steps.indexOf(cur)
                const state = !h.marks[st] ? 'todo' : h.stage === 'kept' || i < ci ? 'done' : h.stage === 'discarded' ? 'fail' : 'now'
                return (
                  <li key={st} className={state}>
                    <i>{state === 'done' ? <Icon n="check" s={11} /> : state === 'fail' ? <Icon n="x" s={11} /> : ''}</i>
                    <b>{stageName(st)}</b>
                    <small>{h.marks[st] ? `${tPlus(h.marks[st])} · ${h.workers[st]}` : 'not reached'}</small>
                    {state === 'now' && <Bar pct={h.p} tone={stageTone(st)} live={!c.paused} />}
                  </li>
                )
              })}
            </ol>
          </section>

          {(h.screen != null || h.prom != null) && (
            <section>
              <h3>Measurements <span className="muted">against baseline {fmtVal(m, 0)}</span></h3>
              {h.screen != null && <MBar k="screening" g={h.screen} />}
              {h.prom != null && <MBar k="promoted" g={h.prom} />}
              {h.stage === 'kept' && <p className="muted small">{v.verifiedNote}</p>}
            </section>
          )}

          <section>
            <h3>Files touched{research && <Gap k="candidateDetail" />}</h3>
            <ul className="files">{h.files.map(([f, a, d]) => <li key={f}><span className="mono">{f}</span><span className="num"><b className="c-ok">+{a}</b> <b className="c-bad">−{d}</b></span></li>)}</ul>
            {research && !h.files.length && <p className="muted small">No file list was sent for this candidate.</p>}
          </section>

          {log.length > 0 && (
            <section>
              <h3>Run log</h3>
              <pre className="log">{log.map((l, i) => <span key={i} className={l.bad ? 'c-bad' : l.ok ? 'c-ok' : ''}>{l.x}{'\n'}</span>)}{ACTIVE.includes(h.stage) && !c.paused && <span className="caret">▍</span>}</pre>
            </section>
          )}
          {research && !log.length && <section><h3>Run log<Gap k="candidateDetail" /></h3><p className="muted small">No run log was sent for this candidate.</p></section>}
        </div>
      </motion.aside>
    </motion.div>
  )
}

/* ------------------------------------------------------------------ */
/* Feed, questions, steer                                              */
/* ------------------------------------------------------------------ */
function Feed({ c, onPick }) {
  const [f, setF] = useState('all')
  const [note, setNote] = useState('')
  const ctl = can('control', c)
  const v = vocab(c), research = isResearch(c)
  const evs = c.events.filter((e) => f === 'all' ? e.kind !== 'ambient' : f === 'verdicts' ? ['discard', 'promoted', 'verified', 'lesson'].includes(e.kind) : f === 'agent' ? e.src === 'agent2' || e.src === 'you' : true).slice(-60).reverse()
  const open = c.questions.filter((q) => !q.answer)
  const send = (e) => { e.preventDefault(); if (note.trim()) { act.steer(c, note.trim()); setNote('') } }
  return (
    <section className="card feed" data-tour="run-feed">
      <header className="card-h">
        <h2><i className={`dot ${c.paused || !c.live ? '' : 'live'}`} />Live feed{research && <><Gap k="live" /><Gap k="questions" /></>}</h2>
        <div className="seg" role="tablist" aria-label="Filter feed">
          {[['all', 'Key events'], ['verdicts', 'Verdicts'], ['agent', v.agentTab], ['raw', 'Everything']].map(([k, l]) => (
            <button key={k} type="button" role="tab" aria-selected={f === k} className={f === k ? 'on' : ''} onClick={() => setF(k)}>{l}</button>
          ))}
        </div>
      </header>
      {open.map((q) => (
        <div key={q.id} className="ask">
          <p><Icon n="q" /><span><b>{v.agent} ask{research ? '' : 's'}</b>{q.text}</span></p>
          <div>{q.opts.map((o) => <Btn key={o} kind="soft" disabled={!ctl} why={whyNot('control')} onClick={() => act.answer(c, q, o)}>{o}</Btn>)}</div>
        </div>
      ))}
      <ol className="evs">
        <AnimatePresence initial={false}>
          {evs.map((e) => (
            <motion.li key={e.id} layout="position" initial={{ opacity: 0, x: -12 }} animate={{ opacity: 1, x: 0 }} className={`ev-i k-${e.kind || 'x'}`}>
              <time className="mono">{tPlus(e.t)}</time>
              <span className={`src t-${srcOf(e.src, v)[1]}`}>{srcOf(e.src, v)[0]}</span>
              <span className="ev-t">{e.text}{e.hyp && <button type="button" className="link" onClick={() => onPick(e.hyp)}>open {e.hyp}</button>}</span>
            </motion.li>
          ))}
        </AnimatePresence>
      </ol>
      {!evs.length && <p className="empty pad-s">{c.live ? 'No events yet. They appear here as the agent service reports them.' : 'No events were recorded.'}</p>}
      {c.live && (
        <form className="steer" onSubmit={send}>
          <input id="steer" value={note} onChange={(e) => setNote(e.target.value)} placeholder={ctl ? v.steerHint : whyNot('control')} disabled={!ctl} aria-label={research ? 'Note to the research agents' : 'Note to Agent 2'} />
          {research && <Gap k="commands" />}
          <button type="submit" className="btn btn-primary" disabled={!ctl || !note.trim()}><Icon n="send" s={15} />Send note</button>
        </form>
      )}
    </section>
  )
}

function Spend({ c }) {
  const ctl = can('control', c)
  const v = vocab(c), research = isResearch(c), L = v.compute
  const spent = spentOf(c), b = c.research?.backends
  const g = (k) => research && <Gap k={k} />
  return (
    <div className="two">
      <section className="card">
        <header className="card-h"><h2><Icon n="coin" />Spend by role{g('roleCaps')}</h2><span className="muted">{research ? 'every role that spent anything · bars are shares of the spend' : 'reserved by the proxy before every call'}</span></header>
        <div className="roles">
          {rolesOf(c).map((k) => {
            const usd = c.roles[k] || 0
            // Per-role caps exist only as the console's own split of the campaign cap, for the original four roles.
            const cap = !research && ROLE_SHARE[k] ? c.cap * ROLE_SHARE[k] : null
            const p = cap ? usd / cap : spent ? usd / spent : 0
            return (
              <div key={k} className="role">
                <span>{roleOf(k)[0]}</span><Bar pct={p} tone={research ? roleOf(k)[1] : p > 0.85 ? 'warn' : k === 'agent2' ? 'agent' : 'accent'} />
                <b className="num">${usd.toFixed(2)}</b><small className="num">{cap != null ? `of $${cap.toFixed(0)}` : research ? `${Math.round(p * 100)}%` : 'no cap'}</small>
              </div>
            )
          })}
          {research && !rolesOf(c).length && <p className="empty">No model spend was reported.</p>}
        </div>
        <footer className="card-f">
          <span className="muted">{research ? `$${spent.toFixed(2)} of ${c.cap > 0 ? `a $${c.cap} cap` : 'no recorded cap'}. Over the cap a model call is refused before it is made.` : 'Over a role cap the proxy answers 402. Past the deadline, 403.'}</span>
          {c.live && <>{g('commands')}<Btn kind="soft" icon="plus" disabled={!ctl} why={whyNot('control')} onClick={() => act.raiseCap(c, 50)}>Raise cap by $50</Btn></>}
        </footer>
      </section>
      <section className="card">
        <header className="card-h"><h2><Icon n="cpu" />Compute and guard rails</h2></header>
        <dl className="kv">
          <div><dt>{L.node}{g('compute')}</dt><dd className="mono">{b ? 'not reported' : c.node}</dd></div>
          <div><dt>{L.job}{g('compute')}</dt><dd className="mono">{b ? 'not reported' : <>{c.job} · owned by {userOf(c.owner).handle}</>}</dd></div>
          <div><dt>{L.gpus}{g('compute')}</dt><dd>{c.gpus}</dd></div>
          <div><dt>{L.slot}{g('slots')}</dt><dd className="mono">{c.slot != null ? `CPUs ${cpuRange(c.slot)} on host B` : 'released'}</dd></div>
          <div><dt>{L.branch}{g('compute')}</dt><dd className="mono">{research ? 'no branch' : `campaign/${c.id}`}</dd></div>
          <div><dt>{L.evaluator}</dt><dd className="mono">{c.life >= 3 ? `frozen · sha256 ${c.evalSha}` : 'frozen at set-up'}</dd></div>
        </dl>
        <ul className="lines">{v.hardLines.map(([t, d]) => <li key={t}><Icon n="lock" s={14} /><span><b>{t}</b>{d}</span></li>)}</ul>
      </section>
    </div>
  )
}

/* ------------------------------------------------------------------ */
export default function Campaign({ c, go }) {
  useSim()
  const [tab, setTab] = useState('live')
  const [view, setView] = useState('board')
  const [sel, setSel] = useState(null)
  const st = campStatus(c)
  const ctl = can('control', c)
  const own = userOf(c.owner)
  const spent = spentOf(c)
  // Open research: one clock (replay, or now) decides what the page shows. Pinned, `at` is the campaign itself.
  const replay = useReplay(c)
  const at = c.research ? viewAt(c, replay) : c
  const kept = at.hyps.filter((h) => h.stage === 'kept')
  const dead = at.hyps.filter((h) => h.stage === 'discarded')
  const live = at.hyps.filter((h) => ACTIVE.includes(h.stage))
  const selH = sel && c.hyps.find((h) => h.id === sel)
  useEffect(() => {
    const esc = (e) => e.key === 'Escape' && setSel(null)
    addEventListener('keydown', esc)
    return () => removeEventListener('keydown', esc)
  }, [])
  const why = {}
  dead.forEach((h) => { why[h.fate] = (why[h.fate] || 0) + 1 })
  const left = Math.max(0, c.clockH * 3600 - c.elapsed)
  const score = c.life === 7 ? c.verified : c.best
  const v = vocab(c), research = isResearch(c), vd = verdictOf(c), res = resultOf(c), [wKept, wLive, wDead] = v.countWords
  const record = hasRecord(c)
  const bmA = research ? analysisOf(c) : null
  return (
    <>
      <div className="head">
        <div>
          <button type="button" className="crumb" onClick={() => go('fleet')}><Icon n="back" s={14} />Campaigns</button>
          <h1>{c.name} <Pill tone={st.tone} dot>{st.label}</Pill><VerdictPill c={c} /></h1>
          <Goal text={c.goal} />
          <p className="meta mono">{research ? <Id v={c.id} /> : <span>{c.id}</span>}<span>{v.source(c)}</span><span className="own"><Avatar name={own.name} />{own.name}</span></p>
        </div>
        <div className="head-a">
          {research && <><PageTour pageKey="campaign_v1" ready={tab === 'live' && Boolean(c.research.detailed)} /><TourButton pageKey="campaign_v1" /></>}
          {c.live ? (
            <>
              {research && <Gap k="commands" />}
              <Btn icon={c.paused ? 'play' : 'pause'} disabled={!ctl} why={whyNot('control')} onClick={() => act.pause(c)}>{c.paused ? 'Resume' : 'Pause'}</Btn>
              <Btn icon="flag" kind="soft" disabled={!ctl || c.life !== 4} why={ctl ? 'Available during the research loop' : whyNot('control')} onClick={() => act.finalize(c)}>Finalize now</Btn>
            </>
          ) : c.life === 7 ? <Btn icon="results" kind="primary" onClick={() => go('r-' + c.id)}>Open result</Btn> : null}
        </div>
      </div>

      {c.over && <p className="err" role="alert">This campaign {c.status === 'failed' ? 'failed' : 'was cancelled'}{c.stopWhy ? `: ${c.stopWhy}` : '.'}</p>}
      {c.live && c.pendingCommands > 0 && <p className="notice"><Icon n="clock" s={14} />{c.pendingCommands} request{c.pendingCommands > 1 ? 's' : ''} waiting for the agent service to pick up.</p>}
      {research && tab !== 'live' && (
        <p className={`answer-strip t-${vd?.tone || 'accent'}`}>
          {vd ? <VerdictPill c={c} /> : <Pill tone="accent" dot>not yet verified</Pill>}
          <span><Emph text={vd && bmA ? (c.research.benchmark?.plain || c.research.headline?.plain || sentence(bmA)) : vd ? vd.text : 'The held-out measurement has not been taken yet.'} /></span>
          <button type="button" className="link" onClick={() => setTab('live')}>See the evidence</button>
        </p>
      )}
      <section className="kpis" data-tour="run-kpis">
        {research ? null : vd ? (
          <div className={`kpi hero vt t-${vd.tone}`}>
            <span className="lab">{c.metric.label} <Level k="verified" plain={vd.tone !== 'ok'} /><VerdictPill c={c} /></span>
            <strong>{res.score}</strong>
            <small><b className={vd.cls}>{res.delta}</b> vs baseline {res.base} · held-out</small>
            <small>{vd.text}</small>
            <Compared c={c} />
          </div>
        ) : (
          <div className="kpi hero">
            <span className="lab">{c.metric.label} <Level k={c.life === 7 ? 'verified' : 'promoted'} /></span>
            <strong><Num v={score} fmt={(g) => fmtVal(c.metric, g)} /></strong>
            <small><b className="c-ok">{fmtDelta(c.metric, score)}</b> vs baseline {fmtVal(c.metric, 0)}</small>
          </div>
        )}
        <div className="kpi row"><Ring pct={c.cap > 0 ? spent / c.cap : 0} tone={spent / c.cap > 0.85 ? 'warn' : 'accent'}><b>{c.cap > 0 ? `${Math.round((spent / c.cap) * 100)}%` : '—'}</b></Ring><div><span className="lab">Spend</span><strong>{research && spent < 1 ? usd(spent) : <>$<Num v={spent} /></>}</strong><small>{c.cap > 0 ? `of $${c.cap} cap` : 'no cap recorded'}</small></div></div>
        <div className="kpi row"><Ring pct={c.elapsed / (c.clockH * 3600)} tone="agent"><Icon n="clock" /></Ring><div><span className="lab">Clock</span><strong>{tPlus(c.elapsed).slice(2)}</strong><small>{!c.live ? (c.life === 7 ? 'finished' : c.status) : `${Math.floor(left / 3600)}h ${Math.floor((left % 3600) / 60)}m left of ${c.clockH}h`}</small></div></div>
        <div className="kpi">
          <span className="lab">{v.Attempts}</span>
          <strong><Num v={at.hyps.length} /></strong>
          <small><b className="c-ok">{kept.length} {wKept}</b> · <b className="c-accent">{live.length} {wLive}</b> · <b className={research ? 'muted' : 'c-bad'}>{dead.length} {wDead}</b></small>
        </div>
      </section>

      <div className="tabs" role="tablist" data-tour="run-tabs">
        {[['live', 'Overview'], ['hyp', `${v.Attempts} · ${c.hyps.length}`], ...(record ? [['record', `Research record${c.research.counts?.open > 0 ? ` · ${c.research.counts.open} open` : ''}`]] : []), ['spend', 'Spend and compute']].map(([k, l]) => (
          <button key={k} type="button" role="tab" aria-selected={tab === k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>{l}</button>
        ))}
      </div>

      {tab === 'live' && (
        <>
          {research && <Benchmark c={c} replay={replay} onPick={setSel} />}
          <RunJournal c={at} live={live} onPick={setSel} onViewHypotheses={() => setTab('hyp')} />
          <div className="two wide-l">
            <Feed c={at} onPick={setSel} />
            <div className="stack">
              <section className="card">
                <header className="card-h"><h2><Icon n="results" />Score over time</h2><span className="muted">{v.chartHint}</span></header>
                <ScoreChart c={at} onPick={setSel} />
              </section>
            </div>
          </div>
        </>
      )}

      {tab === 'hyp' && (
        <>
          <section className="card">
            <header className="card-h">
              <h2>{v.whyHead}{research && <Gap k="rejection" />}</h2>
              <span className="muted">{dead.length} of {c.hyps.length} so far · click any card for the evidence</span>
            </header>
            <div className="whys">
              {Object.entries(why).sort((a, b) => b[1] - a[1]).map(([k, n]) => (
                <div key={k} className="why"><span>{reasonLabel(k, v)}</span><Bar pct={n / dead.length} tone={research ? 'mute' : 'bad'} /><b className="num">{n}</b></div>
              ))}
              {!dead.length && <p className="empty">{v.whyEmpty}</p>}
            </div>
          </section>
          <section className="card">
            <header className="card-h">
              <h2>{v.Attempts}</h2>
              {research && <span className="muted">attempts scored on public data · the scientific claims are in the hypothesis ledger, under Research record</span>}
              <div className="seg">
                <button type="button" className={view === 'board' ? 'on' : ''} onClick={() => setView('board')}><Icon n="board" s={14} />Board</button>
                <button type="button" className={view === 'tree' ? 'on' : ''} onClick={() => setView('tree')}><Icon n="tree" s={14} />Lineage</button>
                {research && <Gap k="lineage" />}
              </div>
            </header>
            {view === 'board' ? <Board c={at} onPick={setSel} /> : <Tree c={at} onPick={setSel} />}
          </section>
        </>
      )}

      {tab === 'record' && record && <><ResearchRecord c={c} go={go} /><Named c={c} /></>}

      {tab === 'spend' && <><Spend c={c} /><Backends c={c} /></>}

      <AnimatePresence>{selH && <Drawer key="d" c={c} h={selH} onClose={() => setSel(null)} onPick={setSel} />}</AnimatePresence>
    </>
  )
}
