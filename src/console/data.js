// Fixed vocabulary of the AutoResearch console: lifecycle steps, hypothesis stages,
// discard reasons and the permission matrix. Live data comes from the API (see store.js).

export const LIFE = [
  { k: 'Enroll', where: 'A→B', d: 'Google sign-in, operator approval, quota' },
  { k: 'Create', where: 'A→B', d: 'repo snapshot, goal, Slurm job, cap and clock' },
  { k: 'Provision', where: 'B', d: 'framework clone, venvs, sandbox, CPU slot' },
  { k: 'Set up', where: 'B+C', d: 'manifest, frozen evaluator, baseline' },
  { k: 'Research loop', where: 'B+C', d: 'ideas → implement → screen → promote' },
  { k: 'Finalize', where: 'B', d: 'final review of promoted changes' },
  { k: 'Verify', where: 'B+C', d: 'clean checkout, held-out data' },
  { k: 'Deliver', where: 'B→A', d: 'patch + REPORT.md' },
]

export const HSTAGES = [
  { k: 'idea', label: 'Ideas', hint: 'proposed by Agent 2' },
  { k: 'plan', label: 'Planning', hint: 'planner + reviewer' },
  { k: 'implement', label: 'Implementing', hint: 'sandboxed worker' },
  { k: 'screen', label: 'Screening', hint: "engine's first measurement" },
  { k: 'promote', label: 'Re-measuring', hint: 'isolated, pinned slot' },
  { k: 'kept', label: 'Promoted', hint: 'in the candidate patch' },
  { k: 'discarded', label: 'Discarded', hint: 'with the reason why' },
]

export const REASONS = {
  NO_GAIN: { label: 'No measurable gain', at: 'screen' },
  REGRESSION: { label: 'Regression', at: 'screen' },
  CORRECTNESS: { label: 'Correctness check failed', at: 'screen' },
  CONSTRAINT: { label: 'Constraint violated', at: 'screen' },
  TIMEOUT: { label: 'Stage timed out', at: 'screen' },
  BUILD: { label: 'Build failed on node', at: 'implement' },
  EVALUATOR: { label: 'Touched the frozen evaluator', at: 'implement' },
  BUDGET: { label: 'Cost cap reached · HTTP 402', at: 'implement' },
  NOT_REPRODUCED: { label: 'Did not reproduce in isolation', at: 'promote' },
  CUT: { label: 'Stopped at finalize', at: 'any' },
}

export const PERMS = [
  ['See campaigns, feeds and results', 1, 1, 1],
  ['Create a campaign (within quota)', 0, 1, 1],
  ['Pause, steer, answer, finalize own campaigns', 0, 1, 1],
  ['Control any campaign in the lab', 0, 0, 1],
  ['Download patch and REPORT.md', 0, 1, 1],
  ['Approve enrollments, set roles and quotas', 0, 0, 1],
  ['See lab-wide usage and chargeback', 0, 0, 1],
  ['Revoke tokens, read the audit log', 0, 0, 1],
]

export const HARD_LINES = [
  ['No held-out data for agents or the run', 'Stays on host-local disk; only the verifier copies it to the node.'],
  ['No secrets in sandboxes', 'The real key lives in the proxy. Sandboxes get scoped, capped, revocable tokens.'],
  ['Cost cap and clock', 'The proxy reserves per role before each call: over the cap → 402, past the deadline → 403.'],
  ['Trustworthy score', 'The evaluator is frozen. Patches that touch it are rejected; only the verifier reports.'],
]

