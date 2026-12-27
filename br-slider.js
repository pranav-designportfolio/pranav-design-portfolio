// Branding slider (index.html): two rows of tiles that drift sideways as the page scrolls,
// the top row to the left and the bottom row to the right, eased so the motion glides.
(() => {
  const wrap = document.querySelector(".br-slider");
  if (!wrap) return;
  const rows = [...wrap.querySelectorAll(".br-row")];
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const place = (p) => {
    rows.forEach((row, i) => {
      const x = i % 2 === 0 ? -(3 + 13 * p) : -(16 - 13 * p);
      row.style.transform = `translate3d(${x.toFixed(3)}%, 0, 0)`;
    });
  };
  const target = () => {
    const r = wrap.getBoundingClientRect();
    const p = (innerHeight - r.top) / (innerHeight + r.height);
    return Math.min(1, Math.max(0, p));
  };
  let cur = null;
  let raf = 0;
  const tick = () => {
    const t = target();
    cur = cur === null ? t : cur + (t - cur) * 0.09;
    place(cur);
    raf = Math.abs(t - cur) > 0.0004 ? requestAnimationFrame(tick) : 0;
  };
  const wake = () => { if (!raf) raf = requestAnimationFrame(tick); };
  addEventListener("scroll", wake, { passive: true });
  addEventListener("resize", wake);
  wake();
})();
