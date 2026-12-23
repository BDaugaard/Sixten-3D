// Modelling toolkit: everything in the game is sculpted here in code.
// Props are merged per material with vertex colours, so a whole world is a handful of draw calls.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const rim = { color: { value: new THREE.Color('#fff2d8') }, power: { value: 0.35 } };
export const wind = { value: 0 };
// see-through: anything right in front of the lens, or between the lens and Sixten, dissolves
export const cut = { p: { value: new THREE.Vector3(0, 0, -10) }, r: { value: 1.25 }, n: { value: 2.2 }, a: { value: new THREE.Vector4(0, 0, 0, 1e9) }, b: { value: new THREE.Vector4(0, 0, 0, 1e9) } }; // a, b: walls the camera has slipped through (view space)
const CUT = `{ vec3 cP = -vViewPosition; if (dot(uCutA.xyz, cP) > uCutA.w || dot(uCutB.xyz, cP) > uCutB.w) discard; float cN = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715))));
  float cK = smoothstep(uCutN * .4, uCutN, length(cP)), cT = dot(cP, uCutP) / dot(uCutP, uCutP);
  if (cT > 0. && cT < .93) cK = min(cK, smoothstep(uCutR * .5, uCutR, length(cP - uCutP * cT) + max(0., cT - .8) * 5.));
  if (cK < cN) discard; }`;
