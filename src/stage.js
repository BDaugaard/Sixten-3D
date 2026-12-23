// The stage: clock, tweens, and a camera that either frames a fight or follows Sixten around.
import * as THREE from 'three';
import { Engine } from './engine.js';
export const $ = s => document.querySelector(s), PI = Math.PI, TAU = PI * 2;
export const lerp = (a, b, t) => a + (b - a) * t, cl = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, sm = t => t * t * (3 - 2 * t), eo = t => 1 - (1 - t) ** 3, wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), smooth = (a, b, x) => sm(cl((x - a) / (b - a)));
export const rnd = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.random() * a.length | 0], sleep = ms => new Promise(r => setTimeout(r, ms));
export const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

// every wait and tween belongs to a scope; ending the scope ends them all, so nothing old can fire later
export class Scope {
  constructor() { this.a = []; this.dead = false; }
  tween(d, f, e = sm) { return new Promise(r => this.a.push({ t: 0, d, f, e, r })); }
  wait(d) { return this.tween(d, null); }
  update(dt) { if (this.dead) return; const L = this.a; for (let i = 0; i < L.length; i++) { const w = L[i]; w.t += dt; const q = Math.min(1, w.t / w.d); w.f?.(w.e(q), q); if (q >= 1) { L.splice(i--, 1); w.r(); if (this.dead) return; } } }
  kill() { this.dead = true; this.a = []; }
}

