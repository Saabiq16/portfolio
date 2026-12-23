/* ============================================================
   main.js — Saabiq U A portfolio
   All data arrays are at the top. Add projects/roles here
   without touching index.html.
   ============================================================ */

// ============================================================
// DATA — edit this section to add or update content
// ============================================================

const PROJECTS = [
  {
    id: "async-fifo",
    title: "Asynchronous FIFO Tapeout",
    period: "Jan 2025 – Sep 2025",
    tags: ["Verilog", "CDC", "OpenLane", "SKY130A"],
    // PLACEHOLDER: Replace null with a relative path to a screenshot
    // Final GDS layout from the repo (docs/gds_layout.png), saved as assets/async-fifo-gds.webp
    image: "assets/async-fifo-gds.webp",
    // Same layout recoloured for the dark page; the lightbox shows the original
    cover: "assets/async-fifo-gds-dark.webp",
    stat: ["2.65 ns", "critical path"],
    wave: { cover: "assets/async-fifo-wave-dark.webp", image: "assets/async-fifo-wave.webp", caption: "Simulation trace with independent write and read clocks. Select it to see the full run." },
    imageLabel: "Layout / waveform screenshot to be added",
    summary:
      "Parameterized async FIFO with Gray-code CDC, verified end-to-end and submitted to the Tiny Tapeout Sky25A Shuttle.",
    highlights: ["Two-stage synchronizers on both pointers", "0 DRC / LVS / antenna violations"],
    excerpt:
      "Parameterized asynchronous FIFO with Gray-coded read/write pointers and two-stage synchronizers for clock-domain crossing, submitted to the Tiny Tapeout Sky25A Shuttle as part of the CEG Fabless Initiative.",
    detail: [
      "Designed a parameterized asynchronous FIFO using Gray-coded read and write pointers with two-stage synchronizers for safe clock-domain crossing (CDC).",
      "Wrote Verilog RTL and testbenches covering full/empty flag detection, read/write operations, reset behavior, and CDC corner cases.",
      "Completed the full RTL-to-GDSII flow using OpenLane on the SKY130A 130 nm PDK: synthesis, floorplanning, placement, routing, physical verification (DRC and LVS), and final GDSII generation.",
      "Submitted to the Tiny Tapeout Sky25A Shuttle as part of the CEG Fabless Initiative, Anna University.",
    ],
    link: "https://github.com/Saabiq16/async-fifo",
    shuttle: "Tiny Tapeout Sky25A · CEG Fabless Initiative",
  },
  {
    id: "booth-multiplier",
    title: "Radix-4 Modified Booth Multiplier with Carry Lookahead Adder",
    period: "Jan 2026 – Apr 2026",
    tags: ["Verilog", "Vivado", "Yosys", "OpenLane", "SKY130A"],
    // PLACEHOLDER: Replace null with a relative path to a screenshot
    // Final GDS layout from the repo (docs_new/final_gds.png), saved as assets/booth-gds.webp
    image: "assets/booth-gds.webp",
    // Same layout recoloured for the dark page; the lightbox shows the original
    cover: "assets/booth-gds-dark.webp",
    stat: ["6.76 ns", "post-route delay"],
    imageLabel: "Layout / waveform screenshot to be added",
    summary:
      "8-bit signed Booth multiplier with 16-bit CLA, taken from RTL to GDSII on SKY130A.",
    highlights: ["70% core utilization", "0 DRC / LVS errors"],
    excerpt:
      "8-bit signed multiplier using radix-4 Modified Booth encoding, carry-save partial-product reduction, and a 16-bit carry lookahead adder. Implemented in Verilog with RTL synthesis, timing analysis, and full RTL-to-GDSII flow.",
    detail: [
      "Designed an 8-bit signed multiplier using radix-4 Modified Booth partial-product generation, carry-save adder (CSA) reduction tree, and a 16-bit carry lookahead adder for the final addition.",
      "Performed RTL synthesis and timing analysis in Vivado, reviewing resource utilization and the critical path.",
      "Completed the RTL-to-GDSII physical implementation using OpenLane on the SKY130A 130 nm PDK at 70% target core utilization. Post-route combinational path delay: 6.76 ns. Zero DRC and LVS errors.",
    ],
    link: "https://github.com/Saabiq16/radix4-booth-multiplier-cla",
  },
];

