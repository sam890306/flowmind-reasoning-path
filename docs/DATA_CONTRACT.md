# AutoResearch console: data contract

What the console shows, where every number comes from, and how the agent service fills it in.

## 1. Who talks to whom

```
 teammate's browser ──session cookie──▶ ┌──────────────────────┐
 teammate's CLI ─────user token───────▶ │  Console (Vercel)    │ ◀──agent token── agent service (host B)
                                        │  /api  +  Postgres   │      pushes:  POST /api/agent/ingest
                                        └──────────────────────┘      pulls:   GET  /api/agent/commands
```

- The console never calls into the cluster. The agent service makes outbound HTTPS calls only, so host B needs no inbound port.
- **Agent → console** is one idempotent batch endpoint (`ingest`). **Console → agent** is a command queue the agent polls.
- The browser polls `GET /api/state?v=<version>` every 2 s. Every write bumps `lab.version`; an unchanged version costs one row read.

## 2. What each screen needs

| Screen | Data | Source |
| --- | --- | --- |
| Campaigns: KPI row | running count, hypotheses settled, deliveries, month spend | derived from campaigns, hypotheses, usage (`monthSpend`: usage rows of the current month; lab-wide for operators, own campaigns otherwise) |
| Campaigns: measurement slots | `lab.slots`, `campaign.slot` | slot is allocated by the console at create; the agent may override |
| Campaign card / header | name, repo, sha, goal, metric, owner, node, job, gpus, cap, clock, phase, activity, paused | `state` records |
| Score and sparkline | `best`, `series[]` | derived from kept hypotheses (or `state.best` if the agent reports it) |
| Lifecycle strip | `phase`, `phaseProgress` | `state` |
| Run journal | phase, activity, latest feed event, hypotheses in flight or to review | `state`, `event`, `hypothesis` |
| Live feed | events (`src`, `kind`, `text`, `hyp`, `t`) | `event` records, plus events the console writes for teammate actions |
| Questions | id, text, options, answer | `question` records; the answer is written by the console |
| Hypothesis board, lineage, drawer | id, parent, title, why, plan, files, stage, progress, marks, screen, promoted, workers, fate, rejection | `hypothesis` records |
| Hypothesis run log | lines per hypothesis | `log` records |
| Spend by role, cost per hypothesis, quota used | usd per role / hypothesis / owner | `usage` records (one per model-proxy call) |
| Proxy ledger, refused calls | call id, role, tokens, usd, status (200 / 402 / 403) | `usage` records |
| Results | `verified`, `screenTotal`, `best`, `patch`, `report`, `stopWhy` | `state` at delivery |
| Verdict, frozen protocol, hypothesis ledger, paper review, agents, round chain, caveats, backends | `research` | `state.research` (open-research campaigns only, §9) |
| Access: members, approvals | users, roles, quotas | Google sign-in + operator actions (console only) |
| Access: tokens, audit log | tokens, audit rows | console only |
| Rail: "Agent service connected" | `lab.agent_seen_at` | touched by every ingest and command poll |

## 3. Ingest: `POST /api/agent/ingest`

Auth: `Authorization: Bearer <agent token>`. Body: one JSON batch for one campaign. Every section is optional; send only what changed.

