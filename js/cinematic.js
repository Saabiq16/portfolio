/* Cinematic layer: intro, scroll progress, parallax, tilt, magnetic buttons, stagger.
   Purely additive; no-ops under prefers-reduced-motion. */
(function () {
  "use strict";
  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  var root = document.documentElement;

  function add(tag, id, html) {
    var n = document.createElement(tag); n.id = id; n.setAttribute("aria-hidden", "true");
    if (html) n.innerHTML = html; document.body.appendChild(n); return n;
  }

  // Scroll progress (works for reduced motion too; it is not motion-heavy)
  var bar = add("div", "cine-progress");
  var ticking = false, heroEl = document.getElementById("hero");
  var heroContent = document.querySelector(".hero-content");
  var heroVisual = document.getElementById("hero-layout-frame");

  function onScroll() {
    ticking = false;
    var y = window.scrollY, h = document.documentElement.scrollHeight - window.innerHeight;
    bar.style.transform = "scaleX(" + (h > 0 ? Math.min(1, y / h) : 0) + ")";
    if (reduced || !heroEl) return;
    var hh = heroEl.offsetHeight;
    if (y < hh) {
      var p = y / hh;
      if (heroContent) { heroContent.style.transform = "translate3d(0," + (y * 0.18).toFixed(1) + "px,0)"; heroContent.style.opacity = String(1 - p * 0.9); }
      if (heroVisual) heroVisual.style.transform = "translate3d(0," + (y * 0.1).toFixed(1) + "px,0) scale(" + (1 - p * 0.08).toFixed(3) + ")";
    }
  }
  window.addEventListener("scroll", function () {
    if (!ticking) { ticking = true; requestAnimationFrame(onScroll); }
  }, { passive: true });
  onScroll();

  if (reduced) return;

  add("div", "cine-vignette");

  // Intro (once per session, ~1.6s). Hero headline waits for it.
  var seen = false;
  try { seen = sessionStorage.getItem("cineIntro") === "1"; } catch (e) {}
  if (!seen) {
    root.classList.add("cine-wait");
    var intro = add("div", "cine-intro", '<div class="cine-intro-text">RTL → SILICON<b></b></div>');
    var finish = function () {
      if (intro.classList.contains("done")) return;
      intro.classList.add("done"); root.classList.remove("cine-wait");
      try { sessionStorage.setItem("cineIntro", "1"); } catch (e) {}
      setTimeout(function () { intro.remove(); }, 1500);
    };
    setTimeout(finish, 1300);
    intro.addEventListener("click", finish);
    window.addEventListener("keydown", finish, { once: true });
  }

  // Stagger siblings inside grids/lists
  function stagger(sel) {
    document.querySelectorAll(sel).forEach(function (parent) {
      Array.prototype.forEach.call(parent.children, function (c, i) {
        if (c.classList.contains("reveal")) c.style.setProperty("--i", Math.min(i, 6));
      });
    });
  }
  stagger(".projects-grid, .skills-grid, .timeline, .edu-grid, .leadership-list, .contact-grid");
  // Project cards render async; restagger when they appear
  document.querySelectorAll(".projects-grid, .timeline, .leadership-list").forEach(function (g) {
    new MutationObserver(function () { stagger(".projects-grid, .timeline, .leadership-list"); }).observe(g, { childList: true });
  });
  // Drop delay once revealed so hover is snappy
  document.addEventListener("transitionend", function (e) {
    if (e.propertyName === "opacity" && e.target.classList && e.target.classList.contains("visible")) e.target.classList.add("settled");
  });

  if (!fine) return;

  // Tilt + spotlight (delegated, so dynamically rendered cards work)
  var CARD = ".project-card, .featured-card, .edu-card, .contact-item";
  document.addEventListener("pointermove", function (e) {
    var card = e.target.closest && e.target.closest(CARD);
    if (!card) return;
    card.classList.add("cine-tilt");
    var r = card.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
    var max = card.classList.contains("featured-card") ? 2.5 : 6;
    card.style.setProperty("--ry", ((x - 0.5) * 2 * max).toFixed(2) + "deg");
    card.style.setProperty("--rx", ((0.5 - y) * 2 * max).toFixed(2) + "deg");
    card.style.setProperty("--mx", (x * 100).toFixed(1) + "%");
    card.style.setProperty("--my", (y * 100).toFixed(1) + "%");
  }, { passive: true });
  document.addEventListener("pointerout", function (e) {
    var card = e.target.closest && e.target.closest(".cine-tilt");
    if (card && !card.contains(e.relatedTarget)) { card.style.setProperty("--rx", "0deg"); card.style.setProperty("--ry", "0deg"); }
  });

  // Magnetic buttons
  document.querySelectorAll(".btn").forEach(function (b) {
    b.addEventListener("pointermove", function (e) {
      var r = b.getBoundingClientRect();
      b.style.transform = "translate(" + ((e.clientX - r.left - r.width / 2) * 0.18).toFixed(1) + "px," + ((e.clientY - r.top - r.height / 2) * 0.3).toFixed(1) + "px)";
    });
    b.addEventListener("pointerleave", function () { b.style.transform = ""; });
  });
})();