/* ------------------------------------------------------------------ */
/* Vocabulary by campaign kind. A campaign without `research` is a     */
/* code-optimisation campaign ("code"); its entries are the original   */
/* wording. Components read words from here instead of branching.      */
/* ------------------------------------------------------------------ */
export const VOCAB = {
  code: {
    kind: 'code',
    life: LIFE, hstages: HSTAGES, reasons: {}, src: {}, hardLines: HARD_LINES,
    agent: 'Agent 2', agentTab: 'Agent 2', steerHint: 'Steer Agent 2, e.g. “focus on the min / max kernels”',
    attempt: 'hypothesis', attempts: 'hypotheses', Attempt: 'Hypothesis', Attempts: 'Hypotheses',
    source: (c) => `${c.repo}@${c.sha}`,
    sourceShort: (c) => c.repo.split('/').slice(-2).join('/'),
    countWords: ['kept', 'live', 'discarded'],
    levels: { screening: "sum of the engine's first measurements", promoted: 'isolated re-measurements on the pinned slot', verified: 'trusted verifier, clean checkout, held-out data' },
    chartHint: 'line: best promoted · dots: each screening',
    onlyVerified: 'Only the verified number counts as the reported score.',
    kpiKept: ['In the patch', 'promoted changes'], kpiDead: ['Tried and dropped', 'each with a recorded reason'],
    keptHead: 'What made it in', deadHead: 'What did not, and why',
    keptEmpty: 'No change survived promotion. The verified result equals the baseline.', deadEmpty: 'Nothing was discarded.',
    whyHead: 'Why ideas were discarded', whyEmpty: 'No idea has been discarded yet.',
    drawerWhy: 'Hypothesis', discardHead: 'Why it was discarded', lessonHead: 'What Agent 2 took from it',
    keptTitle: 'Promoted into the candidate patch',
    keptText: 'The gain held on the isolated re-measurement. It counts toward the campaign best and will be re-measured once more by the verifier on held-out data.',
    verifiedNote: 'Verified level is measured once, on the final patch, by the trusted verifier.',
    deliverables: [['patch', 'Patch'], ['report', 'REPORT.md'], ['get', 'Download']],
    patchName: 'patch', reportName: 'REPORT.md', patchFile: (c) => `${c.id}.patch`, reportFile: (c) => `${c.id}-REPORT.md`,
    noPatch: 'The agent service did not attach a patch to this delivery.',
    compute: { node: 'Node', job: 'Slurm job', gpus: 'GPUs leased', slot: 'CPU slot', branch: 'Branch', evaluator: 'Evaluator' },
  },
  open_research: {
    kind: 'open_research',
    life: [
      { k: 'Enroll', where: '', d: 'account, operator approval, quota' },
      { k: 'Create', where: '', d: 'materials, question, budget, hours, rounds' },
      { k: 'Provision', where: '', d: 'agent workspaces, sandbox image' },
      { k: 'Design + freeze', where: '', d: 'agents design the evaluation; the protocol is frozen and hashed' },
      { k: 'Research loop', where: '', d: 'hypotheses → candidates → scores on public data' },
      { k: 'Finalize', where: '', d: 'agents frozen, one candidate selected' },
      { k: 'Verify', where: '', d: 'one held-out measurement' },
      { k: 'Deliver', where: '', d: 'paper + pipeline + audit trail' },
    ],
    hstages: [
      { k: 'idea', label: 'Published', hint: 'snapshot by a research agent' },
      { k: 'plan', label: 'Planning', hint: 'before the first score' },
      { k: 'implement', label: 'Implementing', hint: 'isolated workspace' },
      { k: 'screen', label: 'Screening', hint: 'first score on public data' },
      { k: 'promote', label: 'Re-scoring', hint: 'promoted score on public data' },
      { k: 'kept', label: 'Selected', hint: 'went to the held-out measurement' },
      { k: 'discarded', label: 'Not selected', hint: 'scored on public data only' },
    ],
    reasons: { CUT: 'Not selected' },
    src: { agent2: ['Research agents', 'agent'], engine: ['Runtime', 'accent'], proxy: ['Model gateway', 'warn'], verifier: ['Held-out verifier', 'ok'] },
    hardLines: [
      ['No held-out data for research agents', 'The frozen split is the single gate on what they see; held-out output stays with the operator.'],
      ['No secrets or network in experiments', 'Candidate code runs in fresh containers with no network and no keys.'],
      ['Budget and clock', 'Budget is reserved before every model call; over the cap the call is refused.'],
      ['Trustworthy score', 'The protocol is frozen and hashed before research; candidate and evaluator run in separate containers.'],
    ],
    agent: 'The research agents', agentTab: 'Agents', steerHint: 'Note to the research agents',
    attempt: 'candidate', attempts: 'candidates', Attempt: 'Candidate', Attempts: 'Candidates',
    source: (c) => `materials ${c.research.materials?.name || c.repo.replace(/^materials:\s*/, '')} · protocol ${(c.research.protocolSha || c.research.protocol?.sha || c.sha || 'not frozen').slice(0, 12)}`,
    sourceShort: (c) => c.research.materials?.name || c.repo.replace(/^materials:\s*/, ''),
    countWords: ['selected', 'live', 'not selected'],
    levels: { screening: 'first scores on public data', promoted: 'promoted score on public data', verified: 'one held-out measurement after finalize' },
    chartHint: 'line: best promoted, public data · dots: each screening',
    onlyVerified: 'Screening and promoted are scores on public data. Verified is one held-out measurement, taken after finalize.',
    kpiKept: ['Selected', 'candidate measured on held-out data'], kpiDead: ['Other candidates', 'scored on public data only'],
    keptHead: 'Selected candidate', deadHead: 'Candidates not selected',
    keptEmpty: 'No candidate was selected for the held-out measurement.', deadEmpty: 'There were no other candidates.',
    whyHead: 'Why candidates were not selected', whyEmpty: 'No candidate has been set aside yet.',
    drawerWhy: 'What it is', discardHead: 'Why it was not selected', lessonHead: 'Lesson recorded',
    keptTitle: 'Selected for the held-out measurement',
    keptText: 'This candidate was the one measured on held-out data, once, after finalize froze every agent. Its screening and promoted numbers are scores on public data.',
    verifiedNote: 'The verified level is one held-out measurement of the selected candidate, after finalize.',
    deliverables: [['patch', 'Pipeline'], ['report', 'Paper'], ['get', 'Download']],
    patchName: 'pipeline diff', reportName: 'paper', patchFile: (c) => `${c.id}-pipeline.diff`, reportFile: (c) => `${c.id}-PAPER.md`,
    noPatch: 'No pipeline diff was attached to this delivery.',
    compute: { node: 'Node', job: 'Slurm job', gpus: 'GPUs leased', slot: 'CPU slot', branch: 'Branch', evaluator: 'Protocol' },
  },
}
export const kindOf = (c) => (c?.research ? c.research.kind || 'open_research' : 'code')
export const vocab = (c) => VOCAB[kindOf(c)] || VOCAB.code
export const isResearch = (c) => vocab(c).kind === 'open_research'
/** Label for a discard reason; never throws on a fate this console does not know. */
export const reasonLabel = (fate, v = VOCAB.code) =>
  v.reasons[fate] || REASONS[fate]?.label || (fate ? String(fate).replace(/_/g, ' ').toLowerCase().replace(/^./, (x) => x.toUpperCase()) : 'Discarded')

