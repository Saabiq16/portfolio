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
    '<div class="v-swing">' +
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
    '</g></g></svg></button></div>';
  var rail = document.createElement("div"); rail.id = "volt-rail"; rail.setAttribute("aria-hidden", "true");
  var NS = "http://www.w3.org/2000/svg", threadSvg = document.createElementNS(NS, "svg");
  threadSvg.id = "volt-thread"; threadSvg.setAttribute("aria-hidden", "true");
  threadSvg.innerHTML = '<line x1="0" y1="0" x2="0" y2="0"/><circle r="4"/>';
  var threadLine = threadSvg.firstChild, threadDot = threadSvg.lastChild;
  document.body.appendChild(rail); document.body.appendChild(threadSvg);
  document.body.appendChild(root);
  var swing = root.querySelector(".v-swing");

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
    if (!reduced) { hearts(4); pulse("flip", 900); shoot(); }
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
        if (!reduced) { pulse("flip", 900); shoot(); }   // flip + signal-thread swing on each new section
        if (touring || !greeted) return;
        var now = Date.now(); if (now - lastTip < 9000) return; lastTip = now;
        if (TIPS[id]) say(TIPS[id], null, false);
      });
    }, { rootMargin: "-45% 0px -50% 0px" });
    Object.keys(TIPS).forEach(function (id) { var s = document.getElementById(id); if (s) io.observe(s); });
  }

  setTimeout(function () { greeted = true; if (!reduced) pulse("wave", 1900); offer(TIPS.hero); }, 3500);

  // ---------- travel: Volt hangs from a glowing wire on the right edge and swings as you scroll ----------
  var SIZE = 80, railX = 0, minY = 70, maxY = 400, y = 70, ty = 70, py0 = 70, ang = 0, av = 0, looping = false, settledSince = 0;
  var threadUntil = 0, anchor = { x: 0, y: 0 };
  function layout() {
    SIZE = innerWidth < 640 ? 64 : 80;
    railX = innerWidth - (innerWidth < 640 ? 14 : 24);
    minY = 72; maxY = Math.max(minY + 10, innerHeight - SIZE * 1.2 - 64);
    rail.style.right = (innerWidth - railX - 1) + "px";
  }
  function targetFor() {
    var max = Math.max(1, document.documentElement.scrollHeight - innerHeight);
    return minY + Math.min(1, scrollY / max) * (maxY - minY);
  }
  function handPos() { return { x: railX, y: y + SIZE * 0.31 }; }
  function apply() {
    root.style.transform = "translate3d(" + (railX - SIZE * 0.85).toFixed(1) + "px," + y.toFixed(1) + "px,0)";
    swing.style.transform = "rotate(" + ang.toFixed(2) + "deg)";
  }
  function drawThread(now) {
    if (now > threadUntil) { threadSvg.style.opacity = 0; return false; }
    var h = handPos(), k = (threadUntil - now) / 650;
    threadLine.setAttribute("x1", h.x); threadLine.setAttribute("y1", h.y);
    threadLine.setAttribute("x2", anchor.x); threadLine.setAttribute("y2", anchor.y);
    threadDot.setAttribute("cx", anchor.x); threadDot.setAttribute("cy", anchor.y);
    threadSvg.style.opacity = Math.min(1, k * 1.6);
    return true;
  }
  function shoot() {             // fire a glowing signal-thread across the screen and swing off it
    anchor.x = Math.max(40, railX - 160 - Math.random() * 220); anchor.y = Math.max(60, y - 50 - Math.random() * 110);
    threadUntil = performance.now() + 650; av += (Math.random() < 0.5 ? 1 : -1) * 3.2 + 3.2;
    if (!looping) { looping = true; requestAnimationFrame(tick); }
  }
  function tick(now) {
    y += (ty - y) * 0.11;
    var vy = y - py0; py0 = y;
    // damped pendulum around the hand; scrolling drags the body, so it swings out and settles
    av += (-0.07 * ang - 0.05 * av) - vy * 0.16;
    ang += av; if (ang > 38) { ang = 38; av *= -0.4; } if (ang < -38) { ang = -38; av *= -0.4; }
    var moving = Math.abs(vy) > 0.5;
    root.classList.toggle("moving", moving);
    var th = drawThread(now || performance.now());
    if (moving || th || Math.abs(ang) > 0.25 || Math.abs(av) > 0.03) { settledSince = 0; }
    else if (!settledSince) settledSince = Date.now();
    apply();
    if (settledSince && Date.now() - settledSince > 200) { looping = false; return; }
    requestAnimationFrame(tick);
  }
  function go() { ty = targetFor(); if (!looping) { looping = true; requestAnimationFrame(tick); } }

  layout();
  if (!reduced) {
    addEventListener("scroll", function () { wake(); go(); }, { passive: true });
    addEventListener("resize", function () { layout(); go(); });
    y = py0 = ty = targetFor(); apply();
  } else { root.classList.add("still"); y = Math.max(minY, maxY - 40); apply(); }

  // ---------- idle life: random cute moves, then a nap ----------
  if (!reduced) {
    var MOVES = [["wave", 1900], ["hop", 700], ["dance", 1600], ["look", 1600], ["flip", 900], ["spin", 1200]];
    setInterval(function () {
      if (document.hidden || root.classList.contains("sleep")) return;
      var idle = Date.now() - lastActive;
      if (idle > 20000) { hide(); root.classList.add("sleep"); return; }
      if (idle > 3000 && Math.random() < 0.55) {
        var m = MOVES[Math.floor(Math.random() * MOVES.length)];
        if (m[0] === "flip") shoot(); pulse(m[0], m[1]); if (m[0] === "hop" && Math.random() < 0.5) hearts(1);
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
      eyes.style.transform = "translate(" + ((dx / d) * k * 1).toFixed(2) + "px," + ((dy / d) * k).toFixed(2) + "px)";
    });
  }, { passive: true });
})();
