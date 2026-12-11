/* Volt: tiny chip-bot guide. Reacts to scroll, follows the cursor with its eyes,
   shows a short tip per section and can run a guided tour. Illustrative mascot, no new facts about the owner. */
(function () {
  "use strict";
  try { if (localStorage.getItem("voltOff") === "1") return; } catch (e) {}
  var reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;

  var TIPS = {
    hero: "Hi, I'm Volt, a tiny chip bot. Want a quick tour of this portfolio?",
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
    '<svg viewBox="0 0 72 84" aria-hidden="true"><g class="v-body">' +
    '<line x1="36" y1="12" x2="36" y2="22" stroke="#5a7bd8" stroke-width="2.5" stroke-linecap="round"/>' +
    '<circle class="v-led" cx="36" cy="9" r="4"/>' +
    // pins left/right
    '<g fill="#c9a24a"><rect x="9" y="30" width="9" height="4" rx="1"/><rect x="9" y="40" width="9" height="4" rx="1"/><rect x="9" y="50" width="9" height="4" rx="1"/>' +
    '<rect x="54" y="30" width="9" height="4" rx="1"/><rect x="54" y="40" width="9" height="4" rx="1"/><rect x="54" y="50" width="9" height="4" rx="1"/></g>' +
    // legs
    '<g fill="#c9a24a"><rect class="v-leg v-leg-a" x="24" y="66" width="6" height="12" rx="1.5"/><rect class="v-leg v-leg-b" x="42" y="66" width="6" height="12" rx="1.5"/></g>' +
    // die
    '<rect x="14" y="22" width="44" height="46" rx="9" fill="#0d1430" stroke="#4f7dff" stroke-width="2"/>' +
    '<rect x="19" y="27" width="34" height="22" rx="6" fill="#070b1c" stroke="#24366f"/>' +
    '<g class="v-eyes"><ellipse class="v-eye" id="v-eyeL" cx="29" cy="38" rx="4" ry="5"/><ellipse class="v-eye" id="v-eyeR" cx="43" cy="38" rx="4" ry="5"/></g>' +
    '<path d="M31 56 q5 4 10 0" fill="none" stroke="#ff2d95" stroke-width="2" stroke-linecap="round"/>' +
    '<text x="36" y="64.5" text-anchor="middle" font-size="5" fill="#4f7dff" font-family="monospace">V1</text>' +
    '</g></svg></button>';
  document.body.appendChild(root);

  var bubble = root.querySelector("#volt-bubble"), btn = root.querySelector("#volt-btn");
  var eyeL = root.querySelector("#v-eyeL"), eyeR = root.querySelector("#v-eyeR");
  var current = "hero", hideT = 0, touring = false, tourI = 0, clicks = 0, greeted = false;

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
    if (!sticky) hideT = setTimeout(hide, actions && actions.length ? 10000 : 6500);
  }
  function hide() { bubble.classList.remove("show"); }
  function hideForever() { try { localStorage.setItem("voltOff", "1"); } catch (e) {} root.remove(); }

  function offer(text) { say(text, [["Take the tour", startTour], ["Hide Volt", hideForever, true]], false); }

  function tourStep() {
    var id = ORDER[tourI], sec = document.getElementById(id);
    if (!sec) return endTour();
    sec.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
    var last = tourI === ORDER.length - 1;
    say(TIPS[id], [[last ? "Done" : "Next", last ? endTour : function () { tourI++; tourStep(); }], ["Skip", endTour, true]], true);
  }
  function startTour() { touring = true; tourI = 0; tourStep(); }
  function endTour() { touring = false; say("Thanks for visiting! I'll be around.", null, false); }

  btn.addEventListener("click", function () {
    clicks++;
    if (clicks % 5 === 0) { root.classList.add("zap"); say("Zzzap! Careful, I'm sensitive to ESD.", null); setTimeout(function () { root.classList.remove("zap"); }, 600); return; }
    if (touring) return;
    if (bubble.classList.contains("show")) hide(); else offer(TIPS[current] || TIPS.hero);
  });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") hide(); });

  // Section tracking: nudge a short tip when entering a new section (not during tour, not too often)
  var lastTip = 0;
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        var id = en.target.id; if (id === current) return;
        current = id;
        if (touring || !greeted) return;
        var now = Date.now(); if (now - lastTip < 9000) return; lastTip = now;
        if (TIPS[id]) say(TIPS[id], null, false);
      });
    }, { rootMargin: "-45% 0px -50% 0px" });
    Object.keys(TIPS).forEach(function (id) { var s = document.getElementById(id); if (s) io.observe(s); });
  }

  // Greeting after the page has settled
  setTimeout(function () { greeted = true; offer(TIPS.hero); }, 4500);

  // Walking when scrolling + lean by direction
  var lastY = scrollY, walkT = 0;
  addEventListener("scroll", function () {
    var dy = scrollY - lastY; lastY = scrollY;
    if (reduced) return;
    root.classList.add("walking"); root.style.setProperty("--lean", Math.max(-8, Math.min(8, dy * 0.25)) + "deg");
    clearTimeout(walkT); walkT = setTimeout(function () { root.classList.remove("walking"); }, 160);
  }, { passive: true });

  // Eyes follow the pointer (cheap: only two attribute writes per frame)
  var px = 0, py = 0, rafId = 0;
  addEventListener("pointermove", function (e) {
    if (reduced) return; px = e.clientX; py = e.clientY;
    if (!rafId) rafId = requestAnimationFrame(function () {
      rafId = 0;
      var r = btn.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height * 0.45;
      var dx = px - cx, dy = py - cy, d = Math.max(1, Math.hypot(dx, dy)), k = Math.min(2.4, d / 80);
      var ox = (dx / d) * k, oy = (dy / d) * k;
      eyeL.setAttribute("transform", "translate(" + ox.toFixed(2) + " " + oy.toFixed(2) + ")");
      eyeR.setAttribute("transform", "translate(" + ox.toFixed(2) + " " + oy.toFixed(2) + ")");
    });
  }, { passive: true });
})();