/* The registered test's answer on held-out data → how a result is coloured and worded. */
export const VERDICTS = {
  better: { label: 'Better', tone: 'ok', text: 'The registered test on held-out data found the selected candidate better than the baseline.' },
  no_evidence: { label: 'No evidence', tone: 'warn', text: 'The registered test found no evidence of a difference. The change shown is not a success.' },
  worse: { label: 'Worse', tone: 'bad', text: 'The registered test found the selected candidate worse than the baseline.' },
  not_tested: { label: 'Not tested', tone: 'mute', text: 'The registered test was not run; the numbers are descriptive only.' },
  none: { label: 'No registered verdict', tone: 'mute', text: 'This run has no registered verdict; the numbers are descriptive only.' },
}

/* Every role the usage stream can carry: the original four, then the open-research ones. key → [label, tone] */
export const ROLES = {
  agent2: ['Agent 2', 'agent'], planner: ['Planners', 'accent'], implementer: ['Implementers', 'ok'], reviewer: ['Reviewers', 'warn'],
  supervisor: ['Supervisor', 'mate'], designer: ['Designers', 'host'], analyst: ['Analysts', 'node'], writer: ['Writer', 'writer'], referee: ['Referee', 'referee'],
}
export const BASE_ROLES = ['agent2', 'planner', 'implementer', 'reviewer']
export const ROLE_SHARE = { agent2: 0.2, planner: 0.2, implementer: 0.45, reviewer: 0.15 }
export const roleOf = (k) => ROLES[k] || [k, 'mute']

