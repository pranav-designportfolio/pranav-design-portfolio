// Intro loader: "pranav." rises from the bottom and shrinks to the centre.
// Web screens travel up through a symmetric stack: they enter from the bottom,
// grow as they move up to the centre (the biggest, front screen), shrink again
// as they carry on up, and leave at the top one by one. Then the wordmark
// erases and the page slides in. Plays once per browser session on the home page.
// Built by JS, so the site still works without it.
(() => {
  // ───────────────────────────────────────────────────────────────
  // YOUR SCREENS — add, remove or reorder lines here.
  // Web (desktop) screens only. The first item is the front card.
  // ───────────────────────────────────────────────────────────────
  const SCREENS = [
    { src: "images/project42-cover.jpg?v=3" },
    { src: "images/sub-cover.jpg" },
    { src: "images/p42-write-2.jpg" },
    { src: "images/sub-product.jpg" },
    { src: "images/p42-reviews-filter.jpg" },
    { src: "images/sub-cart.jpg" },
    { src: "images/p42-brainfood.jpg" },
    { src: "images/sub-checkout.jpg" },
    { src: "images/p42-project.jpg" },
  ];

  const WORD = "pranav";
  const TAGLINE = "UI/UX designer.<br>Research-led product design.";
  const PLACE = "India";
  const TIME_ZONE = "Asia/Kolkata"; // clock on the right
  const TIME_LABEL = "IST";

  // DURATION: total length in seconds, from the first frame to the site
  // being fully revealed. Every step is stretched or squeezed to fit.
  const DURATION = 9;

  // ───────────────────────────────────────────────────────────────
  const KEY = "pranav-intro-seen";
  const seen = (() => { try { return sessionStorage.getItem(KEY) === "1"; } catch { return false; } })();
  if (seen || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  try { sessionStorage.setItem(KEY, "1"); } catch {}

  // The timeline below adds up to NATURAL ms at normal pace; scale it to DURATION.
  const nCards = SCREENS.length, nLetters = WORD.length + 1;
  const SIDE = 3;               // screens visible above AND below the front screen
  const GAP = 420, MOVE = 620;  // time between steps, and how long each step glides
  const STEPS = nCards + 2 * SIDE + 1; // until the last screen has left at the top
  const NATURAL = 2050 + (STEPS - 1) * GAP + MOVE + nLetters * 45 + 380 + 850;
  const SPEED = NATURAL / (DURATION * 1000);
  const ms = (t) => t / SPEED; // every duration and delay goes through this

  const root = document.documentElement;
  root.classList.add("is-loading");

  const intro = document.createElement("div");
  intro.className = "intro";
  intro.setAttribute("role", "status");
  intro.setAttribute("aria-label", "Loading Pranav's portfolio");
  intro.innerHTML = `
    <p class="intro-left">${TAGLINE}</p>
    <p class="intro-right"><span class="intro-time">--:--</span> ${TIME_LABEL}<br>${PLACE}</p>
    <div class="intro-stage" aria-hidden="true"><div class="intro-deck"></div></div>
    <div class="intro-word" aria-hidden="true">${[...WORD].map((c) => `<span class="intro-letter"><span>${c}</span></span>`).join("")}<span class="intro-letter"><span class="intro-dot">.</span></span></div>`;
  document.body.prepend(intro);

  // Live clock
  const timeEl = intro.querySelector(".intro-time");
  const tick = () => {
    try {
      timeEl.textContent = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: TIME_ZONE }).format(new Date());
    } catch { timeEl.textContent = ""; }
  };
  tick();
  const clock = setInterval(tick, 15000);

  // Build the card deck (front card last in the DOM so it sits on top)
  const deck = intro.querySelector(".intro-deck");
  const vw = innerWidth, vh = innerHeight;
  // Front card width: about 38% of the screen on desktop, 72% on phones.
  // Every card is drawn at the front-card size and only scaled down, so the
  // front card is always sharp.
  const W = Math.min(vw < 640 ? vw * 0.72 : vw * 0.38, 600);
  const cards = SCREENS.map((s, i) => {
    const el = document.createElement("div");
    el.className = "intro-card" + (s.phone ? " is-phone" : "");
    el.style.setProperty("--w", W + "px");
    el.style.setProperty("--h", W * 0.625 + "px");
    const img = new Image();
    img.src = s.src; img.alt = ""; img.decoding = "async";
    el.appendChild(img);
    return { el, img, i };
  });
  [...cards].reverse().forEach((c) => deck.appendChild(c.el));

  // Position model: p = 0 is the front screen in the centre (biggest).
  // p = -1, -2, -3 sit above it and p = 1, 2, 3 below it, each step a little
  // smaller and tucked further behind, so the same number shows on both sides.
  const n = cards.length;
  const SHRINK = 0.07;        // each step away from the centre is 7% smaller
  const PEEK = W * 0.055;     // and sits this much further up or down
  const at = (p) => `translate(-50%, -50%) translateY(${p * PEEK}px) scale(${Math.max(1 - Math.abs(p) * SHRINK, 0.5)})`;
  const below = (c) => `translate(-50%, -50%) translateY(${vh / 2 + c.el.offsetHeight}px) scale(${1 - SIDE * SHRINK})`;
  const above = (c) => `translate(-50%, -50%) translateY(${-(vh / 2 + c.el.offsetHeight)}px) scale(${1 - SIDE * SHRINK})`;
  // Move a card from wherever it is right now (even mid-animation) to a new spot
  const move = (c, to, dur, easing) => {
    const from = getComputedStyle(c.el).transform;
    const anim = c.el.animate([{ transform: from, opacity: 1 }, { transform: to, opacity: 1 }],
      { duration: dur, easing, fill: "forwards" });
    c.el.getAnimations().forEach((a) => { if (a !== anim) a.cancel(); });
    return anim;
  };

  const ease = "cubic-bezier(.16,1,.3,1)";
  const word = intro.querySelector(".intro-word");
  const letters = [...intro.querySelectorAll(".intro-letter > span")];
  const timers = [];
  const later = (fn, t) => timers.push(setTimeout(fn, t));
  let done = false;

  // Phase 1 — big wordmark rises from the bottom of the screen
  const wordH = word.getBoundingClientRect().height;
  const startY = vh / 2 - wordH / 2 + wordH * 0.1;
  const small = Math.max(0.09, 26 / parseFloat(getComputedStyle(word).fontSize));
  word.style.transform = `translate(-50%, -50%) translateY(${startY}px)`;
  letters.forEach((l, i) =>
    l.animate([{ transform: "translateY(110%)" }, { transform: "translateY(0)" }],
      { duration: ms(900), delay: ms(150 + i * 70), easing: ease, fill: "both" })
  );
  intro.querySelectorAll(".intro-left, .intro-right").forEach((el) =>
    el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: ms(600), delay: ms(300), fill: "both" })
  );

  // Phase 2 — wordmark shrinks into the centre
  later(() => {
    word.animate(
      [{ transform: `translate(-50%, -50%) translateY(${startY}px) scale(1)` },
       { transform: `translate(-50%, -50%) translateY(0) scale(${small})` }],
      { duration: ms(900), easing: "cubic-bezier(.76,0,.24,1)", fill: "forwards" }
    );
  }, ms(1300));

  const ready = Promise.race([
    Promise.all(cards.map((c) => c.img.decode().catch(() => {}))),
    new Promise((r) => setTimeout(r, 1800)),
  ]);

  later(() => ready.then(() => {
    if (done) return;

    // Phase 3 — the conveyor. Each step, every screen moves up one position:
    // a new screen enters at the bottom, screens grow on the way to the centre
    // and shrink after it, and the top one leaves the screen.
    const gap = ms(GAP), dur = ms(MOVE);
    const glide = "cubic-bezier(.45,0,.2,1)";
    const queue = [...cards];            // SCREENS order: the first item enters first
    const live = [];                     // { c, p } for screens currently on stage
    for (let step = 0; step < STEPS; step++) {
      later(() => {
        // shift everything up one position
        for (let k = live.length - 1; k >= 0; k--) {
          const item = live[k];
          item.p -= 1;
          if (item.p < -SIDE) {
            item.c.el.style.zIndex = "0";
            move(item.c, above(item.c), dur, "cubic-bezier(.55,0,.75,.2)");
            live.splice(k, 1);
          } else {
            item.c.el.style.zIndex = String(20 - Math.abs(item.p));
            move(item.c, at(item.p), dur, glide);
          }
        }
        // bring the next screen in at the bottom
        const next = queue.shift();
        if (next) {
          next.el.style.transform = below(next);
          next.el.style.opacity = "1";
          next.el.style.zIndex = String(20 - SIDE);
          live.push({ c: next, p: SIDE });
          move(next, at(SIDE), dur, "cubic-bezier(.2,.8,.3,1)");
        }
      }, step * gap);
    }
    const emptied = (STEPS - 1) * gap + dur;

    // Phase 5 — the wordmark erases from the last letter, then the site slides in
    later(() => {
      [...letters].reverse().forEach((l, k) =>
        l.animate([{ transform: "translateY(0)" }, { transform: "translateY(110%)" }],
          { duration: ms(380), delay: k * ms(45), easing: "cubic-bezier(.55,0,1,.45)", fill: "forwards" })
      );
    }, emptied);
    later(exit, emptied + letters.length * ms(45) + ms(380));
  }), ms(2050));

  // Slide the whole screen up to reveal the site
  function exit() {
    if (done) return;
    done = true;
    timers.forEach(clearTimeout);
    clearInterval(clock);
    const anim = intro.animate(
      [{ transform: "translateY(0)" }, { transform: "translateY(-100%)" }],
      { duration: ms(850), easing: "cubic-bezier(.76,0,.24,1)", fill: "forwards" }
    );
    root.classList.remove("is-loading");
    anim.onfinish = () => intro.remove();
  }

  addEventListener("keydown", function onKey(e) {
    if (e.key === "Escape") { removeEventListener("keydown", onKey); exit(); }
  });
  // Safety net: never trap the visitor if something fails
  later(exit, ms(12000) + 2000);
})();
