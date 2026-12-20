// 3Dの舞台：手帳・モンスター・演出。window.Stage として game.js から呼ばれる
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const { RANKS, TYPES, sfx } = window.HUNT;
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const C = h => new THREE.Color(h);
const rngOf = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const R = (a, b) => a + Math.random() * (b - a);

/* ---------- レンダラー ---------- */
const canvas = document.getElementById('gl');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = .95;
const scene = new THREE.Scene();
const envOf = r => { const p = new THREE.PMREMGenerator(r); return p.fromScene(new RoomEnvironment(), .04).texture; };
scene.environment = envOf(renderer);
const cam = new THREE.PerspectiveCamera(35, 1, .1, 120);

const key = new THREE.DirectionalLight('#fff3e0', 1.55); key.position.set(3, 5, 6);
const rimA = new THREE.DirectionalLight('#ffffff', 3); rimA.position.set(-5, 3, -4);
const rimB = new THREE.DirectionalLight('#ff4d3d', 2.2); rimB.position.set(5, -1, -4);
const glow = new THREE.PointLight('#ffffff', 0, 14); glow.position.set(0, 0, 2.2);
scene.add(key, rimA, rimB, glow);

const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 }));
composer.addPass(new RenderPass(scene, cam));
const bloom = new UnrealBloomPass(new THREE.Vector2(4, 4), .5, .65, 1.05);
composer.addPass(bloom);
const lens = new ShaderPass({
  uniforms: { tDiffuse: { value: null }, kick: { value: 0 }, flash: { value: 0 }, fcol: { value: C('#ffffff') }, dark: { value: 0 } },
  vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `uniform sampler2D tDiffuse;uniform float kick,flash,dark;uniform vec3 fcol;varying vec2 u;
  void main(){vec2 d=u-.5;vec3 c=vec3(0.);
    for(int i=0;i<6;i++){float k=1.-kick*.05*float(i);
      c.r+=texture2D(tDiffuse,.5+d*(k-kick*.03)).r;c.g+=texture2D(tDiffuse,.5+d*k).g;c.b+=texture2D(tDiffuse,.5+d*(k+kick*.03)).b;}
    c/=6.;c*=1.-smoothstep(.35,.95,length(d))*.75;c*=1.-dark;c=mix(c,fcol*3.,flash);gl_FragColor=vec4(c,1.);}`
});
composer.addPass(lens);
composer.addPass(new OutputPass());

/* ---------- トゥイーン（画面が裏に回っても止まらない） ---------- */
const E = {
  lin: t => t, out: t => 1 - (1 - t) ** 3, in: t => t ** 3, io: t => t < .5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2,
  back: t => 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2,
  el: t => t <= 0 ? 0 : t >= 1 ? 1 : 2 ** (-9 * t) * Math.sin((t * 8 - .75) * 2.094) + 1
};
let tws = [];
const tw = (ms, fn, ease = E.out) => new Promise(res => tws.push({ t0: performance.now(), ms, fn, ease, res }));
const wait = ms => tw(ms, () => { });
const to = (o, p, ms, ease) => { const a = {}; for (const k in p) a[k] = o[k]; return tw(ms, t => { for (const k in p) o[k] = a[k] + (p[k] - a[k]) * t; }, ease); };
function runTweens(now) {
  const live = tws; tws = [];
  for (const w of live) { const t = Math.min(1, (now - w.t0) / w.ms); w.fn(w.ease(Math.max(0, t))); if (t < 1) tws.push(w); else w.res(); }
}
const FX = { shake: 0, kick: 0, flash: 0, dark: 0 };
const kick = (k, s = k) => { if (RM) return; FX.kick = Math.max(FX.kick, k); FX.shake = Math.max(FX.shake, s); };
const flash = (a, col = '#ffffff', ms = 500) => { lens.uniforms.fcol.value.set(col); return tw(ms, t => FX.flash = (RM ? a * .35 : a) * (1 - t)); };

/* ---------- 背景と床の魔法陣 ---------- */
const acc = C(RANKS[0].acc), accTo = acc.clone();
const bgMat = new THREE.ShaderMaterial({
  depthWrite: false, uniforms: { t: { value: 0 }, a: { value: acc }, p: { value: 0 } },
  vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `varying vec2 u;uniform float t,p;uniform vec3 a;
  float h(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}
  float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
  float fb(vec2 p){float s=0.,w=.5;for(int i=0;i<4;i++){s+=w*n(p);p=p*2.1+3.7;w*=.5;}return s;}
  void main(){vec2 q=(u-.5)*vec2(3.2,2.);float r=length(q*vec2(.8,1.));
    float f=fb(q*2.2+vec2(t*.05,-t*.09)+fb(q*3.-t*.04));
    vec3 base=mix(vec3(.004,.022,.03),vec3(.012,.07,.085),smoothstep(1.1,0.,r));
    vec3 c=base+a*pow(f,3.2)*smoothstep(1.2,.1,r)*(.55+p);
    float an=atan(q.y,q.x);c+=a*p*.35*smoothstep(.55,1.,n(vec2(cos(an),sin(an))*6.+t*.5))*smoothstep(1.4,.1,r);
    gl_FragColor=vec4(c,1.);}`
});
const bg = new THREE.Mesh(new THREE.PlaneGeometry(70, 44), bgMat); bg.position.z = -18; scene.add(bg);

function ringTex() {
  const c = document.createElement('canvas'); c.width = c.height = 1024; const g = c.getContext('2d'); g.translate(512, 512);
  g.strokeStyle = g.fillStyle = '#fff'; g.shadowColor = '#fff'; g.shadowBlur = 8;
  [[500, 3], [478, 8], [380, 2], [250, 3], [236, 1]].forEach(([r, w]) => { g.lineWidth = w; g.beginPath(); g.arc(0, 0, r, 0, 7); g.stroke(); });
  for (let i = 0; i < 72; i++) { g.save(); g.rotate(i / 72 * 6.2832); g.fillRect(-1.5, -470, 3, i % 6 ? 14 : 34); g.restore(); }
  g.font = '700 46px "Reggae One",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  [...'だれが困ってる・なぜ起きてる・どう解決する・'.repeat(2)].forEach((ch, i, a) => { g.save(); g.rotate(i / a.length * 6.2832); g.fillText(ch, 0, -418); g.restore(); });
  g.lineWidth = 3; for (let k = 0; k < 2; k++) { g.beginPath(); for (let i = 0; i < 4; i++) { const a = i * 1.5708 + k * .7854; g[i ? 'lineTo' : 'moveTo'](Math.cos(a) * 378, Math.sin(a) * 378); } g.closePath(); g.stroke(); }
  for (let i = 0; i < 4; i++) { g.save(); g.rotate(i * 1.5708); g.fillRect(-2, -250, 4, 110); g.restore(); }
  const t = new THREE.CanvasTexture(c); t.anisotropy = 8; return t;
}
const glowMat = (map, color, op = 1) => new THREE.MeshBasicMaterial({ map, color, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
const floorTex = ringTex();
const floor = new THREE.Mesh(new THREE.PlaneGeometry(9, 9), glowMat(floorTex, acc, .55)); floor.rotation.x = -Math.PI / 2; floor.position.y = -2.45; scene.add(floor);

/* ---------- 粒子 ---------- */
const N = innerWidth < 700 ? 1800 : 3200;
const pp = new Float32Array(N * 3), pv = new Float32Array(N * 3), pc = new Float32Array(N * 3), ps = new Float32Array(N), pl = new Float32Array(N), pm = new Float32Array(N), pd = new Float32Array(N), pg = new Float32Array(N), pa = new Float32Array(N), pt = new Float32Array(N * 3);
const pGeo = new THREE.BufferGeometry();
pGeo.setAttribute('position', new THREE.BufferAttribute(pp, 3)); pGeo.setAttribute('color', new THREE.BufferAttribute(pc, 3));
pGeo.setAttribute('sz', new THREE.BufferAttribute(ps, 1)); pGeo.setAttribute('al', new THREE.BufferAttribute(pa, 1));
const pMat = new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { k: { value: 600 } },
  vertexShader: 'attribute vec3 color;attribute float sz,al;varying vec3 c;varying float a;uniform float k;void main(){c=color;a=al;vec4 m=modelViewMatrix*vec4(position,1.);gl_PointSize=sz*k/-m.z;gl_Position=projectionMatrix*m;}',
  fragmentShader: 'varying vec3 c;varying float a;void main(){vec2 d=gl_PointCoord-.5;float r=length(d);float s=smoothstep(.5,0.,r);float st=max(0.,1.-abs(d.x*d.y)*260.)*smoothstep(.5,.05,r);gl_FragColor=vec4(c*(s*s*1.6+st*.8),a*s);}'
});
const pts = new THREE.Points(pGeo, pMat); pts.frustumCulled = false; scene.add(pts);
let pi = 0; const tc = new THREE.Color();
function emit(n, f) {
  for (let j = 0; j < n; j++) {
    const i = pi = (pi + 1) % N, o = f(j); if (!o) continue;
    pp.set(o.p, i * 3); pv.set(o.v || [0, 0, 0], i * 3); tc.set(o.c); pc.set([tc.r, tc.g, tc.b], i * 3);
    ps[i] = o.s || .1; pl[i] = pm[i] = o.l || 1; pd[i] = o.d ?? 1; pg[i] = o.to ? 99 : (o.g || 0); if (o.to) pt.set(o.to, i * 3);
  }
}
const sph = (v) => { const a = R(0, 6.283), z = R(-1, 1), q = Math.sqrt(1 - z * z); return [q * Math.cos(a) * v, z * v, q * Math.sin(a) * v]; };
function burst(p, cols, n = 300, pow = 9, sz = .16) { emit(n, () => { const v = sph(R(.2, 1) * pow); return { p: [p.x, p.y, p.z], v, c: cols[Math.random() * cols.length | 0], s: R(.3, 1) * sz, l: R(.5, 1.8), d: 2.4, g: -1.6 }; }); }
function gather(p, cols, n = 14, rad = 5) { emit(n, () => { const o = sph(R(.7, 1) * rad); return { p: [p.x + o[0], p.y + o[1], p.z + o[2]], v: [-o[1] * 1.1, o[0] * 1.1, 0], c: cols[Math.random() * cols.length | 0], s: R(.05, .16), l: R(.6, 1.1), d: .6, to: [p.x, p.y, p.z] }; }); }
function updParticles(dt) {
  for (let i = 0; i < N; i++) {
    if (pl[i] <= 0) { pa[i] = 0; continue; }
    pl[i] -= dt; const k = i * 3, f = Math.exp(-pd[i] * dt);
    if (pg[i] === 99) { const a = 1 - pl[i] / pm[i], s = (6 + 50 * a * a) * dt; for (let q = 0; q < 3; q++) { pv[k + q] = pv[k + q] * f + (pt[k + q] - pp[k + q]) * s; } if (a > .75) for (let q = 0; q < 3; q++)pp[k + q] += (pt[k + q] - pp[k + q]) * Math.min(1, dt * 12); }
    else { pv[k] *= f; pv[k + 1] = pv[k + 1] * f + pg[i] * dt; pv[k + 2] *= f; }
    pp[k] += pv[k] * dt; pp[k + 1] += pv[k + 1] * dt; pp[k + 2] += pv[k + 2] * dt;
    pa[i] = Math.max(0, Math.min(1, pl[i] / pm[i] * 2.2));
  }
  for (const n of ['position', 'color', 'sz', 'al']) pGeo.attributes[n].needsUpdate = true;
}