export const cutU = sh => { sh.uniforms.uCutP = cut.p; sh.uniforms.uCutR = cut.r; sh.uniforms.uCutN = cut.n; sh.uniforms.uCutA = cut.a; sh.uniforms.uCutB = cut.b; sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uCutP; uniform float uCutR, uCutN; uniform vec4 uCutA, uCutB;').replace('#include <map_fragment>', CUT + '\n#include <map_fragment>'); };

export function rng(seed) { let s = seed >>> 0 || 1; return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
export const V = (x, y, z) => new THREE.Vector3(x, y, z);
const tmpC = new THREE.Color();
export const col = h => { tmpC.set(h); return [tmpC.r, tmpC.g, tmpC.b]; };

export function addRim(mat, amount = 1, see = false) {
  mat.onBeforeCompile = sh => {
    if (see) cutU(sh);
    sh.uniforms.uRimC = rim.color; sh.uniforms.uRimP = rim.power;
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform vec3 uRimC; uniform float uRimP;')
      .replace('#include <opaque_fragment>', `float rimF = pow(1.0 - saturate(dot(normal, normalize(vViewPosition))), 3.0);
        outgoingLight += uRimC * rimF * uRimP * ${amount.toFixed(2)} * (0.35 + diffuseColor.rgb);
        #include <opaque_fragment>`);
  };
  mat.customProgramCacheKey = () => 'rim' + amount + see;
  return mat;
}
export function makeMats(see = false) {
  const S = (o, r) => addRim(new THREE.MeshStandardMaterial({ vertexColors: true, ...o }), r, see);
  return {
    matte: S({ roughness: .82, envMapIntensity: .75 }, .8),
    gloss: S({ roughness: .34, envMapIntensity: 1 }, 1.2),
    metal: S({ roughness: .3, metalness: .55, envMapIntensity: 1.25 }, 1),
    glow: new THREE.MeshBasicMaterial({ vertexColors: true }),
    glass: S({ roughness: .08, metalness: .1, envMapIntensity: 1.8 }, 1.6),
  };
}
export const MATS = makeMats(true);
export const TEXD = new Set(); // names of materials that use a painted texture (their geometry keeps its uv)
export const texMat = (map, o = {}) => addRim(new THREE.MeshStandardMaterial({ map, roughness: .85, envMapIntensity: .7, ...o }), .5);

const E = new THREE.Euler(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), S3 = new THREE.Vector3(), M = new THREE.Matrix4();
export function mat4(o = {}) {
  const p = o.p || [0, 0, 0], r = o.r || [0, 0, 0], s = o.s == null ? [1, 1, 1] : typeof o.s === 'number' ? [o.s, o.s, o.s] : o.s;
  return new THREE.Matrix4().compose(P.set(...p), Q.setFromEuler(E.set(...r)), S3.set(...s));
}

export class Kit {
  constructor(o = {}) { this.b = {}; this.M = new THREE.Matrix4(); this.ao = o.ao ?? 0; this.ch = o.chunk || 0; }
  at(o, fn) { const old = this.M; this.M = old.clone().multiply(mat4(o)); fn(this); this.M = old; return this; }
  add(geo, o = {}) {
    if (!geo.index) { const n = geo.attributes.position.count, ix = new (n > 65535 ? Uint32Array : Uint16Array)(n); for (let i = 0; i < n; i++) ix[i] = i; geo.setIndex(new THREE.BufferAttribute(ix, 1)); }
    for (const k of Object.keys(geo.attributes)) if (!['position', 'normal', 'color'].includes(k) && !(k === 'uv' && TEXD.has(o.m))) geo.deleteAttribute(k);
    const pos = geo.attributes.position, n = pos.count;
    if (!geo.attributes.color || o.c) {
      const a = col(o.c || '#ffffff'), b = o.c2 ? col(o.c2) : a, arr = new Float32Array(n * 3);
      let lo = 1e9, hi = -1e9; if (o.c2) for (let i = 0; i < n; i++) { const y = pos.getY(i); lo = Math.min(lo, y); hi = Math.max(hi, y); }
      for (let i = 0; i < n; i++) { const t = o.c2 ? (pos.getY(i) - lo) / (hi - lo || 1) : 1; for (let j = 0; j < 3; j++) arr[i * 3 + j] = b[j] + (a[j] - b[j]) * t; }
      geo.setAttribute('color', new THREE.BufferAttribute(arr, 3));
    }
    M.multiplyMatrices(this.M, mat4(o)); geo.applyMatrix4(M);
    if (M.determinant() < 0) { const ix = geo.index.array; for (let i = 0; i < ix.length; i += 3) { const t = ix[i]; ix[i] = ix[i + 1]; ix[i + 1] = t; } }
    if (this.ao && o.m !== 'glow') { const c = geo.attributes.color; for (let i = 0; i < n; i++) { const y = pos.getY(i); if (y < .7) { const f = 1 - this.ao * (1 - Math.max(0, y) / .7) ** 2; c.setXYZ(i, c.getX(i) * f, c.getY(i) * f, c.getZ(i) * f); } } }
    if (o.wuv) { const nr = geo.attributes.normal, uv = geo.attributes.uv, q = 1 / o.wuv; for (let i = 0; i < n; i++) { const ax = Math.abs(nr.getX(i)), ay = Math.abs(nr.getY(i)), az = Math.abs(nr.getZ(i)); ay > ax && ay > az ? uv.setXY(i, pos.getX(i) * q, pos.getZ(i) * q) : ax > az ? uv.setXY(i, pos.getZ(i) * q, pos.getY(i) * q) : uv.setXY(i, pos.getX(i) * q, pos.getY(i) * q); } }
    let key = o.m || 'matte'; if (this.ch) { let s = 0, z = 0, c = 0; for (let i = 0; i < n; i += 5) { s += pos.getX(i); z += pos.getZ(i); c++; } key += '|' + Math.floor(s / c / this.ch) + ',' + Math.floor(z / c / this.ch); } (this.b[key] ||= []).push(geo); return this;
  }
  box(w, h, d, o = {}) { const r = o.rad ?? Math.min(.07, Math.min(w, h, d) * .28), g = r <= .004 ? new THREE.BoxGeometry(w, h, d) : new RoundedBoxGeometry(w, h, d, o.seg || (r < .045 ? 1 : 2), r); if (o.tp) { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const f = o.tp + (1 - o.tp) * (p.getY(i) / h + .5); p.setX(i, p.getX(i) * f); p.setZ(i, p.getZ(i) * f); } } return this.add(g, o); }
  flat(w, h, d, o = {}) { return this.add(new THREE.BoxGeometry(w, h, d), o); }
  sph(r, o = {}) { return this.add(new THREE.SphereGeometry(r, o.n || 20, o.n2 || Math.ceil((o.n || 20) * .7)), o); }
  cap(r, l, o = {}) { return this.add(new THREE.CapsuleGeometry(r, l, 5, o.n || 12), o); }
  cyl(rt, rb, h, o = {}) { // rounded rims
    const e = Math.min(o.rad ?? .04, h * .45, Math.max(rt, .001) * .6 + .001), n = o.n || 18, pts = [new THREE.Vector2(0, -h / 2)];
    const arc = (r, y, a0) => { for (let i = 0; i <= 3; i++) { const a = a0 + i / 3 * Math.PI / 2; pts.push(new THREE.Vector2(Math.max(0, r - e + Math.cos(a) * e), y + Math.sin(a) * e)); } };
    arc(rb, -h / 2 + e, -Math.PI / 2); arc(rt, h / 2 - e, 0); pts.push(new THREE.Vector2(0, h / 2));
    return this.add(new THREE.LatheGeometry(pts, n), o);
  }
  rod(a, b, r, o = {}) { const A = V(...a), B = V(...b), d = B.clone().sub(A), L = d.length(); const g = new THREE.CylinderGeometry(o.r2 ?? r, r, L, o.n || 8, 1, !o.capd); g.applyMatrix4(new THREE.Matrix4().compose(A.add(B).multiplyScalar(.5), new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize()), V(1, 1, 1))); return this.add(g, o); }
  tor(R, r, o = {}) { return this.add(new THREE.TorusGeometry(R, r, o.n || 8, o.n2 || 24, o.arc || Math.PI * 2), o); }
  lathe(pts, o = {}) { return this.add(new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), o.n || 24), o); }
  tube(pts, r, o = {}) { return this.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => V(...p)), !!o.closed), o.n || 32, r, o.n2 || 8, !!o.closed), o); }
  ext(shape, depth, o = {}) { const bev = o.bev ?? .02; return this.add(new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: bev > 0, bevelSize: bev, bevelThickness: bev, bevelSegments: 2, curveSegments: o.cs || 8, steps: 1 }), o); }
  sdf(prims, o = {}) { return this.add(sdfGeo(prims, o), o); }
  build(mats = MATS, o = {}) {
    const g = new THREE.Group();
    for (const k in this.b) {
      const geo = mergeGeometries(this.b[k]); this.b[k].forEach(x => x.dispose());
      const mk = k.split('|')[0], m = new THREE.Mesh(geo, mats[mk]); m.castShadow = o.cast ?? (mk !== 'glow' && mk !== 'glass'); m.receiveShadow = o.recv ?? mk !== 'glow'; m.name = mk; geo.computeBoundingSphere(); g.add(m);
    }
    this.b = {}; return g;
  }
}
export const starShape = (R = 1, r = .5, n = 5) => { const s = new THREE.Shape(); for (let i = 0; i < n * 2; i++) { const a = Math.PI / 2 + i * Math.PI / n, q = i % 2 ? r : R; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q); } s.closePath(); return s; };
export const rrShape = (w, h, r) => { const s = new THREE.Shape(), x = -w / 2, y = -h / 2; s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h); s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r); s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y); return s; };

