/* Branding carousel ("Beyond the screen").
   The cards sit on the inside of a cylinder whose centre is the viewer: the
   stage has perspective R, the ring is pushed forward by R, and each card is
   rotated by its angle and pushed back by R. So the centre card shows at its
   real size and the others curve away. With 7+ cards the list loops.
   Drag (mouse or touch), trackpad side-scroll, arrow keys and the buttons all
   move it; clicking a side card brings it to the centre; clicking the centre
   card opens the project. Styles: .bc in styles.css. */
(() => {
  const root = document.querySelector("[data-bc]");
  if (!root) return;

  const stage = root.querySelector(".bc-stage");
  const all = [...root.querySelectorAll(".bc-card")];
  const cap = root.querySelector(".bc-cap");
  const capTitle = cap.querySelector("b");
  const capSub = cap.querySelector("span");
  const count = root.querySelector(".bc-count");
  const bgs = [...root.querySelectorAll(".bc-bg i")];
  const tabs = [...root.querySelectorAll(".bc-tabs button")];
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

  let cards = all.slice();
  let pos = 0;          // current position, in cards (fractional while moving)
  let target = 0;       // where it is easing to
  let active = -1;
  let R = 1400, CW = 360, GAP = 26, theta = 0.27;
  let raf = 0, drag = null, moved = false, wheelTimer = 0, bgSide = 0, capTimer = 0;

  const wrap = (v, n) => ((v % n) + n) % n;
  const loops = () => cards.length >= 7;
  const pad = (n) => String(n).padStart(2, "0");
  const step = () => CW + GAP;

  function relOf(i, p) {
    let d = i - p;
    if (loops()) { const n = cards.length; d = wrap(d + n / 2, n) - n / 2; }
    return d;
  }

  function measure() {
    const w = stage.clientWidth || window.innerWidth;
    if (w < 640) {
      CW = Math.round(Math.min(w * 0.74, 320));
      R = Math.round(w * 1.45);
    } else {
      CW = Math.round(Math.min(Math.max(w * 0.25, 260), 420));
      R = Math.round(Math.max(w, 960) * 1.02);
    }
    GAP = Math.round(CW * 0.07);
    theta = step() / R;
    root.style.setProperty("--cw", CW + "px");
    root.style.setProperty("--ch", Math.round(CW * 0.63) + "px");
    root.style.setProperty("--r", R + "px");
    render();
  }

  function render() {
    const n = cards.length;
    for (let i = 0; i < n; i++) {
      const c = cards[i];
      const d = relOf(i, pos);
      const a = d * theta;
      if (Math.abs(a) > 1.1) { c.style.visibility = "hidden"; continue; }
      c.style.visibility = "";
      c.style.transform = `rotateY(${(-a).toFixed(4)}rad) translateZ(${-R}px)`;
      c.style.setProperty("--lit", Math.max(0.42, 1 - Math.abs(d) * 0.3).toFixed(3));
    }
    if (!n) return;
    const idx = loops() ? wrap(Math.round(pos), n) : Math.min(n - 1, Math.max(0, Math.round(pos)));
    if (idx !== active) setActive(idx);
  }

  function setActive(idx) {
    active = idx;
    cards.forEach((c, i) => {
      const on = i === idx;
      c.classList.toggle("is-active", on);
      if (on) { c.setAttribute("aria-current", "true"); c.dataset.cursor = "Open"; }
      else { c.removeAttribute("aria-current"); delete c.dataset.cursor; }
    });
    const c = cards[idx];
    clearTimeout(capTimer);
    cap.classList.add("swap");
    capTimer = setTimeout(() => {
      capTitle.innerHTML = c.dataset.title;
      capSub.innerHTML = c.dataset.sub;
      cap.classList.remove("swap");
    }, reduce ? 0 : 160);
    count.textContent = `${pad(idx + 1)} / ${pad(cards.length)}`;
    const img = c.querySelector("img");
    const src = img.currentSrc || img.src;
    bgSide = 1 - bgSide;
    bgs[bgSide].style.backgroundImage = `url("${src}")`;
    bgs[bgSide].classList.add("on");
    bgs[1 - bgSide].classList.remove("on");
  }

  function tick() {
    raf = 0;
    if (drag) return;
    const diff = target - pos;
    if (Math.abs(diff) < 0.0005) { pos = target; render(); return; }
    pos += reduce ? diff : diff * 0.12;
    render();
    raf = requestAnimationFrame(tick);
  }

  function go(t) {
    const n = cards.length;
    target = loops() ? t : Math.min(n - 1, Math.max(0, t));
    if (!raf) raf = requestAnimationFrame(tick);
  }

  // bring card k to the centre by the shortest way round
  function goTo(k) {
    const base = Math.round(target);
    go(base + Math.round(relOf(k, base)));
  }

  // ---- drag ----
  stage.addEventListener("pointerdown", (e) => {
    if (e.button !== 0) return;
    const now = performance.now();
    drag = { x: e.clientX, y: e.clientY, p: pos, lastX: e.clientX, lastT: now, v: 0, axis: null, id: e.pointerId };
    moved = false;
  });
  window.addEventListener("pointermove", (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x;
    const dy = e.clientY - drag.y;
    if (!drag.axis) {
      if (Math.abs(dx) < 6 && Math.abs(dy) < 6) return;
      drag.axis = Math.abs(dx) > Math.abs(dy) ? "x" : "y";
      if (drag.axis === "x") { moved = true; root.classList.add("is-dragging"); }
    }
    if (drag.axis !== "x") return;
    const now = performance.now();
    drag.v = (e.clientX - drag.lastX) / Math.max(1, now - drag.lastT);
    drag.lastX = e.clientX;
    drag.lastT = now;
    let p = drag.p - dx / step();
    if (!loops()) {
      const max = cards.length - 1;
      if (p < 0) p = p * 0.35;
      if (p > max) p = max + (p - max) * 0.35;
    }
    pos = p;
    target = p;
    render();
  });
  const endDrag = (e) => {
    if (!drag || (e && e.pointerId !== drag.id)) return;
    const { axis, v } = drag;
    drag = null;
    root.classList.remove("is-dragging");
    if (axis === "x") go(Math.round(pos - (v * 240) / step()));
  };
  window.addEventListener("pointerup", endDrag);
  window.addEventListener("pointercancel", endDrag);

  // ---- clicks: side card comes to the centre, centre card opens ----
  all.forEach((c) => {
    c.addEventListener("click", (e) => {
      if (moved) { e.preventDefault(); moved = false; return; }
      const k = cards.indexOf(c);
      if (k !== active) { e.preventDefault(); goTo(k); }
    });
    c.addEventListener("dragstart", (e) => e.preventDefault());
    c.addEventListener("focus", () => { const k = cards.indexOf(c); if (k !== active && k > -1) goTo(k); });
  });

  // ---- trackpad side-scroll (vertical scrolling still scrolls the page) ----
  stage.addEventListener("wheel", (e) => {
    if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
    e.preventDefault();
    pos += e.deltaX / step();
    if (!loops()) pos = Math.min(cards.length - 1, Math.max(0, pos));
    target = pos;
    render();
    clearTimeout(wheelTimer);
    wheelTimer = setTimeout(() => go(Math.round(pos)), 110);
  }, { passive: false });

  // ---- buttons and keys ----
  root.querySelector(".bc-prev").addEventListener("click", () => go(Math.round(target) - 1));
  root.querySelector(".bc-next").addEventListener("click", () => go(Math.round(target) + 1));
  root.addEventListener("keydown", (e) => {
    if (e.key === "ArrowLeft") { e.preventDefault(); go(Math.round(target) - 1); }
    if (e.key === "ArrowRight") { e.preventDefault(); go(Math.round(target) + 1); }
  });

  // ---- filters ----
  tabs.forEach((b) => b.addEventListener("click", () => {
    const f = b.dataset.f;
    tabs.forEach((t) => t.setAttribute("aria-pressed", String(t === b)));
    cards = all.filter((c) => f === "all" || c.dataset.kind === f);
    all.forEach((c) => { c.hidden = !cards.includes(c); });
    active = -1;
    pos = reduce ? 0 : -0.6;
    target = 0;
    render();
    go(0);
  }));

  // ---- start: load the images as the band nears the screen, swing in once ----
  measure();
  if ("ResizeObserver" in window) new ResizeObserver(measure).observe(stage);
  else window.addEventListener("resize", measure);
  const near = new IntersectionObserver((entries) => {
    if (!entries.some((en) => en.isIntersecting)) return;
    near.disconnect();
    all.forEach((c) => { c.querySelector("img").loading = "eager"; });
  }, { rootMargin: "400px 0px" });
  near.observe(root);
  if (!reduce) {
    pos = -1.4;
    render();
    const seen = new IntersectionObserver((entries) => {
      if (!entries.some((en) => en.isIntersecting)) return;
      seen.disconnect();
      go(0);
    }, { threshold: 0.35 });
    seen.observe(root);
  }
})();
