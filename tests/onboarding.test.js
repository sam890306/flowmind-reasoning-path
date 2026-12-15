// Static checks on the onboarding and the manual: `npm test` (node --test, no test dependency).
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { COPY, LANGS } from '../src/console/tours/copy.js'
import { TOURS } from '../src/console/tours/registry.js'
import { outline, links } from '../src/console/manual/slug.js'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8')
const leaves = (o, at = '') => Object.entries(o).flatMap(([k, v]) => (typeof v === 'string' ? [at + k] : leaves(v, at + k + '.')))
const manualDir = path.join(root, 'docs/manual')
const meta = JSON.parse(read('docs/manual/meta.json'))
const slugs = meta.sections.flatMap((s) => s.pages)
const fileOf = (slug, lang) => `docs/manual/${slug}${lang === 'en' ? '' : '.' + lang}.md`

test('every copy key exists in every language, and no text is empty', () => {
  const en = leaves(COPY.en).sort()
  for (const lang of LANGS) {
    assert.deepEqual(leaves(COPY[lang]).sort(), en, `copy keys differ in ${lang}`)
    for (const k of en) assert.ok(k.split('.').reduce((o, p) => o[p], COPY[lang]).trim(), `${lang}: ${k} is empty`)
  }
})

test('every tour step has a title and a body in every language', () => {
  for (const [pageKey, tour] of Object.entries(TOURS)) {
    assert.match(pageKey, /_v\d+$/, `${pageKey} must be versioned`)
    assert.ok(tour.steps.length >= 4 && tour.steps.length <= 10, `${pageKey} has ${tour.steps.length} steps`)
    for (const s of tour.steps) for (const lang of LANGS) for (const key of [s.titleKey, s.bodyKey])
      assert.equal(typeof key.split('.').reduce((o, p) => o?.[p], COPY[lang]), 'string', `${lang}: missing ${key}`)
  }
})

test("every tour anchor is a data-tour attribute in that page's source", () => {
  for (const [pageKey, tour] of Object.entries(TOURS)) {
    const src = tour.sources.map((f) => read('src/console/' + f)).join('\n') + read('src/console/tours/onboarding.jsx')
    for (const s of tour.steps) {
      if (!s.anchor) continue
      const literal = src.includes(`data-tour="${s.anchor}"`) || new RegExp(`data-tour=\\{[^}]*'${s.anchor}'`).test(src)
      assert.ok(literal, `${pageKey}: no data-tour="${s.anchor}" in ${tour.sources.join(', ')}`)
    }
  }
})

test('every tour hands off to a manual page that exists', () => {
  for (const [pageKey, tour] of Object.entries(TOURS)) {
    const last = tour.steps[tour.steps.length - 1]
    assert.ok(last.manual, `${pageKey}: the last step must open the manual`)
    for (const s of tour.steps) if (s.manual) assert.ok(slugs.includes(s.manual), `${pageKey}: manual page ${s.manual} does not exist`)
  }
})

test('meta.json lists exactly the manual files present, in both languages', () => {
  assert.equal(new Set(slugs).size, slugs.length, 'a page is listed twice')
  const expected = slugs.flatMap((s) => LANGS.map((l) => path.basename(fileOf(s, l)))).sort()
  const present = fs.readdirSync(manualDir).filter((f) => f.endsWith('.md')).sort()
  assert.deepEqual(present, expected)
  for (const s of meta.sections) for (const l of LANGS) assert.ok(s.title[l], `section ${s.id} has no ${l} title`)
})

test('every manual page has a title, the same structure in both languages, and a sensible length', () => {
  for (const slug of slugs) {
    const en = outline(read(fileOf(slug, 'en')))
    for (const lang of LANGS) {
      const md = read(fileOf(slug, lang)), o = outline(md)
      assert.ok(o.title, `${fileOf(slug, lang)} has no "# " title`)
      assert.equal(o.headings.length, en.headings.length, `${fileOf(slug, lang)}: ${o.headings.length} headings, English has ${en.headings.length}`)
      assert.equal(new Set(o.headings.map((h) => h.id)).size, o.headings.length, `${fileOf(slug, lang)}: two headings share an anchor`)
    }
    const words = read(fileOf(slug, 'en')).split(/\s+/).filter(Boolean).length
    assert.ok(words >= 150 && words <= 450, `${slug}: ${words} words`)
  }
})

test('no manual page links to a missing page or heading', () => {
  for (const slug of slugs) for (const lang of LANGS) {
    for (const l of links(read(fileOf(slug, lang)))) {
      const page = l.page || slug
      assert.ok(slugs.includes(page), `${fileOf(slug, lang)} links to missing page "${l.href}"`)
      if (l.hash) assert.ok(outline(read(fileOf(page, lang))).headings.some((h) => h.id === l.hash), `${fileOf(slug, lang)} links to missing heading "${l.href}"`)
    }
  }
})

test('every manual link in the UI points at a page that exists', () => {
  const dir = path.join(root, 'src/console')
  const files = fs.readdirSync(dir, { recursive: true }).filter((f) => /\.jsx?$/.test(f))
  let n = 0
  for (const f of files) for (const m of fs.readFileSync(path.join(dir, f), 'utf8').matchAll(/<ManualLink to="([^"]+)"/g)) { n++; assert.ok(slugs.includes(m[1]), `${f}: <ManualLink to="${m[1]}"> has no page`) }
  assert.ok(n >= 6, `only ${n} contextual manual links`)
})