// ---------- clay sculpting: smooth-blended shapes turned into a mesh (surface nets) ----------
// prim: {a,b,r,r2} tapered capsule | {p,r} sphere | {p,e:[x,y,z]} ellipsoid | {p,h:[x,y,z],r} rounded box ; c colour, k blend, sub
export function sdfGeo(prims, { res = 40, k = .08, pad = .05, cs = 26 } = {}) {
  const P = prims.map(q => ({ ...q, col: col(q.c || '#fff'), k: q.k ?? k }));
  const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
  for (const q of P) if (!q.sub) for (let i = 0; i < 3; i++) {
    const c = q.a ? [q.a, q.b] : [q.p, q.p], e = q.a ? [q.r, q.r2 ?? q.r] : q.e ? [q.e[i], q.e[i]] : q.h ? [q.h[i] + q.r, q.h[i] + q.r] : [q.r, q.r];
    lo[i] = Math.min(lo[i], c[0][i] - e[0], c[1][i] - e[1]); hi[i] = Math.max(hi[i], c[0][i] + e[0], c[1][i] + e[1]);
  }
  const span = Math.max(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]) + pad * 2, h = span / res;
  for (let i = 0; i < 3; i++) lo[i] -= pad;
  const N = [0, 1, 2].map(i => Math.ceil((hi[i] - lo[i] + pad) / h) + 2);
  const one = (q, x, y, z) => {
    if (q.a) { const bx = q.b[0] - q.a[0], by = q.b[1] - q.a[1], bz = q.b[2] - q.a[2], px = x - q.a[0], py = y - q.a[1], pz = z - q.a[2]; let t = (px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz); t = t < 0 ? 0 : t > 1 ? 1 : t; const dx = px - bx * t, dy = py - by * t, dz = pz - bz * t; return Math.sqrt(dx * dx + dy * dy + dz * dz) - (q.r + ((q.r2 ?? q.r) - q.r) * t); }
    const px = x - q.p[0], py = y - q.p[1], pz = z - q.p[2];
    if (q.e) { const a = px / q.e[0], b = py / q.e[1], c = pz / q.e[2], k0 = Math.sqrt(a * a + b * b + c * c), a2 = a / q.e[0], b2 = b / q.e[1], c2 = c / q.e[2], k1 = Math.sqrt(a2 * a2 + b2 * b2 + c2 * c2); return k1 < 1e-6 ? -Math.min(...q.e) : k0 * (k0 - 1) / k1; }
    if (q.h) { const dx = Math.abs(px) - q.h[0], dy = Math.abs(py) - q.h[1], dz = Math.abs(pz) - q.h[2], ax = Math.max(dx, 0), ay = Math.max(dy, 0), az = Math.max(dz, 0); return Math.sqrt(ax * ax + ay * ay + az * az) + Math.min(Math.max(dx, dy, dz), 0) - q.r; }
    return Math.sqrt(px * px + py * py + pz * pz) - q.r;
  };
  const f = (x, y, z) => { let d = 1e3; for (const q of P) { const e = one(q, x, y, z), kk = q.k; if (q.sub) { const t = Math.max(0, Math.min(1, .5 - .5 * (d + e) / kk)); d = d + (-e - d) * t + kk * t * (1 - t); } else if (e - d > kk) continue; else { const t = Math.max(0, Math.min(1, .5 + .5 * (e - d) / kk)); d = e + (d - e) * t - kk * t * (1 - t); } } return d; };
  const [nx, ny, nz] = N, F = new Float32Array(nx * ny * nz);
  for (let z = 0, i = 0; z < nz; z++) for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++, i++) F[i] = f(lo[0] + x * h, lo[1] + y * h, lo[2] + z * h);
  const id = new Int32Array(nx * ny * nz).fill(-1), pos = [], nor = [], colr = [], ix = [], sx = 1, sy = nx, sz = nx * ny;
  const cor = [0, sx, sy, sx + sy, sz, sx + sz, sy + sz, sx + sy + sz], ed = [[0, 1], [0, 2], [0, 4], [1, 3], [1, 5], [2, 3], [2, 6], [3, 7], [4, 5], [4, 6], [5, 7], [6, 7]];
  for (let z = 0; z < nz - 1; z++) for (let y = 0; y < ny - 1; y++) for (let x = 0; x < nx - 1; x++) {
    const i = x + y * sy + z * sz; let m = 0; for (let c = 0; c < 8; c++) if (F[i + cor[c]] < 0) m |= 1 << c; if (m === 0 || m === 255) continue;
    let px = 0, py = 0, pz = 0, n = 0;
    for (const [a, b] of ed) { if (((m >> a) & 1) === ((m >> b) & 1)) continue; const va = F[i + cor[a]], t = va / (va - F[i + cor[b]]); px += (a & 1) + ((b & 1) - (a & 1)) * t; py += ((a >> 1) & 1) + (((b >> 1) & 1) - ((a >> 1) & 1)) * t; pz += (a >> 2) + ((b >> 2) - (a >> 2)) * t; n++; }
    const X = lo[0] + (x + px / n) * h, Y = lo[1] + (y + py / n) * h, Z = lo[2] + (z + pz / n) * h; id[i] = pos.length / 3; pos.push(X, Y, Z);
    const e = h * .6; let gx = f(X + e, Y, Z) - f(X - e, Y, Z), gy = f(X, Y + e, Z) - f(X, Y - e, Z), gz = f(X, Y, Z + e) - f(X, Y, Z - e); const L = Math.hypot(gx, gy, gz) || 1; nor.push(gx / L, gy / L, gz / L);
    let wr = 0, wg = 0, wb = 0, w = 0; for (const q of P) { if (q.sub) continue; const ww = Math.exp(-Math.max(-.02, one(q, X, Y, Z)) * cs) * (q.w || 1); wr += q.col[0] * ww; wg += q.col[1] * ww; wb += q.col[2] * ww; w += ww; } colr.push(wr / w, wg / w, wb / w);
  }
  const quad = (a, b, c, d, flip) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; flip ? ix.push(a, c, b, b, c, d) : ix.push(a, b, c, b, d, c); };
  for (let z = 1; z < nz - 1; z++) for (let y = 1; y < ny - 1; y++) for (let x = 1; x < nx - 1; x++) {
    const i = x + y * sy + z * sz, a = F[i] < 0;
    if (a !== F[i + sx] < 0) quad(id[i - sy - sz], id[i - sz], id[i - sy], id[i], !a);
    if (a !== F[i + sy] < 0) quad(id[i - sx - sz], id[i - sx], id[i - sz], id[i], !a);
    if (a !== F[i + sz] < 0) quad(id[i - sx - sy], id[i - sy], id[i - sx], id[i], !a);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(colr, 3)); g.setIndex(ix);
  return g;
}