/* ---------- 光の輪・斬撃・放射光・光柱 ---------- */
const UV = 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';
const addMat = (frag, uni) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { c: { value: C('#fff') }, k: { value: 0 }, t: { value: 0 }, ...uni }, vertexShader: UV, fragmentShader: 'varying vec2 u;uniform vec3 c;uniform float k,t;' + frag });
const drop = m => { scene.remove(m); m.geometry.dispose(); m.material.dispose(); };
function ring(p, col, size = 5, ms = 800, flat = false) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), addMat('void main(){float r=length(u-.5)*2.;float w=.02+.2*(1.-k);float a=smoothstep(w,0.,abs(r-.85))*(1.-k);gl_FragColor=vec4(mix(c,vec3(1.),a*a*.6)*a*2.,a);}'));
  m.material.uniforms.c.value.set(col); m.position.copy(p); if (flat) m.rotation.x = -1.35; m.renderOrder = 5; scene.add(m);
  return tw(ms, t => { m.material.uniforms.k.value = t; m.scale.setScalar(.2 + size * 2 * t); }).then(() => drop(m));
}
function slash(ang, col, p = V(0, 0, 1.6), L = 6) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(L, L * .5), addMat('void main(){float x=u.x*2.-1.;float y=(u.y-.5)*2.+x*x*.35-.12;float hd=smoothstep(k*2.6-1.,k*2.6-1.25,x)*smoothstep(k*3.2-2.6,k*3.2-1.6,x);float w=.13*(1.-x*x);float a=smoothstep(w,0.,abs(y))*hd;gl_FragColor=vec4(mix(c,vec3(1.),a)*a*4.,a);}'));
  m.material.uniforms.c.value.set(col); m.position.copy(p); m.rotation.z = ang; m.renderOrder = 8; scene.add(m);
  return tw(380, t => m.material.uniforms.k.value = t, E.lin).then(() => drop(m));
}
const rays = new THREE.Mesh(new THREE.PlaneGeometry(16, 16), addMat('void main(){vec2 d=u-.5;float r=length(d)*2.;float a=atan(d.y,d.x);float s=pow(.5+.5*sin(a*11.+t*.7),3.)+pow(.5+.5*sin(a*7.-t*.5+1.),4.)+.4*pow(.5+.5*sin(a*23.+t),6.);float v=s*smoothstep(1.,.0,r)*smoothstep(0.,.25,r)*k*.5;gl_FragColor=vec4(c*v,v);}'));
rays.material.depthTest = true; rays.position.z = -2.5; scene.add(rays);
const beam = new THREE.Mesh(new THREE.PlaneGeometry(7, 26), addMat('void main(){float x=abs(u.x-.5)*2.;float a=(smoothstep(.55,0.,x)*.5+smoothstep(.12,0.,x)*1.3)*k*(.8+.2*sin(u.y*60.-t*22.));gl_FragColor=vec4(mix(c,vec3(1.),smoothstep(.2,0.,x)*.7)*a,a);}'));
beam.position.z = -1.6; beam.material.depthTest = true; scene.add(beam);
const G = { rays: 0, beam: 0, bgp: 0 };

