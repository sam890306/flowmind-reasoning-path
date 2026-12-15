// The benchmark view of an open-research campaign, generated from the campaign's own data (`research.benchmark`).
// Nothing is fixed: the sentence, the pictures, the metric groups and the chart axes all come from what arrived.
// One clock drives everything: replay moves T over a delivered run, and a live run is the same view with T pinned to now.
import { useEffect, useMemo, useRef, useState } from 'react'
import { tPlus } from './store'
import { VERDICTS, vocab } from './data'
import { analyse, sentence, summary, groups, seriesKeys, valueOf, fmtMetric, humanize } from './metrics'
import { Icon, Pill, Gap, Term, Clamp, Emph, verdictOf } from './ui'
import { ManualLink } from './tours/onboarding'

const SPEEDS = [1, 5, 20] // minutes of campaign time per second of replay
const TICK = 100

/** The benchmark data at hand: the full block once the detail has loaded, the held-out numbers from the list until then. */
export function benchmarkOf(c) {
  const r = c.research
  if (!r) return null
  if (r.benchmark || r.headline) return r.benchmark || r.headline
  // No benchmark block was sent: the score and baseline alone still make a sentence.
  return r.score == null ? null : { score: r.score, baseline: r.baseline, direction: c.metric?.dir === 'down' ? 'minimize' : 'maximize', heldout: {}, scoreOnly: true }
}
export const analysisOf = (c) => {
  const bm = benchmarkOf(c)
  return bm ? analyse(bm, { verdict: c.research.verdict ?? null }) : null
}
/** Short generated summary for cards and rows: { head, notes } or null when nothing was reported. */
export const summaryOf = (c) => { const a = analysisOf(c); return a ? summary(a) : null }

const isBaseline = (m) => m.hyp === 'baseline'
const measurementsOf = (c) => (c.research?.benchmark?.measurements || []).filter((m) => m.t != null)
/** When the single held-out measurement of the selected candidate was taken. */
function verifiedAt(c) {
  const v = measurementsOf(c).find((m) => m.stage === 'verified' && !isBaseline(m))
  return v ? v.t : c.life === 7 ? c.elapsed : Infinity
}
const finalizeAt = (c) => c.events.find((e) => /^finalize requested/i.test(e.text || ''))?.t ?? null

/* ------------------------------------------------------------------ */
/* Replay: one clock for the chart, the feed, the counts, the headline */
/* ------------------------------------------------------------------ */
export function useReplay(c) {
  const max = Math.max(c.elapsed || 0, ...measurementsOf(c).map((m) => m.t), 1)
  const [t, setT] = useState(null) // null = pinned to now (the end of a delivered run, the present of a live one)
  const [playing, setPlaying] = useState(false)
  const [speed, setSpeed] = useState(SPEEDS[1])
  const ref = useRef({ max, speed })
  ref.current = { max, speed }
  useEffect(() => { setT(null); setPlaying(false) }, [c.id])
  useEffect(() => {
    if (!playing) return
    const id = setInterval(() => setT((x) => {
      const next = (x ?? 0) + ref.current.speed * 60 * (TICK / 1000)
      if (next >= ref.current.max) { setPlaying(false); return null }
      return next
    }), TICK)
    return () => clearInterval(id)
  }, [playing])
  return {
    max, speed, setSpeed, playing, pinned: t == null, T: t ?? max,
    toggle: () => { if (!playing && t == null) setT(0); setPlaying(!playing) },
    seek: (x) => { setPlaying(false); setT(x >= max ? null : Math.max(0, x)) },
    pin: () => { setPlaying(false); setT(null) },
  }
}

