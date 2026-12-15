// Reads a campaign's own benchmark. Every open-research campaign designs its metric, so nothing here knows a
// metric by name: structure is detected from naming patterns (method / baseline pairs, deltas, intervals,
// p-values, sample sizes) and every statement is limited to what the numbers support. Pure functions, no React.

const METHOD = new Set(['method', 'cand', 'candidate'])
const BASE = new Set(['baseline', 'base'])
const EFFECT = new Set(['delta', 'diff', 'gain', 'margin', 'lift', 'skill'])
const LO = { low: 'high', lo: 'hi', lower: 'upper', lb: 'ub', p05: 'p95', q05: 'q95', p025: 'p975', q025: 'q975', min: 'max' }
const CI_NOISE = new Set(['ci', 'ci95', 'ci90', '95', '90', 'boot', 'bootstrap', 'interval'])
const UNCERTAINTY = new Set(['ci', 'ci95', 'ci90', 'se', 'sd', 'ub', 'lb', 'upper95', 'lower95', 'stderr', 'std'])
const TEST = new Set(['p', 'pvalue', 'z', 't', 'stat', 'null', 'perm', 'threshold', 'required', 'tol', 'dm'])
const COUNT = new Set(['n', 'pool', 'size', 'draws', 'count', 'hits', 'rows', 'b'])
const FRACTION = new Set(['frac', 'fraction', 'coverage', 'rate', 'recall', 'fpr', 'fdr', 'valid', 'missing', 'violation', 'violations', 'precision'])
const ACRONYM = { auroc: 'AUROC', auprc: 'AUPRC', auc: 'AUC', ap: 'AP', rmse: 'RMSE', mse: 'MSE', mae: 'MAE', r2: 'R²', ci: 'CI', ci95: '95% CI', se: 'SE', sd: 'SD', fpr: 'FPR', fdr: 'FDR', cn: 'CN', bh: 'BH', n: 'N', p: 'p', pvalue: 'p-value', dauroc: 'ΔAUROC', loo: 'LOO' }

export const tokens = (k) => String(k).toLowerCase().split(/[_\s]+/).filter(Boolean)
const same = (a, b) => a.length === b.length && a.every((x, i) => x === b[i])
const near = (a, b) => Math.abs(a - b) <= 1e-6 * Math.max(1, Math.abs(a), Math.abs(b))
const isPercentile = (t) => /^[pq]\d+$/.test(t)
const isP = (k) => { const t = tokens(k); return t.includes('pvalue') || (t.includes('p') && !t.some(isPercentile)) }
const hasEffect = (k) => tokens(k).some((t) => EFFECT.has(t)) || /^d(auroc|auprc|auc|ap|r2|rmse|mse|mae)$/.test(String(k).toLowerCase())

/** `top20_hits_method` → "Top-20 hits · method". The raw key stays available to the caller for a title. */
export function humanize(key) {
  const role = [], rest = []
  for (const t of tokens(key)) (METHOD.has(t) ? role.push('method') : BASE.has(t) ? role.push('baseline') : rest.push(t))
  const words = rest.map((t) => ACRONYM[t] || (/^top(\d+)$/.test(t) ? `top-${t.slice(3)}` : t)).join(' ').replace(/^delta\b/, 'Δ')
  const text = words.replace(/^[a-z]/, (x) => x.toUpperCase())
  return (text || key) + (role.length ? ' · ' + role.join(' / ') : '')
}

/** Integers as integers, p-values to two significant figures, everything else to three or four. */
export function fmtMetric(v, key) {
  if (v == null || !Number.isFinite(v)) return '—'
  if (key && isP(key)) return v === 0 ? '0' : v < 0.001 ? '<0.001' : String(Number(v.toPrecision(2)))
  if (Number.isInteger(v)) return v.toLocaleString('en-US')
  const a = Math.abs(v)
  if (a >= 1000) return v.toLocaleString('en-US', { maximumFractionDigits: 0 })
  if (a >= 100) return v.toFixed(1)
  if (a >= 0.01) return v.toFixed(3)
  return String(Number(v.toPrecision(2)))
}
const sign = (v, key) => (v > 0 ? '+' : v < 0 ? '−' : '') + fmtMetric(Math.abs(v), key)

