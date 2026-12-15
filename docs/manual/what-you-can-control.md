# What you can and cannot control today

The console was first built for code-optimisation campaigns. For research campaigns some of its features are not connected to the research backend yet. Each one stays on screen and is marked with a **gap** chip; the Usage page lists them all.

## What works

- Reading everything a delivered campaign reported: answer, evidence, protocol, candidates, ledger, review, paper, spend.
- Replay, filters and search in the manual.
- Downloading the paper and the pipeline diff (members and operators).
- Managing people, roles and tokens (operators).

## Controls that do nothing yet for research campaigns

- **New campaign.** The form asks for a repository, a GPU node and a Slurm job. A research run needs materials, a question, a budget, hours and rounds, and the backend does not pick up console requests. Research campaigns are started by the operator.
- **Pause, resume, steer, finalize, raise cap.** The console records the request and queues a command. The research backend does not read the queue.
- **Questions to you.** The backend sends no questions and would not read an answer.

## Information that is missing or approximate

- **Live progress.** Runs arrive after delivery; nothing is streamed.
- **Phases.** Design, freeze, report and review have no step of their own.
- **Slots, node, job, GPUs, branch.** Not reported by the research backend.
- **Per-role caps.** Spend per role is real; caps per role are not sent.
- **This month's spend.** Summed by the time a usage row arrived unless the feeder sends the real time, so an old run can count toward this month.
- **Per candidate.** No plan, files, log or cost, and no real reason for not being selected.
- **Lineage.** No parent of a candidate, no link from a claim to a candidate.
- **Files.** Figures and artifacts are listed by name only.
- **Plain-language meaning.** The answer sentence is assembled by the console.
- **Review status.** Only the number of open problems is sent.
- **Language.** Only the tours and this manual are translated.

## Related

[Campaign lifecycle](campaign-lifecycle) and [For operators](for-operators).
