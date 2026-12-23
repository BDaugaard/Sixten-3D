// Renderer, soft shadows, ambient occlusion, depth-of-field, bloom, grading and an automatic quality ladder.
import * as THREE from 'three';
import { rim } from './kit.js';

const VS = 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }';
const pass = (frag, uniforms, defines) => new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: 'varying vec2 vUv;\n' + frag, uniforms, ...(defines ? { defines } : {}), depthTest: false, depthWrite: false, toneMapped: false });
const u = v => ({ value: v });

export class Engine {
  constructor(canvas) {
    const r = this.r = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', alpha: false, stencil: false });
    r.toneMapping = THREE.NoToneMapping; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.info.autoReset = false;
    const gl = r.getContext(); this.half = !!(gl.getExtension('EXT_color_buffer_half_float') || gl.getExtension('EXT_color_buffer_float'));
    this.cam = new THREE.PerspectiveCamera(34, 1, .3, 460); this.scene = new THREE.Scene();
    this.tier = 0; this.acc = 0; this.n = 0; this.warm = 0; this.shift = { x: 0, y: 0 };
    this.fsScene = new THREE.Scene(); this.fsCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.quad.frustumCulled = false; this.fsScene.add(this.quad);
    this.mDown = pass(`uniform sampler2D t,tD; uniform vec2 px,nf; uniform float focus,range; void main(){ vec4 c=vec4(0.); for(int i=0;i<4;i++){ vec2 o=vec2(i%2,i/2)*2.-1., q=vUv+o*px; float z=texture2D(tD,q).x, vz=(nf.x*nf.y)/(nf.y-z*(nf.y-nf.x)); float w=.004+smoothstep(0.,1.,clamp((abs(vz-focus)-range*.2)/range,0.,1.)); vec3 s=texture2D(t,q).rgb; if(any(isnan(s))||any(isinf(s))) s=vec3(0.); c+=vec4(clamp(s,0.,6.)*w,w); } gl_FragColor=c*.25; }`, { t: u(null), tD: u(null), px: u(new THREE.Vector2()), nf: u(new THREE.Vector2()), focus: u(12), range: u(14) });
    this.mBright = pass(`uniform sampler2D t; uniform vec2 px; uniform float th; void main(){ vec3 c=vec3(0.); for(int i=0;i<4;i++){ vec2 o=vec2(i%2,i/2)*2.-1.; vec3 s=texture2D(t,vUv+o*px).rgb; if(any(isnan(s))||any(isinf(s))) s=vec3(0.); c+=clamp(s,0.,24.); } c*=.25; float l=max(c.r,max(c.g,c.b)); gl_FragColor=vec4(c*smoothstep(th,th+.9,l),1.); }`, { t: u(null), px: u(new THREE.Vector2()), th: u(1.0) });
    this.mBlur = pass(`uniform sampler2D t; uniform vec2 d; void main(){ vec4 c=texture2D(t,vUv)*.227; c+=(texture2D(t,vUv+d*1.385)+texture2D(t,vUv-d*1.385))*.316; c+=(texture2D(t,vUv+d*3.231)+texture2D(t,vUv-d*3.231))*.0703; gl_FragColor=c; }`, { t: u(null), d: u(new THREE.Vector2()) });
    this.mAO = pass(`#include <packing>
      uniform sampler2D tD; uniform vec2 px; uniform mat4 iP; uniform vec2 nf; uniform float rad, pj;
      vec3 vp(vec2 q){ float z=texture2D(tD,q).x; vec4 p=iP*vec4(q*2.-1.,z*2.-1.,1.); return p.xyz/p.w; }
      void main(){ vec3 p=vp(vUv); if(-p.z>nf.y*.45){ gl_FragColor=vec4(1.); return; }
        vec3 r=vp(vUv+vec2(px.x,0.)),l=vp(vUv-vec2(px.x,0.)),t=vp(vUv+vec2(0.,px.y)),b=vp(vUv-vec2(0.,px.y));
        vec3 dx=abs(r.z-p.z)<abs(p.z-l.z)?r-p:p-l, dy=abs(t.z-p.z)<abs(p.z-b.z)?t-p:p-b; vec3 n=normalize(cross(dx,dy));
        float ph=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.2832, o=0.; float R=min(rad*pj/-p.z,.16);
        for(int i=0;i<10;i++){ float f=(float(i)+.5)/10.; float a=float(i)*2.4+ph; vec2 q=vUv+vec2(cos(a),sin(a)*px.y/px.x)*sqrt(f)*R; vec3 v=vp(q)-p; float d=length(v); o+=max(0.,dot(n,v)/(d+1e-4)-.12)*smoothstep(rad*1.6,rad*.2,d); }
        gl_FragColor=vec4(vec3(clamp(1.-o*.19,0.,1.)),1.); }`, { tD: u(null), px: u(new THREE.Vector2()), iP: u(new THREE.Matrix4()), nf: u(new THREE.Vector2()), rad: u(.55), pj: u(1) });
    this.mAOb = pass(`uniform sampler2D t; uniform vec2 px; void main(){ float s=0.; for(int x=-2;x<2;x++) for(int y=-2;y<2;y++) s+=texture2D(t,vUv+(vec2(x,y)+.5)*px).r; gl_FragColor=vec4(vec3(s/16.),1.); }`, { t: u(null), px: u(new THREE.Vector2()) });
    this.look = { exposure: u(1), sat: u(1.08), tintS: u(new THREE.Color('#e9ecff')), tintH: u(new THREE.Color('#fff6e6')), vig: u(.32), bloom: u(.55), focus: u(12), range: u(14), dof: u(.9), iris: u(1.6), irisC: u(new THREE.Vector2(.5, .5)), flash: u(0), asp: u(1), time: u(0), aoK: u(1), wipe: u(0), wt: u(0), cloud: u(0), iVP: u(new THREE.Matrix4()) };
    this.mOut = pass(`uniform sampler2D t,tB,tG,tA,tD; uniform vec2 nf; uniform float exposure,sat,vig,bloom,focus,range,dof,iris,flash,asp,time,aoK,hasD,wipe,wt,cloud; uniform mat4 iVP; float h2(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); } float n2(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y); } uniform vec3 tintS,tintH; uniform vec2 irisC;
      vec3 neutral(vec3 c){ const float s=.8-.04, d=.15; float x=min(c.r,min(c.g,c.b)); float o=x<.08?x-6.25*x*x:.04; c-=o; float p=max(c.r,max(c.g,c.b)); if(p<s) return c; float k=1.-s; float np=1.-k*k/(p+k-s); c*=np/p; float g=1.-1./(d*(p-np)+1.); return mix(c,vec3(np),g); }
      void main(){ vec3 c=texture2D(t,vUv).rgb; if(any(isnan(c))||any(isinf(c))) c=vec3(0.); float ao=mix(1.,texture2D(tA,vUv).r,aoK);
        float co=0.; if(hasD>.5){ float z=texture2D(tD,vUv).x; float vz=(nf.x*nf.y)/(nf.y-z*(nf.y-nf.x)); co=smoothstep(.0,1.,clamp((abs(vz-focus)-range*.28)/range,0.,1.))*dof; ao=mix(ao,1.,smoothstep(40.,90.,vz)); if(cloud>0.&&z<.99999){ vec4 w=iVP*vec4(vUv*2.-1.,z*2.-1.,1.); vec2 q=w.xz/w.w*.021+time*vec2(.011,.004); float cs=smoothstep(.55,.8,n2(q)*.68+n2(q*2.7+4.)*.32); c*=mix(vec3(1.),vec3(.72,.78,.92),cs*cloud); } }
        vec4 bl=texture2D(tB,vUv); c=mix(c,bl.rgb/max(bl.a,1e-4),co); c*=mix(vec3(1.),mix(vec3(.62,.52,.62),vec3(1.),ao),1.)*mix(.9,1.,ao);
        c+=texture2D(tG,vUv).rgb*bloom; c*=exposure;
        c=neutral(c); float l=dot(c,vec3(.2126,.7152,.0722)); c=mix(vec3(l),c,sat); c*=mix(tintS,tintH,smoothstep(0.,.7,l)); c=mix(c,c*c*(3.-2.*c),.22);
        vec2 q=(vUv-.5); c*=1.-vig*smoothstep(.25,.85,length(q*vec2(.9,1.))*1.15);
        c=mix(c,vec3(1.,.97,.9),flash);
        c=mix(c*12.92,1.055*pow(max(c,vec3(0.)),vec3(1./2.4))-.055,step(.0031308,c));
        float dI=length((vUv-irisC)*vec2(asp,1.)); float m=smoothstep(iris-.006,iris+.006,dI); c=mix(c,vec3(.13,.17,.24),m); c=mix(c,vec3(1.,.82,.38),smoothstep(iris-.03,iris-.02,dI)*(1.-m)*step(iris,1.45)*step(.002,iris));
        if(wipe>0.){ vec2 q=(vUv-.5)*vec2(asp,1.); float rr=length(q), a=atan(q.y,q.x)/6.28318, f=wt<.5?fract(a*6.+rr*2.2):wt<1.5?fract((q.x+q.y)*5.):1.-clamp(rr*1.1,0.,.999); float e=wt<1.5?smoothstep(wipe*1.04-.012,wipe*1.04,f):step(wipe,f); vec3 bc=mix(vec3(.13,.17,.30),vec3(1.,.79,.24),(1.-e)*smoothstep(wipe*1.04-.09,wipe*1.04-.03,f)*step(wipe,.985)); c=mix(bc,c,e); }
        c+=(fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5)/255.;
        gl_FragColor=vec4(c,1.); }`, { t: u(null), tB: u(null), tG: u(null), tA: u(null), tD: u(null), nf: u(new THREE.Vector2()), hasD: u(1), ...this.look });
    this.white = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); this.white.needsUpdate = true;
    this.sun = new THREE.DirectionalLight('#fff', 3); this.sun.castShadow = true; this.hemi = new THREE.HemisphereLight('#cfe6ff', '#c9b28a', 1.2); this.fill = new THREE.DirectionalLight('#bcd4ff', .5);
    this.scene.add(this.sun, this.sun.target, this.hemi, this.fill, this.fill.target);
    this.pm = new THREE.PMREMGenerator(r); this.sunDir = new THREE.Vector3(-.5, 1, .6).normalize(); this.shSize = 15;
  }
  // light a scene: colours of sky, ground and sun also become the reflections
  light(o) {
    const S = this.scene; this.sun.color.set(o.sun); this.sun.intensity = o.sunI; this.hemi.color.set(o.sky); this.hemi.groundColor.set(o.ground); this.hemi.intensity = o.hemi; this.fill.color.set(o.fill || o.sky); this.fill.intensity = o.fillI ?? .5;
    this.sunDir.set(...o.dir).normalize(); this.shSize = o.sh || 15; rim.color.value.set(o.rim || o.sun); rim.power.value = o.rimP ?? .4;
    const env = new THREE.Scene(), c = document.createElement('canvas'); c.width = 8; c.height = 64; const g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 64); gr.addColorStop(0, o.envTop || o.sky); gr.addColorStop(.47, o.envMid || '#fff6e8'); gr.addColorStop(.53, o.ground); gr.addColorStop(1, o.ground); g.fillStyle = gr; g.fillRect(0, 0, 8, 64);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const ball = new THREE.Mesh(new THREE.SphereGeometry(20, 24, 16), new THREE.MeshBasicMaterial({ map: t, side: THREE.BackSide })); env.add(ball);
    const lm = new THREE.MeshBasicMaterial({ color: new THREE.Color(o.sun).multiplyScalar(14) }), box = new THREE.Mesh(new THREE.SphereGeometry(3, 12, 8), lm); box.position.copy(this.sunDir).multiplyScalar(15); env.add(box);
    const w = new THREE.Mesh(new THREE.BoxGeometry(9, 5, .2), new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffffff').multiplyScalar(2.6) })); w.position.set(9, 7, 13); w.lookAt(0, 0, 0); env.add(w);
    this.envRT?.dispose(); this.envRT = this.pm.fromScene(env, .03); S.environment = this.envRT.texture; S.environmentIntensity = o.env ?? .55;
    env.traverse(m => { m.geometry?.dispose(); m.material?.dispose(); }); t.dispose();
    S.fog = o.fog ? new THREE.Fog(o.fog, o.fogN ?? 30, o.fogF ?? 90) : null; S.background = new THREE.Color(o.bg || o.fog || o.sky);
    const L = this.look; L.exposure.value = o.exp ?? 1; L.sat.value = o.sat ?? 1.1; L.tintS.value.set(o.tintS || '#eef0ff'); L.tintH.value.set(o.tintH || '#fff8ec'); L.vig.value = o.vig ?? .3; L.bloom.value = o.bloom ?? .32; this.mBright.uniforms.th.value = o.th ?? 1.35; this.mAO.uniforms.rad.value = o.aoR ?? .55;
  }
  setSize(w, h) { this.w = w; this.h = h; this.alloc(); }
  alloc() {
    const { w, h, tier, r } = this; if (!w || !h) return; const dev = window.devicePixelRatio || 1;
    const dpr = this.dpr = Math.min(dev, [2, 1.6, 1.25, 1][tier]); r.setPixelRatio(dpr); r.setSize(w, h, false);
    const W = Math.max(2, Math.round(w * dpr)), H = Math.max(2, Math.round(h * dpr)); for (const k of ['rt', 'q1', 'q2', 'e1', 'e2', 'a1', 'a2']) this[k]?.dispose();
    const T = this.half ? THREE.HalfFloatType : THREE.UnsignedByteType, mk = (a, b, o = {}) => new THREE.WebGLRenderTarget(Math.max(2, a | 0), Math.max(2, b | 0), { type: T, depthBuffer: false, ...o });
    this.rt = mk(W, H, { depthBuffer: true, samples: tier < 3 ? 4 : 0, depthTexture: new THREE.DepthTexture(W, H, THREE.UnsignedIntType) });
    this.q1 = mk(W / 4, H / 4); this.q2 = mk(W / 4, H / 4); this.e1 = mk(W / 10, H / 10); this.e2 = mk(W / 10, H / 10);
    this.a1 = mk(W / 2, H / 2, { type: THREE.UnsignedByteType }); this.a2 = mk(W / 2, H / 2, { type: THREE.UnsignedByteType });
    const sm = [2048, 2048, 1024, 1024][tier]; if (this.sun.shadow.mapSize.x !== sm) { this.sun.shadow.mapSize.set(sm, sm); this.sun.shadow.map?.dispose(); this.sun.shadow.map = null; }
    this.cam.aspect = w / h; this.applyShift();
  }
  applyShift() { const { w, h, shift, cam } = this; cam.setViewOffset(w, h, shift.x, shift.y, w, h); cam.updateProjectionMatrix(); }
  aim(x, z) { // keep the shadow map tight around the action, snapped to texels so it never shimmers
    const s = this.sun, c = s.shadow.camera, S = this.shSize, step = S * 2 / s.shadow.mapSize.x * 4; x = Math.round(x / step) * step; z = Math.round(z / step) * step;
    s.target.position.set(x, 0, z); const D = 30 + S * 1.4; s.position.set(x, 0, z).addScaledVector(this.sunDir, D); this.fill.target.position.set(x, 0, z); this.fill.position.set(x - this.sunDir.x * 20, 9, z + 14);
    if (c.right !== S) { c.left = c.bottom = -S; c.right = c.top = S; c.near = 2; c.far = D * 2 + 20; c.updateProjectionMatrix(); } s.shadow.radius = 2.6; s.shadow.bias = -.0004; s.shadow.normalBias = .035;
  }
  fs(mat, target) { this.quad.material = mat; this.r.setRenderTarget(target); this.r.render(this.fsScene, this.fsCam); }
  blur(a, b, k) { const m = this.mBlur.uniforms; m.t.value = a.texture; m.d.value.set(k / a.width, 0); this.fs(this.mBlur, b); m.t.value = b.texture; m.d.value.set(0, k / a.height); this.fs(this.mBlur, a); }
  render(dt) {
    const { r, rt, cam, tier } = this; r.info.reset(); this.fr = (this.fr | 0) + 1; r.shadowMap.autoUpdate = false; if (!this.shEvery || this.fr % Math.max(this.shEvery, tier > 0 ? 2 : 1) === 0 || this.fr < 4) r.shadowMap.needsUpdate = true; if (this.look.cloud.value > 0) this.look.iVP.value.copy(cam.projectionMatrix).multiply(cam.matrixWorldInverse).invert(); this.look.time.value += dt; this.look.asp.value = cam.aspect;
    r.setRenderTarget(rt); r.render(this.scene, cam);
    const ao = tier < 2, nf = [cam.near, cam.far];
    if (ao) { const a = this.mAO.uniforms; a.tD.value = rt.depthTexture; a.px.value.set(1 / this.a1.width, 1 / this.a1.height); a.iP.value.copy(cam.projectionMatrixInverse); a.nf.value.set(...nf); a.pj.value = cam.projectionMatrix.elements[0] * .5; this.fs(this.mAO, this.a1); this.mAOb.uniforms.t.value = this.a1.texture; this.mAOb.uniforms.px.value.copy(a.px.value); this.fs(this.mAOb, this.a2); }
    const d = this.mDown.uniforms; d.t.value = rt.texture; d.px.value.set(1 / rt.width, 1 / rt.height); d.tD.value = rt.depthTexture; d.nf.value.set(...nf); d.focus.value = this.look.focus.value; d.range.value = this.look.range.value; this.fs(this.mDown, this.q1); this.blur(this.q1, this.q2, 1);
    const b = this.mBright.uniforms; b.t.value = rt.texture; b.px.value.set(2 / rt.width, 2 / rt.height); this.fs(this.mBright, this.e1); this.blur(this.e1, this.e2, 1.2); this.blur(this.e1, this.e2, 2.2);
    const o = this.mOut.uniforms; o.t.value = rt.texture; o.tB.value = this.q1.texture; o.tG.value = this.e1.texture; o.tA.value = ao ? this.a2.texture : this.white; o.tD.value = rt.depthTexture; o.nf.value.set(...nf); this.fs(this.mOut, null);
  }
  // a straight-down picture of a place, used by the mini map
  topShot(scene, b, px) {
    const w = b[1] - b[0], d = b[3] - b[2], N = Math.round(w * px), M = Math.round(d * px), cam = new THREE.OrthographicCamera(-w / 2, w / 2, d / 2, -d / 2, 1, 200), r = this.r; cam.position.set((b[0] + b[1]) / 2, 90, (b[2] + b[3]) / 2); cam.up.set(0, 0, -1); cam.lookAt(cam.position.x, 0, cam.position.z); cam.updateMatrixWorld();
    const t = new THREE.WebGLRenderTarget(N, M, { samples: 4, type: THREE.UnsignedByteType, colorSpace: THREE.SRGBColorSpace }), fog = scene.fog; scene.fog = null; r.shadowMap.autoUpdate = false; r.shadowMap.needsUpdate = true; r.setRenderTarget(t); r.clear(); r.render(scene, cam); scene.fog = fog; const px4 = new Uint8Array(N * M * 4); r.readRenderTargetPixels(t, 0, 0, N, M, px4); r.setRenderTarget(null); t.dispose();
    const cv = document.createElement('canvas'); cv.width = N; cv.height = M; const g = cv.getContext('2d'), im = g.createImageData(N, M); for (let y = 0; y < M; y++) im.data.set(px4.subarray((M - 1 - y) * N * 4, (M - y) * N * 4), y * N * 4); for (let i = 3; i < im.data.length; i += 4) im.data[i] = 255; g.putImageData(im, 0, 0); return cv;
  }
  // step down one notch if the phone can't keep up; if two notches make no difference the screen itself runs at 30 (power saving), so go back up
  watch(ms) {
    if (this.capped || this.warm++ < 40 || ms > 250) return; this.acc += ms; if (++this.n < 70) return; const a = this.acc / this.n; this.acc = this.n = 0; if (this.tier === 0) this.a0 = a;
    if (this.tier === 2 && a > 30 && a < 37 && a > this.a0 * .92) { this.capped = true; this.tier = 1; this.alloc(); return; } if (a > 25 && this.tier < 3) { this.tier++; this.warm = 0; this.alloc(); }
  }
  settle() { this.warm = 0; this.acc = this.n = 0; }
  // small still of a model for cards and the health bar
  portrait(obj, o = {}) {
    const N = 176, sc = this.pScene ||= new THREE.Scene(); if (!sc.userData.ok) { const k = new THREE.DirectionalLight('#fff3dc', 3.2); k.position.set(3, 5, 6); const f = new THREE.DirectionalLight('#a9c8ff', 1.5); f.position.set(-5, 2, 1); sc.add(k, f, new THREE.HemisphereLight('#ffffff', '#c8b8a0', 1.5)); sc.userData.ok = 1; }
    sc.environment = this.scene.environment; sc.environmentIntensity = .6; const par = obj.parent, pos = obj.position.clone(), rot = obj.rotation.clone(), sca = obj.scale.clone(); obj.position.set(0, 0, 0); obj.rotation.set(0, o.ry ?? .42, 0); obj.scale.setScalar(1); obj.visible = true; sc.add(obj); obj.updateMatrixWorld(true);
    const bb = o.box || solid(obj), c = bb.getCenter(V3), s = bb.getSize(V3b), cam = this.pCam ||= new THREE.PerspectiveCamera(22, 1, .1, 60), d = Math.max(s.x, s.y) * .5 / Math.tan(.192) * 1.12 + s.z * .5; cam.position.set(c.x, c.y + d * .1, c.z + d); cam.lookAt(c);
    const t = new THREE.WebGLRenderTarget(N, N, { samples: 4, type: THREE.UnsignedByteType, colorSpace: THREE.SRGBColorSpace }), old = this.r.getClearAlpha(); this.r.setRenderTarget(t); this.r.setClearColor(0, 0); this.r.clear(); this.r.render(sc, cam);
    const px = new Uint8Array(N * N * 4); this.r.readRenderTargetPixels(t, 0, 0, N, N, px); this.r.setRenderTarget(null); this.r.setClearColor(0, old); t.dispose();
    const cv = document.createElement('canvas'); cv.width = cv.height = N; const g = cv.getContext('2d'), im = g.createImageData(N, N); for (let y = 0; y < N; y++) im.data.set(px.subarray((N - 1 - y) * N * 4, (N - y) * N * 4), y * N * 4);
    for (let i = 0; i < im.data.length; i += 4) { const a = im.data[i + 3] / 255; if (a > 0 && a < 1) for (let j = 0; j < 3; j++) im.data[i + j] = Math.min(255, im.data[i + j] / a); }
    g.putImageData(im, 0, 0); if (par) par.add(obj); else sc.remove(obj); obj.position.copy(pos); obj.rotation.copy(rot); obj.scale.copy(sca); return cv.toDataURL();
  }
}
const V3 = new THREE.Vector3(), V3b = new THREE.Vector3(), B3 = new THREE.Box3();
// size of what can really be seen: light beams and sound rings do not count
const solid = obj => { const b = new THREE.Box3(); obj.traverseVisible(m => { if (!m.isMesh || m.material.blending === THREE.AdditiveBlending || (m.material.transparent && m.material.opacity < .5)) return; if (!m.geometry.boundingBox) m.geometry.computeBoundingBox(); b.union(B3.copy(m.geometry.boundingBox).applyMatrix4(m.matrixWorld)); }); return b; };
