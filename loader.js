// Signature loader: writes "Pranav" stroke by stroke, then slides away.
// Injected by JS so the site still works if scripts are disabled.
(() => {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  // Strokes are drawn in this order. Edit the "d" values to reshape the signature.
  const STROKES = [
    // lead-in line sweeping in from the left
    "M -400 380 C -200 383 20 380 120 376",
    // P: loop up and around the bowl
    "M 120 376 C 150 300 230 160 320 150 C 390 142 400 215 330 255 C 295 275 255 282 225 278",
    // P: stem
    "M 262 158 C 245 260 222 370 200 450",
    // r a n a v (one continuous stroke) + tail flourish
    "M 300 380 C 330 362 352 338 365 318 C 362 335 360 350 360 374 C 366 345 380 322 402 322" +
      " C 425 322 455 322 475 328 C 455 318 425 335 425 360 C 425 385 455 380 475 345 L 480 325 C 472 350 468 375 485 378" +
      " C 500 370 510 340 515 322 C 513 345 512 365 510 380 C 520 340 550 315 560 330 C 565 345 558 370 570 378" +
      " C 590 375 610 340 625 328 C 605 318 575 335 575 360 C 575 385 605 380 625 345 L 630 325 C 622 350 618 375 635 378" +
      " C 645 370 655 340 660 322 C 662 345 665 370 675 378 C 685 360 695 330 705 318" +
      " C 690 330 720 336 780 330 C 840 324 900 300 940 280",
    // underline swoosh
    "M 150 440 C 350 415 620 405 860 398",
  ];

  const SPEED = 1.3;       // viewBox units per millisecond (pen speed)
  const GAP = 40;          // pause between strokes (ms)
  const HOLD = 450;        // pause after the signature is finished (ms)
  const EXIT = 650;        // slide-up duration (ms)

  const NS = "http://www.w3.org/2000/svg";
  const loader = document.createElement("div");
  loader.className = "site-loader";
  loader.setAttribute("role", "status");
  loader.setAttribute("aria-label", "Loading Pranav's portfolio");

  const svg = document.createElementNS(NS, "svg");
  svg.setAttribute("class", "loader-signature");
  svg.setAttribute("viewBox", "0 100 1100 420");
  svg.setAttribute("aria-hidden", "true");

  const paths = STROKES.map((d) => {
    const p = document.createElementNS(NS, "path");
    p.setAttribute("d", d);
    svg.appendChild(p);
    return p;
  });
  const pen = document.createElementNS(NS, "circle");
  pen.setAttribute("class", "loader-pen");
  pen.setAttribute("r", "5");
  svg.appendChild(pen);

  loader.appendChild(svg);
  document.documentElement.classList.add("is-loading");
  document.body.prepend(loader);

  // Build a timeline: each stroke takes time proportional to its length.
  let t = 150;
  const timeline = paths.map((p) => {
    const len = p.getTotalLength();
    p.style.strokeDasharray = `${len} ${len}`;
    p.style.strokeDashoffset = len;
    const dur = len / SPEED;
    const seg = { p, len, start: t, dur };
    t += dur + GAP;
    return seg;
  });
  const drawEnd = t;

  const ease = (x) => -(Math.cos(Math.PI * x) - 1) / 2; // easeInOutSine: steady pen, soft ends
  const t0 = performance.now();

  const frame = (now) => {
    const el = now - t0;
    let tip = null;
    for (const s of timeline) {
      const k = Math.min(Math.max((el - s.start) / s.dur, 0), 1);
      if (k > 0) s.p.style.opacity = 1;
      const drawn = s.len * ease(k);
      s.p.style.strokeDashoffset = s.len - drawn;
      if (k > 0 && k < 1) tip = s.p.getPointAtLength(drawn);
    }
    if (tip) {
      pen.setAttribute("cx", tip.x);
      pen.setAttribute("cy", tip.y);
      pen.style.opacity = 1;
    } else if (el > timeline[0].start) {
      pen.style.opacity = 0;
    }
    if (el < drawEnd) requestAnimationFrame(frame);
    else setTimeout(exit, HOLD);
  };
  requestAnimationFrame(frame);

  function exit() {
    loader.style.transition = `transform ${EXIT}ms cubic-bezier(.76,0,.24,1)`;
    loader.style.transform = "translateY(-100%)";
    document.documentElement.classList.remove("is-loading");
    document.documentElement.classList.add("is-loaded");
    setTimeout(() => loader.remove(), EXIT + 50);
  }
})();