```jsonc
{
  "campaign": "pandas-7f3a",            // id; first batch must also carry state.name to register it
  "state": {
    "name": "pandas nullable reductions", "owner": "mira@lab.org",   // email or handle of an enrolled user
    "repo": "github.com/pandas-dev/pandas", "sha": "9c1e4b2", "goal": "…",
    "metric": { "label": "groupby-sum speedup", "unit": "×", "baseline": 1, "dir": "up", "digits": 2 },
    "node": "gpu-a100-07", "job": "4812207", "gpus": 1, "cap": 400, "clockH": 10, "slot": 0, "par": 3,
    "phase": "research",                // create | provision | setup | research | finalize | verify | delivered
    "phaseProgress": 0.4,               // 0..1 within the phase
    "status": "running",                // running | failed | cancelled
    "paused": false, "activity": "Screening H-006 · …", "elapsed": 4140,   // seconds of campaign clock
    "evalSha": "a41f…c09e", "stopWhy": null,
    "best": 0.69,                       // optional: omit and the console compounds the kept hypotheses
    "verified": 0.62,                   // set by the verifier at delivery
    "patch": "--- a/…", "report": "# REPORT …"   // at delivery
  },
  "hypotheses": [{
    "id": "H-006", "parent": "H-001", "title": "…", "why": "…", "plan": ["…"], "files": [["path", 46, 3]],
    "stage": "screen",                  // idea | plan | implement | screen | promote | kept | discarded
    "progress": 0.5, "screen": 0.12, "promoted": 0.11, "commit": "51b07de",
    "workers": { "plan": "planner-1", "implement": "implementer-2", "screen": "reviewer-1", "promote": "agent2" },
    "fate": "NO_GAIN",                  // when discarded: NO_GAIN REGRESSION CORRECTNESS CONSTRAINT TIMEOUT BUILD EVALUATOR BUDGET NOT_REPRODUCED CUT
    "rejection": { "at": "screen", "summary": "…", "evidence": [["Screening", "+0.4%"]], "lesson": "…" }
  }],
  "events":    [{ "id": "e812", "src": "engine", "kind": "promoted", "text": "H-006 promoted at +11%", "hyp": "H-006", "t": 4140 }],
  "logs":      [{ "hyp": "H-006", "seq": 4, "stage": "screen", "text": "stage=check › build ok", "level": null }],
  "usage":     [{ "id": "call-81f3", "role": "implementer", "hyp": "H-006", "tokens": 5200, "usd": 0.61, "status": 200 }],
  "questions": [{ "id": "q5", "text": "Raise repeats from 5 to 9?", "options": ["Raise to 9", "Keep 5"] }]
}
```

Gains (`screen`, `promoted`, `best`, `verified`) are fractions relative to the baseline: `0.31` is 31 % better in the metric's own direction (`dir: "down"` means lower is better).

### Semantics

- **Partial updates.** `state` fields and hypothesis fields merge into what is stored. `{ "id": "H-006", "stage": "promote", "screen": 0.12 }` is a complete hypothesis update.
- **Stage timestamps.** When a hypothesis changes stage the console stamps `marks[stage]` with the campaign's `elapsed`, and `marks.end` on `kept` / `discarded`. Send `marks` only to back-fill.
- **Derived score.** When a hypothesis becomes `kept` the console recomputes `screenTotal` and, unless the agent has ever sent `state.best`, `best` (compounded gains) and appends a point to `series`.
- **Derived spend.** Each new `usage` row with status 200 adds to the campaign's spend for that role, the hypothesis cost and the owner's month-to-date total. Rows with 402 / 403 are listed but not charged.
- **Nulls.** A `state` field sent as `null` is treated as not sent unless the field can really be empty (`slot`, `stopWhy`, `evalSha`, `verified`, `patch`, `report`). A new campaign without `cap` or `clockH` is registered with 0, which the console shows as "no cap recorded". `state.metric` must be an object.
- **Fate.** `fate` is upper-cased and must be one of the listed values; anything else is a 400. The UI still shows an unknown stored fate as plain text instead of failing.
- **Usage time.** A usage row may carry `"at"` (ISO-8601), the time the call really happened; it defaults to the time of ingest and is never in the future. Month-to-date spend and quotas are computed from it, so a back-filled run should send it.
- **Idempotency.** Safe to retry a whole batch: `events` are de-duplicated on `id` (optional but recommended), `usage` on `id` (required), `logs` on `(hyp, seq)`, `questions` on `id`. State and hypotheses are last-write-wins.
- **Terminal states.** `phase: "delivered"` or a `status` other than `running` releases the slot.
- **Limits.** 4.5 MB per request; per batch 200 hypotheses, 500 events, 1000 logs, 1000 usage rows. The console keeps all events and shows the latest 500 per campaign.
- Event `src` values the UI names: `agent2 engine proxy broker verifier agentd service tools you`. Event `kind` values it filters on: `life idea screening promoted discard lesson verified question steer ambient you`.

## 4. Commands: console → agent