/* ---------- 手帳 ---------- */
const BW = 2.6, BH = 3.6;
function emblem(g, cx, cy, r, crown) { // 照準と「！」の紋章
  g.lineWidth = r * .1; g.beginPath(); g.arc(cx, cy, r, 0, 7); g.stroke();
  g.lineWidth = r * .03; g.beginPath(); g.arc(cx, cy, r * .8, 0, 7); g.stroke();
  for (let i = 0; i < 4; i++) { g.save(); g.translate(cx, cy); g.rotate(i * 1.5708); g.beginPath(); g.moveTo(-r * .09, -r * 1.28); g.lineTo(r * .09, -r * 1.28); g.lineTo(r * .03, -r * .62); g.lineTo(-r * .03, -r * .62); g.fill(); g.restore(); }
  g.beginPath(); g.moveTo(cx - r * .14, cy - r * .46); g.lineTo(cx + r * .14, cy - r * .46); g.lineTo(cx + r * .06, cy + r * .16); g.lineTo(cx - r * .06, cy + r * .16); g.fill();
  g.beginPath(); g.arc(cx, cy + r * .36, r * .1, 0, 7); g.fill();
  if (crown > 0) for (const s of [-1, 1]) for (let i = 0; i < 4 + Math.min(crown, 3); i++) { // 月桂の葉
    const a = 2.86 - i * .27, x = cx + s * Math.sin(a) * r * 1.52, y = cy - Math.cos(a) * r * 1.52;
    g.save(); g.translate(x, y); g.rotate(s * (a + 1.05)); g.beginPath(); g.ellipse(0, 0, r * .062, r * .19, 0, 0, 7); g.fill(); g.restore();
  }
}
function coverTex(r) {
  const K = RANKS[r], W = 832, H = 1152, mk = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; return c.getContext('2d'); };
  const col = mk(), mr = mk(), bp = mk(), em = mk(), rnd = rngOf(77 + r);
  col.fillStyle = K.cover; col.fillRect(0, 0, W, H); mr.fillStyle = `rgb(0,${K.rough},${K.metal || 0})`; mr.fillRect(0, 0, W, H); bp.fillStyle = '#777'; bp.fillRect(0, 0, W, H); em.fillStyle = '#000'; em.fillRect(0, 0, W, H);
  for (let i = 0; i < 260; i++) { const x = rnd() * W, y = rnd() * H, q = 40 + rnd() * 160, gr = col.createRadialGradient(x, y, 0, x, y, q), a = rnd() * (r >= 5 ? .05 : .13); gr.addColorStop(0, rnd() < .5 ? `rgba(0,0,0,${a})` : `rgba(255,235,200,${a * .6})`); gr.addColorStop(1, 'rgba(0,0,0,0)'); col.fillStyle = gr; col.fillRect(x - q, y - q, q * 2, q * 2); }
  if (r === 0) for (let i = 0; i < 2600; i++) { col.fillStyle = `rgba(${rnd() < .5 ? '70,45,20' : '255,235,200'},${rnd() * .25})`; col.fillRect(rnd() * W, rnd() * H, 2 + rnd() * 12, 1.5); }
  else if (r < 5) for (let i = 0; i < 15000; i++) { const x = rnd() * W, y = rnd() * H; bp.fillStyle = `rgba(${rnd() < .5 ? 0 : 200},${rnd() < .5 ? 0 : 200},120,.2)`; bp.beginPath(); bp.ellipse(x, y, 2 + rnd() * 7, 2 + rnd() * 4, rnd() * 3, 0, 7); bp.fill(); }
  else for (let i = 0; i < 26; i++) { bp.strokeStyle = 'rgba(0,0,0,.5)'; bp.lineWidth = 3; bp.beginPath(); const y = i * 48; bp.moveTo(0, y + 200); bp.lineTo(W / 2, y - 120); bp.lineTo(W, y + 200); bp.stroke(); } // 装甲の継ぎ目
  const all = (f, foil, lit) => {
    [[col, foil], [mr, K.foilM ? 'rgb(0,70,255)' : 'rgb(0,200,0)'], [bp, '#eee'], lit && [em, K.litG || K.lit]].filter(Boolean).forEach(([g, c]) => { g.save(); g.fillStyle = g.strokeStyle = c; if (g === em) { g.shadowColor = K.lit; g.shadowBlur = 26; } f(g); g.restore(); });
  };
  const bow = g => { const b = g.createLinearGradient(0, 0, W, H); ['#ff5f8f', '#ffb84d', '#f6ff6b', '#5dffb0', '#4dc8ff', '#b07bff', '#ff6fd2'].forEach((c, i) => b.addColorStop(i / 6, c)); return b; };
  const F = r === 6 ? bow(col) : K.foil, lit = r >= 4; if (r === 6) K.litG = bow(em);
  if (r === 0) {
    col.save(); col.translate(W / 2, 400); col.rotate(-.035); col.fillStyle = '#cdbf9f'; col.shadowColor = 'rgba(0,0,0,.5)'; col.shadowBlur = 18; col.fillRect(-300, -150, 600, 300); col.shadowBlur = 0;
    col.fillStyle = '#1b1510'; col.textAlign = 'center'; col.font = '84px "Yusei Magic",sans-serif'; col.fillText('ハンター手帳', 0, 22); col.font = '42px "Yusei Magic",sans-serif'; col.fillText('見習い', 0, 100);
    col.fillStyle = 'rgba(225,90,70,.75)'; col.fillRect(-360, -165, 170, 46); col.fillStyle = 'rgba(80,170,170,.75)'; col.fillRect(200, 118, 170, 46); col.restore();
    col.save(); col.translate(W / 2, 800); col.rotate(.06); col.globalAlpha = .7; col.strokeStyle = col.fillStyle = '#3b2716'; emblem(col, 0, 0, 120, 0); col.restore();
  } else {
    const inset = [0, 46, 52, 52, 58, 56, 56][r];
    if (r < 4) { // 縫い目
      for (const g of [col, bp]) { g.save(); g.setLineDash([22, 13]); g.lineWidth = 7; g.strokeStyle = g === col ? K.stitch : '#fff'; g.strokeRect(inset, inset, W - inset * 2, H - inset * 2); g.restore(); }
    } else all(g => { // 金銀の飾り枠
      g.lineWidth = 8; g.strokeRect(inset, inset, W - inset * 2, H - inset * 2); g.lineWidth = 3; g.strokeRect(inset + 20, inset + 20, W - inset * 2 - 40, H - inset * 2 - 40);
      for (const sx of [0, 1]) for (const sy of [0, 1]) { g.save(); g.translate(sx ? W : 0, sy ? H : 0); g.scale(sx ? -1 : 1, sy ? -1 : 1); g.lineWidth = 7; for (let i = 0; i < 4; i++) { g.beginPath(); g.arc(inset + 24, inset + 24, 70 + i * 34, .1 + i * .05, 1.47 - i * .05); g.stroke(); } g.beginPath(); g.moveTo(110, 110); g.lineTo(240, 180); g.lineTo(180, 240); g.fill(); g.restore(); }
    }, F, r >= 5);
    all(g => emblem(g, W / 2, 440, r < 3 ? 130 : 150, Math.max(0, r - 1)), F, lit);
    all(g => { g.textAlign = 'center'; g.font = '104px "Reggae One",sans-serif'; g.fillText('ハンター手帳', W / 2, 800); }, F, r >= 6);
    all(g => { g.textAlign = 'center'; g.font = '62px "Reggae One",sans-serif'; g.lineWidth = 5; g.strokeRect(W / 2 - 170, 868, 340, 104); g.fillText(K.name, W / 2, 942); }, F, r >= 6);
    if (r === 6) { // ひびから漏れる光
      em.strokeStyle = K.litG; em.shadowColor = K.lit; em.shadowBlur = 24; for (let i = 0; i < 16; i++) { let x = rnd() * W, y = rnd() < .5 ? 0 : H, d = y ? -1 : 1; em.lineWidth = 2 + rnd() * 5; em.beginPath(); em.moveTo(x, y); for (let q = 0; q < 6; q++) { x += (rnd() - .5) * 120; y += d * (25 + rnd() * 50); em.lineTo(x, y); } em.stroke(); }
    }
  }
  const T = (g, s) => { const t = new THREE.CanvasTexture(g.canvas); if (s) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
  return { map: T(col, 1), mr: T(mr), bump: T(bp), em: T(em, 1) };
}
const pageTex = (() => { const c = document.createElement('canvas'); c.width = 8; c.height = 256; const g = c.getContext('2d'); for (let y = 0; y < 256; y++) { g.fillStyle = y % 5 < 2 ? '#b9ac8e' : '#efe6cf'; g.fillRect(0, y, 8, 1); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.rotation = Math.PI / 2; t.center.set(.5, .5); return t; })();
const metal = (c, rough = .22, o = {}) => new THREE.MeshPhysicalMaterial({ color: c, metalness: 1, roughness: rough, clearcoat: .4, ...o });
const mesh = (g, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); return o; };
function buildBook(r) {
  const K = RANKS[r], root = new THREE.Group(), pivot = new THREE.Group(), gear = new THREE.Group(), outer = new THREE.Group(), spin = [];
  const tx = coverTex(r), leather = new THREE.MeshPhysicalMaterial({ color: K.cover, roughness: K.rough / 255, metalness: (K.metal || 0) / 255, clearcoat: r > 2 ? .35 : 0, clearcoatRoughness: .4 });
  root.add(mesh(new RoundedBoxGeometry(BW, BH, .12, 4, .055), leather, 0, 0, -.27));
  root.add(mesh(new RoundedBoxGeometry(.16, BH, .66, 4, .07), leather, -BW / 2, 0, 0));
  const pageM = new THREE.MeshStandardMaterial({ map: pageTex, roughness: .9, color: r === 6 ? '#55505f' : r === 5 ? '#ffffff' : '#f3e8cd' });
  root.add(mesh(new THREE.BoxGeometry(BW - .16, BH - .16, .42), pageM, -.02, 0, 0));
  const inner = mesh(new THREE.PlaneGeometry(BW - .2, BH - .2), new THREE.MeshBasicMaterial({ color: K.acc, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }), 0, 0, .225); root.add(inner);
  pivot.position.set(-BW / 2, 0, .27); root.add(pivot);
  const cov = new THREE.Group(); cov.position.x = BW / 2; pivot.add(cov);
  cov.add(mesh(new RoundedBoxGeometry(BW, BH, .12, 4, .055), leather));
  const s = new THREE.Shape(), q = .09, w = BW / 2 - .012, h = BH / 2 - .012; s.moveTo(-w + q, -h); s.lineTo(w - q, -h); s.quadraticCurveTo(w, -h, w, -h + q); s.lineTo(w, h - q); s.quadraticCurveTo(w, h, w - q, h); s.lineTo(-w + q, h); s.quadraticCurveTo(-w, h, -w, h - q); s.lineTo(-w, -h + q); s.quadraticCurveTo(-w, -h, -w + q, -h);
  const fg = new THREE.ShapeGeometry(s), uv = fg.attributes.uv, po = fg.attributes.position; for (let i = 0; i < uv.count; i++)uv.setXY(i, po.getX(i) / BW + .5, po.getY(i) / BH + .5);
  const face = new THREE.MeshPhysicalMaterial({ map: tx.map, roughnessMap: tx.mr, metalnessMap: tx.mr, metalness: 1, roughness: 1, bumpMap: tx.bump, bumpScale: r < 5 ? 2.2 : 3, emissiveMap: tx.em, emissive: '#ffffff', emissiveIntensity: r >= 4 ? 1.1 : 0, clearcoat: r >= 3 ? .4 : 0, clearcoatRoughness: .3 });
  if (r === 6) { face.iridescence = 1; face.iridescenceIOR = 1.9; face.iridescenceThicknessRange = [150, 620]; }
  cov.add(mesh(fg, face, 0, 0, .062)); cov.add(gear);
  const gm = metal(K.gear || K.foil, r === 1 ? .4 : .2);
  if (r === 0) { gear.add(mesh(new THREE.BoxGeometry(.1, BH + .03, .03), new THREE.MeshStandardMaterial({ color: '#3a3f3f', roughness: .9 }), .98, 0, .075)); }
  if (r === 1 || r === 2 || r === 3) { // ベルトと留め具
    const y = -1.36 + (r === 3 ? .04 : 0), st = new THREE.MeshPhysicalMaterial({ color: K.strap, roughness: .55 });
    gear.add(mesh(new RoundedBoxGeometry(BW + .06, .3, .07, 3, .03), st, 0, y, .08));
    const b = new THREE.Shape(); b.moveTo(-.27, -.26); b.lineTo(.27, -.26); b.lineTo(.27, .26); b.lineTo(-.27, .26); b.closePath(); const ho = new THREE.Path(); ho.moveTo(-.17, -.16); ho.lineTo(-.17, .16); ho.lineTo(.17, .16); ho.lineTo(.17, -.16); ho.closePath(); b.holes.push(ho);
    gear.add(mesh(new THREE.ExtrudeGeometry(b, { depth: .05, bevelSize: .03, bevelThickness: .03, bevelSegments: 3 }), gm, .6, y, .1)); gear.add(mesh(new THREE.CapsuleGeometry(.03, .34, 4, 8).rotateZ(1.5708), gm, .66, y, .19));
  }
  if (r >= 2) { // 角の金具
    const L = [0, 0, .55, .68, .8, .92, 1.02][r], c = new THREE.Shape(); c.moveTo(0, 0); c.lineTo(L, 0); if (r < 4) c.quadraticCurveTo(L * .3, L * .3, 0, L); else { c.lineTo(L * .62, .16); c.quadraticCurveTo(L * .5, L * .5, L * .3, L * .3); c.quadraticCurveTo(L * .5, L * .5, .16, L * .62); c.lineTo(0, L); } c.closePath();
    const eg = new THREE.ExtrudeGeometry(c, { depth: .05, bevelSize: .025, bevelThickness: .025, bevelSegments: 3 });
    [[-1, -1, 0], [1, -1, 1], [1, 1, 2], [-1, 1, 3]].forEach(([x, y, n]) => {
      const m = mesh(eg, gm, x * (BW / 2 + .015), y * (BH / 2 + .015), .05); m.rotation.z = n * 1.5708; gear.add(m);
      gear.add(mesh(new THREE.SphereGeometry(.05, 16, 12), gm, x * (BW / 2 - .16), y * (BH / 2 - .16), .13));
      if (r >= 4) { const k = mesh(new THREE.ConeGeometry(.1, r >= 5 ? .5 : .34, 4), gm, x * (BW / 2 + .1), y * (BH / 2 + .1), .04); k.rotation.z = Math.atan2(y, x) - 1.5708; gear.add(k); }
    });
  }
  if (r >= 4) { // 宝玉
    const gem = mesh(new THREE.OctahedronGeometry(r === 4 ? .24 : .3, r === 4 ? 1 : 0), new THREE.MeshPhysicalMaterial({ color: K.gem, emissive: K.gem, emissiveIntensity: 1.1, roughness: .05, metalness: .1, clearcoat: 1, flatShading: true }), 0, .425, .2); gem.scale.set(1, r === 4 ? 1 : 1.35, .7); gear.add(gem); spin.push(t => gem.material.emissiveIntensity = 1.1 + .5 * Math.sin(t * 2.4));
    gear.add(mesh(new THREE.TorusGeometry(r === 4 ? .28 : .42, .05, 12, 40), gm, 0, .425, .12));
  }
  if (r >= 5) {
    for (let i = 0; i < r - 4; i++) { const hm = glowMat(floorTex, i ? '#4dd8ff' : K.acc, .75); const h = mesh(new THREE.PlaneGeometry(5.6 + i * 1.5, 5.6 + i * 1.5), hm, 0, 0, -.7 - i * .4); outer.add(h); spin.push(t => h.rotation.z = t * (i ? -.16 : .22)); }
    const cg = new THREE.OctahedronGeometry(.17), n = r === 5 ? 5 : 9, cm = new THREE.MeshPhysicalMaterial({ color: K.gem, emissive: K.gem, emissiveIntensity: .9, roughness: .05, flatShading: true });
    for (let i = 0; i < n; i++) { const c = new THREE.Mesh(cg, r === 6 ? cm.clone() : cm); if (r === 6) { c.material.color.setHSL(i / n, 1, .6); c.material.emissive.setHSL(i / n, 1, .5); } outer.add(c); spin.push(t => { const a = t * .55 + i / n * 6.283; c.position.set(Math.cos(a) * 2.25, Math.sin(a * 2 + i) * .5 + Math.sin(a) * .9, Math.sin(a) * 1.5); c.rotation.set(t, t * 1.3 + i, 0); c.scale.set(1, 1.9, 1); }); }
  }
  if (r === 6) { // 金属の翼
    const f = new THREE.Shape(); f.moveTo(0, -.1); f.quadraticCurveTo(.9, -.26, 1.9, .06); f.quadraticCurveTo(1, .2, 0, .1); f.closePath(); const fg2 = new THREE.ExtrudeGeometry(f, { depth: .025, bevelSize: .015, bevelThickness: .015, bevelSegments: 2, curveSegments: 12 });
    const wm = metal('#ffffff', .2, {emissive:'#7a2f8f',emissiveIntensity:.35, iridescence: 1, iridescenceIOR: 1.8 });
    for (const s of [-1, 1]) { const wg = new THREE.Group(); wg.position.set(s * 1.2, .35, -.45); wg.scale.x = s; for (let i = 0; i < 9; i++) { const m = new THREE.Mesh(fg2, wm); m.rotation.z = 1.15 - i * .21; m.position.set(0, -i * .05, -i * .035); m.scale.setScalar(1.5 - i * .09); wg.add(m); } outer.add(wg); spin.push(t => wg.rotation.y = s * (.28 + .16 * Math.sin(t * 1.6))); }
  }
  root.add(outer);
  return { root, pivot, gear, outer, inner, spin, r };
}
function freeze(g) { g.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) { for (const k of ['map', 'roughnessMap', 'bumpMap', 'emissiveMap']) { const t = o.material[k]; if (t && t !== floorTex && t !== pageTex) t.dispose(); } o.material.dispose(); } }); }
let book = null; const holder = new THREE.Group(); scene.add(holder);
const B = { x: 0, y: 0, z: 0, s: 1, ry: 0, rz: 0, open: 0, idle: 1, jit: 0 };
function putBook(r) {
  if (book) { holder.remove(book.root); freeze(book.root); }
  book = buildBook(r); holder.add(book.root);
  accTo.set(RANKS[r].acc); rimB.color.set(RANKS[r].acc);
}

