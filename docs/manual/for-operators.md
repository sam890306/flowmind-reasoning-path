# For operators: connecting the research backend

This page is for the person who runs the research backend and the console. The full wire format is in the repository file docs/DATA_CONTRACT.md; this is the short version.

## How data arrives

The research backend makes outbound calls only. It sends batches to one endpoint:

```
POST /api/agent/ingest
```

with an **agent token** in the Authorization header. A batch names one campaign and carries any of: `state`, `hypotheses`, `events`, `logs`, `usage`, `questions`. Batches are safe to resend.

## Creating an agent token

On **Access**, under Tokens, choose the scope "agent" and create a token. It is shown once and stored as a hash. Only operators can create agent tokens. Revoke a token from the same list.

## The research block

A research campaign is one whose `state` carries a `research` object. Without it the campaign is shown as a code-optimisation campaign. The block holds:

- `verdict`, `score`, `baseline`: the held-out result;
- `protocol`: hashes, freeze time and the registered metric text;
- `benchmark`: every held-out number and every measurement over time, which the answer sentence, the pictures and the replay are built from;
- `ledger`, `review`, `agents`, `caveats`, `round`, `backends`, `spend`;
- `startedAt` and `deliveredAt`, so a back-filled run is dated correctly.

Section 9 of docs/DATA_CONTRACT.md gives every field, the size limits and the naming patterns the benchmark view recognises.

## What makes the result page read well

- Name paired numbers `<x>_method` and `<x>_baseline`, and intervals `<x>_ci_low` and `<x>_ci_high`.
- Put the confidence level in the name if you want it stated.
- Send `benchmark.plain`: one sentence saying what the headline number means. Until then the console assembles its own.
- Send `usage[].at` for back-filled runs.

## What the backend does not do yet

It does not poll the command queue, so console controls have no effect on research runs. See [What you can and cannot control today](what-you-can-control).

## The static demo

`npm run demo:export` and `npm run build:demo` produce a read-only copy of the console. The README explains what the export removes and scans for.
