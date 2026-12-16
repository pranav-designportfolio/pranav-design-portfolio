// Sublime Life "User Interface" tab: the website prototype played on a laptop like a
// screen recording. On each screen the page scrolls smoothly down to the button the
// prototype uses to move on, the mouse pointer glides to it and clicks, and the
// screen it leads to opens:
//   Home "View all" → Shop → product → Product "Add to cart" → Cart "Checkout" →
//   Checkout "Continue" → Order placed "Check order status" → My account, heart icon →
//   Wishlist, logo → Home.
// Button positions come from the Figma frames (in frame pixels, 1280 wide).
// Plays only while on screen; Pause button; reduced motion = no auto-play.
(() => {
  const lap = document.querySelector(".laptop");
  if (!lap) return;
  const view = lap.querySelector(".lp-view");
  const slides = [...lap.querySelectorAll(".lp-slide")];
  const steps = [...document.querySelectorAll(".lp-step")];
  const caps = [...document.querySelectorAll(".lp-cap")];
  const playBtn = document.querySelector(".lp-play");
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;

  // [frame width, frame height, click x, click y]
  const SHOTS = {
    "Home":         [1280, 4401, 1085, 2025],   // "View All" next to New-in Clean Beauty
    "Shop":         [1280, 3840,  495,  600],   // the Divine Radiance cleanser card
    "Product":      [1280, 2960, 1021,  507],   // "ADD TO CART"
    "Cart":         [1280, 2246, 1000,  972],   // "CHECKOUT"
    "Checkout":     [1280, 1401,  539, 1081],   // "CONTINUE"
    "Order placed": [1280, 1009,  640,  631],   // "CHECK ORDER STATUS"
    "My account":   [1280, 2163,  907,   77],   // wishlist heart in the header
    "Wishlist":     [1280, 1330,  160,   77]    // logo → back home
  };
  const T = { start: 900, perScreen: 1900, approach: 700, click: 420, after: 650 };

  let i = 0, elapsed = 0, last = 0, raf = 0, inView = false, paused = still, clicked = false;

  const ptr = document.createElement("div");
  ptr.className = "lp-pointer";
  ptr.setAttribute("aria-hidden", "true");
  ptr.innerHTML = '<svg viewBox="0 0 24 24"><path d="M5 2.5v17.2l4.6-4.2 2.9 6.6 2.9-1.3-2.9-6.5h6.3z"/></svg><i></i>';
  view.appendChild(ptr);

  const ease = (x) => (x < .5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2);
  const clamp = (v, a, b) => Math.min(Math.max(v, a), b);

  // the plan for the current screen, in display pixels: one smooth scroll down to
  // where the button sits comfortably in view (no scrolling back up), while the
  // pointer glides towards it; then a click, a short pause, and the next screen.
  const plan = () => {
    const s = slides[i], [fw, fh, cx, cy] = SHOTS[s.dataset.name] || [1280, 1280, 640, 400];
    const vw = view.clientWidth, vh = view.clientHeight, k = vw / fw;
    const maxTravel = Math.max(0, fh * k - vh);
    const target = clamp(cy * k - vh * .6, 0, maxTravel);
    const scroll = target > 2 ? Math.max(1400, target / vh * T.perScreen) : 0;
    const t1 = T.start, t2 = t1 + scroll, t3 = t2 + T.approach, t4 = t3 + T.click, total = t4 + T.after;
    return { k, vw, vh, target, px: cx * k, py: cy * k, t1, t2, t3, t4, total };
  };

  const paint = () => {
    const p = plan(), e = elapsed;
    const sp = e <= p.t1 ? 0 : e >= p.t2 ? 1 : (e - p.t1) / (p.t2 - p.t1);
    const scroll = p.target * ease(sp);
    slides[i].querySelector("img").style.transform = `translateY(${(-scroll).toFixed(1)}px)`;

    // pointer: starts near the middle, drifts along with the scroll, then settles on the button
    const from = { x: p.vw * .58, y: p.vh * .62 };
    const btn = { x: p.px, y: p.py - p.target };
    const glide = ease(clamp((e - p.t1 * .5) / (p.t3 - p.t1 * .5), 0, 1));
    const x = from.x + (btn.x - from.x) * glide;
    const y = from.y + (btn.y - from.y) * glide + Math.sin(glide * Math.PI) * p.vh * .04; // a slight natural arc
    ptr.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
    if (e >= p.t3 && !clicked) { clicked = true; ptr.classList.remove("is-click"); void ptr.offsetWidth; ptr.classList.add("is-click"); }

    steps.forEach((b, n) => b.style.setProperty("--fill", n < i ? 1 : n === i ? Math.min(e / p.total, 1) : 0));
    return p.total;
  };

  const show = (n) => {
    slides[i].querySelector("img").style.transform = "";
    i = (n + slides.length) % slides.length;
    elapsed = 0; clicked = false;
    slides.forEach((s, k) => s.classList.toggle("is-on", k === i));
    steps.forEach((b, k) => { b.classList.toggle("is-on", k === i); b.setAttribute("aria-current", k === i ? "step" : "false"); });
    caps.forEach((c, k) => c.classList.toggle("is-on", k === i));
    const next = slides[(i + 1) % slides.length].querySelector("img");
    if (next) next.loading = "eager";
    paint();
  };

  const tick = (now) => {
    raf = 0;
    if (!inView || paused) return;
    elapsed += Math.min(now - (last || now), 100);
    last = now;
    if (elapsed >= paint()) show(i + 1);
    raf = requestAnimationFrame(tick);
  };
  const run = () => { if (!raf && inView && !paused) { last = 0; raf = requestAnimationFrame(tick); } };

  steps.forEach((b) => b.addEventListener("click", () => { show(+b.dataset.i); run(); }));
  if (playBtn) {
    playBtn.hidden = still;
    playBtn.addEventListener("click", () => {
      paused = !paused;
      playBtn.textContent = paused ? "Play" : "Pause";
      playBtn.setAttribute("aria-pressed", String(paused));
      run();
    });
  }
  new IntersectionObserver((es) => {
    inView = es.some((e) => e.isIntersecting && lap.offsetParent !== null);
    run();
  }, { threshold: 0.35 }).observe(lap);
  addEventListener("resize", paint);
  // for checking: jump to a screen at the moment its button is clicked
  lap.seekClick = (n) => { paused = true; show(n); elapsed = plan().t3; paint(); };
  show(0);
})();

