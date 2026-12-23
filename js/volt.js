/* Volt: a square chip-bot guide that hangs from a glowing wire on the right edge.
   Poses follow the scroll: hangs from the top of the page, slides and swings down the wire,
   then crouches at the bottom. Electric "spider-sense" buzz reacts to sections and clicks.
   Tips only appear when you click Volt (plus one short hello), so it never interrupts reading.
   Illustrative mascot; no new facts about the owner. */
(function () {
  "use strict";
  try { if (localStorage.getItem("voltOff") === "1") return; } catch (e) {}
  var reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;

  var TIPS = {
    hero: "Hi, I'm Volt, a tiny chip bot! Click me anytime for a tip, or take a quick tour.",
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
  root.className = "pose-top";
  root.innerHTML =
    '<div id="volt-bubble" role="status" aria-live="polite"></div>' +
    '<div class="v-swing">' +
    '<button id="volt-btn" type="button" aria-label="Talk to Volt, the chip bot guide">' +
    '<svg viewBox="0 0 80 96" aria-hidden="true">' +
    '<defs><linearGradient id="vg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3a55c4"/><stop offset="1" stop-color="#162058"/></linearGradient></defs>' +
    '<ellipse class="v-shadow" cx="40" cy="91" rx="17" ry="3.6"/>' +
    '<g class="v-flip v-glow"><g class="v-body">' +
    // spider-sense buzz: sense ticks above the head + two alternating crackle sets
    '<g class="v-buzz"><g class="b1" fill="none" stroke="#ffe66b" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' +
    '<path d="M30 14 L26 6 M40 11 L40 2 M50 14 L54 6"/><path d="M12 30 L7 34 L12 38 L6 43"/><path d="M68 28 L73 33 L67 37 L74 42"/><path d="M20 82 L15 87 L21 90"/></g>' +
    '<g class="b2" fill="none" stroke="#8fe9ff" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' +
    '<path d="M28 15 L22 9 M40 11 L44 3 M52 15 L58 10"/><path d="M11 50 L5 53 L10 58 L4 62"/><path d="M69 48 L75 52 L69 57 L76 61"/><path d="M62 82 L67 86 L61 91"/></g></g>' +
    '<g class="v-ant"><line x1="40" y1="22" x2="40" y2="12" stroke="#7da2ff" stroke-width="2.6" stroke-linecap="round"/><rect class="v-led" x="36" y="5" width="8" height="8" rx="2.4"/></g>' +
    '<rect class="v-arm v-arm-l" x="7" y="45" width="9" height="21" rx="4" fill="#6f9dff"/>' +
    '<rect class="v-arm v-arm-r" x="64" y="45" width="9" height="21" rx="4" fill="#6f9dff"/>' +
    // square body + gold side pins like an IC package
    '<g fill="#e8bf55"><rect x="12" y="28" width="5" height="3.4" rx="1"/><rect x="12" y="35" width="5" height="3.4" rx="1"/><rect x="63" y="28" width="5" height="3.4" rx="1"/><rect x="63" y="35" width="5" height="3.4" rx="1"/></g>' +
    '<rect x="15" y="21" width="50" height="60" rx="8" fill="url(#vg)" stroke="#7da2ff" stroke-width="2"/>' +
    '<rect class="v-foot v-foot-a" x="26" y="79" width="10" height="15" rx="4" fill="#e8bf55"/>' +
    '<rect class="v-foot v-foot-b" x="44" y="79" width="10" height="15" rx="4" fill="#e8bf55"/>' +
    '<rect x="19" y="25" width="5" height="5" rx="1.5" fill="#9bbcff"/>' +
    '<rect x="21" y="30" width="38" height="29" rx="6" fill="#060a1c" stroke="#2f4398"/>' +
    '<g class="v-eyes">' +
    '<g class="v-eye" id="v-eyeL"><rect x="26" y="36" width="10" height="12" rx="3.6" fill="#8fe9ff"/><rect x="30.5" y="37.6" width="3.6" height="3.6" rx="1.2" fill="#fff"/></g>' +
    '<g class="v-eye" id="v-eyeR"><rect x="44" y="36" width="10" height="12" rx="3.6" fill="#8fe9ff"/><rect x="48.5" y="37.6" width="3.6" height="3.6" rx="1.2" fill="#fff"/></g>' +
    '</g>' +
    '<rect class="v-blush" x="22" y="50" width="7" height="3.6" rx="1.8"/><rect class="v-blush" x="51" y="50" width="7" height="3.6" rx="1.8"/>' +
    '<path class="v-mouth" d="M36 52 q4 4.5 8 0" fill="none" stroke="#ff6fae" stroke-width="2" stroke-linecap="round"/>' +
    '<path class="v-mouth-open" d="M35.5 51 q4.5 8 9 0 z" fill="#ff6fae"/>' +
    '<rect x="31" y="66" width="18" height="3" rx="1.5" fill="#8fb2ff" opacity=".7"/><rect x="35" y="71" width="10" height="3" rx="1.5" fill="#8fb2ff" opacity=".45"/>' +
    '<text class="v-zzz z1" x="58" y="22">z</text><text class="v-zzz z2" x="64" y="12">Z</text>' +
    '</g></g></svg></button></div>';
  var rail = document.createElement("div"); rail.id = "volt-rail"; rail.setAttribute("aria-hidden", "true");
  document.body.appendChild(rail);
  document.body.appendChild(root);
  var swing = root.querySelector(".v-swing");

  var bubble = root.querySelector("#volt-bubble"), btn = root.querySelector("#volt-btn");
  var eyes = root.querySelector(".v-eyes");
  var current = "hero", hideT = 0, touring = false, tourI = 0, clicks = 0;

  function pulse(cls, ms) {
    root.classList.remove(cls); void root.offsetWidth; root.classList.add(cls);
    setTimeout(function () { root.classList.remove(cls); }, ms);
  }
  function buzz(ms) { if (!reduced) pulse("buzz", ms || 700); }

  // ---------- speech bubble (only on click, tour, or the one-time hello) ----------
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
    if (!sticky) hideT = setTimeout(hide, actions && actions.length ? 9000 : 6000);
  }
  function hide() { bubble.classList.remove("show"); }
  function hideForever() { try { localStorage.setItem("voltOff", "1"); } catch (e) {} root.remove(); rail.remove(); }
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
  function endTour() { touring = false; buzz(600); say("Thanks for visiting! I'll be around.", null, false); }

  // ---------- reactions ----------
  var lastActive = Date.now();
  function wake() { lastActive = Date.now(); if (root.classList.contains("sleep")) { root.classList.remove("sleep"); buzz(500); } }

  btn.addEventListener("click", function () {
    wake(); clicks++;
    buzz(800);
    if (touring) return;
    if (bubble.classList.contains("show")) hide(); else offer(TIPS[current] || TIPS.hero);
  });
  btn.addEventListener("pointerenter", function () { if (!reduced) { wake(); pulse("happy", 1200); } });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") hide(); });

  // tingle (spider-sense) when a new section arrives; no popups
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        var id = en.target.id; if (id === current) return;
        current = id; buzz(550);
      });
    }, { rootMargin: "-45% 0px -50% 0px" });
    Object.keys(TIPS).forEach(function (id) { var s = document.getElementById(id); if (s) io.observe(s); });
  }

  // a single short hello, once per browser
  var seen = false; try { seen = localStorage.getItem("voltSeen") === "1"; } catch (e) {}
  if (!seen) setTimeout(function () { try { localStorage.setItem("voltSeen", "1"); } catch (e) {} buzz(700); offer(TIPS.hero); }, 4000);

  // ---------- travel + poses ----------
  // top: hangs upside down from a thread (the only time a line is visible)
  // slide/end: clings to the right edge of the screen like a wall and climbs down as you scroll
  var phone = false, SIZE = 64, x = 0, tx = 0, minY = 74, maxY = 400, y = 74, ty = 74, py0 = 74, ang = 0, av = 0, looping = false, settledSince = 0, pose = "top";
  function hangX() { return innerWidth - 56 - SIZE * 0.5; }          // thread sits a little in from the edge
  function wallX() { return innerWidth - SIZE * (phone ? 0.6 : 0.9125); }             // right hand/foot pads touch the screen edge
  function layout() {
    phone = innerWidth < 640; SIZE = phone ? 40 : 64;
    root.style.setProperty("--vs", SIZE + "px");
    minY = 74; maxY = Math.max(minY + 10, innerHeight - 70 - SIZE * 1.2);   // sits above the scroll-to-top button
  }
  function maxScroll() { return Math.max(1, document.documentElement.scrollHeight - innerHeight); }
  // footer stage: the heartbeat line above "Designed and built by Saabiq"
  var stageEl = null, sr = null;
  function stageRect() {
    if (reduced) return null;
    if (!stageEl) stageEl = document.getElementById("mo-end");
    if (!stageEl) return null;
    var r = stageEl.getBoundingClientRect();
    return (r.width > 120 && r.top > SIZE * 1.4 && r.top < innerHeight - 30) ? r : null;
  }
  function poseFor() { var m = maxScroll(); sr = stageRect(); return sr ? "stage" : scrollY < 40 ? "top" : scrollY > m - 40 ? "end" : "slide"; }
  function setPose(p) {
    if (p === pose) return;
    root.classList.remove("pose-" + pose); pose = p; root.classList.add("pose-" + p);
    rail.classList.toggle("on", p === "top");
    if (p === "stage") { landed = false; sp = 0.5; sdir = 1; jumpT = -1; }
    if (!reduced && p !== "stage") { pulse(p === "end" ? "hop" : "buzz", p === "end" ? 700 : 500); }
  }
  function targetY() { return pose === "top" ? minY : phone ? maxY : minY + Math.min(1, scrollY / maxScroll()) * (maxY - minY); }
  function apply() {
    root.style.transform = "translate3d(" + x.toFixed(1) + "px," + y.toFixed(1) + "px,0)";
    swing.style.transform = "rotate(" + ang.toFixed(2) + "deg)";
    if (pose === "top") {                                             // thread from the top of the screen to Volt's feet
      rail.style.left = (x + SIZE * 0.5 - 1) + "px"; rail.style.height = (y + SIZE * 1.2 * 0.1).toFixed(1) + "px";
    }
  }
  // ---------- stage: walk the footer line, hop over the heartbeat peaks, flip now and then ----------
  var landed = false, sp = 0.5, sdir = 1, jumpT = -1, jumpDur = 0.8, jumpH = 44, jumpFlip = 0, lastS = 0, nextTrick = 0;
  var PEAKS = [[0.215, 0.33], [0.53, 0.665]];        // where the polyline spikes (fractions of its width)
  function inPeak(q) { for (var i = 0; i < PEAKS.length; i++) if (q > PEAKS[i][0] - 0.02 && q < PEAKS[i][1] + 0.02) return true; return false; }
  function jump(flip, big) { jumpT = 0; jumpDur = big ? 0.95 : 0.8; jumpH = big ? 58 : 44; jumpFlip = flip ? (sdir > 0 ? 360 : -360) : 0; root.classList.add("air"); }
  function stageStep(now) {
    var dt = Math.min(0.05, lastS ? (now - lastS) / 1000 : 0.016); lastS = now;
    var w = sr.width, left = sr.left, lineY = sr.top + sr.height / 2;
    var feet = SIZE * 1.2 * 0.975;                   // feet sit on the line
    var px = left + sp * w - SIZE / 2, pyy = lineY - feet;
    if (!landed) {                                    // glide over from the wall, then land with a flip
      tx = px; ty = pyy;
      if (Math.abs(tx - x) < 6 && Math.abs(ty - y) < 6) { landed = true; jump(true, true); nextTrick = now + 2500; }
      return false;
    }
    var speed = (jumpT >= 0 ? 1.7 : 1) * 62 / w;      // fraction per second
    var nsp = sp + sdir * speed * dt;
    if (nsp > 0.97 || nsp < 0.03) { sdir = -sdir; nsp = Math.max(0.03, Math.min(0.97, nsp)); }
    if (jumpT < 0 && inPeak(nsp) && !inPeak(sp)) jump(Math.random() < 0.35, true);           // clear the spike
    else if (jumpT < 0 && now > nextTrick && !inPeak(nsp)) { jump(Math.random() < 0.6, false); nextTrick = now + 2600 + Math.random() * 3200; }
    sp = nsp;
    var off = 0, rot = 0;
    if (jumpT >= 0) {
      jumpT += dt / jumpDur;
      if (jumpT >= 1) { jumpT = -1; root.classList.remove("air"); pulse("land", 360); }
      else { off = Math.sin(jumpT * Math.PI) * jumpH; var e = jumpT < 0.5 ? 2 * jumpT * jumpT : 1 - Math.pow(-2 * jumpT + 2, 2) / 2; rot = jumpFlip * e; }
    }
    root.classList.toggle("face-l", sdir < 0);
    x = tx = left + sp * w - SIZE / 2; y = ty = pyy - off; ang = rot; av = 0;
    return true;
  }
  var calm = false, skipT = false;
  function tick(now) {
    if (pose === "stage" && sr) {
      if (stageStep(now || performance.now())) { root.classList.add("walking"); apply(); requestAnimationFrame(tick); return; }
    } else { root.classList.remove("walking", "air", "face-l"); lastS = 0; }
    if (calm && (skipT = !skipT)) { requestAnimationFrame(tick); return; }   // idle sway at half rate
    x += (tx - x) * 0.12; y += (ty - y) * 0.11;
    var vy = y - py0; py0 = y;
    var lim = pose === "top" ? 28 : pose === "slide" ? 7 : pose === "stage" ? 360 : 0;
    if (pose === "top") av += -0.05 * (ang - 4 * Math.sin((now || 0) / 650)) - 0.04 * av - vy * 0.12;   // gentle sway on the thread
    else av += -0.2 * ang - 0.3 * av;                                                                  // clinging: stays put on the wall
    ang += av; if (ang > lim) { ang = lim; av *= -0.4; } if (ang < -lim) { ang = -lim; av *= -0.4; }
    root.classList.toggle("moving", Math.abs(vy) > 0.5 && pose === "slide");
    var active = Math.abs(vy) > 0.5 || Math.abs(ang) > 0.25 || Math.abs(av) > 0.03 || Math.abs(tx - x) > 0.5;
    calm = !active;
    if (active || ((pose === "top" || pose === "stage") && !document.hidden)) settledSince = 0;
    else if (!settledSince) settledSince = Date.now();
    apply();
    if (settledSince && Date.now() - settledSince > 200) { looping = false; return; }
    requestAnimationFrame(tick);
  }
  function go() {
    setPose(poseFor());
    if (pose !== "stage") { ty = targetY(); tx = pose === "top" ? hangX() : wallX(); }
    if (!looping) { looping = true; requestAnimationFrame(tick); }
  }

  layout();
  if (!reduced) {
    if (window.__scroll) window.__scroll.add(function () { wake(); go(); }); else addEventListener("scroll", function () { wake(); go(); }, { passive: true });
    addEventListener("resize", function () { layout(); go(); });
  } else { root.classList.add("still"); }
  pose = ""; setPose(poseFor()); y = py0 = ty = targetY(); x = tx = pose === "top" ? hangX() : wallX(); apply();
  if (!reduced) { looping = true; requestAnimationFrame(tick); }

  // ---------- idle life: random cute moves, then a nap (hanging only) ----------
  if (!reduced) {
    var MOVES = [["wave", 1900], ["hop", 700], ["dance", 1600], ["look", 1600], ["buzz", 700], ["spin", 1200]];
    setInterval(function () {
      if (document.hidden || root.classList.contains("sleep")) return;
      var idle = Date.now() - lastActive;
      if (idle > 22000) { hide(); root.classList.add("sleep"); return; }
      if (idle > 4000 && Math.random() < 0.5) { var m = MOVES[Math.floor(Math.random() * MOVES.length)]; pulse(m[0], m[1]); }
    }, 3600);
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
      eyes.style.transform = "translate(" + ((dx / d) * k).toFixed(2) + "px," + ((dy / d) * k).toFixed(2) + "px)";
    });
  }, { passive: true });
})();
