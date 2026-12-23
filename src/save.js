// Progress. Kept in the browser and, when the page may, in the player's own private document as well.
import { AREAS } from './data.js';
const KEY = 'sixten-monsterjagt-v1', IDS = AREAS.map(a => a.id), KEYS = AREAS.flatMap(a => [...a.mons, a.boss]);
const fresh = () => ({ run: 0, done: [], pow: {}, milk: [], dex: {}, stars: 0, hp: 100, pos: null, seen: {}, muted: false, music: true, t: 0 });
export const mem = fresh();
export const cur = () => { for (const n of IDS) if (!mem.done.includes(n)) return n; return 9; }; // the area the story is in, 9 = saved the school
const num = (v, a, b, d) => typeof v === 'number' && isFinite(v) ? Math.min(b, Math.max(a, v)) : d;
function clean(o) {
  const m = fresh(); if (!o || typeof o !== 'object') return m; m.run = num(o.run, 0, 1e15, 0); m.t = num(o.t, 0, 1e15, 0);
  for (const n of IDS) if (Array.isArray(o.done) && o.done.includes(n)) m.done.push(n); else break;
  for (const n of IDS) if (Array.isArray(o.pow?.[n])) m.pow[n] = o.pow[n].filter(k => k === 'milk' || KEYS.includes(k)).slice(0, 4);
  if (Array.isArray(o.milk)) m.milk = [...new Set(o.milk.filter(k => /^m\d\d$/.test(k)))]; for (const k of KEYS) { const v = num(o.dex?.[k], 0, 9999, 0); if (v) m.dex[k] = Math.floor(v); }
  m.stars = Math.floor(num(o.stars, 0, 99999, 0)); m.hp = Math.round(num(o.hp, 10, 100, 100)); if (o.pos && typeof o.pos.w === 'string' && isFinite(o.pos.x) && isFinite(o.pos.z)) m.pos = { w: o.pos.w, x: +o.pos.x, z: +o.pos.z, yaw: +o.pos.yaw || 0 };
  if (o.seen && typeof o.seen === 'object') for (const k in o.seen) if (/^[a-z0-9]{1,12}$/i.test(k) && o.seen[k]) m.seen[k] = 1; m.muted = o.muted === true; m.music = o.music !== false; return m;
}
// two copies of the same adventure are added together; a newer "start over" always wins
export function join(o) {
  const b = clean(o); if (b.run < mem.run) return false; if (b.run > mem.run) { const { muted, music } = mem; Object.assign(mem, b, { muted, music }); return true; }
  const a0 = JSON.stringify([mem.done, mem.pow, mem.milk, mem.dex]); if (b.done.length > mem.done.length) mem.done = b.done; for (const n of IDS) if ((b.pow[n]?.length || 0) > (mem.pow[n]?.length || 0)) mem.pow[n] = b.pow[n];
  mem.milk = [...new Set([...mem.milk, ...b.milk])]; for (const k in b.dex) mem.dex[k] = Math.max(mem.dex[k] || 0, b.dex[k]); mem.stars = Math.max(mem.stars, b.stars); Object.assign(mem.seen, b.seen); if (b.t > mem.t) { mem.pos = b.pos; mem.hp = b.hp; mem.t = b.t; } return a0 !== JSON.stringify([mem.done, mem.pow, mem.milk, mem.dex]);
}
export function load(hot) { try { Object.assign(mem, clean(JSON.parse(localStorage.getItem(KEY)))); } catch (e) { } if (hot && hot.dex) { const b = clean(hot); if (b.run >= mem.run) { join(hot); mem.muted = b.muted; mem.music = b.music; } } }
export function restart() { const { muted, music } = mem; for (const k in mem) delete mem[k]; Object.assign(mem, fresh(), { muted, music, run: Date.now() }); save(); }
let cloud = null, busy = false, again = false, timer = 0; const plain = () => JSON.parse(JSON.stringify(mem));
async function push() { if (!cloud) return; if (busy) { again = true; return; } busy = true; try { await cloud.set(plain()); } catch (e) { } busy = false; if (again) { again = false; setTimeout(push, 1500); } }
export function save() { mem.t = Date.now(); try { localStorage.setItem(KEY, JSON.stringify(mem)); } catch (e) { } clearTimeout(timer); timer = setTimeout(push, 1200); }
// take: called with a function that adds the stored copy; the game calls it when nothing important is going on
export async function connect(take) {
  try {
    if (!window.claude?.use) return; const [db, user] = await Promise.all([window.claude.use('db'), window.claude.use('user')]), id = await user?.id(); if (!db || !id) return;
    const doc = db.doc('data/users/' + id + '/monsterjagt'), s = await doc.get(); if (s.exists) await take(() => join(s.data())); if (s.exists || !s.metadata?.fromCache) { cloud = doc; if (mem.t) save(); }
  } catch (e) { }
}
try { window.claude?.hot?.snapshot?.(plain); } catch (e) { }
