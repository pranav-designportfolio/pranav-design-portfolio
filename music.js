// Music on / off button in the nav (icon only), playing calm ambient music made
// live in the browser with Web Audio: slow, soft chords, a few gentle melody notes,
// a deep bass, faint vinyl texture and a wide reverb. No drums, no audio file,
// nothing copyrighted.
// Off by default. When a visitor turns it on, the choice is remembered for the
// visit; on the next page it resumes on their first click or key press
// (browsers only let sound start after the visitor interacts with the page).
(() => {
  const actions = document.querySelector(".nav-actions");
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!actions || !AC) return;

  const KEY = "pranav-music";
  const wantOn = (() => { try { return sessionStorage.getItem(KEY) === "on"; } catch { return false; } })();
  const save = (v) => { try { sessionStorage.setItem(KEY, v); } catch {} };

  // ── The button: equaliser bars only ─────────────────────────
  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "music-toggle";
  btn.innerHTML = '<span class="music-bars" aria-hidden="true"><i></i><i></i><i></i><i></i></span>';
  actions.insertBefore(btn, actions.querySelector(".theme-toggle"));
  const show = (on) => {
    btn.classList.toggle("is-on", on);
    btn.setAttribute("aria-pressed", on);
    btn.setAttribute("aria-label", on ? "Turn music off" : "Turn music on");
    btn.title = on ? "Music on: click to turn off" : "Play calm music";
  };

  // ── The music ───────────────────────────────────────────────
  const BPM = 56;
  const BEAT = 60 / BPM;          // one beat in seconds
  // Chords, one per bar (4 beats), as MIDI notes: Dmaj9 → Bm9 → Gmaj7 → A13sus
  const CHORDS = [
    [50, 57, 61, 64, 66],
    [47, 54, 57, 61, 62],
    [43, 50, 54, 57, 62],
    [45, 52, 55, 59, 66],
  ];
  const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);

  let ctx, master, bus, verb, noise, crackleSrc, sched, nextT = 0, beat = 0, playing = false;

  const makeReverb = () => {
    const len = ctx.sampleRate * 3.4;
    const buf = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let c = 0; c < 2; c++) {
      const d = buf.getChannelData(c);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.6);
    }
    const r = ctx.createConvolver();
    r.buffer = buf;
    return r;
  };

  const build = () => {
    try { ctx = new AC({ latencyHint: "playback" }); } catch { ctx = new AC(); }
    master = ctx.createGain();
    master.gain.value = 0;
    const warm = ctx.createBiquadFilter();       // takes the edge off, lo-fi style
    warm.type = "lowpass";
    warm.frequency.value = 1700;
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -20;
    comp.ratio.value = 3;
    master.connect(warm).connect(comp).connect(ctx.destination);
    bus = ctx.createGain();
    verb = makeReverb();
    const wet = ctx.createGain();
    wet.gain.value = 0.55;
    bus.connect(master);
    bus.connect(verb);
    verb.connect(wet).connect(master);
    // a shared white-noise buffer for hats, snare and vinyl crackle
    noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const nd = noise.getChannelData(0);
    for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
  };

  // Vinyl crackle: sparse noise ticks through a band-pass, quiet, always running
  const startCrackle = () => {
    const len = ctx.sampleRate * 3;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() < 0.0009 ? (Math.random() * 2 - 1) * 0.9 : (Math.random() * 2 - 1) * 0.012;
    crackleSrc = ctx.createBufferSource();
    crackleSrc.buffer = buf;
    crackleSrc.loop = true;
    const bp = ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.value = 3200;
    const g = ctx.createGain();
    g.gain.value = 0.12;
    crackleSrc.connect(bp).connect(g).connect(master);
    crackleSrc.start();
  };

  // Soft electric-piano-ish chord: sine + a quiet octave, slow attack, long release
  const keys = (note, t, len, vel) => {
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vel, t + 0.9);
    g.gain.exponentialRampToValueAtTime(vel * 0.5, t + 3);
    g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    g.connect(bus);
    [[1, "sine", 0], [2, "triangle", 4]].forEach(([mul, type, det], i) => {
      const o = ctx.createOscillator();
      o.type = type;
      o.frequency.value = hz(note) * mul;
      o.detune.value = det + (Math.random() * 6 - 3);   // a touch of wobble, like old tape
      const og = ctx.createGain();
      og.gain.value = i ? 0.18 : 1;
      o.connect(og).connect(g);
      o.start(t);
      o.stop(t + len + 0.05);
    });
  };

  const bass = (note, t, len) => {
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(0.14, t + 0.6);
    g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    const o = ctx.createOscillator();
    o.type = "sine";
    o.frequency.value = hz(note - 12);
    o.connect(g).connect(master);
    o.start(t);
    o.stop(t + len + 0.05);
  };

  // Look-ahead scheduler: queue the next beats a little before they are due
  const schedule = () => {
    while (nextT < ctx.currentTime + 0.25) {
      const t = nextT;
      const inBar = beat % 4;
      const chord = CHORDS[Math.floor(beat / 4) % CHORDS.length];
      if (inBar === 0) {
        chord.forEach((n, i) => keys(n, t + i * 0.09, BEAT * 5.5, 0.06));   // gently rolled chord
        bass(chord[0], t, BEAT * 4.5);
      }
      // a few soft, unhurried melody notes from the chord, an octave up
      if (inBar === 1 && Math.random() < 0.7) keys(chord[2 + Math.floor(Math.random() * 3)] + 12, t + BEAT * 0.3, BEAT * 3, 0.035);
      if (inBar === 3 && Math.random() < 0.5) keys(chord[3] + 12, t, BEAT * 3, 0.03);
      nextT += BEAT;
      beat++;
    }
  };

  const start = async () => {
    if (!ctx) { build(); startCrackle(); }
    // iOS only unlocks audio when a sound starts inside the tap: play one silent sample
    const blip = ctx.createBufferSource();
    blip.buffer = ctx.createBuffer(1, 1, 22050);
    blip.connect(ctx.destination);
    blip.start(0);
    try { await ctx.resume(); } catch {}
    if (playing) return;
    playing = true;
    master.gain.cancelScheduledValues(ctx.currentTime);
    master.gain.setTargetAtTime(0.75, ctx.currentTime, 1.2);
    nextT = ctx.currentTime + 0.05;
    beat = 0;
    clearInterval(sched);
    sched = setInterval(schedule, 100);
    schedule();
  };

  const stop = () => {
    if (!ctx || !playing) return;
    playing = false;
    clearInterval(sched);
    master.gain.cancelScheduledValues(ctx.currentTime);
    master.gain.setTargetAtTime(0, ctx.currentTime, 0.35);
    setTimeout(() => { if (!playing) ctx.suspend(); }, 1600);
  };

  btn.addEventListener("click", () => {
    const on = !btn.classList.contains("is-on");
    show(on);
    save(on ? "on" : "off");
    on ? start() : stop();
  });

  // Visitor turned music on earlier in this visit: resume on their first interaction here
  if (wantOn) {
    show(true);
    const resume = (e) => {
      if (e.target.closest && e.target.closest(".music-toggle")) return; // the button handles itself
      if (btn.classList.contains("is-on")) start();
      removeEventListener("pointerdown", resume, true);
      removeEventListener("keydown", resume, true);
    };
    addEventListener("pointerdown", resume, true);
    addEventListener("keydown", resume, true);
  } else {
    show(false);
  }

  // Pause while the tab is hidden, pick up again when it comes back
  document.addEventListener("visibilitychange", () => {
    if (!ctx || !playing) return;
    if (document.hidden) { clearInterval(sched); ctx.suspend(); }
    else { ctx.resume().then(() => { nextT = ctx.currentTime + 0.05; sched = setInterval(schedule, 100); }); }
  });
})();
