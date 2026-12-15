# Spend, budgets and roles

## What "spend" is

Each model call an agent makes is reported to the console as a usage row with a cost in US dollars. A campaign's spend is the sum of its rows.

For runs made with a subscription-based agent backend, the dollar figure is a **list-price equivalent**: what the calls would have cost at list price, not an invoice. The "Backends and settled spend" panel names the backend that was used.

## The cap and the clock

Every campaign has a cost cap and a time limit. The run view shows spend against the cap and elapsed time. The runtime reserves budget before each model call and refuses a call that would pass the cap.

## Settled, held, unknown

The "Backends and settled spend" panel splits the total:

- **Settled**: calls whose cost is known.
- **Held**: budget reserved for calls that have not settled.
- **Unknown, counted at the ceiling**: calls whose cost could not be determined, counted at the most they could have cost.

## Spend by agent role

"Spend by role" in the run view shows what each kind of agent spent: supervisor, designers, implementers, analysts, reviewers, writer, referee. For research campaigns the bars are shares of the campaign's spend. The research backend reports no cap per role; this is marked as a gap.

## People, quotas and roles

Operators give each member a monthly quota. The **Usage** page shows spend against it: lab-wide for operators, your own for everyone else. **Access** lists who holds which role; see [Getting started](getting-started) for what each role can do.

## Reading small amounts

Spend under one dollar is shown in cents, so a short test run reads "$0.13" and not "$0".

## Known inaccuracy

"This month" is computed from the time each usage row carries. Rows from back-filled runs carry the time they were loaded unless the feeder sends the real time. This is listed among the gaps.
