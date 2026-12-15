import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { useSim, act, can, whyNot, spentOf, fmtVal, fmtDelta, resultOf, tPlus, userOf, watchCampaign } from './store'
import { VERDICTS, vocab, isResearch, reasonLabel } from './data'
import { Icon, Pill, Num, Bar, Btn, Level, Copy, Avatar, Gap, Goal, Term, Clamp, Id, usd, fmtDate, VerdictPill, verdictOf } from './ui'
import { ResearchRecord, Named, Compared, Protocol, Ledger, Review, Agents, Rounds, Caveats, Backends } from './Research'
import Benchmark, { useReplay, summaryOf } from './Benchmark'
import { fmtMetric } from './metrics'
import Markdown from './Markdown'
import { PageTour, TourButton, ManualLink } from './tours/onboarding'

function report(c) {
  const m = c.metric
  const kept = c.hyps.filter((h) => h.stage === 'kept'), dead = c.hyps.filter((h) => h.stage === 'discarded')
  return [
    `# REPORT · ${c.name}`,
    '',
    `Goal: ${c.goal}`,
    `Repo: ${c.repo}@${c.sha} · branch campaign/${c.id}`,
    '',
    '## Verified result',
    `${m.label}: ${fmtVal(m, 0)} → ${fmtVal(m, c.verified)} (${fmtDelta(m, c.verified)})`,
    `Measured by the trusted verifier on a clean checkout with held-out data.`,
    `Screening total ${fmtDelta(m, c.screenTotal)}, promoted total ${fmtDelta(m, c.best)}. Only the verified number is the reported score.`,
    '',
    `## What is in the patch (${kept.length})`,
    ...kept.map((h) => `- ${h.id} ${h.t} · promoted ${fmtDelta(m, h.prom)}`),
    '',
    `## What was tried and dropped (${dead.length})`,
    ...dead.map((h) => `- ${h.id} ${h.t} · ${reasonLabel(h.fate)}`),
    '',
    '## Run',
    `${c.hyps.length} hypotheses · $${spentOf(c).toFixed(2)} of $${c.cap} · ${tPlus(c.elapsed).slice(2)} of ${c.clockH}h · closed: ${c.stopWhy}`,
  ].join('\n')
}

