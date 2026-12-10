// Intro loader: "pranav." rises from the bottom and shrinks to the centre.
// UI screens arrive one by one into a 3D deck, the deck zooms in, the screens
// leave one by one, the wordmark erases, and the page slides in. Plays once per browser session on the home page.
// Built by JS, so the site still works without it.
(() => {
  // ───────────────────────────────────────────────────────────────
  // YOUR SCREENS — add, remove or reorder lines here.
  // The first item is the front card. Use `phone: true` for mobile
  // screens so they show as tall cards.
  // ───────────────────────────────────────────────────────────────
  const SCREENS = [
    { src: "images/project42-cover.jpg?v=3" },
    { src: "images/liv-home.jpg", phone: true },
    { src: "images/sub-cover.jpg" },
    { src: "images/p42-write-2.jpg" },
    { src: "images/liv-player.jpg?v=2" },
    { src: "images/sub-product.jpg" },
    { src: "images/liv-stats.jpg", phone: true },
    { src: "images/p42-brainfood.jpg" },
    { src: "images/sub-cart.jpg" },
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
  const NATURAL = 2050 + (nCards - 1) * 110 + 520 + 900 * 0.7 + nCards * 150 + nLetters * 45 + 380 + 850;
  const SPEED = NATURAL / (DURATION * 1000);
  const ms = (t) => t / SPEED; // every duration and delay goes through this

  // Cards are drawn at their final, zoomed-in size so they stay sharp.
  // The deck starts scaled down by ZOOM and grows to full size.
  const ZOOM = 1.5;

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
  // Compact deck, as in the first version: about 30% of the screen width
  // before the zoom (W is the full, zoomed-in card width)
  const W = Math.min(vw < 640 ? vw * 0.6 : vw * 0.3, 440) * ZOOM;
  const cards = SCREENS.map((s, i) => {
    const el = document.createElement("div");
    el.className = "intro-card" + (s.phone ? " is-phone" : "");
    el.style.setProperty("--w", (s.phone ? W * 0.42 : W) + "px");
    el.style.setProperty("--h", (s.phone ? W * 0.86 : W * 0.66) + "px");
    const img = new Image();
    img.src = s.src; img.alt = ""; img.decoding = "async";
    el.appendChild(img);
    return { el, img, i };
  });
  [...cards].reverse().forEach((c) => deck.appendChild(c.el));
  deck.style.transform = `rotateY(-8deg) rotateX(3deg) scale(${1 / ZOOM})`;

  // Fan the deck: front card lower-left, later cards step right, up and back
  const n = cards.length;
  const place = (i) => {
    const t = i - (n - 1) / 2;
    return { x: t * W * 0.085 + W * 0.05, y: -t * W * 0.035, z: -i * 55 * ZOOM, r: (i % 2 ? 1 : -1) * Math.min(i, 4) * 0.6 };
  };
  const slot = (i, extra = "") => {
    const p = place(i);
    return `translate(-50%, -50%) translate3d(${p.x}px, ${p.y}px, ${p.z}px) rotate(${p.r}deg)${extra}`;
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

    // Phase 3 — screens arrive one by one. Each new card drops in from in
    // front of the viewer and lands at the front of the stack.
    const arriveGap = ms(110), arrive = ms(520);
    [...cards].reverse().forEach((c, k) => {
      c.el.animate(
        [{ transform: slot(c.i, ` translateZ(${260 * ZOOM}px) scale(1.08)`), opacity: 0 },
         { opacity: 1, offset: 0.35 },
         { transform: slot(c.i), opacity: 1 }],
        { duration: arrive, delay: k * arriveGap, easing: ease, fill: "forwards" }
      );
    });
    const built = (n - 1) * arriveGap + arrive;

    // Phase 4 — the whole deck zooms in towards the viewer
    const zoom = ms(900);
    deck.animate(
      [{ transform: `rotateY(-8deg) rotateX(3deg) scale(${1 / ZOOM})` },
       { transform: `rotateY(-8deg) rotateX(3deg) scale(${1 / ZOOM})`, offset: built / (built + zoom) },
       { transform: "rotateY(-4deg) rotateX(2deg) scale(1)" }],
      { duration: built + zoom, easing: "cubic-bezier(.65,0,.35,1)", fill: "forwards" }
    );

    // Phase 5 — screens leave one by one from the front, each revealing
    // the one behind it
    const leaveStart = built + zoom * 0.7, leaveGap = ms(150);
    cards.forEach((c) => {
      later(() => {
        c.el.animate(
          [{ opacity: 1 }, { opacity: 0 }],
          { duration: ms(90), easing: "linear", fill: "forwards" }
        );
      }, leaveStart + c.i * leaveGap);
    });
    const emptied = leaveStart + n * leaveGap;

    // Phase 6 — the wordmark erases from the last letter, then the site slides in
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
