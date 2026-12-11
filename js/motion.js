/* Motion layer: section-specific animation & interaction. Vanilla JS, no dependencies.
   - One rAF-throttled scroll handler; IntersectionObservers for everything else.
   - Disabled (static design) under prefers-reduced-motion.
   - Pointer effects only on fine pointers (no cursor/tilt work on touch). */
(function () {
  "use strict";
  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  var root = document.documentElement;
  var NS = "http://www.w3.org/2000/svg";
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

  if (reduced) return;
  root.classList.add("mo");

  /* Split an element's text into per-character spans (screen readers keep the original label). */
  function splitChars(el) {
    if (!el || el.getAttribute("data-mo-split")) return;
    var text = el.textContent;
    el.setAttribute("aria-label", text.trim());
    el.setAttribute("data-mo-split", "1");
    el.textContent = "";
    for (var i = 0; i < text.length; i++) {
      var s = document.createElement("span");
      s.className = "mo-ch"; s.setAttribute("aria-hidden", "true");
      s.style.setProperty("--ci", i);
      s.textContent = text[i] === " " ? " " : text[i];
      el.appendChild(s);
    }
  }

  /* Reveal helper: run cb(el) once when el is ~10% in view. */
  function onceVisible(els, cb, margin) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { io.unobserve(e.target); cb(e.target); } });
    }, { threshold: 0.1, rootMargin: margin || "0px 0px -8% 0px" });
    els.forEach(function (el) { io.observe(el); });
  }

  /* ============ Hero ============ */
  function initHero() {
    var hero = $("#hero"); if (!hero) return;
    $$(".hero-headline-line").forEach(function (line) {
      splitChars(line);
      var fit = function () {   // each char samples the line-wide gradient so the colour stays continuous
        var lr = line.getBoundingClientRect(), lw = line.offsetWidth;
        $$(".mo-ch", line).forEach(function (c) {
          c.style.setProperty("--lw", lw + "px"); c.style.setProperty("--cx", c.offsetLeft + "px");
        });
      };
      fit(); if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit);
      window.addEventListener("resize", fit);
    });

    var grid = document.createElement("div");
    grid.id = "mo-hero-grid"; grid.setAttribute("aria-hidden", "true");
    hero.insertBefore(grid, hero.firstChild);
    if (!fine) return;
    var hx = 0, hy = 0, pend = false;
    hero.addEventListener("pointermove", function (e) {
      var r = hero.getBoundingClientRect();
      hx = e.clientX - r.left; hy = e.clientY - r.top;
      if (!pend) { pend = true; requestAnimationFrame(function () {
        pend = false; hero.style.setProperty("--hx", hx + "px"); hero.style.setProperty("--hy", hy + "px");
      }); }
      hero.classList.add("mo-hot");
    }, { passive: true });
    hero.addEventListener("pointerleave", function () { hero.classList.remove("mo-hot"); });
  }

  /* ============ About ============ */
  var words = [];
  function initAbout() {
    $$("#about .about-text p").forEach(function (p) {
      var nodes = [], out = document.createDocumentFragment();
      var txt = p.textContent.replace(/\s+/g, " ").trim();
      p.setAttribute("aria-label", txt);
      var list = [];
      txt.split(" ").forEach(function (w, i, a) {
        var s = document.createElement("span");
        s.className = "mo-w"; s.setAttribute("aria-hidden", "true");
        s.textContent = w + (i < a.length - 1 ? " " : "");
        out.appendChild(s); list.push(s);
      });
      p.textContent = ""; p.appendChild(out); p.classList.add("mo-split");
      words.push({ p: p, w: list, n: -1 });
    });
  }
  var photoImg = null, photoWrap = null;
  function updateAbout(vh) {
    words.forEach(function (o) {
      var r = o.p.getBoundingClientRect();
      if (r.bottom < -50 || r.top > vh) { if (r.top > vh && o.n !== 0) { setWords(o, 0); } else if (r.bottom < 0 && o.n !== o.w.length) setWords(o, o.w.length); return; }
      var prog = clamp((vh * 0.88 - r.top) / (vh * 0.42 + r.height * 0.5), 0, 1);
      setWords(o, Math.round(prog * o.w.length));
    });
    if (photoWrap) {
      var pr = photoWrap.getBoundingClientRect();
      if (pr.bottom > 0 && pr.top < vh) {
        var c = (pr.top + pr.height / 2 - vh / 2) / vh; // -0.5..0.5
        photoImg.style.setProperty("--py", (c * -34).toFixed(1) + "px");
      }
    }
  }
  function setWords(o, n) {
    if (o.n === n) return;
    var lo = Math.min(o.n < 0 ? 0 : o.n, n), hi = Math.max(o.n < 0 ? o.w.length : o.n, n);
    for (var i = lo; i < hi; i++) o.w[i].classList.toggle("on", i < n);
    o.n = n;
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
    "C": ["C++", "RISC-V Assembly", "MATLAB"],
    "C++": ["C", "MATLAB"],
    "Linux": ["Git", "OpenLane", "Yosys"],
    "Git": ["GitHub", "Linux"],
    "GitHub": ["Git"],
    "MATLAB": ["C", "LTspice"],
    "LTspice": ["MATLAB"]
  };
  function initSkills() {
    var bento = $(".bento"); if (!bento) return;
    var chips = $$(".chip", bento), byName = {};
    chips.forEach(function (c) { byName[c.textContent.trim()] = c; c.setAttribute("tabindex", "0"); });
    $$(".bento-card", bento).forEach(function (card) {
      $$(".chip", card).forEach(function (c, i) { c.style.setProperty("--ci", i); });
      onceVisible([card], function () { setTimeout(function () { $$(".chip", card).forEach(function (c) { c.classList.add("settled-c"); }); }, 1500); });
    });

    var svg = document.createElementNS(NS, "svg");
    svg.id = "mo-links"; svg.setAttribute("aria-hidden", "true");
    svg.innerHTML = '<defs><linearGradient id="mo-lg" x1="0" x2="1"><stop offset="0" stop-color="#1E6BFF"/><stop offset="1" stop-color="#FF2D95"/></linearGradient></defs>';
    bento.appendChild(svg);
    var current = null;

    function clear() {
      current = null; bento.classList.remove("linking");
      chips.forEach(function (c) { c.classList.remove("src", "rel"); });
      $$("path,circle", svg).forEach(function (n) { n.remove(); });
    }
    function center(c, br) { var r = c.getBoundingClientRect(); return [r.left - br.left + r.width / 2, r.top - br.top + r.height / 2]; }
    function edge(c, br, to) {   // point on the chip's border facing `to`, so lines never cross the label
      var r = c.getBoundingClientRect(), cx = r.left - br.left + r.width / 2, cy = r.top - br.top + r.height / 2;
      var dx = to[0] - cx, dy = to[1] - cy;
      if (Math.abs(dy) > r.height * 0.7) return [cx, cy + (dy > 0 ? r.height / 2 : -r.height / 2)];
      return [cx + (dx > 0 ? r.width / 2 : -r.width / 2), cy];
    }
    function link(chip) {
      if (current === chip) return;
      clear(); current = chip;
      var names = REL[chip.textContent.trim()] || []; if (!names.length) return;
      bento.classList.add("linking"); chip.classList.add("src");
      var br = bento.getBoundingClientRect(), ac = center(chip, br);
      names.forEach(function (n, i) {
        var t = byName[n]; if (!t) return;
        t.classList.add("rel");
        var bc = center(t, br), a = edge(chip, br, bc), b = edge(t, br, ac), dx = (b[0] - a[0]), dy = (b[1] - a[1]);
        var bend = Math.min(60, Math.hypot(dx, dy) * 0.25) * (i % 2 ? 1 : -1);
        var p = document.createElementNS(NS, "path");
        p.setAttribute("d", "M" + a[0] + " " + a[1] + " Q" + ((a[0] + b[0]) / 2 - dy * 0.15) + " " + ((a[1] + b[1]) / 2 + bend) + " " + b[0] + " " + b[1]);
        p.style.animationDelay = (i * 60) + "ms";
        svg.appendChild(p);
      });
    }
    chips.forEach(function (c) {
      c.addEventListener("pointerenter", function (e) { if (e.pointerType === "mouse") link(c); });
      c.addEventListener("pointerleave", function (e) { if (e.pointerType === "mouse") clear(); });
      c.addEventListener("focus", function () { link(c); });
      c.addEventListener("blur", clear);
      c.addEventListener("click", function (e) { e.stopPropagation(); if (current === c) clear(); else link(c); });
    });
    document.addEventListener("click", function () { if (current) clear(); });
    window.addEventListener("resize", clear);
  }

  /* ============ Featured / pipeline ============ */
  function initFeatured() {
    var card = $(".featured-card"); if (!card) return;
    $$(".featured-points li", card).forEach(function (li, i) { li.style.setProperty("--li", i); });
    $$(".featured-meta span", card).forEach(function (s, i) { s.style.setProperty("--li", i); });
    var wrap = $(".pipeline-wrap"), svg = $("#pipeline-svg"), tip = $("#pipeline-tooltip");
    if (!wrap || !svg) return;
    var kids = $$("g.pipe-stage, g.pipe-reg, line.pipe-arrow", svg);
    var si = 0;
    kids.forEach(function (k) { k.style.setProperty("--si", si++); });
    var stages = $$("g.pipe-stage", svg);
    var STAGES = (typeof PIPELINE_STAGES !== "undefined" ? PIPELINE_STAGES.map(function (x) { return x.desc; }) : []);
    var tok = document.createElementNS(NS, "circle");
    tok.id = "mo-token"; tok.setAttribute("r", 3.5); tok.setAttribute("cx", 0); tok.setAttribute("cy", 96);
    svg.appendChild(tok);
    var centers = stages.map(function (g) { var r = $("rect", g); return +r.getAttribute("x") + +r.getAttribute("width") / 2; });

    var idx = -1, timer = null, hovering = false, inView = false, swapT = null;
    function setTip(t) {
      if (!tip || tip.textContent === t) return;
      tip.classList.add("swap"); clearTimeout(swapT);
      swapT = setTimeout(function () { tip.textContent = t; tip.classList.remove("swap"); }, 160);
    }
    function step() {
      idx = (idx + 1) % stages.length;
      stages.forEach(function (s, i) { s.classList.toggle("flow", i === idx); });
      tok.style.transform = "translateX(" + centers[idx] + "px)";
      if (!stages.some(function (s) { return s.classList.contains("active"); })) STAGES[idx] && setTip(STAGES[idx]);
    }
    function start() { if (timer || hovering || !inView) return; tok.classList.add("on"); step(); timer = setInterval(step, 1500); }
    function stop() { clearInterval(timer); timer = null; }
    svg.addEventListener("pointerenter", function () { hovering = true; stop(); tok.classList.remove("on"); stages.forEach(function (s) { s.classList.remove("flow"); }); });
    svg.addEventListener("pointerleave", function () { hovering = false; start(); });
    svg.addEventListener("focusin", function () { hovering = true; stop(); });
    svg.addEventListener("focusout", function () { hovering = false; start(); });

    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        inView = e.isIntersecting;
        if (inView) { wrap.classList.add("pipe-in"); setTimeout(start, 1800); } else stop();
      });
    }, { threshold: 1, rootMargin: "0px 0px -10% 0px" });
    io.observe(tip || wrap.parentNode);   // observe an un-clipped neighbour (clip-path zeroes the wrap's own intersection)
  }

  /* ============ Projects ============ */
  function decorateCards() {
    $$(".project-card").forEach(function (c) {
      if (c.querySelector(".pc-border")) return;
      var b = document.createElement("i"); b.className = "pc-border"; b.setAttribute("aria-hidden", "true");
      c.appendChild(b);
      $$(".highlight-chip", c).forEach(function (h, i) { h.style.setProperty("--hc", i); });
    });
    $$(".edu-card").forEach(function (c) {
      if (c.querySelector(".mo-shine")) return;
      var s = document.createElement("i"); s.className = "mo-shine"; s.setAttribute("aria-hidden", "true"); c.appendChild(s);
    });
  }

  /* ============ Experience / Education / Leadership staggers ============ */
  function initLists() {
    $$(".timeline-bullets").forEach(function (ul) { $$("li", ul).forEach(function (li, i) { li.style.setProperty("--li", i); }); });
    $$(".cert-list").forEach(function (ul) { $$("li", ul).forEach(function (li, i) { li.style.setProperty("--li", i); }); });
  }
  var tl = null, spark = null;
  function initTimeline() {
    tl = $("#timeline"); if (!tl) return;
    spark = document.createElement("i"); spark.className = "tl-spark"; spark.setAttribute("aria-hidden", "true");
    tl.appendChild(spark);
  }
  function updateTimeline(vh) {
    if (!tl) return;
    var r = tl.getBoundingClientRect();
    var p = clamp((vh * 0.7 - r.top) / Math.max(1, r.height), 0, 1);
    tl.style.setProperty("--tl", p.toFixed(3));
    tl.style.setProperty("--tlpx", (p * (r.height - 7)).toFixed(1));
    tl.classList.toggle("tl-active", p > 0.02 && p < 0.995);
  }

  /* ============ Contact + closing ============ */
  function initContact() {
    var h = $("#contact-heading");
    if (h) {
      splitChars(h);
      if (fine) {
        var chars = $$(".mo-ch", h);
        h.addEventListener("pointermove", function (e) {
          h.classList.add("waved");
          chars.forEach(function (c) {
            var r = c.getBoundingClientRect(), d = Math.abs(e.clientX - (r.left + r.width / 2));
            c.style.setProperty("--wv", (-Math.max(0, 1 - d / 110) * 14).toFixed(1) + "px");
            c.style.transform = "translateY(" + (-Math.max(0, 1 - d / 110) * 14).toFixed(1) + "px)";
          });
        });
        h.addEventListener("pointerleave", function () {
          chars.forEach(function (c) { c.style.transform = ""; c.style.setProperty("--wv", "0px"); });
        });
      }
    }
    if (fine) {
      $$(".contact-item").forEach(function (item) {
        var ic = $(".contact-icon", item); if (!ic) return;
        item.addEventListener("pointermove", function (e) {
          var r = item.getBoundingClientRect();
          ic.style.transform = "translate(" + ((e.clientX - r.left - r.width / 2) * 0.12).toFixed(1) + "px," + ((e.clientY - r.top - r.height / 2) * 0.35).toFixed(1) + "px)";
        });
        item.addEventListener("pointerleave", function () { ic.style.transform = ""; });
      });
    }
    var f = $("footer"); if (f) {
      var s = document.createElementNS(NS, "svg");
      s.id = "mo-end"; s.setAttribute("viewBox", "0 0 600 36"); s.setAttribute("preserveAspectRatio", "none"); s.setAttribute("aria-hidden", "true");
      s.innerHTML = '<defs><linearGradient id="mo-eg" x1="0" x2="1"><stop offset="0" stop-color="#1E6BFF"/><stop offset="1" stop-color="#FF2D95"/></linearGradient></defs>' +
        '<polyline pathLength="1" points="0,18 120,18 140,18 150,4 165,32 178,4 190,18 300,18 330,18 345,6 360,30 375,12 390,18 600,18"/>';
      var c = $(".container", f); c.insertBefore(s, c.firstChild);
      onceVisible([f], function () { f.classList.add("mo-lit"); }, "0px");
    }
  }

  /* ============ Section transitions: wave dividers draw in ============ */
  function initDividers() {
    var ds = $$(".wave-divider");
    ds.forEach(function (d) { var p = $("polyline", d); if (p) p.setAttribute("pathLength", "1"); });
    onceVisible(ds, function (d) { d.classList.add("mo-on"); }, "0px 0px -5% 0px");
  }

  /* ============ Custom cursor ============ */
  function initCursor() {
    if (!fine) return;
    var dot = document.createElement("div"), ring = document.createElement("div");
    dot.id = "mo-cursor-dot"; ring.id = "mo-cursor-ring";
    dot.setAttribute("aria-hidden", "true"); ring.setAttribute("aria-hidden", "true");
    document.body.appendChild(ring); document.body.appendChild(dot);
    root.classList.add("mo-cursor-on");
    var x = -100, y = -100, rx = -100, ry = -100, raf = 0, snap = null;
    var HOT = "a, button, .btn, .chip, .pipe-stage, [role='button'], .contact-item, .leadership-item, .edu-card";
    function loop() {
      var tx = x, ty = y;
      if (snap) { var r = snap.getBoundingClientRect(); tx = x + (r.left + r.width / 2 - x) * 0.28; ty = y + (r.top + r.height / 2 - y) * 0.28; }
      rx += (tx - rx) * 0.2; ry += (ty - ry) * 0.2;
      ring.style.transform = "translate3d(" + rx.toFixed(1) + "px," + ry.toFixed(1) + "px,0)";
      if (Math.abs(tx - rx) > 0.1 || Math.abs(ty - ry) > 0.1) raf = requestAnimationFrame(loop); else raf = 0;
    }
    document.addEventListener("pointermove", function (e) {
      x = e.clientX; y = e.clientY;
      dot.style.transform = "translate3d(" + x + "px," + y + "px,0)";
      if (!raf) raf = requestAnimationFrame(loop);
    }, { passive: true });
    document.addEventListener("pointerover", function (e) {
      var t = e.target.closest ? e.target.closest(HOT) : null;
      var card = e.target.closest ? e.target.closest(".project-card") : null;
      ring.classList.toggle("view", !!card);
      ring.classList.toggle("hot", !!t && !card);
      ring.textContent = card ? "VIEW" : "";
      root.classList.toggle("mo-view", !!card);
      snap = t && !card && t.matches(".btn, .chip, .pipe-stage") ? t : null;
    });
    document.addEventListener("pointerdown", function () { ring.classList.add("down"); });
    document.addEventListener("pointerup", function () { ring.classList.remove("down"); });
    document.documentElement.addEventListener("mouseleave", function () { dot.style.opacity = 0; ring.style.opacity = 0; });
    document.documentElement.addEventListener("mouseenter", function () { dot.style.opacity = ""; ring.style.opacity = ""; });
  }

  /* ============ Tilt for extra cards (reuses cinematic.js .cine-tilt styling) ============ */
  function initTilt() {
    if (!fine) return;
    var SEL = ".bento-card, .leadership-item";
    document.addEventListener("pointermove", function (e) {
      var card = e.target.closest && e.target.closest(SEL); if (!card) return;
      if (e.target.closest && e.target.closest(".chip")) { card.style.setProperty("--rx", "0deg"); card.style.setProperty("--ry", "0deg"); return; }
      card.classList.add("cine-tilt");
      var r = card.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      var max = card.classList.contains("bento-card") ? 5 : 3;
      card.style.setProperty("--ry", ((x - 0.5) * 2 * max).toFixed(2) + "deg");
      card.style.setProperty("--rx", ((0.5 - y) * 2 * max).toFixed(2) + "deg");
      card.style.setProperty("--mx", (x * 100).toFixed(1) + "%"); card.style.setProperty("--my", (y * 100).toFixed(1) + "%");
    }, { passive: true });
    document.addEventListener("pointerout", function (e) {
      var card = e.target.closest && e.target.closest(SEL);
      if (card && !card.contains(e.relatedTarget)) { card.style.setProperty("--rx", "0deg"); card.style.setProperty("--ry", "0deg"); }
    });
  }

  /* ============ Hero scroll-linked + single scroll pipeline ============ */
  var headline = null, ticking = false;
  function onScroll() {
    ticking = false;
    var vh = window.innerHeight, y = window.scrollY;
    if (headline && y < vh * 1.2) {
      var p = clamp(y / vh, 0, 1);
      headline.style.transform = "translate3d(" + (-p * 70).toFixed(1) + "px,0,0)";
      headline.style.letterSpacing = (-0.03 + p * 0.05).toFixed(3) + "em";
    }
    updateAbout(vh); updateTimeline(vh);
  }

  function boot() {
    decorateCards(); initLists();
    initHero(); initAbout(); initSkills(); initFeatured(); initTimeline(); initContact(); initDividers(); initCursor(); initTilt();
    headline = $(".hero-display-headline");
    photoImg = $("#about-photo"); photoWrap = $(".about-photo-wrap");
    window.addEventListener("scroll", function () { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
    window.addEventListener("resize", onScroll);
    onScroll();
    // cards render async (main.js) so re-decorate shortly after any DOM additions
    $$(".projects-grid, .timeline, .leadership-list").forEach(function (g) {
      new MutationObserver(function () { decorateCards(); initLists(); }).observe(g, { childList: true });
    });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
})();
