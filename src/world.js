// A place Sixten can walk around in: scenery batches plus everything he can bump into, stand on or find.
import * as THREE from 'three';
import { Kit, MATS, dispose } from './kit.js';
const CELL = 4, PEEK = 3.6;

export class World {
  constructor(name, o = {}) {
    this.name = name; this.G = new THREE.Group(); this.k = new Kit({ ao: .3, chunk: o.chunk || 26 }); this.L = new Kit({ chunk: 48 }); this.tk = new Kit({ chunk: 0 }); this.gk = new Kit({ chunk: 0 }); this.top = new THREE.Group(); // top = hidden on the map picture (ceilings)
    this.ticks = []; this.cols = []; this.grid = new Map(); this.ramps = []; this.items = []; this.patches = []; this.folk = []; this.balls = []; this.gates = {}; this.arenas = {}; this.bosses = {}; this.doors = []; this.zones = []; this.rides = []; this.pads = []; this.goals = []; this.signs = [];
  }
  // h = how high it blocks (99 = never climbable), cam = how high it blocks the camera (0 = not at all)
  box(x, z, w, d, h = 99, o = {}) { const c = Math.cos(o.ry || 0), s = Math.sin(o.ry || 0), q = { b: 1, x, z, hw: w / 2, hd: d / 2, c, s, y0: o.y0 || 0, y1: h, cam: o.cam || 0, gate: o.gate, soft: o.soft, out: o.out }; this.cols.push(q); return q; }
  circ(x, z, r, h = 99, o = {}) { const q = { b: 0, x, z, r, y0: o.y0 || 0, y1: h, cam: o.cam || 0, gate: o.gate }; this.cols.push(q); return q; }
  ramp(x0, x1, z0, z1, ya, yb, ax = 'z') { this.ramps.push({ x0, x1, z0, z1, ya, yb, ax }); } // height ya at the low end of ax, yb at the high end
  fin() {
    this.G.add(this.k.build()); this.G.add(this.L.build(MATS, { cast: false })); this.top.add(this.tk.build(MATS, { cast: false }), this.gk.build()); this.G.add(this.top); this.index(); return this;
  }
  index() { this.grid.clear(); for (const c of this.cols) this.enter(c); }
  enter(c) { const m = 1.2, ex = c.b ? Math.abs(c.c) * c.hw + Math.abs(c.s) * c.hd : c.r, ez = c.b ? Math.abs(c.s) * c.hw + Math.abs(c.c) * c.hd : c.r; for (let i = Math.floor((c.x - ex - m) / CELL); i <= Math.floor((c.x + ex + m) / CELL); i++) for (let j = Math.floor((c.z - ez - m) / CELL); j <= Math.floor((c.z + ez + m) / CELL); j++) { const k = i * 4096 + j; let a = this.grid.get(k); if (!a) this.grid.set(k, a = []); a.push(c); } }
  leave(c) { for (const a of this.grid.values()) { const i = a.indexOf(c); if (i >= 0) a.splice(i, 1); } const i = this.cols.indexOf(c); if (i >= 0) this.cols.splice(i, 1); }
  near(x, z) { return this.grid.get(Math.floor(x / CELL) * 4096 + Math.floor(z / CELL)) || []; }
  // push a circle of radius r at height y out of whatever it overlaps
  push(p, r, y = 0, tall = 1.6) {
    let hit = null;
    for (let n = 0; n < 3; n++) { let any = false; for (const c of this.near(p.x, p.z)) { if (y >= c.y1 - .32 || y + tall < c.y0) continue; const dx = p.x - c.x, dz = p.z - c.z;
      if (c.b) { const lx = dx * c.c - dz * c.s, lz = dx * c.s + dz * c.c, qx = Math.max(-c.hw, Math.min(c.hw, lx)), qz = Math.max(-c.hd, Math.min(c.hd, lz)); let ex = lx - qx, ez = lz - qz, d = Math.hypot(ex, ez); if (d >= r) continue; let nx, nz; if (d > 1e-5) { const k = r / d; nx = qx + ex * k; nz = qz + ez * k; } else { const a = c.hw - Math.abs(lx), b = c.hd - Math.abs(lz); if (a < b) { nx = (lx < 0 ? -1 : 1) * (c.hw + r); nz = lz; } else { nx = lx; nz = (lz < 0 ? -1 : 1) * (c.hd + r); } } p.x = c.x + nx * c.c + nz * c.s; p.z = c.z - nx * c.s + nz * c.c; any = true; hit = c; }
      else { const d = Math.hypot(dx, dz), R = r + c.r; if (d >= R) continue; const k = d > 1e-4 ? R / d : 0; if (k) { p.x = c.x + dx * k; p.z = c.z + dz * k; } else p.x = c.x + R; any = true; hit = c; } } if (!any) break; }
    return hit;
  }
  inside(c, x, z, m = 0) { const dx = x - c.x, dz = z - c.z; if (!c.b) return dx * dx + dz * dz < (c.r + m) ** 2; return Math.abs(dx * c.c - dz * c.s) < c.hw + m && Math.abs(dx * c.s + dz * c.c) < c.hd + m; }
  // the highest thing under a foot that is at height y
  floor(x, z, y) { let f = 0; for (const r of this.ramps) if (x >= r.x0 && x <= r.x1 && z >= r.z0 && z <= r.z1) { const t = r.ax === 'z' ? (z - r.z0) / (r.z1 - r.z0) : (x - r.x0) / (r.x1 - r.x0), h = r.ya + (r.yb - r.ya) * t; if (h <= y + .5 && h > f) f = h; } for (const c of this.near(x, z)) if (c.y1 < 50 && c.y1 <= y + .34 && c.y1 > f && this.inside(c, x, z, .16)) f = c.y1; return f; }
  // how far a camera can pull back from a to b (0..1) before it meets a wall
  // (the outer walls of a room are only painted on the inside, so there it may slip through a few steps and look in)
  sight(ax, ay, az, bx, by, bz, m = .3) { const n = 26, L = Math.hypot(bx - ax, by - ay, bz - az) || 1; let o = 1; this.outside = 1; for (let i = 1; i <= n; i++) { const t = i / n, x = ax + (bx - ax) * t, y = ay + (by - ay) * t, z = az + (bz - az) * t; if (t > o + PEEK / L) return o + PEEK / L; for (const c of this.near(x, z)) if (c.cam && y < c.cam && y > c.y0 - m && this.inside(c, x, z, m)) { if (!c.out) return Math.min((i - 1) / n, o + PEEK / L); if (o === 1) this.outside = o = (i - 1) / n; } } return Math.min(1, o + PEEK / L); }
  free(x, z, r) { for (const c of this.near(x, z)) if (this.inside(c, x, z, r) && c.y1 > .3) return false; return true; }
  dispose() { dispose(this.G); }
}