/* Open research: answer first, then the evidence, how it was produced, the scrutiny, and last cost and people. */
function ResearchDetail({ c, go }) {
  const replay = useReplay(c)
  const [tab, setTab] = useState('report')
  const v = vocab(c), dl = can('download'), n = c.research.counts || {}
  const kept = c.hyps.filter((h) => h.stage === 'kept'), dead = c.hyps.filter((h) => h.stage === 'discarded')
  const [allDead, setAllDead] = useState(false)
  const score = (h) => (h.rej?.ev || []).map(([k, val]) => `${k} ${val}`).join(' · ')
  // Raw public scores of a candidate, in the campaign's own metric (not a percentage against anything).
  const publicScores = (h) => ['screening', 'promoted'].map((st) => [st, (c.research.benchmark?.measurements || []).filter((x) => x.hyp === h.id && x.stage === st).pop()?.score])
    .filter(([, x]) => x != null).map(([st, x]) => `${st} ${fmtMetric(x)}`).join(' · ')
  return (
    <>
      <div className="head">
        <div>
          <button type="button" className="crumb" onClick={() => go('results')}><Icon n="back" s={14} />Results</button>
          <h1>{c.name} <Pill tone="ok" dot>Delivered</Pill><VerdictPill c={c} /></h1>
          <p className="meta"><Id v={c.id} /><span>materials <b>{v.sourceShort(c)}</b></span><span>delivered {fmtDate(c.deliveredAt, true)}</span><span>{tPlus(c.elapsed).slice(2)} h:m · {usd(spentOf(c))}</span></p>
        </div>
        <div className="head-a"><TourButton pageKey="result_v1" /><Btn icon="arrow" onClick={() => go('c-' + c.id)}>Open the run</Btn></div>
      </div>
      <PageTour pageKey="result_v1" ready={Boolean(c.research.detailed)} />
      <div className="question" data-tour="result-question"><span className="lab">The question this round was asked</span><Goal text={c.goal} /></div>

      <Benchmark c={c} replay={replay} onPick={() => go('c-' + c.id)} metricsOpen />

      <h2 className="sect">How it was produced<small>the frozen evaluation, the attempts and what was handed back</small></h2>
      <Protocol c={c} />
      <div className="two" data-tour="result-candidates">
        <section className="card">
          <header className="card-h"><h2><Icon n="check" />{v.keptHead}</h2><span className="muted">the one <Term k="candidate">candidate</Term> measured on <Term k="held-out">held-out data</Term></span></header>
          <ul className="grave">
            {kept.map((h) => <li key={h.id}><span><b className="mono">{h.id}</b>{h.t}</span><Pill tone="ok">selected</Pill><small>{publicScores(h) ? `scores on public data: ${publicScores(h)}` : 'its public scores were not sent'}</small></li>)}
            {!kept.length && <p className="empty pad-s">{v.keptEmpty}</p>}
          </ul>
        </section>
        <section className="card">
          <header className="card-h"><h2><Icon n="x" />{v.deadHead}<Gap k="rejection" /></h2><span className="muted">{dead.length} scored on public data only</span></header>
          <ul className="grave">
            {(allDead ? dead : dead.slice(0, 5)).map((h) => <li key={h.id}><span><b className="mono">{h.id}</b>{h.t}</span><Pill>{reasonLabel(h.fate, v)}</Pill>{score(h) && <small>{score(h)}</small>}</li>)}
            {dead.length > 5 && <li className="more-row"><button type="button" className="link" onClick={() => setAllDead(!allDead)}>{allDead ? 'Show fewer' : `Show all ${dead.length}`}</button></li>}
            {!dead.length && <p className="empty pad-s">{v.deadEmpty}</p>}
          </ul>
        </section>
      </div>
      <section className="card" data-tour="result-deliverables">
        <header className="card-h">
          <h2><Icon n="doc" />Deliverables <ManualLink to="paper-and-deliverables" /></h2>
          <div className="seg">{[['report', 'Paper'], ['patch', 'Pipeline'], ['get', 'Download']].map(([k, l]) => <button key={k} type="button" className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>{l}</button>)}</div>
        </header>
        {tab === 'report' && (c.reportText ? <div className="md-wrap"><article className="md"><Markdown text={c.reportText} /></article></div> : <p className="muted pad-s">{c.hasReport ? 'Loading the paper…' : 'No paper was attached to this delivery.'}</p>)}
        {tab === 'patch' && (
          <>
            <p className="muted pad-s">The pipeline of the selected candidate, as a diff. <Gap k="candidateDetail" /></p>
            {c.diff && <pre className="diff">{c.diff.split('\n').map((l, i) => <span key={i} className={l.startsWith('+') && !l.startsWith('+++') ? 'add' : l.startsWith('-') && !l.startsWith('---') ? 'del' : l.startsWith('@@') ? 'hunk' : ''}>{l}{'\n'}</span>)}</pre>}
            {c.diff && c.diffTruncated && <p className="muted pad-s">Showing the first part of the diff. Use Download for all of it.</p>}
            {!c.diff && <p className="muted pad-s">{c.hasPatch ? 'Loading the pipeline diff…' : v.noPatch}</p>}
          </>
        )}
        {tab === 'get' && (
          <div className="pad-s stack">
            {dl ? (
              <>
                <div className="row-a"><Btn kind="primary" icon="doc" disabled={!c.hasReport} why="No paper was attached" onClick={() => act.fetchArtifact(c, 'report')}>Download paper</Btn><Btn icon="doc" disabled={!c.hasPatch} why="No pipeline diff was attached" onClick={() => act.fetchArtifact(c, 'patch')}>Download pipeline diff</Btn></div>
                <p className="muted">Or fetch both with the CLI:</p>
                <Copy text={`autoresearch download ${c.id} --out ./results/${c.id}`} />
                <p className="muted prose">The deliverable is the paper, the pipeline and the audit trail. The console holds the paper and the pipeline diff; the audit trail and the other delivered files stay in the run's delivery directory. <Gap k="artifacts" /></p>
              </>
            ) : <p className="err">{whyNot('download')}</p>}
          </div>
        )}
      </section>
      <Named c={c} />

      <h2 className="sect">Scrutiny<small>what limits the result, and who checked it</small></h2>
      <Caveats c={c} />
      <Review c={c} />
      <Ledger c={c} />
      {!n.caveats && !n.reviewed && !n.ledger && <p className="muted">No caveats, paper review or hypothesis ledger were recorded for this run.</p>}

      <h2 className="sect">Cost and people<small>what it took</small></h2>
      <section className="kpis">
        <div className="kpi"><span className="lab">Spend</span><strong>{usd(spentOf(c))}</strong><small>{c.cap > 0 ? `of $${c.cap} cap` : 'no cap recorded'}</small></div>
        <div className="kpi"><span className="lab">Duration</span><strong>{tPlus(c.elapsed).slice(2)}</strong><small>hours:minutes{c.clockH > 0 && ` of ${c.clockH}h`}</small></div>
        <div className="kpi"><span className="lab">{v.Attempts}</span><strong>{c.hyps.length}</strong><small>{kept.length} selected · {dead.length} not selected</small></div>
        <div className="kpi"><span className="lab">Agents</span><strong>{n.agents || '—'}</strong><small>spawned over the run</small></div>
      </section>
      {c.stopWhy && <section className="card pad"><span className="lab">Why the run was closed</span><Clamp text={c.stopWhy} lines={2} /></section>}
      <Backends c={c} />
      <Rounds c={c} go={go} to="r-" />
      <Agents c={c} />
    </>
  )
}

