/* Motion layer: section-specific animation & interaction. Vanilla JS, no dependencies.
   Performance rules this file follows:
   - one shared scroll hook (window.__scroll from cinematic.js) and ONE coalesced pointermove listener;
   - everything that "plays" is triggered by IntersectionObserver and only animates transform/opacity;
   - looping animations are paused whenever their section is off-screen;
   - the whole layer is skipped under prefers-reduced-motion; touch devices get a lighter version. */
(function () {
  "use strict";
  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  var lite = !fine || window.innerWidth < 760;
  var root = document.documentElement;
  var NS = "http://www.w3.org/2000/svg";
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

  if (reduced) return;
  root.classList.add("mo");
  var TL = !!(window.CSS && CSS.supports && CSS.supports("animation-timeline: scroll()"));   // scroll-driven CSS animations run off the main thread
  if (TL) root.classList.add("mo-tl");
  if (lite) root.classList.add("mo-lite");

  function splitChars(el) {
    if (!el || el.getAttribute("data-mo-split")) return;
    var text = el.textContent;
    el.setAttribute("aria-label", text.trim()); el.setAttribute("data-mo-split", "1");
    el.textContent = "";
    for (var i = 0; i < text.length; i++) {
      var s = document.createElement("span");
      s.className = "mo-ch"; s.setAttribute("aria-hidden", "true");
      s.style.setProperty("--ci", i);
      s.textContent = text[i] === " " ? " " : text[i];
      el.appendChild(s);
    }
  }
  function onceVisible(els, cb, margin, thr) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { io.unobserve(e.target); cb(e.target); } });
    }, { threshold: thr || 0.1, rootMargin: margin || "0px 0px -8% 0px" });
    els.forEach(function (el) { io.observe(el); });
  }
  /* Pause CSS loops while an element is off-screen */
  function pauseOffscreen(els) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { e.target.classList.toggle("mo-paused", !e.isIntersecting); });
    }, { rootMargin: "50px" });
    els.forEach(function (el) { io.observe(el); });
  }

  /* ============ Hero ============ */
  var hero, headline;
  function initHero() {
    hero = $("#hero"); if (!hero) return;
    headline = $(".hero-display-headline");
    $$(".hero-headline-line").forEach(function (line, li) {
      splitChars(line);
      var fit = function () {
        var lw = line.offsetWidth;
        $$(".mo-ch", line).forEach(function (c) { c.style.setProperty("--lw", lw + "px"); c.style.setProperty("--cx", c.offsetLeft + "px"); });
      };
      fit(); if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit);
      window.addEventListener("resize", fit);
    });
    // animated technical lines (SVG, CSS-driven, paused when hero is off-screen)
    var g = document.createElement("div");
    g.id = "mo-hero-grid"; g.setAttribute("aria-hidden", "true");
    g.innerHTML = '<svg viewBox="0 0 1200 700" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="mo-hg" x1="0" x2="1"><stop offset="0" stop-color="#1E6BFF"/><stop offset="1" stop-color="#FF2D95"/></linearGradient></defs>' +
      '<path pathLength="100" d="M0 140 H260 L300 180 H620 L660 140 H1200"/>' +
      '<path pathLength="100" d="M0 520 H180 L220 560 H540 V640 H900 L940 600 H1200"/>' +
      '<path pathLength="100" d="M1200 80 H980 L940 120 H760 V40 H520"/>' +
      '<path pathLength="100" d="M0 330 H120 V260 H400 L440 300 H760"/></svg>';
    hero.insertBefore(g, hero.firstChild);
    pauseOffscreen([hero]);
  }

  /* ============ Section headings: char-rise (all sections) ============ */
  function initHeadings() {
    $$(".section-title").forEach(function (h) { splitChars(h); });
  }

  /* ============ About: masked word reveal ============ */
  function initAbout() {
    $$("#about .about-text p").forEach(function (p) {
      var txt = p.textContent.replace(/\s+/g, " ").trim();
      p.setAttribute("aria-label", txt);
      p.textContent = "";
      txt.split(" ").forEach(function (w, i, a) {
        var wm = document.createElement("span"), s = document.createElement("span");
        wm.className = "mo-wm"; wm.setAttribute("aria-hidden", "true");
        s.className = "mo-w"; s.textContent = w; s.style.setProperty("--wi", Math.min(i, 36));
        wm.appendChild(s); p.appendChild(wm);
        if (i < a.length - 1) p.appendChild(document.createTextNode(" "));
      });
      p.classList.add("mo-split");
    });
    var wrap = $(".about-photo-wrap"); if (wrap) {
      var ring = document.createElement("i"); ring.className = "mo-ring"; ring.setAttribute("aria-hidden", "true");
      wrap.appendChild(ring);
    }
  }

  /* ============ Skills ============ */
  var REL = {
    "Verilog HDL": ["SystemVerilog", "RTL Design", "Icarus Verilog", "Vivado", "Yosys"],
    "SystemVerilog": ["Verilog HDL", "RTL Design", "SystemVerilog Testbenches", "RISC-V"],
    "RTL Design": ["Verilog HDL", "SystemVerilog", "Yosys", "OpenLane", "Pipelining"],
    "Yosys": ["OpenLane", "RTL Design", "Verilog HDL"],
    "OpenLane": ["Yosys", "OpenROAD", "Magic", "SKY130A", "Linux"],
    "OpenROAD": ["OpenLane", "SKY130A", "Magic"],
    "Magic": ["OpenLane", "OpenROAD", "SKY130A"],
    "SKY130A": ["OpenLane", "OpenROAD", "Magic"],
    "RISC-V": ["RISC-V Assembly", "Pipelining", "Cache replacement policies", "SystemVerilog"],
    "RISC-V Assembly": ["RISC-V", "C", "Pipelining"],
    "Pipelining": ["RISC-V", "RTL Design", "Cache replacement policies"],
    "Cache replacement policies": ["RISC-V", "Pipelining", "RTL Design"],
    "Icarus Verilog": ["GTKWave", "Verilog HDL", "SystemVerilog Testbenches"],
    "GTKWave": ["Icarus Verilog", "SystemVerilog Testbenches", "Vivado"],
    "Vivado": ["Verilog HDL", "GTKWave", "SystemVerilog Testbenches"],
    "SystemVerilog Testbenches": ["SystemVerilog", "Icarus Verilog", "GTKWave", "Vivado"],
    "C": ["C++", "RISC-V Assembly", "MATLAB"], "C++": ["C", "MATLAB"],
    "Linux": ["Git", "OpenLane", "Yosys"], "Git": ["GitHub", "Linux"], "GitHub": ["Git"],
    "MATLAB": ["C", "LTspice"], "LTspice": ["MATLAB"]
  };
  function initSkills() {
    var bento = $(".bento"); if (!bento) return;
    var chips = $$(".chip", bento), byName = {};
    chips.forEach(function (c) { byName[c.textContent.trim()] = c; c.setAttribute("tabindex", "0"); });
    $$(".bento-card", bento).forEach(function (card, k) {
      card.style.setProperty("--k", k);
      $$(".chip", card).forEach(function (c, i) { c.style.setProperty("--ci", i); });
      onceVisible([card], function () { setTimeout(function () { $$(".chip", card).forEach(function (c) { c.classList.add("settled-c"); }); }, 1800); });
    });
    var svg = document.createElementNS(NS, "svg");
    svg.id = "mo-links"; svg.setAttribute("aria-hidden", "true");
    svg.innerHTML = '<defs><linearGradient id="mo-lg" x1="0" x2="1"><stop offset="0" stop-color="#1E6BFF"/><stop offset="1" stop-color="#FF2D95"/></linearGradient></defs>';
    bento.appendChild(svg);
    var current = null, demo = null, userTouched = false;
    function clear() {
      current = null; bento.classList.remove("linking");
      chips.forEach(function (c) { c.classList.remove("src", "rel"); });
      $$("path", svg).forEach(function (n) { n.remove(); });
    }
    function center(c, br) { var r = c.getBoundingClientRect(); return [r.left - br.left + r.width / 2, r.top - br.top + r.height / 2]; }
    function edge(c, br, to) {
      var r = c.getBoundingClientRect(), cx = r.left - br.left + r.width / 2, cy = r.top - br.top + r.height / 2;
      var dx = to[0] - cx, dy = to[1] - cy;
      if (Math.abs(dy) > r.height * 0.7) return [cx, cy + (dy > 0 ? r.height / 2 : -r.height / 2)];
      return [cx + (dx > 0 ? r.width / 2 : -r.width / 2), cy];
    }
    function link(chip) {
      if (!chip || current === chip) return;
      clear(); current = chip;
      var names = REL[chip.textContent.trim()] || []; if (!names.length) return;
      bento.classList.add("linking"); chip.classList.add("src");
      var br = bento.getBoundingClientRect(), ac = center(chip, br);
      names.forEach(function (n, i) {
        var t = byName[n]; if (!t) return;
        t.classList.add("rel");
        var bc = center(t, br), a = edge(chip, br, bc), b = edge(t, br, ac), dx = b[0] - a[0], dy = b[1] - a[1];
        var bend = Math.min(60, Math.hypot(dx, dy) * 0.25) * (i % 2 ? 1 : -1);
        var p = document.createElementNS(NS, "path");
        p.setAttribute("d", "M" + a[0] + " " + a[1] + " Q" + ((a[0] + b[0]) / 2 - dy * 0.15) + " " + ((a[1] + b[1]) / 2 + bend) + " " + b[0] + " " + b[1]);
        p.style.animationDelay = (i * 60) + "ms";
        svg.appendChild(p);
      });
    }
    function stopDemo() { clearTimeout(demo); demo = null; }
    chips.forEach(function (c) {
      c.addEventListener("pointerenter", function (e) { if (e.pointerType === "mouse") { userTouched = true; stopDemo(); link(c); } });
      c.addEventListener("pointerleave", function (e) { if (e.pointerType === "mouse") clear(); });
      c.addEventListener("focus", function () { stopDemo(); link(c); });
      c.addEventListener("blur", clear);
      c.addEventListener("click", function (e) { e.stopPropagation(); userTouched = true; stopDemo(); if (current === c) clear(); else link(c); });
    });
    document.addEventListener("click", function () { if (current) clear(); });
    window.addEventListener("resize", clear);
    // One-shot guided demo when the grid first scrolls into view: shows the connections without any input.
    if (!lite) onceVisible([bento], function () {
      var seq = ["RTL Design", "OpenLane", "RISC-V"], i = 0;
      demo = setTimeout(function next() {
        if (userTouched || i >= seq.length) { if (!userTouched) clear(); return; }
        link(byName[seq[i++]]); demo = setTimeout(next, 1700);
      }, 1600);
    }, "0px 0px -25% 0px", 0.4);
  }

  /* ============ Featured: pipeline with instruction packets ============ */
  function initFeatured() {
    var card = $(".featured-card"); if (!card) return;
    $$(".featured-points li", card).forEach(function (li, i) { li.style.setProperty("--li", i); });
    $$(".featured-meta span", card).forEach(function (s, i) { s.style.setProperty("--li", i); });
    var wrap = $(".pipeline-wrap"), svg = $("#pipeline-svg"), tip = $("#pipeline-tooltip");
    if (!wrap || !svg) return;
    var si = 0;
    $$("g.pipe-stage, g.pipe-reg, line.pipe-arrow", svg).forEach(function (k) { k.style.setProperty("--si", si++); });
    var stages = $$("g.pipe-stage", svg);
    var DESC = (typeof PIPELINE_STAGES !== "undefined" ? PIPELINE_STAGES.map(function (x) { return x.desc; }) : []);
    var centers = stages.map(function (g) { var r = $("rect", g); return +r.getAttribute("x") + +r.getAttribute("width") / 2; });
    // five instruction packets travelling one stage apart: the classic pipelined-execution picture
    var COLS = ["#5AA8FF", "#FF2D95", "#7DF9C2", "#FFD166", "#B28DFF"], toks = [];
    for (var t = 0; t < 5; t++) {
      var c = document.createElementNS(NS, "circle");
      c.setAttribute("class", "mo-tok"); c.setAttribute("r", 4); c.setAttribute("cx", 0); c.setAttribute("cy", 96); c.setAttribute("fill", COLS[t]);
      svg.appendChild(c); toks.push(c);
    }
    var tick = 0, timer = null, hovering = false, inView = false, swapT = null, N = stages.length;
    function setTip(txt) {
      if (!tip || tip.textContent === txt) return;
      tip.classList.add("swap"); clearTimeout(swapT);
      swapT = setTimeout(function () { tip.textContent = txt; tip.classList.remove("swap"); }, 160);
    }
    function step() {
      var lead = tick % (N + 4);                       // leading packet; 4 extra ticks let the pipe drain
      stages.forEach(function (s, i) { s.classList.toggle("flow", i <= lead && lead - i < 5); });
      toks.forEach(function (k, n) {
        var pos = lead - n;                            // packet n trails the leader by n stages
        if (pos < 0 || pos >= N) { k.style.opacity = 0; return; }
        k.style.opacity = 1; k.style.transform = "translateX(" + centers[pos] + "px)";
      });
      var cur = Math.min(lead, N - 1);
      if (DESC[cur] && !stages.some(function (s) { return s.classList.contains("active"); })) setTip(DESC[cur]);
      tick++;
    }
    function start() { if (timer || hovering || !inView) return; step(); timer = setInterval(step, 900); }
    function stop() { clearInterval(timer); timer = null; }
    function calm() { toks.forEach(function (k) { k.style.opacity = 0; }); stages.forEach(function (s) { s.classList.remove("flow"); }); }
    svg.addEventListener("pointerenter", function () { hovering = true; stop(); calm(); });
    svg.addEventListener("pointerleave", function () { hovering = false; tick = 0; start(); });
    svg.addEventListener("focusin", function () { hovering = true; stop(); calm(); });
    svg.addEventListener("focusout", function () { hovering = false; start(); });
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        inView = e.isIntersecting;
        if (inView) { wrap.classList.add("pipe-in"); setTimeout(start, 1600); } else stop();
      });
    }, { threshold: 1, rootMargin: "0px 0px -10% 0px" });
    io.observe(tip || wrap.parentNode);   // observe an un-clipped neighbour (clip-path zeroes the wrap's own intersection)
  }

  /* ============ Cards / lists ============ */
  function decorate() {
    $$(".project-card").forEach(function (c) {
      if (c.querySelector(".pc-border")) return;
      var b = document.createElement("i"); b.className = "pc-border"; b.setAttribute("aria-hidden", "true"); c.appendChild(b);
      $$(".highlight-chip", c).forEach(function (h, i) { h.style.setProperty("--hc", i); });
    });
    $$(".edu-card").forEach(function (c) {
      if (c.querySelector(".mo-shine")) return;
      var s = document.createElement("i"); s.className = "mo-shine"; s.setAttribute("aria-hidden", "true"); c.appendChild(s);
    });
    $$(".timeline-bullets, .cert-list").forEach(function (ul) { $$("li", ul).forEach(function (li, i) { li.style.setProperty("--li", i); }); });
    $$(".leadership-item").forEach(function (it, i) { it.style.setProperty("--li", i); });
  }

  /* ============ Timeline (scroll-driven) + leadership rail ============ */
  var tl = null;
  function initTimeline() {
    tl = $("#timeline"); if (!tl) return;
    var sp = document.createElement("i"); sp.className = "tl-spark"; sp.setAttribute("aria-hidden", "true"); tl.appendChild(sp);
  }
  function updateTimeline(vh) {
    if (!tl) return;
    var r = tl.getBoundingClientRect();
    if (r.bottom < -100 || r.top > vh) return;
    var p = clamp((vh * 0.7 - r.top) / Math.max(1, r.height), 0, 1);
    tl.style.setProperty("--tl", p.toFixed(3)); tl.style.setProperty("--tlpx", (p * (r.height - 7)).toFixed(1));
    tl.classList.toggle("tl-active", p > 0.02 && p < 0.995);
  }
  function initRail() {
    var l = $("#leadership-list"); if (!l) return;
    onceVisible([l], function () { l.classList.add("rail-on"); }, "0px 0px -15% 0px", 0.05);
  }

  /* ============ Closing + dividers ============ */
  function initClosing() {
    var f = $("footer"); if (!f) return;
    var s = document.createElementNS(NS, "svg");
    s.id = "mo-end"; s.setAttribute("viewBox", "0 0 600 36"); s.setAttribute("preserveAspectRatio", "none"); s.setAttribute("aria-hidden", "true");
    s.innerHTML = '<defs><linearGradient id="mo-eg" x1="0" x2="1"><stop offset="0" stop-color="#1E6BFF"/><stop offset="1" stop-color="#FF2D95"/></linearGradient></defs>' +
      '<polyline pathLength="1" points="0,18 120,18 140,18 150,4 165,32 178,4 190,18 300,18 330,18 345,6 360,30 375,12 390,18 600,18"/>';
    var c = $(".container", f); c.insertBefore(s, c.firstChild);
    onceVisible([f], function () { f.classList.add("mo-lit"); }, "0px");
  }
  function initDividers() {
    var ds = $$(".wave-divider");
    ds.forEach(function (d) { var p = $("polyline", d); if (p) p.setAttribute("pathLength", "1"); });
    onceVisible(ds, function (d) { d.classList.add("mo-on"); }, "0px 0px -5% 0px");
  }

  /* ============ Skills: a small content-themed animation per card ============ */
  function initSkillFx() {
    var C = function (i) { return ' style="--i:' + i + '"'; };
    var FX = {
      "bento-hdl": function () {
        var L = ["<b>module</b> dff(<b>input</b> clk, d, <b>output reg</b> q);", "  <b>always</b> @(<b>posedge</b> clk) q &lt;= d;", "<b>endmodule</b>"];
        return '<div class="sk-code">' + L.map(function (l, i) { return '<span class="sk-ln" style="--i:' + i + ';--n:' + l.replace(/<[^>]+>|&lt;/g, "x").length + '">' + l + '</span>'; }).join("") + '</div>';
      },
      "bento-eda": function () {
        var cells = "", k = 0;
        for (var r = 0; r < 4; r++) for (var c = 0; c < 6; c++) { if ((r * 7 + c * 3) % 5 === 0) continue; cells += '<rect class="sk-cell" x="' + (14 + c * 29 + (r % 2) * 6) + '" y="' + (12 + r * 18) + '" width="' + (16 + ((r + c) % 3) * 5) + '" height="9" rx="1.5"' + C(k++) + '/>'; }
        var routes = ['M22 21 V39 H80 V57', 'M60 30 H130 V66 H170', 'M100 12 V48 H150', 'M40 66 V84 H118', 'M150 21 H182 V75'];
        var st = ["SYNTH", "PLACE", "ROUTE", "GDSII"];
        return '<svg class="sk-svg sk-eda" viewBox="0 0 200 118" aria-hidden="true"><rect class="sk-die" x="4" y="4" width="192" height="88" rx="4"/>' + cells +
          routes.map(function (d, i) { return '<path class="sk-route" pathLength="1" d="' + d + '"' + C(i) + '/>'; }).join("") +
          st.map(function (s, i) { return '<text class="sk-stage" x="' + (4 + i * 50) + '" y="112"' + C(i) + '>' + s + '</text>'; }).join("") + '</svg>';
      },
      "bento-arch": function () {
        var S = ["IF", "ID", "EX", "MEM", "WB"], out = "";
        for (var r = 0; r < 4; r++) {
          out += '<text class="sk-ilab" x="0" y="' + (23.5 + r * 13) + '">i' + r + '</text>';
          for (var s = 0; s < 5; s++) out += '<rect class="sk-pc sk-c' + r + '" x="' + (18 + (r + s) * 32) + '" y="' + (15 + r * 13) + '" width="30" height="10" rx="2"' + ' style="--t:' + (r + s) + '"/><text class="sk-plab" x="' + (33 + (r + s) * 32) + '" y="' + (23.5 + r * 13) + '">' + S[s] + '</text>';
        }
        return '<svg class="sk-svg sk-arch" viewBox="0 0 280 66" aria-hidden="true">' + out + '</svg>';
      },
      "bento-verif": function () {
        var clk = "M0 30"; for (var x = 0; x < 840; x += 20) clk += " V14 H" + (x + 10) + " V30 H" + (x + 20);
        var vals = ["0x1A", "0x3F", "0x07", "0xC4", "0x5E", "0x90", "0x2B", "0xE1"], bus = "";
        vals.concat(vals, vals).forEach(function (v, i) { var x = i * 50; bus += '<path class="sk-bus" d="M' + x + ' 52 L' + (x + 4) + ' 44 H' + (x + 46) + ' L' + (x + 50) + ' 52 L' + (x + 46) + ' 60 H' + (x + 4) + ' Z"/><text class="sk-hex" x="' + (x + 14) + '" y="55">' + v + '</text>'; });
        return '<div class="sk-wave"><svg class="sk-svg" viewBox="0 0 420 64" aria-hidden="true">' +
          '<g class="sk-scroll"><path class="sk-clk" d="' + clk + '"/>' + bus + '</g><rect x="0" y="0" width="32" height="64" fill="#070a16"/><text class="sk-sig" x="0" y="25">clk</text><text class="sk-sig" x="0" y="55">data</text></svg><span class="sk-pass">&#10003; 24/24 tests passed</span></div>';
      },
      "bento-prog": function () {
        var L = ["<b>int</b> main() {", "  printf(<i>\"RTL to silicon\"</i>);", "}"];
        return '<div class="sk-code sk-small">' + L.map(function (l, i) { return '<span class="sk-ln" style="--i:' + i + ';--n:' + l.replace(/<[^>]+>/g, "").length + '">' + l + '</span>'; }).join("") + '</div>';
      },
      "bento-tools": function () {
        var L = ['<i>$</i> git commit -m "tapeout"', '<i>$</i> make sim', '<em>&#10003; build ok</em>'];
        return '<div class="sk-code sk-term">' + L.map(function (l, i) { return '<span class="sk-ln" style="--i:' + i + ';--n:' + l.replace(/<[^>]+>|&#\d+;/g, "x").length + '">' + l + '</span>'; }).join("") + '<span class="sk-cur"></span></div>';
      }
    };
    $$(".bento-card").forEach(function (card) {
      for (var k in FX) if (card.classList.contains(k)) {
        var d = document.createElement("div"); d.className = "sk-fx"; d.setAttribute("aria-hidden", "true"); d.innerHTML = FX[k]();
        var note = $(".bento-note", card); card.insertBefore(d, note || null); card.classList.add("has-fx");
      }
    });
    pauseOffscreen($$(".bento-card.has-fx"));
  }

  /* ============ Pointer: ONE coalesced listener drives cursor, hero grid, tilt, heading wave, parallax ============ */
  var HOT = "a, button, .btn, .chip, .pipe-stage, [role='button'], .contact-item, .leadership-item, .edu-card";
  var TILT = ".project-card, .featured-card, .edu-card, .contact-item, .bento-card, .leadership-item";
  function initPointer() {
    if (!fine) return;
    var dot = document.createElement("div"), ring = document.createElement("div");
    dot.id = "mo-cursor-dot"; ring.id = "mo-cursor-ring";
    dot.setAttribute("aria-hidden", "true"); ring.setAttribute("aria-hidden", "true");
    document.body.appendChild(ring); document.body.appendChild(dot);
    root.classList.add("mo-cursor-on");
    var x = -100, y = -100, rx = -100, ry = -100, raf = 0, snap = null, ev = null, pend = false;
    var lastCard = null, lastHead = null, lastItem = null;
    function ringLoop() {
      var tx = x, ty = y;
      if (snap) { var r = snap.getBoundingClientRect(); tx = x + (r.left + r.width / 2 - x) * 0.28; ty = y + (r.top + r.height / 2 - y) * 0.28; }
      rx += (tx - rx) * 0.22; ry += (ty - ry) * 0.22;
      ring.style.transform = "translate3d(" + rx.toFixed(1) + "px," + ry.toFixed(1) + "px,0)";
      raf = (Math.abs(tx - rx) > 0.15 || Math.abs(ty - ry) > 0.15) ? requestAnimationFrame(ringLoop) : 0;
    }
    function reset(card) { if (card) { card.style.setProperty("--rx", "0deg"); card.style.setProperty("--ry", "0deg"); } }
    function frame() {
      pend = false; var e = ev, t = e && e.target; if (!t || !t.closest) return;
      if (hero) {   // hero grid spotlight
        var inHero = hero.contains(t);
        if (inHero) { var hr = hero.getBoundingClientRect(); hero.style.setProperty("--hx", (e.clientX - hr.left) + "px"); hero.style.setProperty("--hy", (e.clientY - hr.top) + "px"); }
        hero.classList.toggle("mo-hot", inHero);
      }
      var card = t.closest(TILT);   // tilt + spotlight
      if (lastCard && lastCard !== card) reset(lastCard);
      if (card && !t.closest(".chip")) {
        card.classList.add("cine-tilt");
        var r = card.getBoundingClientRect(), px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
        var max = card.classList.contains("featured-card") ? 2.5 : card.classList.contains("leadership-item") ? 3.5 : 8;
        card.style.setProperty("--ry", ((px - 0.5) * 2 * max).toFixed(2) + "deg");
        card.style.setProperty("--rx", ((0.5 - py) * 2 * max).toFixed(2) + "deg");
        card.style.setProperty("--mx", (px * 100).toFixed(1) + "%"); card.style.setProperty("--my", (py * 100).toFixed(1) + "%");
        if (card.classList.contains("project-card")) { card.style.setProperty("--ix", ((px - 0.5) * -14).toFixed(1) + "px"); card.style.setProperty("--iy", ((py - 0.5) * -10).toFixed(1) + "px"); }
      } else if (card) reset(card);
      lastCard = card;
      var head = t.closest("#contact-heading");   // contact heading wave
      if (head) {
        head.classList.add("waved");
        $$(".mo-ch", head).forEach(function (c) {
          var cr = c.getBoundingClientRect(), d = Math.abs(e.clientX - (cr.left + cr.width / 2)), k = Math.max(0, 1 - d / 120);
          c.style.transform = "translateY(" + (-k * 18).toFixed(1) + "px) scale(" + (1 + k * 0.12).toFixed(3) + ")";
        });
      } else if (lastHead) $$(".mo-ch", lastHead).forEach(function (c) { c.style.transform = ""; });
      lastHead = head;
      var item = t.closest(".contact-item");   // social icon parallax
      if (lastItem && lastItem !== item) { var li = $(".contact-icon", lastItem); if (li) li.style.transform = ""; }
      if (item) { var ic = $(".contact-icon", item), ir = item.getBoundingClientRect(); if (ic) ic.style.transform = "translate(" + ((e.clientX - ir.left - ir.width / 2) * 0.14).toFixed(1) + "px," + ((e.clientY - ir.top - ir.height / 2) * 0.35).toFixed(1) + "px)"; }
      lastItem = item;
    }
    document.addEventListener("pointermove", function (e) {
      x = e.clientX; y = e.clientY;
      dot.style.transform = "translate3d(" + x + "px," + y + "px,0)";
      if (!raf) raf = requestAnimationFrame(ringLoop);
      ev = e; if (!pend) { pend = true; requestAnimationFrame(frame); }
    }, { passive: true });
    document.addEventListener("pointerover", function (e) {
      var t = e.target.closest ? e.target.closest(HOT) : null, card = e.target.closest ? e.target.closest(".project-card") : null;
      ring.classList.toggle("view", !!card); ring.classList.toggle("hot", !!t && !card);
      ring.textContent = card ? "VIEW" : ""; root.classList.toggle("mo-view", !!card);
      snap = t && !card && t.matches(".btn, .chip, .pipe-stage") ? t : null;
    });
    document.addEventListener("pointerdown", function () { ring.classList.add("down"); });
    document.addEventListener("pointerup", function () { ring.classList.remove("down"); });
    root.addEventListener("mouseleave", function () { dot.style.opacity = 0; ring.style.opacity = 0; if (hero) hero.classList.remove("mo-hot"); });
    root.addEventListener("mouseenter", function () { dot.style.opacity = ""; ring.style.opacity = ""; });
  }


  /* ============ Decode label + count-up (once, on reveal) ============ */
  function initDecode() {
    var G = "01ABCDEF/#<>";
    $$(".section-label").forEach(function (el) {
      var fin = el.textContent; el.setAttribute("aria-label", fin);
      onceVisible([el], function () {
        var t0 = performance.now(), D = 700;
        (function step(now) {
          var p = Math.min(1, (now - t0) / D), out = "";
          for (var i = 0; i < fin.length; i++) out += (fin[i] === " " || fin[i] === "/" || i < p * fin.length) ? fin[i] : G[(Math.random() * G.length) | 0];
          el.textContent = out;
          if (p < 1) requestAnimationFrame(step); else el.textContent = fin;
        })(t0);
      }, "0px 0px -10% 0px", 0.5);
    });
    $$(".edu-cgpa").forEach(function (el) {
      var fin = el.textContent.trim(), n = parseFloat(fin); if (!isFinite(n)) return;
      el.setAttribute("aria-label", fin);
      onceVisible([el], function () {
        var t0 = performance.now(), D = 1300;
        (function step(now) {
          var p = Math.min(1, (now - t0) / D), e = 1 - Math.pow(1 - p, 3);
          el.textContent = p < 1 ? (n * e).toFixed(2) : fin;
          if (p < 1) requestAnimationFrame(step);
        })(t0);
      }, "0px", 0.6);
    });
  }

  /* ============ Scroll (shared hub) ============ */
  var photo = null;
  function onScroll() {
    var vh = window.innerHeight, y = window.scrollY;
    if (!TL && hero && y < vh * 1.3) hero.style.setProperty("--hp", clamp(y / vh, 0, 1).toFixed(3));   // fallback when scroll-driven CSS is unsupported
    updateTimeline(vh);
    if (photo && !TL) {
      var pr = photo.getBoundingClientRect();
      if (pr.bottom > 0 && pr.top < vh) photo.style.setProperty("--py", (((pr.top + pr.height / 2 - vh / 2) / vh) * -40).toFixed(1) + "px");
    }
  }

  function boot() {
    decorate();
    initHero(); initHeadings(); initAbout(); initSkills(); initSkillFx(); initFeatured(); initTimeline(); initRail(); initClosing(); initDividers(); initPointer(); initDecode();
    photo = $(".photo-frame");
    pauseOffscreen($$(".achievement-pill, .hero-layout-frame"));
    if (window.__scroll) window.__scroll.add(onScroll); else addEventListener("scroll", onScroll, { passive: true });
    addEventListener("resize", onScroll); onScroll();
    $$(".projects-grid, .timeline, .leadership-list").forEach(function (g) {
      new MutationObserver(decorate).observe(g, { childList: true });
    });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
})();
