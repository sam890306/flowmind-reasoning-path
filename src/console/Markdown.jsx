// Readable text from agent-written sources. Everything here builds React elements from plain strings: the content
// is untrusted, so no HTML is ever injected and a tag in the source is shown as the characters it is.
//   <Prose>     short agent texts (review items, ledger statements, …): paragraphs on blank lines, lists kept as lists
//   <Markdown>  the delivered paper / report: headings, lists, tables, code, quotes, rules
//   <Tex>       a formula ($…$, \(…\), $$…$$, \[…\], ```math), rendered by KaTeX
import { useEffect, useMemo, useState } from 'react'

/* ---------- TeX: rendered by KaTeX, loaded on first use ---------- */
let katexLib = null, katexLoading = null
function useKatex() {
  const [k, setK] = useState(katexLib)
  useEffect(() => {
    if (katexLib) { setK(katexLib); return }
    let on = true
    katexLoading ||= import('./katex').then((m) => { katexLib = m.default })
    katexLoading.then(() => on && setK(katexLib), () => {})
    return () => { on = false }
  }, [])
  return k
}

/**
 * One formula. KaTeX's own output is the only HTML this console injects: the source is untrusted, so it runs with
 * trust off, bounded macro expansion and size, and never throws. Until KaTeX has loaded, or if it cannot render,
 * the source is shown as muted monospace text.
 */
export function Tex({ src, display }) {
  const k = useKatex()
  const html = useMemo(() => {
    if (!k) return null
    try {
      return k.renderToString(src, { displayMode: Boolean(display), throwOnError: false, errorColor: 'currentColor', trust: false, strict: 'ignore', maxExpand: 500, maxSize: 20, output: 'htmlAndMathml' })
    } catch { return null }
  }, [k, src, display])
  if (html == null) return <code className={`tex-src${display ? ' tex-block' : ''}`}>{src}</code>
  return <span className={display ? 'tex-block' : 'tex'} dangerouslySetInnerHTML={{ __html: html }} />
}

/* ---------- inline: math and code first, then **bold**, *italic*, [text](url) as plain text, ![alt](src) as a note ---------- */
const OPEN = '\uE000', CLOSE = '\uE001'
const SLOT = /\uE000(\d+)\uE001/
const INLINE = /!\[([^\]]*)\]\([^)]*\)|\[([^\]]+)\]\(([^)]*)\)|\*\*([^*]+?)\*\*|__([^_]+?)__|(?<![\w*])\*([^*\s][^*]*?)\*(?![\w*])|(?<![\w_])_([^_\s][^_]*?)_(?![\w_])/g

/**
 * Lift code spans and formulas out of the text before any Markdown is read, so `_`, `*`, `^` and `\` inside a formula
 * are never taken for emphasis, and a `$` inside code is never taken for math. Each is replaced by a private-use
 * placeholder and put back as an element when the surrounding text is emitted.
 * Inline `$…$` must open and close on one line, with no space just inside either `$` and no digit after the closing
 * one, so "$164" and "$0.12 … $3" stay prose.
 */
function protect(text, key) {
  const t = String(text).replace(/[\uE000\uE001]/g, ''), slots = []
  let out = '', i = 0
  const put = (el) => { slots.push(el); out += OPEN + (slots.length - 1) + CLOSE }
  const math = (src, display) => put(<Tex key={`${key}m${slots.length}`} src={src.trim()} display={display} />)
  while (i < t.length) {
    const ch = t[i], next = t[i + 1]
    if (ch === '\\' && next === '$') { out += '$'; i += 2; continue }
    if (ch === '\\' && (next === '(' || next === '[')) {
      const j = t.indexOf(next === '(' ? '\\)' : '\\]', i + 2), nl = t.indexOf('\n', i)
      if (j > i + 2 && (next === '[' || nl < 0 || nl > j)) { math(t.slice(i + 2, j), next === '['); i = j + 2; continue }
    }
    if (ch === '`') {
      let r = 1
      while (t[i + r] === '`') r++
      const j = t.indexOf('`'.repeat(r), i + r)
      if (j > 0) { put(<code key={`${key}c${slots.length}`}>{t.slice(i + r, j).trim()}</code>); i = j + r; continue }
      out += t.slice(i, i + r); i += r; continue
    }
    if (ch === '$' && next === '$') {
      const j = t.indexOf('$$', i + 2)
      if (j > i + 2) { math(t.slice(i + 2, j), true); i = j + 2; continue }
      out += '$$'; i += 2; continue
    }
    if (ch === '$' && next && !/[\s$]/.test(next)) {
      let j = i + 1
      while (j < t.length && t[j] !== '\n' && !(t[j] === '$' && t[j - 1] !== '\\')) j++
      if (t[j] === '$' && j > i + 1 && !/\s/.test(t[j - 1]) && !/\d/.test(t[j + 1] || '')) { math(t.slice(i + 1, j), false); i = j + 1; continue }
    }
    out += ch; i++
  }
  return { s: out, slots }
}