function Detail({ c, go }) {
  const m = c.metric
  const [tab, setTab] = useState('patch')
  useEffect(() => { watchCampaign(c.id) }, [c.id])
  const kept = c.hyps.filter((h) => h.stage === 'kept'), dead = c.hyps.filter((h) => h.stage === 'discarded')
  const top = Math.max(c.screenTotal, c.best, c.verified, 0.01)
  const files = {}
  kept.forEach((h) => h.files.forEach(([f, a, d]) => { files[f] = files[f] || [0, 0]; files[f][0] += a; files[f][1] += d }))
  const dl = can('download')
  const v = vocab(c), research = isResearch(c), vd = verdictOf(c), res = resultOf(c)
  const plain = Boolean(vd) && vd.tone !== 'ok'
  if (research) return <ResearchDetail c={c} go={go} />
  const ladder = [['screening', c.screenTotal, v.levels.screening], ['promoted', c.best, v.levels.promoted], ['verified', c.verified, v.levels.verified]]
  return (
    <>
      <div className="head">
        <div>
          <button type="button" className="crumb" onClick={() => go('results')}><Icon n="back" s={14} />Results</button>
          <h1>{c.name} <Pill tone="ok" dot>Delivered</Pill><VerdictPill c={c} /></h1>
          <Goal text={c.goal} />
          {research && <p className="meta mono"><span>{c.id}</span><span>{v.source(c)}</span>{c.deliveredAt && <span>delivered {new Date(c.deliveredAt).toLocaleString()}</span>}</p>}
        </div>
        <div className="head-a"><Btn icon="arrow" onClick={() => go('c-' + c.id)}>Open the run</Btn></div>
      </div>

      <section className={`card verdict-hero${vd ? ` vt t-${vd.tone}` : ''}`}>
        <div className="vh-l">
          <span className="lab">{m.label} <Level k="verified" plain={plain} />{vd && <VerdictPill c={c} />}</span>
          <motion.strong initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: 'spring', stiffness: 160, damping: 16 }}>
            {c.research ? <span className="num">{res.delta}</span> : <Num v={c.verified} fmt={(g) => fmtDelta(m, g)} ms={1300} />}
          </motion.strong>
          <p>{res.base} <Icon n="arrow" s={14} /> <b>{res.score}</b></p>
          {vd && <p className="vh-verdict">{vd.text}</p>}
          {res.abs && c.research && <small className="muted">The baseline is 0, so the metric is already a difference: the change is shown in the metric's own unit, not as a percentage.</small>}
          <Compared c={c} />
          <small className="muted">{v.onlyVerified}</small>
        </div>
        <div className="ladder">
          {ladder.map(([k, g, d], i) => (
            <motion.div key={k} className="rung" initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.15 + i * 0.18 }}>
              <span><Level k={k} plain={plain} /><small>{d}</small></span>
              <div className={`mbar lv-${k}`}><motion.i initial={{ width: 0 }} animate={{ width: `${(g / top) * 100}%` }} transition={{ delay: 0.3 + i * 0.18, duration: 0.8 }} /></div>
              <b className="num">{fmtDelta(m, g)}</b>
            </motion.div>
          ))}
        </div>
      </section>

      <section className="kpis">
        <div className="kpi"><span className="lab">{v.kpiKept[0]}</span><strong>{kept.length}</strong><small>{v.kpiKept[1]}</small></div>
        <div className="kpi"><span className="lab">{v.kpiDead[0]}{research && <Gap k="rejection" />}</span><strong>{dead.length}</strong><small>{v.kpiDead[1]}</small></div>
        <div className="kpi"><span className="lab">Spend</span><strong>${spentOf(c).toFixed(0)}</strong><small>{c.cap > 0 ? `of $${c.cap} cap` : 'no cap recorded'}</small></div>
        <div className="kpi"><span className="lab">Duration</span><strong>{tPlus(c.elapsed).slice(2)}</strong><small>of {c.clockH}h · {c.stopWhy}</small></div>
      </section>

      <ResearchRecord c={c} go={go} to="r-" agents={false} />

      <div className="two">
        <section className="card">
          <header className="card-h"><h2><Icon n="check" />{v.keptHead}</h2></header>
          <ul className="contrib">
            {kept.map((h) => (
              <li key={h.id}><span><b className="mono">{h.id}</b>{h.t}</span><Bar pct={h.prom / Math.max(...kept.map((x) => x.prom))} tone="ok" /><b className="num c-ok">{fmtDelta(m, h.prom)}</b></li>
            ))}
            {!kept.length && <p className="empty">{v.keptEmpty}</p>}
          </ul>
        </section>
        <section className="card">
          <header className="card-h"><h2><Icon n="x" />{v.deadHead}{research && <Gap k="rejection" />}</h2></header>
          <ul className="grave">
            {dead.map((h) => (
              <li key={h.id}><span><b className="mono">{h.id}</b>{h.t}</span><Pill tone={research ? 'mute' : 'bad'}>{reasonLabel(h.fate, v)}</Pill><small>{h.rej?.lesson || h.rej?.d}</small></li>
            ))}
            {!dead.length && <p className="empty">{v.deadEmpty}</p>}
          </ul>
        </section>
      </div>

      <section className="card">
        <header className="card-h">
          <h2><Icon n="doc" />Deliverables</h2>
          <div className="seg">{v.deliverables.map(([k, l]) => <button key={k} type="button" className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>{l}</button>)}</div>
        </header>
        {tab === 'patch' && (
          <>
            {research && <p className="muted pad-s">The pipeline of the selected candidate, as a diff. <Gap k="candidateDetail" /></p>}
            <ul className="files">{Object.entries(files).map(([f, [a, d]]) => <li key={f}><span className="mono">{f}</span><span className="num"><b className="c-ok">+{a}</b> <b className="c-bad">−{d}</b></span></li>)}</ul>
            {c.diff && <pre className="diff">{c.diff.split('\n').map((l, i) => <span key={i} className={l.startsWith('+') && !l.startsWith('+++') ? 'add' : l.startsWith('-') && !l.startsWith('---') ? 'del' : l.startsWith('@@') ? 'hunk' : ''}>{l}{'\n'}</span>)}</pre>}
            {c.diff && c.diffTruncated && <p className="muted pad-s">Showing the first part of the patch. Use Download for all of it.</p>}
            {!c.diff && <p className="muted pad-s">{c.hasPatch ? 'Loading the patch…' : v.noPatch}</p>}
          </>
        )}
        {tab === 'report' && (research && !c.reportText
          ? <p className="muted pad-s">{c.hasReport ? 'Loading the paper…' : 'No paper was attached to this delivery.'}</p>
          : <div className="md-wrap"><article className="md"><Markdown text={c.reportText || report(c)} /></article></div>)}
        {tab === 'get' && (
          <div className="pad-s stack">
            {dl ? (
              <>
                <div className="row-a"><Btn kind="primary" icon="doc" disabled={!c.hasPatch} why={`No ${v.patchName} was attached`} onClick={() => act.fetchArtifact(c, 'patch')}>Download {v.patchName}</Btn><Btn icon="doc" disabled={!c.hasReport} why={research ? 'No paper was attached' : 'No report was attached'} onClick={() => act.fetchArtifact(c, 'report')}>Download {v.reportName}</Btn></div>
                <p className="muted">Or fetch both from your node with the CLI:</p>
                <Copy text={`autoresearch download ${c.id} --out ./results/${c.id}`} />
                {research
                  ? <p className="muted">The deliverable is the paper, the pipeline and the audit trail. The console holds the paper and the pipeline diff; the audit trail and the other delivered files stay in the run's delivery directory. <Gap k="artifacts" /></p>
                  : <Copy text={`git apply ./results/${c.id}/final.patch`} />}
              </>
            ) : <p className="err">{whyNot('download')}</p>}
          </div>
        )}
      </section>

      <Named c={c} />
    </>
  )
}

