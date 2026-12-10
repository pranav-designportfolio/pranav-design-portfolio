// Day / dark theme toggle
const root = document.documentElement;
const toggle = document.querySelector(".theme-toggle");
const systemDark = matchMedia("(prefers-color-scheme: dark)");
const savedTheme = () => { try { return localStorage.getItem("theme"); } catch { return null; } };

const applyTheme = (theme) => {
  root.dataset.theme = theme;
  if (toggle) {
    const next = theme === "dark" ? "day" : "dark";
    toggle.setAttribute("aria-label", `Switch to ${next} theme`);
    toggle.title = `Switch to ${next} theme`;
  }
};
applyTheme(root.dataset.theme || (systemDark.matches ? "dark" : "light"));

toggle?.addEventListener("click", () => {
  const next = root.dataset.theme === "dark" ? "light" : "dark";
  applyTheme(next);
  try { localStorage.setItem("theme", next); } catch {}
});

// Follow the system setting until the visitor picks a theme themselves
systemDark.addEventListener("change", (e) => {
  if (!savedTheme()) applyTheme(e.matches ? "dark" : "light");
});

// Enable smooth colour transitions only after the first paint (avoids a fade on load)
requestAnimationFrame(() => requestAnimationFrame(() => root.classList.add("theme-ready")));

// "You" cursor that trails the mouse
const cursor = document.querySelector(".you-cursor");
if (cursor && matchMedia("(hover: hover)").matches) {
  window.addEventListener("pointermove", (e) => {
    cursor.style.transform = `translate(${e.clientX + 14}px, ${e.clientY + 14}px)`;
  });
}

// Reveal on scroll
const io = new IntersectionObserver(
  (entries) => entries.forEach((e) => {
    if (e.isIntersecting) { e.target.classList.add("visible"); io.unobserve(e.target); }
  }),
  { threshold: 0.12 }
);
document.querySelectorAll(".reveal").forEach((el) => io.observe(el));

// Duplicate marquee content so the loop is seamless
["testimonials-track", "affirm-track"].forEach((id) => {
  const track = document.getElementById(id);
  if (!track) return;
  [...track.children].forEach((child) => {
    const clone = child.cloneNode(true);
    clone.setAttribute("aria-hidden", "true");
    track.appendChild(clone);
  });
});

// Draggable cards on the wall (desktop only)
const wall = document.querySelector(".wall");
if (wall) {
  let z = 10;
  wall.querySelectorAll(".drag").forEach((el) => {
    el.addEventListener("pointerdown", (e) => {
      if (window.innerWidth <= 900) return;
      e.preventDefault();
      el.setPointerCapture(e.pointerId);
      el.style.zIndex = ++z;
      const wallBox = wall.getBoundingClientRect();
      const startX = e.clientX, startY = e.clientY;
      const startLeft = el.offsetLeft, startTop = el.offsetTop;

      const move = (ev) => {
        const maxX = wallBox.width - el.offsetWidth;
        const maxY = wallBox.height - el.offsetHeight;
        const x = Math.min(Math.max(0, startLeft + ev.clientX - startX), maxX);
        const y = Math.min(Math.max(0, startTop + ev.clientY - startY), maxY);
        el.style.left = x + "px";
        el.style.top = y + "px";
      };
      const up = () => {
        el.removeEventListener("pointermove", move);
        el.removeEventListener("pointerup", up);
      };
      el.addEventListener("pointermove", move);
      el.addEventListener("pointerup", up);
    });
  });
}

// Only one FAQ open at a time
const faqs = document.querySelectorAll(".faq details");
faqs.forEach((d) => d.addEventListener("toggle", () => {
  if (d.open) faqs.forEach((o) => { if (o !== d) o.open = false; });
}));

// Footer year
const y = document.getElementById("year");
if (y) y.textContent = new Date().getFullYear();

// Case study tabs (e.g. Case Study / UX). The URL hash remembers the open tab.
const tabs = document.querySelectorAll('[role="tab"][aria-controls]');
if (tabs.length) {
  const showTab = (tab, updateHash) => {
    tabs.forEach((t) => {
      const on = t === tab;
      t.setAttribute("aria-selected", on);
      t.tabIndex = on ? 0 : -1;
      document.getElementById(t.getAttribute("aria-controls")).hidden = !on;
    });
    if (updateHash) history.replaceState(null, "", "#" + tab.id.replace("tab-", ""));
  };
  tabs.forEach((t, i) => {
    t.addEventListener("click", () => showTab(t, true));
    t.addEventListener("keydown", (e) => {
      if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
      const next = tabs[(i + (e.key === "ArrowRight" ? 1 : tabs.length - 1)) % tabs.length];
      next.focus(); showTab(next, true);
    });
  });
  const fromHash = document.getElementById("tab-" + location.hash.slice(1));
  showTab(fromHash && fromHash.matches('[role="tab"]') ? fromHash : tabs[0], false);
}

// Hero heading: rotate the last word every few seconds. The word box keeps the
// width of the widest word, so the words before it never move while it changes.
const rotBox = document.querySelector(".rot");
const rotWords = [...document.querySelectorAll(".rot b")];
if (rotBox && rotWords.length > 1 && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
  let ri = 0;
  setInterval(() => {
    const cur = rotWords[ri];
    cur.classList.remove("on");
    cur.classList.add("out");
    ri = (ri + 1) % rotWords.length;
    const next = rotWords[ri];
    next.classList.remove("out");
    next.classList.add("on");
    setTimeout(() => cur.classList.remove("out"), 650);
  }, 2200);
}