const EXPERIENCE = [
  {
    period: "May 2025 – Aug 2025",
    role: "RISC-V Design Intern",
    lab: "CEG Fabless, Anna University",
    org: "In collaboration with Vyoma Systems and SHAKTI Processor Group, IIT Madras",
    bullets: [
      "Worked with RISC-V architecture and ISA, writing and testing assembly programs for arithmetic, control-flow, and memory operations using the UptickPro simulation framework.",
      "Implemented L1 I-Cache and D-Cache replacement-policy RTL using FIFO and LFU policies and verified the implementations against SHAKTI processor benchmarks.",
      "Analyzed processor and cache behavior through simulation and debugging, identifying performance-relevant behavioral differences between replacement policies.",
    ],
  },
];

const LEADERSHIP = [
  {
    role: "Head of Coverage",
    org: "PIXELS, CEG",
    period: "Jul 2026 – Present",
  },
  {
    role: "Head of Editing",
    org: "PIXELS, CEG",
    period: "Jul 2025 – Jul 2026",
  },
  {
    role: "Junior Head of Editing",
    org: "PIXELS, CEG",
    period: "May 2024 – Jul 2025",
  },
  {
    role: "Webmaster",
    org: "IEEE EDS, CEG",
    period: "Mar 2025 – Dec 2025",
  },
  {
    role: "Department Representative",
    org: "DECE, CEG",
    period: "Aug 2025 – Jul 2026",
  },
];

const PIPELINE_STAGES = [
  {
    id: "IF",
    label: "IF",
    desc: "Instruction Fetch: reads the next instruction from instruction memory using the program counter.",
  },
  {
    id: "ID",
    label: "ID",
    desc: "Instruction Decode: decodes opcode and funct fields, reads source registers, generates immediate values.",
  },
  {
    id: "EX",
    label: "EX",
    desc: "Execute: ALU computes results; the Booth–Wallace multiplier handles MUL, MULH, MULHSU and MULHU; branches are resolved and the pipeline flushed when needed.",
  },
  {
    id: "MEM",
    label: "MEM",
    desc: "Memory Access: load and store instructions read from or write to data memory.",
  },
  {
    id: "WB",
    label: "WB",
    desc: "Write Back: results from the ALU, multiplier, or data memory are written back to the destination register.",
  },
];

// ============================================================
// UTILITIES
// ============================================================

/**
 * Returns an element by selector, throws if not found.
 * @param {string} sel
 * @param {Element} [root=document]
 */
function q(sel, root = document) {
  return root.querySelector(sel);
}

function qAll(sel, root = document) {
  return Array.from(root.querySelectorAll(sel));
}

function el(tag, attrs = {}, ...children) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === "class") e.className = v;
    else if (k.startsWith("data-")) e.dataset[k.slice(5)] = v;
    else e.setAttribute(k, v);
  }
  for (const c of children) {
    if (typeof c === "string") e.insertAdjacentHTML("beforeend", c);
    else if (c) e.append(c);
  }
  return e;
}

// ============================================================
// NAV — highlight active section & mobile menu
// ============================================================

function initNav() {
  const toggle = q(".nav-toggle");
  const navLinks = q(".nav-links");

  toggle?.addEventListener("click", () => {
    const open = toggle.classList.toggle("open");
    navLinks.classList.toggle("open", open);
    toggle.setAttribute("aria-expanded", String(open));
  });

  // Close on link click
  qAll(".nav-links a").forEach((a) => {
    a.addEventListener("click", () => {
      toggle?.classList.remove("open");
      navLinks?.classList.remove("open");
      toggle?.setAttribute("aria-expanded", "false");
    });
  });

  // Active section highlighting via IntersectionObserver
  const sections = qAll("section[id]");
  const navAnchors = qAll(".nav-links a");

  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          navAnchors.forEach((a) => {
            a.classList.toggle(
              "active",
              a.getAttribute("href") === "#" + entry.target.id
            );
          });
        }
      });
    },
    { rootMargin: "-40% 0px -55% 0px", threshold: 0 }
  );

  sections.forEach((s) => io.observe(s));
}

// ============================================================
// CURSOR GLOW
// ============================================================

