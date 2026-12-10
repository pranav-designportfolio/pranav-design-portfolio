// Intro loader:
//   1. A big counter runs from 0 to 100 while a line-drawn man walks along the
//      bottom, pushing a pole on the end of the purple progress bar to 100%.
//   2. The counter lifts away and the hero heading types in, letter by letter.
//   3. The letters drop away again and the whole panel slides up to reveal the site.
// Background: the hero's flowing light field (hero-field.js) in its dark palette,
// with moving film grain on top. Falls back to a CSS glow without WebGL.
// The heading is read from the home page's hero <h1>, so it always matches.
// Plays once per browser session on the home page. Built by JS, so the site
// still works without it. Press Escape to skip.
(() => {
  const LABEL = "Pranav Kaushik — UI/UX Portfolio " + new Date().getFullYear();
  const COUNT_MS = 2200;     // 0 → 100 (the walk)
  const COUNT_OUT_MS = 450;  // counter lifts away
  const LETTER_MS = 650;     // each letter's rise
  const LETTER_GAP = 22;     // delay between letters coming in
  const HOLD_MS = 900;       // heading stays fully on screen
  const OUT_MS = 450;        // each letter's exit
  const OUT_GAP = 8;         // delay between letters going out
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
    '<div class="intro-head"></div><p class="intro-label"></p><div class="intro-bar"></div>' +
    '<div class="intro-runner">' +
      '<svg class="intro-man" viewBox="0 0 46 86" width="53" height="99" fill="none" stroke-linecap="round" stroke-linejoin="round">' +
        '<path class="man-pole" d="M42 85V28"/>' +
        '<g class="man-leg man-leg-a"><path d="M15 50l0 34"/></g>' +
        '<g class="man-leg man-leg-b"><path d="M15 50l0 34"/></g>' +
        '<g class="man-body">' +
          '<circle class="man-head" cx="27" cy="13" r="7"/>' +
          '<path d="M24 21 15 50"/>' +
          '<path d="M22 28l20 9"/>' +
          '<path d="M20.5 33l21.5 9"/>' +
        '</g>' +
      '</svg>' +
    '</div>';
  el.querySelector(".intro-label").textContent = LABEL;

  // Heading: one block per line (split on <br>), words kept whole, every letter
  // in its own mask so it can rise into view.
  const head = el.querySelector(".intro-head");
  const h1 = document.querySelector(".hero h1");
  const lines = (h1 ? h1.innerHTML : "").split(/<br\s*\/?>/i)
    .map((l) => { const d = document.createElement("div"); d.innerHTML = l; return d.textContent.trim(); })
    .filter(Boolean);
  const letters = [];
  lines.forEach((line) => {
    const lineEl = document.createElement("span");
    lineEl.className = "intro-line";
    line.split(/\s+/).forEach((word, wi) => {
      if (wi) lineEl.append(" ");
      const w = document.createElement("span");
      w.className = "intro-wordbox";
      for (const ch of word) {
        const mask = document.createElement("span");
        mask.className = "intro-ch";
        const inner = document.createElement("span");
        inner.textContent = ch;
        mask.append(inner);
        w.append(mask);
        letters.push(inner);
      }
      lineEl.append(w);
    });
    head.append(lineEl);
  });

  document.body.prepend(el);
  // Same flowing light field as the hero, always in its dark palette.
  if (window.lightField && window.lightField(el, { className: "intro-field", theme: "dark" })) el.classList.add("has-field");
  const num = el.querySelector(".intro-num");
  const count = el.querySelector(".intro-count");
  const bar = el.querySelector(".intro-bar");
  const runner = el.querySelector(".intro-runner");
  // The man's walk: legs swing from the hip in turn, body bobs a little.
  const walk = [];
  const STEP = 420;
  const swing = (deg) => [{ transform: `rotate(${deg}deg)` }, { transform: `rotate(${-deg}deg)` }];
  walk.push(el.querySelector(".man-leg-a").animate(swing(26), { duration: STEP, iterations: Infinity, direction: "alternate", easing: "ease-in-out" }));
  walk.push(el.querySelector(".man-leg-b").animate(swing(-26), { duration: STEP, iterations: Infinity, direction: "alternate", easing: "ease-in-out" }));
  walk.push(el.querySelector(".man-body").animate(
    [{ transform: "translateY(0)" }, { transform: "translateY(1.5px)" }],
    { duration: STEP / 2, iterations: Infinity, direction: "alternate", easing: "ease-in-out" }));
  // The pole (x = 42 of 46 in the drawing) sits exactly on the end of the bar.
  const POLE = 42 * (53 / 46);
  const placeRunner = (n) => { runner.style.left = `calc(${n}% - ${POLE}px)`; };
  // Film grain jitters a few times a second.
  el.querySelector(".intro-grain").animate(
    [{ transform: "translate(0,0)" }, { transform: "translate(-3%,2%)" }, { transform: "translate(2%,-3%)" },
     { transform: "translate(-2%,-1%)" }, { transform: "translate(0,0)" }],
    { duration: 600, iterations: Infinity, easing: "steps(4)" }
  );

  const root = document.documentElement;
  const prevOverflow = root.style.overflow;
  root.style.overflow = "hidden";

  const EASE_OUT = "cubic-bezier(.16,1,.3,1)";
  const EASE_IN = "cubic-bezier(.7,0,.84,0)";
  const timers = [];
  const later = (fn, ms) => timers.push(setTimeout(fn, ms));

  // Step 3: panel slides up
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

  // Step 2: counter out, letters in, hold, letters out
  let counted = false;
  const showHeading = () => {
    if (counted) return;
    counted = true;
    num.textContent = "100";
    bar.style.width = "100%";
    placeRunner(100);
    // Done pushing: legs come together, then he fades with the counter.
    walk.forEach((a) => a.cancel());
    runner.animate([{ opacity: 1 }, { opacity: 0 }],
      { duration: COUNT_OUT_MS, delay: 350, easing: "ease-in", fill: "forwards" });
    count.animate(
      [{ transform: "translateY(0)", opacity: 1 }, { transform: "translateY(-40%)", opacity: 0 }],
      { duration: COUNT_OUT_MS, easing: EASE_IN, fill: "forwards" }
    );
    const inStart = COUNT_OUT_MS * 0.7;
    letters.forEach((l, i) => l.animate(
      [{ transform: "translateY(110%)" }, { transform: "translateY(0)" }],
      { duration: LETTER_MS, delay: inStart + i * LETTER_GAP, easing: EASE_OUT, fill: "both" }
    ));
    const inEnd = inStart + (letters.length - 1) * LETTER_GAP + LETTER_MS;
    const outStart = inEnd + HOLD_MS;
    later(() => {
      letters.forEach((l, i) => l.animate(
        [{ transform: "translateY(0)" }, { transform: "translateY(-110%)" }],
        { duration: OUT_MS, delay: i * OUT_GAP, easing: EASE_IN, fill: "forwards" }
      ));
    }, outStart);
    const outEnd = outStart + (letters.length - 1) * OUT_GAP + OUT_MS;
    later(exit, outEnd - 120);
  };

  // Step 1: count 0 → 100
  const ease = (t) => (t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2); // steady walk
  const t0 = performance.now();
  (function tick(now) {
    if (counted) return;
    const p = Math.min(1, ((now || performance.now()) - t0) / COUNT_MS);
    const n = Math.round(ease(p) * 100);
    num.textContent = n;
    bar.style.width = n + "%";
    placeRunner(n);
    if (p < 1) requestAnimationFrame(tick); else showHeading();
  })();
  later(showHeading, COUNT_MS + 800);   // safety net if frames are paused
  setTimeout(exit, 12000);               // never block the site
  addEventListener("keydown", (e) => { if (e.key === "Escape") exit(); });
})();
