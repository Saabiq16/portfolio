/* Signature layer: particle-morph band (after the hero) + 3D highlights carousel (projects section).
   Vanilla JS, no dependencies. Loops run only while on screen. Reduced motion gets a still
   particle frame and a carousel without auto-spin. */
(function () {
  "use strict";
  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  var DPR = Math.min(fine ? 2 : 1.5, window.devicePixelRatio || 1);

  function loopWhileVisible(el, fn) {
    var on = false, raf = 0;
    function tick(t) { if (!on) return; fn(t); raf = requestAnimationFrame(tick); }
    new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (e.isIntersecting && !on) { on = true; raf = requestAnimationFrame(tick); }
        else if (!e.isIntersecting) { on = false; cancelAnimationFrame(raf); }
      });
    }).observe(el);
  }

  /* ============ Particle morph ============ */
  function initParticles() {
    var cv = document.getElementById("sig-canvas");
    if (!cv || !cv.getContext) return;
    var ctx = cv.getContext("2d");
    var W = 0, H = 0, pts = [], shapes = [], si = 0, mx = -999, my = -999, last = 0;
    var COLORS = ["#5AA8FF", "#1E6BFF", "#1E6BFF", "#FF2D95"];

    function sample(draw) {
      var o = document.createElement("canvas"); o.width = W; o.height = H;
      var c = o.getContext("2d"); c.fillStyle = "#fff"; c.strokeStyle = "#fff";
      draw(c);
      var d = c.getImageData(0, 0, W, H).data, out = [], step = W < 600 ? 4 : 5;
      for (var y = 0; y < H; y += step) for (var x = 0; x < W; x += step) if (d[(y * W + x) * 4 + 3] > 128) out.push([x, y]);
      return out;
    }
    function text(s) {
      return function (c) {
        // measure, then scale so the word always fits inside the band with side margins
        c.font = "900 100px Unbounded, sans-serif";
        var w100 = c.measureText(s).width || 1;
        var fs = Math.min(H * 0.42, 100 * (W * 0.84) / w100);
        c.font = "900 " + fs + "px Unbounded, sans-serif"; c.textAlign = "center"; c.textBaseline = "middle";
        c.fillText(s, W / 2, H / 2);
      };
    }
    function chip(c) {
      var s = Math.min(W, H) * 0.5, x = W / 2 - s / 2, y = H / 2 - s / 2, n = 7, pl = s * 0.16, i, t, u;
      c.lineWidth = 6; c.strokeRect(x, y, s, s);
      c.fillRect(x + s * 0.32, y + s * 0.32, s * 0.36, s * 0.36);
      for (i = 0; i < n; i++) {
        t = x + s * (i + 0.5) / n - 3; u = y + s * (i + 0.5) / n - 3;
        c.fillRect(t, y - pl, 6, pl - 6); c.fillRect(t, y + s + 6, 6, pl - 6);
        c.fillRect(x - pl, u, pl - 6, 6); c.fillRect(x + s + 6, u, pl - 6, 6);
      }
    }
    function setTargets() {
      var s = shapes[si];
      pts.forEach(function (p, i) {
        var t = s[i % s.length];
        p.tx = t[0] + (i >= s.length ? (Math.random() - 0.5) * 3 : 0); p.ty = t[1];
        if (reduced) { p.x = p.tx; p.y = p.ty; }
      });
    }
    function build() {
      W = cv.clientWidth; H = cv.clientHeight;
      if (!W || !H) return;
      cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR);
      ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
      shapes = [sample(text("SAABIQ")), sample(chip), sample(text("RTL→GDS"))];
      var n = Math.max.apply(null, shapes.map(function (s) { return s.length; }));
      var old = pts; pts = [];
      for (var i = 0; i < n; i++) {
        var p = old[i] || { x: Math.random() * W, y: Math.random() * H, vx: 0, vy: 0 };
        p.c = COLORS[(Math.random() * COLORS.length) | 0];
        pts.push(p);
      }
      setTargets();
      if (reduced) drawFrame();
    }
    function next() { si = (si + 1) % shapes.length; setTargets(); last = performance.now(); if (reduced) drawFrame(); }
    function drawFrame() {
      if (reduced) ctx.clearRect(0, 0, W, H); else { ctx.fillStyle = "rgba(10,10,10,0.35)"; ctx.fillRect(0, 0, W, H); }
      for (var i = 0; i < pts.length; i++) { var p = pts[i]; ctx.fillStyle = p.c; ctx.fillRect(p.x, p.y, 2, 2); }
    }
    function local(e) { var r = cv.getBoundingClientRect(); mx = e.clientX - r.left; my = e.clientY - r.top; }
    cv.addEventListener("pointermove", local);
    cv.addEventListener("pointerdown", local);
    cv.addEventListener("pointerleave", function () { mx = my = -999; });
    cv.addEventListener("pointerup", function (e) { if (e.pointerType !== "mouse") mx = my = -999; });
    cv.addEventListener("click", next);
    var rt; window.addEventListener("resize", function () { clearTimeout(rt); rt = setTimeout(build, 200); });
    (document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(function () { build(); last = performance.now(); });

    if (reduced) return;
    loopWhileVisible(cv, function (t) {
      if (!W) return;
      if (t - last > 3800) next();
      var R = 70, R2 = R * R;
      ctx.fillStyle = "rgba(10,10,10,0.35)"; ctx.fillRect(0, 0, W, H);
      for (var i = 0; i < pts.length; i++) {
        var p = pts[i];
        var ax = (p.tx - p.x) * 0.05, ay = (p.ty - p.y) * 0.05;
        var dx = p.x - mx, dy = p.y - my, d2 = dx * dx + dy * dy;
        if (d2 < R2) { var d = Math.sqrt(d2) || 1, f = (1 - d / R) * 6; ax += dx / d * f; ay += dy / d * f; }
        p.vx = (p.vx + ax) * 0.82; p.vy = (p.vy + ay) * 0.82;
        p.x += p.vx; p.y += p.vy;
        ctx.fillStyle = p.c; ctx.fillRect(p.x, p.y, 2, 2);
      }
    });
  }

  /* ============ 3D highlights carousel ============ */
  function initOrbit() {
    var wrap = document.getElementById("orbit"), ring = document.getElementById("orbit-ring");
    if (!wrap || !ring) return;
    var projects = (typeof PROJECTS !== "undefined") ? PROJECTS : [];
    function proj(id) { for (var i = 0; i < projects.length; i++) if (projects[i].id === id) return projects[i]; return null; }
    var CARDS = [
      { no: "01", tag: "Featured", title: "RV32I core", sub: "5-stage pipeline, forwarding, Booth–Wallace multiplier", go: "#featured" },
      { no: "02", tag: "Tapeout", title: "Async FIFO", sub: "Gray-code CDC, Tiny Tapeout Sky25A", project: "async-fifo" },
      { no: "03", tag: "RTL to GDSII", title: "Booth multiplier", sub: "Radix-4 Booth + CLA, 6.76 ns post-route", project: "booth-multiplier" },
      { no: "04", tag: "Internship", title: "SHAKTI cache RTL", sub: "Replacement policies for C-Class L1 caches", go: "#experience" },
      { no: "05", tag: "In progress", title: "Systolic array", sub: "4×4 INT8 accelerator over MMIO", go: "#featured" },
      { no: "06", tag: "Leadership", title: "IEEE EDS & PIXELS", sub: "Webmaster, Head of Coverage", go: "#leadership" }
    ];
    var n = CARDS.length, step = 360 / n;
    ring.innerHTML = CARDS.map(function (c, i) {
      return '<button type="button" class="orbit-card" data-i="' + i + '" aria-label="' + c.title + ': ' + c.sub + '">' +
        '<em aria-hidden="true">' + c.no + '</em><i>' + c.tag + '</i><b>' + c.title + '</b><span>' + c.sub + '</span></button>';
    }).join("");
    var cards = Array.prototype.slice.call(ring.children);
    var AUTO = reduced ? 0 : -0.12;
    var rot = 0, vel = AUTO, drag = null, target = null, R = 0;

    function place() {
      var cw = cards[0].offsetWidth || 200;
      R = Math.round((cw / 2 + 10) / Math.tan(Math.PI / n)) + 20;
      cards.forEach(function (c, i) {
        c.style.transform = "rotateY(" + (i * step) + "deg) translateZ(" + R + "px)";
      });
      render();
    }
    function render() {
      ring.style.transform = "translateZ(" + (-R) + "px) rotateY(" + rot + "deg)";
      var f = front();
      cards.forEach(function (c, i) { c.classList.toggle("is-front", i === f); c.tabIndex = i === f ? 0 : -1; });
    }
    function front() { var k = Math.round(-rot / step); return ((k % n) + n) % n; }
    function goTo(i) {
      // shortest turn so card i faces the viewer
      var want = -i * step, diff = ((want - rot) % 360 + 540) % 360 - 180;
      target = rot + diff; vel = 0;
      if (reduced) { rot = target; target = null; render(); }
    }
    function activate(i) {
      var c = CARDS[i];
      if (c.project && typeof openModal === "function") { var p = proj(c.project); if (p) { openModal(p); return; } }
      var el = document.querySelector(c.go || "#projects");
      if (el) el.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
    }

    wrap.addEventListener("pointerdown", function (e) {
      drag = { x: e.clientX, y: e.clientY, r: rot, lock: null, moved: false, id: e.pointerId };
    });
    wrap.addEventListener("pointermove", function (e) {
      if (!drag) return;
      var dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      if (drag.lock === null && Math.sqrt(dx * dx + dy * dy) > 6) {
        drag.lock = Math.abs(dx) > Math.abs(dy); drag.moved = true;
        if (drag.lock) { try { wrap.setPointerCapture(e.pointerId); } catch (err) {} target = null; }
      }
      if (!drag.lock) return;
      var nr = drag.r + dx * 0.35; vel = nr - rot; rot = nr; render();
    });
    function up(e) {
      if (!drag) return;
      var wasClick = !drag.moved;
      drag = null;
      if (wasClick) {
        var b = e.target.closest && e.target.closest(".orbit-card");
        if (b) { var i = +b.getAttribute("data-i"); if (i === front()) activate(i); else goTo(i); }
      } else if (!reduced) {
        // settle on the nearest card after a fling
        setTimeout(function () { if (!drag) goTo(front()); }, 600);
      } else goTo(front());
    }
    wrap.addEventListener("pointerup", up);
    wrap.addEventListener("pointercancel", function () { drag = null; });
    // keyboard: Enter/Space handled as click on the focused (front) card
    ring.addEventListener("click", function (e) { if (e.detail === 0) { var b = e.target.closest(".orbit-card"); if (b) activate(+b.getAttribute("data-i")); } });
    var prev = document.getElementById("orbit-prev"), nextB = document.getElementById("orbit-next");
    if (prev) prev.addEventListener("click", function () { goTo((front() + n - 1) % n); });
    if (nextB) nextB.addEventListener("click", function () { goTo((front() + 1) % n); });
    wrap.addEventListener("keydown", function (e) {
      if (e.key === "ArrowLeft") { goTo((front() + n - 1) % n); e.preventDefault(); }
      else if (e.key === "ArrowRight") { goTo((front() + 1) % n); e.preventDefault(); }
    });
    var pauseUntil = 0;
    wrap.addEventListener("focusin", function () { pauseUntil = performance.now() + 6000; });

    var rt; window.addEventListener("resize", function () { clearTimeout(rt); rt = setTimeout(place, 150); });
    place();
    if (reduced) return;
    loopWhileVisible(wrap, function (t) {
      if (drag && drag.lock) return;
      if (target !== null) {
        rot += (target - rot) * 0.12;
        if (Math.abs(target - rot) < 0.05) { rot = target; target = null; pauseUntil = t + 2500; }
      } else if (t < pauseUntil) {
        return;
      } else {
        vel += (AUTO - vel) * 0.03; rot += vel;
      }
      render();
    });
  }

  function boot() { initParticles(); initOrbit(); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
})();