/* ---------- モンスター ---------- */
const bend = (g, k) => { const p = g.attributes.position; g.computeBoundingBox(); const a = g.boundingBox.min.y, h = g.boundingBox.max.y - a; for (let i = 0; i < p.count; i++) { const t = (p.getY(i) - a) / h; p.setX(i, p.getX(i) + k * t * t); } g.computeVertexNormals(); return g; };
const blob = (f, seg = 64) => { const g = new THREE.SphereGeometry(1, seg, seg * .7 | 0).rotateY(-1.5708), p = g.attributes.position, v = V(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); f(v); p.setXYZ(i, v.x, v.y, v.z); } g.computeVertexNormals(); return g; };
/*EXTRA*/
function buildMonster(sp) {
  const T = TYPES[sp.type] || TYPES.moya, rnd = rngOf(sp.seed || 1), g = new THREE.Group(), body = new THREE.Group(), anim = []; g.add(body);
  const base = C(T.col).offsetHSL((rnd() - .5) * .07, .06, -.07 + (rnd() - .5) * .05), dk = base.clone().multiplyScalar(.35), lt = base.clone().lerp(C('#fff'), .45);
  const skin = new THREE.MeshPhysicalMaterial({ color: base, roughness: .5, clearcoat: .4, clearcoatRoughness: .3 });
  const dark = new THREE.MeshPhysicalMaterial({ color: dk, roughness: .4, clearcoat: .5 }), light = new THREE.MeshPhysicalMaterial({ color: lt, roughness: .5 }), bone = new THREE.MeshPhysicalMaterial({ color: '#fff4de', roughness: .3, clearcoat: .6 });
  const white = new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: .1, clearcoat: 1 }), black = new THREE.MeshPhysicalMaterial({ color: '#08090b', roughness: .1, clearcoat: 1 }), iris = new THREE.MeshPhysicalMaterial({ color: T.eye, emissive: T.eye, emissiveIntensity: .45, roughness: .15, clearcoat: 1 }), lit = new THREE.MeshBasicMaterial({ color: '#ffffff' });
  const S = new THREE.SphereGeometry(1, 32, 24), add = (geo, m, x, y, z, sx = 1, sy = sx, sz = sx, par = body) => { const o = mesh(geo, m, x, y, z); o.scale.set(sx, sy, sz); par.add(o); return o; };
  const eyes = [];
  const eye = (x, y, z, r, lid = .5, tilt = .35, par = body) => {
    const e = new THREE.Group(); e.position.set(x, y, z); par.add(e); add(S, white, 0, 0, 0, r, r, r, e);
    const ball = new THREE.Group(); e.add(ball); add(S, iris, 0, 0, r * .52, r * .62, r * .62, r * .56, ball); add(S, black, 0, 0, r * .78, r * .36, r * .44, r * .36, ball); add(S, lit, r * .2, r * .26, r * 1.05, r * .12, r * .12, r * .08, ball);
    const L = add(new THREE.SphereGeometry(1, 28, 14, 0, 6.283, 0, 1.5708), skin, 0, 0, 0, r * 1.1, r * 1.1, r * 1.24, e); L.rotation.set(lid * .34 - .16, 0, x >= 0 ? tilt : -tilt); if (!x) L.rotation.z = 0;
    eyes.push({ ball, e, r });
  };
  const mouth = (x, y, z, w, h, n = 6, par = body) => {
    const m = new THREE.Group(); m.position.set(x, y, z); par.add(m); add(S, new THREE.MeshStandardMaterial({ color: '#2a0409', roughness: .6 }), 0, 0, 0, w, h, .12, m); add(S, new THREE.MeshPhysicalMaterial({ color: '#ff5468', roughness: .25, clearcoat: 1 }), 0, -h * .5, .05, w * .5, h * .4, .1, m);
    const c = new THREE.ConeGeometry(w / n * .95, h * .7, 10); for (let i = 0; i < n; i++) { const u = (i + .5) / n * 2 - 1, e = Math.sqrt(1 - u * u * .9); const t = add(c, bone, u * w * .9, h * e * .72, .1, 1, 1, 1, m); t.rotation.z = Math.PI; if (i % 2) add(c, bone, u * w * .85, -h * e * .72, .1, .8, .7, .8, m); }
    anim.push(t => m.scale.y = 1 + .13 * Math.sin(t * 3 + x)); return m;
  };
  const limb = (x, y, z, r, l, rz, m = skin) => { const o = add(new THREE.CapsuleGeometry(r, l, 6, 16), m, x, y, z); o.rotation.z = rz; anim.push(t => o.rotation.z = rz + .16 * Math.sin(t * 2.6 + x * 3)); return o; };
  const horn = (x, y, z, h, rz, k) => { const o = add(bend(new THREE.ConeGeometry(h * .24, h, 18, 8), k), bone, x, y, z); o.rotation.z = rz; };
  const glyph = (ch, n, rad, sz, col = '#fff') => { const c = document.createElement('canvas'); c.width = c.height = 128; const q = c.getContext('2d'); q.font = ch === '…' ? '900 120px "Zen Kaku Gothic New",sans-serif' : '104px "Reggae One",sans-serif'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillStyle = col; q.fillText(ch, 64, 70); const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; for (let i = 0; i < n; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tx, transparent: true, depthWrite: false })); s.scale.setScalar(sz * (.7 + .5 * rnd())); body.add(s); const o = i / n * 6.283; anim.push(t => s.position.set(Math.cos(t * .7 + o) * rad, .35 + .9 * Math.sin(o * 2.3) + .15 * Math.sin(t * 2 + o), Math.sin(t * .7 + o) * rad * .8)); } };
  const ty = sp.type; let top = 1.05, horns = !['karada', 'machi', 'tabe', 'tsuzuku'].includes(ty);
  if (ty === 'wasure') {
    skin.transparent = true; skin.opacity = .93; add(blob(v => { const a = Math.atan2(v.z, v.x); if (v.y < 0) { const k = -v.y; const s = 1 + k * .55 + .16 * k * Math.sin(a * 6); const l = Math.hypot(v.x, v.z) || 1, r = Math.max(l, k > .02 ? .86 * Math.min(1, l * 3 + .1) : l); v.x = v.x / l * r * s; v.z = v.z / l * r * s; v.y = -k * 1.35 + .1 * Math.sin(a * 6); } }), skin, 0, .2, 0, .98); anim.push(t => { body.children[0].rotation.y = .12 * Math.sin(t * 2); });
    eye(-.36, .45, .78, .27, -.1, .1); eye(.36, .5, .78, .22, -.1, .1); add(S, new THREE.MeshStandardMaterial({ color: '#12333a' }), 0, -.02, .97, .15, .22, .08); limb(-1.1, 0, .25, .15, .35, -.9); limb(1.1, .1, .25, .15, .35, .9); glyph('？', 4, 1.6, .55, '#ffffff'); top = 1.1;
  } else if (ty === 'jikan') {
    add(S, skin, 0, 0, 0, 1.12, 1.12, .72); const c = document.createElement('canvas'); c.width = c.height = 512; const q = c.getContext('2d'); q.fillStyle = '#fff8e6'; q.beginPath(); q.arc(256, 256, 256, 0, 7); q.fill(); q.fillStyle = '#26201c'; q.font = '62px "Chakra Petch",sans-serif'; q.textAlign = 'center'; q.textBaseline = 'middle'; for (let i = 1; i < 13; i++)q.fillText(i, 256 + Math.sin(i * .5236) * 205, 256 - Math.cos(i * .5236) * 205);
    const ft = new THREE.CanvasTexture(c); ft.colorSpace = THREE.SRGBColorSpace; const fm = new THREE.MeshPhysicalMaterial({ map: ft, roughness: .3, clearcoat: 1 }); add(new THREE.CircleGeometry(.86, 48), fm, 0, 0, .66); add(new THREE.TorusGeometry(.88, .09, 14, 60), metal('#ffcf5c'), 0, 0, .64);
    for (const [l, s, w] of [[.5, 6, .05], [.36, .8, .075]]) { const h = new THREE.Group(); h.position.z = .72; body.add(h); add(new THREE.BoxGeometry(w, l, .03), black, 0, l / 2, 0, 1, 1, 1, h); anim.push(t => h.rotation.z = -t * s); }
    eye(-.36, .24, .74, .27, .55, .45); eye(.36, .24, .74, .27, .55, .45); mouth(0, -.36, .74, .4, .18, 7);
    for (const s of [-1, 1]) { const b = add(new THREE.SphereGeometry(.42, 28, 16, 0, 6.283, 0, 1.6), metal('#ffcf5c'), s * .68, 1.0, 0); b.rotation.z = -s * .6; anim.push(t => b.position.x = s * .68 + .03 * Math.sin(t * 45)); limb(s * .5, -1.2, 0, .15, .28, s * .2, dark); limb(s * 1.22, -.1, .1, .12, .4, s * 1, dark); } top = 1.15;
  } else if (ty === 'hito') {
    add(blob(v => { const a = Math.atan2(v.y, v.x); const k = 1 + .09 * Math.sin(a * 7); v.x *= k * 1.12; v.y *= k; }), skin, 0, 0, 0, 1.02); const kn = add(new THREE.TorusKnotGeometry(1.12, .075, 220, 12, 3, 5), light, 0, 0, 0, 1, .95, .8); anim.push(t => kn.rotation.z = t * .25);
    eye(-.42, .3, .84, .33, .35, .5); eye(.44, .36, .88, .22, .35, .5); const m = add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([-.45, -.3, -.15, 0, .15, .3, .45].map((x, i) => V(x, i % 2 ? .1 : -.06, 0)), false, 'catmullrom', .05), 60, .05, 8), black, 0, -.32, 1.0); anim.push(t => m.scale.y = 1 + .3 * Math.sin(t * 9)); limb(-1.25, -.2, .2, .14, .45, -.8); limb(1.25, -.2, .2, .14, .45, .8); glyph('…', 3, 1.75, .7, '#ffffff'); top = 1;
  } else if (ty === 'mono') {
    const wood = skin; add(new RoundedBoxGeometry(2.1, 1.05, 1.5, 4, .12), wood, 0, -.5, 0); const lid = new THREE.Group(); lid.position.set(0, .06, -.72); body.add(lid); add(new RoundedBoxGeometry(2.16, .62, 1.56, 5, .2), wood, 0, .3, .74, 1, 1, 1, lid); for (const x of [-.72, .72]) { add(new RoundedBoxGeometry(.2, .68, 1.62, 3, .06), metal('#ffd27a', .3), x, .3, .74, 1, 1, 1, lid); add(new RoundedBoxGeometry(.2, 1.1, 1.56, 3, .06), metal('#ffd27a', .3), x, -.5, 0); }
    anim.push(t => lid.rotation.x = -.42 - .12 * Math.sin(t * 2.8)); add(new THREE.BoxGeometry(1.9, .12, 1.3), black, 0, .04, 0); const c = new THREE.ConeGeometry(.13, .34, 12); for (let i = 0; i < 7; i++) { add(c, bone, -.84 + i * .28, .16, .68); const u = add(c, bone, -.84 + i * .28, -.12, 1.4, 1, 1, 1, lid); u.rotation.z = Math.PI; }
    const tg = add(bend(new THREE.CapsuleGeometry(.26, .9, 6, 16), .2), new THREE.MeshPhysicalMaterial({ color: '#ff4f6b', roughness: .2, clearcoat: 1 }), .2, -.2, .86, 1, 1, .35); anim.push(t => tg.rotation.z = .2 * Math.sin(t * 2.2)); eye(-.45, .52, 1.3, .27, .5, .4, lid); eye(.45, .52, 1.3, .27, .5, .4, lid);
    const p = add(new THREE.CylinderGeometry(.08, .08, 1.1, 6), new THREE.MeshPhysicalMaterial({ color: '#ffd23f' }), -.5, .55, -.1); p.rotation.z = .3; const u = add(new THREE.CylinderGeometry(.04, .04, 1.2, 8), metal('#c9d6dd'), .75, .5, -.2); u.rotation.z = -.5; add(S, new THREE.MeshPhysicalMaterial({ color: '#4ac6ff', clearcoat: 1 }), .1, .35, -.1, .26); top = .75;
  } else if (ty === 'machi') {
    const rk = new THREE.MeshPhysicalMaterial({ color: base, roughness: .75, flatShading: true }); const ro = new THREE.IcosahedronGeometry(1.15, 2), p = ro.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), n = 1 + .09 * Math.sin(x * 9 + y * 5) * Math.cos(z * 7 + x * 3); p.setXYZ(i, x * n * 1.12, Math.max(-.6, y * n * .78), z * n); } ro.computeVertexNormals(); add(ro, rk, 0, -.2, 0);
    const wc = document.createElement('canvas'); wc.width = 32; wc.height = 64; const q = wc.getContext('2d'); q.fillStyle = '#000'; q.fillRect(0, 0, 32, 64); for (let y = 0; y < 8; y++)for (let x = 0; x < 3; x++)if (rnd() < .65) { q.fillStyle = rnd() < .8 ? '#ffdf8a' : '#8ae9ff'; q.fillRect(4 + x * 10, 4 + y * 8, 5, 4); } const wt = new THREE.CanvasTexture(wc); wt.colorSpace = THREE.SRGBColorSpace; wt.magFilter = THREE.NearestFilter; const bm = new THREE.MeshPhysicalMaterial({ color: dk, roughness: .5, emissiveMap: wt, emissive: '#ffffff', emissiveIntensity: .9 });
    for (let i = 0; i < 13; i++) { const a = i / 13 * 6.283 + rnd(), q2 = i < 4 ? .25 : .72, h = .4 + rnd() * .75 + (i < 4 ? .4 : 0); add(new THREE.BoxGeometry(.3, h, .3), bm, Math.cos(a) * q2, .42 + h / 2 - (i < 4 ? 0 : .2), Math.sin(a) * q2 * .8 - .18); }
    eye(-.42, -.05, 1.0, .28, .6, .4); eye(.42, -.05, 1.0, .28, .6, .4); mouth(0, -.52, 1.0, .52, .17, 8); for (const s of [-1, 1]) { limb(s * .95, -.95, .45, .27, .25, s * .25, rk); limb(s * .8, -.95, -.5, .25, .22, s * .25, rk); } top = .95;
  } else if (ty === 'karada') {
    add(blob(v => { const k = v.y < -.1 ? -v.y - .1 : 0, a = Math.atan2(v.z, v.x); v.x *= 1.15 + k * .5; v.z *= 1.05 + k * .45; v.y = v.y < -.55 ? -.55 - .2 * Math.max(0, Math.sin(a * 5)) * k : v.y * .95; }), skin, 0, -.2, 0, 1.12); eye(-.42, .12, .96, .3, 1.05, .06); eye(.42, .12, .96, .3, 1.05, .06); add(S, new THREE.MeshStandardMaterial({ color: '#141032' }), .1, -.36, 1.08, .17, .13, .1); const dr = add(S, new THREE.MeshPhysicalMaterial({ color: '#c4f0ff', roughness: .05, clearcoat: 1 }), .3, -.48, 1.16, .07, .12, .06); anim.push(t => dr.scale.y = .12 + .05 * Math.sin(t * 2));
    const cap = add(bend(new THREE.ConeGeometry(.62, 1.35, 30, 12), .85), new THREE.MeshPhysicalMaterial({ color: '#ff6b8f', roughness: .8, sheen: 1 }), -.1, 1.2, 0); cap.rotation.z = .12; add(new THREE.TorusGeometry(.58, .13, 12, 36), light, -.06, .66, 0).rotation.x = 1.5708; add(S, light, .82, 1.82, 0, .18); limb(-1.3, -.45, .4, .17, .35, -.4); limb(1.3, -.45, .4, .17, .35, .4); glyph('Z', 3, 1.7, .55, '#dfe6ff'); top = .75;
  } else if (ty === 'shigoto') {
    const pm2 = new THREE.MeshPhysicalMaterial({ color: '#f7f3e8', roughness: .7 }); for (let i = 0; i < 13; i++) { const o = add(new RoundedBoxGeometry(1.75, .13, 1.35, 2, .02), i % 4 === 2 ? skin : pm2, (rnd() - .5) * .16, -1.05 + i * .155, (rnd() - .5) * .12); const a = (rnd() - .5) * .5; anim.push(t => { o.rotation.y = a + .05 * Math.sin(t * 2 + i * .5); o.position.x = .07 * Math.sin(t * 1.7 + i * .35); }); }
    eye(-.4, .3, .74, .31, .55, .5); eye(.4, .3, .74, .31, .55, .5); mouth(0, -.38, .76, .55, .22, 8); limb(-1.12, -.2, .2, .13, .6, -.7, dark); limb(1.12, -.2, .2, .13, .6, .7, dark); const sh = new THREE.PlaneGeometry(.5, .68); for (let i = 0; i < 6; i++) { const o = add(sh, new THREE.MeshStandardMaterial({ color: i % 3 ? '#fffaf0' : base, side: THREE.DoubleSide, roughness: .8 }), 0, 0, 0), ph = i * 1.05; anim.push(t => { const a = t * .8 + ph; o.position.set(Math.cos(a) * 1.75, .4 * Math.sin(a * 1.7 + i), Math.sin(a) * 1.2); o.rotation.set(a, a * 1.4, i); }); } top = 1;
  } else if (ty === 'okane') { // 金色の貯金箱ぶた
    add(S, skin, 0, 0, 0, 1.2, 1.05, 1.05); const sn = add(new THREE.CylinderGeometry(.36, .4, .3, 32), light, 0, -.12, 1.08); sn.rotation.x = 1.5708; for (const s of [-1, 1]) { add(S, dark, s * .13, -.12, 1.23, .07, .11, .04); const e = add(new THREE.ConeGeometry(.3, .5, 4), skin, s * .72, .92, .15); e.rotation.z = -s * .5; for (const z of [.5, -.5]) limb(s * .6, -1.05, z, .2, .18, 0); }
    add(new RoundedBoxGeometry(.7, .06, .14, 2, .02), black, 0, 1.05, 0); eye(-.45, .36, .84, .27, .5, .4); eye(.45, .36, .84, .27, .5, .4); mouth(0, -.6, .86, .38, .12, 6);
    const cg = new THREE.CylinderGeometry(.24, .24, .07, 32), cm = metal('#ffd95a'); for (let i = 0; i < 6; i++) { const o = add(cg, cm, 0, 0, 0), p = i * 1.047; anim.push(t => { const a = t * .9 + p; o.position.set(Math.cos(a) * 1.75, .5 + .55 * Math.sin(a * 2 + i), Math.sin(a) * 1.2); o.rotation.set(1.4, 0, t * 3 + i); }); } top = 1.0;
  } else if (ty === 'sumaho') { // 通知だらけのスマホ
    add(new RoundedBoxGeometry(1.7, 2.6, .34, 5, .15), skin, 0, 0, 0); const c = document.createElement('canvas'); c.width = 300; c.height = 480; const q = c.getContext('2d'), gr = q.createLinearGradient(0, 0, 300, 480); gr.addColorStop(0, '#122a6b'); gr.addColorStop(1, '#0a0f2a'); q.fillStyle = gr; q.fillRect(0, 0, 300, 480); const pl = ['#ff5f6d', '#ffc371', '#4be1a0', '#4dc8ff', '#b98cff']; for (let y = 0; y < 2; y++)for (let x = 0; x < 4; x++) { q.fillStyle = pl[(x + y * 3) % 5]; q.beginPath(); q.roundRect(26 + x * 66, 355 + y * 60, 46, 46, 12); q.fill(); } q.fillStyle = '#fff'; q.font = '700 46px "Chakra Petch",sans-serif'; q.textAlign = 'center'; q.fillText('1:00', 150, 66);
    const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; add(new THREE.PlaneGeometry(1.46, 2.34), new THREE.MeshPhysicalMaterial({ map: tx, emissiveMap: tx, emissive: '#ffffff', emissiveIntensity: .45, roughness: .1, clearcoat: 1 }), 0, 0, .176); eye(-.36, .38, .2, .3, .4, .4); eye(.36, .38, .2, .3, .4, .4); mouth(0, -.28, .2, .42, .17, 7);
    for (const s of [-1, 1]) { limb(s * 1.1, -.2, .1, .13, .5, s * .8); limb(s * .45, -1.45, 0, .15, .25, 0, dark); } const rd = new THREE.MeshPhysicalMaterial({ color: '#ff2c44', roughness: .2, clearcoat: 1 }); [[.82, 1.2, .24], [-.9, .85, .17], [.98, .5, .15]].forEach(([x, y, r2], i) => { const o = add(S, rd, x, y, .2, r2); anim.push(t => o.scale.setScalar(r2 * (1 + .22 * Math.max(0, Math.sin(t * 5 + i * 2))))); }); glyph('！', 4, 1.6, .5, '#ff5468'); top = 1.2;
  } else if (ty === 'gomi') { // ふくらんだごみ袋
    add(blob(v => { const a = Math.atan2(v.z, v.x), n = 1 + .05 * Math.sin(a * 9 + v.y * 5) + .04 * Math.sin(a * 5 - v.y * 11); const k = v.y > .55 ? 1 - (v.y - .55) * 1.35 : 1; v.x *= n * k * 1.15; v.z *= n * k * 1.05; v.y = v.y < -.7 ? -.7 - (v.y + .7) * -.25 : v.y * 1.08; }), skin, 0, -.1, 0, 1.12); for (const s of [-1, 1]) { const e = add(bend(new THREE.ConeGeometry(.24, .75, 14, 8), .15), skin, s * .26, 1.32, 0); e.rotation.z = -s * .75; limb(s * 1.25, -.25, .25, .14, .4, s * .8, dark); } add(new THREE.TorusGeometry(.2, .08, 12, 28), light, 0, 1.0, 0).rotation.x = 1.5708;
    eye(-.4, .2, .93, .31, .45, .45); eye(.42, .26, .9, .23, .45, .45); mouth(0, -.42, 1.06, .55, .22, 7); const cn = add(new THREE.CylinderGeometry(.17, .17, .48, 24), metal('#d5dde0', .3), .95, -.62, .72); cn.rotation.set(.5, 0, .7); const bn = add(new THREE.TorusGeometry(.32, .09, 10, 24, 2.4), new THREE.MeshPhysicalMaterial({ color: '#ffd83d', roughness: .5 }), -.78, .62, .62); bn.rotation.z = .4; for (let i = 0; i < 5; i++) { const f = add(S, black, 0, 0, 0, .05), p = i * 1.3; anim.push(t => f.position.set(Math.cos(t * 2.1 + p) * 1.5, .9 + .4 * Math.sin(t * 3.3 + p), Math.sin(t * 2.1 + p) * .9)); } top = 1.35;
  } else if (ty === 'tabe') { // おにぎり
    const tr = new THREE.Shape(); tr.moveTo(-.75, -.95); tr.lineTo(.75, -.95); tr.quadraticCurveTo(1.3, -.95, 1.02, -.42); tr.lineTo(.38, .78); tr.quadraticCurveTo(0, 1.32, -.38, .78); tr.lineTo(-1.02, -.42); tr.quadraticCurveTo(-1.3, -.95, -.75, -.95); const og = new THREE.ExtrudeGeometry(tr, { depth: .55, bevelSize: .2, bevelThickness: .22, bevelSegments: 8, curveSegments: 20 }); og.translate(0, 0, -.27); const rice = new THREE.MeshPhysicalMaterial({ color: '#f4f1e6', roughness: .65 }); add(og, rice, 0, 0, 0, 1.05);
    const gg = new THREE.CapsuleGeometry(.045, .07, 3, 8); for (let i = 0; i < 70; i++) { const y = -.9 + (i * .7549 % 1) * 1.75, x = ((i * .5698 % 1) * 2 - 1) * (.98 - (y + .9) * .42); if (y < -.42 && Math.abs(x) < .62) continue; const o = add(gg, rice, x, y, .53); o.rotation.set(0, 0, rnd() * 3); } add(new RoundedBoxGeometry(1.0, .72, 1.12, 3, .05), new THREE.MeshPhysicalMaterial({ color: '#10241a', roughness: .75 }), 0, -.87, 0);
    eye(-.34, .22, .5, .26, .45, .4); eye(.34, .22, .5, .26, .45, .4); mouth(0, -.22, .56, .4, .15, 7); for (const s of [-1, 1]) { add(S, skin, s * .62, -.1, .52, .13, .09, .04); limb(s * 1.28, -.3, .1, .13, .4, s * .9); limb(s * .5, -1.38, 0, .16, .18, 0); const h = add(new THREE.CylinderGeometry(.03, .055, 1.7, 8), new THREE.MeshPhysicalMaterial({ color: '#c8342b', roughness: .3, clearcoat: 1 }), s * .34, 1.3, -.05); h.rotation.z = -s * .32; } top = 1.0;
  } else if (ty === 'tenki') { // 雷をまとった雨雲
    const cl = new THREE.MeshPhysicalMaterial({ color: base.clone().lerp(C('#39465e'), .55), roughness: .7 }); [[0, .1, 0, .95], [-.8, -.05, 0, .66], [.82, 0, 0, .7], [-.4, .62, -.1, .62], [.42, .68, -.1, .56], [-1.25, -.2, -.1, .4], [1.3, -.18, -.1, .42], [0, -.25, .25, .72]].forEach(([x, y, z, r2], i) => { const o = add(S, i % 3 ? cl : skin, x, y, z, r2); anim.push(t => o.scale.setScalar(r2 * (1 + .04 * Math.sin(t * 2 + i)))); });
    eye(-.36, .18, .86, .28, .5, .5); eye(.36, .18, .86, .28, .5, .5); mouth(0, -.34, .96, .44, .16, 7); const b = new THREE.Shape(); [[.1, .5], [-.22, -.05], [-.02, -.05], [-.14, -.55], [.24, .08], [.03, .08], [.28, .5]].forEach(([x, y], i) => b[i ? 'lineTo' : 'moveTo'](x, y)); const bg2 = new THREE.ExtrudeGeometry(b, { depth: .06, bevelSize: .02, bevelThickness: .02, bevelSegments: 2 }), bm = new THREE.MeshPhysicalMaterial({ color: '#ffe23d', emissive: '#ffc400', emissiveIntensity: .8 }); [-.95, .95].forEach((x, i) => { const o = add(bg2, bm, x, -1.0, .2); anim.push(t => o.position.y = -1.0 + .1 * Math.sin(t * 5 + i * 2)); });
    const dm = new THREE.MeshPhysicalMaterial({ color: '#8fd6ff', roughness: .05, clearcoat: 1 }); for (let i = 0; i < 12; i++) { const x = (rnd() - .5) * 1.9, z = (rnd() - .5) * .8, p = rnd() * 2, o = add(S, dm, x, -1, z, .045, .13, .045); anim.push(t => o.position.y = -.75 - ((t * 1.1 + p) % 1) * 1.0); } top = 1.15;
  } else if (ty === 'mayou') { // 行き先だらけの道しるべ
    const wd = new THREE.MeshPhysicalMaterial({ color: '#8a5a33', roughness: .7 }); add(new THREE.CylinderGeometry(.13, .17, 2.9, 12), wd, 0, -.1, -.2); add(new THREE.SphereGeometry(.75, 24, 12, 0, 6.283, 0, 1.5708), dark, 0, -1.55, -.1, 1, .42, 1); add(S, light, 0, 1.4, -.2, .2);
    const ar = new THREE.Shape(); ar.moveTo(-.95, -.3); ar.lineTo(.65, -.3); ar.lineTo(1.1, 0); ar.lineTo(.65, .3); ar.lineTo(-.95, .3); ar.closePath(); const ag = new THREE.ExtrudeGeometry(ar, { depth: .16, bevelSize: .04, bevelThickness: .04, bevelSegments: 3 }); [[.98, 1, skin, .1], [.22, -1, light, -.07], [-.62, 1, skin, .05]].forEach(([y, s, mt, z], i) => { const h = new THREE.Group(); h.position.set(0, y, 0); body.add(h); const o = add(ag, mt, 0, 0, s > 0 ? 0 : .16, 1, 1.1, 1, h); if (s < 0) o.rotation.y = Math.PI; anim.push(t => h.rotation.set(0, .22 * Math.sin(t * 1.3 + i * 2), z + .06 * Math.sin(t * 2 + i))); if (!i) { eye(-.35, 0, .24, .25, .3, .3, h); eye(.28, 0, .24, .25, .3, .3, h); } if (i === 1) mouth(0, 0, .24, .5, .17, 8, h); });
    limb(-.95, -1.1, .1, .11, .4, -.9); limb(.95, -1.1, .1, .11, .4, .9); glyph('？', 4, 1.75, .5); top = 1.25;
  } else if (ty === 'kincho') { // ふるえるマイク
    add(new THREE.SphereGeometry(1, 40, 28), metal('#b9b4cc', .35), 0, .5, 0, .98); const ws = new THREE.TorusGeometry(.99, .022, 6, 50); for (let i = 0; i < 6; i++) { const a = add(ws, dark, 0, .5, 0); a.rotation.y = i * .5236; } for (const y of [-.55, -.28, 0, .28, .55]) { const a = add(new THREE.TorusGeometry(Math.sqrt(1 - y * y) * .99, .022, 6, 50), dark, 0, .5 + y, 0); a.rotation.x = 1.5708; } add(new THREE.TorusGeometry(.82, .13, 14, 44), skin, 0, -.1, 0).rotation.x = 1.5708; add(new THREE.CylinderGeometry(.62, .36, 1.25, 32), skin, 0, -.82, 0);
    eye(-.36, .62, .84, .34, -.2, -.25); eye(.36, .62, .84, .34, -.2, -.25); const mw = add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([-.36, -.18, 0, .18, .36].map((x, i) => V(x, i % 2 ? .07 : -.07, 0))), 40, .045, 8), black, 0, .08, .95); anim.push(t => { mw.scale.y = 1 + .5 * Math.sin(t * 18); body.position.x = .025 * Math.sin(t * 34); }); limb(-.85, -.75, .25, .12, .45, -.6); limb(.85, -.75, .25, .12, .45, .6);
    const dm = new THREE.MeshPhysicalMaterial({ color: '#a8ecff', roughness: .05, clearcoat: 1 }); [[-.95, 1.2], [.98, 1.1], [.75, 1.5]].forEach(([x, y], i) => { const o = add(S, dm, x, y, .4, .08, .14, .08); anim.push(t => { const k = (t * .7 + i * .33) % 1; o.position.set(x * (1 + k * .3), y - k * .7, .45); }); }); top = 1.4;
  } else if (ty === 'tsuzuku') { // 消えかけのろうそく
    const wx = new THREE.MeshPhysicalMaterial({ color: '#fff0d6', roughness: .4, clearcoat: .4, emissive: '#ff9d42', emissiveIntensity: .12 }); add(new THREE.CylinderGeometry(.82, .92, 1.9, 40), wx, 0, -.35, 0); add(new THREE.TorusGeometry(.74, .12, 14, 40), wx, 0, .6, 0).rotation.x = 1.5708; for (let i = 0; i < 11; i++) { const a = i / 11 * 6.283, l = .25 + rnd() * .65; add(new THREE.CapsuleGeometry(.12, l, 6, 12), wx, Math.cos(a) * .84, .52 - l / 2, Math.sin(a) * .84); } add(new THREE.CylinderGeometry(1.25, 1.1, .16, 44), metal('#e0a13c', .3), 0, -1.36, 0); add(new THREE.TorusGeometry(.26, .07, 12, 28), metal('#e0a13c', .3), 1.42, -1.3, 0); add(new THREE.CylinderGeometry(.035, .035, .34, 8), black, 0, .78, 0);
    const fl = k => new THREE.LatheGeometry([[0, -.3], [.2, -.2], [.27, 0], [.2, .25], [.08, .55], [0, .78]].map(([x, y]) => new THREE.Vector2(x * k, y * k)), 28), f1 = add(fl(1), new THREE.MeshBasicMaterial({ color: '#ff8a1f', transparent: true, opacity: .85 }), 0, 1.12, 0), f2 = add(fl(.6), new THREE.MeshBasicMaterial({ color: '#fff3b0' }), 0, 1.06, .06); anim.push(t => { const k = 1 + .13 * Math.sin(t * 9) + .08 * Math.sin(t * 23); f1.scale.set(1, k, 1); f2.scale.set(1, k * .95, 1); f1.rotation.z = .12 * Math.sin(t * 4); });
    eye(-.35, .0, .78, .28, 1.4, .05); eye(.35, .0, .78, .28, 1.4, .05); add(S, new THREE.MeshStandardMaterial({ color: '#3a140a' }), 0, -.48, .86, .2, .1, .08); limb(-1.08, -.45, .15, .13, .4, -.6); limb(1.08, -.45, .15, .13, .4, .6); top = .75;
  } else if (EXTRA[ty]) {
    [top, horns] = EXTRA[ty]({ add, eye, mouth, limb, glyph, anim, rnd, skin, dark, light, black, S, body });
  } else {
    for (let i = 0; i < 20; i++) { const a = i * 2.4, y = 1 - i / 19 * 2, q = Math.sqrt(1 - y * y), r = .42 + rnd() * .22; const o = add(S, i % 5 ? skin : light, Math.cos(a) * q * .72, y * .68, Math.sin(a) * q * .6, r); anim.push(t => o.scale.setScalar(r * (1 + .09 * Math.sin(t * 2 + i)))); } eye(0, .16, .88, .5, .3, 0); mouth(0, -.6, .98, .34, .13, 5); limb(-1.2, -.1, .2, .16, .3, -1); limb(1.2, -.1, .2, .16, .3, 1); top = 1.05;
  }
  const d = sp.scope || 1;
  if (d >= 2 && horns) { const x = ty === 'jikan' ? .2 : .55; horn(-x, top + .15, 0, .6, .45, -.14); horn(x, top + .15, 0, .6, -.45, .14); }
  if (d >= 3) { const cr = add(new THREE.TorusGeometry(.42, .06, 10, 30), metal('#ffcf4a'), 0, top + (ty === 'karada' ? 1.1 : .55), 0); cr.rotation.x = 1.5708; for (let i = 0; i < 6; i++) { const a = i * 1.047; add(new THREE.ConeGeometry(.1, .34, 4), metal('#ffcf4a'), Math.cos(a) * .42, top + (ty === 'karada' ? 1.27 : .72), Math.sin(a) * .42); } body.scale.setScalar(1.1); }
  g.userData = { anim, eyes, body, mats: [skin, dark, light] };
  return g;
}
const M = { g: null, spec: null, s: 0, x: 0, y: .1, z: 0, rz: 0, ry: 0, jit: 0, hurt: 0 };
function setMon(sp) { if (M.g) { scene.remove(M.g); freeze(M.g); M.g = null; } M.spec = sp; if (sp) { M.g = buildMonster(sp); scene.add(M.g); } Object.assign(M, { x: 0, y: .1, z: 0, rz: 0, ry: 0, jit: 0, hurt: 0 }); }