function initCursorGlow() {
  // Enable it only when (hover: hover) and (pointer: fine) match
  if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;

  const glow = q("#cursor-glow");
  if (!glow) return;

  let mouseX = -500;
  let mouseY = -500;
  let currentX = -500;
  let currentY = -500;
  let isMoving = false;

  document.addEventListener("mousemove", (e) => {
    mouseX = e.clientX;
    mouseY = e.clientY;
    glow.style.opacity = "1";

    if (!isMoving) {
      isMoving = true;
      requestAnimationFrame(render);
    }
  });

  document.addEventListener("mouseleave", () => {
    glow.style.opacity = "0";
  });

  // Smooth easing with requestAnimationFrame
  function render() {
    currentX += (mouseX - currentX) * 0.15;
    currentY += (mouseY - currentY) * 0.15;

    glow.style.transform = `translate3d(${currentX}px, ${currentY}px, 0) translate(-50%, -50%)`;

    if (Math.abs(mouseX - currentX) > 0.1 || Math.abs(mouseY - currentY) > 0.1) {
      requestAnimationFrame(render);
    } else {
      isMoving = false;
    }
  }
}

// ============================================================
// HERO CANVAS — circuit trace grid
// ============================================================

function initHeroCanvas() {
  const canvas = q("#hero-canvas");
  if (!canvas) return;

  const ctx = canvas.getContext("2d");
  const BLUE = "#1E6BFF";
  const GRID = 40;

  function resize() {
    canvas.width = canvas.offsetWidth;
    canvas.height = canvas.offsetHeight;
    draw();
  }

  function draw() {
    const W = canvas.width;
    const H = canvas.height;
    ctx.clearRect(0, 0, W, H);

    // Grid dots
    ctx.fillStyle = "rgba(30,107,255,0.25)";
    for (let x = 0; x <= W; x += GRID) {
      for (let y = 0; y <= H; y += GRID) {
        ctx.beginPath();
        ctx.arc(x, y, 1.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Horizontal traces (random subset)
    ctx.strokeStyle = "rgba(30,107,255,0.18)";
    ctx.lineWidth = 1;
    const rng = seededRNG(42);

    for (let y = GRID; y < H; y += GRID) {
      let x = 0;
      while (x < W) {
        const len = (Math.floor(rng() * 6) + 1) * GRID;
        if (rng() > 0.45) {
          ctx.beginPath();
          ctx.moveTo(x, y);
          ctx.lineTo(Math.min(x + len, W), y);
          ctx.stroke();
        }
        x += len;
      }
    }

    // Vertical traces (random subset)
    for (let x = GRID; x < W; x += GRID) {
      let y = 0;
      while (y < H) {
        const len = (Math.floor(rng() * 4) + 1) * GRID;
        if (rng() > 0.6) {
          ctx.beginPath();
          ctx.moveTo(x, y);
          ctx.lineTo(x, Math.min(y + len, H));
          ctx.stroke();
        }
        y += len;
      }
    }

    // Glow vias
    ctx.fillStyle = BLUE;
    const glowPoints = [
      [3 * GRID, 4 * GRID],
      [8 * GRID, 2 * GRID],
      [14 * GRID, 5 * GRID],
      [6 * GRID, 7 * GRID],
      [11 * GRID, 3 * GRID],
    ];
    glowPoints.forEach(([gx, gy]) => {
      if (gx < W && gy < H) {
        const grad = ctx.createRadialGradient(gx, gy, 0, gx, gy, 30);
        grad.addColorStop(0, "rgba(30,107,255,0.5)");
        grad.addColorStop(1, "rgba(30,107,255,0)");
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(gx, gy, 30, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = BLUE;
        ctx.beginPath();
        ctx.arc(gx, gy, 3, 0, Math.PI * 2);
        ctx.fill();
      }
    });
  }

  // Simple seeded PRNG for deterministic layout
  function seededRNG(seed) {
    let s = seed;
    return function () {
      s = (s * 1664525 + 1013904223) & 0xffffffff;
      return (s >>> 0) / 0xffffffff;
    };
  }

  resize();
  window.addEventListener("resize", resize);
}

// ============================================================
// TYPEWRITER
// ============================================================

function initTypewriter() {
  const el2 = q("#typewriter");
  if (!el2) return;

  const text = "VLSI and ASIC design  |  RTL  |  Computer architecture";
  let i = 0;

  function type() {
    if (i <= text.length) {
      el2.textContent = text.slice(0, i);
      i++;
      setTimeout(type, i === 1 ? 400 : 38);
    }
  }

  // Delay start until after page paint
  setTimeout(type, 800);
}

// ============================================================
// SCROLL REVEAL / FADE-IN
// ============================================================

function initScrollFade() {
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // If prefers-reduced-motion is set, reveal everything immediately
  if (reducedMotion) {
    qAll(".reveal, .fade-in").forEach((el) => el.classList.add("visible"));
    return;
  }

  // Content is visible by default. Hide elements for reveal animation only after JS adds "js" class to <html>
  document.documentElement.classList.add("js");

  const items = qAll(".reveal, .fade-in");
  if (!items.length) return;

  // Fallback timer (~1.5s): reveals everything if the observer has not fired
  setTimeout(() => {
    items.forEach((el) => el.classList.add("visible"));
  }, 1500);

  if (!("IntersectionObserver" in window)) {
    items.forEach((el) => el.classList.add("visible"));
    return;
  }

  // Use threshold 0.01 so elements reveal as soon as 1% enters viewport
  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("visible");
          io.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.01 }
  );

  items.forEach((item) => io.observe(item));
}

// ============================================================
// PIPELINE SVG (featured project)
// ============================================================

function initPipeline() {
  const svg = q("#pipeline-svg");
  const tooltip = q("#pipeline-tooltip");
  if (!svg || !tooltip) return;

  const NS = "http://www.w3.org/2000/svg";
  const W = 700;
  const H = 110;
  const stageW = 90;
  const stageH = 54;
  const regW = 24;
  const regH = 36;
  const stageY = (H - stageH) / 2;
  const regY = (H - regH) / 2;

  // Total width: 5 stages + 4 registers + arrows between
  // Layout: arrow→stage→reg→arrow→stage→...
  const arrowLen = 16;
  const gap = 2;
  const totalW =
    5 * stageW + 4 * regW + 4 * (2 * arrowLen + 2 * gap) + 2 * arrowLen;

  svg.setAttribute("viewBox", `0 0 ${totalW} ${H}`);

  // Arrow marker
  const defs = document.createElementNS(NS, "defs");
  const marker = document.createElementNS(NS, "marker");
  marker.setAttribute("id", "arr");
  marker.setAttribute("markerWidth", "6");
  marker.setAttribute("markerHeight", "6");
  marker.setAttribute("refX", "5");
  marker.setAttribute("refY", "3");
  marker.setAttribute("orient", "auto");
  const poly = document.createElementNS(NS, "polygon");
  poly.setAttribute("points", "0 0, 6 3, 0 6");
  poly.setAttribute("fill", "#1E6BFF");
  marker.append(poly);
  defs.append(marker);
  svg.append(defs);

  const REGISTER_LABELS = ["IF/ID", "ID/EX", "EX/MEM", "MEM/WB"];

  let cursor = arrowLen; // start after first arrow

  PIPELINE_STAGES.forEach((stage, idx) => {
    // Draw stage block
    const g = document.createElementNS(NS, "g");
    g.classList.add("pipe-stage");
    g.setAttribute("tabindex", "0");
    g.setAttribute("role", "button");
    g.setAttribute("aria-label", stage.id + " stage");

    const rect = document.createElementNS(NS, "rect");
    rect.setAttribute("x", cursor);
    rect.setAttribute("y", stageY);
    rect.setAttribute("width", stageW);
    rect.setAttribute("height", stageH);
    rect.setAttribute("rx", "4");

    const text2 = document.createElementNS(NS, "text");
    text2.setAttribute("x", cursor + stageW / 2);
    text2.setAttribute("y", stageY + stageH / 2 + 5);
    text2.setAttribute("text-anchor", "middle");
    text2.textContent = stage.label;

    g.append(rect, text2);

    function showDesc() {
      qAll(".pipe-stage").forEach((s) => s.classList.remove("active"));
      g.classList.add("active");
      tooltip.textContent = stage.desc;
    }

    g.addEventListener("mouseenter", showDesc);
    g.addEventListener("focus", showDesc);
    g.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") showDesc();
    });

    svg.append(g);
    cursor += stageW;

    if (idx < 4) {
      // Arrow stage→reg
      const arrLine1 = document.createElementNS(NS, "line");
      arrLine1.setAttribute("x1", cursor);
      arrLine1.setAttribute("y1", H / 2);
      arrLine1.setAttribute("x2", cursor + arrowLen - 2);
      arrLine1.setAttribute("y2", H / 2);
      arrLine1.classList.add("pipe-arrow");
      svg.append(arrLine1);
      cursor += arrowLen;

      // Register
      const rg = document.createElementNS(NS, "g");
      rg.classList.add("pipe-reg");
      const rRect = document.createElementNS(NS, "rect");
      rRect.setAttribute("x", cursor);
      rRect.setAttribute("y", regY);
      rRect.setAttribute("width", regW);
      rRect.setAttribute("height", regH);
      rRect.setAttribute("rx", "2");
      const rText = document.createElementNS(NS, "text");
      rText.setAttribute("x", cursor + regW / 2);
      rText.setAttribute("y", regY + regH / 2 + 3);
      rText.setAttribute("text-anchor", "middle");
      rText.setAttribute(
        "style",
        "fill:#8A92A6;font-family:JetBrains Mono,monospace;font-size:8px"
      );
      // Rotate label
      rText.setAttribute(
        "transform",
        `rotate(-90, ${cursor + regW / 2}, ${regY + regH / 2})`
      );
      rText.textContent = REGISTER_LABELS[idx];
      rg.append(rRect, rText);
      svg.append(rg);
      cursor += regW;

      // Arrow reg→next stage
      const arrLine2 = document.createElementNS(NS, "line");
      arrLine2.setAttribute("x1", cursor);
      arrLine2.setAttribute("y1", H / 2);
      arrLine2.setAttribute("x2", cursor + arrowLen - 2);
      arrLine2.setAttribute("y2", H / 2);
      arrLine2.classList.add("pipe-arrow");
      svg.append(arrLine2);
      cursor += arrowLen;
    }
  });
}

