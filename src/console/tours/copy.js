// Every word of the onboarding. The console is English-only. Tours define structure only (registry.js); the copy
// lives here, keyed by language, so adding a translation later is one more entry in COPY and LANGS.
// Style: a short noun-phrase title, then one or two plain sentences in the second person. Say what is not wired.

export const LANGS = ['en']

export const COPY = {
  en: {
    ui: {
      next: 'Next', back: 'Back', done: 'Done', skip: 'Skip tour', progress: '{{current}} of {{total}}',
      takeTour: 'Take a tour', openManual: 'Open the manual', manualLink: 'Manual',
      help: 'Help', tourThisPage: 'Tour this page', noTourHere: 'No tour for this page', userManual: 'User manual',
      replayWelcome: 'Replay welcome',
      welcomeTitle: 'Welcome to the AutoResearch console',
      welcomeBody: 'This console shows research campaigns run by AI agents: the question each one was asked, the evidence it gathered, and the answer its own registered test gave. Every result is shown with the checks that were made on it, so you can judge how far to trust it.',
      welcomeDemo: 'You are looking at a read-only snapshot of real runs. Nothing here is live and nothing you click changes anything.',
      welcomeTour: 'Take the 1-minute tour', welcomeManual: 'Read the manual', welcomeLater: 'Not now',
    },
    fleet_v1: {
      what: { title: 'Campaigns', body: 'A campaign is one question asked of one set of materials, with a budget and a clock. Agents design how the answer will be tested, then do the research.' },
      kpis: { title: 'The lab at a glance', body: 'How many campaigns are running, how many attempts have been settled, how many results were delivered, and what was spent this month.' },
      delivered: { title: 'Delivered campaigns', body: 'Each row is a finished campaign. Read the result line first, then the verdict beside it: the verdict is the answer of the test that was registered before the data was seen. Click a row to open the result.' },
      nav: { title: 'Other sections', body: 'Results lists every delivered answer. Usage shows spend and the list of gaps with the research backend. Access shows people, roles and tokens.' },
      help: { title: 'Help', body: 'Open Help for a tour of the page you are on and the user manual.' },
      manual: { title: 'Where to go next', body: 'Open any delivered campaign to see how a result is laid out. The manual explains each part in a few minutes.' },
    },
    results_v1: {
      levels: { title: 'Three levels of evidence', body: 'Screening and promoted numbers are scores on public data and only guide the search. Verified is the one measurement on held-out data, and the only one reported.' },
      filter: { title: 'Filter by verdict', body: 'Show only the results whose registered test said better, no evidence, worse or not tested. Runs made before verdicts existed are listed as having no registered verdict.' },
      card: { title: 'Reading a card', body: 'Top: the campaign and its verdict. Middle: the metric the campaign chose and its held-out value against the baseline. Below: the interval, p-value or sample size when the run reported them.' },
      warn: { title: 'A number is not a verdict', body: 'A positive number without a "better" verdict is not a success. Open the card to see the interval and what the referee said.' },
      manual: { title: 'More in the manual', body: 'The manual has a page on reading a result and one on each verdict.' },
    },
    result_v1: {
      question: { title: 'The question', body: 'This is what the round was asked, in the words given to the agents. Everything below should be read against it.' },
      answer: { title: 'The answer', body: 'One sentence built from the numbers the run reported, and the verdict of its registered test: better, no evidence, worse, not tested, or no registered verdict. A positive number without a verdict is not a success.' },
      picture: { title: 'Method against baseline', body: 'The two dots are the method and the baseline on held-out data. When an interval was reported it is drawn against zero: if it crosses zero, the data do not separate the two.' },
      evidence: { title: 'Evidence over time', body: 'Every measurement at the moment it was taken. Press Replay to watch the run unfold, drag the slider to any time, and use Plot to chart any other number the run reported.' },
      registered: { title: 'Registered before the data was seen', body: 'The metric and decision rule the agents froze before research began. The frozen protocol below gives its hash and the time of the freeze.' },
      candidates: { title: 'Candidates', body: 'Candidates are attempts: pipelines scored on public data. One was selected and measured once on held-out data. Claims are different: they are in the hypothesis ledger.' },
      review: { title: "The referee's review", body: 'A referee agent read the paper before delivery and listed problems; the writer answered. Problems still open at delivery are flagged here, so read the paper with them in mind.' },
      ledger: { title: 'Hypothesis ledger', body: 'The scientific claims the agents registered, each marked supported, refuted or still proposed, with a second agent\'s check where one was made.' },
      deliverables: { title: 'Paper and pipeline', body: 'The paper the agents wrote and the pipeline of the selected candidate as a diff. Figures and other files are listed by name only: they are not uploaded yet.' },
      manual: { title: 'Read more', body: 'The manual explains how to read a result, what each verdict means and what the review can and cannot tell you.' },
    },
    campaign_v1: {
      intro: { title: 'The run view', body: 'This page shows how a campaign went, not only how it ended. For a delivered run it is a record you can replay.' },
      kpis: { title: 'Spend, clock and candidates', body: 'What the run spent against its cap, how long it took, and how many candidates it produced. During a replay the candidate count follows the clock.' },
      evidence: { title: 'Replay', body: 'The replay clock drives the whole page: the chart, the journal, the feed and the candidates board all show the run as it stood at that time.' },
      journal: { title: 'Run journal', body: 'The latest event and the candidates most recently settled or in flight at the chosen time.' },
      feed: { title: 'Feed', body: 'Messages from the agents and the runtime, newest first. Use the filters to see only verdicts or only agent messages.' },
      tabs: { title: 'Candidates, record, spend', body: 'Candidates is the board of attempts. Research record holds the review, the ledger, the protocol and the agents. Spend and compute shows cost by role and what ran the experiments.' },
      gaps: { title: 'What is not wired yet', body: 'Pause, resume, steer, finalize and raise cap are queued by the console but the research backend does not read them yet. Anything marked "gap" is a feature the backend does not feed or obey; Usage lists them all.' },
      manual: { title: 'Read more', body: 'The manual covers the campaign lifecycle and what you can and cannot control today.' },
    },
  },
}

/** Look a key up in one language; English is the fallback so a missing translation never shows a raw key. */
export function t(lang, key, vars) {
  const get = (l) => key.split('.').reduce((o, k) => (o == null ? o : o[k]), COPY[l])
  let s = get(lang) ?? get('en') ?? key
  if (vars) for (const [k, v] of Object.entries(vars)) s = s.replace(`{{${k}}}`, v)
  return s
}