/* ---------- カメラ・ループ ---------- */
const cv = { x: 0, y: 0, d: 1 }, ptr = { x: 0, y: 0, tx: 0, ty: 0 };
addEventListener('pointermove', e => { ptr.tx = e.clientX / innerWidth * 2 - 1; ptr.ty = e.clientY / innerHeight * 2 - 1; });
let W = 1, H = 1, dpr = Math.min(devicePixelRatio || 1, 1.6);
function size() { W = innerWidth || 1; H = innerHeight || 1; renderer.setPixelRatio(dpr); renderer.setSize(W, H, false); composer.setPixelRatio(dpr); composer.setSize(W, H); cam.aspect = W / H; pMat.uniforms.k.value = H * dpr * 1.6; }
addEventListener('resize', size); size();
let last = performance.now(), T = 0, slow = 0, amb = 0;
function step(now) {
  const dt = Math.min(.05, (now - last) / 1000); const raw = now - last; last = now; T += dt; runTweens(now);
  if (raw > 45 && raw < 400 && !document.hidden) { if (++slow > 50 && dpr > .8) { dpr = Math.max(.75, dpr * .75); slow = 0; size(); } } else slow = Math.max(0, slow - .5);
  ptr.x += (ptr.tx - ptr.x) * .06; ptr.y += (ptr.ty - ptr.y) * .06;
  acc.lerp(accTo, 1 - Math.exp(-dt * 4)); bgMat.uniforms.t.value = T; bgMat.uniforms.p.value = G.bgp; floor.material.color.copy(acc); floor.rotation.z = T * .12;
  const still = RM ? .25 : 1; bloom.strength = M.g ? .3 : .5;
  if (book) {
    const j = B.jit * (RM ? .2 : 1); holder.visible = B.s > .01;
    holder.position.set(B.x + R(-j, j), B.y + .07 * Math.sin(T * 1.3) * B.idle + R(-j, j), B.z); holder.scale.setScalar(Math.max(.001, B.s));
    holder.rotation.set((-.06 + ptr.y * .2) * B.idle, B.ry + (.3 * Math.sin(T * .55) * still + ptr.x * .35) * B.idle, B.rz + .02 * Math.sin(T * .9) * B.idle);
    book.pivot.rotation.y = -B.open * 2.55; book.inner.material.opacity = Math.min(1, B.open * 1.4) * .9; book.spin.forEach(f => f(T * still + 3));
    if (B.s > .5 && (amb += dt) > .09) { amb = 0; const r = book.r; emit(1 + (r > 2) + (r > 4) * 3, () => ({ p: [B.x + R(-2.2, 2.2), B.y + R(-2.4, 1.5), R(-1.4, 1)], v: [R(-.1, .1), R(.2, .9), 0], c: RANKS[r].acc, s: R(.03, .09) * (1 + r * .12), l: R(1.4, 3), d: .2, g: .1 })); }
  }
  if (M.g) {
    const u = M.g.userData, j = M.jit * (RM ? .2 : 1); M.g.visible = M.s > .01; M.g.position.set(M.x + R(-j, j), M.y + .09 * Math.sin(T * 2) + R(-j, j), M.z); M.g.scale.setScalar(Math.max(.001, M.s)); M.g.rotation.set(0, M.ry + .18 * Math.sin(T * .8) + ptr.x * .25, M.rz);
    const b = 1 + .025 * Math.sin(T * 3.2); u.body.scale.y = u.body.scale.x * b; u.anim.forEach(f => f(T)); u.eyes.forEach(e => { e.ball.rotation.set(ptr.y * .35, ptr.x * .45, 0); });
    u.mats.forEach(m => { m.emissive.set('#ff2a1a'); m.emissiveIntensity = M.hurt; });
    if (M.spec.scope >= 3 && M.s > .5 && Math.random() < .5) emit(2, () => { const a = R(0, 6.28); return { p: [Math.cos(a) * 1.3, -1.2, Math.sin(a)], v: [0, R(1.5, 3.5), 0], c: TYPES[M.spec.type].col, s: R(.1, .25), l: R(.5, 1), d: .5 }; });
  }
  FX.shake *= Math.exp(-dt * 5); FX.kick *= Math.exp(-dt * 5.5);
  const d = Math.max(10, 4.9 / (.63 * W / H)) * cv.d; cam.position.set(ptr.x * .35 + R(-1, 1) * FX.shake * .25, .35 - ptr.y * .2 + R(-1, 1) * FX.shake * .25, d); cam.lookAt(0, 0, 0); cam.setViewOffset(W, H, cv.x * W, cv.y * H, W, H);
  lens.uniforms.kick.value = FX.kick; lens.uniforms.flash.value = FX.flash; lens.uniforms.dark.value = FX.dark;
  rays.material.uniforms.k.value = G.rays; rays.material.uniforms.t.value = T; rays.material.uniforms.c.value.copy(acc); rays.visible = G.rays > .01; beam.material.uniforms.k.value = G.beam; beam.material.uniforms.t.value = T; beam.material.uniforms.c.value.copy(acc); beam.visible = G.beam > .01;
  updParticles(dt);
}
function frame(now) { step(now); if (!paused) composer.render(); requestAnimationFrame(frame); }
let paused = false;
setInterval(() => { const n = performance.now(); if (n - last > 250) { step(n); if (!paused) composer.render(); } }, 120);