export const view = { W: innerWidth, H: innerHeight, shake: 0, panel: false, cover: '' }; // panel: the maths board is up, cover: an open dialog that hides part of the picture
export let E; export const makeEngine = c => (E = new Engine(c));
const V3 = () => new THREE.Vector3(), R3 = V3(), U3 = V3(), F3 = V3(), D3 = V3(), KS = ['pit', 'd', 'fov', 'sx', 'sy'];
export const cam = { t: V3(), yaw: 0, pit: .3, d: 10, fov: 40, sx: 0, sy: 0, rate: 5 }, goal = { t: V3(), yaw: 0, pit: .3, d: 10, fov: 40, sx: 0, sy: 0 };
const inset = { l: 0, r: 0, t: 0, b: 0 };
function insets() {
  const { W, H } = view, top = 62 + (parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--sat')) || 0); inset.l = inset.r = 0; inset.t = top; inset.b = 18;
  if (view.panel) { const b = $('#panel'); if (b.offsetWidth < W * .62 && H < 560) inset.r = W - b.offsetLeft; else inset.b = H - b.offsetTop + 6; }
  if (view.cover) { const b = $(view.cover); if (H < 560 && W >= 560 && b.offsetWidth < W * .6) inset.r = W - b.offsetLeft; else inset.b = b.offsetHeight + 40; }
}
// frame a set of points inside the part of the screen that is free, whatever the shape of the screen
export function fit(pts, yaw, pit, fov, m = .08, o = {}) {
  insets(); mode = 'fit'; const { W, H } = view, fw = Math.max(80, W - inset.l - inset.r), fh = Math.max(80, H - inset.t - inset.b), th = Math.tan(fov * PI / 360), ty = th * fh / H * (1 - m * 2), tx = th * fw / H * (1 - m * 2);
  F3.set(Math.sin(yaw) * Math.cos(pit), -Math.sin(pit), -Math.cos(yaw) * Math.cos(pit)); R3.set(Math.cos(yaw), 0, Math.sin(yaw)); U3.crossVectors(R3, F3);
  const c = goal.t.set(0, 0, 0); pts.forEach(p => c.add(D3.set(...p))); c.multiplyScalar(1 / pts.length); let d = 10;
  for (let k = 0; k < 7; k++) {
    let lo = o.min || 3, hi = 160; for (let i = 0; i < 18; i++) { const q = (lo + hi) / 2; let ok = true; for (const p of pts) { D3.set(...p).sub(c); const z = q + D3.dot(F3); if (z < .5 || Math.abs(D3.dot(R3)) / z > tx || Math.abs(D3.dot(U3)) / z > ty) { ok = false; break; } } ok ? hi = q : lo = q; } d = hi;
    let x0 = 9, x1 = -9, y0 = 9, y1 = -9; for (const p of pts) { D3.set(...p).sub(c); const z = d + D3.dot(F3), x = D3.dot(R3) / z, y = D3.dot(U3) / z; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } c.addScaledVector(R3, (x0 + x1) / 2 * d).addScaledVector(U3, (y0 + y1) / 2 * d);
  }
  d *= lerp(o.back || 1, 1, smooth(.7, 1.1, W / H)); goal.yaw = yaw; goal.pit = pit; goal.d = d; goal.fov = fov; goal.sx = -((inset.l + fw / 2) - W / 2); goal.sy = -((inset.t + fh / 2) - H / 2);
}
export const aspect = () => { insets(); return (view.W - inset.r) / Math.max(1, view.H - inset.b - inset.t); };
export const snap = () => { cam.t.copy(goal.t); cam.yaw = goal.yaw; for (const k of KS) cam[k] = goal[k]; };

// ---------- following Sixten ----------
let mode = 'fit', from = null, mix = 1; export const camMode = () => mode;
const LIFT = [0, .16, .32, .48], LOW = [0, -.12, .16, .32, .5], SIDE = [.18, -.18, .36, -.36, .6, -.6, .9, -.9, 1.25, -1.25, 1.7, -1.7, 2.2, -2.2, 2.8, -2.8]; export const rig = { yaw: PI, pit: 0, up: 0, y: 0, k: 1, out: 0, wall: 0, hold: 0, near: 1 }; // yaw: where the camera looks, pit: how much the player has tilted it, k: how far a wall lets it pull back
export function follow(blend = true) { from = blend ? { t: cam.t.clone(), yaw: cam.yaw, ...Object.fromEntries(KS.map(k => [k, cam[k]])) } : null; mix = blend ? 0 : 1; mode = 'follow'; }
export function track(P, world, dt) {
  const { W, H } = view, p = smooth(.6, 1.5, W / H), room = world.outdoor ? 1 : .84; goal.fov = lerp(58, 46, p); const D = lerp(12.4, 10, p) * room * rig.near;
  rig.y += (P.y - rig.y) * Math.min(1, dt * (P.ground ? 9 : 3.2)); if (P.y - rig.y > 2.2) rig.y = P.y - 2.2; if (rig.y - P.y > 1.2) rig.y = P.y + 1.2; goal.t.set(P.x, rig.y + 1.5, P.z);
  const pit = lerp(.44, .34, p) - (world.low ? .13 : 0) + rig.pit, look = (yaw, q) => { const c = Math.cos(q), x = P.x - Math.sin(yaw) * c * D, y = goal.t.y + Math.sin(q) * D, z = P.z + Math.cos(yaw) * c * D, k = world.sight(P.x, goal.t.y, P.z, x, y, z, .42), o = world.outside; return [Math.min(k, world.sight(P.x, rig.y + .6, P.z, x, y, z, .15)), o]; };
  // something low in the way: look over it; a tall wall: come closer
  let best = -1, s = 1, up = 0, ou = 1; for (const u of world.low ? LOW : LIFT) { const [k, o] = look(rig.yaw, pit + u), v = k - Math.abs(u) * .55; if (v > best) { best = v; s = k; up = u; ou = o; } if (k > .97) break; }
  // squeezed right up against a wall: swing round to the nearest side with room
  rig.wall = Math.max(0, rig.wall - dt); if (s < (world.outdoor ? .64 : .5) && rig.hold <= 0) { let to = 0, b2 = s; for (const o of SIDE) { const k = Math.max(look(rig.yaw + o, pit)[0], look(rig.yaw + o, pit + .3)[0] - .06), v = k - Math.abs(o) * .16; if (v > b2 + .06) { b2 = v; to = o; } if (k > .92) break; } if (to) { rig.wall = .7; rig.yaw += Math.sign(to) * Math.min(Math.abs(to), dt * 2.2); } }
  goal.yaw = rig.yaw;
  rig.up += (up - rig.up) * Math.min(1, dt * 3.4); rig.k += (s - rig.k) * Math.min(1, dt * (s < rig.k ? 12 : 2.6)); rig.out += (cl((rig.k - ou) * D / 3) - rig.out) * Math.min(1, dt * 8); goal.pit = Math.min(1.3, pit + rig.up + (1 - rig.k) * .2); goal.d = Math.max(2.4, D * rig.k); goal.sx = 0; goal.sy = lerp(-H * .015, -H * .04, p);
}
export function camera(dt, T) {
  if (mode === 'fit') { const k = 1 - Math.exp(-cam.rate * dt); cam.t.lerp(goal.t, k); cam.yaw += wrap(goal.yaw - cam.yaw) * k; for (const n of KS) cam[n] += (goal[n] - cam[n]) * k; }
  else if (mix < 1) { mix = Math.min(1, mix + dt / .75); const e = sm(mix); cam.t.lerpVectors(from.t, goal.t, e); cam.yaw = from.yaw + wrap(goal.yaw - from.yaw) * e; for (const n of KS) cam[n] = lerp(from[n], goal[n], e); }
  else snap(); // no lag at all: Sixten stays in the middle however fast he runs
  view.shake = Math.max(0, view.shake - dt * 2.6); const s = calm ? 0 : view.shake * view.shake, c = E.cam, cp = Math.cos(cam.pit); c.fov = cam.fov;
  c.position.set(cam.t.x - Math.sin(cam.yaw) * cp * cam.d, cam.t.y + Math.sin(cam.pit) * cam.d, cam.t.z + Math.cos(cam.yaw) * cp * cam.d); c.lookAt(cam.t); c.position.x += Math.sin(T * 71) * .22 * s; c.position.y += Math.cos(T * 83) * .2 * s; E.shift.x = cam.sx; E.shift.y = cam.sy; E.applyShift(); c.updateMatrixWorld();
}
export const toScreen = (x, y, z) => { D3.set(x, y, z).project(E.cam); return [(D3.x + 1) / 2 * view.W, (1 - D3.y) / 2 * view.H, D3.z]; };
