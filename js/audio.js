/* One audio element for the whole story. Because there is only one,
   two songs can never play at once: a change is fade out, swap, fade in. */
(function () {
  "use strict";
  const cfg = window.SOUNDTRACK;
  if (!cfg || !cfg.tracks.length || !window.Audio) return;

  const tracks = cfg.tracks.map((t) => {
    const [m, s] = String(t.start || "0:00").split(":").map(Number);
    return Object.assign({}, t, { at: m * 60 + s, url: cfg.folder + t.file });
  });
  const store = {
    get(k) { try { return sessionStorage.getItem(k); } catch (e) { return null; } },
    set(k, v) { try { sessionStorage.setItem(k, v); } catch (e) { /* private mode */ } }
  };

  const audio = new Audio();
  audio.preload = "none";

  let choice = store.get("aw-sound");          // "sound" | "silent" | null
  let muted = store.get("aw-muted") === "1";
  let wantPlay = false;                        // what the visitor has asked for
  let wanted = 0;                              // song for the chapter on screen
  let loaded = null;                           // song in the audio element
  let atEnd = false, playAtEnd = false;
  const missing = [], failed = [], position = [];  // failed: retried on the next visit
  const broken = (i) => !!(missing[i] || failed[i]);

  /* ---------- volume ----------
     iPhones ignore audio.volume, so fades go through Web Audio where possible. */
  let ctx = null, gain = null, level = 0;
  function connect() {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (ctx || !AC || location.protocol === "file:") return;
    try {
      /* lets sound play with the iPhone ring switch on silent (Safari 16.4+) */
      if (navigator.audioSession) navigator.audioSession.type = "playback";
      const c = new AC(), g = c.createGain();
      g.gain.value = 0;
      c.createMediaElementSource(audio).connect(g).connect(c.destination);
      ctx = c; gain = g;
    } catch (e) { ctx = gain = null; }
  }
  function wake() { if (ctx && ctx.state !== "running") ctx.resume().catch(() => {}); }
  function setLevel(v) {
    level = v;
    const out = muted ? 0 : v * cfg.volume;
    if (gain) gain.gain.value = out;
    else audio.volume = Math.max(0, Math.min(1, out));
    audio.muted = muted;
  }

  let stopFade = null;
  function fade(to, seconds) {                 // resolves false if interrupted
    if (stopFade) stopFade();
    return new Promise((done) => {
      const from = level, t0 = performance.now();
      if (from === to) return done(true);
      const id = setInterval(() => {
        const k = Math.min(1, (performance.now() - t0) / (seconds * 1000));
        setLevel(from + (to - from) * k);
        if (k === 1) { clearInterval(id); stopFade = null; done(true); }
      }, 30);
      stopFade = () => { clearInterval(id); stopFade = null; done(false); };
    });
  }

  /* ---------- playback ---------- */
  let pending = null, ourPause = false;
  const shouldPlay = () => wantPlay && !document.hidden && (!atEnd || playAtEnd) && !broken(wanted);

  function quietPause() { if (!audio.paused) { ourPause = true; audio.pause(); } }
  function remember() {
    if (loaded === null) return;
    const t = audio.currentTime;
    if (t > tracks[loaded].at && !(audio.duration - t < 8)) position[loaded] = t;
    else if (t > tracks[loaded].at) delete position[loaded];
  }
  function load(i) {
    remember();
    loaded = i;
    audio.src = tracks[i].url + "#t=" + (position[i] || tracks[i].at);
  }
  function fail(i) {
    if (loaded !== i) return;
    failed[i] = true;
    loaded = null;                             // so it is fetched afresh next time
  }
  function play() {
    const i = loaded;
    pending = audio.play().then(() => true, (err) => {
      if (err.name === "NotAllowedError") wantPlay = false;      // browser said no
      else if (err.name !== "AbortError") fail(i);               // missing or damaged
      render();
      return false;
    });
    return pending;
  }

  let running = false, again = false;
  async function sync() {
    again = true;
    if (running) return;
    running = true;
    while (again) { again = false; await step(); }
    running = false;
    render();
  }
  async function step() {
    if (!shouldPlay()) {
      if (audio.paused) return;
      const ending = atEnd && wantPlay && !document.hidden && !broken(wanted);
      if (await fade(0, ending ? cfg.endFade : broken(wanted) ? cfg.fadeOut : 0.3)) {
        if (!shouldPlay()) quietPause();
      } else again = true;
      return;
    }
    if (loaded !== wanted) {
      if (!audio.paused) {
        if (!(await fade(0, cfg.fadeOut))) { again = true; return; }
        quietPause();
      }
      if (!shouldPlay()) return;
      load(wanted);
    }
    if (audio.paused) { setLevel(0); if (!(await play())) return; }
    else if (pending && !(await pending)) return;
    if (loaded !== wanted || !shouldPlay()) { again = true; return; }
    await fade(1, cfg.fadeIn);
  }
  /* something the player depends on has changed */
  function changed() {
    if (stopFade) stopFade();
    if (loaded !== null && loaded !== wanted && audio.readyState < 3) quietPause(); // drop a slow load
    render();
    sync();
  }

  /* these two run inside a tap, which iPhones require for the first play() */
  function userPlay() {
    wantPlay = true;
    playAtEnd = atEnd;
    connect(); wake();
    if (audio.paused && shouldPlay()) {
      if (loaded !== wanted) load(wanted);
      setLevel(0);
      play();
    }
    changed();
  }
  function userPause() {
    wantPlay = false;
    if (stopFade) stopFade();
    quietPause();
    changed();
  }

  audio.addEventListener("loadedmetadata", () => {
    const from = position[loaded] || tracks[loaded].at;
    if (audio.currentTime < from - 0.5) audio.currentTime = from;
  });
  audio.addEventListener("ended", () => {       // long reader: start the same part again
    delete position[loaded];
    audio.currentTime = tracks[loaded].at;
    if (shouldPlay()) play();
  });
  audio.addEventListener("error", () => { if (loaded !== null) { fail(loaded); changed(); } });
  audio.addEventListener("pause", () => {
    if (ourPause) ourPause = false;
    else if (!audio.ended && !document.hidden && !audio.error) wantPlay = false; // lock screen, headphones
    render();
  });
  audio.addEventListener("playing", () => { if (!wantPlay && !audio.paused && !document.hidden) wantPlay = true; render(); }); // lock-screen play

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) { if (stopFade) stopFade(); quietPause(); }
    else { wake(); changed(); }
  });

  /* ---------- which chapter is on screen ---------- */
  const trackFor = (ch) => Math.max(0, tracks.findIndex((t) => t.chapters.includes(ch)));
  const onScreen = (s) => { s = s || window.page.state(); return trackFor(s.marks.chapters[s.index].n); };
  const isEnd = (s) => s.marks.end.top - s.y <= s.h * 0.35;

  let candidate = null, timer = 0;
  function look(s) {
    const end = isEnd(s);
    if (end !== atEnd) { atEnd = end; playAtEnd = false; changed(); }
    const next = onScreen(s);
    if (next === candidate) return;
    candidate = next;
    clearTimeout(timer);
    if (next !== wanted) timer = setTimeout(() => { delete failed[wanted]; wanted = next; changed(); announce(); }, cfg.settle);
  }

  /* ---------- controller ---------- */
  const el = (html) => { const d = document.createElement("div"); d.innerHTML = html.trim(); return d.firstChild; };
  const player = el(`
    <div id="player" hidden>
      <button type="button" class="pl-disc" aria-expanded="false" aria-controls="pl-panel">
        <span class="pl-eq" aria-hidden="true"><i></i><i></i><i></i></span>
      </button>
      <div class="pl-panel" id="pl-panel" hidden>
        <p class="pl-song" aria-live="polite"><b></b><span></span></p>
        <button type="button" class="pl-play"></button>
        <button type="button" class="pl-mute"></button>
      </div>
    </div>`);
  document.body.appendChild(player);
  /* using the music button must not pause the credits roll */
  ["touchstart", "mousedown", "wheel"].forEach((ev) => player.addEventListener(ev, (e) => e.stopPropagation(), { passive: true }));
  const q = (s) => player.querySelector(s);
  const disc = q(".pl-disc"), panel = q(".pl-panel"), playBtn = q(".pl-play"), muteBtn = q(".pl-mute");
  const svg = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
  const ICON = {
    play: svg("M8 5.5v13l11-6.5z"), pause: svg("M7 5h3.5v14H7zm6.5 0H17v14h-3.5z"),
    sound: svg("M4 9v6h4l5 4V5L8 9zm11 0a4 4 0 0 1 0 6v-1.8a2.3 2.3 0 0 0 0-2.4z"),
    muted: svg("M4 9v6h4l5 4V5L8 9zm11.3.3 1.8 1.8 1.8-1.8 1 1-1.8 1.8 1.8 1.8-1 1-1.8-1.8-1.8 1.8-1-1 1.8-1.8-1.8-1.8z")
  };

  function render() {
    const t = tracks[wanted], playing = !audio.paused && wantPlay;
    player.hidden = !choice || broken(wanted) || !!document.getElementById("gate");
    player.classList.toggle("is-playing", playing && !muted);
    q(".pl-song b").textContent = t.title;
    q(".pl-song span").textContent = t.artist || "";
    const set = (b, icon, label) => { if (b.dataset.i !== icon) { b.dataset.i = icon; b.innerHTML = ICON[icon]; } b.setAttribute("aria-label", label); };
    set(playBtn, wantPlay ? "pause" : "play", wantPlay ? "Pause music" : "Play music");
    set(muteBtn, muted ? "muted" : "sound", muted ? "Unmute music" : "Mute music");
    muteBtn.setAttribute("aria-pressed", String(muted));
    disc.setAttribute("aria-label", `Music: ${t.title}${t.artist ? ", " + t.artist : ""}. ${playing ? (muted ? "Muted" : "Playing") : "Paused"}`);
  }

  let closer = 0;
  function open(yes, ms) {
    clearTimeout(closer);
    panel.hidden = !yes;
    disc.setAttribute("aria-expanded", String(yes));
    if (yes && ms) closer = setTimeout(() => (panel.contains(document.activeElement) ? open(true, ms) : open(false)), ms);
  }
  const announce = () => { if (wantPlay && !player.hidden) open(true, 3200); };

  disc.addEventListener("click", () => open(panel.hidden, 6000));
  playBtn.addEventListener("click", () => { wantPlay ? userPause() : userPlay(); open(true, 6000); });
  muteBtn.addEventListener("click", () => {
    muted = !muted;
    store.set("aw-muted", muted ? "1" : "0");
    setLevel(level); wake(); render(); open(true, 6000);
  });
  document.addEventListener("click", (e) => { if (!player.contains(e.target)) open(false); });
  addEventListener("keydown", (e) => { if (e.key === "Escape") open(false); });

  /* ---------- opening choice, asked once per visit ---------- */
  function showGate() {
    const gate = el(`
      <div id="gate" role="dialog" aria-modal="true" aria-labelledby="gate-t">
        <p id="gate-t">Aaliyah Wrapped 2026</p>
        <button type="button" class="g-on">Experience with sound</button>
        <button type="button" class="g-off">Continue without sound</button>
      </div>`);
    const behind = Array.from(document.querySelectorAll("body > nav, body > main"));
    behind.forEach((n) => (n.inert = true));
    document.documentElement.classList.add("gated");
    document.body.appendChild(gate);
    const close = (picked) => {
      choice = picked;
      store.set("aw-sound", picked);
      gate.remove();
      behind.forEach((n) => (n.inert = false));
      document.documentElement.classList.remove("gated");
      wanted = candidate = onScreen();
      if (picked === "sound") { userPlay(); announce(); } else render();
    };
    gate.querySelector(".g-on").addEventListener("click", (e) => { e.stopPropagation(); close("sound"); });
    gate.querySelector(".g-off").addEventListener("click", (e) => { e.stopPropagation(); close("silent"); });
    gate.querySelector(".g-on").focus({ preventScroll: true });
    return close;
  }

  wanted = candidate = onScreen();
  const closeGate = choice ? null : showGate();
  render();
  window.page.on(look);

  /* skip songs that are not there; asks for headers only, downloads nothing */
  Promise.all(location.protocol === "file:" ? [] : tracks.map((t, i) =>
    fetch(t.url, { method: "HEAD" }).then((r) => { if (!r.ok) missing[i] = true; }).catch(() => {})
  )).then(() => {
    if (closeGate && document.getElementById("gate") && tracks.every((t, i) => missing[i])) closeGate("silent");
    render();
  });

  window.soundtrack = {
    state: () => ({
      choice, wantPlay, muted, atEnd, wanted: tracks[wanted].file, loaded: loaded === null ? null : tracks[loaded].file,
      paused: audio.paused, time: audio.currentTime, level, gain: gain ? gain.gain.value : audio.volume, webAudio: !!gain
    }),
    element: audio
  };
})();