`GET /api/agent/commands[?campaign=<id>]` returns pending commands, oldest first. After acting, acknowledge with
`POST /api/agent/commands/<id>/ack` and `{ "status": "done" }` or `{ "status": "rejected", "note": "why" }`.

| type | payload | what the console already did |
| --- | --- | --- |
| `create` | name, repo, sha, goal, metric, node, job, gpus, cap, clockH, slot, owner | checked role, quota, max active and free slots; inserted the campaign in phase `create` |
| `pause` / `resume` | – | set `paused`, wrote a feed event |
| `finalize` | – | wrote a feed event (only offered during `research`) |
| `steer` | text | wrote the note to the feed |
| `answer` | question, option | stored the answer |
| `raise_cap` | by, cap | raised `cap` after checking the owner's quota |

A rejected `pause` / `resume` is rolled back, a rejected `create` marks the campaign failed, and the note appears in the feed. Commands stay pending until acknowledged, so a restarted agent sees them again.

## 5. People, roles and tokens

- Sign-in is Google OAuth. A new account is `pending` until an operator approves it as `viewer` or `member`. Emails in `OPERATOR_EMAILS` become operators at sign-in.
- **User tokens** act as the person who created them (same role checks as the browser). **Agent tokens** (operators only) can call `/api/agent/*` and read state, nothing else.
- Tokens are shown once and stored as SHA-256 hashes. They are revocable under Access → Tokens.

## 6. CLI

```bash
npm link            # or: node cli/autoresearch.js …
autoresearch login --url https://<console> --token art_…                    # user token
autoresearch login --url https://<console> --token art_… --profile agent    # agent token
```

People:

```bash
autoresearch list
autoresearch status pandas-7f3a
autoresearch create --name "tokenizer encode speed" --repo git.lab/nlp/fasttok --goal "…" --metric "encode speedup" --cap 250 --clock 6
autoresearch steer pandas-7f3a "focus on the min / max kernels"
autoresearch pause|resume|finalize pandas-7f3a
autoresearch answer hnsw-22c9 q5 "Raise to 9"
autoresearch download trainmem-3b10 --out ./results/trainmem-3b10
```

Agent service (add `--profile agent`):

```bash
# one batch from a file or stdin
autoresearch agent push batch.json

# a long-lived pipe: one NDJSON record per line, batched every second
agentd --emit-ndjson | autoresearch agent stream pandas-7f3a
#   {"type":"state","phase":"research","elapsed":4140,"activity":"Screening H-006"}
#   {"type":"hypothesis","id":"H-006","stage":"screen"}
#   {"type":"event","id":"e812","src":"engine","kind":"screening","text":"H-006 screening +12%","hyp":"H-006"}
#   {"type":"log","hyp":"H-006","stage":"screen","text":"stage=check › build ok"}
#   {"type":"usage","id":"call-81f3","role":"implementer","tokens":5200,"usd":0.61,"hyp":"H-006"}
#   {"type":"question","id":"q5","text":"Raise repeats?","options":["Raise to 9","Keep 5"]}

# commands
autoresearch agent commands --follow          # NDJSON, one command per line
autoresearch agent ack 42
autoresearch agent ack 43 --reject "job 4812207 has ended"

# no agent yet? play sample campaigns through the real API, obeying commands from the console
autoresearch agent simulate
```

`cli/simulate.js` is a complete reference agent: it shows which records to send at each lifecycle step and how to handle each command.

## 7. Storage

Postgres, one schema (`server/schema.js`), applied automatically on first request.

| Table | Holds |
| --- | --- |
| `lab` | one row: name, slot layout, change counter, last agent contact |
| `users`, `tokens`, `audit` | people, hashed API tokens, operator-visible audit trail |
| `campaigns` | one row per campaign: config, phase, score, spend by role, series, patch, report, `research` (jsonb, null for a code-optimisation campaign) |
| `hypotheses` | one JSON document per hypothesis, keyed `(campaign, id)` |
| `events`, `hyp_logs`, `questions`, `usage` | append-only streams from the agent |
| `commands` | console → agent queue |

## 8. Not built yet