/** Method / baseline pairs: `<x>_method` + `<x>_baseline`, `method_<x>` + `baseline_<x>`, or `<x>` + `baseline_<x>`. */
function findPairs(h) {
  const by = {}
  for (const k of Object.keys(h)) {
    const t = tokens(k), m = t.filter((x) => METHOD.has(x)).length, b = t.filter((x) => BASE.has(x)).length
    if (m + b !== 1) continue
    const stem = t.filter((x) => !METHOD.has(x) && !BASE.has(x)).join('_')
    ;(by[stem] ||= {})[m ? 'm' : 'b'] = k
  }
  const pairs = []
  for (const [stem, p] of Object.entries(by)) {
    const m = p.m || (p.b && stem && Object.keys(h).find((k) => same(tokens(k), tokens(stem))))
    if (m && p.b) pairs.push({ stem, mKey: m, bKey: p.b, m: h[m], b: h[p.b] })
  }
  return pairs
}

/** Lower / upper key pairs (`…_ci_low` + `…_ci_high`, `ci_lo` + `ci_hi`, `…_p05` + `…_p95`), with what they are an interval of. */
function findIntervals(h) {
  const out = []
  for (const k of Object.keys(h)) {
    const t = tokens(k)
    const i = t.findIndex((x) => LO[x])
    if (i < 0) continue
    const hiKey = Object.keys(h).find((k2) => { const t2 = tokens(k2); return t2.length === t.length && t2.every((x, j) => (j === i ? x === LO[t[i]] : x === t[j])) })
    if (!hiKey || !(h[hiKey] - h[k] > 1e-6 * Math.max(1, Math.abs(h[k]), Math.abs(h[hiKey])))) continue // a zero-width interval says nothing
    if (t[i] === 'min' && !t.some((x) => CI_NOISE.has(x))) continue // a plain min / max is a range, not an interval
    const level = t.some((x) => x === 'ci95' || x === '95') || t[i] === 'p025' || t[i] === 'q025' ? '95% ' : t[i] === 'p05' || t[i] === 'q05' || t.includes('ci90') ? '90% ' : ''
    out.push({ loKey: k, hiKey, lo: h[k], hi: h[hiKey], level, of: t.filter((x, j) => j !== i && !CI_NOISE.has(x)) })
  }
  return out
}

/**
 * Everything the panel and the sentence need, derived from `benchmark` (detail) or `headline` (list payload).
 * `label` is the campaign's metric label, used only when no reported key equals the score.
 */
