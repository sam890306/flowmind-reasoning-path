# Campaign lifecycle

A research campaign moves through these phases in the research runtime:

1. **Design.** Designer agents study the materials and write the evaluation: the split into public and held-out data, the metric, the baseline and the decision rule.
2. **Protocol freeze.** The runtime hashes the evaluation and locks it. Designers are retired, because they saw unsplit data.
3. **Research.** Research agents register hypotheses, publish candidates and get them scored on public data (screening, then promoted).
4. **Finalize.** Every agent is frozen and one candidate is selected.
5. **Held-out verification.** The selected candidate is measured once on held-out data. The registered test gives the verdict.
6. **Report.** A writer agent writes the paper.
7. **Review.** A referee agent lists problems; the writer answers; the referee rechecks.
8. **Delivery.** The paper, the pipeline and the audit trail are handed over.

## What the console shows

The console's phase strip was built for code-optimisation campaigns and has these steps: Enroll, Create, Provision, Design + freeze, Research loop, Finalize, Verify, Deliver.

| Runtime phase | Where you see it in the console |
| --- | --- |
| Design, protocol freeze | One step, "Design + freeze". The freeze time is on the protocol panel and marked on the evidence chart. |
| Research | "Research loop". |
| Finalize, verification | "Finalize" and "Verify". |
| Report, review, delivery | One step, "Deliver". The review has its own panel. |

The missing phases are marked with a gap chip in the run journal.

## Delivered runs

Today research runs reach the console after delivery. You will see them as "Delivered" from the first moment. Use replay to see the phases in order: see [Evidence over time and replay](evidence-and-replay).

## Related

[What you can and cannot control today](what-you-can-control).