- Server-sent events instead of 2 s polling.
- Retention: events, logs and usage rows are kept forever; `GET /api/state` returns every campaign.
- Large patches (> ~3 MB) should move to object storage.
- A device-code flow for `autoresearch login` so tokens are not copy-pasted.

## 9. Open research: `state.research`

One optional object inside `state`. A campaign without it is a code-optimisation campaign and renders exactly as described above. A campaign with it is an open-research campaign: the console switches vocabulary (materials and protocol instead of repo and sha, candidates instead of hypotheses, paper + pipeline + audit trail instead of patch + REPORT.md), colours the result by the registered verdict, and shows the panels listed below. Everything in the object is optional.

```jsonc
"research": {
  "kind": "open_research",
  "verdict": "better",                    // better | no_evidence | worse | not_tested | null; anything else is a 400
  "score": 0.9688, "baseline": 0.6105,    // absolute held-out values, in the metric's own unit
  "comparedAgainst": "selected",          // what the baseline was (free text)
  "caveats": ["…"],                       // ≤ 50
  "materials": { "name": "oncology_round21", "digest": "33d61f…" },
  "protocol": { "sha": "40422e…", "partitionsSha": "17a540…", "frozenAt": 1242,   // campaign-clock seconds
                "metric": "full text of the registered metric and decision rule",
                "direction": "maximize", "metricNames": ["r2", "rmse"], "reserved": false },
  "round": { "previous": "c-cb10…", "next": null, "decision": "stop", "lineage": ["c-4e1d…", "c-133b…"] },   // campaign ids
  "ledger": [{ "id": "h_89d6…", "author": "analyst", "statement": "…", "rationale": "…", "testPlan": "…",
               "state": "supported",      // proposed | supported | refuted | abandoned | free text
               "check": "upheld",         // second agent's check: upheld | disputed | null
               "history": [{ "state": "supported", "by": "reviewer", "note": "…", "t": 2210 }] }],   // ≤ 300, history ≤ 20 each
  "review": { "summary": "…", "problems": ["…"], "answer": "writer's reply", "recheck": "referee's second look", "open": 3 },
  "agents": [{ "id": "a_…", "role": "designer", "task": "…", "state": "done", "turns": 13, "parent": "supervisor" }],   // ≤ 200
  "backends": { "execution": "DockerSandbox", "agent": "ClaudeCliProvider" },
  "spend": { "settled": 13.84, "held": 0, "unknownAtCeiling": 0.8 },
  "figures": ["fig1.png"], "artifacts": ["power_statement.md"],   // names only, ≤ 100 / ≤ 200
  "benchmark": {                          // the campaign's own benchmark; nothing about it is fixed
    "metricText": "what is measured and the decision rule, as registered", "direction": "maximize",
    "score": 0.0206, "baseline": 0.0, "verdict": "no_evidence", "plain": null,   // plain: a sentence saying what the number means, when the runtime writes one
    "heldout": { "auroc_method": 0.831, "auroc_baseline": 0.8104, "delta_auroc": 0.0206, "delta_auroc_ci_low": -0.0131, "delta_auroc_ci_high": 0.058, "n_pairs": 290 },
    "heldoutBaseline": { "auroc_method": 0.8104, "delta_auroc": 0.0 },            // the same evaluator on the baseline candidate
    "measurements": [{ "candidate": "p_0b32b32cf6d8", "hyp": "H-014", "stage": "screening", "score": 0.0285, "verdict": "better", "t": 9120,
                       "metrics": { "auroc_method": 0.82, "delta_auroc": 0.0285 } }]   // ≤ 300, time order; hyp is a hypothesis id or "baseline"
  },
  "startedAt": "2026-12-11T03:10:00Z", "deliveredAt": "2026-12-11T09:28:00Z"
}
```