/* Journey: a dotted, hand-drawn arrow under each explanation that draws itself
   as you scroll down past the screen, pointing on to the next screen. */
(function () {
  var rows = [].slice.call(document.querySelectorAll('.jr-row'));
  if (rows.length < 2) return;
  var NS = 'http://www.w3.org/2000/svg';
  var still = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  var defs = document.createElementNS(NS, 'svg');
  defs.setAttribute('width', '0'); defs.setAttribute('height', '0'); defs.setAttribute('aria-hidden', 'true');
  defs.style.position = 'absolute';
  defs.innerHTML = '<filter id="jr-rough" x="-30%" y="-5%" width="160%" height="110%">' +
    '<feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="2" seed="7" result="n"/>' +
    '<feDisplacementMap in="SourceGraphic" in2="n" scale="3.2"/></filter>';
  document.body.appendChild(defs);

  var D = 'M20 4 C 34 30, 6 50, 20 76 S 34 120, 20 144';
  var items = rows.slice(0, -1).map(function (row, i) {
    var text = row.querySelector('.jr-text');
    var svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('class', 'jr-arrow'); svg.setAttribute('viewBox', '0 0 40 150'); svg.setAttribute('aria-hidden', 'true');
    svg.innerHTML = '<mask id="jr-m' + i + '" maskUnits="userSpaceOnUse" x="-10" y="-10" width="60" height="170">' +
      '<path d="' + D + '" fill="none" stroke="#fff" stroke-width="10"/></mask>' +
      '<g filter="url(#jr-rough)"><path class="jr-arrow-trail" d="' + D + '" mask="url(#jr-m' + i + ')"/>' +
      '<path class="jr-arrow-head" d="M-6 -7 L3 0 L-6 7"/></g>';
    text.appendChild(svg);
    var mp = svg.querySelector('mask path'), len = mp.getTotalLength();
    mp.style.strokeDasharray = len + ' ' + len;
    return { row: row, text: text, mp: mp, len: len, head: svg.querySelector('.jr-arrow-head'), p: -1 };
  });

  function draw(it, p) {
    if (Math.abs(p - it.p) < 0.002) return;
    it.p = p;
    it.mp.style.strokeDashoffset = it.len * (1 - p);
    var l = Math.max(1, p * it.len), a = it.mp.getPointAtLength(l), b = it.mp.getPointAtLength(l - 1);
    var ang = Math.atan2(a.y - b.y, a.x - b.x) * 180 / Math.PI;
    it.head.setAttribute('transform', 'translate(' + a.x.toFixed(1) + ' ' + a.y.toFixed(1) + ') rotate(' + ang.toFixed(1) + ')');
    it.head.style.opacity = p < 0.03 ? 0 : 1;
  }

  var raf = 0;
  function update() {
    raf = 0;
    var vh = innerHeight;
    items.forEach(function (it) {
      if (still) return draw(it, 1);
      var r = it.row.getBoundingClientRect();
      if (r.bottom < -100 || r.top > vh + 100) return draw(it, r.top > 0 ? 0 : 1);
      var y = -r.top, y0 = -vh * 0.55;
      var y1 = Math.max(r.height - 120 - it.text.offsetHeight, y0 + vh * 0.5);
      draw(it, Math.min(1, Math.max(0, (y - y0) / (y1 - y0))));
    });
  }
  function ask() { if (!raf) raf = requestAnimationFrame(update); }
  addEventListener('scroll', ask, { passive: true });
  addEventListener('resize', ask);
  document.addEventListener('click', function () { setTimeout(ask, 50); });
  update();
})();