// ============================================================
// PROJECTS — render cards and modals
// ============================================================

function renderProjects() {
  const grid = q("#projects-grid");
  if (!grid) return;

  PROJECTS.forEach((proj) => {
    const card = el("article", { class: "project-card reveal fade-in" }, buildProjectCard(proj));

    card.querySelectorAll(".project-shot").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        openLightbox(btn.dataset.full, proj.title + " screenshot", btn);
      });
    });
    // If the screenshot file is missing, fall back to the placeholder instead of a broken image
    const photo = card.querySelector("img.project-img");
    photo?.addEventListener("error", () => {
      photo.closest(".project-img-slot").outerHTML = placeholderHTML(proj);
    });

    // The button is the accessible control; clicking anywhere else on the card is a shortcut
    const details = card.querySelector(".project-view-link");
    card.addEventListener("click", (e) => { if (!e.target.closest("a")) openModal(proj, details); });

    grid.append(card);
  });
}

function placeholderHTML(proj) {
  // Styled placeholder: dark panel + faint grid + initials + label
  const initials = proj.title
    .split(" ")
    .filter((w) => /^[A-Z0-9]/.test(w))
    .slice(0, 3)
    .map((w) => w[0])
    .join("");
  return `
      <div class="project-img-slot" role="img" aria-label="${proj.imageLabel}">
        <span class="proj-initials" aria-hidden="true">${initials}</span>
        <span class="proj-placeholder-label" aria-hidden="true">Layout / waveform screenshot to be added</span>
      </div>`;
}