// ---------- painted textures ----------
if (!CanvasRenderingContext2D.prototype.roundRect) CanvasRenderingContext2D.prototype.roundRect = function (x, y, w, h, r) { r = Math.min(r, w / 2, h / 2); this.moveTo(x + r, y); this.arcTo(x + w, y, x + w, y + h, r); this.arcTo(x + w, y + h, x, y + h, r); this.arcTo(x, y + h, x, y, r); this.arcTo(x, y, x + w, y, r); this.closePath(); };
export function tex(w, h, draw, o = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); if (!o.data) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = o.aniso ?? 8;
  if (o.rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...o.rep); } return t;
}
export const speckle = (g, w, h, n, cols, s0, s1, seed = 7, a = .35) => { const r = rng(seed); for (let i = 0; i < n; i++) { g.globalAlpha = a * (.4 + r() * .6); g.fillStyle = cols[(r() * cols.length) | 0]; const s = s0 + r() * (s1 - s0), x = r() * w, y = r() * h; for (const dx of [0, -w, w]) for (const dy of [0, -h, h]) { if (x + dx < -s || x + dx > w + s || y + dy < -s || y + dy > h + s) continue; g.beginPath(); g.ellipse(x + dx, y + dy, s, s * (.6 + r() * .1), 0, 0, 7); g.fill(); } } g.globalAlpha = 1; };
// bumps for bricks, tiles and sand, worked out from a painted height picture
export function bumps(c, k = 2) { const w = c.width, h = c.height, s = c.getContext('2d').getImageData(0, 0, w, h).data, o = document.createElement('canvas'); o.width = w; o.height = h; const g = o.getContext('2d'), im = g.createImageData(w, h), d = im.data, H = (x, y) => s[(((y + h) % h) * w + ((x + w) % w)) * 4] / 255; for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i += 4) { const nx = (H(x - 1, y) - H(x + 1, y)) * k, ny = (H(x, y + 1) - H(x, y - 1)) * k, q = 1 / Math.hypot(nx, ny, 1); d[i] = (nx * q * .5 + .5) * 255; d[i + 1] = (ny * q * .5 + .5) * 255; d[i + 2] = (q * .5 + .5) * 255; d[i + 3] = 255; } g.putImageData(im, 0, 0); const t = new THREE.CanvasTexture(o); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t; }
export function dispose(root) { root.traverse(o => { if (o.geometry && !o.geometry.userData.keep) o.geometry.dispose(); const ms = Array.isArray(o.material) ? o.material : o.material ? [o.material] : []; for (const m of ms) { if (Object.values(MATS).includes(m) || m.userData.keep) continue; if (m.map && !m.map.userData.keep) m.map.dispose(); m.dispose(); } if (o.isInstancedMesh) o.dispose(); }); root.removeFromParent(); }
