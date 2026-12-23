/* 3D VLSI scene: a die with stacked metal layers, vias, standard-cell texture, macros,
   package pads and signal pulses racing along routed nets. The camera flies through it
   as you scroll. WebGL via vendored Three.js; falls back to depth.js if unavailable.
   Illustrative visualization, not a real layout. */
import * as THREE from "three";
import { EffectComposer } from "./vendor/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "./vendor/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "./vendor/jsm/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "./vendor/jsm/postprocessing/OutputPass.js";

(function () {
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const phone = innerWidth < 760 || matchMedia("(pointer: coarse)").matches;   // phones get a lighter scene: fewer instances, low resolution, no bloom, auto sway
  // Low-memory devices and data-saver users keep the light SVG/CSS background.
  const cn = navigator.connection || {};
  if (cn.saveData || (navigator.deviceMemory && navigator.deviceMemory <= 2)) return;
  const strong = false;   // bloom disabled: the costliest pass, not worth it for a background

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: "default" });
  } catch (e) { return; }
  if (!renderer.getContext()) return;

  const canvas = renderer.domElement;
  canvas.id = "chip3d-canvas"; canvas.setAttribute("aria-hidden", "true");
  // Self-styled so the scene can never render as an in-flow block if a stylesheet is stale/cached.
  canvas.style.cssText = "position:fixed;inset:0;width:100%;height:100%;z-index:0;pointer-events:none;display:block";
  const fx = document.getElementById("fx-bg"); if (fx) fx.remove();     // SVG fallback no longer needed once 3D runs
  const slot = document.querySelector(".hero-visual-slot"); if (slot) { slot.style.visibility = "hidden"; const f = slot.querySelector(".hero-layout-frame"); if (f) f.style.animation = "none"; }
  document.body.insertBefore(canvas, document.body.firstChild);
  window.__chip3d = true;
  const old = document.getElementById("depth-canvas"); if (old) old.remove();

  // Seeded RNG so the layout is the same every visit
  let seed = 20260101;
  const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
  const pick = (a) => a[Math.floor(rnd() * a.length)];

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x05060b);
  scene.fog = new THREE.FogExp2(0x05060b, 0.017);
  const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 200);

  const chip = new THREE.Group(); scene.add(chip);
  const D = 12;                          // die half-size
  const LAYERS = 5, LAYER_Y = (l) => 0.55 + l * 0.42;
  const BLUE = new THREE.Color(0x1e6bff), PINK = new THREE.Color(0xff2d95), CYAN = new THREE.Color(0x5fd0ff);

  // ---- Package substrate + pads ----
  const sub = new THREE.Mesh(new THREE.BoxGeometry(D * 2 + 9, 0.6, D * 2 + 9),
    new THREE.MeshBasicMaterial({ color: 0x0a0e1c }));
  sub.position.y = -0.5; chip.add(sub);
  const subEdge = new THREE.LineSegments(new THREE.EdgesGeometry(sub.geometry),
    new THREE.LineBasicMaterial({ color: 0x1b2a55 }));
  subEdge.position.copy(sub.position); chip.add(subEdge);

  const padGeo = new THREE.BoxGeometry(0.34, 0.06, 0.34);
  const pads = [];
  const PAD = phone ? 18 : 32;
  for (let i = 0; i < PAD; i++) {
    const t = -D + (i + 0.5) * (D * 2) / PAD;
    pads.push([t, -D - 2.2], [t, D + 2.2], [-D - 2.2, t], [D + 2.2, t]);
  }
  const padMesh = new THREE.InstancedMesh(padGeo, new THREE.MeshBasicMaterial({ color: 0xffffff }), pads.length);
  const m4 = new THREE.Matrix4(), col = new THREE.Color();
  pads.forEach((p, i) => {
    m4.setPosition(p[0], -0.18, p[1]); padMesh.setMatrixAt(i, m4);
    col.setRGB(0.22, 0.17, 0.06); padMesh.setColorAt(i, col);
  });
  chip.add(padMesh);
  // bond traces from die edge to pads
  const bond = [];
  pads.forEach((p) => {
    const ex = Math.max(-D, Math.min(D, p[0])), ez = Math.max(-D, Math.min(D, p[1]));
    bond.push(p[0], -0.15, p[1], ex, 0.3, ez);
  });
  const bg = new THREE.BufferGeometry(); bg.setAttribute("position", new THREE.Float32BufferAttribute(bond, 3));
  chip.add(new THREE.LineSegments(bg, new THREE.LineBasicMaterial({ color: 0x2a4a99, transparent: true, opacity: 0.35 })));

  // ---- Die with procedural standard-cell texture ----
  function cellTexture() {
    const s = 512, c = document.createElement("canvas"); c.width = c.height = s;
    const g = c.getContext("2d");
    g.fillStyle = "#070b18"; g.fillRect(0, 0, s, s);
    const row = 16;
    for (let y = 0; y < s; y += row) {
      g.fillStyle = "rgba(30,107,255,0.05)"; g.fillRect(0, y, s, 1);
      let x = 0;
      while (x < s) {
        const w = 6 + Math.floor(rnd() * 26);
        const r = rnd();
        g.fillStyle = r < 0.5 ? "rgba(40,70,160,0.16)" : r < 0.8 ? "rgba(30,50,110,0.14)" : r < 0.93 ? "rgba(255,45,149,0.10)" : "rgba(95,208,255,0.12)";
        g.fillRect(x + 1, y + 2, w - 2, row - 4);
        x += w;
      }
    }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4; return t;
  }
  const die = new THREE.Mesh(new THREE.BoxGeometry(D * 2, 0.3, D * 2),
    [0, 1, 2, 3, 4, 5].map((i) => new THREE.MeshBasicMaterial(i === 2 ? { map: cellTexture() } : { color: 0x0b1226 })));
  die.position.y = 0.15; chip.add(die);

  // seal ring + macro blocks (edges glow)
  function rectEdges(cx, cz, w, d, y, color, op) {
    const pts = [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]];
    const arr = [];
    for (let i = 0; i < 4; i++) { const a = pts[i], b = pts[(i + 1) % 4]; arr.push(cx + a[0], y, cz + a[1], cx + b[0], y, cz + b[1]); }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(arr, 3));
    const l = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false }));
    chip.add(l); return l;
  }
  rectEdges(0, 0, D * 2 - 0.4, D * 2 - 0.4, 0.32, 0x1e6bff, 0.9);
  rectEdges(0, 0, D * 2 - 0.9, D * 2 - 0.9, 0.32, 0x1e6bff, 0.35);
  const macros = [[-6.5, -6, 7, 5], [5.5, -7, 8, 4], [7, 4.5, 6, 6], [-7.5, 5.5, 5, 6], [0, 0, 6, 5], [-1, -8.5, 4, 2.5]];
  const macroFx = [];
  macros.forEach((m, i) => {
    const slab = new THREE.Mesh(new THREE.BoxGeometry(m[2], 0.12, m[3]), new THREE.MeshBasicMaterial({ color: i === 4 ? 0x1a1038 : 0x0e1a3a }));
    slab.position.set(m[0], 0.36, m[1]); chip.add(slab);
    const base = i === 4 ? PINK : CYAN;
    const line = rectEdges(m[0], m[1], m[2], m[3], 0.43, base.getHex(), 0.8);
    macroFx.push({ slab, line, base, slabBase: slab.material.color.clone(), flash: 0 });
  });

  // ---- Metal layers: instanced Manhattan traces ----
  const traceGeo = new THREE.BoxGeometry(1, 0.05, 0.1);
  const perLayer = phone ? 170 : 380;
  const STEP = 0.35;
  const layerMeshes = [];
  for (let L = 0; L < LAYERS; L++) {
    const horiz = L % 2 === 0;
    const mesh = new THREE.InstancedMesh(traceGeo, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9, depthWrite: false }), perLayer);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < perLayer; i++) {
      const len = 0.8 + rnd() * 4.5, track = Math.round((rnd() * 2 - 1) * (D - 0.7) / STEP) * STEP;
      const start = (rnd() * 2 - 1) * (D - 1) ;
      const mid = Math.max(-D + 0.7 + len / 2, Math.min(D - 0.7 - len / 2, start));
      dummy.position.set(horiz ? mid : track, LAYER_Y(L), horiz ? track : mid);
      dummy.rotation.set(0, horiz ? 0 : Math.PI / 2, 0);
      dummy.scale.set(len, 1, 1); dummy.updateMatrix(); mesh.setMatrixAt(i, dummy.matrix);
      const r = rnd();
      const base = r < 0.08 ? PINK : r < 0.2 ? CYAN : BLUE;
      const k = 0.07 + rnd() * 0.12 + (r < 0.04 ? 0.35 : 0);
      col.copy(base).multiplyScalar(k); mesh.setColorAt(i, col);
    }
    chip.add(mesh); layerMeshes.push(mesh);
  }

  // ---- Routed nets: bright polylines with vias + travelling pulses ----
  const routes = [], NETS = phone ? 12 : 22;
  for (let n = 0; n < NETS; n++) {
    let L = Math.floor(rnd() * LAYERS), x = (rnd() * 2 - 1) * (D - 2), z = (rnd() * 2 - 1) * (D - 2);
    x = Math.round(x / STEP) * STEP; z = Math.round(z / STEP) * STEP;
    const pts = [new THREE.Vector3(x, LAYER_Y(L), z)];
    const segs = 5 + Math.floor(rnd() * 5);
    for (let s = 0; s < segs; s++) {
      const dist = (2 + rnd() * 6) * (rnd() < 0.5 ? -1 : 1);
      if (L % 2 === 0) x = Math.max(-D + 1, Math.min(D - 1, x + dist)); else z = Math.max(-D + 1, Math.min(D - 1, z + dist));
      pts.push(new THREE.Vector3(x, LAYER_Y(L), z));
      const nl = Math.max(0, Math.min(LAYERS - 1, L + (rnd() < 0.5 ? 1 : -1)));
      if (nl !== L) { L = nl; pts.push(new THREE.Vector3(x, LAYER_Y(L), z)); }
    }
    const lens = [0]; for (let i = 1; i < pts.length; i++) lens.push(lens[i - 1] + pts[i].distanceTo(pts[i - 1]));
    routes.push({ pts, lens, total: lens[lens.length - 1], color: rnd() < 0.3 ? PINK : rnd() < 0.5 ? CYAN : BLUE, speed: 2.2 + rnd() * 3.2, t: rnd() });
  }
  // static bright net lines
  const nl = [];
  routes.forEach((r) => { for (let i = 1; i < r.pts.length; i++) { const a = r.pts[i - 1], b = r.pts[i]; nl.push(a.x, a.y, a.z, b.x, b.y, b.z); } });
  const ng = new THREE.BufferGeometry(); ng.setAttribute("position", new THREE.Float32BufferAttribute(nl, 3));
  const netMat = new THREE.LineBasicMaterial({ color: 0x3a7bff, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false });
  chip.add(new THREE.LineSegments(ng, netMat));
  // vias
  const viaPts = [];
  routes.forEach((r) => { for (let i = 1; i < r.pts.length; i++) if (Math.abs(r.pts[i].y - r.pts[i - 1].y) > 0.01) viaPts.push([r.pts[i].x, (r.pts[i].y + r.pts[i - 1].y) / 2, r.pts[i].z, Math.abs(r.pts[i].y - r.pts[i - 1].y)]); });
  const via = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.05, 0.05, 1, 8), new THREE.MeshBasicMaterial({ color: 0x8a5a22 }), viaPts.length);
  viaPts.forEach((v, i) => { m4.makeScale(1, v[3], 1); m4.setPosition(v[0], v[1], v[2]); via.setMatrixAt(i, m4); });
  chip.add(via);

  // pulses: head + fading trail as additive glow points
  const TRAIL = 9, NP = routes.length * TRAIL;
  const ppos = new Float32Array(NP * 3), pcol = new Float32Array(NP * 3);
  const pg = new THREE.BufferGeometry();
  pg.setAttribute("position", new THREE.BufferAttribute(ppos, 3)); pg.setAttribute("color", new THREE.BufferAttribute(pcol, 3));
  function glowTex() { const c = document.createElement("canvas"); c.width = c.height = 64; const g = c.getContext("2d"); const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.25, "rgba(255,255,255,.55)"); gr.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); }
  const points = new THREE.Points(pg, new THREE.PointsMaterial({ size: 0.55, map: glowTex(), vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, sizeAttenuation: true }));
  points.frustumCulled = false; chip.add(points);
  const tmp = new THREE.Vector3();
  function posAt(r, s, out) {
    s = ((s % r.total) + r.total) % r.total;
    let i = 1; while (i < r.lens.length - 1 && r.lens[i] < s) i++;
    const f = (s - r.lens[i - 1]) / Math.max(1e-6, r.lens[i] - r.lens[i - 1]);
    return out.lerpVectors(r.pts[i - 1], r.pts[i], Math.min(1, Math.max(0, f)));
  }
  function updatePulses(dt) {
    routes.forEach((r, ri) => {
      r.t += dt * r.speed;
      for (let k = 0; k < TRAIL; k++) {
        posAt(r, r.t - k * 0.28, tmp);
        const idx = (ri * TRAIL + k) * 3, a = Math.pow(1 - k / TRAIL, 1.8) * 2.2;
        ppos[idx] = tmp.x; ppos[idx + 1] = tmp.y + 0.05; ppos[idx + 2] = tmp.z;
        pcol[idx] = r.color.r * a; pcol[idx + 1] = r.color.g * a; pcol[idx + 2] = r.color.b * a;
      }
    });
    pg.attributes.position.needsUpdate = true; pg.attributes.color.needsUpdate = true;
  }
  updatePulses(0.001);

  // ---- Clock distribution: H-tree on the top layer + rings rippling out from the core ----
  const ct = [], CY = LAYER_Y(LAYERS) + 0.1;
  (function htree(x, z, h, depth, horiz) {
    if (depth > 3) return;
    if (horiz) { ct.push(x - h, CY, z, x + h, CY, z); [-1, 1].forEach((k) => htree(x + k * h, z, h / 2, depth + 1, false)); }
    else { ct.push(x, CY, z - h, x, CY, z + h); [-1, 1].forEach((k) => htree(x, z + k * h, h / 2, depth + 1, true)); }
  })(0, 0, D * 0.5, 0, true);
  const cg = new THREE.BufferGeometry(); cg.setAttribute("position", new THREE.Float32BufferAttribute(ct, 3));
  chip.add(new THREE.LineSegments(cg, new THREE.LineBasicMaterial({ color: 0xff2d95, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false })));
  const ringGeo = new THREE.BufferGeometry();
  ringGeo.setAttribute("position", new THREE.Float32BufferAttribute([-1, 0, -1, 1, 0, -1, 1, 0, 1, -1, 0, 1], 3));
  const rings = [0, 1, 2].map((i) => {
    const m = new THREE.LineLoop(ringGeo, new THREE.LineBasicMaterial({ color: 0xff2d95, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
    m.position.y = CY; chip.add(m); return m;
  });
  function updateRings(time) {
    rings.forEach((m, i) => {
      const ph = ((time / 4.5) + i / 3) % 1;
      m.scale.setScalar(0.5 + ph * (D - 0.8));
      m.material.opacity = Math.pow(1 - ph, 1.6) * 1.6;
    });
  }
  // ---- Extra motion: assembly at load, scan beam, orbit rings, rising data, block activity ----
  const ease = (x) => 1 - Math.pow(1 - Math.min(1, Math.max(0, x)), 3);
  // scan beam: a soft vertical sheet that sweeps across the die
  function fadeTex() { const c = document.createElement("canvas"); c.width = 4; c.height = 64; const g = c.getContext("2d"); const gr = g.createLinearGradient(0, 64, 0, 0); gr.addColorStop(0, "rgba(255,255,255,.9)"); gr.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gr; g.fillRect(0, 0, 4, 64); return new THREE.CanvasTexture(c); }
  const beam = new THREE.Mesh(new THREE.PlaneGeometry(D * 2, 2.4), new THREE.MeshBasicMaterial({ map: fadeTex(), color: 0x5fd0ff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
  beam.rotation.y = Math.PI / 2; beam.position.y = 0.45 + 1.2; chip.add(beam);
  const footG = new THREE.BufferGeometry(); footG.setAttribute("position", new THREE.Float32BufferAttribute([0, CY, -D, 0, CY, D], 3));
  const foot = new THREE.LineSegments(footG, new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
  chip.add(foot);
  // orbit rings: one solid, one dashed, counter-rotating and tilted
  function circle(r, seg, dash) {
    const a = [];
    for (let k = 0; k < seg; k++) {
      if (dash && k % 3 === 2) continue;
      const t0 = (k / seg) * Math.PI * 2, t1 = ((k + 1) / seg) * Math.PI * 2;
      a.push(Math.cos(t0) * r, 0, Math.sin(t0) * r, Math.cos(t1) * r, 0, Math.sin(t1) * r);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(a, 3)); return g;
  }
  const orbitA = new THREE.Group(), orbitB = new THREE.Group();
  orbitA.add(new THREE.LineSegments(circle(D * 1.55, 160, false), new THREE.LineBasicMaterial({ color: 0x1e6bff, transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false })));
  orbitB.add(new THREE.LineSegments(circle(D * 1.75, 96, true), new THREE.LineBasicMaterial({ color: 0xff2d95, transparent: true, opacity: 0.45, blending: THREE.AdditiveBlending, depthWrite: false })));
  const sat = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffffff }));
  sat.position.x = D * 1.55; orbitA.add(sat);
  const sat2 = sat.clone(); sat2.material = new THREE.MeshBasicMaterial({ color: 0xff2d95 }); sat2.position.x = -D * 1.75; orbitB.add(sat2);
  orbitA.position.y = 0.2; orbitB.position.y = 1.6;
  scene.add(orbitA); scene.add(orbitB);
  // rising data motes above the die
  const NM = phone ? 50 : 110, mpos = new Float32Array(NM * 3), mcol = new Float32Array(NM * 3), motes = [];
  for (let k = 0; k < NM; k++) motes.push({ x: (rnd() * 2 - 1) * (D - 1), z: (rnd() * 2 - 1) * (D - 1), y: rnd() * 6, v: 0.5 + rnd() * 1.2, c: rnd() < 0.35 ? PINK : CYAN });
  const mg = new THREE.BufferGeometry(); mg.setAttribute("position", new THREE.BufferAttribute(mpos, 3)); mg.setAttribute("color", new THREE.BufferAttribute(mcol, 3));
  const moteMat = new THREE.PointsMaterial({ size: 0.32, map: points.material.map, vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });
  const moteObj = new THREE.Points(mg, moteMat); moteObj.frustumCulled = false; chip.add(moteObj);
  let lastT = 0, nextFlash = 1;
  function updateExtra(time, intro) {
    const dt = Math.min(0.05, Math.max(0, time - lastT)); lastT = time;
    // assembly: metal layers drop in one by one, then nets and pulses light up
    layerMeshes.forEach((m, L) => { const k = ease(intro * 1.7 - L * 0.13); m.position.y = (1 - k) * (5 + L * 1.4); m.material.opacity = 0.9 * k; });
    const lit = ease((intro - 0.55) / 0.45);
    netMat.opacity = 0.55 * lit; points.material.opacity = lit; moteMat.opacity = lit;
    chip.position.y = Math.sin(time * 0.6) * 0.22;
    // scan beam: sweep, then rest
    const cyc = (time % 7) / 7, sw = Math.min(1, cyc / 0.45);
    const on = cyc < 0.45 ? Math.sin(sw * Math.PI) : 0;
    beam.position.x = foot.position.x = -D + sw * D * 2;
    beam.material.opacity = 0.32 * on * lit; foot.material.opacity = 0.9 * on * lit;
    orbitA.rotation.set(0.22, time * 0.12, 0.06); orbitB.rotation.set(-0.16, -time * 0.08, 0.1);
    for (let k = 0; k < NM; k++) {
      const p = motes[k]; p.y += dt * p.v; if (p.y > 6) { p.y = 0.5; p.x = (rnd() * 2 - 1) * (D - 1); p.z = (rnd() * 2 - 1) * (D - 1); }
      const a = Math.sin(Math.min(1, p.y / 6) * Math.PI) * 0.9;
      mpos[k * 3] = p.x; mpos[k * 3 + 1] = p.y + 0.5; mpos[k * 3 + 2] = p.z;
      mcol[k * 3] = p.c.r * a; mcol[k * 3 + 1] = p.c.g * a; mcol[k * 3 + 2] = p.c.b * a;
    }
    mg.attributes.position.needsUpdate = true; mg.attributes.color.needsUpdate = true;
    // functional blocks light up as if computing
    if (time > nextFlash) { macroFx[Math.floor(rnd() * macroFx.length)].flash = 1; nextFlash = time + 0.9 + rnd() * 1.4; }
    macroFx.forEach((f) => {
      f.flash = Math.max(0, f.flash - dt * 1.3);
      f.line.material.color.copy(f.base).multiplyScalar(1 + f.flash * 2.2);
      f.slab.material.color.copy(f.slabBase).lerp(f.base, f.flash * 0.35);
    });
  }


  // ---- Post: bloom ----
  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  let bloom = null;
  if (strong) { bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.85, 0.7, 0.18); composer.addPass(bloom); }
  // Adaptive quality: 0 = bloom (half-res), 1 = no bloom, 2 = no bloom + lower res + 30fps
  let tier = strong ? 0 : 1;   // only strong machines start with bloom; everyone else starts without it
  composer.addPass(new OutputPass());

  function draw() { if (tier === 0) composer.render(); else renderer.render(scene, camera); }

  function resize() {
    const dpr = phone ? (tier === 2 ? 0.45 : 0.6) : tier === 0 ? Math.min(devicePixelRatio || 1, 1) : tier === 1 ? 0.85 : 0.65;
    renderer.setPixelRatio(dpr); renderer.setSize(innerWidth, innerHeight, false);
    composer.setPixelRatio(dpr); composer.setSize(innerWidth, innerHeight);
    if (bloom) bloom.setSize(Math.round(innerWidth * dpr / 2), Math.round(innerHeight * dpr / 2));
    camera.aspect = innerWidth / innerHeight;
    camera.fov = camera.aspect < 1 ? 42 + (1 - camera.aspect) * 40 : 42;   // portrait: wider view so the die is not cropped
    camera.setViewOffset && camera.clearViewOffset();
    camera.updateProjectionMatrix();
  }
  resize(); addEventListener("resize", resize);

  // ---- Scroll-driven camera path ----
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const posCurve = new THREE.CatmullRomCurve3([V(24, 22, 30), V(-14, 12, 17), V(6, 5.5, 11), V(-8, 4, -7), V(19, 9, -11), V(1, 31, 0.5)], false, "catmullrom", 0.5);
  const tgtCurve = new THREE.CatmullRomCurve3([V(-7, 0, 0), V(0, 1, 0), V(-2, 1.2, -2), V(4, 1, 4), V(0, 0.5, 0), V(0, 0, 0)], false, "catmullrom", 0.5);
  let sp = 0, spT = 0, mx = 0, my = 0, tmx = 0, tmy = 0;
  const maxScroll = () => Math.max(1, document.documentElement.scrollHeight - innerHeight);
  const onScr = () => { spT = Math.min(1, scrollY / maxScroll()); lastAct = performance.now(); };
  if (window.__scroll) window.__scroll.add(onScr); else addEventListener("scroll", onScr, { passive: true });
  let lastAct = performance.now();
  addEventListener("pointermove", (e) => { tmx = e.clientX / innerWidth - 0.5; tmy = e.clientY / innerHeight - 0.5; lastAct = performance.now(); }, { passive: true });

  const p3 = V(0, 0, 0), t3 = V(0, 0, 0);
  function place(time, intro) {
    posCurve.getPoint(sp, p3); tgtCurve.getPoint(sp, t3);
    const e = 1 - Math.pow(1 - intro, 3);                 // ease-out dolly-in at load
    p3.multiplyScalar(1 + (1 - e) * 0.9);
    camera.position.set(p3.x + mx * 1.6, p3.y - my * 1.2, p3.z);
    camera.lookAt(t3);
    chip.rotation.y = time * 0.025;
    updateRings(time);
    updateExtra(time, intro);
    // full strength in the hero, very quiet behind the reading sections, part-way back for the closing
    const m = maxScroll(), y = scrollY, c01 = (v) => Math.max(0, Math.min(1, v));
    canvas.style.opacity = (0.95 - 0.79 * c01(y / (innerHeight * 0.8)) + 0.3 * c01((y - m + innerHeight * 0.8) / (innerHeight * 0.6))).toFixed(3);
  }

  let last = performance.now(), t0 = last, running = true;
  let ema = 16, slowFrames = 0, skip = false, warm = 0;
  function frame(now) {
    if (!running) return;
    // half rate when the user is idle (nothing is moving except slow pulses) or on the lowest tier
    const thr = tier === 2 || now - lastAct > 1200;
    if (thr) { skip = !skip; if (skip) { requestAnimationFrame(frame); return; } }
    const raw = now - last;
    const dt = Math.min(0.05, raw / 1000); last = now;
    // adaptive quality: ignore the first second (shader compile), then step down if frames are slow
    warm++;
    if (warm > 60 && tier < 2 && !thr && raw < 120) {
      ema += (raw - ema) * 0.1;
      slowFrames = ema > (tier === 0 ? 24 : 36) ? slowFrames + 1 : 0;
      if (slowFrames > 40) { tier++; slowFrames = 0; ema = 16; resize(); }
    }
    if (phone) { const ts = (now - t0) / 1000; tmx = Math.sin(ts * 0.25) * 0.35; tmy = Math.cos(ts * 0.2) * 0.2; }
    sp += (spT - sp) * Math.min(1, dt * 4); mx += (tmx - mx) * Math.min(1, dt * 3); my += (tmy - my) * Math.min(1, dt * 3);
    updatePulses(dt);
    place((now - t0) / 1000, Math.min(1, (now - t0) / 2600));
    draw();
    requestAnimationFrame(frame);
  }
  document.addEventListener("visibilitychange", () => { running = !document.hidden; if (running) { last = performance.now(); requestAnimationFrame(frame); } });
  canvas.addEventListener("webglcontextlost", (e) => { e.preventDefault(); running = false; });

  spT = sp = Math.min(1, scrollY / maxScroll());
  if (reduced) {
    place(0, 1); draw();
    addEventListener("scroll", () => { sp = spT; place(0, 1); draw(); }, { passive: true });
    addEventListener("resize", () => draw());
  } else {
    requestAnimationFrame(frame);
  }
  document.documentElement.classList.add("chip3d-on");
})();
