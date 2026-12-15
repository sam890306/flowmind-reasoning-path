// The tours: structure only. A step is an anchor (`data-tour="…"` on an existing element, or null for a centred step
// with no highlight) plus the key of its copy in copy.js. Page keys are versioned: change a tour's content, bump the
// suffix, and people who saw the old one are offered the new one.
//
// To add a step: put data-tour="name" on the element, add step('page_v1.name', { anchor: 'name' }) below, and write
// `page_v1.name.title` / `.body` in copy.js for every language. `sources` lists the files that must contain the
// anchors; tests/onboarding.test.js checks both.

export const anchor = (name) => `[data-tour="${name}"]`

/** copyKey → step. `manual` adds an "Open the manual" button that leaves the tour for that manual page. */
export const step = (copyKey, { anchor: name = null, side, manual } = {}) => ({
  selector: name ? anchor(name) : null, anchor: name, titleKey: `${copyKey}.title`, bodyKey: `${copyKey}.body`, side, manual,
})

export const WELCOME_KEY = 'welcome_v1'

export const TOURS = {
  fleet_v1: {
    sources: ['Fleet.jsx', 'App.jsx'],
    steps: [
      step('fleet_v1.what', { anchor: 'fleet-head', side: 'bottom' }),
      step('fleet_v1.kpis', { anchor: 'fleet-kpis', side: 'bottom' }),
      step('fleet_v1.delivered', { anchor: 'fleet-delivered', side: 'top' }),
      step('fleet_v1.nav', { anchor: 'nav-sections', side: 'right' }),
      step('fleet_v1.help', { anchor: 'nav-help', side: 'right' }),
      step('fleet_v1.manual', { manual: 'what-this-console-is' }),
    ],
  },
  results_v1: {
    sources: ['Results.jsx'],
    steps: [
      step('results_v1.levels', { anchor: 'results-levels', side: 'bottom' }),
      step('results_v1.filter', { anchor: 'results-filter', side: 'bottom' }),
      step('results_v1.card', { anchor: 'results-card', side: 'right' }),
      step('results_v1.warn'),
      step('results_v1.manual', { manual: 'reading-a-result' }),
    ],
  },
  result_v1: {
    sources: ['Results.jsx', 'Benchmark.jsx', 'Research.jsx'],
    steps: [
      step('result_v1.question', { anchor: 'result-question', side: 'bottom' }),
      step('result_v1.answer', { anchor: 'result-answer', side: 'bottom' }),
      step('result_v1.picture', { anchor: 'result-picture', side: 'top' }),
      step('result_v1.evidence', { anchor: 'result-evidence', side: 'top' }),
      step('result_v1.registered', { anchor: 'result-registered', side: 'top' }),
      step('result_v1.candidates', { anchor: 'result-candidates', side: 'top' }),
      step('result_v1.deliverables', { anchor: 'result-deliverables', side: 'top' }),
      step('result_v1.review', { anchor: 'result-review', side: 'top' }),
      step('result_v1.ledger', { anchor: 'result-ledger', side: 'top' }),
      step('result_v1.manual', { manual: 'reading-a-result' }),
    ],
  },
  campaign_v1: {
    sources: ['Campaign.jsx', 'Benchmark.jsx'],
    steps: [
      step('campaign_v1.intro'),
      step('campaign_v1.kpis', { anchor: 'run-kpis', side: 'bottom' }),
      step('campaign_v1.evidence', { anchor: 'result-evidence', side: 'top' }),
      step('campaign_v1.journal', { anchor: 'run-journal', side: 'top' }),
      step('campaign_v1.feed', { anchor: 'run-feed', side: 'top' }),
      step('campaign_v1.tabs', { anchor: 'run-tabs', side: 'bottom' }),
      step('campaign_v1.gaps'),
      step('campaign_v1.manual', { manual: 'what-you-can-control' }),
    ],
  },
}
