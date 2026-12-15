// The user manual, in the app: Markdown pages bundled from docs/manual (one `<slug>.md` + `<slug>.zh-CN.md` pair per
// page, sections and order in meta.json). Routes: #manual, #manual/<slug>, #manual/<slug>/<heading>.
// Loaded as its own chunk the first time the manual is opened; works the same in the static demo build.
import { useEffect, useMemo, useState } from 'react'
import Markdown from './Markdown'
import { Icon } from './ui'
import { slugify, outline } from './manual/slug'
import { useOnboarding, LangSwitch } from './tours/onboarding'
import META from '../../docs/manual/meta.json'

const FILES = import.meta.glob('../../docs/manual/*.md', { query: '?raw', import: 'default', eager: true })
const PAGES = {}
for (const [file, text] of Object.entries(FILES)) {
  const m = /([^/]+?)(\.zh-CN)?\.md$/.exec(file)
  ;(PAGES[m[1]] ||= {})[m[2] ? 'zh-CN' : 'en'] = text
}
const ORDER = META.sections.flatMap((s) => s.pages)
const textOf = (slug, lang) => PAGES[slug]?.[lang] ?? PAGES[slug]?.en ?? ''
const plain = (md) => md.replace(/```[\s\S]*?```/g, ' ').replace(/[#*_`>|]|\]\([^)]*\)|\[/g, ' ').replace(/\s+/g, ' ')

const UI = {
  en: { manual: 'User manual', search: 'Search the manual', none: 'Nothing matches.', prev: 'Previous', next: 'Next', onPage: 'On this page', missing: 'This page does not exist.', results: 'results' },
  'zh-CN': { manual: '使用手册', search: '搜索手册', none: '没有匹配的内容。', prev: '上一页', next: '下一页', onPage: '本页内容', missing: '没有这个页面。', results: '条结果' },
}

export default function Manual({ route }) {
  const { lang } = useOnboarding()
  const [, rawSlug, rawAnchor] = route.split('/')
  const slug = rawSlug && PAGES[rawSlug] ? rawSlug : rawSlug ? null : ORDER[0]
  const anchor = rawAnchor ? decodeURIComponent(rawAnchor) : null
  const [query, setQuery] = useState('')
  const ui = UI[lang] || UI.en
  const index = useMemo(() => ORDER.map((s) => { const md = textOf(s, lang), o = outline(md); return { slug: s, title: o.title || s, headings: o.headings, text: plain(md) } }), [lang])
  const page = index.find((p) => p.slug === slug)
  const at = ORDER.indexOf(slug), prev = index[at - 1], next = at >= 0 ? index[at + 1] : null

  useEffect(() => {
    const el = anchor && document.getElementById(anchor)
    if (el) el.scrollIntoView({ block: 'start' }); else window.scrollTo(0, 0)
  }, [slug, anchor, lang])

  const terms = query.trim().toLowerCase().split(/\s+/).filter(Boolean)
  const hits = !terms.length ? null : index.flatMap((p) => {
    const hay = (p.title + ' ' + p.headings.map((h) => h.text).join(' ') + ' ' + p.text).toLowerCase()
    if (!terms.every((w) => hay.includes(w))) return []
    const head = p.headings.find((h) => terms.some((w) => h.text.toLowerCase().includes(w)))
    const i = p.text.toLowerCase().indexOf(terms[0])
    return [{ slug: p.slug, title: p.title, head, excerpt: i >= 0 ? p.text.slice(Math.max(0, i - 40), i + 90).trim() : '' }]
  })
  // The manual vouches for links to its own pages and headings; anything else stays plain text.
  const link = (href) => {
    if (/^[a-z]+:|^\//i.test(href) || /\.[a-z]{2,4}$/i.test(href)) return null
    const [p, h] = href.split('#')
    const to = p || slug
    return PAGES[to] ? `#manual/${to}${h ? '/' + encodeURIComponent(decodeURIComponent(h)) : ''}` : null
  }

  return (
    <div className="manual" lang={lang}>
      <nav className="manual-toc" aria-label={ui.manual}>
        <div className="manual-top"><b>{ui.manual}</b><LangSwitch /></div>
        <label className="manual-search"><Icon n="q" s={15} /><input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder={ui.search} aria-label={ui.search} /></label>
        {hits ? (
          <ul className="manual-hits" aria-live="polite">
            <li className="muted">{hits.length} {ui.results}</li>
            {hits.map((h) => <li key={h.slug}><a href={`#manual/${h.slug}${h.head ? '/' + encodeURIComponent(h.head.id) : ''}`} onClick={() => setQuery('')}><b>{h.title}</b>{h.head && <span>{h.head.text}</span>}{h.excerpt && <small>…{h.excerpt}…</small>}</a></li>)}
            {!hits.length && <li className="muted">{ui.none}</li>}
          </ul>
        ) : META.sections.map((s) => (
          <section key={s.id}>
            <h3>{s.title[lang] || s.title.en}</h3>
            <ul>{s.pages.map((p) => <li key={p}><a href={`#manual/${p}`} className={p === slug ? 'on' : ''} aria-current={p === slug ? 'page' : undefined}>{index.find((x) => x.slug === p)?.title || p}</a></li>)}</ul>
          </section>
        ))}
      </nav>
      <div className="manual-body">
        {page ? (
          <>
            <article className="md manual-page"><Markdown text={textOf(slug, lang)} link={link} anchorId={slugify} /></article>
            <nav className="manual-pn" aria-label="Pages">
              {prev ? <a href={`#manual/${prev.slug}`}><small>{ui.prev}</small><b>{prev.title}</b></a> : <span />}
              {next ? <a href={`#manual/${next.slug}`} className="next"><small>{ui.next}</small><b>{next.title}</b></a> : <span />}
            </nav>
          </>
        ) : <article className="md manual-page"><h1>{ui.manual}</h1><p>{ui.missing}</p><p><a href="#manual">{index[0].title}</a></p></article>}
      </div>
      {page && page.headings.filter((h) => h.level === 2).length > 1 && (
        <aside className="manual-on" aria-label={ui.onPage}>
          <b>{ui.onPage}</b>
          <ul>{page.headings.filter((h) => h.level === 2).map((h) => <li key={h.id}><a href={`#manual/${slug}/${encodeURIComponent(h.id)}`} className={anchor === h.id ? 'on' : ''}>{h.text.replace(/[`*_]/g, '')}</a></li>)}</ul>
        </aside>
      )}
    </div>
  )
}