export function analyse(bm, { label = 'score', verdict } = {}) {
  const h = bm?.heldout || {}, hb = bm?.heldoutBaseline || {}
  const keys = Object.keys(h)
  const score = bm?.score, baseline = bm?.baseline
  const higher = !/^min/i.test(bm?.direction || '')
  const pairs = findPairs(h), intervals = findIntervals(h)

  // Primary metric: the reported key whose value is the score; a delta-like name wins a tie.
  const hits = score == null ? [] : keys.filter((k) => near(h[k], score))
  const pKey = hits.find(hasEffect) || hits.find((k) => !tokens(k).some((t) => BASE.has(t))) || hits[0] || null
  const primary = { key: pKey, label: pKey || label, value: pKey ? h[pKey] : score ?? null }
  const isDelta = pKey ? hasEffect(pKey) : baseline === 0

  // The pair the primary speaks about: same stem, else the pair whose difference is the primary value.
  let pair = null
  if (pKey) {
    const stem = tokens(pKey).filter((t) => !EFFECT.has(t)).join('_').replace(/^d(?=auroc|auprc|auc|ap|r2|rmse|mse|mae)/, '')
    pair = pairs.find((p) => p.mKey === pKey) || (isDelta && pairs.find((p) => p.stem === stem && stem)) || (isDelta && primary.value !== 0 && pairs.find((p) => near(p.m - p.b, primary.value))) || null
  }
  if (!pair && !isDelta && primary.value != null) {
    if (pKey && hb[pKey] != null) pair = { stem: pKey, mKey: pKey, bKey: pKey, m: h[pKey], b: hb[pKey], fromBaselineRun: true }
    else if (baseline != null && baseline !== 0) pair = { stem: primary.label, mKey: pKey, bKey: null, m: primary.value, b: baseline, fromScore: true }
  }

  // Interval: named after the primary, else an unnamed / "score" interval that contains it, else one on an effect that has its own key.
  const pt = pKey ? tokens(pKey) : []
  const inside = (iv, v) => v != null && iv.lo - 1e-9 <= v && v <= iv.hi + 1e-9
  let ci = (pKey && intervals.find((iv) => same(iv.of, pt))) || intervals.find((iv) => (iv.of.length === 0 || same(iv.of, ['score'])) && inside(iv, primary.value)) || null
  let ciOf = ci ? primary : null
  if (!ci) {
    for (const iv of intervals) {
      if (!iv.of.some((t) => EFFECT.has(t))) continue
      const k = keys.find((x) => hasEffect(x) && iv.of.every((t) => tokens(x).includes(t)) && inside(iv, h[x]) && !LO[tokens(x).pop()] && !Object.values(LO).includes(tokens(x).pop()))
      ci = iv; ciOf = { key: k || null, label: k || iv.of.join('_'), value: k ? h[k] : null, effect: true }
      break
    }
  }
  const half = !ci && isDelta && keys.find((k) => /^half_width/.test(k))
  if (half && primary.value != null) { ci = { loKey: half, hiKey: half, lo: primary.value - h[half], hi: primary.value + h[half], level: /95/.test(half) ? '95% ' : '', fromHalfWidth: true }; ciOf = primary }
  const ciIsEffect = Boolean(ci && (ciOf === primary ? isDelta : ciOf.effect))
  const eps = ci ? 1e-9 * Math.max(1, Math.abs(ci.lo), Math.abs(ci.hi)) : 0
  // An interval rebuilt from a half-width is rounded twice, so no claim about zero is made from it.
  const zero = !ci || !ciIsEffect || ci.fromHalfWidth ? null : ci.lo < -eps && ci.hi > eps ? 'includes' : ci.lo > eps || ci.hi < -eps ? 'excludes' : 'touches'

  const upper = !ci && keys.find((k) => /(^|_)(upper_bound|ub|upper95)(_|$)/.test(k) && (!pKey || tokens(k).filter((t) => pt.includes(t)).length === pt.length || !tokens(k).some((t) => pt.includes(t))))
  const se = !ci && pKey && keys.find((k) => { const t = tokens(k); return t.includes('se') && pt.every((x) => t.includes(x)) && t.length <= pt.length + 2 })

  // p-value: one that names the primary, else a general one; never a "worse" tail.
  const ps = keys.filter((k) => isP(k) && !tokens(k).includes('worse'))
  const named = ps.filter((k) => pt.length && pt.every((t) => tokens(k).includes(t)))
  const oneSided = (k) => /1sided|one_sided|better/.test(k)
  const pk = named.find(oneSided) || named[0] || ps.find(oneSided) || ps[0] || null

  // Sample size: the most telling n_* key.
  const order = ['n_pairs', 'n_scored', 'n_eval', 'n_test', 'n_rows', 'n_claims', 'n_testable', 'n_valid', 'pool_n', 'pool_size', 'n_genes', 'n_lines', 'n_eval_lines', 'n_test_lines']
  const nk = order.find((k) => h[k] != null) || keys.find((k) => /^n_(pairs|rows|samples|items|obs|cases|examples|eval|test|scored)/.test(k) && h[k] > 0) || null
  const unit = nk ? ({ scored: 'scored rows', eval: 'evaluation rows', test: 'test rows', valid: 'valid claims', testable: 'testable claims', n: 'pool items', size: 'pool items' }[tokens(nk).pop()] || tokens(nk).slice(1).join(' ')) : ''

  return {
    primary, isDelta, higher, pair, pairs, ci, ciOf, zero, intervals,
    upper: upper ? { key: upper, value: h[upper] } : null, se: se ? { key: se, value: h[se] } : null,
    p: pk ? { key: pk, value: h[pk], oneSided: oneSided(pk) } : null, n: nk ? { key: nk, value: h[nk], unit } : null,
    verdict: verdict === undefined ? bm?.verdict ?? null : verdict, empty: !keys.length && score == null,
  }
}