function buildProjectCard(proj) {
  const imgArea = proj.image
    ? `
      <button type="button" class="project-img-slot project-img-slot--photo project-shot" data-full="${proj.image}" aria-label="Enlarge chip layout: ${proj.title}">
        <img src="${proj.cover || proj.image}" alt="" class="project-img" loading="lazy" />
      </button>`
    : placeholderHTML(proj);

  const stat = proj.stat ? `<p class="project-stat"><b>${proj.stat[0]}</b> ${proj.stat[1]}</p>` : "";
  const facts = (proj.highlights || []).map((h) => `<li>${h}</li>`).join("");
  const tags = proj.tags.map((t) => `<span class="tag">${t}</span>`).join("");
  const wave = proj.wave
    ? `
    <figure class="project-wave">
      <button type="button" class="project-shot" data-full="${proj.wave.image}" aria-label="Enlarge simulation waveform: ${proj.title}">
        <img src="${proj.wave.cover}" alt="" loading="lazy" width="1231" height="238" />
      </button>
      <figcaption>${proj.wave.caption}</figcaption>
    </figure>`
    : "";

  return `
    ${imgArea}
    <div class="project-body">
      <h3 class="project-title">${proj.title}</h3>
      <p class="project-meta mono">${proj.period}${proj.shuttle ? "<br>" + proj.shuttle : ""}</p>
      ${stat}
      <p class="project-summary">${proj.summary}</p>
      ${facts ? `<ul class="project-facts">${facts}</ul>` : ""}
      <div class="tags">${tags}</div>
      <div class="project-links">
        <button type="button" class="project-view-link">View details</button>
        <a href="${proj.link}" target="_blank" rel="noopener noreferrer" aria-label="${proj.title} on GitHub (opens in new tab)">GitHub</a>
      </div>
    </div>
    ${wave}
  `;
}

