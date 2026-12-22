/* Command palette: press Ctrl/Cmd+K (or "/") or use the nav button to jump anywhere or run an action. */
(function () {
  "use strict";
  var EMAIL = "saabiqua16offcl@gmail.com";
  function $(s, r) { return (r || document).querySelector(s); }

  var SECTIONS = [["about", "About"], ["skills", "Skills"], ["featured", "Featured project"], ["projects", "Projects"], ["experience", "Experience"], ["education", "Education"], ["leadership", "Leadership"], ["contact", "Contact"]];
  var ITEMS = [{ g: "Actions", t: "Run an instruction through the 3D pipeline", k: "3d cpu risc-v demo", fn: function () {
      var el = $("#featured"); if (el) el.scrollIntoView({ behavior: "smooth" });
      setTimeout(function () { var b = $("#rv3d-run"); if (b) b.click(); }, 900);
    } },
    { g: "Actions", t: "Download resume (PDF)", k: "cv", href: "assets/Saabiq_UA_Resume_VLSI.pdf", download: true },
    { g: "Actions", t: "Copy email address", k: "mail contact", fn: function () {
      try { navigator.clipboard.writeText(EMAIL); } catch (e) {}
      toast("Copied " + EMAIL);
    } },
    { g: "Links", t: "GitHub", k: "code repos", href: "https://github.com/Saabiq16", ext: true },
    { g: "Links", t: "LinkedIn", k: "profile", href: "https://www.linkedin.com/in/saabiq-ua", ext: true },
    { g: "Links", t: "RV32I core repository", k: "riscv github", href: "https://github.com/Saabiq16/RISC_V_CORE", ext: true }];
  SECTIONS.forEach(function (s) { if (document.getElementById(s[0])) ITEMS.unshift({ g: "Go to", t: s[1], k: s[0], fn: function () { document.getElementById(s[0]).scrollIntoView({ behavior: "smooth" }); } }); });
  // keep "Go to" in page order after the unshifts above
  ITEMS.sort(function (a, b) { return (a.g === "Go to" ? 0 : 1) - (b.g === "Go to" ? 0 : 1); });
  var goto = ITEMS.filter(function (i) { return i.g === "Go to"; }).reverse();
  ITEMS = goto.concat(ITEMS.filter(function (i) { return i.g !== "Go to"; }));

  var toastEl, toastT;
  function toast(msg) {
    if (!toastEl) { toastEl = document.createElement("div"); toastEl.className = "cp-toast mono"; toastEl.setAttribute("role", "status"); document.body.appendChild(toastEl); }
    toastEl.textContent = msg; toastEl.classList.add("on");
    clearTimeout(toastT); toastT = setTimeout(function () { toastEl.classList.remove("on"); }, 2400);
  }

  var overlay, input, list, opener, cur = 0, shown = [];
  function build() {
    overlay = document.createElement("div");
    overlay.className = "cp-overlay"; overlay.hidden = true;
    overlay.innerHTML =
      '<div class="cp-box" role="dialog" aria-modal="true" aria-label="Command palette">' +
      '<input class="cp-input mono" type="text" role="combobox" aria-expanded="true" aria-controls="cp-list" aria-autocomplete="list" placeholder="Jump to a section or run an action" autocomplete="off" spellcheck="false" />' +
      '<ul class="cp-list" id="cp-list" role="listbox"></ul>' +
      '<div class="cp-foot mono"><span>↑↓ move</span><span>Enter select</span><span>Esc close</span></div></div>';
    document.body.appendChild(overlay);
    input = $(".cp-input", overlay); list = $(".cp-list", overlay);
    input.addEventListener("input", render);
    overlay.addEventListener("mousedown", function (e) { if (e.target === overlay) close(); });
    overlay.addEventListener("keydown", function (e) {
      if (e.key === "Escape") { e.preventDefault(); close(); }
      else if (e.key === "ArrowDown") { e.preventDefault(); move(1); }
      else if (e.key === "ArrowUp") { e.preventDefault(); move(-1); }
      else if (e.key === "Enter") { e.preventDefault(); run(shown[cur]); }
      else if (e.key === "Tab") { e.preventDefault(); }       // focus stays in the input
    });
  }
  function render() {
    var q = input.value.trim().toLowerCase();
    shown = ITEMS.filter(function (i) { return !q || (i.t + " " + i.k + " " + i.g).toLowerCase().indexOf(q) >= 0; });
    cur = 0; list.innerHTML = ""; var lastG = "";
    shown.forEach(function (it, n) {
      if (it.g !== lastG) { lastG = it.g; var h = document.createElement("li"); h.className = "cp-group mono"; h.setAttribute("role", "presentation"); h.textContent = it.g; list.appendChild(h); }
      var li = document.createElement("li");
      li.id = "cp-opt-" + n; li.setAttribute("role", "option"); li.className = "cp-item"; li.textContent = it.t;
      li.addEventListener("mousemove", function () { cur = n; mark(); });
      li.addEventListener("click", function () { run(it); });
      list.appendChild(li);
    });
    if (!shown.length) { var e = document.createElement("li"); e.className = "cp-empty mono"; e.textContent = "No matches"; list.appendChild(e); }
    mark();
  }
  function mark() {
    var opts = list.querySelectorAll(".cp-item");
    opts.forEach(function (o, n) { o.setAttribute("aria-selected", n === cur ? "true" : "false"); });
    if (opts[cur]) { input.setAttribute("aria-activedescendant", opts[cur].id); opts[cur].scrollIntoView({ block: "nearest" }); }
  }
  function move(d) { if (!shown.length) return; cur = (cur + d + shown.length) % shown.length; mark(); }
  function run(it) {
    if (!it) return; close();
    if (it.href) { var a = document.createElement("a"); a.href = it.href; if (it.download) a.download = ""; if (it.ext) { a.target = "_blank"; a.rel = "noopener noreferrer"; } document.body.appendChild(a); a.click(); a.remove(); }
    else if (it.fn) setTimeout(it.fn, 60);
  }
  function open(from) {
    if (!overlay) build();
    opener = from || document.activeElement; overlay.hidden = false; document.documentElement.classList.add("cp-open");
    input.value = ""; render(); input.focus();
  }
  function close() {
    if (!overlay || overlay.hidden) return;
    overlay.hidden = true; document.documentElement.classList.remove("cp-open");
    if (opener && opener.focus) opener.focus();
  }

  document.addEventListener("keydown", function (e) {
    var t = e.target, typing = t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable);
    if ((e.key === "k" || e.key === "K") && (e.ctrlKey || e.metaKey)) { e.preventDefault(); overlay && !overlay.hidden ? close() : open(); }
    else if (e.key === "/" && !typing && !e.ctrlKey && !e.metaKey) { e.preventDefault(); open(); }
  });

  var nav = $(".nav-links");
  if (nav) {
    var li = document.createElement("li"), b = document.createElement("button");
    b.type = "button"; b.className = "cp-trigger mono"; b.setAttribute("aria-label", "Open command palette");
    b.innerHTML = 'Search <kbd>' + (/Mac|iPhone|iPad/.test(navigator.platform) ? "⌘K" : "Ctrl K") + "</kbd>";
    b.addEventListener("click", function () { open(b); });
    li.appendChild(b); nav.appendChild(li);
  }
})();
