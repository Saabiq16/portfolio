/* Two small interactive 3D scenes, loaded lazily and rendered only while on screen:
   1. #rv3d    - the RV32I 5-stage pipeline as an orbitable exploded stack, with an instruction packet
   2. #wafer3d - a wafer of dies that follows the pointer
   Illustrative visuals, not real layouts. Rebuild:
   esbuild js/viewer3d.js --bundle --minify --format=esm --alias:three=./js/vendor/three.module.min.js --outfile=js/viewer3d.bundle.js */
import * as THREE from "three";

const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
const BLUE = 0x1e6bff, PINK = 0xff2d95, CYAN = 0x5fd0ff, GREEN = 0x22c55e, DARK = 0x0a0e1c;

function makeRenderer(host) {
  let r;
  try { r = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "default" }); } catch (e) { return null; }
  if (!r.getContext()) return null;
  r.setPixelRatio(Math.min(devicePixelRatio || 1, 1.75));
  r.setClearColor(0x000000, 0);
  r.domElement.setAttribute("aria-hidden", "true");
  r.domElement.style.cssText = "display:block;width:100%;height:100%;touch-action:pan-y";
  host.appendChild(r.domElement);
  return r;
}

/* Runs `draw` each frame only while the host is visible and the tab is active. */
function visibleLoop(host, renderer, draw) {
  let vis = false, raf = 0, last = performance.now();
  const size = () => {
    const w = host.clientWidth, h = host.clientHeight;
    if (w && h) { renderer.setSize(w, h, false); draw(0, w / h, true); }
  };
  const frame = (now) => {
    raf = 0; if (!vis || document.hidden) return;
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    draw(dt, host.clientWidth / Math.max(1, host.clientHeight), false);
    raf = requestAnimationFrame(frame);
  };
  const kick = () => { if (!raf && vis && !document.hidden) { last = performance.now(); raf = requestAnimationFrame(frame); } };
  new IntersectionObserver((es) => { vis = es[0].isIntersecting; kick(); }, { rootMargin: "100px" }).observe(host);
  document.addEventListener("visibilitychange", kick);
  new ResizeObserver(size).observe(host);
  size();
  return kick;
}