// ============================================================
// MODALS
// ============================================================

const overlay = q("#modal-overlay");
const modalBox = q("#modal-box");

let modalTrigger = null;

function openModal(proj, trigger) {
  if (!overlay || !modalBox) return;

  modalTrigger = trigger || null;

  const detailHTML = proj.detail
    .map((d) => `<p>${d}</p>`)
    .join("");
  const imgBtn = proj.image
    ? `<button type="button" class="modal-img-btn" aria-label="Enlarge image: ${proj.title}">
         <img src="${proj.cover || proj.image}" alt="${proj.title} layout" loading="lazy" />
       </button>`
    : "";
  const tags = proj.tags
    .map((t) => `<span class="tag">${t}</span>`)
    .join("");

  modalBox.innerHTML = `
    <button class="modal-close" aria-label="Close modal">&times;</button>
    ${imgBtn}
    <p class="modal-meta">${proj.period}${proj.shuttle ? " · " + proj.shuttle : ""}</p>
    <h3 class="modal-title">${proj.title}</h3>
    <div class="tags" style="margin-bottom:1.2rem">${tags}</div>
    <div class="modal-body">${detailHTML}</div>
    <a class="modal-link" href="${proj.link}" target="_blank" rel="noopener noreferrer">
      View on GitHub
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>
    </a>
  `;

  q(".modal-close", modalBox).addEventListener("click", closeModal);

  const modalImgBtn = q(".modal-img-btn", modalBox);
  if (modalImgBtn) {
    modalImgBtn.addEventListener("click", () =>
      openLightbox(proj.image, proj.title + " screenshot", modalImgBtn)
    );
    q("img", modalImgBtn)?.addEventListener("error", () => modalImgBtn.remove());
  }

  overlay.classList.add("open");
  document.body.style.overflow = "hidden";
  q(".modal-close", modalBox).focus();
}

function closeModal() {
  if (!overlay?.classList.contains("open")) return;
  overlay.classList.remove("open");
  document.body.style.overflow = "";
  modalTrigger?.focus({ preventScroll: true });
}

function initModals() {
  overlay?.addEventListener("click", (e) => {
    if (e.target === overlay) closeModal();
  });

  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape") return;
    if (isLightboxOpen()) closeLightbox();
    else closeModal();
  });
}

// ============================================================
// EXPERIENCE — render timeline
// ============================================================

function renderExperience() {
  const timeline = q("#timeline");
  if (!timeline) return;

  EXPERIENCE.forEach((exp) => {
    const bullets = exp.bullets
      .map((b) => `<li>${b}</li>`)
      .join("");

    const entry = el(
      "div",
      { class: "timeline-entry reveal fade-in" },
      `<div class="timeline-head">
         <h3 class="timeline-role">${exp.role}</h3>
         <p class="timeline-lab">${exp.lab}</p>
         <p class="timeline-org muted">${exp.org}</p>
         <p class="timeline-period mono">${exp.period}</p>
       </div>
       <ul class="timeline-bullets">${bullets}</ul>`
    );

    timeline.append(entry);
  });
}

// ============================================================
// LEADERSHIP — render list
// ============================================================

