// Loose things in the world: milk, apples and stars, number gates, the scooter, peeking eyes, footballs and trampolines.
import * as THREE from 'three';
import { Kit, MATS, starShape, tex, addRim } from './kit.js';
import { lerp, cl, sm, PI, TAU, rnd } from './stage.js';
const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), EU = new THREE.Euler(), P3 = new THREE.Vector3(), S3 = new THREE.Vector3();
const keep = {}, once = (k, f) => keep[k] ||= (() => { const v = f(); v.userData && (v.userData.keep = true); return v; })();
const geo = (k, f) => once(k, () => { const q = new Kit(); f(q); const g = q.build(MATS).children[0].geometry; g.userData.keep = true; return g; });
const shine = () => once('shine', () => addRim(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .34, envMapIntensity: 1, emissive: '#ffffff', emissiveIntensity: .05 }), 1.4));
const G = {
  milk: () => geo('milk', k => { const o = { m: 'gloss' }; k.box(.56, .66, .56, { ...o, c: '#ffffff', rad: .044 }); k.box(.575, .26, .575, { ...o, c: '#3f8df0', p: [0, -.17, 0], rad: .04 }); for (let i = 0; i < 4; i++) k.sph(.1, { ...o, c: '#3f8df0', p: [i < 2 ? (i ? .13 : -.13) : (i & 1 ? .24 : -.24), -.04, i < 2 ? .25 : 0], s: i < 2 ? [1, .9, .4] : [.4, .9, 1], n: 8, n2: 5 }); const s = new THREE.Shape(); s.moveTo(-.28, 0); s.lineTo(.28, 0); s.lineTo(.05, .25); s.lineTo(-.05, .25); s.closePath(); k.ext(s, .5, { ...o, c: '#2f72d6', p: [0, .32, -.25], bev: .015 }); k.box(.12, .13, .54, { ...o, c: '#ffffff', p: [0, .6, 0], rad: .02 }); k.ext(starShape(.15, .07), .03, { ...o, c: '#ffd23d', p: [0, .1, .28], bev: .015 }); k.ext(starShape(.15, .07), .03, { ...o, c: '#ffd23d', p: [0, .1, -.31], bev: .015 }); }),
  apple: () => geo('apple', k => k.sdf([{ p: [-.09, 0, 0], e: [.24, .27, .26], c: '#f2453d' }, { p: [.09, 0, 0], e: [.24, .27, .26], c: '#e2323b' }, { p: [0, .3, 0], r: .1, sub: 1, k: .1 }, { a: [0, .16, 0], b: [.05, .4, .02], r: .028, c: '#7a4a22', k: .02 }, { p: [.17, .36, 0], e: [.14, .045, .08], c: '#6bd05a', k: .02 }], { res: 19, m: 'gloss' })),
  star: () => geo('star', k => k.ext(starShape(.27, .13), .08, { c: '#ffd23d', m: 'gloss', p: [0, 0, -.04], bev: .04 })),
};
const SIZE = { milk: 1.02, apple: 1.05, star: 1 };
export const itemShape = t => { const g = new THREE.Group(); g.add(new THREE.Mesh(G[t](), shine())); return g; };
// everything Sixten can pick up in one place
export class Items {
  constructor(W, taken) {
    this.W = W; this.G = new THREE.Group(); W.G.add(this.G); this.list = W.items.map((q, i) => ({ ...q, y0: q.y || Math.max(0, W.floor(q.x, q.z, q.t === 'milk' ? .3 : .6)), on: !(q.id && taken.includes(q.id)), i, pop: 1, back: 0 })); this.m = {}; this.t = 0;
    for (const t of ['milk', 'apple', 'star']) { const L = this.list.filter(q => q.t === t); L.forEach((q, i) => q.n = i); const m = this.m[t] = new THREE.InstancedMesh(G[t](), shine(), Math.max(1, L.length)); m.count = L.length; m.castShadow = true; m.frustumCulled = false; this.G.add(m); }
    const N = this.list.filter(q => q.t === 'milk'), rg = once('ringT', () => tex(128, 128, g => { const a = g.createRadialGradient(64, 64, 18, 64, 64, 62); a.addColorStop(0, 'rgba(255,255,255,.55)'); a.addColorStop(.6, 'rgba(160,215,255,.35)'); a.addColorStop(1, 'rgba(120,190,255,0)'); g.fillStyle = a; g.fillRect(0, 0, 128, 128); })); this.halo = new THREE.InstancedMesh(once('hg', () => new THREE.PlaneGeometry(2.3, 2.3)), once('hm', () => new THREE.MeshBasicMaterial({ map: rg, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })), Math.max(1, N.length)); this.halo.count = N.length; this.halo.frustumCulled = false; this.G.add(this.halo);
  }
  update(dt, P, got) {
    this.t += dt; const t = this.t, N = { milk: 0, apple: 0, star: 0, h: 0 };
    for (const q of this.list) {
      if (!q.on && q.back > 0 && (q.back -= dt) <= 0) { q.on = true; q.pop = 0; } const d = Math.hypot(P.x - q.x, P.z - q.z), y = q.y0 + (q.t === 'milk' ? .78 : .74) + Math.sin(t * 2.1 + q.i) * .1; if (q.pop < 1) q.pop = Math.min(1, q.pop + dt * 3);
      if (q.on && got && d < 1.02 && P.y + 2.05 > y - .4 && P.y < y + .7) { q.on = false; q.y1 = y; if (!q.id) q.back = q.t === 'star' ? 100 : 70; got(q); } if (!q.on || d > 46) continue; const s = SIZE[q.t] * sm(q.pop); EU.set(q.t === 'apple' ? .12 : 0, t * (q.t === 'star' ? 2.2 : 1.3) + q.i, 0);
      this.m[q.t].setMatrixAt(N[q.t]++, M4.compose(P3.set(q.x, y, q.z), Q.setFromEuler(EU), S3.setScalar(Math.max(s, 1e-4)))); if (q.t === 'milk') { EU.set(-PI / 2, 0, 0); this.halo.setMatrixAt(N.h++, M4.compose(P3.set(q.x, q.y0 + .07, q.z), Q.setFromEuler(EU), S3.setScalar(Math.max(1e-4, s * (1 + Math.sin(t * 3 + q.i) * .1))))); }
    }
    for (const k in this.m) { this.m[k].count = N[k]; this.m[k].instanceMatrix.needsUpdate = true; } this.halo.count = N.h; this.halo.instanceMatrix.needsUpdate = true;
  }
}