/* ---------------- 1. Pipeline viewer ---------------- */
function pipelineViewer(host) {
  const renderer = makeRenderer(host); if (!renderer) return false;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(36, 2, 0.1, 100);
  const root = new THREE.Group(); scene.add(root);

  const STAGES = [
    { id: "IF", layers: 2, cap: "IF: the program counter addresses instruction memory and the next instruction is fetched." },
    { id: "ID", layers: 3, cap: "ID: decode opcode and funct fields, read the register file, generate the immediate." },
    { id: "EX", layers: 4, cap: "EX: ALU and the 4-stage Booth–Wallace multiplier; branches resolve here and flush IF and ID." },
    { id: "MEM", layers: 3, cap: "MEM: loads and stores hit data memory. The planned systolic array sits behind MMIO here." },
    { id: "WB", layers: 2, cap: "WB: ALU, multiplier or memory results are written back to the register file." }
  ];
  const GAP = 2.7, X0 = -GAP * 2;
  const stages = STAGES.map((s, i) => {
    const g = new THREE.Group(); g.position.x = X0 + i * GAP; root.add(g);
    const plates = [];
    for (let l = 0; l < s.layers; l++) {
      const geo = new THREE.BoxGeometry(1.7, 0.1, 1.7);
      const m = new THREE.MeshBasicMaterial({ color: BLUE, transparent: true, opacity: 0.16 });
      const mesh = new THREE.Mesh(geo, m);
      const e = new THREE.LineSegments(new THREE.EdgesGeometry(geo), new THREE.LineBasicMaterial({ color: CYAN, transparent: true, opacity: 0.55 }));
      const p = new THREE.Group(); p.add(mesh, e); p.position.y = (l - (s.layers - 1) / 2) * 0.42;
      // tiny "cells" on each plate
      const cells = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 1.4, 7, 7),
        new THREE.MeshBasicMaterial({ color: l % 2 ? PINK : BLUE, wireframe: true, transparent: true, opacity: 0.22 }));
      cells.rotation.x = -Math.PI / 2; cells.position.y = 0.06; p.add(cells);
      g.add(p); plates.push({ m, e, p, base: p.position.y });
    }
    return { g, plates, hit: new THREE.Mesh(new THREE.BoxGeometry(1.9, 1.9, 1.9), new THREE.MeshBasicMaterial({ visible: false })), glow: 0, target: 0 };
  });
  stages.forEach((s, i) => { s.hit.userData.i = i; s.g.add(s.hit); });

  // pipeline registers between stages
  for (let i = 0; i < 4; i++) {
    const geo = new THREE.BoxGeometry(0.1, 1.0, 1.2);
    const x = X0 + i * GAP + GAP / 2;
    const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: PINK, transparent: true, opacity: 0.28 }));
    m.position.x = x; root.add(m);
    const e = new THREE.LineSegments(new THREE.EdgesGeometry(geo), new THREE.LineBasicMaterial({ color: PINK, transparent: true, opacity: 0.8 }));
    e.position.x = x; root.add(e);
  }
  // data path + forwarding path (arc from EX/MEM back to EX)
  const pathPts = [new THREE.Vector3(X0 - 2, 0, 0), new THREE.Vector3(-X0 + 2, 0, 0)];
  root.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pathPts), new THREE.LineBasicMaterial({ color: CYAN, transparent: true, opacity: 0.35 })));
  const fwd = new THREE.QuadraticBezierCurve3(new THREE.Vector3(X0 + GAP * 3, 0.9, 0), new THREE.Vector3(X0 + GAP * 2.5, 2.3, 0), new THREE.Vector3(X0 + GAP * 2, 0.9, 0));
  root.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(fwd.getPoints(24)), new THREE.LineBasicMaterial({ color: GREEN, transparent: true, opacity: 0.7 })));
  // floor grid
  const grid = new THREE.GridHelper(18, 36, 0x1b2a55, 0x111a38); grid.position.y = -1.6; root.add(grid);

  // instruction packet
  const packet = new THREE.Mesh(new THREE.SphereGeometry(0.17, 16, 12), new THREE.MeshBasicMaterial({ color: 0xffffff }));
  const halo = new THREE.Mesh(new THREE.SphereGeometry(0.34, 16, 12), new THREE.MeshBasicMaterial({ color: PINK, transparent: true, opacity: 0.35 }));
  packet.add(halo); packet.visible = false; root.add(packet);

  // state
  let rotY = innerWidth < 760 ? -0.8 : -0.55, rotX = 0.38, vy = reduced ? 0 : 0.12, vx = 0, drag = false, lx = 0, ly = 0, idle = 1;
  let sel = 0, hover = -1, run = -1; // run: packet progress 0..1 or -1
  const ray = new THREE.Raycaster(), mouse = new THREE.Vector2();
  const dom = renderer.domElement;
  const emit = (i, fromUser) => host.dispatchEvent(new CustomEvent("stage", { detail: { i, id: STAGES[i].id, cap: STAGES[i].cap, fromUser } }));

  function pick(e) {
    const r = dom.getBoundingClientRect();
    mouse.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(mouse, camera);
    const hits = ray.intersectObjects(stages.map((s) => s.hit), false);
    return hits.length ? hits[0].object.userData.i : -1;
  }
  let moved = 0;
  dom.addEventListener("pointerdown", (e) => { drag = true; moved = 0; lx = e.clientX; ly = e.clientY; vy = 0; dom.setPointerCapture(e.pointerId); dom.style.cursor = "grabbing"; });
  dom.addEventListener("pointermove", (e) => {
    if (drag) {
      const dx = e.clientX - lx, dy = e.clientY - ly; moved += Math.abs(dx) + Math.abs(dy);
      rotY += dx * 0.008; rotX = Math.max(-0.2, Math.min(1.1, rotX + dy * 0.006)); lx = e.clientX; ly = e.clientY; vy = dx * 0.04;
    } else { hover = pick(e); dom.style.cursor = hover >= 0 ? "pointer" : "grab"; }
  });
  const up = (e) => { if (!drag) return; drag = false; dom.style.cursor = "grab"; if (moved < 6) { const i = pick(e); if (i >= 0) { api.select(i, true); } } idle = 0; };
  dom.addEventListener("pointerup", up); dom.addEventListener("pointercancel", () => { drag = false; });
  dom.addEventListener("pointerleave", () => { hover = -1; });
  dom.style.cursor = "grab";

  const api = {
    select(i, fromUser) { sel = i; emit(i, !!fromUser); },
    run() { run = 0; packet.visible = true; if (reduced) { run = 1; } kick(); },
    reset() { rotY = innerWidth < 760 ? -0.8 : -0.55; rotX = 0.38; vy = reduced ? 0 : 0.12; },
    get running() { return run >= 0 && run < 1; }
  };

  const tmp = new THREE.Vector3();
  const kick = visibleLoop(host, renderer, (dt, aspect, force) => {
    camera.aspect = aspect; camera.fov = 36; const d = Math.max(9.2, 6.6 / Math.sin(Math.atan(Math.tan(camera.fov * Math.PI / 360) * aspect)));   // the pipeline fits at every rotation
    camera.position.set(0, d * 0.2, d); camera.lookAt(0, 0, 0);
    camera.updateProjectionMatrix();
    if (!drag) { rotY += vy * dt * (1 - Math.min(1, idle) * 0 ); vy += ((reduced ? 0 : 0.12) - vy) * Math.min(1, dt * 1.2); }
    root.rotation.set(rotX, rotY, 0);
    if (run >= 0) {
      run += dt / 5.2;                              // one instruction crosses the pipe in about 5s
      if (run >= 1) { run = -1; packet.visible = false; api.select(4, false); }
      else {
        const t = run, x = X0 - 0.4 + t * (-X0 * 2 + 0.8);
        packet.position.set(x, Math.sin(t * 40) * 0.04, 0);
        const si = Math.max(0, Math.min(4, Math.round((x - X0) / GAP)));
        if (si !== sel) api.select(si, false);
      }
    }
    stages.forEach((s, i) => {
      s.target = i === sel ? 1 : i === hover ? 0.6 : 0;
      s.glow += (s.target - s.glow) * Math.min(1, dt * 8 + (force ? 1 : 0));
      s.plates.forEach((pl, l) => {
        pl.m.opacity = 0.14 + s.glow * 0.34; pl.e.material.opacity = 0.5 + s.glow * 0.5;
        pl.m.color.setHex(s.glow > 0.3 ? PINK : BLUE);
        pl.p.position.y = pl.base * (1 + s.glow * 0.5) + (s.glow ? Math.sin(performance.now() / 500 + l) * 0.02 : 0);
      });
    });
    halo.scale.setScalar(1 + Math.sin(performance.now() / 120) * 0.15);
    renderer.render(scene, camera);
  });
  api.select(0, false);
  return api;
}

