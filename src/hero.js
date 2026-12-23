// Sir Sixten: blond, blue-eyed, six years old, and very good at maths.
import * as THREE from 'three';
import { Kit, MATS, makeMats, tex, starShape, rrShape, V } from './kit.js';

const lerp = (a, b, t) => a + (b - a) * t, cl = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, sm = t => t * t * (3 - 2 * t);
const keys = (t, ks) => { for (let i = 1; i < ks.length; i++) if (t <= ks[i][0]) { const a = ks[i - 1], b = ks[i]; return lerp(a[1], b[1], sm(cl((t - a[0]) / (b[0] - a[0])))); } return ks[ks.length - 1][1]; };

export function face(mode, o = {}) {
  const N = o.size || 512, IR = o.iris || ['#0f3f9c', '#2a7df0', '#8fe0ff', '#0c2c70', '#0a1c44'], BR = o.brow || '#c98a2c', LA = o.lash || '#5a3216';
  return tex(N, N, g => { g.scale(N / 512, N / 512);
    g.lineCap = g.lineJoin = 'round';
    const both = f => { for (const s of [-1, 1]) { g.save(); g.translate(256 + s * 98, 236); g.scale(s, 1); f(s); g.restore(); } };
    for (const s of [-1, 1]) { const x = 256 + s * 158, gr = g.createRadialGradient(x, 330, 4, x, 330, 52); gr.addColorStop(0, 'rgba(255,120,104,.62)'); gr.addColorStop(1, 'rgba(255,120,104,0)'); g.fillStyle = gr; g.fillRect(x - 60, 270, 120, 120); }
    if (mode === 'normal' || mode === 'brave' || mode === 'wow') {
      const h = mode === 'wow' ? 66 : 58;
      both(s => {
        g.fillStyle = '#fff'; g.beginPath(); g.ellipse(0, 0, 43, h, 0, 0, 7); g.fill();
        g.save(); g.beginPath(); g.ellipse(0, 0, 43, h, 0, 0, 7); g.clip();
        const ix = -5 * 1, r = mode === 'wow' ? 30 : 36, gr = g.createLinearGradient(0, -46, 0, 50); gr.addColorStop(0, IR[0]); gr.addColorStop(.5, IR[1]); gr.addColorStop(1, IR[2]);
        g.fillStyle = gr; g.beginPath(); g.ellipse(ix, 5, r, r * 1.3, 0, 0, 7); g.fill(); g.lineWidth = 5; g.strokeStyle = IR[3]; g.stroke();
        g.fillStyle = IR[4]; g.beginPath(); g.ellipse(ix, 5, r * .46, r * .66, 0, 0, 7); g.fill();
        g.restore(); g.fillStyle = '#fff'; g.beginPath(); g.ellipse(s * -13 + ix, -15, 13, 16, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(s * 14 + ix, 25, 6.5, 8, 0, 0, 7); g.fill();
        g.strokeStyle = LA; g.lineWidth = 13; g.beginPath(); g.moveTo(-42, -h * .5); g.quadraticCurveTo(-4, -h * 1.32, 42, -h * .42); g.lineTo(52, -h * .56); g.stroke();
        g.strokeStyle = BR; g.lineWidth = 17; g.beginPath(); if (mode === 'brave') { g.moveTo(-46, -66); g.quadraticCurveTo(0, -92, 48, -100); } else { const u = mode === 'wow' ? 16 : 0; g.moveTo(-38, -92 - u); g.quadraticCurveTo(4, -114 - u, 46, -88 - u); } g.stroke();
      });
    }
    if (mode === 'blink' || mode === 'happy') both(() => { g.strokeStyle = LA; g.lineWidth = 15; g.beginPath(); if (mode === 'happy') { g.moveTo(-40, 14); g.quadraticCurveTo(0, -46, 40, 14); } else { g.moveTo(-40, 6); g.quadraticCurveTo(0, 32, 42, 4); } g.stroke(); g.strokeStyle = BR; g.lineWidth = 17; g.beginPath(); const u = mode === 'happy' ? 14 : 0; g.moveTo(-38, -88 - u); g.quadraticCurveTo(4, -110 - u, 46, -84 - u); g.stroke(); });
    if (mode === 'hurt') both(() => { g.strokeStyle = LA; g.lineWidth = 15; g.beginPath(); g.moveTo(36, -34); g.lineTo(-30, 2); g.lineTo(36, 34); g.stroke(); g.strokeStyle = BR; g.lineWidth = 17; g.beginPath(); g.moveTo(-34, -86); g.quadraticCurveTo(4, -84, 44, -62); g.stroke(); });
    g.strokeStyle = '#8a3b24'; g.lineWidth = 10;
    if (mode === 'happy') { g.fillStyle = '#9c2f2a'; g.beginPath(); g.moveTo(206, 344); g.quadraticCurveTo(256, 358, 306, 344); g.quadraticCurveTo(300, 420, 256, 420); g.quadraticCurveTo(212, 420, 206, 344); g.fill(); g.fillStyle = '#ff8f86'; g.beginPath(); g.ellipse(256, 402, 26, 15, 0, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(214, 348); g.quadraticCurveTo(256, 360, 298, 348); g.lineTo(294, 360); g.quadraticCurveTo(256, 372, 218, 360); g.fill(); }
    else if (mode === 'wow') { g.fillStyle = '#9c2f2a'; g.beginPath(); g.ellipse(256, 376, 20, 27, 0, 0, 7); g.fill(); }
    else if (mode === 'hurt') { g.beginPath(); g.moveTo(222, 382); g.quadraticCurveTo(239, 360, 256, 380); g.quadraticCurveTo(273, 400, 290, 376); g.stroke(); }
    else if (mode === 'brave') { g.beginPath(); g.moveTo(226, 366); g.quadraticCurveTo(262, 388, 292, 358); g.stroke(); }
    else { g.beginPath(); g.moveTo(222, 360); g.quadraticCurveTo(256, 392, 290, 360); g.stroke(); }
  }, { aniso: 8 });
}

export const R = .45, warp = (geo, k = 1) => { const p = geo.attributes.position; for (let i = 0; i < p.count; i++) { let x = p.getX(i) / R, y = p.getY(i) / R, z = p.getZ(i) / R; const ch = Math.exp(-((y + .38) ** 2) / .14); x *= 1.03 + .07 * ch; z *= .95 + .04 * ch; const j = y < -.45 ? (-.45 - y) * .55 : 0; x *= 1 - j; z *= 1 - j * .6; y *= .95; p.setXYZ(i, x * R * k, y * R * k, z * R * k); } geo.computeVertexNormals(); return geo; };

export function buildHero() {
  const mats = makeMats(), root = new THREE.Group(), body = new THREE.Group(), hips = new THREE.Group(), torso = new THREE.Group(), head = new THREE.Group();
  root.add(body); body.add(hips); hips.add(torso); torso.add(head);
  const SK = '#ffdcbe', BL = '#2f62cf', BL2 = '#1d3f97', AU = '#ffc23d', AG = '#dfe7f2', LE = '#8a4f27', LE2 = '#5e3318', RD = '#e23b3b';
  // head ------------------------------------------------------------
  let k = new Kit(); k.add(warp(new THREE.SphereGeometry(R, 40, 30)), { c: SK, m: 'gloss' });
  for (const s of [-1, 1]) k.sph(.085, { c: '#ffcfaa', m: 'gloss', p: [s * .455, -.07, -.02], s: [.55, 1, .85], n: 14 });
  k.sph(.034, { c: '#ffc9a6', m: 'gloss', p: [0, -.085, .437], s: [1.15, .85, .8], n: 12 });
  head.add(k.build(mats));
  const hs = (a, b, r, r2 = .02, c = '#ffcf45', kk = .07) => ({ a, b, r, r2, c, k: kk }), Y = '#ffd24d', Y2 = '#f6b92f', Y3 = '#ffe07a';
  const hair = [
    { p: [0, .10, -.055], e: [.5, .42, .475], c: Y }, { p: [0, -.02, -.15], e: [.455, .27, .36], c: Y2, k: .1 },
    { p: [0, -.22, .47], e: [.43, .43, .38], sub: 1, k: .05 }, { p: [0, -.52, -.40], e: [.62, .25, .42], sub: 1, k: .05 },
    hs([.06, .46, .1], [-.27, .13, .43], .13, .03, Y3), hs([.02, .47, .12], [-.08, .12, .485], .12, .025, Y), hs([.08, .47, .12], [.12, .15, .48], .125, .025, Y3), hs([.12, .45, .08], [.31, .12, .40], .13, .03, Y),
    hs([-.2, .36, .1], [-.43, -.02, .27], .13, .03, Y2), hs([.24, .36, .08], [.45, -.02, .24], .13, .03, Y2),
    hs([-.34, .2, 0], [-.475, -.16, .12], .12, .03, Y), hs([.34, .2, 0], [.475, -.16, .10], .12, .03, Y),
    hs([0, .45, -.05], [.1, .70, .02], .085, .015, Y3), hs([-.05, .44, -.1], [-.1, .655, -.13], .08, .015, Y), hs([.12, .4, -.15], [.27, .59, -.22], .085, .015, Y2), hs([-.16, .4, -.14], [-.31, .55, -.2], .085, .015, Y3),
    hs([-.03, .44, -.2], [.05, .47, -.52], .12, .028, Y3), hs([-.14, .36, -.28], [-.25, .17, -.59], .14, .03, Y), hs([.14, .36, -.28], [.26, .19, -.59], .14, .03, Y3), hs([0, .28, -.38], [.03, .0, -.64], .14, .03, Y2),
    hs([-.3, .24, -.18], [-.50, .02, -.37], .125, .028, Y3), hs([.3, .24, -.18], [.50, .02, -.37], .125, .028, Y),
    hs([-.17, .08, -.38], [-.23, -.18, -.55], .12, .026, Y3), hs([.17, .08, -.38], [.23, -.16, -.55], .12, .026, Y2), hs([-.32, .04, -.24], [-.46, -.2, -.31], .1, .024, Y2), hs([.32, .04, -.24], [.46, -.2, -.31], .1, .024, Y3), hs([0, .02, -.42], [-.03, -.25, -.51], .11, .024, Y),
  ];
  k = new Kit(); k.sdf(hair, { res: 52, k: .055, cs: 30, m: 'gloss' }); const hairM = k.build(mats); hairM.position.y = .015; head.add(hairM);
  const faces = {}; for (const m of ['normal', 'blink', 'happy', 'hurt', 'brave', 'wow']) faces[m] = face(m);
  const fg = new THREE.SphereGeometry(R, 30, 26, Math.PI / 2 - 1.12, 2.24, .82, 1.62), fp = fg.attributes.position, uv = fg.attributes.uv; for (let i = 0; i < fp.count; i++) uv.setXY(i, fp.getX(i) / .86 + .5, (fp.getY(i) + .43) / .86); warp(fg, 1.006);
  const fm = new THREE.MeshStandardMaterial({ map: faces.normal, transparent: true, roughness: .35, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }); const fmesh = new THREE.Mesh(fg, fm); fmesh.renderOrder = 2; fmesh.receiveShadow = true; head.add(fmesh);
  // torso -----------------------------------------------------------
  k = new Kit();
  k.lathe([[.0, .02], [.30, 0], [.335, .02], [.32, .09], [.245, .22], [.235, .30], [.25, .40], [.2, .5], [.1, .54], [0, .55]], { c: '#4b83ee', c2: BL2 });
  k.tor(.322, .02, { c: AU, m: 'gloss', p: [0, .022, 0], r: [Math.PI / 2, 0, 0], n2: 30 });
  k.sdf([{ p: [0, .39, .015], e: [.265, .2, .235], c: AG }, { p: [0, .34, .16], e: [.16, .15, .1], c: AG, k: .1 }, { p: [0, .62, 0], e: [.17, .13, .17], sub: 1, k: .03 }], { res: 34, m: 'metal' });
  k.tor(.253, .036, { c: LE, m: 'gloss', p: [0, .215, 0], r: [Math.PI / 2, 0, 0], n2: 28 }); k.box(.13, .1, .045, { c: AU, m: 'metal', p: [0, .215, .262], rad: .02 }); k.box(.06, .04, .05, { c: LE2, p: [0, .215, .268], rad: .01 });
  k.ext(starShape(.075, .036), .02, { c: AU, m: 'metal', p: [0, .37, .252], r: [-.12, 0, 0], bev: .01 });
  k.tor(.165, .062, { c: RD, p: [0, .545, 0], r: [Math.PI / 2 - .08, 0, 0], n: 10 }); k.sph(.038, { c: AU, m: 'metal', p: [0, .525, .215], n: 12 });
  const torsoM = k.build(mats); torso.add(torsoM); hips.position.y = .40; head.position.y = .955;
  // legs ------------------------------------------------------------
  const leg = s => { const g = new THREE.Group(); g.position.set(s * .125, .06, 0); const q = new Kit(); q.cap(.082, .16, { c: '#39466e', p: [0, -.13, 0] }); q.sdf([{ a: [0, -.2, 0], b: [0, -.36, 0], r: .098, r2: .1, c: LE }, { p: [0, -.375, .055], e: [.108, .085, .165], c: LE, k: .06 }], { res: 26, m: 'gloss' }); q.tor(.1, .028, { c: '#b7743f', m: 'gloss', p: [0, -.2, 0], r: [Math.PI / 2, 0, 0], n2: 16 }); q.box(.215, .04, .33, { c: LE2, p: [0, -.448, .05], rad: .018 }); g.add(q.build(mats)); hips.add(g); return g; };
  const lL = leg(1), lR = leg(-1);
  // arms ------------------------------------------------------------
  const arm = s => { const g = new THREE.Group(); g.position.set(s * .285, .435, 0); const q = new Kit(); q.cap(.076, .15, { c: '#3c71e0', p: [0, -.12, 0] }); q.cyl(.092, .074, .13, { c: AG, m: 'metal', p: [0, -.235, 0], rad: .02 }); q.sph(.088, { c: '#a8622f', m: 'gloss', p: [0, -.325, .005], n: 16 }); q.sph(.036, { c: '#a8622f', m: 'gloss', p: [-s * .06, -.31, .05], n: 10 }); q.sph(.128, { c: AG, m: 'metal', p: [s * .012, .015, 0], s: [1, .86, 1], n: 20 }); q.tor(.118, .018, { c: AU, m: 'metal', p: [s * .012, -.025, 0], r: [Math.PI / 2, 0, 0], n2: 22 }); g.add(q.build(mats)); torso.add(g); return g; };
  const aL = arm(1), aR = arm(-1);
  // sword (held in the hand, blade along +y of its own group) --------
  const hand = new THREE.Group(); hand.position.set(0, -.33, .01); aR.add(hand); k = new Kit();
  const bl = new THREE.Shape(); bl.moveTo(-.055, 0); bl.lineTo(.055, 0); bl.lineTo(.06, .72); bl.quadraticCurveTo(.05, .82, 0, .9); bl.quadraticCurveTo(-.05, .82, -.06, .72); bl.closePath();
  k.ext(bl, .012, { c: '#f4f8ff', m: 'metal', p: [0, .1, -.006], bev: .016 }); k.box(.022, .62, .05, { c: '#b9cdf0', m: 'metal', p: [0, .43, 0], rad: .008 });
  k.sdf([{ a: [-.13, .1, 0], b: [.13, .1, 0], r: .032, c: AU }, { p: [-.145, .118, 0], r: .042, c: AU }, { p: [.145, .118, 0], r: .042, c: AU }], { res: 26, m: 'metal', k: .04 }); k.cyl(.03, .03, .19, { c: LE2, p: [0, -.01, 0], rad: .01, n: 12 }); k.sph(.045, { c: AU, m: 'metal', p: [0, -.12, 0], n: 14 }); k.sph(.03, { c: '#36b7ff', m: 'gloss', p: [0, .1, .035], n: 12 });
  const sword = k.build(mats); hand.add(sword);
  // shield on the left arm -------------------------------------------
  k = new Kit(); const shd = f => { const s = new THREE.Shape(); s.moveTo(-.21 * f, .19 * f); s.quadraticCurveTo(0, .27 * f, .21 * f, .19 * f); s.quadraticCurveTo(.24 * f, -.08 * f, 0, -.29 * f); s.quadraticCurveTo(-.24 * f, -.08 * f, -.21 * f, .19 * f); return s; };
  k.ext(shd(1), .03, { c: AU, m: 'metal', bev: .02 }); k.ext(shd(.84), .03, { c: RD, m: 'gloss', p: [0, 0, .03], bev: .012 }); k.ext(starShape(.1, .047), .02, { c: '#fff1c4', m: 'gloss', p: [0, .005, .072], bev: .01 });
  const shield = k.build(mats); shield.position.set(.12, -.25, .13); shield.rotation.y = Math.PI / 2 - .25; aL.add(shield);
  // cape -------------------------------------------------------------
  const NX = 8, NY = 10, cg = new THREE.PlaneGeometry(1, 1, NX, NY), cc = new Float32Array(cg.attributes.position.count * 3), cA = new THREE.Color('#ff5148'), cB = new THREE.Color('#b71f33'); for (let i = 0; i < cc.length / 3; i++) { const v = 1 - cg.attributes.uv.getY(i), c = cA.clone().lerp(cB, v * .9); if (v > .93) c.set(AU); cc.set([c.r, c.g, c.b], i * 3); } cg.setAttribute('color', new THREE.BufferAttribute(cc, 3));
  const cm = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: .78, envMapIntensity: .6 }), cape = new THREE.Mesh(cg, cm); cape.castShadow = cape.receiveShadow = true; cape.frustumCulled = false; torso.add(cape);
  // swoosh -----------------------------------------------------------
  const swT = tex(256, 64, (g, w, h) => { const gr = g.createLinearGradient(0, 0, w, 0); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(.75, 'rgba(190,232,255,.75)'); gr.addColorStop(1, 'rgba(255,255,255,1)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.globalCompositeOperation = 'destination-in'; const v = g.createLinearGradient(0, 0, 0, h); v.addColorStop(0, 'rgba(0,0,0,1)'); v.addColorStop(.35, 'rgba(0,0,0,.8)'); v.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = v; g.fillRect(0, 0, w, h); });
  const sg = new THREE.RingGeometry(.62, 1.5, 40, 1, 0, Math.PI * .92), su = sg.attributes.uv, sp = sg.attributes.position; for (let i = 0; i < sp.count; i++) { const a = Math.atan2(sp.getY(i), sp.getX(i)); su.setXY(i, 1 - a / (Math.PI * .92), (Math.hypot(sp.getX(i), sp.getY(i)) - .62) / .88); }
  const swoosh = new THREE.Mesh(sg, new THREE.MeshBasicMaterial({ map: swT, transparent: true, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, color: new THREE.Color(1.5, 1.6, 1.9) })); swoosh.visible = false; body.add(swoosh);

  const H = { root, body, head, sword, mats, t: Math.random() * 9, run: 0, runV: 0, wind: 0, act: null, actT: 0, mood: 'normal', blinkT: 2, flash: 0, faces, fm };
  H.setMood = m => { H.mood = m; };
  H.play = (name, dur) => { H.act = name; H.actT = 0; H.actD = dur; };
  H.update = dt => {
    H.t += dt; const t = H.t; H.run += (H.runV - H.run) * Math.min(1, dt * 9); const r = H.run, ph = (H.phase = (H.phase || 0) + dt * 11.5 * (H.pace || 1) * (.35 + r * .65));
    // face
    H.blinkT -= dt; let m = H.mood; if (H.blinkT < 0) { if (m === 'normal' || m === 'brave') m = 'blink'; if (H.blinkT < -.12) H.blinkT = 1.6 + Math.random() * 3; } if (fm.map !== faces[m]) fm.map = faces[m];
    // base pose: idle breathing blended with the run
    const br = Math.sin(t * 2.4), s = Math.sin(ph), c = Math.cos(ph);
    let hipY = .40 + (1 - r) * br * .008 + r * Math.abs(c) * .075, lean = r * .17, twist = r * s * .16;
    let L = r * s * .95, Rg = -r * s * .95, aRx = lerp(-.32 + br * .04, .75 * s - .5, r), aLx = lerp(-.42 - br * .03, -.75 * s - .3, r), aRz = lerp(-.24, -.3, r), aLz = lerp(.26, .3, r), wr = lerp(1.02, 1.25, r), wz = 0, hx = lerp(br * .02, -.1 - Math.abs(c) * .05, r), hz = 0, hy = 0, by = 0, bz = 0, brx = 0, bry = 0, sq = 1;
    swoosh.visible = false;
    const ai = H.air || 0; if (ai > .01) { L = lerp(L, -.85, ai); Rg = lerp(Rg, .5, ai); aRx = lerp(aRx, -1.5, ai); aLx = lerp(aLx, -1.7, ai); aLz = lerp(aLz, .9, ai); aRz = lerp(aRz, -.8, ai); lean = lerp(lean, .12, ai); }
    if (H.ride) { const p = Math.max(0, Math.sin(t * 5.2)) * H.ridePush; L = -.12; Rg = .1 + p * .8; hipY = .4 - .02; lean = .2; twist = 0; aRx = -1.32; aLx = -1.32; aRz = .12; aLz = -.12; wr = 1.5; hx = -.12; }
    if (H.act) {
      H.actT += dt; const q = cl(H.actT / H.actD);
      if (H.act === 'slash') { // wind up over the shoulder, then one big arc forward and down
        aRx = keys(q, [[0, -.4], [.3, -2.9], [.4, -3.0], [.56, -.75], [.8, -.6], [1, -.35]]); wr = keys(q, [[0, 1], [.3, 1.1], [.4, 1.2], [.56, 2.75], [.8, 2.6], [1, 1]]); aRz = keys(q, [[0, -.25], [.35, -.38], [.56, .12], [1, -.25]]);
        aLx = keys(q, [[0, -.4], [.35, -.9], [.56, .5], [1, -.4]]); twist = keys(q, [[0, 0], [.35, .5], [.56, -.5], [1, 0]]); lean = keys(q, [[0, 0], [.35, -.2], [.56, .42], [.8, .3], [1, 0]]); L = keys(q, [[0, 0], [.35, .1], [.56, -.75], [.85, -.6], [1, 0]]); Rg = keys(q, [[0, 0], [.35, -.2], [.56, .65], [.85, .5], [1, 0]]); hipY -= keys(q, [[0, 0], [.3, -.02], [.56, .07], [1, 0]]);
        const sw = cl((q - .38) / .42); if (sw > 0 && sw < 1) { swoosh.visible = true; swoosh.position.set(-.3, .82, .12); swoosh.rotation.set(0, -Math.PI / 2, 0); swoosh.rotateZ(lerp(1.35, -1.05, sm(cl(sw * 2.3)))); swoosh.scale.setScalar(.92 + sw * .16); swoosh.material.opacity = 1 - sm(cl((sw - .3) / .7)); }
      } else if (H.act === 'spin') { bry = keys(q, [[0, 0], [.15, -.5], [.75, Math.PI * 2], [1, Math.PI * 2]]); aRx = -1.45; wr = 1.6; aRz = -.5; aLx = -.9; lean = .12; by = Math.sin(q * Math.PI) * .35; const sw = cl((q - .2) / .6); if (sw > 0 && sw < 1) { swoosh.visible = true; swoosh.position.set(0, .8, 0); swoosh.rotation.set(-Math.PI / 2, 0, 0); swoosh.rotateZ(-.6 + 0 * sw); swoosh.scale.setScalar(1.05); swoosh.material.opacity = Math.sin(sw * Math.PI); } }
      else if (H.act === 'hurt') { const e = Math.sin(q * Math.PI); lean = -.42 * e; hx = -.25 * e; aRx = -.3 - 1.1 * e; aLx = -.5 - 1.2 * e; aRz = -.3 - .7 * e; aLz = .3 + .7 * e; by = e * .12; L = -.4 * e; Rg = .25 * e; }
      else if (H.act === 'cheer') { const j = Math.abs(Math.sin(H.actT * 5.4)); by = j * .3 * (q < .92 ? 1 : 0); aRx = -3.0; wr = .15; aRz = -.25 + Math.sin(H.actT * 5.4) * .1; aLx = -2.6; aLz = .55; L = -.35 * j; Rg = .3 * j; hz = Math.sin(H.actT * 2.7) * .12; sq = 1 + (j - .5) * .05; }
      else if (H.act === 'ko') { const e = sm(cl(q * 2.2)); by = -.32 * e; brx = -.0; L = -1.45 * e; Rg = -1.45 * e; lean = .12 * e; hx = .32 * e + Math.sin(t * 3) * .05 * e; aRx = -.25; aLx = -.3; }
      if (H.actT >= H.actD && H.act !== 'ko') { H.act = H.next || null; H.actT = 0; H.next = null; }
    }
    body.position.set(0, by, bz); body.rotation.set(brx, bry, 0); body.scale.set(1 / Math.sqrt(sq), sq, 1 / Math.sqrt(sq));
    hips.position.y = hipY; torso.rotation.set(lean, twist, 0); torsoM.scale.y = 1 + (1 - r) * br * .012; lL.rotation.x = L; lR.rotation.x = Rg; hips.rotation.y = -twist * .4;
    aR.rotation.set(aRx, 0, aRz); aL.rotation.set(aLx, 0, aLz); hand.rotation.set(wr, 0, wz); head.rotation.set(hx - lean * .6, -twist * .7 + hy, hz + r * s * .03);
    // cape cloth
    const p = cg.attributes.position, blow = .10 + r * .52 + H.wind * .2 + (H.act === 'slash' || H.act === 'spin' ? .3 : 0);
    for (let j = 0, i = 0; j <= NY; j++) { const v = j / NY; for (let x = 0; x <= NX; x++, i++) { const un = x / NX - .5, w = Math.sin(t * (4 + r * 6) - v * 4.2 + un * 2.6) * v * (.025 + r * .06); p.setXYZ(i, un * (.40 + .44 * v), .53 - v * (.80 - blow * .32) - Math.abs(un) * .05, -(.19 + .1 * (1 - 4 * un * un) * (.4 + v * .6)) - blow * v * v * .95 - v * .06 - .13 * Math.min(1, v * 1.8) + w); } }
    p.needsUpdate = true; cg.computeVertexNormals();
    if (H.flash > 0) H.flash = Math.max(0, H.flash - dt * 4); const f = H.flash; for (const n of ['matte', 'gloss', 'metal']) mats[n].emissive.setRGB(f * .9, f * .12, f * .08);
  };
  H.update(0); return H;
}
