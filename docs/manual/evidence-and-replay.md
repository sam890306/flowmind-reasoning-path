# Evidence over time and replay

The chart "Evidence over time" shows every measurement of a campaign at the moment it was taken.

## Reading the chart

- A hollow circle is a **screening** score: the first score a candidate gets, on public data.
- A filled circle is a **promoted** score: a second score on public data for a candidate that passed screening.
- The diamond is the **verified** measurement: the selected candidate on held-out data, taken once after finalize.
- The dashed horizontal line is the baseline's score on public data.
- Dotted vertical lines mark the protocol freeze and, when the feed recorded it, finalize.

Public scores and the held-out score share one axis. They are measured on different data, so compare them with care.

Hover or focus a point to see the candidate, the stage, the score and the other numbers that measurement reported. In the run view, clicking a point opens that candidate.

## Plotting another number

Campaigns report many numbers per measurement. Use **Plot** to put any of them on the vertical axis. The default, "score", is the registered metric.

## Replay

Press **Replay** to watch the run from the start. You can pause, drag the slider to any time, and choose a speed of 1, 5 or 20 minutes of campaign time per second. **End** returns to the delivered state.

In the run view the replay clock drives the whole page: the answer block reads "Not yet verified" until the held-out measurement, and the journal, the feed and the candidates board show the run as it stood at that time.

## Limits

- Research runs are sent to the console after delivery, not streamed, so there is nothing to watch live yet. This is marked as a gap.
- The feed shows the latest 500 events of a campaign.
- A candidate's final state (selected or not) is stamped at the end of the run, so during a replay candidates stay "in flight" until the last moment.