const restore = (str, slots) => str.split(SLOT).map((part, i) => (i % 2 ? slots[Number(part)] : part)).filter((x) => x !== '')

// Set while one <Markdown> builds its elements (synchronously): href → URL to link to, or null to keep the text plain.
let linkFor = null

function spans(text, key, slots) {
  const out = []
  let last = 0, n = 0
  for (const m of text.matchAll(INLINE)) {
    if (m.index > last) out.push(...restore(text.slice(last, m.index), slots))
    const k = `${key}-${n++}`
    if (m[1] != null) out.push(<span key={k} className="md-fig">[figure: {m[1] || 'untitled'}]</span>)
    else if (m[2] != null) {
      // A link is plain text unless the caller vouches for it (the bundled manual does, for its own pages).
      const to = linkFor && linkFor(m[3])
      out.push(to ? <a key={k} href={to}>{spans(m[2], k, slots)}</a> : <span key={k}>{spans(m[2], k, slots)}</span>)
    }
    else if (m[4] != null || m[5] != null) out.push(<strong key={k}>{spans(m[4] ?? m[5], k, slots)}</strong>)
    else out.push(<em key={k}>{spans(m[6] ?? m[7], k, slots)}</em>)
    last = m.index + m[0].length
  }
  if (last < text.length) out.push(...restore(text.slice(last), slots))
  return out
}

export function inline(text, key = 'i') {
  const { s, slots } = protect(text, key)
  return spans(s, key, slots)
}

const UL = /^(\s*)[-*+•]\s+(.*)$/, OL = /^(\s*)(\d{1,3})[.)]\s+(.*)$/
const listItem = (line) => { const u = UL.exec(line); if (u) return { indent: u[1].length, ordered: false, text: u[2] }; const o = OL.exec(line); return o ? { indent: o[1].length, ordered: true, start: Number(o[2]), text: o[3] } : null }

/** Consecutive list lines → nested <ul>/<ol>. Continuation lines (indented, no marker) join the item above. */
function renderList(items, key) {
  const base = items[0].indent, Tag = items[0].ordered ? 'ol' : 'ul'
  const lis = []
  for (let i = 0; i < items.length;) {
    const it = items[i]
    let j = i + 1
    while (j < items.length && items[j].indent > base) j++
    lis.push(<li key={i}>{inline(it.text, `${key}-${i}`)}{j > i + 1 && renderList(items.slice(i + 1, j), `${key}-${i}n`)}</li>)
    i = j
  }
  return <Tag key={key} start={Tag === 'ol' && items[0].start > 1 ? items[0].start : undefined}>{lis}</Tag>
}

/** Short agent-written text as prose: blank lines separate paragraphs, list lines become lists, single line breaks are kept. */
export function Prose({ text, className = '' }) {
  const blocks = []
  let para = [], list = []
  const flush = () => {
    if (para.length) { blocks.push(<p key={blocks.length}>{inline(para.join('\n'), `p${blocks.length}`)}</p>); para = [] }
    if (list.length) { blocks.push(renderList(list, `l${blocks.length}`)); list = [] }
  }
  for (const raw of String(text ?? '').replace(/\r/g, '').split('\n')) {
    const line = raw.trimEnd(), it = listItem(line)
    if (!line.trim()) flush()
    else if (it) { if (para.length) flush(); list.push(it) }
    else if (list.length && /^\s{2,}/.test(line)) list[list.length - 1].text += ' ' + line.trim()
    else { if (list.length) flush(); para.push(line.trim()) }
  }
  flush()
  return <div className={`prose ${className}`}>{blocks}</div>
}

/* ---------- block Markdown ---------- */
const cells = (line) => line.trim().replace(/^\||\|$/g, '').split(/(?<!\\)\|/).map((c) => c.trim().replace(/\\\|/g, '|'))
const isRule = (line) => /^\s*\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)*\|?\s*$/.test(line) && line.includes('-')

/**
 * `link(href)` returns the URL an internal link should open, or null; without it every link is plain text.
 * `anchorId(text)` gives h2 / h3 headings an id, so a page can be linked to by heading.
 */
