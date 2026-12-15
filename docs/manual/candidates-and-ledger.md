# Candidates and the hypothesis ledger

A campaign keeps two different lists. They are easy to confuse.

## Candidates are attempts

A **candidate** is a snapshot of a pipeline that a research agent published and the runtime scored on public data. The Candidates board in the run view shows them by stage:

- **Screening**: the first score on public data.
- **Re-scoring** (promoted): a second score on public data.
- **Selected**: the one candidate that went to the held-out measurement.
- **Not selected**: every other candidate.

On a result page the selected candidate and the others are listed under "How it was produced".

What the research backend does not send yet, each marked with a gap chip: a candidate's plan, the files it touched, its run log, its cost, the real reason it was not selected, and which candidate grew out of which.

## Claims are in the ledger

The **hypothesis ledger** lists the scientific claims the agents registered, such as "feature X explains the gain". Each claim has:

- a **state**: proposed, supported, refuted or abandoned;
- a **second-agent check**, when another agent reviewed it: upheld or disputed;
- a rationale, a test plan and a history of notes.

Use the chips above the ledger to show only one state or one kind of check.

## How they relate

A claim can be supported while the campaign's verdict is "No evidence": the claim may be about the public data or about a mechanism, and the verdict is about the single held-out test. The console does not link a claim to the candidates that test it; that link is not sent.

## What to read first

For the result, read the verdict. For why the agents believe what they wrote, read the supported and refuted claims, and check which ones a second agent disputed.
