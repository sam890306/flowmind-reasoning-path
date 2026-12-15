# The frozen protocol

Before research begins, the agents that design a campaign write its evaluation: how the data is split into public and held-out parts, the metric, the baseline and the rule that will decide the verdict. Then the runtime **freezes** it. After the freeze the evaluation cannot change, and the designers are retired.

## Why it matters

If the metric could be chosen after seeing the results, almost any run could be made to look good. Freezing first means the test was fixed before the answer was known.

## What the panel shows

| Field | Meaning |
| --- | --- |
| Protocol sha256 | A hash of the frozen evaluation. Two runs with the same hash were judged the same way. Click to copy. |
| Partitions sha256 | A hash of the data split. |
| Frozen at | The campaign-clock time of the freeze, as T+hours:minutes. |
| Direction | Whether a higher or a lower score is better. |
| Metric names | The names of the numbers the evaluator reports. |
| Reserved for the next round | Whether part of the data was kept back for a later round. |

## The registered text

Under the chart, "What was registered before the data was seen" shows the metric and decision rule in the designers' own words. It is long and technical. It is the authority on what the headline number means, more than the sentence the console assembles.

## What research agents can see

Research agents work only with the public part of the data. The held-out part is used once, for the verified measurement, after every agent is frozen.

## What the console cannot tell you

The console shows the hashes and the text it was sent. It does not check the evaluation code itself. See [Paper review](paper-review) for the checks made on the paper, and the "Enforced in code" list on the Access page for what the runtime guarantees.
