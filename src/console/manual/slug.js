// Heading text → anchor id, shared by the manual page, its links and the tests. Letters and digits of any script are
// kept (so Chinese headings get readable anchors); everything else becomes a hyphen.
export const slugify = (text) => String(text).trim().toLowerCase().replace(/[`*_~]/g, '').replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-+|-+$/g, '')

/** Title (first `# `), `##`/`###` headings and plain text of one Markdown page. Fenced code is skipped for headings. */
export function outline(md) {
  const headings = []
  let title = '', fence = false
  for (const line of String(md).split('\n')) {
    if (/^\s*(```|~~~)/.test(line)) { fence = !fence; continue }
    if (fence) continue
    const m = /^(#{1,3})\s+(.*?)\s*#*\s*$/.exec(line)
    if (!m) continue
    if (m[1].length === 1 && !title) title = m[2]
    else if (m[1].length > 1) headings.push({ level: m[1].length, text: m[2], id: slugify(m[2]) })
  }
  return { title, headings }
}

/** Links a manual page makes: [text](slug), [text](slug#anchor), [text](#anchor). External and file links are ignored. */
export function links(md) {
  const out = []
  for (const m of String(md).matchAll(/(?<!!)\[[^\]]+\]\(([^)\s]+)\)/g)) {
    const href = m[1]
    if (/^[a-z]+:|^\/|\.md$|\.[a-z]{2,4}$/i.test(href) && !href.startsWith('#')) continue
    const [page, hash] = href.split('#')
    out.push({ href, page: page || null, hash: hash ? decodeURIComponent(hash) : null })
  }
  return out
}
