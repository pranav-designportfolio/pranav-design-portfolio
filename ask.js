// "Ask Pixel": a floating guide in the bottom-right corner. A friendly robot
// button opens a small chat that answers questions about Pranav, his work and
// how to get in touch, from the facts below. It runs entirely in the browser
// (no AI service, no data sent anywhere). Edit FACTS / ANSWERS to change replies.
(() => {
  if (document.querySelector(".ask-btn")) return;

  // ── What Pixel knows ────────────────────────────────────────
  const PAGE = (p) => (location.pathname.endsWith("/") || /index\.html$/.test(location.pathname) ? "" : "index.html") + p;
  const ANSWERS = [
    {
      keys: ["merlin", "construction", "current", "currently", "now", "job"],
      text: "At <b>Merlin AI</b> Pranav is a Product Designer (since 2024), designing an execution platform for construction teams. <a href=\"merlin.html\">Read the Merlin AI case study →</a>",
      chips: ["Show me his work", "Experience"],
    },
    {
      keys: ["project42", "profile"],
      text: "Project42 is a public profile experience. <a href=\"project42.html\">Open the Project42 case study →</a>",
      chips: ["Show me his work"],
    },
    {
      keys: ["sublime", "beauty", "ecommerce", "e-commerce", "store", "shop"],
      text: "Sublime Life is a clean beauty store, with a website redesign and UX research. <a href=\"sublime.html\">Open the Sublime Life case study →</a>",
      chips: ["Show me his work"],
    },
    {
      keys: ["club", "liv", "sports", "app", "mobile"],
      text: "Club Liv is a sports club app: watching matches live, tracking stats, following events and booking. <a href=\"clubliv.html\">Open the Club Liv case study →</a>",
      chips: ["Show me his work"],
    },
    {
      keys: ["contact", "email", "mail", "hire", "reach", "talk", "touch", "connect", "linkedin", "freelance", "available"],
      text: "You can email Pranav at <a href=\"mailto:11kaushik21@gmail.com\">11kaushik21@gmail.com</a>, or find him on <a href=\"https://www.linkedin.com/in/pranav-kaushik-4b960719a/\" target=\"_blank\" rel=\"noopener\">LinkedIn</a> and <a href=\"https://www.behance.net/pranavkaushik\" target=\"_blank\" rel=\"noopener\">Behance</a>. He would love to hear about your project or role.",
      chips: ["Show me his work"],
    },
    {
      keys: ["resume", "cv"],
      text: "You can find the <b>Resume</b> button at the top right of the page, in the menu bar.",
      chips: ["Experience", "How can I contact him?"],
    },
    {
      keys: ["music", "sound"],
      text: "Tap the little bars icon in the top menu to play or stop some calm background music.",
      chips: ["Show me his work"],
    },
    {
      keys: ["process", "how", "approach", "method", "style", "research", "sketch", "test"],
      text: "His process in one line: <i>“I sketch, I test, I refine, then I make it simple &amp; effortless.”</i> He starts from research and user needs, explores ideas quickly, tests them, and keeps refining until the experience feels easy and calm.",
      chips: ["Show me his work", "How can I contact him?"],
    },
    {
      keys: ["experience", "years", "past", "before", "career", "background", "company", "companies"],
      text: "• <b>Now:</b> Product Designer at Merlin AI, since 2024<br>• <b>Before:</b> UI/UX Designer at Sublime &amp; IT Guy, 2+ years<br>• <b>Studied:</b> Bachelor of Design at NIFT",
      chips: ["Show me his work", "How can I contact him?"],
    },
    {
      keys: ["study", "studied", "education", "college", "nift", "degree", "university"],
      text: "Pranav studied at <b>NIFT</b> and has a <b>Bachelor of Design</b>.",
      chips: ["Experience", "Show me his work"],
    },
    {
      keys: ["work", "project", "projects", "case", "portfolio", "show", "examples"],
      text: "Here are his case studies:<br>• <a href=\"merlin.html\">Merlin AI</a>: an execution platform for construction<br>• <a href=\"project42.html\">Project42</a>: a public profile experience<br>• <a href=\"sublime.html\">Sublime Life</a>: a clean beauty store",
      chips: ["Tell me about Merlin AI", "How does he work?"],
    },
    {
      keys: ["who", "about", "pranav", "yourself", "introduce", "designer", "hello", "hi", "hey"],
      text: "Pranav is a UI/UX and product designer. He’s currently a <b>Product Designer at Merlin AI</b> (since 2024), and before that spent 2+ years as a UI/UX Designer at <b>Sublime &amp; IT Guy</b>. He studied design at <b>NIFT</b> (Bachelor of Design).",
      chips: ["Show me his work", "How does he work?", "How can I contact him?"],
    },
    {
      keys: ["thank", "thanks", "cool", "great", "nice", "awesome", "bye"],
      text: "You’re welcome! Enjoy looking around. 😊",
      chips: ["Show me his work", "How can I contact him?"],
    },
  ];
  const FALLBACK = {
    text: "I’m not sure about that one, but I can tell you about Pranav’s <b>work</b>, <b>experience</b>, <b>process</b> or how to <b>contact</b> him.",
    chips: ["Who is Pranav?", "Show me his work", "How can I contact him?"],
  };
  const GREETING = {
    text: "Hi, I’m <b>Pixel</b> 👋 Pranav’s portfolio guide. What would you like to know?",
    chips: ["Who is Pranav?", "Show me his work", "Experience", "How can I contact him?"],
  };

  const reply = (q) => {
    const words = q.toLowerCase().replace(/[^a-z0-9\s-]/g, " ").split(/\s+/).filter(Boolean);
    let best = null, score = 0;
    ANSWERS.forEach((a) => {
      const s = a.keys.reduce((n, k) => n + (words.includes(k) ? 2 : words.some((w) => w.startsWith(k) && k.length > 3) ? 1 : 0), 0);
      if (s > score) { score = s; best = a; }
    });
    return best || FALLBACK;
  };

  // ── Robot face (our own drawing) ────────────────────────────
  const face = () =>
    '<svg viewBox="0 0 48 48" aria-hidden="true">' +
      '<line x1="24" y1="9" x2="24" y2="4" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>' +
      '<circle class="ask-ant" cx="24" cy="3.6" r="2.6"/>' +
      '<rect x="7" y="9" width="34" height="29" rx="13" class="ask-head"/>' +
      '<rect x="12" y="15" width="24" height="16" rx="8" class="ask-screen"/>' +
      '<g class="ask-eyes"><circle cx="19" cy="22" r="2.3"/><circle cx="29" cy="22" r="2.3"/></g>' +
      '<path d="M20.5 26.6c2 1.6 5 1.6 7 0" fill="none" stroke-width="1.8" stroke-linecap="round" class="ask-smile"/>' +
      '<rect x="4" y="19" width="3.2" height="8" rx="1.6" class="ask-ear"/><rect x="40.8" y="19" width="3.2" height="8" rx="1.6" class="ask-ear"/>' +
    "</svg>";

  // ── Build the button, greeting bubble and chat panel ────────
  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "ask-btn";
  btn.setAttribute("aria-label", "Ask Pixel, Pranav’s portfolio guide");
  btn.setAttribute("aria-expanded", "false");
  btn.innerHTML = '<span class="ask-bot">' + face() + '</span><span class="ask-name">Ask Pixel</span>';

  const tip = document.createElement("div");
  tip.className = "ask-tip";
  tip.setAttribute("role", "status");
  tip.textContent = "Hi! I’m Pixel, Pranav’s guide. Ask me about his work, experience or how to get in touch.";

  const panel = document.createElement("section");
  panel.className = "ask-panel";
  panel.setAttribute("aria-label", "Chat with Pixel");
  panel.hidden = true;
  panel.innerHTML =
    '<header class="ask-head-bar"><span class="ask-bot ask-bot-sm">' + face() + '</span>' +
      '<div><b>Pixel</b><small><i></i>Pranav’s portfolio guide</small></div>' +
      '<button type="button" class="ask-close" aria-label="Close chat">✕</button></header>' +
    '<div class="ask-log" aria-live="polite"></div>' +
    '<form class="ask-form"><input type="text" placeholder="Ask about Pranav…" aria-label="Your question" autocomplete="off" maxlength="200">' +
      '<button type="submit" aria-label="Send">↑</button></form>';

  document.body.append(tip, panel, btn);
  const log = panel.querySelector(".ask-log");
  const input = panel.querySelector("input");

  const add = (who, html, chips) => {
    const m = document.createElement("div");
    m.className = "ask-msg ask-" + who;
    if (who === "you") m.textContent = html; else m.innerHTML = html;
    log.append(m);
    if (chips && chips.length) {
      const row = document.createElement("div");
      row.className = "ask-chips";
      chips.forEach((c) => {
        const b = document.createElement("button");
        b.type = "button";
        b.textContent = c;
        b.addEventListener("click", () => { row.remove(); ask(c); });
        row.append(b);
      });
      log.append(row);
    }
    log.scrollTop = log.scrollHeight;
  };

  const ask = (q) => {
    q = q.trim();
    if (!q) return;
    log.querySelectorAll(".ask-chips").forEach((r) => r.remove());
    add("you", q);
    const typing = document.createElement("div");
    typing.className = "ask-msg ask-bot-msg ask-typing";
    typing.innerHTML = "<i></i><i></i><i></i>";
    log.append(typing);
    log.scrollTop = log.scrollHeight;
    const r = reply(q);
    setTimeout(() => { typing.remove(); add("bot-msg", r.text, r.chips); }, 550);
  };

  let started = false;
  const open = (on) => {
    panel.hidden = !on;
    btn.setAttribute("aria-expanded", on);
    btn.classList.toggle("is-open", on);
    tip.classList.remove("show");
    if (on) {
      if (!started) { started = true; add("bot-msg", GREETING.text, GREETING.chips); }
      setTimeout(() => input.focus(), 50);
    }
  };

  btn.addEventListener("click", () => open(panel.hidden));
  panel.querySelector(".ask-close").addEventListener("click", () => { open(false); btn.focus(); });
  panel.querySelector(".ask-form").addEventListener("submit", (e) => {
    e.preventDefault();
    ask(input.value);
    input.value = "";
  });
  addEventListener("keydown", (e) => { if (e.key === "Escape" && !panel.hidden) { open(false); btn.focus(); } });

  // Say hello once per visit, a few seconds after the page (and intro) settle
  let greeted = false;
  try { greeted = sessionStorage.getItem("pranav-ask-greeted") === "1"; } catch {}
  if (!greeted) {
    setTimeout(() => {
      if (!panel.hidden) return;
      tip.classList.add("show");
      try { sessionStorage.setItem("pranav-ask-greeted", "1"); } catch {}
      setTimeout(() => tip.classList.remove("show"), 7000);
    }, document.querySelector(".intro") ? 6500 : 3000);
  }
  tip.addEventListener("click", () => open(true));
})();