const VERDICT_CLAUSE = {
  better: 'registered verdict: better than the baseline',
  no_evidence: 'registered verdict: no evidence the method is better',
  worse: 'registered verdict: worse than the baseline',
  not_tested: 'the registered test was not run',
}

const pText = (p) => { const t = fmtMetric(p.value, p.key); return t.startsWith('<') ? '< ' + t.slice(1) : '= ' + t }

/** One plain sentence for a reader who has never seen the run. Says only what was detected. */
export function sentence(a) {
  if (a.empty || a.primary.value == null) return 'No held-out result was reported for this run.'
  const { primary: p, pair, ci, ciOf, n } = a
  const on = n ? ` on ${fmtMetric(n.value)} ${n.unit}` : ''
  let s
  if (a.isDelta) {
    s = `Held-out result: ${p.label} ${sign(p.value, p.key)}`
    if (pair) s += ` (method ${fmtMetric(pair.m)} vs baseline ${fmtMetric(pair.b)}${on})`
    else s += `${on} — the metric is already a difference from the baseline`
  } else if (pair) {
    s = `Held-out result: ${p.label} ${fmtMetric(pair.m)} vs baseline ${fmtMetric(pair.b)}${on}; ${a.higher ? 'higher' : 'lower'} is better`
  } else {
    s = `Held-out result: ${p.label} ${fmtMetric(p.value, p.key)}${on}; ${a.higher ? 'higher' : 'lower'} is better, and no baseline value was reported`
  }
  s += '.'
  if (ci) {
    const what = ciOf === p ? '' : ` for ${ciOf.label}`
    const range = a.zero ? `${sign(ci.lo)} to ${sign(ci.hi)}` : `${fmtMetric(ci.lo)} to ${fmtMetric(ci.hi)}`
    if (ci.fromHalfWidth) s += ` ${ci.level}half-width ±${fmtMetric((ci.hi - ci.lo) / 2)}`
    else s += ` ${ci.level ? ci.level.trim() + ' interval' : 'Reported interval'}${what} ${range}`
    if (a.zero === 'includes') s += ' includes zero'
    else if (a.zero === 'excludes') s += ' excludes zero'
    else if (a.zero === 'touches') s += ' ends at zero'
    else if (pair && !a.isDelta) s += ci.lo > pair.b ? ` lies above the baseline ${fmtMetric(pair.b)}` : ci.hi < pair.b ? ` lies below the baseline ${fmtMetric(pair.b)}` : ` contains the baseline ${fmtMetric(pair.b)}`
    s += '.'
  } else if (a.upper) s += ` Reported upper bound ${sign(a.upper.value)} (${a.upper.key}); no two-sided interval was reported.`
  else if (a.se) s += ` Standard error ${fmtMetric(a.se.value)}; no interval was reported.`
  if (a.p) s += ` ${a.p.oneSided ? 'One-sided p' : 'p'} ${pText(a.p)} (${a.p.key}).`
  s += ' → ' + (VERDICT_CLAUSE[a.verdict] || 'no registered verdict: the run predates registered tests, so the numbers are descriptive') + '.'
  return s
}