/* ---------- 図鑑用の静止画 ---------- */
let pr = null; const cache = new Map();
function studio(px = 560) {
  if (!pr) { const r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); r.setSize(px, px); r.toneMapping = THREE.ACESFilmicToneMapping; const s = new THREE.Scene(); s.environment = envOf(r); const a = key.clone(), b = rimA.clone(), c = rimB.clone(); c.color.set('#ff8a5c'); s.add(a, b, c); const m = new THREE.PerspectiveCamera(30, 1, .1, 50); m.position.set(0, .45, 8.6); m.lookAt(0, .18, 0); pr = { r, s, m }; }
}
function bookShot(r) { // 一覧ページ用
  studio(); const b = buildBook(r); b.root.rotation.set(-.04, .34, 0); b.spin.forEach(f => f(3.2)); pr.s.add(b.root); pr.m.position.z = r < 5 ? 9.4 : 12.5; pr.r.setClearColor('#05222a', 1); pr.r.render(pr.s, pr.m); const u = pr.r.domElement.toDataURL('image/jpeg', .92); pr.r.setClearColor('#000000', 0); pr.m.position.z = 8.6; pr.s.remove(b.root); freeze(b.root); return u;
}
function portrait(sp, px = 560) {
  const k = [sp.type, sp.seed, sp.scope].join(); if (cache.has(k)) return cache.get(k);
  studio(px);
  const g = buildMonster(sp); g.rotation.y = -.22; g.userData.anim.forEach(f => f(1.3)); pr.s.add(g); pr.r.render(pr.s, pr.m); const url = pr.r.domElement.toDataURL('image/png'); pr.s.remove(g); freeze(g); cache.set(k, url); return url;
}

