/* Upgrades to existing sections: About proof strip, Featured scroll story,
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

  /* ---------- 2. Featured: scroll story ---------- */
  function initStory() {
    var card = $("#featured .featured-card"), wrap = $("#featured .pipeline-wrap"), tip = $("#pipeline-tooltip"), list = $("#featured .featured-points");
    if (!card || !wrap || !list) return;
    var stick = document.createElement("div");
    stick.className = "story-stick";
    wrap.parentNode.insertBefore(stick, wrap);
    stick.appendChild(wrap);
    if (tip) stick.appendChild(tip);
    var STEPS = [
      { lit: [0, 1, 2, 3, 4], cap: "Five stages. Forwarding and hazard detection sit between ID and EX; branches flush IF and ID." },
      { lit: [2], cap: "The 4-stage Booth–Wallace multiplier runs inside EX, with its own hazard handling." },
      { lit: [0, 1, 2, 3, 4], cap: "Every stage checked: bottom-up testbenches, official RISC-V architectural tests and directed assembly." },
      { lit: [3], cap: "Next: a 4×4 INT8 systolic array, reached through memory-mapped I/O in MEM." }
    ];
    var lis = $$("li", list);
    lis.forEach(function (li, i) {
      var n = document.createElement("span");
      n.className = "step-n up-only"; n.textContent = "Step " + (i + 1) + " of " + lis.length;
      var inner = document.createElement("span");
      while (li.firstChild) inner.appendChild(li.firstChild);
      inner.insertBefore(n, inner.firstChild);
      li.appendChild(inner);
    });
    var origTip = tip ? tip.textContent : "";
    var cur = -1;
    function setStep(i) {
      if (i === cur) return; cur = i;
      var stages = $$(".pipe-stage", wrap);
      if (i < 0 || !root.classList.contains("up")) {
        wrap.classList.remove("story-on");
        stages.forEach(function (s) { s.classList.remove("lit"); });
        lis.forEach(function (li) { li.classList.remove("on"); });
        if (tip) tip.textContent = origTip;
        return;
      }
      var s = STEPS[Math.min(i, STEPS.length - 1)];
      wrap.classList.add("story-on");
      stages.forEach(function (g, k) { g.classList.toggle("lit", s.lit.indexOf(k) >= 0); });
      lis.forEach(function (li, k) { li.classList.toggle("on", k === i); });
      if (tip) tip.textContent = s.cap;
    }
    // the step whose middle is closest to 55% of the viewport height is the active one
    function update() {
      if (!root.classList.contains("up")) { setStep(-1); return; }
      var mid = window.innerHeight * 0.55, best = -1, bd = 1e9;
      var cr = card.getBoundingClientRect();
      if (cr.bottom < 0 || cr.top > window.innerHeight) { setStep(-1); return; }
      lis.forEach(function (li, k) {
        var r = li.getBoundingClientRect(), d = Math.abs((r.top + r.bottom) / 2 - mid);
        if (d < bd) { bd = d; best = k; }
      });
      setStep(best);
    }
    var tick = false;
    window.addEventListener("scroll", function () { if (!tick) { tick = true; requestAnimationFrame(function () { tick = false; update(); }); } }, { passive: true });
    window.addEventListener("resize", update);
    root.addEventListener("up-change", function () { cur = -2; update(); });
    update();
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
      '<h3>Looking for someone to take your design from <em>RTL to silicon?</em></h3>' +
      '<p>Open to internship and collaboration opportunities in VLSI design, RTL, and ASIC implementation.</p>' +
      '<div class="close-row">' +
      '<button type="button" class="primary" id="copy-email">Copy email</button>' +
      '<a class="ghost" href="assets/Saabiq_UA_Resume_VLSI.pdf" download>Download resume</a>' +
      '<a class="ghost" href="https://www.linkedin.com/in/saabiq-ua" target="_blank" rel="noopener noreferrer">LinkedIn</a>' +
      "</div>";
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

  function boot() { initProof(); initStory(); initClose(); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
})();