// ---------- a wall of glowing numbers ----------
const numbers = () => once('numT', () => { const r = (s => () => (s = Math.imul(s ^ s >>> 15, 2246822507) + 13 | 0, (s >>> 0) / 4294967296))(7), t = tex(512, 512, g => { g.clearRect(0, 0, 512, 512); g.textAlign = 'center'; g.textBaseline = 'middle'; for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) { g.font = `700 ${54 + r() * 34}px Fredoka, sans-serif`; g.fillStyle = `rgba(255,255,255,${.5 + r() * .5})`; g.save(); g.translate(i * 85.3 + 42, j * 85.3 + 42); g.rotate((r() - .5) * .7); g.fillText('0123456789+−×='[r() * 14 | 0], 0, 0); g.restore(); } }); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; });
export function gate(o) {
  const g = new THREE.Group(), u = { map: { value: numbers() }, t: { value: 0 }, k: { value: 1 }, sz: { value: new THREE.Vector2(o.w / 2.6, o.h / 2.6) } };
  const m = new THREE.Mesh(new THREE.PlaneGeometry(o.w, o.h), new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false, toneMapped: false, vertexShader: 'varying vec2 v; void main(){ v=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: `uniform sampler2D map; uniform float t,k; uniform vec2 sz; varying vec2 v; void main(){ vec2 q=v*sz; float a=texture2D(map,q+vec2(0.,t*.09)).a*.95+texture2D(map,q*1.4+vec2(.37,-t*.06)).a*.4; vec2 e=min(v,1.-v)*sz; float b=1.-smoothstep(0.,.16,min(e.x,e.y)); float w=.5+.5*sin(v.y*14.-t*3.); vec3 c=mix(vec3(.16,.34,1.),vec3(.62,.32,1.),v.y+.15*sin(t+v.x*5.)); vec3 o=c*(.55+w*.25)+vec3(1.15,1.2,1.5)*a+vec3(.7,.95,1.6)*b; float al=.42+a*.5+b*.6; float d=fract(sin(dot(floor(v*sz*9.),vec2(12.9,78.2)))*43758.5); al*=smoothstep(d-.02,d+.02,k*1.04); gl_FragColor=vec4(o,clamp(al,0.,1.)); }` }));
  m.position.y = o.h / 2; m.renderOrder = 4; g.add(m); g.position.set(o.x, o.y || 0, o.z); g.rotation.y = o.ry; g.u = u; g.o = o; g.tick = dt => { u.t.value += dt; }; return g;
}
// ---------- the round of light a boss stands in, and the arrow over his head ----------
export function beacon() {
  const g = new THREE.Group(), u = { t: { value: 0 }, c: { value: new THREE.Color('#ff5a4f') }, a: { value: 1 } }, m = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 48, 1, true), new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false, toneMapped: false, blending: THREE.AdditiveBlending, vertexShader: 'varying vec2 v; void main(){ v=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'uniform float t,a; uniform vec3 c; varying vec2 v; void main(){ float f=pow(clamp(1.-v.y,0.,1.),2.2); float s=.75+.25*sin(v.x*75.4+t*2.); float r=smoothstep(.03,0.,abs(fract(v.y*1.5-t*.35)-.5))*.35; gl_FragColor=vec4(c*(f*s*.75+r*f),a*f); }' }));
  g.add(m); const k = new Kit(); k.add(new THREE.ConeGeometry(.42, .62, 4), { c: '#ffffff', m: 'gloss', r: [PI, PI / 4, 0] }); k.box(.3, .5, .3, { c: '#ffffff', m: 'gloss', p: [0, .52, 0], rad: .04 }); const ar = k.build(MATS), am = new THREE.MeshStandardMaterial({ color: '#ff5a4f', emissive: '#ff5a4f', emissiveIntensity: .55, roughness: .35 }); ar.children.forEach(q => { q.material = am; q.castShadow = false; }); g.add(ar);
  g.set = (r, top, ready) => { m.scale.set(r, 2.6, r); m.position.y = 1.3; g.top = top; const c = ready ? '#ffc21f' : '#ff4a40'; u.c.value.set(c); am.color.set(c); am.emissive.set(c); }; g.tick = dt => { u.t.value += dt; ar.position.y = g.top + .9 + Math.abs(Math.sin(u.t.value * 3)) * .45; ar.rotation.y = u.t.value * 1.6; }; return g;
}
// ---------- the scooter ----------
export function scooter() {
  const k = new Kit(), o = { m: 'gloss' }; k.sdf([{ p: [0, .2, -.05], h: [.12, .02, .5], r: .05, c: '#ff6a4a' }, { a: [0, .22, .5], b: [0, .42, .62], r: .06, c: '#ff6a4a', k: .06 }], { res: 30, ...o }); k.box(.2, .02, .74, { c: '#2b3148', p: [0, .275, -.08], rad: .01 }); k.rod([0, .3, .6], [0, 1.18, .44], .038, { c: '#dfe7f2', m: 'metal', n: 10 }); k.rod([-.34, 1.18, .44], [.34, 1.18, .44], .032, { c: '#dfe7f2', m: 'metal', n: 8 }); for (const s of [-1, 1]) { k.cap(.052, .15, { c: '#ffc23d', ...o, p: [s * .29, 1.18, .44], r: [0, 0, PI / 2], n: 8 }); k.rod([s * .34, 1.16, .42], [s * .38, .98, .34], .012, { c: ['#4fb6e8', '#ff6f91'][s > 0 ? 1 : 0], n: 4 }); } k.sph(.06, { c: '#ffd23d', m: 'metal', p: [.12, 1.24, .46], n: 10 }); for (const z of [.68, -.62]) { k.tor(.13, .05, { c: '#2a2a32', p: [0, .16, z], r: [0, PI / 2, 0], n: 8, n2: 18 }); k.cyl(.09, .09, .07, { c: '#ffc23d', ...o, p: [0, .16, z], r: [0, 0, PI / 2], n: 12 }); } k.box(.13, .03, .3, { c: '#e2323b', ...o, p: [0, .34, -.6], r: [.25, 0, 0], rad: .01 }); return k.build(MATS);
}
// ---------- somebody is in there: two eyes over the grass ----------
export function peeker() {
  const g = new THREE.Group(), k = new Kit(), o = { m: 'gloss' }; for (const s of [-1, 1]) { k.sph(.2, { c: '#ffffff', ...o, p: [s * .21, 0, 0], s: [.9, 1.15, .8], n: 16 }); k.sph(.11, { c: '#2a1a33', ...o, p: [s * .19, -.01, .11], s: [.9, 1.2, .7], n: 12 }); k.sph(.035, { c: '#ffffff', m: 'glow', p: [s * .19 - .03, .05, .185], n: 8 }); k.box(.3, .06, .07, { c: '#2a1a33', ...o, p: [s * .23, .25, .08], r: [0, 0, s * .38], rad: .02 }); } const q = k.build(MATS); g.add(q); g.visible = false; let t = 0; g.up = 0;
  g.tick = (dt, on, P) => { t += dt; g.up += ((on ? 1 : 0) - g.up) * Math.min(1, dt * (on ? 5 : 9)); g.visible = g.up > .03; if (!g.visible) return; q.position.y = lerp(-.4, .98 + Math.sin(t * 2.3) * .13, g.up) - (Math.sin(t * 1.1) > .88 ? .5 : 0); g.rotation.y = Math.atan2(P.x - g.position.x, P.z - g.position.z); const b = (t * .6) % 1 < .06 ? .12 : 1; q.scale.set(1.15, 1.15 * b, 1.15); }; return g;
}
// ---------- balls and cones he can kick, trampolines, goals ----------
export function rollBalls(W, dt, P, ev) {
  for (const b of W.balls) {
    const dx = b.x - P.x, dz = b.z - P.z, d = Math.hypot(dx, dz), hit = b.r + .42; if (P.on && d < hit && Math.abs(P.y - b.y) < .9) { const n = d > .01 ? [dx / d, dz / d] : [Math.cos(P.face), Math.sin(P.face)], sp = Math.max(1.2, P.vx * n[0] + P.vz * n[1]); b.x = P.x + n[0] * hit; b.z = P.z + n[1] * hit; if (!b.cool) { b.cool = .25; const f = b.cone ? .7 : 1.55; b.vx = n[0] * sp * f; b.vz = n[1] * sp * f; b.vy = b.cone ? 1.6 : 1.4 + sp * .38; ev.kick(b, sp); if (b.cone) b.want = PI / 2; } }
    if (b.cool) b.cool = Math.max(0, b.cool - dt); const v = Math.hypot(b.vx, b.vz), moving = v > .05 || b.y > .01 || b.vy > 0; if (b.cone) { b.tip += ((b.want || 0) - b.tip) * Math.min(1, dt * 9); if (b.want && !moving && (b.rest = (b.rest || 0) + dt) > 7) { b.want = 0; b.rest = 0; } }
    if (moving) { b.vy -= 15 * dt; b.y += b.vy * dt; if (b.y < 0) { b.y = 0; b.vy = b.vy < -1.4 ? -b.vy * .52 : 0; } const f = Math.exp(-(b.cone ? 3.2 : b.y > 0 ? .3 : .95) * dt); b.vx *= f; b.vz *= f; const x0 = b.x, z0 = b.z; b.x += b.vx * dt; b.z += b.vz * dt; const p = { x: b.x, z: b.z }; if (W.push(p, b.r, b.y, b.r * 2)) { const nx = p.x - b.x, nz = p.z - b.z, L = Math.hypot(nx, nz) || 1, dot = (b.vx * nx + b.vz * nz) / L; if (dot < 0) { b.vx -= 1.6 * dot * nx / L; b.vz -= 1.6 * dot * nz / L; } b.x = p.x; b.z = p.z; } if (W.bounds) { b.x = cl(b.x, W.bounds[0] + 1.5, W.bounds[1] - 1.5); b.z = cl(b.z, W.bounds[2] + 1.5, W.bounds[3] - 1.5); }
      if (!b.cone) { const mx = b.x - x0, mz = b.z - z0, L = Math.hypot(mx, mz); if (L > 1e-5) b.m.quaternion.premultiply(Q.setFromAxisAngle(P3.set(mz / L, 0, -mx / L), L / b.r)); for (const g of W.goals) if (b.x > g.x0 && b.x < g.x1 && b.z > g.z0 && b.z < g.z1 && b.y < 2.2 && !b.goal) { b.goal = 1; ev.goal(b); } } }
    if (b.goal && (b.goal += dt) > 3.4) { b.goal = 0; b.x = b.home[0]; b.z = b.home[1]; b.y = 3; b.vx = b.vz = b.vy = 0; } b.home ||= [b.x, b.z]; b.m.position.set(b.x, b.y + (b.cone ? Math.sin(b.tip) * .2 : b.r), b.z); if (b.cone) b.m.rotation.set(b.tip, b.ry ||= rnd(0, TAU), 0, 'YXZ');
  }
}
