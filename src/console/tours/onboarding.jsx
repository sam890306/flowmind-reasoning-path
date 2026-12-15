// Onboarding: page tours (driver.js), the first-run welcome, the Help menu and links into the manual.
// One tour per page. A page mounts <PageTour pageKey="…"/>; the tour offers itself once, when its first anchor is on
// screen and the person has not seen it, and can always be replayed from Help or the "Take a tour" button.
import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react'
import 'driver.js/dist/driver.css'
import { S, DEMO } from '../store'
import { Icon, Gap } from '../ui'
import { t } from './copy'
import { TOURS, WELCOME_KEY } from './registry'
import { isSeen, markSeen, clearSeen, storedLang, storeLang, resolveLang } from './persist'

/* ---------- a small store: language, the tour of the page on screen, whether the welcome is open ---------- */
const state = { lang: resolveLang(storedLang(), typeof navigator === 'undefined' ? '' : navigator.language), page: null, welcome: null }
const subs = new Set()
let rev = 0
const emit = () => { rev++; subs.forEach((f) => f()) }
export function useOnboarding() {
  useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f) }, () => rev)
  return state
}
export const setLang = (lang) => { state.lang = lang; storeLang(lang); emit() }
const uid = () => S.me || 'anon'

/** Hook points for product analytics. None exists, so these do nothing; replace them to observe tours. */
export const tourHooks = { onStart: () => {}, onEnd: () => {}, onWelcome: () => {} }

/* ---------- running a tour ---------- */
let active = null
const onScreen = (sel) => { const el = document.querySelector(sel); return Boolean(el && el.getClientRects().length) }
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;')

/**
 * Start a page's tour. Steps whose anchor is not on screen (a panel an older run does not have, a hidden rail) are
 * left out, so a missing element shortens the tour instead of breaking it. Returns false when nothing could be shown.
 */
export async function startTour(pageKey) {
  const tour = TOURS[pageKey]
  if (!tour || active) return false
  active = true // claimed while driver.js loads (its own chunk, fetched on the first tour)
  let driver
  try { ({ driver } = await import('driver.js')) } catch { active = null; return false }
  if (state.page !== pageKey) { active = null; return false } // the page went away meanwhile
  const lang = state.lang, user = uid()
  const steps = tour.steps.filter((s) => !s.selector || onScreen(s.selector))
  if (!steps.some((s) => s.selector) && tour.steps.some((s) => s.selector)) { active = null; return false }
  let outcome = 'dismissed'
  const d = driver({
    showProgress: true, progressText: t(lang, 'ui.progress'), nextBtnText: t(lang, 'ui.next'), prevBtnText: t(lang, 'ui.back'), doneBtnText: t(lang, 'ui.done'),
    allowClose: true, smoothScroll: true, stagePadding: 6, stageRadius: 10, popoverClass: 'ar-tour', overlayOpacity: 0.55,
    steps: steps.map((s) => ({ element: s.selector || undefined, popover: { title: esc(t(lang, s.titleKey)), description: esc(t(lang, s.bodyKey)), side: s.side } })),
    onPopoverRender(popover, { state: st }) {
      const s = steps[st.activeIndex ?? 0], last = (st.activeIndex ?? 0) === steps.length - 1
      popover.wrapper.setAttribute('lang', lang)
      const button = (label, cls, fn) => { const b = document.createElement('button'); b.type = 'button'; b.className = cls; b.textContent = label; b.addEventListener('click', fn); return b }
      if (s.manual) popover.footerButtons.prepend(button(t(lang, 'ui.openManual'), 'ar-tour-manual', () => { outcome = 'completed'; d.destroy(); location.hash = 'manual/' + s.manual }))
      if (!last) popover.footer.prepend(button(t(lang, 'ui.skip'), 'ar-tour-skip', () => d.destroy()))
    },
    onNextClick() { if (d.isLastStep()) outcome = 'completed'; d.moveNext() },
    onDestroyed() { active = null; markSeen(user, pageKey, outcome); tourHooks.onEnd(pageKey, outcome) },
  })
  active = d
  tourHooks.onStart(pageKey)
  d.drive()
  return true
}
const stopTour = () => { if (active && active !== true) active.destroy() }

/** Mount once per page. Offers the tour the first time; tears it down when the page goes away. */
export function PageTour({ pageKey, ready = true }) {
  const o = useOnboarding()
  useEffect(() => {
    state.page = pageKey; emit()
    return () => { stopTour(); if (state.page === pageKey) { state.page = null; emit() } }
  }, [pageKey])
  useEffect(() => {
    if (!ready || o.welcome || !isSeen(uid(), WELCOME_KEY) || isSeen(uid(), pageKey)) return
    const first = TOURS[pageKey]?.steps.find((s) => s.selector)
    const id = setTimeout(() => { if (!first || onScreen(first.selector)) startTour(pageKey) }, 800)
    return () => clearTimeout(id)
  }, [pageKey, ready, o.welcome])
  return null
}

export function TourButton({ pageKey }) {
  const o = useOnboarding()
  return <button type="button" className="btn btn-ghost btn-sm tour-btn" onClick={() => startTour(pageKey)}><Icon n="q" s={14} />{t(o.lang, 'ui.takeTour')}</button>
}

/** A small "?" that opens the manual page explaining the thing it sits next to. */
export function ManualLink({ to, label }) {
  const o = useOnboarding()
  const text = `${t(o.lang, 'ui.manualLink')}: ${label || to.replace(/-/g, ' ')}`
  return <a className="mlink" href={`#manual/${to}`} title={text} aria-label={text} onClick={(e) => e.stopPropagation()}>?</a>
}