function renderLeadership() {
  const list = q("#leadership-list");
  if (!list) return;

  // One card per organisation, so a run of roles reads as a progression
  const orgs = [...new Set(LEADERSHIP.map((item) => item.org))];
  orgs.forEach((org) => {
    const roles = LEADERSHIP.filter((item) => item.org === org)
      .map((item) => `<li><span class="leadership-role">${item.role}</span><span class="leadership-period mono">${item.period}</span></li>`)
      .join("");
    list.append(el(
      "div",
      { class: "leadership-item reveal fade-in" },
      `<h3 class="leadership-org">${org}</h3><ul class="leadership-roles">${roles}</ul>`
    ));
  });
}

// ============================================================
// ABOUT — conditional photo
// ============================================================

function initAboutPhoto() {
  // PLACEHOLDER: The photo is loaded from assets/photo.jpeg
  // If the file does not exist on the server, this block hides itself cleanly.
  const img = q("#about-photo");
  if (!img) return;

  img.addEventListener("error", () => {
    const wrap = q(".about-photo-wrap");
    if (wrap) wrap.style.display = "none";
    // Expand text column to fill space
    const grid = q(".about-grid");
    if (grid) grid.style.gridTemplateColumns = "1fr";
  });
}

// ============================================================
// HERO LAYOUT IMAGE / SVG FALLBACK
// ============================================================

function initHeroLayout() {
  const frame = q("#hero-layout-frame");
  const fallback = q("#hero-layout-fallback");
  if (!frame || !fallback) return;

 
}

// ============================================================
// LIGHTBOX: enlarged project images
// ============================================================

let lightboxTrigger = null;

function isLightboxOpen() {
  const box = q("#lightbox");
  return !!box && box.classList.contains("open");
}

function openLightbox(src, alt, trigger) {
  const box = q("#lightbox");
  const img = q("#lightbox-img");
  const cap = q("#lightbox-caption");
  if (!box || !img || !src) return;

  lightboxTrigger = trigger || document.activeElement;
  img.src = src;
  img.alt = alt || "";
  if (cap) cap.textContent = alt || "";
  box.classList.add("open");
  box.setAttribute("aria-hidden", "false");
  q(".lightbox-close", box)?.focus();
}

function closeLightbox() {
  const box = q("#lightbox");
  if (!box || !box.classList.contains("open")) return;
  box.classList.remove("open");
  box.setAttribute("aria-hidden", "true");

  // Return focus to whatever opened the lightbox
  const trigger = lightboxTrigger;
  lightboxTrigger = null;
  if (trigger && document.contains(trigger) && typeof trigger.focus === "function") {
    trigger.focus();
  }
}

function initLightbox() {
  const box = q("#lightbox");
  if (!box) return;

  box.addEventListener("click", (e) => {
    if (e.target === box || e.target.closest(".lightbox-close")) closeLightbox();
  });

  // Keep keyboard focus inside the lightbox (the close button is its only control)
  box.addEventListener("keydown", (e) => {
    if (e.key === "Tab") {
      e.preventDefault();
      q(".lightbox-close", box)?.focus();
    }
  });
}

// ============================================================
// BACK TO TOP
// ============================================================

function initBackToTop() {
  const btn = q("#back-to-top");
  if (!btn) return;

  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let ticking = false;

  function update() {
    btn.classList.toggle("show", window.scrollY > 600);
    ticking = false;
  }

  window.addEventListener(
    "scroll",
    () => {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(update);
      }
    },
    { passive: true }
  );

  btn.addEventListener("click", () => {
    window.scrollTo({ top: 0, behavior: reduced ? "auto" : "smooth" });
    // The button hides once we reach the top, so move focus somewhere visible
    q(".nav-logo")?.focus({ preventScroll: true });
  });

  update();
}

// ============================================================
// BOOT
// ============================================================

document.addEventListener("DOMContentLoaded", () => {
  // 1. Render all dynamic content first (projects, experience, leadership)
  renderProjects();
  renderExperience();
  renderLeadership();

  // 2. Initialize interactive UI components
  initNav();
  initCursorGlow();
  initHeroCanvas();
  initHeroLayout();
  initTypewriter();
  initPipeline();
  initModals();
  initLightbox();
  initBackToTop();
  initAboutPhoto();

  // 3. Attach observer to every .reveal / .fade-in element, including dynamically added ones
  initScrollFade();
});