function ResCard({ c, i, go }) {
  const vd = verdictOf(c), r = resultOf(c), n = c.research?.counts, sum = c.research ? summaryOf(c) : null
  const kept = c.hyps.filter((h) => h.stage === 'kept').length, dead = c.hyps.filter((h) => h.stage === 'discarded').length
  return (
    <motion.button type="button" data-tour={i === 0 ? 'results-card' : undefined} className={`card res${vd ? ` vt t-${vd.tone}` : ''}`} onClick={() => go('r-' + c.id)} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(i, 12) * 0.06 }}>
      <span className="res-h"><b>{c.name}</b>{vd ? <VerdictPill c={c} /> : <Level k="verified" />}</span>
      {sum ? (
        <>
          <span className="res-line"><span className="res-metric">{sum.label}</span><b className={vd ? vd.cls : ''}>{sum.value}</b></span>
          <span className="res-notes">{sum.notes.join(' · ') || 'held-out result'}</span>
        </>
      ) : (
        <>
          <strong className={vd ? vd.cls : 'c-ok'}>{r.delta}</strong>
          <span className="muted">{c.metric.label}: {r.base} → {r.score}{vd && <> <Level k="verified" plain={vd.tone !== 'ok'} /></>}</span>
        </>
      )}
      {n?.open > 0 && <span className="res-warn"><Icon n="flag" s={13} />{n.open} review problem{n.open > 1 ? 's' : ''} still open</span>}
      <span className="res-f"><span className="own"><Avatar name={userOf(c.owner).name} />{userOf(c.owner).name}</span><span className="muted num">{c.research
        ? <>{dead + kept} candidate{dead + kept === 1 ? '' : 's'}{n?.ledger > 0 && ` · ${n.ledger} claims`} · {usd(spentOf(c))}{c.deliveredAt && ` · ${fmtDate(c.deliveredAt)}`}</>
        : <>{kept} kept · {dead} dropped · ${spentOf(c).toFixed(0)}</>}</span></span>
    </motion.button>
  )
}

