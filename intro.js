// Intro loader:
//   1. A big counter runs from 0 to 100 while a thin purple bar fills along the bottom.
//   2. At 100 the counter lifts away and the whole panel slides up to reveal the site.
// Background: the hero's flowing light field (hero-field.js) in its dark palette,
// with moving film grain on top. Falls back to a CSS glow without WebGL.
// Plays once per browser session on the home page. Built by JS, so the site
// still works without it. Press Escape to skip.
(() => {
  const LABEL = "Pranav Kaushik — UI/UX Portfolio " + new Date().getFullYear();
  const COUNT_MS = 2200;     // 0 → 100
  const COUNT_OUT_MS = 450;  // counter lifts away
  const SLIDE_MS = 900;      // panel slides up

  const KEY = "pranav-intro-seen";
  const seen = (() => { try { return sessionStorage.getItem(KEY) === "1"; } catch { return false; } })();
  if (seen || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  try { sessionStorage.setItem(KEY, "1"); } catch {}

  const el = document.createElement("div");
  el.className = "intro";
  el.setAttribute("aria-hidden", "true");
  el.innerHTML =
    '<div class="intro-grain"></div><div class="intro-count"><span class="intro-num">0</span></div>' +
    '<p class="intro-label"></p><div class="intro-bar"></div>';
  el.querySelector(".intro-label").textContent = LABEL;

  document.body.prepend(el);
  // Same flowing light field as the hero, always in its dark palette.
  if (window.lightField && window.lightField(el, { className: "intro-field", theme: "dark" })) el.classList.add("has-field");
  const num = el.querySelector(".intro-num");
  const count = el.querySelector(".intro-count");
  const bar = el.querySelector(".intro-bar");
  // Film grain jitters a few times a second.
  el.querySelector(".intro-grain").animate(
    [{ transform: "translate(0,0)" }, { transform: "translate(-3%,2%)" }, { transform: "translate(2%,-3%)" },
     { transform: "translate(-2%,-1%)" }, { transform: "translate(0,0)" }],
    { duration: 600, iterations: Infinity, easing: "steps(4)" }
  );

  const root = document.documentElement;
  const prevOverflow = root.style.overflow;
  root.style.overflow = "hidden";

  const timers = [];
  const later = (fn, ms) => timers.push(setTimeout(fn, ms));

  // Step 2: panel slides up
  let gone = false;
  const exit = () => {
    if (gone) return;
    gone = true;
    timers.forEach(clearTimeout);
    root.style.overflow = prevOverflow;
    const anim = el.animate(
      [{ transform: "translateY(0)" }, { transform: "translateY(-100%)" }],
      { duration: SLIDE_MS, easing: "cubic-bezier(.76,0,.24,1)", fill: "forwards" }
    );
    anim.onfinish = () => el.remove();
    setTimeout(() => el.remove(), SLIDE_MS + 300);
  };

  // At 100: counter lifts away, then the slide
  let counted = false;
  const finish = () => {
    if (counted) return;
    counted = true;
    num.textContent = "100";
    bar.style.width = "100%";
    count.animate(
      [{ transform: "translateY(0)", opacity: 1 }, { transform: "translateY(-40%)", opacity: 0 }],
      { duration: COUNT_OUT_MS, delay: 150, easing: "cubic-bezier(.7,0,.84,0)", fill: "forwards" }
    );
    later(exit, 150 + COUNT_OUT_MS - 100);
  };

  // Step 1: count 0 → 100
  const ease = (t) => (t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
  const t0 = performance.now();
  (function tick(now) {
    if (counted) return;
    const p = Math.min(1, ((now || performance.now()) - t0) / COUNT_MS);
    const n = Math.round(ease(p) * 100);
    num.textContent = n;
    bar.style.width = n + "%";
    if (p < 1) requestAnimationFrame(tick); else finish();
  })();
  later(finish, COUNT_MS + 800);   // safety net if frames are paused
  setTimeout(exit, 12000);         // never block the site
  addEventListener("keydown", (e) => { if (e.key === "Escape") exit(); });
})();
