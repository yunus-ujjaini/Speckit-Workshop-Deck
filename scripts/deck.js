/**
 * Infineon Deck Engine
 * Minimal, dependency-free presentation runtime with a step-based reveal system.
 */

(function () {
  "use strict";

  const stage = document.getElementById("stage");
  const slides = Array.from(document.querySelectorAll(".slide"));
  const progressFill = document.getElementById("progress-fill");
  const counterEl = document.getElementById("slide-counter");
  const sectionEl = document.getElementById("section-label");
  const helpEl = document.getElementById("help");

  let index = 0;
  let step = 0;
  let overview = false;

  /* ---------------------------------------------------------------------
   * Stage scaling — keeps the 1280x720 design surface crisp at any size
   * ------------------------------------------------------------------- */
  function scaleStage() {
    if (overview) {
      stage.style.transform = "";
      return;
    }
    const scale = Math.min(window.innerWidth / 1280, window.innerHeight / 720);
    stage.style.transform = "translate(-50%, -50%) scale(" + scale + ")";
  }

  /* ---------------------------------------------------------------------
   * Step helpers
   * ------------------------------------------------------------------- */
  function stepsOf(slide) {
    const nodes = Array.from(slide.querySelectorAll("[data-step]"));
    const groups = new Map();
    nodes.forEach((n) => {
      const key = parseInt(n.getAttribute("data-step"), 10) || 1;
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(n);
    });
    return Array.from(groups.keys()).sort((a, b) => a - b).map((k) => groups.get(k));
  }

  function applySteps(slide, upTo) {
    const groups = stepsOf(slide);
    groups.forEach((group, i) => {
      group.forEach((node) => {
        node.classList.toggle("on", i < upTo);
      });
    });
  }

  function maxSteps(slide) {
    return stepsOf(slide).length;
  }

  /* ---------------------------------------------------------------------
   * Rendering
   * ------------------------------------------------------------------- */
  function render(direction) {
    slides.forEach((s, i) => {
      s.classList.toggle("active", i === index);
      s.classList.toggle("reverse", i === index && direction === "back");
      if (i !== index) applySteps(s, 0);
    });

    const current = slides[index];
    applySteps(current, step);

    progressFill.style.width = ((index + 1) / slides.length) * 100 + "%";
    counterEl.textContent = index + 1 + " / " + slides.length;
    sectionEl.textContent = current.getAttribute("data-section") || "";
    window.location.hash = "s" + (index + 1);
  }

  function goTo(i, atEnd) {
    const target = Math.max(0, Math.min(slides.length - 1, i));
    const direction = target < index ? "back" : "fwd";
    index = target;
    step = atEnd ? maxSteps(slides[index]) : 0;
    render(direction);
  }

  function next() {
    const current = slides[index];
    if (step < maxSteps(current)) {
      step += 1;
      applySteps(current, step);
      return;
    }
    if (index < slides.length - 1) goTo(index + 1, false);
  }

  function prev() {
    if (step > 0) {
      step -= 1;
      applySteps(slides[index], step);
      return;
    }
    if (index > 0) goTo(index - 1, true);
  }

  /* ---------------------------------------------------------------------
   * Overview mode — slide index overlay
   * ------------------------------------------------------------------- */
  const ovList = document.getElementById("ov-list");
  const ovFilter = document.getElementById("ov-filter");

  function slideName(slide) {
    const source = slide.querySelector("h1, h2, h3, blockquote, .lead");
    const text = source ? source.textContent.trim().replace(/\s+/g, " ") : "Slide";
    return text.length > 74 ? text.slice(0, 74) + "\u2026" : text;
  }

  function buildOverview() {
    slides.forEach((slide, i) => {
      const item = document.createElement("button");
      item.className = "ov-item";
      item.dataset.index = String(i);
      item.innerHTML =
        '<span class="ov-num">' + String(i + 1).padStart(3, "0") + "</span>" +
        '<span class="ov-label"><span class="ov-name"></span><span class="ov-section"></span></span>';
      item.querySelector(".ov-name").textContent = slideName(slide);
      item.querySelector(".ov-section").textContent =
        slide.getAttribute("data-section") || "Title";
      item.addEventListener("click", () => {
        index = i;
        step = 0;
        setOverview(false);
      });
      ovList.appendChild(item);
    });
  }

  function markCurrent() {
    Array.from(ovList.children).forEach((el, i) => {
      el.classList.toggle("current", i === index);
    });
  }

  function setOverview(on) {
    overview = on;
    document.body.classList.toggle("overview", on);
    if (on) {
      markCurrent();
      ovFilter.value = "";
      applyFilter("");
      ovFilter.focus();
      const current = ovList.children[index];
      if (current) current.scrollIntoView({ block: "center" });
    } else {
      scaleStage();
      render("fwd");
    }
  }

  function applyFilter(term) {
    const q = term.trim().toLowerCase();
    Array.from(ovList.children).forEach((el) => {
      el.classList.toggle("hidden", q !== "" && !el.textContent.toLowerCase().includes(q));
    });
  }

  ovFilter.addEventListener("input", () => applyFilter(ovFilter.value));
  ovFilter.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      const first = Array.from(ovList.children).find((el) => !el.classList.contains("hidden"));
      if (first) first.click();
    }
    e.stopPropagation();
  });

  /* ---------------------------------------------------------------------
   * Input
   * ------------------------------------------------------------------- */
  document.addEventListener("keydown", (e) => {
    if (overview) {
      if (e.key === "Escape" || e.key === "o") {
        e.preventDefault();
        setOverview(false);
      }
      return;
    }

    if (e.key === "?" || (e.key === "h" && !e.ctrlKey)) {
      helpEl.classList.toggle("on");
      return;
    }
    if (helpEl.classList.contains("on") && e.key === "Escape") {
      helpEl.classList.remove("on");
      return;
    }

    switch (e.key) {
      case "ArrowRight":
      case "PageDown":
      case " ":
        e.preventDefault();
        next();
        break;
      case "ArrowLeft":
      case "PageUp":
        e.preventDefault();
        prev();
        break;
      case "ArrowDown":
        e.preventDefault();
        goTo(index + 1, false);
        break;
      case "ArrowUp":
        e.preventDefault();
        goTo(index - 1, false);
        break;
      case "Home":
        e.preventDefault();
        goTo(0, false);
        break;
      case "End":
        e.preventDefault();
        goTo(slides.length - 1, false);
        break;
      case "Escape":
      case "o":
        e.preventDefault();
        setOverview(true);
        break;
      case "f":
        if (document.fullscreenElement) document.exitFullscreen();
        else document.documentElement.requestFullscreen();
        break;
      default:
        break;
    }
  });

  let touchX = null;
  document.addEventListener("touchstart", (e) => { touchX = e.changedTouches[0].clientX; });
  document.addEventListener("touchend", (e) => {
    if (touchX === null) return;
    const dx = e.changedTouches[0].clientX - touchX;
    if (Math.abs(dx) > 60) (dx < 0 ? next() : prev());
    touchX = null;
  });

  window.addEventListener("resize", scaleStage);

  /* ---------------------------------------------------------------------
   * Ambient technical background — grid plus a slow structured wave
   * ------------------------------------------------------------------- */
  function background() {
    const canvas = document.getElementById("bg-canvas");
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let w = 0;
    let h = 0;
    let t = 0;

    function size() {
      const dpr = window.devicePixelRatio || 1;
      w = canvas.width = window.innerWidth * dpr;
      h = canvas.height = window.innerHeight * dpr;
      canvas.style.width = window.innerWidth + "px";
      canvas.style.height = window.innerHeight + "px";
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    size();
    window.addEventListener("resize", size);

    function frame() {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      ctx.clearRect(0, 0, vw, vh);
      ctx.fillStyle = "#f9f9f9";
      ctx.fillRect(0, 0, vw, vh);

      ctx.lineWidth = 1;
      ctx.strokeStyle = "rgba(238,237,237,0.85)";
      const g = 48;
      for (let x = 0; x <= vw; x += g) {
        ctx.beginPath();
        ctx.moveTo(x + 0.5, 0);
        ctx.lineTo(x + 0.5, vh);
        ctx.stroke();
      }
      for (let y = 0; y <= vh; y += g) {
        ctx.beginPath();
        ctx.moveTo(0, y + 0.5);
        ctx.lineTo(vw, y + 0.5);
        ctx.stroke();
      }

      ctx.lineWidth = 1.5;
      for (let k = 0; k < 2; k++) {
        ctx.strokeStyle = k === 0 ? "rgba(0,103,93,0.07)" : "rgba(0,103,93,0.04)";
        ctx.beginPath();
        for (let x = 0; x <= vw; x += 6) {
          const y =
            vh * (k === 0 ? 0.82 : 0.18) +
            Math.sin(x * 0.0032 + t + k) * 26 +
            Math.cos(x * 0.0071 - t * 0.6) * 12;
          x === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
        }
        ctx.stroke();
      }

      if (!reduced) t += 0.006;
      requestAnimationFrame(frame);
    }
    frame();
  }

  /* ---------------------------------------------------------------------
   * Boot
   * ------------------------------------------------------------------- */
  const hash = parseInt((window.location.hash || "").replace("#s", ""), 10);
  if (hash && hash >= 1 && hash <= slides.length) index = hash - 1;

  buildOverview();
  background();
  scaleStage();
  render("fwd");
})();
