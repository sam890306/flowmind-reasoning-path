# The paper and deliverables

Every delivered research campaign hands back three things: a paper, a pipeline and an audit trail.

## The paper

The **Paper** tab on a result page shows the paper the writer agent produced, rendered from Markdown: headings, lists, tables, code and formulas. Tables scroll sideways inside their own box. Some papers include a Chinese abstract.

The paper is written by an agent. Numbers in it are filled in from the run's record, and a system-written audit section is appended. Read it together with the [Paper review](paper-review).

## The pipeline

The **Pipeline** tab shows the selected candidate's pipeline as a diff. Long diffs are cut on screen; the download has all of it.

## Download

Members and operators can download the paper and the pipeline diff from the **Download** tab, or with the command line tool shown there. Viewers cannot. In the demo, downloads are disabled.

## Figures and artifacts

"Figures and artifacts" lists the other delivered files **by name only**. The files themselves are not uploaded to the console yet, so a figure the paper refers to cannot be shown. This is marked as a gap. The files exist in the run's delivery directory, which the operator holds.

## The audit trail

The audit trail (events, costs, the agents' messages) stays with the run. The console shows part of it: the feed in the run view, the agents list and the spend by role.

## Formulas

Formulas written in TeX are typeset. If a formula cannot be parsed, its source is shown in grey monospace text instead.

## For code-optimisation campaigns

A code-optimisation campaign delivers a patch and a REPORT.md instead, shown on the same tabs.
