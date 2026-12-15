# Reading a result

A result page is laid out in the order you should read it: the answer, the evidence, how it was produced, the scrutiny it received, and last what it cost.

## The question

At the top is the question the round was asked, in the words given to the agents. Long questions are shortened; choose "Show more" to read all of it.

## The answer

The answer is one sentence, assembled by the console from the numbers the run reported on held-out data. It names the campaign's own metric, gives the method's value and the baseline's value when both were reported, the interval and p-value when the run reported them, and ends with the **verdict**.

Every campaign designs its own metric, so the console does not know what the metric means. The sentence is built from the names of the reported numbers. It is marked with a **gap** chip because the research backend does not yet write this explanation itself.

## The two pictures

- **Method against baseline**: two dots on a zoomed scale, the hollow one for the baseline. The ends of the scale are labelled so the zoom is visible.
- **The interval**: the range the run reported around the effect, drawn against a zero line. If the bar crosses zero, the data do not separate the method from the baseline.

The console says "95% interval" only when the run named the level. Otherwise it says "Reported interval".

## What to check before believing it

1. The verdict: see [Verdicts explained](verdicts-explained).
2. Whether review problems were left open: see [Paper review](paper-review).
3. The caveats the runtime attached, listed under Scrutiny.
4. What was registered before the data was seen: see [The frozen protocol](frozen-protocol).

## All reported numbers

Below the chart, "All numbers the frozen evaluator reported" lists every number, grouped by the pattern of its name. Hover a label to see the raw name. The grouping is a convenience, not a claim about meaning.