export default function Results({ go, pick }) {
  const s = useSim()
  const [f, setF] = useState('all')
  if (pick) return <Detail c={pick} go={go} />
  const delivered = s.campaigns.filter((c) => c.life === 7)
  const run = s.campaigns.filter((c) => c.live)
  // Filter by registered verdict; offered only when some delivered campaign is a research one.
  const groupOf = (c) => verdictOf(c)?.key || 'code'
  const groups = {}
  delivered.forEach((c) => { groups[groupOf(c)] = (groups[groupOf(c)] || 0) + 1 })
  const anyResearch = delivered.some((c) => c.research)
  const pickF = f !== 'all' && groups[f] ? f : 'all'
  const done = delivered.filter((c) => pickF === 'all' || groupOf(c) === pickF)
  return (
    <>
      <PageTour pageKey="results_v1" />
      <div className="head"><div><h1>Results</h1><p className="sub">Three levels of evidence. Screening and promoted numbers guide the search; only the verified number is reported.</p></div><div className="head-a"><TourButton pageKey="results_v1" /></div></div>
      <section className="levels" data-tour="results-levels">
        <div><Level k="screening" /><span>engine's first measurement</span></div>
        <div><Level k="promoted" /><span>isolated re-measurement</span></div>
        <div><Level k="verified" /><span>trusted verifier on a clean checkout, held-out data</span></div>
      </section>
      {anyResearch && (
        <>
          <p className="muted small">Open research: screening and promoted are scores on public data; verified is one held-out measurement after finalize. The verdict is the registered test's answer, and a positive change without it is not a success.</p>
          <div className="seg" role="tablist" aria-label="Filter results by verdict" data-tour="results-filter">
            {[['all', 'All', delivered.length], ...['better', 'no_evidence', 'worse', 'not_tested', 'none'].map((k) => [k, VERDICTS[k].label, groups[k]]), ['code', 'Code optimisation', groups.code]].filter(([k, , n]) => k === 'all' || n > 0).map(([k, l, n]) => (
              <button key={k} type="button" role="tab" aria-selected={pickF === k} className={pickF === k ? 'on' : ''} onClick={() => setF(k)}>{l} · {n}</button>
            ))}
          </div>
        </>
      )}
      {!done.length && <section className="card locked"><Icon n="results" s={22} /><b>No verified result yet</b><p className="muted">A campaign appears here once the verifier has re-measured its final patch on held-out data.</p></section>}
      <section className="grid-res">
        {done.map((c, i) => (
          <ResCard key={c.id} c={c} i={i} go={go} />
        ))}
      </section>
      <section className="card">
        <header className="card-h"><h2>Still running</h2><span className="muted">no verified number yet</span></header>
        <div className="tbl-wrap">
          <table className="tbl">
            <thead><tr><th>Campaign</th><th>Screening total</th><th>Promoted total</th><th>Verified</th></tr></thead>
            <tbody>
              {run.map((c) => (
                <tr key={c.id} className="rowlink" onClick={() => go('c-' + c.id)}>
                  <td><b>{c.name}</b><small className="mono">{c.id}</small></td>
                  <td className="num">{fmtDelta(c.metric, c.screenTotal)}</td>
                  <td className="num c-ok">{fmtDelta(c.metric, c.best)}</td>
                  <td className="muted">after finalize</td>
                </tr>
              ))}
              {!run.length && <tr><td colSpan={4} className="muted">No campaign is running.</td></tr>}
            </tbody>
          </table>
        </div>
      </section>
    </>
  )
}
