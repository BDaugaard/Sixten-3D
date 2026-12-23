// Hands: a floating joystick, dragging to look around, and keys for those at a computer.
import { $, view, cl, rig } from './stage.js';
export const pad = { x: 0, y: 0, m: 0, on: false, used: 0 }; // x right, y down, m how far it is pushed
const R = 54, el = $('#stick'), nub = el.firstElementChild, cv = $('#gl'); let st = null, look = null; const keys = new Set();
const rest = () => { const r = $('#left').getBoundingClientRect(), wide = view.W > view.H; el.style.left = Math.max(r.left, 14) + (wide ? 76 : 70) + 'px'; el.style.top = view.H - (wide ? 92 : 104) - (parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--sab')) || 0) + 'px'; el.classList.remove('on'); nub.style.transform = ''; };
export const letGo = () => { st = look = null; pad.x = pad.y = pad.m = 0; pad.on = false; keys.clear(); rest(); }; addEventListener('resize', () => setTimeout(rest, 60)); setTimeout(rest, 0);
let free = () => true, tap = () => { }; export const hands = (canWalk, onTap) => { free = canWalk; tap = onTap; };
cv.addEventListener('pointerdown', e => {
  tap(e); if (!free()) return; const { W, H } = view, mouse = e.pointerType === 'mouse', here = W > H ? e.clientX < W * .5 : e.clientY > H * .36; try { cv.setPointerCapture(e.pointerId); } catch (x) { }
  if (!mouse && !st && here) { st = { id: e.pointerId, x: e.clientX, y: e.clientY }; el.style.left = st.x + 'px'; el.style.top = st.y + 'px'; el.classList.add('on'); pad.on = true; } else if (!look) look = { id: e.pointerId, x: e.clientX, y: e.clientY };
});
cv.addEventListener('pointermove', e => {
  if (st && e.pointerId === st.id) { let x = e.clientX - st.x, y = e.clientY - st.y, d = Math.hypot(x, y); if (d > R) { const k = (d - R) / d; st.x += x * k; st.y += y * k; x -= x * k; y -= y * k; d = R; el.style.left = st.x + 'px'; el.style.top = st.y + 'px'; } nub.style.transform = `translate(${x}px,${y}px)`; const m = cl((d - 7) / (R - 14)); pad.m = m; pad.x = d ? x / d * m : 0; pad.y = d ? y / d * m : 0; if (m > .5) pad.used++; }
  else if (look && e.pointerId === look.id) { const s = 4.2 / Math.max(420, Math.min(view.W, 900)); rig.yaw += (e.clientX - look.x) * s; rig.pit = cl(rig.pit + (e.clientY - look.y) * s * .6, -.28, .5); look.x = e.clientX; look.y = e.clientY; rig.hold = 1.6; }
});
const end = e => { if (st && e.pointerId === st.id) { st = null; pad.x = pad.y = pad.m = 0; pad.on = false; rest(); } if (look && e.pointerId === look.id) look = null; };
cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end); cv.addEventListener('lostpointercapture', end); addEventListener('blur', letGo); document.addEventListener('visibilitychange', () => { if (document.hidden) letGo(); });
cv.addEventListener('contextmenu', e => e.preventDefault()); for (const t of ['touchstart', 'touchmove']) cv.addEventListener(t, e => e.preventDefault(), { passive: false }); document.addEventListener('gesturestart', e => e.preventDefault());
const DIR = { KeyW: [0, -1], ArrowUp: [0, -1], KeyS: [0, 1], ArrowDown: [0, 1], KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0] };
addEventListener('keydown', e => { if (DIR[e.code] || e.code === 'KeyQ' || e.code === 'KeyE') { if (free()) { keys.add(e.code); if (e.code.startsWith('Arrow')) e.preventDefault(); } } }); addEventListener('keyup', e => keys.delete(e.code));
export function read(dt) { if (keys.has('KeyQ')) { rig.yaw -= dt * 2.4; rig.hold = .8; } if (keys.has('KeyE')) { rig.yaw += dt * 2.4; rig.hold = .8; } if (st) return pad; let x = 0, y = 0; for (const k of keys) if (DIR[k]) { x += DIR[k][0]; y += DIR[k][1]; } const d = Math.hypot(x, y); pad.m = d ? 1 : 0; pad.x = d ? x / d : 0; pad.y = d ? y / d : 0; return pad; }
