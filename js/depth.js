/* Depth background: perspective die-floor grid with travelling signal pulses,
   layered bokeh dust (depth of field), light shafts, mouse/scroll parallax.
   Pure Canvas 2D, no dependencies. Static single frame under reduced motion. */
(function () {
  "use strict";
  var c = document.createElement("canvas");
  c.id = "depth-canvas"; c.setAttribute("aria-hidden", "true");
  document.body.insertBefore(c, document.body.firstChild);
  var ctx = c.getContext("2d");
  if (!ctx) return;
  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var small = window.innerWidth < 700;
  var W, H, dpr, mx = 0, my = 0, tx = 0, ty = 0, sy = 0, running = true, last = 0, slow = 0;

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, small ? 1 : 1.5);
    W = window.innerWidth; H = window.innerHeight;
    c.width = W * dpr; c.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  resize(); window.addEventListener("resize", resize);
  window.addEventListener("pointermove", function (e) { tx = e.clientX / W - 0.5; ty = e.clientY / H - 0.5; }, { passive: true });
  window.addEventListener("scroll", function () { sy = window.scrollY; }, { passive: true });
  document.addEventListener("visibilitychange", function () { running = !document.hidden; if (running) requestAnimationFrame(frame); });

  // Dust: z in (0,1], 0 = far, 1 = near. Near/far are blurred bokeh, mid is sharp (focal plane ~0.5).
  var N = small ? 40 : 90, dust = [], i;
  for (i = 0; i < N; i++) dust.push({ x: Math.random(), y: Math.random(), z: Math.random(), s: 0.02 + Math.random() * 0.06, p: Math.random() * 6.28, h: Math.random() < 0.7 ? 215 : 330 });

  // Signal pulses travelling along grid lines
  var pulses = [];
  function spawnPulse() { pulses.push({ line: Math.floor(Math.random() * 15) - 7, t: 0, v: 0.25 + Math.random() * 0.35, h: Math.random() < 0.65 ? 215 : 330, axis: Math.random() < 0.6 ? 0 : 1 }); }

  function draw(t) {
    ctx.clearRect(0, 0, W, H);
    mx += (tx - mx) * 0.05; my += (ty - my) * 0.05;
    var vpx = W * (0.5 + mx * 0.12), vpy = H * (0.42 + my * 0.08) - sy * 0.04;

    // Volumetric light shafts
    ctx.globalCompositeOperation = "screen";
    for (i = 0; i < 3; i++) {
      var sx = W * (0.2 + i * 0.3) + mx * 60 * (i + 1) + Math.sin(t * 0.0002 + i) * 40;
      var g = ctx.createLinearGradient(sx, 0, sx + 160, H * 0.9);
      g.addColorStop(0, i === 1 ? "rgba(255,45,149,0.07)" : "rgba(30,107,255,0.08)");
      g.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.moveTo(sx - 30, 0); ctx.lineTo(sx + 60, 0); ctx.lineTo(sx + 420, H); ctx.lineTo(sx + 100, H); ctx.fill();
    }

    // Perspective floor grid (die surface receding to horizon)
    var horizon = Math.max(vpy, H * 0.28), floorH = H - horizon;
    var gh = ctx.createLinearGradient(0, horizon, 0, H);
    gh.addColorStop(0, "rgba(30,107,255,0)"); gh.addColorStop(1, "rgba(30,107,255,0.05)");
    ctx.fillStyle = gh; ctx.fillRect(0, horizon, W, floorH);
    ctx.lineWidth = 1;
    var scroll = (t * 0.00004 + sy * 0.0004) % 1;
    // horizontal lines (depth), exponential spacing
    for (i = 0; i < 14; i++) {
      var d = (i + scroll) / 14, y = horizon + floorH * d * d;
      ctx.strokeStyle = "rgba(90,140,255," + (0.02 + d * 0.13).toFixed(3) + ")";
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
    }
    // vertical lines converge to the vanishing point
    for (i = -7; i <= 7; i++) {
      var bx = vpx + i * W * 0.11 * 1.0, ex = vpx + i * W * 0.55;
      ctx.strokeStyle = "rgba(90,140,255,0.07)";
      ctx.beginPath(); ctx.moveTo(vpx + i * 6, horizon); ctx.lineTo(ex, H); ctx.stroke();
    }
    // pulses
    if (!reduced && pulses.length < 6 && Math.random() < 0.02) spawnPulse();
    for (i = pulses.length - 1; i >= 0; i--) {
      var p = pulses[i]; p.t += p.v * 0.008;
      if (p.t > 1) { pulses.splice(i, 1); continue; }
      var dd = p.t, px, py, qx, qy;
      if (p.axis === 0) { // along a converging vertical line, toward viewer
        var e = vpx + p.line * W * 0.55;
        py = horizon + floorH * dd * dd; px = vpx + (e - vpx) * dd * dd;
        var d2 = Math.max(0, dd - 0.08); qy = horizon + floorH * d2 * d2; qx = vpx + (e - vpx) * d2 * d2;
      } else { // along a horizontal line
        py = horizon + floorH * dd * dd; px = W * (0.1 + 0.8 * ((p.line + 7) / 14));
        qy = py; qx = px - 80 * dd;
      }
      var gg = ctx.createLinearGradient(qx, qy, px, py);
      gg.addColorStop(0, "hsla(" + p.h + ",100%,65%,0)"); gg.addColorStop(1, "hsla(" + p.h + ",100%,70%," + (0.9 * Math.sin(dd * Math.PI)).toFixed(2) + ")");
      ctx.strokeStyle = gg; ctx.lineWidth = 1 + dd * 2; ctx.beginPath(); ctx.moveTo(qx, qy); ctx.lineTo(px, py); ctx.stroke();
      ctx.lineWidth = 1;
    }

    // Bokeh dust with parallax by depth
    for (i = 0; i < N; i++) {
      var q = dust[i];
      var par = 0.2 + q.z * 1.2;
      var X = ((q.x * W + mx * -90 * par + Math.sin(t * 0.0003 * par + q.p) * 14) % W + W) % W;
      var Y = (((q.y - t * 0.000004 * par) % 1 + 1) % 1) * H - (sy * 0.08 * par) % H;
      Y = (Y % H + H) % H;
      var focus = Math.abs(q.z - 0.5) * 2;           // 0 in focus, 1 fully blurred
      var r = (2 + q.z * 14) * (0.6 + focus * 1.4);
      var a = (0.05 + q.z * 0.18) * (1 - focus * 0.45) * (0.7 + 0.3 * Math.sin(t * 0.001 + q.p));
      var rg = ctx.createRadialGradient(X, Y, 0, X, Y, r);
      var core = focus < 0.3 ? a * 2.2 : a * (1 - focus * 0.5);
      rg.addColorStop(0, "hsla(" + q.h + ",100%,75%," + core.toFixed(3) + ")");
      rg.addColorStop(focus < 0.3 ? 0.5 : 0.85, "hsla(" + q.h + ",100%,65%," + (a * 0.5).toFixed(3) + ")");
      rg.addColorStop(1, "hsla(" + q.h + ",100%,60%,0)");
      ctx.fillStyle = rg; ctx.beginPath(); ctx.arc(X, Y, r, 0, 6.2832); ctx.fill();
    }
    ctx.globalCompositeOperation = "source-over";
  }

  function frame(t) {
    if (!running || window.__chip3d) return;
    var dt = t - last; last = t;
    // adaptive quality: if frames are slow for a while, stop pulses/halve work by skipping frames
    if (dt > 40) slow++; else if (slow > 0) slow--;
    if (slow > 30) { N = Math.min(N, 30); }
    draw(t);
    requestAnimationFrame(frame);
  }
  if (reduced) draw(0); else requestAnimationFrame(frame);
})();
