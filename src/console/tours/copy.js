// Every word of the onboarding, in English and Simplified Chinese. Tours define structure only (registry.js);
// the copy lives here so a translation is one file. tests/onboarding.test.js fails if a key exists in one language only.
// Style: a short noun-phrase title, then one or two plain sentences in the second person. Say what is not wired.

export const LANGS = ['en', 'zh-CN']

export const COPY = {
  en: {
    ui: {
      next: 'Next', back: 'Back', done: 'Done', skip: 'Skip tour', progress: '{{current}} of {{total}}',
      takeTour: 'Take a tour', openManual: 'Open the manual', manualLink: 'Manual',
      help: 'Help', tourThisPage: 'Tour this page', noTourHere: 'No tour for this page', userManual: 'User manual', language: 'Language',
      replayWelcome: 'Replay welcome', langNote: 'Only the tours and the manual are translated; the rest of the console is in English.',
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
      help: { title: 'Help', body: 'Open Help for a tour of the page you are on, the user manual, and the language of the tours and manual.', },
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
  'zh-CN': {
    ui: {
      next: '下一步', back: '上一步', done: '完成', skip: '跳过引导', progress: '第 {{current}} 步，共 {{total}} 步',
      takeTour: '使用引导', openManual: '打开使用手册', manualLink: '手册',
      help: '帮助', tourThisPage: '本页引导', noTourHere: '本页没有引导', userManual: '使用手册', language: '语言',
      replayWelcome: '重看欢迎页', langNote: '目前只有引导和手册有中文，控制台其余部分为英文。',
      welcomeTitle: '欢迎使用 AutoResearch 控制台',
      welcomeBody: '这个控制台展示由 AI 智能体执行的研究活动：每一轮被问了什么问题、收集到了哪些证据，以及它事先登记的检验给出了什么答案。每个结果都附带对它做过的核查，方便你判断可以信到什么程度。',
      welcomeDemo: '你看到的是真实运行的只读快照。这里没有任何内容在实时更新，你的任何点击都不会改变数据。',
      welcomeTour: '花 1 分钟看引导', welcomeManual: '阅读使用手册', welcomeLater: '暂时不用',
    },
    fleet_v1: {
      what: { title: '研究活动', body: '一次研究活动（campaign）是针对一组材料提出的一个问题，带有预算和时限。智能体先设计如何检验答案，然后开展研究。' },
      kpis: { title: '实验室概览', body: '正在运行的活动数、已有结论的尝试数、已交付的结果数，以及本月花费。' },
      delivered: { title: '已交付的活动', body: '每一行是一次已完成的活动。先看结果那一栏，再看旁边的结论（verdict）：结论是在看到数据之前登记的那个检验给出的答案。点击某一行可打开结果页。' },
      nav: { title: '其他栏目', body: 'Results 列出所有已交付的答案；Usage 显示花费以及与研究后端之间的缺口清单；Access 显示人员、角色和令牌。' },
      help: { title: '帮助', body: '在"帮助"里可以打开当前页面的引导、使用手册，并切换引导和手册的语言。' },
      manual: { title: '接下来看什么', body: '打开任意一个已交付的活动，看看结果页是怎么组织的。手册用几分钟讲清每个部分。' },
    },
    results_v1: {
      levels: { title: '三个证据等级', body: 'screening 和 promoted 是在公开数据上的得分，只用来指导搜索。verified 是在留出数据上的那一次测量，也是唯一对外报告的数字。' },
      filter: { title: '按结论筛选', body: '只显示登记检验判为更好、无证据、更差或未检验的结果。结论机制出现之前的运行会归入"无登记结论"。' },
      card: { title: '怎么读一张卡片', body: '上方：活动名称和结论。中间：这次活动自己选定的指标，以及它在留出数据上相对基线的数值。下方：运行报告过的区间、p 值或样本量。' },
      warn: { title: '数字不等于结论', body: '一个正数如果没有"更好"的结论，就不算成功。打开卡片看区间，以及审稿人说了什么。' },
      manual: { title: '手册里有更多', body: '手册有一页讲如何阅读结果，并对每种结论各有说明。' },
    },
    result_v1: {
      question: { title: '研究问题', body: '这是这一轮被问到的问题，原文就是交给智能体的那段话。下面的一切都应该对照它来读。' },
      answer: { title: '答案', body: '一句由运行报告的数字拼成的话，加上登记检验的结论：更好、无证据、更差、未检验，或无登记结论。没有结论支持的正数不算成功。' },
      picture: { title: '方法与基线', body: '两个点分别是方法和基线在留出数据上的数值。如果报告了区间，会画在零线旁边：区间跨过零，说明数据分不出两者的高下。' },
      evidence: { title: '证据的时间线', body: '每一次测量都画在它发生的时刻。点 Replay 回放整个过程，拖动滑块到任意时间，用 Plot 改画运行报告过的任何其他数字。' },
      registered: { title: '看到数据之前登记了什么', body: '智能体在研究开始前冻结的指标和判定规则。下方的冻结协议给出它的哈希值和冻结时间。' },
      candidates: { title: '候选方案', body: '候选方案（candidate）是一次次尝试：在公开数据上打分的流程。其中一个被选中，在留出数据上只测量一次。科学论断（claim）是另一回事，记在假设账本里。' },
      review: { title: '审稿意见', body: '交付之前，一个审稿智能体读了论文并列出问题，写作者逐条答复。交付时仍未解决的问题会在这里标出，读论文时请带着它们。' },
      ledger: { title: '假设账本', body: '智能体登记的科学论断，每条标明已支持、已否定或仍待检验；如果有第二个智能体复核，也会显示复核结果。' },
      deliverables: { title: '论文与流程', body: '智能体写的论文，以及被选中候选方案的流程差异（diff）。图和其他文件目前只列出文件名，文件本身尚未上传。' },
      manual: { title: '延伸阅读', body: '手册说明如何阅读结果、每种结论的含义，以及审稿能告诉你什么、不能告诉你什么。' },
    },
    campaign_v1: {
      intro: { title: '运行视图', body: '这一页展示一次活动是怎么进行的，而不只是它如何结束。对已交付的运行，它是一份可以回放的记录。' },
      kpis: { title: '花费、时间和候选方案', body: '这次运行相对上限花了多少、用了多长时间、产生了多少个候选方案。回放时，候选方案的数量会跟着时钟变化。' },
      evidence: { title: '回放', body: '回放时钟驱动整个页面：图表、日志、消息流和候选方案看板都显示运行在那个时刻的状态。' },
      journal: { title: '运行日志', body: '所选时刻的最新事件，以及最近有结论或正在进行的候选方案。' },
      feed: { title: '消息流', body: '来自智能体和运行时的消息，最新的在最上面。可以用筛选只看结论或只看智能体的消息。' },
      tabs: { title: '候选方案、研究记录、花费', body: 'Candidates 是尝试的看板；Research record 里有审稿、假设账本、协议和智能体名单；Spend and compute 显示各角色的花费和执行实验的后端。' },
      gaps: { title: '哪些还没有接通', body: '暂停、恢复、引导、收尾和提高上限这些操作会被控制台排队，但研究后端目前还不读取它们。凡是标着"gap"的地方，都是后端尚未提供数据或尚未执行的功能；Usage 页列出了全部缺口。' },
      manual: { title: '延伸阅读', body: '手册介绍了活动的生命周期，以及你现在能控制什么、不能控制什么。' },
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