/* What the open-research backend does not send or consume yet. One table feeds every <Gap k="…"/> chip and the Gaps summary. */
export const GAPS = {
  commands: ['Pause, resume, steer, finalize, raise cap', 'The console queues these commands, but the research backend does not poll /api/agent/commands yet, so they have no effect on a research run.'],
  wizard: ['New-campaign wizard', 'The form asks for repo, GPU node and Slurm job. A research run needs materials, a question, budget, hours and rounds, and the research backend does not consume the create command yet.'],
  questions: ['Questions to the user', 'The research backend sends no question records, and would not read the answer.'],
  live: ['Live progress', 'Research runs are pushed after delivery. Nothing is streamed while a run is in progress, so the live feed, in-flight board and clock stay empty until then.'],
  phases: ['Research phases', 'The research runtime has design, protocol freeze, reporting and paper review phases. The console has no phase for them: they are folded into Set up and Deliver.'],
  slots: ['Measurement slots and pinned cores', 'The research backend runs candidates in Docker containers and reports no slot or CPU pinning; slots shown here are allocated by the console only.'],
  compute: ['GPU node, Slurm job, GPUs, CPU range, branch', 'Not sent by the research backend. The feeder puts the execution and agent backend names in the node and job fields; there is no git branch.'],
  roleCaps: ['Per-role caps', 'The research backend reports spend per role but no per-role cap. The 20 / 20 / 45 / 15 % split is synthesised by the console for the original four roles only.'],
  monthSpend: ['Month-to-date spend', 'Summed from usage rows by their timestamp. Back-filled rows are stamped at ingest unless the feeder sends usage[].at, so an old run can count toward this month.'],
  candidateDetail: ['Candidate plan, files and run log', 'The research backend sends a candidate id, its author and its public scores only: no plan, no list of files touched, no run log.'],
  candidateCost: ['Cost per candidate', 'Usage rows carry no candidate id, so spend cannot be attributed to a candidate.'],
  rejection: ['Why a candidate was not selected', 'The feeder marks every non-selected candidate CUT with a fixed sentence. The real reason is not sent.'],
  lineage: ['Candidate lineage and ledger links', 'Candidates carry no parent, and ledger hypotheses are not linked to the candidates that test them.'],
  plain: ['Plain-language meaning of the headline number', 'The runtime does not yet write a plain-language statement of what the headline number means; this sentence is assembled by the console from metric names.'],
  reviewStatus: ['Status of each review problem', 'Only the number of problems still open at delivery is sent, not which ones, so a single problem cannot be marked resolved or open unless all or none are.'],
  language: ['Interface language', 'Only the guided tours and the user manual are translated (English and Simplified Chinese). The rest of the console is in English.'],
  figures: ['Figures', 'Only file names are sent. The image files are not uploaded, so they cannot be shown or downloaded.'],
  artifacts: ['Artifacts and audit trail', 'Only file names are sent. The paper and the pipeline diff are uploaded; the other delivered files and the audit trail are not.'],
}

/* Jargon explained in place: <Term k="…"/> shows the word with this text as its title. */
export const GLOSSARY = {
  screening: 'Screening: the first score a candidate gets, on public data. It guides the search and is not the reported result.',
  promoted: 'Promoted: a second, repeated score on public data for a candidate that passed screening. Still not the reported result.',
  verified: 'Verified (held-out): one measurement of the selected candidate on data no research agent ever saw, taken once after finalize. This is the reported result.',
  'held-out': 'Held-out data: samples set aside by the frozen split before research began. Research agents never see them.',
  freeze: 'Protocol freeze: the moment the evaluation (split, metric, baseline, decision rule) is hashed and can no longer change. Research starts after it.',
  finalize: 'Finalize: every agent is frozen and one candidate is selected for the single held-out measurement.',
  candidate: 'Candidate: one attempt, a snapshot of a pipeline published by a research agent and scored on public data.',
  ledger: 'Hypothesis ledger: the scientific claims the agents registered, each with its fate. A claim is not a candidate.',
  referee: 'Referee: an agent that reads the paper before delivery and lists problems; the writer answers and the referee rechecks.',
  baseline: 'Baseline: the reference method the designers froze with the protocol. Every result is read against it.',
  verdict: 'Verdict: the answer of the test the designers registered before seeing held-out data: better, no evidence, worse, or not tested.',
  interval: 'Interval: the range the evaluator reported around the effect. If it includes zero, the data do not distinguish the method from the baseline.',
}