/** The campaign as it stood at campaign-clock T: events, candidates, series and phase up to then. Pinned → the campaign itself. */
export function viewAt(c, replay) {
  if (!replay || replay.pinned) return c
  const T = replay.T, frozen = c.research?.protocol?.frozenAt, fin = finalizeAt(c)
  const hyps = c.hyps.filter((h) => (h.marks.idea ?? 0) <= T).map((h) => {
    if (h.marks.end != null && h.marks.end <= T) return h
    let stage = 'idea'
    for (const s of ['plan', 'implement', 'screen', 'promote']) if (h.marks[s] != null && h.marks[s] <= T) stage = s
    return { ...h, stage, p: 0.5 }
  })
  const life = T >= verifiedAt(c) ? Math.min(c.life, 6) : fin != null && T >= fin ? 5 : frozen != null && T < frozen ? 3 : 4
  return { ...c, hyps, events: c.events.filter((e) => e.t <= T), series: c.series.filter((p) => p.t <= T), elapsed: T, life, act: '', replayAt: T }
}

export function ReplayBar({ c, replay }) {
  const { T, max, playing, pinned, speed } = replay
  return (
    <div className="replay" role="group" aria-label="Replay the run">
      <button type="button" className="btn btn-soft btn-sm" onClick={replay.toggle} aria-label={playing ? 'Pause replay' : 'Play replay'}><Icon n={playing ? 'pause' : 'play'} s={14} />{playing ? 'Pause' : pinned ? 'Replay' : 'Play'}</button>
      <input type="range" min={0} max={max} step={Math.max(1, Math.round(max / 600))} value={T} onChange={(e) => replay.seek(Number(e.target.value))} aria-label="Campaign clock" aria-valuetext={tPlus(T)} />
      <span className="replay-t mono">{tPlus(T)}<small> of {tPlus(max).slice(2)}</small></span>
      <label className="replay-s">Speed
        <select value={speed} onChange={(e) => replay.setSpeed(Number(e.target.value))} aria-label="Replay speed">
          {SPEEDS.map((s) => <option key={s} value={s}>{s} min / s</option>)}
        </select>
      </label>
      <button type="button" className="btn btn-ghost btn-sm" onClick={replay.pin} disabled={pinned}>{c.live ? 'Now' : 'End'}</button>
      {c.live ? <Pill tone="live" dot>{pinned ? 'following live' : 'paused behind live'}</Pill> : <Gap k="live" />}
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Pictures: method against baseline, and an interval against zero     */
/* ------------------------------------------------------------------ */
function Dumbbell({ pair, tone = 'accent', label }) {
  const lo = Math.min(pair.m, pair.b), hi = Math.max(pair.m, pair.b)
  // Zoomed to the two values so a small difference stays visible; the ends of the axis are labelled so the zoom is not hidden.
  const gap = hi - lo || Math.abs(hi) * 0.1 || 1
  let min = lo - gap * 1.6, max = hi + gap * 1.6
  if (lo >= 0 && min < 0) min = 0
  if (lo >= 0 && hi <= 1 && max > 1) max = 1
  const x = (v) => 4 + ((v - min) / (max - min || 1)) * 92
  return (
    <div className={`dumb t-${tone}`} title={`${pair.mKey || 'score'} · ${pair.bKey || 'baseline'}`}>
      <span className="dumb-l">{label}</span>
      <svg viewBox="0 0 100 14" preserveAspectRatio="none" role="img" aria-label={`${label}: method ${fmtMetric(pair.m)}, baseline ${fmtMetric(pair.b)}`}>
        <line x1="4" x2="96" y1="7" y2="7" className="dumb-axis" />
        <line x1={x(pair.b)} x2={x(pair.m)} y1="7" y2="7" className="dumb-gap" />
      </svg>
      <i className="dumb-b" style={{ left: `${x(pair.b)}%` }} /><i className="dumb-m" style={{ left: `${x(pair.m)}%` }} />
      <small className="dumb-ends num"><span>{fmtMetric(min)}</span><span>{fmtMetric(max)}</span></small>
      <span className="dumb-v num"><b>{fmtMetric(pair.m)}</b><small>method</small></span>
      <span className="dumb-v num"><b>{fmtMetric(pair.b)}</b><small>baseline</small></span>
    </div>
  )
}

/** The picture that makes "includes zero" obvious: the reported interval and the estimate against a reference line. */
function IntervalPlot({ a, tone }) {
  const { ci, ciOf } = a
  const ref = a.zero != null || a.isDelta || ciOf.effect ? 0 : a.pair ? a.pair.b : null
  const est = ciOf.value
  const vals = [ci.lo, ci.hi, ...(ref != null ? [ref] : []), ...(est != null ? [est] : [])]
  const lo = Math.min(...vals), hi = Math.max(...vals), pad = (hi - lo || 1) * 0.18
  const x = (v) => ((v - (lo - pad)) / (hi - lo + 2 * pad)) * 100
  const sg = (v) => (a.zero != null && v > 0 ? '+' : '') + fmtMetric(v).replace('-', '−')
  return (
    <div className={`ivl t-${tone}`} role="img" aria-label={`Interval ${fmtMetric(ci.lo)} to ${fmtMetric(ci.hi)}${ref != null ? `, reference ${fmtMetric(ref)}` : ''}`}>
      <span className="lab">{ci.fromHalfWidth ? 'Estimate ± reported half-width' : `${ci.level || 'Reported '}interval`} for {ciOf.label} <Term k="interval">?</Term></span>
      <div className="ivl-track">
        {ref != null && <i className="ivl-ref" style={{ left: `${x(ref)}%` }}><small>{ref === 0 ? '0 · no difference' : `baseline ${fmtMetric(ref)}`}</small></i>}
        <i className="ivl-bar" style={{ left: `${x(ci.lo)}%`, width: `${x(ci.hi) - x(ci.lo)}%` }} />
        {est != null && <i className="ivl-dot" style={{ left: `${x(est)}%` }} />}
        <small className="ivl-lo num" style={{ left: `${x(ci.lo)}%` }}>{sg(ci.lo)}</small>
        <small className="ivl-hi num" style={{ left: `${x(ci.hi)}%` }}>{sg(ci.hi)}</small>
      </div>
      <small className="muted">
        {a.zero === 'includes' ? 'The interval crosses zero: the data do not separate the method from the baseline.'
          : a.zero === 'excludes' ? 'The whole interval is on one side of zero.'
          : ref != null && ref !== 0 ? (ci.lo > ref || ci.hi < ref ? 'The whole interval is on one side of the baseline.' : 'The interval contains the baseline value.')
          : 'Reported by the frozen evaluator; the console adds no interpretation.'}
      </small>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Evidence ladder over time                                           */
/* ------------------------------------------------------------------ */
const STAGE_WORD = { screening: 'screening · public data', promoted: 'promoted · public data', verified: 'verified · held-out data' }

function Ladder({ c, replay, tone, onPick }) {
  const ms = useMemo(() => measurementsOf(c), [c.research?.benchmark])
  const keys = useMemo(() => seriesKeys(ms), [ms])
  const [key, setKey] = useState('score')
  const [hover, setHover] = useState(null)
  const k = keys.includes(key) ? key : 'score'
  const pts = ms.map((m, i) => ({ ...m, i, v: valueOf(m, k) })).filter((m) => m.v != null)
  const T = replay.T
  if (!ms.length) return <p className="muted pad-s">{c.research.counts?.measurements > 0 ? 'Loading the measurements…' : 'No measurements over time were sent for this run.'}</p>

  const W = 720, H = 250, L = 56, R = 16, TOP = 22, B = 30
  const vs = pts.map((p) => p.v), vMin = Math.min(...vs), vMax = Math.max(...vs), span = vMax - vMin || Math.abs(vMax) || 1
  const y0 = vMin - span * 0.12, y1 = vMax + span * 0.12
  const x = (t) => L + (t / replay.max) * (W - L - R), y = (v) => TOP + (1 - (v - y0) / (y1 - y0)) * (H - TOP - B)
  const ticks = [0, 1, 2, 3, 4].map((i) => y0 + ((y1 - y0) * i) / 4)
  // One number of decimals for the whole axis, chosen from its range.
  const dec = Math.max(0, Math.min(5, Math.ceil(-Math.log10((y1 - y0) / 4)) + 1))
  const tick = (g) => (Math.abs(g) < 10 ** -(dec + 1) ? 0 : g).toFixed(dec).replace('-', '−')
  const hrs = replay.max / 3600, step = hrs > 12 ? 4 : hrs > 6 ? 2 : hrs > 1.5 ? 1 : 0.25
  const xt = Array.from({ length: Math.floor(hrs / step) + 1 }, (_, i) => i * step)
  // Baseline on public data: the reference every public score is read against.
  const base = pts.filter((p) => isBaseline(p) && p.stage !== 'verified' && p.t <= T).pop()
  const shown = pts.filter((p) => p.t <= T)
  const byCand = {}
  shown.filter((p) => !isBaseline(p) && p.stage !== 'verified').forEach((p) => (byCand[p.candidate] ||= []).push(p))
  const frozen = c.research.protocol?.frozenAt, fin = finalizeAt(c)
  const marks = [[frozen, 'protocol frozen', 'freeze'], [fin, 'finalize', 'finalize']].filter(([t]) => t != null && t <= replay.max)
  const hp = hover != null && pts.find((p) => p.i === hover)
  const pick = (p) => p.hyp && !isBaseline(p) && onPick && onPick(p.hyp)
  const shape = (p) => {
    const cx = x(p.t), cy = y(p.v)
    if (p.stage === 'verified') return <path d={`M${cx},${cy - 8}L${cx + 8},${cy}L${cx},${cy + 8}L${cx - 8},${cy}Z`} />
    return <circle cx={cx} cy={cy} r={p.stage === 'promoted' ? 5 : 4.5} />
  }
  return (
    <div className="ladder-wrap">
      <div className="ladder-head">
        <label>Plot
          <select value={k} onChange={(e) => setKey(e.target.value)} aria-label="Metric to plot">
            {keys.map((x2) => <option key={x2} value={x2}>{x2 === 'score' ? 'score (the registered metric)' : `${humanize(x2)}  ·  ${x2}`}</option>)}
          </select>
        </label>
        <ul className="legend ladder-legend">
          <li className="lg-screening"><i /><Term k="screening">screening</Term></li>
          <li className="lg-promoted"><i /><Term k="promoted">promoted</Term></li>
          <li className={`lg-verified t-${tone}`}><i /><Term k="verified">verified, held-out</Term></li>
          <li className="lg-base"><i /><Term k="baseline">baseline, public</Term></li>
        </ul>
      </div>
      <div className="ladder-plot">
        <svg className="chart ladder-svg" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Every measurement of ${k} over the campaign clock`}>
          {ticks.map((g, i) => <g key={i}><line x1={L} x2={W - R} y1={y(g)} y2={y(g)} className="grid" /><text x={L - 8} y={y(g) + 4} textAnchor="end" className="ax">{tick(g)}</text></g>)}
          {xt.map((h) => <text key={h} x={x(h * 3600)} y={H - 8} textAnchor="middle" className="ax">{h < 1 && h > 0 ? `${Math.round(h * 60)}m` : `${h}h`}</text>)}
          {marks.map(([t, label]) => <g key={label} className={`mark${t <= T ? '' : ' later'}`}><line x1={x(t)} x2={x(t)} y1={TOP - 6} y2={H - B} /><text x={x(t) + 4} y={TOP - 10} className="ax">{label}</text></g>)}
          {base && <g className="baseline"><line x1={L} x2={W - R} y1={y(base.v)} y2={y(base.v)} /><text x={W - R} y={y(base.v) - 5} textAnchor="end" className="ax">baseline {fmtMetric(base.v, k)}</text></g>}
          {Object.entries(byCand).map(([cand, list]) => list.length > 1 && <path key={cand} className="trail" fill="none" d={list.map((p, i) => `${i ? 'L' : 'M'}${x(p.t)},${y(p.v)}`).join('')} />)}
          {!replay.pinned && <line className="cursor" x1={x(T)} x2={x(T)} y1={TOP - 6} y2={H - B} />}
          {shown.map((p) => (
            <g key={p.i} className={`lp lp-${p.stage}${isBaseline(p) ? ' lp-base' : ''}${p.stage === 'verified' ? ` t-${tone}` : ''}${hover === p.i ? ' on' : ''}`}
              tabIndex={0} role="button" aria-label={`${p.candidate} ${p.stage} ${fmtMetric(p.v, k)}`}
              onMouseEnter={() => setHover(p.i)} onMouseLeave={() => setHover(null)} onFocus={() => setHover(p.i)} onBlur={() => setHover(null)}
              onClick={() => pick(p)} onKeyDown={(e) => e.key === 'Enter' && pick(p)}>
              <circle cx={x(p.t)} cy={y(p.v)} r="11" className="hit" />
              {shape(p)}
            </g>
          ))}
        </svg>
        {hp && (
          <div className="ladder-tip" style={{ left: `${(x(hp.t) / W) * 100}%`, top: `${(y(hp.v) / H) * 100}%` }} data-side={x(hp.t) > W * 0.6 ? 'l' : 'r'}>
            <b className="mono">{isBaseline(hp) ? 'baseline' : hp.hyp || hp.candidate}</b><span className="muted mono">{hp.candidate} · {tPlus(hp.t)}</span>
            <span>{STAGE_WORD[hp.stage] || hp.stage}</span>
            <span className="num"><b>{k} {fmtMetric(hp.v, k)}</b>{k !== 'score' && hp.score != null && <> · score {fmtMetric(hp.score)}</>}{hp.verdict && <> · {String(hp.verdict).replace(/_/g, ' ')}</>}</span>
            <dl>{Object.entries(hp.metrics || {}).filter(([n]) => n !== k).slice(0, 6).map(([n, v]) => <div key={n}><dt>{humanize(n)}</dt><dd className="num">{fmtMetric(v, n)}</dd></div>)}</dl>
            {Object.keys(hp.metrics || {}).length > 7 && <small className="muted">+{Object.keys(hp.metrics).length - 7} more in its own metrics</small>}
            {hp.hyp && !isBaseline(hp) && onPick && <small className="muted">Click to open {hp.hyp}</small>}
          </div>
        )}
      </div>
      <p className="muted small">Each point is one measurement at the time it was taken. Screening and promoted points are scores on public data; the diamond is the single held-out measurement. {shown.length} of {pts.length} shown{replay.pinned ? '' : ` at ${tPlus(T)}`}.</p>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* All reported metrics, grouped by naming pattern                     */
/* ------------------------------------------------------------------ */
function MetricGroups({ bm, a }) {
  const gs = groups(bm, a)
  const hasBase = (rows) => rows.some((r) => r.base != null)
  return (
    <div className="mgroups">
      {gs.map(([id, title, rows]) => (
        <section key={id} className="mgroup">
          <h4>{title}<span className="count">{rows.length}</span></h4>
          {id === 'pairs'
            ? <div className="mpairs">{rows.map((r) => <Dumbbell key={r.key} pair={r} label={r.label} />)}</div>
            : (
              <dl className={`mgrid${hasBase(rows) ? ' with-base' : ''}`}>
                {hasBase(rows) && <div className="mgrid-h"><dt /><dd>selected</dd><dd>baseline run</dd></div>}
                {rows.map((r) => <div key={r.key} title={r.key}><dt>{r.label}</dt><dd className="num">{fmtMetric(r.value, r.key)}</dd>{hasBase(rows) && <dd className="num muted">{r.base != null ? fmtMetric(r.base, r.key) : '—'}</dd>}</div>)}
              </dl>
            )}
        </section>
      ))}
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* The panel                                                           */
/* ------------------------------------------------------------------ */
export default function Benchmark({ c, replay, onPick, metricsOpen = false }) {
  const r = c.research, bm = benchmarkOf(c), full = r.benchmark
  const a = useMemo(() => (bm ? analyse(bm, { verdict: r.verdict ?? null }) : null), [bm, r.verdict])
  const vd = verdictOf(c), tone = vd?.tone || 'accent'
  const T = replay.T, tv = verifiedAt(c), before = !replay.pinned && T < tv
  const v = vocab(c)
  // Before the held-out measurement the only numbers that exist are public scores.
  const best = useMemo(() => {
    const pub = measurementsOf(c).filter((m) => m.t <= T && !isBaseline(m) && m.stage !== 'verified' && m.score != null)
    const higher = a ? a.higher : true
    return pub.sort((p, q) => (higher ? q.score - p.score : p.score - q.score))[0] || null
  }, [c.research?.benchmark, T, a])
  const reported = a && !a.empty ? Object.keys(bm.heldout || {}).length : 0

  return (
    <section className={`card bench t-${before ? 'accent' : tone}`} aria-labelledby="bench-h">
      <div className="bench-answer" data-tour="result-answer">
        <div className="bench-top">
          <h2 id="bench-h">{before || c.life !== 7 ? 'Where the run stands' : 'The answer'}</h2>
          {before || c.life !== 7 ? <Pill tone="accent" dot>not yet verified</Pill> : vd && <Pill tone={vd.tone} title={VERDICTS[vd.key].text}>{vd.label}</Pill>}
          {!before && c.life === 7 && <span className="muted small"><Term k="verdict">what is a verdict?</Term><ManualLink to="verdicts-explained" /></span>}
        </div>
        {before || c.life !== 7 ? (
          <p className="bench-say">
            Not yet verified at {tPlus(T)}. {best
              ? <>Best public score so far: <b className="num">{fmtMetric(best.score)}</b> ({best.hyp || best.candidate}, <Term k={best.stage}>{best.stage}</Term>). Public scores guide the search; they are not the result.</>
              : 'No candidate has been scored yet.'}
          </p>
        ) : !bm ? <p className="bench-say">No held-out numbers were sent for this run{vd ? `, only the verdict: ${vd.label.toLowerCase()}` : ''}.</p>
          : (
            <p className="bench-say"><Emph text={bm.plain || sentence(a)} />{!bm.plain && <Gap k="plain" />}</p>
          )}
        {!before && c.life === 7 && a && !a.empty && (
          <div className="bench-vis" data-tour="result-picture">
            {a.pair && <Dumbbell pair={a.pair} tone={tone} label={a.pair.fromScore ? a.primary.label : humanize(a.pair.stem)} />}
            {a.ci && <IntervalPlot a={a} tone={tone} />}
          </div>
        )}
      </div>

      <div className="bench-ladder" data-tour="result-evidence">
        <div className="bench-sub"><h3>Evidence over time <ManualLink to="evidence-and-replay" /></h3><span className="muted small">{v.onlyVerified}</span></div>
        <ReplayBar c={c} replay={replay} />
        <Ladder c={c} replay={replay} tone={tone} onPick={onPick} />
      </div>

      {(full?.metricText || r.protocol?.metric) && (
        <div className="bench-reg" data-tour="result-registered">
          <span className="lab">What was registered before the data was seen</span>
          <Clamp text={full?.metricText || r.protocol.metric} lines={2} />
        </div>
      )}

      {reported > 0 && (
        <details className="bench-all" open={metricsOpen}>
          <summary>All {reported} numbers the frozen evaluator reported on <Term k="held-out">held-out data</Term><span className="muted small"> · grouped by naming pattern · hover a label for its raw name</span></summary>
          <MetricGroups bm={bm} a={a} />
        </details>
      )}
    </section>
  )
}