/* ---------- 演出シーケンス ---------- */
const O = V(0, .1, 0), cols = sp => [TYPES[sp.type].col, TYPES[sp.type].eye, '#ffffff'];
const Stage = {
  real: true,
  view: (x, y, d = 1, ms = 700) => to(cv, { x, y, d }, ms, E.io),
  pause: v => paused = v,
  portrait, bookShot,
  rank(r) { putBook(r); },
  async home(ms = 600) { if (M.g) { await to(M, { s: 0 }, 250, E.in); setMon(null); } accTo.set(RANKS[book.r].acc); to(G, { rays: 0, beam: 0, bgp: 0 }, ms); to(FX, { dark: 0 }, ms); B.jit = 0; return to(B, { x: 0, y: 0, z: 0, s: 1, ry: 0, rz: 0, open: 0, idle: 1 }, ms, E.back); },
  // 困りごとが集まってモンスターになる
  async appear(sp) {
    const c = cols(sp); to(B, { s: 0, y: -3 }, 450, E.in); sfx('gather'); accTo.set(TYPES[sp.type].col); to(G, { bgp: .7 }, 1300); to(FX, { dark: .45 }, 1100);
    await tw(1450, t => { gather(O, c, 12, 6); FX.shake = RM ? 0 : t * .5; }, E.in);
    setMon(sp); sfx('boom'); flash(.9, '#ffffff', 550); kick(1.3, 1.2); FX.dark = 0; burst(O, c, 520, 12, .2); ring(O, c[0], 6, 900); ring(O, '#fff', 3.6, 600); ring(V(0, -1.6, 0), c[0], 5, 1000, true); to(G, { rays: 1, bgp: .5 }, 400);
    await to(M, { s: 1.12 }, 900, E.el); sfx('roar'); kick(.35, .6); to(G, { rays: .22, bgp: .3 }, 900);
  },
  // 手帳に封じこめる
  async seal() {
    const c = cols(M.spec); Object.assign(B, { x: 0, y: -4.5, z: 1, s: .9, ry: .1, open: 0, idle: .2 }); await to(B, { y: -.6, z: .4 }, 550, E.back); sfx('open'); to(M, { y: .9, z: -1.4 }, 500, E.io); await to(B, { open: 1, x: .5 }, 500, E.io); glow.color.copy(acc); to(glow, { intensity: 60 }, 400); sfx('gather');
    const s0 = M.s; await tw(1250, t => { const a = t * 11; M.s = s0 * (1 - t * .97); M.x = .5 * t + Math.cos(a) * 1.5 * (1 - t) * Math.min(1, t * 4); M.y = .9 - 1.4 * t + Math.sin(a) * .8 * (1 - t) * Math.min(1, t * 4); M.z = -1.4 + 2 * t; M.rz = a; gather(V(.5, -.5, .7), c, 8, 3.4); B.jit = t * .04; }, E.io);
    setMon(null); B.jit = 0; await to(B, { open: 0, x: 0 }, 190, E.in); sfx('slam'); kick(.9, 1.1); flash(.5, c[0], 350); burst(V(0, -.3, .8), c, 300, 8); ring(V(0, -.3, .6), c[0], 5, 750); to(glow, { intensity: 0 }, 400); accTo.set(RANKS[book.r].acc); await wait(260); await Stage.home(600);
  },
  // 手帳から呼び出して対決
  async battle(sp) {
    const c = cols(sp); setMon(sp); M.s = 0; sfx('open'); await to(B, { open: 1, x: .6, idle: .3 }, 450, E.io); accTo.set(TYPES[sp.type].col); burst(V(.4, 0, .6), c, 260, 7); sfx('boom'); kick(.7); flash(.55, c[0], 400); to(G, { bgp: .28, rays: .2 }, 500); to(B, { s: 0, z: -3 }, 450, E.in); await to(M, { s: 1.1 }, 800, E.el); B.open = 0; sfx('roar');
  },
  async hit(n) {
    const c = cols(M.spec), a = [-.6, .55, -.1][n] ?? 0; sfx('slash'); slash(a, '#ffffff'); await wait(90); sfx('hit'); kick(.9 + n * .2, 1); flash(.35, c[1], 220); burst(V(0, 0, 1.2), [...c, '#ffffff'], 220 + n * 90, 10, .17); ring(O, c[1], 4 + n, 600); M.hurt = 1.6; M.jit = .13;
    to(M, { x: a < 0 ? .5 : -.5, z: -.8, rz: a * .4 }, 120); await wait(160); to(M, { hurt: 0, jit: 0 }, 500); await to(M, { x: 0, z: 0, rz: 0 }, 600, E.el);
  },
  // とどめ → カードの光へ
  async finish() {
    const c = cols(M.spec); to(FX, { dark: .5 }, 300); for (let i = 0; i < 6; i++) { sfx('slash'); slash(R(-1.4, 1.4), i % 2 ? c[1] : '#fff', V(R(-.4, .4), R(-.4, .5), 1.6), 7); kick(.35, .6); M.hurt = 1; M.jit = .06 + i * .02; burst(V(R(-.6, .6), R(-.6, .6), 1), c, 50, 6); await wait(150 - i * 8); }
    sfx('charge'); to(G, { rays: 2 }, 900); M.hurt = 2.2; const s = M.s; await tw(950, t => { M.s = s * (1 + .12 * Math.sin(t * 40) * t - .35 * t); gather(O, ['#ffffff', c[0]], 12, 5); }, E.in);
    sfx('explode'); FX.dark = 0; flash(1, '#ffffff', 900); kick(1.8, 1.8); burst(O, [...c, '#fff6c9'], 900, 16, .24); ring(O, '#fff', 8, 1100); ring(O, c[0], 5.5, 900); ring(V(0, -1.4, 0), c[1], 7, 1300, true); setMon(null); M.s = 0; await wait(520);
  },
  cardGlow(rar) { accTo.set(['#7fd4ff', '#c9f5ff', '#ffd34d', '#ff7bd8'][rar]); to(G, { rays: .5 + rar * .3, bgp: .4 }, 500); burst(O, ['#fff', '#ffe9a8', '#9fe8ff'], 260 + rar * 160, 9 + rar * 2); kick(.3 + rar * .15); },
  sparkle(n = 40) { emit(n, () => ({ p: [R(-3.5, 3.5), R(2, 4), R(-1, 1)], v: [R(-.3, .3), R(-1.6, -.5), 0], c: ['#ffffff', '#ffe9a8', '#9fe8ff', '#ff9ede'][Math.random() * 4 | 0], s: R(.05, .14), l: R(1.5, 3), d: .2, g: -.4 })); },
  // 昇級：手帳が砕けて作り変わる
  async rankup(r) {
    setMon(null); const a = RANKS[book.r].acc, K = RANKS[r], c = [K.acc, K.gear || K.foil, '#ffffff']; to(G, { rays: 0 }, 200); await to(B, { x: 0, y: 0, z: 0, s: .95, ry: 0, rz: 0, open: 0, idle: .4 }, 400); to(FX, { dark: .6 }, 900); sfx('charge2'); accTo.set(K.acc);
    for (let i = 0; i < 3; i++) { sfx('crack'); kick(.3 + i * .15, .5 + i * .2); ring(V(0, 0, .5), i === 2 ? K.acc : a, 3 + i, 500); burst(V(R(-.8, .8), R(-1, 1), .5), [a, '#fff'], 90, 6); B.jit = .015 * (i + 1); await wait(430); }
    glow.color.set(K.acc); to(glow, { intensity: 90 }, 1300); to(G, { beam: .8, rays: 1 }, 1300, E.in); B.idle = 0;
    await tw(1500, t => { B.ry = t * t * 18.85; B.jit = .05 + .06 * t; B.s = .95 - .25 * t; gather(V(0, 0, .2), c, 18, 7); FX.shake = RM ? 0 : .3 + t * .6; }, E.in);
    sfx('explode'); flash(1, '#ffffff', 1200); kick(2.2, 2.2); FX.dark = 0; putBook(r); Object.assign(B, { ry: -2.2, s: .4, jit: 0, idle: .6 }); G.beam = 2.2; G.rays = 2; G.bgp = 1; burst(O, c, 1100, 18, .26); ring(O, '#fff', 9, 1200); ring(O, K.acc, 6, 1000); ring(V(0, -2, 0), K.acc, 8, 1500, true); setTimeout(() => sfx('fanfare'), 260);
    book.gear.children.forEach((m, i) => { const z = m.position.z; m.position.z = z + 3; m.visible = false; setTimeout(() => { m.visible = true; tw(260, t => m.position.z = z + 3 * (1 - t), E.in).then(() => { if (i % 4 === 0) { sfx('clank'); kick(.18, .25); } }); }, 750 + i * 45); });
    book.outer.scale.setScalar(.01); setTimeout(() => to(book.outer.scale, { x: 1, y: 1, z: 1 }, 1100, E.back), 1100);
    to(glow, { intensity: 0 }, 900); await to(B, { ry: 0, s: 1.04 }, 1500, E.back); to(G, { beam: 0, rays: .7, bgp: .45 }, 1200); to(B, { idle: 1 }, 800); await wait(500);
  }
};
await Promise.race([Promise.all(['"Reggae One"', '"Yusei Magic"', '"Chakra Petch"'].map(f => document.fonts.load('60px ' + f, 'ハンター手帳見習い級特だれが困ってなぜ起きどう解決する・？…Z1234567890'))), new Promise(r => setTimeout(r, 4000))]).catch(() => { });
floorTex.image = ringTex().image; floorTex.needsUpdate = true;
window.Stage = Stage; dispatchEvent(new Event('stage'));
requestAnimationFrame(frame);
