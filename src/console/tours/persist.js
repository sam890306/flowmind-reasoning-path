// What a person has already been shown. localStorage only: the server has
// no per-user preferences field. Every access is wrapped, so a browser that refuses storage just shows tours again.

const seenKey = (uid, pageKey) => `ar-tour-seen:${uid || 'anon'}:${pageKey}`

export function isSeen(uid, pageKey) { try { return localStorage.getItem(seenKey(uid, pageKey)) != null } catch { return false } }
export function markSeen(uid, pageKey, outcome = 'completed') { try { localStorage.setItem(seenKey(uid, pageKey), `${outcome}:${new Date().toISOString()}`) } catch { /* storage unavailable */ } }
export function clearSeen(uid, pageKey) { try { localStorage.removeItem(seenKey(uid, pageKey)) } catch { /* storage unavailable */ } }