/* ---------- first-run welcome ---------- */
export const openWelcome = () => { state.welcome = 'replay'; emit() }

export function Welcome({ go }) {
  const o = useOnboarding()
  const first = S.status === 'ready' && !isSeen(uid(), WELCOME_KEY)
  const open = Boolean(o.welcome) || first
  const ref = useRef(null), back = useRef(null)
  // While the dialog is up, page tours wait.
  useLayoutEffect(() => { if (first && !state.welcome) { state.welcome = 'first'; emit() } }, [first])
  useEffect(() => {
    if (!open) return
    back.current = document.activeElement
    ref.current?.querySelector('button')?.focus()
    tourHooks.onWelcome()
    return () => { if (back.current instanceof HTMLElement && document.contains(back.current)) back.current.focus() }
  }, [open])
  if (!open) return null
  const close = (then) => { markSeen(uid(), WELCOME_KEY, then); state.welcome = null; emit() }
  const later = () => { if (state.page) markSeen(uid(), state.page, 'declined'); close('later') }
  const tour = () => { clearSeen(uid(), 'fleet_v1'); close('tour'); go('fleet') }
  const manual = () => { close('manual'); go('manual') }
  const keys = (e) => {
    if (e.key === 'Escape') { e.stopPropagation(); later() }
    if (e.key !== 'Tab') return
    const f = [...ref.current.querySelectorAll('button')], i = f.indexOf(document.activeElement)
    if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus() } else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus() }
  }
  return (
    <div className="scrim welcome-scrim" onClick={later}>
      <div className="modal welcome" role="dialog" aria-modal="true" aria-labelledby="welcome-h" lang={o.lang} ref={ref} onClick={(e) => e.stopPropagation()} onKeyDown={keys}>
        <h2 id="welcome-h">{t(o.lang, 'ui.welcomeTitle')}</h2>
        <p className="prose">{t(o.lang, 'ui.welcomeBody')}</p>
        {DEMO && <p className="prose welcome-demo">{t(o.lang, 'ui.welcomeDemo')}</p>}
        <div className="welcome-a">
          <button type="button" className="btn btn-primary" onClick={tour}>{t(o.lang, 'ui.welcomeTour')}</button>
          <button type="button" className="btn" onClick={manual}>{t(o.lang, 'ui.welcomeManual')}</button>
          <button type="button" className="btn btn-ghost" onClick={later}>{t(o.lang, 'ui.welcomeLater')}</button>
        </div>
        <LangSwitch />
      </div>
    </div>
  )
}

export function LangSwitch() {
  const o = useOnboarding()
  return (
    <div className="lang" role="group" aria-label={t(o.lang, 'ui.language')}>
      <div className="seg">
        {[['en', 'EN'], ['zh-CN', '中文']].map(([k, l]) => <button key={k} type="button" className={o.lang === k ? 'on' : ''} aria-pressed={o.lang === k} onClick={() => setLang(k)}>{l}</button>)}
      </div>
      <Gap k="language" />
    </div>
  )
}

/* ---------- Help: a rail item that opens a small menu ---------- */
export function HelpMenu({ go }) {
  const o = useOnboarding()
  const [at, setAt] = useState(null) // menu position, fixed to the viewport so the narrow, scrolling rail cannot clip it
  const btn = useRef(null), menu = useRef(null)
  useEffect(() => {
    if (!at) return
    const off = (e) => { if (!menu.current?.contains(e.target) && !btn.current?.contains(e.target)) setAt(null) }
    const key = (e) => { if (e.key === 'Escape') { setAt(null); btn.current?.focus() } }
    addEventListener('mousedown', off); addEventListener('keydown', key)
    menu.current?.querySelector('button')?.focus()
    return () => { removeEventListener('mousedown', off); removeEventListener('keydown', key) }
  }, [at])
  const toggle = () => {
    if (at) return setAt(null)
    const r = btn.current.getBoundingClientRect(), below = r.top < innerHeight / 2
    setAt({ left: Math.max(8, Math.min(r.left, innerWidth - 268)), ...(below ? { top: r.bottom + 6 } : { bottom: innerHeight - r.top + 6 }) })
  }
  const run = (fn) => () => { setAt(null); fn() }
  return (
    <>
      <button ref={btn} type="button" className={`rail-i${at ? ' on' : ''}`} data-tour="nav-help" aria-haspopup="menu" aria-expanded={Boolean(at)} onClick={toggle}>
        <Icon n="q" s={18} /><span>{t(o.lang, 'ui.help')}</span>
      </button>
      {at && (
        <div ref={menu} className="help-m" role="menu" style={at} lang={o.lang}>
          <button type="button" role="menuitem" disabled={!o.page} onClick={run(() => startTour(o.page))}><Icon n="play" s={15} />{o.page ? t(o.lang, 'ui.tourThisPage') : t(o.lang, 'ui.noTourHere')}</button>
          <button type="button" role="menuitem" onClick={run(() => go('manual'))}><Icon n="doc" s={15} />{t(o.lang, 'ui.userManual')}</button>
          <button type="button" role="menuitem" onClick={run(openWelcome)}><Icon n="bolt" s={15} />{t(o.lang, 'ui.replayWelcome')}</button>
          <div className="help-lang"><span>{t(o.lang, 'ui.language')}</span><LangSwitch /></div>
          <small className="muted">{t(o.lang, 'ui.langNote')}</small>
        </div>
      )}
    </>
  )
}