- **Merge.** Shallow: a key present in the batch replaces that key, a key sent as `null` removes it, absent keys are kept. Unknown keys are dropped. Arrays over their limit are cut, strings are truncated (statements 4 000 characters, the protocol metric 8 000, tasks 1 000).
- **Validation.** `research` and its sub-objects must be objects, lists must be arrays, dates must parse; otherwise 400 and nothing in the batch is applied.
- **Real dates.** `startedAt` / `deliveredAt` overwrite the campaign's `createdAt` / `deliveredAt`, so a back-filled run sorts and displays by when it really ran.
- **Verdict.** It decides how a result is coloured and worded: `better` success, `no_evidence` amber, `worse` danger, `not_tested` and no verdict muted. A positive number with `no_evidence` is not a success. The verdict is shown once the campaign is delivered.
- **Zero baseline.** When `metric.baseline` is 0 the metric is already a difference: gains are read as absolute changes in the metric's unit and no percentage is shown. When `research.score` and `research.baseline` are both present the result is shown as `baseline → score` with the delta computed from those two values.
- **Roles.** `usage[].role` may be `supervisor designer implementer analyst reviewer writer referee` besides the original four; spend views show every role that spent anything.
- **Hypotheses vs ledger.** `hypotheses` stay what they are, attempts; for a research campaign the UI calls them candidates. `research.ledger` holds the scientific claims and is shown separately.

### `research.benchmark`: rendered from data

Every campaign designs its own metric, so the console knows no metric by name. `heldout`, `heldoutBaseline` and each `metrics` object are `{ name: number }` maps: non-numeric values are dropped and each map is cut at 80 keys. The benchmark view (`src/console/metrics.js`, `Benchmark.jsx`) is built from naming patterns only:

- **Primary metric**: the `heldout` key whose value equals `score`; a delta-like name (`delta_*`, `*_diff`, `*_gain`, `d<metric>`) wins a tie. With no match the score is shown as "score".
- **Method / baseline pairs**: `<x>_method` + `<x>_baseline`, `method_<x>` + `baseline_<x>`, or `<x>` + `baseline_<x>` / `<x>_base`.
- **Interval**: a low / high key pair (`*_ci_low|lo|lower` + `*_ci_high|hi|upper`, `ci95_lo_*`, `*_p05` + `*_p95`) named after the primary; an unnamed or `score_` interval only when it contains the primary value; otherwise an interval on an effect key (`gain_ci_*`, `diff_ci_*`). `half_width*` is shown as ± with no claim about zero. A level (95 %, 90 %) is stated only when the name states it.
- **p-value**: a key with a `p` token (never `p05`-style percentiles or a `worse` tail); **sample size**: `n_pairs`, `n_scored`, `n_eval`, … in that order.
- One sentence is assembled from what was found and never says more; `plain`, when sent, replaces it. Every key is also listed, grouped as comparison pairs, effect and uncertainty, tests, counts, fractions, other.
- `measurements` drive the evidence chart and the replay: each point is drawn at its `t`, any numeric key can be plotted, and the same clock filters the feed and the candidate board. A live campaign is the same view with the clock pinned to `elapsed`.

### Where it is returned

- `GET /api/state` → each campaign carries `research` (or `null`) with the small fields only: `kind verdict score baseline comparedAgainst materials round backends spend startedAt deliveredAt`, plus `protocolSha`, `counts: { ledger, agents, caveats, figures, artifacts, problems, open, reviewed, protocol, benchmark, measurements }` and `headline: { heldout, score, baseline, direction, plain }` (the held-out numbers only, from which cards build their one-line summary).
- `GET /api/campaigns/<id>` → `research: { protocol, ledger, review, agents, caveats, figures, artifacts, benchmark }` (those present), next to `events`, `logs`, `report` and the patch excerpt.

### What the research backend does not send or consume yet

The console keeps the features and marks each of these where it appears; Usage → Gaps lists them (source: `GAPS` in `src/console/data.js`): console → backend commands (pause, resume, steer, finalize, raise cap, create), questions, live streaming, phases for design / protocol freeze / reporting / paper review, measurement slots and pinned cores, node / Slurm job / GPUs / branch, per-role caps, usage timestamps for back-filled runs, per-candidate plan / files / log / cost, the reason a candidate was not selected, candidate lineage and ledger links, figure and artifact files, a plain-language statement of what the headline number means (`benchmark.plain`), which review problems are still open (only their count is sent).
