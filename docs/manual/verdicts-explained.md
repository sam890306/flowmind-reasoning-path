# Verdicts explained

The **verdict** is the answer of a test the agents registered before any held-out data was seen. It is the only part of a result that says whether the method worked.

## The five cases

| Verdict | What it means |
| --- | --- |
| Better | The registered test found the selected candidate better than the baseline on held-out data. |
| No evidence | The registered test did not find a difference. The number may still be positive. |
| Worse | The registered test found the selected candidate worse than the baseline. |
| Not tested | The registered test was not run. The numbers are descriptive only. |
| No registered verdict | The run was made before verdicts existed. The numbers are descriptive only. |

## A positive number is not a success

A result can show "+0.021" and the verdict "No evidence". That means the method scored slightly higher, but by an amount the test could not tell apart from chance. Treat it as not shown, not as a small win.

The colour follows the verdict, not the sign of the number: green for better, amber for no evidence, red for worse, grey for not tested and for no registered verdict.

## What "no evidence" does not mean

It does not mean the method has no effect. It means this test, on this amount of data, could not show one. Look at the interval: a narrow interval around zero says more than a wide one.

## What a verdict depends on

The verdict is only as good as the test that was registered. Read [The frozen protocol](frozen-protocol) to see the metric and decision rule, and [Paper review](paper-review) to see whether the referee raised problems with how the result is described.

## Where verdicts appear

On the Campaigns table, on each Results card, at the top of a result page and in the header of the run view. The Results page can be filtered by verdict.
