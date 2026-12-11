// "Stories I would like to share": while the section is pinned, scrolling down
// moves the projects sideways like a normal horizontal scroll: the projects sit
// side by side and the row slides left, one project at a time. Scrolling up moves
// it back. The movement follows the scroll directly. Desktop only; on small screens (or
// with reduced motion) the projects stay as a normal list.
(() => {
  const grid = document.querySelector("#work .work-grid");
  if (!grid) return;
  const cards = [...grid.querySelectorAll(".work-card")];
  const n = cards.length;
  if (n < 2) return;

  const wide = matchMedia("(min-width: 821px)");
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  let on = false, front = -1, ticking = false;

  const head = document.querySelector("#work .section-head");
  const stage = document.createElement("div");
  stage.className = "ws-stage";
  const deck = document.createElement("div");
  deck.className = "ws-deck";
  // A thin progress line (like the loading screen's) that fills as you scroll
  // through the projects
  const dots = document.createElement("div");
  dots.className = "ws-line";
  dots.setAttribute("aria-hidden", "true");
  dots.innerHTML = "<i></i>";
  const fill = dots.firstChild;
  // Snap points, one per project: the page settles with a screen fully on top
  // instead of stopping half-way through a slide.
  const snaps = cards.map((_, i) => {
    const m = document.createElement("i");
    m.className = "ws-snap";
    m.style.top = `calc(${i / (n - 1)} * (100% - var(--ws-h)))`;
    return m;
  });

  const clamp = (v, a, b) => Math.min(Math.max(v, a), b);

  // t runs from 0 (first project on top) to n-1 (last project on top)
  const progress = () => {
    const top = parseFloat(getComputedStyle(stage).top) || 0;
    const room = grid.offsetHeight - stage.offsetHeight;
    const p = clamp((top - grid.getBoundingClientRect().top) / Math.max(room, 1), 0, 1);
    return p * (n - 1);
  };

  const render = (t) => {
    cards.forEach((card, i) => {
      // p: this project's place on a plain horizontal track, one project-width
      // apart: 0 = in place, 1 = next one to the right, -1 = previous one to the left.
      // Projects never overlap; the ones off to the side are slightly faded.
      const p = i - t;
      card.style.setProperty("--p", p.toFixed(4));
      card.style.setProperty("--o", (1 - Math.min(Math.abs(p), 1) * 0.88).toFixed(4));
    });
    fill.style.transform = `scaleX(${((t + 1) / n).toFixed(4)})`;
    const next = clamp(Math.round(t), 0, n - 1);
    if (next !== front) {
      front = next;
      cards.forEach((card, i) => {
        card.classList.toggle("is-front", i === front);
        card.setAttribute("aria-hidden", i === front ? "false" : "true");
        card.tabIndex = i === front ? 0 : -1;
      });
    }
  };

  const update = () => { ticking = false; if (on) render(progress()); };
  const onScroll = () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } };

  const enable = () => {
    if (on) return;
    on = true;
    grid.classList.add("is-stack");
    grid.style.setProperty("--n", n);
    grid.prepend(stage);
    if (head) stage.append(head);          // the heading stays pinned with the projects
    grid.append(...snaps);
    document.documentElement.classList.add("ws-snapping");
    deck.append(...cards);
    stage.append(deck, dots);           // the line runs full width under the projects
    front = -1;
    update();
    addEventListener("scroll", onScroll, { passive: true });
    addEventListener("resize", onScroll);
  };
  const disable = () => {
    if (!on) return;
    on = false;
    removeEventListener("scroll", onScroll);
    removeEventListener("resize", onScroll);
    grid.classList.remove("is-stack");
    snaps.forEach((m) => m.remove());
    document.documentElement.classList.remove("ws-snapping");
    if (head) grid.before(head);
    grid.append(...cards);
    stage.remove();
    cards.forEach((c) => {
      c.style.zIndex = ""; c.style.removeProperty("--p"); c.style.removeProperty("--o");
      c.classList.remove("is-front"); c.removeAttribute("aria-hidden"); c.removeAttribute("tabindex");
    });
  };
  const decide = () => (wide.matches && !still.matches ? enable() : disable());
  wide.addEventListener("change", decide);
  still.addEventListener("change", decide);
  decide();

})();