export default function Markdown({ text, link = null, anchorId = null }) {
  const outer = linkFor
  linkFor = link
  try { return markdownBlocks(text, link, anchorId) } finally { linkFor = outer }
}

function markdownBlocks(text, link, anchorId) {
  const lines = String(text ?? '').replace(/\r/g, '').split('\n')
  const out = []
  let i = 0
  const key = () => `b${out.length}`
  while (i < lines.length) {
    const line = lines[i]
    if (!line.trim()) { i++; continue }
    const fence = /^\s*(```+|~~~+)\s*([\w-]*)/.exec(line)
    if (fence) {
      const body = []
      i++
      while (i < lines.length && !lines[i].trim().startsWith(fence[1])) body.push(lines[i++])
      i++
      if (/^(math|latex|tex|katex)$/i.test(fence[2])) out.push(<div key={key()} className="tex-row"><Tex src={body.join('\n')} display /></div>)
      else out.push(<pre key={key()}><code>{body.join('\n')}</code></pre>)
      continue
    }
    // a display formula opened on its own line: runs to the closing delimiter, blank lines included
    const dm = /^\s*(\$\$|\\\[)/.exec(line)
    if (dm) {
      const close = dm[1] === '$$' ? '$$' : '\\]', first = line.slice(line.indexOf(dm[1]) + 2)
      const body = []
      let j = i, cur = first, found = false
      while (j < lines.length) {
        const at = cur.indexOf(close)
        if (at >= 0) { body.push(cur.slice(0, at)); found = cur.slice(at + 2).trim() === ''; break }
        body.push(cur)
        cur = lines[++j] ?? ''
        if (j - i > 60) break
      }
      if (found) { out.push(<div key={key()} className="tex-row"><Tex src={body.join('\n').trim()} display /></div>); i = j + 1; continue }
    }
    const h = /^\s{0,3}(#{1,6})\s+(.*?)\s*#*\s*$/.exec(line)
    if (h) { const Tag = `h${Math.min(4, h[1].length)}`; out.push(<Tag key={key()} id={anchorId && h[1].length > 1 && h[1].length < 4 ? anchorId(h[2]) : undefined}>{inline(h[2], key())}</Tag>); i++; continue }
    if (/^\s{0,3}([-*_])(\s*\1){2,}\s*$/.test(line)) { out.push(<hr key={key()} />); i++; continue }
    if (line.includes('|') && i + 1 < lines.length && isRule(lines[i + 1])) {
      const head = cells(line), rows = []
      i += 2
      while (i < lines.length && lines[i].includes('|') && lines[i].trim()) rows.push(cells(lines[i++]))
      const k = key()
      out.push(
        <div key={k} className="md-table">
          <table>
            <thead><tr>{head.map((c, j) => <th key={j}>{inline(c, `${k}h${j}`)}</th>)}</tr></thead>
            <tbody>{rows.map((r, a) => <tr key={a}>{head.map((_, j) => <td key={j}>{inline(r[j] ?? '', `${k}r${a}c${j}`)}</td>)}</tr>)}</tbody>
          </table>
        </div>)
      continue
    }
    if (/^\s{0,3}>/.test(line)) {
      const body = []
      while (i < lines.length && /^\s{0,3}>/.test(lines[i])) body.push(lines[i++].replace(/^\s{0,3}>\s?/, ''))
      out.push(<blockquote key={key()}><Markdown text={body.join('\n')} link={link} /></blockquote>)
      continue
    }
    if (listItem(line)) {
      const items = []
      while (i < lines.length) {
        const it = listItem(lines[i])
        if (it) items.push(it)
        else if (lines[i].trim() && /^\s{2,}/.test(lines[i]) && items.length) items[items.length - 1].text += ' ' + lines[i].trim()
        else if (!lines[i].trim() && i + 1 < lines.length && (listItem(lines[i + 1]) || /^\s{2,}\S/.test(lines[i + 1]))) { /* a blank line inside a loose list */ }
        else break
        i++
      }
      out.push(renderList(items, key()))
      continue
    }
    const para = []
    while (i < lines.length && lines[i].trim() && !/^\s{0,3}(#{1,6}\s|>|```|~~~)/.test(lines[i]) && !listItem(lines[i]) && !(lines[i].includes('|') && i + 1 < lines.length && isRule(lines[i + 1]))) para.push(lines[i++].trim())
    if (!para.length) para.push(lines[i++].trim()) // nothing above claimed the line: show it rather than stall
    out.push(<p key={key()}>{inline(para.join('\n'), key())}</p>)
  }
  return <>{out}</>
}
