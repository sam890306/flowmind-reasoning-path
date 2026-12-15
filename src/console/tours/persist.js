// What a person has already been shown, and the language of the tours and manual. localStorage only: the server has
// no per-user preferences field. Every access is wrapped, so a browser that refuses storage just shows tours again.

const seenKey = (uid, pageKey) => `ar-tour-seen:${uid || 'anon'}:${pageKey}`
const LANG_KEY = 'ar-lang'

export function isSeen(uid, pageKey) { try { return localStorage.getItem(seenKey(uid, pageKey)) != null } catch { return false } }
export function markSeen(uid, pageKey, outcome = 'completed') { try { localStorage.setItem(seenKey(uid, pageKey), `${outcome}:${new Date().toISOString()}`) } catch { /* storage unavailable */ } }
export function clearSeen(uid, pageKey) { try { localStorage.removeItem(seenKey(uid, pageKey)) } catch { /* storage unavailable */ } }

export function storedLang() { try { return localStorage.getItem(LANG_KEY) } catch { return null } }
export function storeLang(lang) { try { localStorage.setItem(LANG_KEY, lang) } catch { /* storage unavailable */ } }
/** The stored choice, else the browser language: any zh* → zh-CN, everything else → en. */
export const resolveLang = (stored, browser) => (stored === 'en' || stored === 'zh-CN' ? stored : /^zh/i.test(browser || '') ? 'zh-CN' : 'en')
