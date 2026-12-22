/* Upgrades to existing sections: About proof strip, Featured 3D viewer,
   Contact closing. Content comes from the site itself.
   Visual changes are gated by html.up (see css/enhance.css). */
(function () {
  "use strict";
  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var root = document.documentElement;
  root.classList.add("up");
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }

  /* ---------- 1. About: proof strip ---------- */
  function initProof() {
    var host = $("#about .about-text");
    if (!host) return;
    var items = [
      ["1", "design submitted to the Tiny Tapeout Sky25A shuttle"],
      ["0", "DRC and LVS errors on both GDS layouts"],
      ["5", "stage pipelined RV32I core, verified with RISC-V arch tests"],
      ["IIT-M", "SHAKTI Processor Group internship"]
    ];
    var box = document.createElement("div");
    box.className = "proof up-only";
    box.innerHTML = items.map(function (it) { return "<div><b>" + it[0] + "</b><span>" + it[1] + "</span></div>"; }).join("");
    host.appendChild(box);
    if (reduced) return;
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        io.disconnect();
        $$("b", box).forEach(function (b) {
          var fin = b.textContent, n = parseInt(fin, 10);
          if (String(n) !== fin || n < 2) return;
          var t0 = performance.now();
          (function step(now) {
            var p = Math.min(1, (now - t0) / 900);
            b.textContent = p < 1 ? Math.round(n * (1 - Math.pow(1 - p, 3))) : fin;
            if (p < 1) requestAnimationFrame(step);
          })(t0);
        });
      });
    }, { threshold: 0.5 });
    io.observe(box);
  }

  /* ---------- 2. Featured: lazy 3D pipeline viewer ---------- */
  var viewerPromise = null;
  function loadViewer() {
    if (!viewerPromise) viewerPromise = import("./viewer3d.bundle.js?v=20261222e").catch(function () {});
    return viewerPromise;
  }
  function initViewer() {
    var block = $("#rv3d-block"), host = $("#rv3d"), cap = $("#rv3d-cap");
    var waf = $("#wafer3d");
    var targets = [$("#featured .pipeline-wrap"), waf].filter(Boolean);
    if (!targets.length) return;
    var cn = navigator.connection || {};
    var light = cn.saveData || (navigator.deviceMemory && navigator.deviceMemory <= 2);
    if (light) { if (waf) waf.parentNode.hidden = true; return; }                       // data-saver / low-memory keep the 2D diagram only
    var io = new IntersectionObserver(function (es) {
      if (!es.some(function (e) { return e.isIntersecting; })) return;
      io.disconnect();
      if (block) block.hidden = false;
      loadViewer().then(function () {
        var v = window.__viewer3d || {};
        if (waf) { if (v.wafer) waf.classList.add("ready"); else waf.parentNode.hidden = true; }
        if (!block) return;
        var api = v.pipeline;
        if (!api) { block.hidden = true; return; }
        var btns = $$("[data-stage]", block);
        function mark(i) { btns.forEach(function (b, k) { b.setAttribute("aria-pressed", k === i ? "true" : "false"); }); }
        host.addEventListener("stage", function (e) { cap.textContent = e.detail.cap; mark(e.detail.i); });
        btns.forEach(function (b) { b.addEventListener("click", function () { api.select(+b.dataset.stage, true); }); });
        mark(0);
        $("#rv3d-run").addEventListener("click", function () { api.run(); });
        $("#rv3d-reset").addEventListener("click", function () { api.reset(); });
      });
    }, { rootMargin: "400px" });
    targets.forEach(function (t) { io.observe(t); });
  }

  /* ---------- 3. Contact: a closing that asks for the next step ---------- */
  function initClose() {
    var sec = $("#contact .container"), grid = $("#contact .contact-grid");
    if (!sec || !grid) return;
    var old = grid.previousElementSibling;
    if (old && old.tagName === "P") old.classList.add("up-hide");
    var EMAIL = "saabiqua16offcl@gmail.com";
    var box = document.createElement("div");
    box.className = "close-cta up-only";
    box.innerHTML =
      '<div class="close-copy"><h3>Looking for someone to take your design from <em>RTL to silicon?</em></h3>' +
      '<p>Open to internship and collaboration opportunities in VLSI design, RTL, and ASIC implementation.</p>' +
      '<div class="close-row">' +
      '<button type="button" class="primary" id="copy-email">Copy email</button>' +
      '<a class="ghost" href="assets/Saabiq_UA_Resume_VLSI.pdf" download>Download resume</a>' +
      '<a class="ghost" href="https://www.linkedin.com/in/saabiq-ua" target="_blank" rel="noopener noreferrer">LinkedIn</a>' +
      '</div></div>';
    grid.parentNode.insertBefore(box, grid);
    var btn = $("#copy-email", box);
    btn.addEventListener("click", function () {
      function done(ok) {
        btn.textContent = ok ? "Copied " + EMAIL : EMAIL;
        setTimeout(function () { btn.textContent = "Copy email"; }, 2600);
      }
      try { navigator.clipboard.writeText(EMAIL).then(function () { done(true); }, function () { done(false); }); }
      catch (e) { done(false); }
    });
  }

  /* ---------- 4. Footer: the wafer closes the page, right after the heartbeat line ---------- */
  function initWafer() {
    var text = $("footer .footer-text");
    if (!text) return;
    var box = document.createElement("div");
    box.className = "wafer-wrap";
    box.innerHTML = '<div id="wafer3d" class="wafer3d" role="img" aria-label="Decorative 3D wafer of dies that follows your pointer"></div><span class="wafer-cap mono">Tape-out ready</span>';
    text.parentNode.insertBefore(box, text);
  }

  function boot() { initProof(); initClose(); initWafer(); initViewer(); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
})();