/** The same finding in a few words, for cards and table rows. */
export function shortForm(a) {
  if (a.empty || a.primary.value == null) return null
  const p = a.primary
  let s = a.isDelta ? `${p.label} ${sign(p.value, p.key)}` : a.pair ? `${p.label} ${fmtMetric(a.pair.b)} → ${fmtMetric(a.pair.m)}` : `${p.label} ${fmtMetric(p.value, p.key)}`
  if (a.zero === 'includes') s += ' · interval includes 0'
  else if (a.zero === 'excludes') s += ' · interval excludes 0'
  else if (a.ci && a.ciOf === p && !a.isDelta) s += ` · interval ${fmtMetric(a.ci.lo)}–${fmtMetric(a.ci.hi)}`
  else if (a.p) s += ` · p ${pText(a.p)}`
  return s
}

/** Headline and supporting notes as separate pieces, for layouts that set them apart (cards, table cells). */
export function summary(a) {
  if (a.empty || a.primary.value == null) return null
  const p = a.primary, notes = []
  const head = a.isDelta ? `${p.label} ${sign(p.value, p.key)}` : a.pair ? `${p.label} ${fmtMetric(a.pair.b)} → ${fmtMetric(a.pair.m)}` : `${p.label} ${fmtMetric(p.value, p.key)}`
  if (a.zero) notes.push(`interval ${a.zero === 'touches' ? 'ends at' : a.zero} 0`)
  else if (a.ci && !a.ci.fromHalfWidth && a.ciOf === p) notes.push(`interval ${fmtMetric(a.ci.lo)}–${fmtMetric(a.ci.hi)}`)
  if (a.isDelta && a.pair) notes.push(`method ${fmtMetric(a.pair.m)} vs baseline ${fmtMetric(a.pair.b)}`)
  if (a.p) notes.push(`p ${pText(a.p)}`)
  if (a.n) notes.push(`${fmtMetric(a.n.value)} ${a.n.unit}`)
  return { head, label: p.label, value: head.slice(p.label.length + 1), notes }
}

/** Sort every reported key into one group, by naming pattern. Order of the tests is the order of precedence. */
export function groups(bm, a) {
  const h = bm?.heldout || {}, hb = bm?.heldoutBaseline || {}
  const inPair = new Set(a.pairs.flatMap((p) => [p.mKey, p.bKey]))
  const inCi = new Set(a.intervals.flatMap((i) => [i.loKey, i.hiKey]))
  const g = { pairs: [], effect: [], tests: [], counts: [], fractions: [], other: [] }
  for (const k of Object.keys(h)) {
    if (inPair.has(k)) continue
    const t = tokens(k), row = { key: k, label: humanize(k), value: h[k], base: hb[k] }
    if (isP(k) || t.some((x) => TEST.has(x)) || /_stat$|^t_/.test(k)) g.tests.push(row)
    else if (inCi.has(k) || hasEffect(k) || t.some((x) => UNCERTAINTY.has(x)) || /half_width|upper_bound/.test(k)) g.effect.push(row)
    else if (t[0] === 'n' || t[t.length - 1] === 'n' || t.some((x) => COUNT.has(x)) || /^top\d+/.test(t[0])) g.counts.push(row)
    else if (t.some((x) => FRACTION.has(x))) g.fractions.push(row)
    else g.other.push(row)
  }
  g.pairs = a.pairs.map((p) => ({ key: p.stem, label: humanize(p.stem), mKey: p.mKey, bKey: p.bKey, m: p.m, b: p.b }))
  return [
    ['pairs', 'Method against baseline', g.pairs], ['effect', 'Effect and uncertainty', g.effect], ['tests', 'Test statistics and p-values', g.tests],
    ['counts', 'Sample sizes and counts', g.counts], ['fractions', 'Coverage and fractions', g.fractions], ['other', 'Other reported numbers', g.other],
  ].filter(([, , rows]) => rows.length)
}

/** Numeric keys a measurements series can be plotted on: "score" first, then every key any measurement reported. */
export function seriesKeys(measurements = []) {
  const seen = new Set()
  measurements.forEach((m) => Object.keys(m.metrics || {}).forEach((k) => seen.add(k)))
  return ['score', ...[...seen].sort()]
}
export const valueOf = (m, key) => (key === 'score' ? m.score : m.metrics?.[key]) ?? null
