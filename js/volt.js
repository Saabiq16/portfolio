/* Volt: a cute chip-bot guide. It walks along the bottom of the screen as you scroll,
   hops when you reach a new section, waves, dances and naps when idle, shows a short tip
   per section and can run a guided tour. Illustrative mascot; no new facts about the owner. */
(function () {
  "use strict";
  try { if (localStorage.getItem("voltOff") === "1") return; } catch (e) {}
  var reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;

  var TIPS = {
    hero: "Hi, I'm Volt, a tiny chip bot! Want a quick tour of this portfolio?",
    about: "Meet Saabiq: a final-year ECE student focused on digital VLSI, RTL and computer architecture.",
    skills: "Fun fact: RTL describes what a chip does every clock cycle. Synthesis turns it into real gates.",
    featured: "A pipeline splits work into stages (IF, ID, EX, MEM, WB) so the core stays busy every cycle. Try hovering the diagram!",
    projects: "Tap a project card to open its details and the GDS layout.",
    experience: "This is where the hardware skills meet real projects.",
    education: "Education and certifications live here.",
    leadership: "Beyond the silicon: leadership and activities.",
    contact: "Open to internship and collaboration opportunities in VLSI. Say hi!"
  };
  var ORDER = ["about", "skills", "featured", "projects", "experience", "education", "leadership", "contact"];

  var root = document.createElement("div");
  root.id = "volt"; root.setAttribute("role", "complementary"); root.setAttribute("aria-label", "Volt, the site guide");
  root.innerHTML =
    '<div id="volt-bubble" role="status" aria-live="polite"></div>' +
    '<button id="volt-btn" type="button" aria-label="Talk to Volt, the chip bot guide">' +
    '<svg viewBox="0 0 80 96" aria-hidden="true">' +
    '<ellipse class="v-shadow" cx="40" cy="91" rx="17" ry="3.6"/>' +
    '<g class="v-flip v-glow"><g class="v-body">' +
    '<g class="v-ant"><line x1="40" y1="22" x2="40" y2="12" stroke="#7da2ff" stroke-width="2.6" stroke-linecap="round"/><circle class="v-led" cx="40" cy="9" r="4.6"/></g>' +
    '<rect class="v-arm v-arm-l" x="8" y="46" width="9" height="18" rx="4.5" fill="#6f9dff"/>' +
    '<rect class="v-arm v-arm-r" x="63" y="46" width="9" height="18" rx="4.5" fill="#6f9dff"/>' +
    '<rect class="v-foot v-foot-a" x="25" y="79" width="11" height="10" rx="4.5" fill="#e8bf55"/>' +
    '<rect class="v-foot v-foot-b" x="44" y="79" width="11" height="10" rx="4.5" fill="#e8bf55"/>' +
    '<defs><linearGradient id="vg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3a55c4"/><stop offset="1" stop-color="#162058"/></linearGradient></defs>' +
    '<rect x="14" y="20" width="52" height="62" rx="23" fill="url(#vg)" stroke="#7da2ff" stroke-width="2"/>' +
    '<circle cx="23.5" cy="27.5" r="2" fill="#9bbcff"/>' +
    '<rect x="21" y="28" width="38" height="31" rx="14" fill="#060a1c" stroke="#2f4398"/>' +
    '<g class="v-eyes">' +
    '<g class="v-eye" id="v-eyeL"><ellipse cx="31" cy="42" rx="5.4" ry="6.4" fill="#8fe9ff"/><circle cx="33" cy="39.2" r="2" fill="#fff"/><circle cx="29.6" cy="44.6" r="1" fill="#fff" opacity=".8"/></g>' +
    '<g class="v-eye" id="v-eyeR"><ellipse cx="49" cy="42" rx="5.4" ry="6.4" fill="#8fe9ff"/><circle cx="51" cy="39.2" r="2" fill="#fff"/><circle cx="47.6" cy="44.6" r="1" fill="#fff" opacity=".8"/></g>' +
    '</g>' +
    '<ellipse class="v-blush" cx="25" cy="51.5" rx="3.4" ry="2.1"/><ellipse class="v-blush" cx="55" cy="51.5" rx="3.4" ry="2.1"/>' +
    '<path class="v-mouth" d="M36 51 q4 4.5 8 0" fill="none" stroke="#ff6fae" stroke-width="2" stroke-linecap="round"/>' +
    '<path class="v-mouth-open" d="M35.5 50 q4.5 8 9 0 z" fill="#ff6fae"/>' +
    '<rect x="30" y="67" width="20" height="3" rx="1.5" fill="#8fb2ff" opacity=".7"/><rect x="34" y="72" width="12" height="3" rx="1.5" fill="#8fb2ff" opacity=".45"/>' +
    '<text class="v-zzz z1" x="58" y="22">z</text><text class="v-zzz z2" x="64" y="12">Z</text>' +
    '</g></g></svg></button>';
  document.body.appendChild(root);

  var bubble = root.querySelector("#volt-bubble"), btn = root.querySelector("#volt-btn");
  var eyes = root.querySelector(".v-eyes");
  var current = "hero", hideT = 0, touring = false, tourI = 0, clicks = 0, greeted = false;

  function pulse(cls, ms) {
    root.classList.remove(cls); void root.offsetWidth; root.classList.add(cls);
    setTimeout(function () { root.classList.remove(cls); }, ms);
  }
  function hearts(n) {
    for (var i = 0; i < n; i++) {
      (function (i) {
        setTimeout(function () {
          var h = document.createElement("span"); h.className = "v-heart"; h.textContent = "♥";
          h.style.setProperty("--hx", (Math.random() * 40 - 20).toFixed(0) + "px"); h.style.left = (24 + Math.random() * 28) + "px";
          root.appendChild(h); setTimeout(function () { h.remove(); }, 1300);
        }, i * 140);
      })(i);
    }
  }

  // ---------- speech bubble ----------
  function say(text, actions, sticky) {
    clearTimeout(hideT);
    bubble.innerHTML = '<span class="v-name">Volt</span>';
    var p = document.createElement("div"); p.textContent = text; bubble.appendChild(p);
    if (actions && actions.length) {
      var row = document.createElement("div"); row.className = "v-actions";
      actions.forEach(function (a) {
        var b = document.createElement("button"); b.type = "button"; b.textContent = a[0]; if (a[2]) b.className = "ghost";
        b.addEventListener("click", function (e) { e.stopPropagation(); a[1](); }); row.appendChild(b);
      });
      bubble.appendChild(row);
    }
    bubble.classList.add("show");
    if (!reduced) pulse("happy", 1400);
    if (!sticky) hideT = setTimeout(hide, actions && actions.length ? 10000 : 6500);
  }
  function hide() { bubble.classList.remove("show"); }
  function hideForever() { try { localStorage.setItem("voltOff", "1"); } catch (e) {} root.remove(); }
  function offer(text) { say(text, [["Take the tour", startTour], ["Hide Volt", hideForever, true]], false); }

  // ---------- guided tour ----------
  function tourStep() {
    var id = ORDER[tourI], sec = document.getElementById(id);
    if (!sec) return endTour();
    sec.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
    var last = tourI === ORDER.length - 1;
    say(TIPS[id], [[last ? "Done" : "Next", last ? endTour : function () { tourI++; tourStep(); }], ["Skip", endTour, true]], true);
  }
  function startTour() { touring = true; tourI = 0; tourStep(); }
  function endTour() { touring = false; hearts(3); say("Thanks for visiting! I'll be around.", null, false); }

  // ---------- reactions ----------
  var lastActive = Date.now();
  function wake() { lastActive = Date.now(); if (root.classList.contains("sleep")) { root.classList.remove("sleep"); if (!reduced) pulse("hop", 700); } }

  btn.addEventListener("click", function () {
    wake(); clicks++;
    if (!reduced) { hearts(4); pulse("hop", 700); }
    if (clicks % 5 === 0) { pulse("zap", 600); say("Zzzap! Careful, I'm sensitive to ESD.", null); return; }
    if (touring) return;
    if (bubble.classList.contains("show")) hide(); else offer(TIPS[current] || TIPS.hero);
  });
  btn.addEventListener("pointerenter", function () { if (!reduced) { wake(); pulse("happy", 1200); } });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") hide(); });

  var lastTip = 0;
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        var id = en.target.id; if (id === current) return;
        current = id;
        if (!reduced) pulse("hop", 700);              // hop to celebrate each new section
        if (touring || !greeted) return;
        var now = Date.now(); if (now - lastTip < 9000) return; lastTip = now;
        if (TIPS[id]) say(TIPS[id], null, false);
      });
    }, { rootMargin: "-45% 0px -50% 0px" });
    Object.keys(TIPS).forEach(function (id) { var s = document.getElementById(id); if (s) io.observe(s); });
  }

  setTimeout(function () { greeted = true; if (!reduced) pulse("wave", 1900); offer(TIPS.hero); }, 3500);

  // ---------- travel: Volt walks along the bottom edge as you scroll ----------
  var M = 14, x = M, tx = M, looping = false, facingLeft = false, settledSince = 0;
  function bounds() { var w = innerWidth, size = w < 640 ? 64 : 80; return { min: M, max: Math.max(M, w - size - M - (w < 640 ? 52 : 70)), size: size }; }
  function targetFor() {
    var b = bounds(), max = Math.max(1, document.documentElement.scrollHeight - innerHeight);
    var t = (scrollY / max) * 3, f = t % 2, q = f < 1 ? f : 2 - f;     // three sweeps across the page
    return b.min + q * (b.max - b.min);
  }
  function apply() {
    root.style.transform = "translate3d(" + x.toFixed(1) + "px,0,0)";
    var right = x > innerWidth / 2 - 40;
    root.classList.toggle("right", right);
  }
  function tick() {
    var d = tx - x;
    x += d * 0.09;
    var moving = Math.abs(d) > 1.2;
    if (moving) {
      var left = d < 0;
      if (left !== facingLeft) { facingLeft = left; root.classList.toggle("face-left", left); }
      root.classList.add("walking"); settledSince = 0;
    } else {
      root.classList.remove("walking");
      if (!settledSince) settledSince = Date.now();
    }
    apply();
    if (moving || Date.now() - settledSince < 200) requestAnimationFrame(tick); else looping = false;
  }
  function go() { tx = targetFor(); if (!looping) { looping = true; requestAnimationFrame(tick); } }

  if (!reduced) {
    addEventListener("scroll", function () { wake(); go(); }, { passive: true });
    addEventListener("resize", function () { go(); });
    x = tx = targetFor(); apply();
  } else { apply(); }

  // ---------- idle life: random cute moves, then a nap ----------
  if (!reduced) {
    var MOVES = [["wave", 1900], ["hop", 700], ["dance", 1600], ["look", 1600], ["hop", 700]];
    setInterval(function () {
      if (document.hidden || looping || root.classList.contains("sleep")) return;
      var idle = Date.now() - lastActive;
      if (idle > 20000) { hide(); root.classList.add("sleep"); return; }
      if (idle > 3000 && Math.random() < 0.55) {
        var m = MOVES[Math.floor(Math.random() * MOVES.length)];
        pulse(m[0], m[1]); if (m[0] === "hop" && Math.random() < 0.5) hearts(1);
      }
    }, 3200);
  }

  // ---------- eyes follow the pointer ----------
  var px = 0, py = 0, rafId = 0;
  addEventListener("pointermove", function (e) {
    if (reduced) return; px = e.clientX; py = e.clientY;
    if (!rafId) rafId = requestAnimationFrame(function () {
      rafId = 0;
      if (root.classList.contains("sleep")) return;
      var r = btn.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height * 0.45;
      var dx = px - cx, dy = py - cy, d = Math.max(1, Math.hypot(dx, dy)), k = Math.min(2.6, d / 80);
      eyes.style.transform = "translate(" + ((dx / d) * k * (facingLeft ? -1 : 1)).toFixed(2) + "px," + ((dy / d) * k).toFixed(2) + "px)";
    });
  }, { passive: true });
})();