/* ---------------- 2. Wafer ---------------- */
function waferViewer(host) {
  const renderer = makeRenderer(host); if (!renderer) return false;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(24.6, 1.4, 0.1, 100); camera.position.set(0, 8.6, 11.6); camera.lookAt(0, 0, 0);
  const root = new THREE.Group(); scene.add(root);
  const R = 4;
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(R, R, 0.12, 64), new THREE.MeshBasicMaterial({ color: 0x0c1226 }));
  root.add(disc);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(R, 0.03, 6, 96), new THREE.MeshBasicMaterial({ color: CYAN, transparent: true, opacity: 0.6 }));
  rim.rotation.x = Math.PI / 2; rim.position.y = 0.06; root.add(rim);
  // dies
  const step = 0.42, dies = [];
  for (let x = -R; x <= R; x += step) for (let z = -R; z <= R; z += step * 1.1) if (Math.hypot(x, z) < R - 0.35) dies.push([x, z]);
  const geo = new THREE.BoxGeometry(step * 0.82, 0.06, step * 0.9);
  const mesh = new THREE.InstancedMesh(geo, new THREE.MeshBasicMaterial({ color: 0xffffff }), dies.length);
  const m = new THREE.Matrix4(), c = new THREE.Color();
  let seed = 7; const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
  dies.forEach(([x, z], i) => {
    m.setPosition(x, 0.12, z); mesh.setMatrixAt(i, m);
    const r = rnd(); c.setHex(r < 0.06 ? PINK : r < 0.5 ? BLUE : 0x2a8cff); if (r >= 0.06) c.multiplyScalar(0.5 + rnd() * 0.5);
    mesh.setColorAt(i, c);
  });
  root.add(mesh);
  // scan line sweeping the wafer like an inspection tool
  const scan = new THREE.Mesh(new THREE.PlaneGeometry(R * 2.1, 0.05), new THREE.MeshBasicMaterial({ color: GREEN, transparent: true, opacity: 0.7, side: THREE.DoubleSide }));
  scan.rotation.x = -Math.PI / 2; scan.position.y = 0.2; root.add(scan);
  let mx = 0, my = 0, t = 0;
  host.addEventListener("pointermove", (e) => { const r = host.getBoundingClientRect(); mx = ((e.clientX - r.left) / r.width - 0.5); my = ((e.clientY - r.top) / r.height - 0.5); });
  host.addEventListener("pointerleave", () => { mx = my = 0; });
  visibleLoop(host, renderer, (dt, aspect) => {
    t += dt; camera.aspect = aspect; camera.updateProjectionMatrix();
    root.rotation.y += reduced ? 0 : dt * 0.18;
    root.rotation.x += ((my * 0.5) - root.rotation.x) * Math.min(1, dt * 4);
    root.rotation.z += ((-mx * 0.4) - root.rotation.z) * Math.min(1, dt * 4);
    scan.position.z = reduced ? 0 : Math.sin(t * 0.9) * R * 0.95;
    renderer.render(scene, camera);
  });
  return true;
}

const hostP = document.getElementById("rv3d"), hostW = document.getElementById("wafer3d");
window.__viewer3d = { pipeline: hostP ? pipelineViewer(hostP) : null, wafer: hostW ? waferViewer(hostW) : null };
document.dispatchEvent(new CustomEvent("viewer3d-ready"));
