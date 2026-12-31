/* One audio element for the whole story. Because there is only one,
   two songs can never play at once: a change is fade out, swap, fade in.
   play() is only ever called by request(), so there is never more than one
   playback request waiting. A song that fails stays retryable. */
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

  let audio = null;                            // the one element (see makeElement)
  let choice = store.get("aw-sound");          // "sound" | "silent" | null
  let muted = store.get("aw-muted") === "1";
  let wantPlay = false;                        // what the visitor has asked for
  let wanted = 0;                              // song for the chapter on screen
  let loaded = null;                           // song in the audio element
  let atEnd = false, playAtEnd = false;
  let req = null;                              // the playback request in flight, if any
  let heard = false;                           // the element is playing, so a pause now came from outside
  let stalled = false, started = false;        // waiting for data; something has played this visit
  let note = null;                             // "blocked" | "resume": why a tap is needed
  const problem = {};                          // track -> "network" | "missing" | "invalid", until retried
  const position = [];

  /* ---------- volume ----------
     iPhones ignore audio.volume, so fades there need Web Audio. Routing the audio element
     into it left songs silent on a real phone, so on iOS the songs are played from decoded
     buffers instead (js/buffer-player.js). ?fade=0 on the link gives the plain element
     (no fades). Elsewhere the element is routed, once the context is really running. */
  const AC = window.AudioContext || window.webkitAudioContext;
  const IOS = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const canRoute = !!AC && !IOS && location.protocol !== "file:";
  /* Before iOS 16.4 the ring switch would silence buffers, so those phones get the plain element.
     ?fade=1 tries the buffers on any other browser. */
  const asked = (/[?&]fade=([01])\b/.exec(location.search) || [])[1];
  const buffered = !!AC && !!window.BufferPlayer && location.protocol !== "file:" &&
    (IOS ? !!navigator.audioSession && asked !== "0" : asked === "1");
  let ctx = null, gain = null, level = 0;
  let noRoute = false, stuck = false;          // stuck: even a tap could not wake the context

  const awake = () => !!ctx && ctx.state === "running";
  function connect() {
    if (gain || !awake()) return;
    try {
      const g = ctx.createGain();
      g.gain.value = 0;
      g.connect(ctx.destination);
      ctx.createMediaElementSource(audio).connect(g);
      gain = g;
      setLevel(level);
    } catch (e) { noRoute = true; }            // the plain element still works
  }
  function unlock() {                          // call inside a tap
    if (buffered) return unlockBuffers();
    if (!canRoute || noRoute) return;
    try {
      if (!ctx) { ctx = new AC(); ctx.addEventListener("statechange", contextChanged); }
      if (awake()) connect(); else ctx.resume().then(connect, () => {});
    } catch (e) { noRoute = true; }
  }
  function unlockBuffers() {
    if (noRoute) return;
    try {
      if (navigator.audioSession) navigator.audioSession.type = "playback";
      if (!ctx) {
        ctx = new AC();
        ctx.addEventListener("statechange", contextChanged);
        gain = ctx.createGain();
        gain.gain.value = 0;
        gain.connect(ctx.destination);
        const tick = ctx.createBufferSource();        // one silent sample, started inside the tap
        tick.buffer = ctx.createBuffer(1, 1, 22050);
        tick.connect(ctx.destination);
        tick.start(0);
      }
      if (!awake()) ctx.resume().catch(() => {});
    } catch (e) { dropBuffers(); }
  }
  function dropBuffers() {                     // Web Audio unusable: the plain element instead
    noRoute = true; gain = null; ctx = null; loaded = null;
    audio = makeElement();
  }
  function contextChanged() {
    if (awake()) connect();
    else if (gain && !audio.paused && !document.hidden) changed();   // wake it, or ask for a tap
  }
  /* true once sound can be heard: always for the plain element */
  function audible(ms) {
    if (!gain || awake()) return Promise.resolve(true);
    return new Promise((done) => {
      const t = setTimeout(() => done(awake()), ms);
      const end = () => { clearTimeout(t); done(awake()); };
      ctx.resume().then(end, end);
    });
  }
  /* Web Audio will not wake: drop it, and the element tied to it, for ordinary playback */
  function goPlain() {
    remember();
    const old = audio;
    req = null; heard = false; loaded = null; gain = null; noRoute = true; stuck = false;
    audio = makeElement();
    old.pause(); old.removeAttribute("src"); old.load();
    ctx.close().catch(() => {});
    ctx = null;
  }
  function setLevel(v) {
    level = v;
    const out = muted ? 0 : Math.max(0, Math.min(1, v * cfg.volume));
    if (gain) { gain.gain.value = out; audio.volume = 1; }
    else audio.volume = out;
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
  const shouldPlay = () => wantPlay && !document.hidden && (!atEnd || playAtEnd) && !problem[wanted];
  let tapped = false;                          // the attempt under way began with a tap

  function quietPause() {                      // our own pause
    heard = false; req = null;
    if (!audio.paused) audio.pause();
  }
  function remember() {
    if (loaded === null) return;
    const t = audio.currentTime;
    if (t > tracks[loaded].at && !(audio.duration - t < 8)) position[loaded] = t;
    else if (t > tracks[loaded].at) delete position[loaded];
  }
  function load(i) {
    remember();
    req = null; heard = false;                 // anything still waiting belongs to the old song
    loaded = i;
    audio.src = tracks[i].url + "#t=" + (position[i] || tracks[i].at);
    if (buffered && tracks[i + 1]) window.BufferPlayer.preload(tracks[i + 1].url);   // the file, ahead of time
  }

  /* the only place play() is called; resolves "ok" | "blocked" | "aborted" | "failed" | "stale" */
  function request() {
    if (req) return req.promise;               // already asking: never ask twice
    const r = (req = {}), i = loaded;
    let p;
    try { p = audio.play(); } catch (e) { p = Promise.reject(e); }
    const giveUp = setTimeout(() => { if (req === r && audio.readyState < 3) { fail(i); changed(); } }, 20000);
    r.promise = Promise.resolve(p).then(() => "ok", (err) => {
      if (req !== r) return "stale";
      if (err.name === "NotAllowedError") { wantPlay = false; note = started ? "resume" : "blocked"; show(); return "blocked"; }
      if (err.name === "AbortError") return "aborted";
      fail(i);
      return "failed";
    }).then((result) => {
      clearTimeout(giveUp);
      if (req === r) req = null;
      render();
      return result;
    });
    return r.promise;
  }

  /* a song that did not load: keep the player, say so, and let it be tried again */
  function fail(i) {
    if (loaded !== i) return;
    const code = audio.error && audio.error.code;
    remember();
    quietPause();
    loaded = null;                             // so it is fetched afresh next time
    problem[i] = code === 3 ? "invalid" : "network";
    if (buffered && code === 3) stuck = true;  // could not be decoded: the next tap uses the plain element
    show();
    /* only a clear "not found" from the server means the file is missing */
    fetch(tracks[i].url, { method: "HEAD", cache: "no-store" })
      .then((r) => { if (problem[i] && (r.status === 404 || r.status === 410)) { problem[i] = "missing"; render(); } })
      .catch(() => {});
  }

  let running = false, again = false;
  async function sync() {
    again = true;
    if (running) return;
    running = true;
    try { while (again) { again = false; await step(); } }
    finally { running = false; }
    render();
  }
  async function step() {
    if (!shouldPlay()) {
      if (audio.paused) return;
      const ending = atEnd && wantPlay && !document.hidden && !problem[wanted];
      if (await fade(0, ending ? cfg.endFade : 0.3)) {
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
    if (audio.paused) { setLevel(0); request(); }
    if (req) {
      const result = await req.promise;
      if (result !== "ok") {
        if (loaded !== wanted) again = true;
        else if (result === "aborted" && !again && shouldPlay()) wantPlay = false;   // stopped from outside
        return;
      }
    }
    if (loaded !== wanted || !shouldPlay()) { again = true; return; }
    if (!(await audible(1000))) {              // never leave it "playing" in silence
      quietPause();
      wantPlay = false; note = "resume"; stuck = tapped;
      show();
      return;
    }
    if (loaded !== wanted || !shouldPlay()) { again = true; return; }
    tapped = false; note = null;
    render();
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
    note = null;
    tapped = true;
    delete problem[wanted];                    // a tap is always a fresh try
    if (gain && stuck) goPlain();
    unlock();
    if (audio.paused && shouldPlay()) {
      if (loaded !== wanted) load(wanted);
      setLevel(0);
      request();                               // made here, while the tap still counts
    }
    changed();
  }
  function userPause() {
    wantPlay = false;
    note = null;
    if (stopFade) stopFade();
    quietPause();
    changed();
  }

  function makeElement() {
    const a = buffered && !noRoute ? window.BufferPlayer(() => ctx, () => gain) : new Audio();
    a.preload = "none";
    const on = (type, fn) => a.addEventListener(type, () => { if (a === audio) fn(); });
    on("loadedmetadata", () => {
      const from = position[loaded] || tracks[loaded].at;
      if (a.currentTime < from - 0.5) a.currentTime = from;
    });
    on("ended", () => {                        // long reader: start the same part again
      delete position[loaded];
      heard = false;
      a.currentTime = tracks[loaded].at;
      if (shouldPlay()) request();
    });
    on("error", () => { if (loaded !== null && a.error && a.error.code !== 1) { fail(loaded); changed(); } });
    on("waiting", () => { stalled = true; render(); });
    on("pause", () => {                        // lock screen, headphones, a phone call
      if (heard && !a.ended && !a.error && !document.hidden) wantPlay = false;
      heard = false;
      render();
    });
    on("playing", () => {
      heard = true; started = true; stalled = false;
      if (!wantPlay && !a.paused && !document.hidden) { wantPlay = true; note = null; }   // lock-screen play
      if (gain && !awake()) changed(); else render();
    });
    return a;
  }
  audio = makeElement();
  if (buffered && choice !== "silent") window.BufferPlayer.preload(tracks[0].url);   // ready for the first tap

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) { if (stopFade) stopFade(); quietPause(); render(); }
    else changed();
  });
  addEventListener("pageshow", (e) => { if (e.persisted) changed(); });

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
    if (next !== wanted) timer = setTimeout(() => { delete problem[wanted]; wanted = next; changed(); announce(); }, cfg.settle);
  }

  /* ---------- controller ---------- */
  const el = (html) => { const d = document.createElement("div"); d.innerHTML = html.trim(); return d.firstChild; };
  const player = el(`
    <div id="player" hidden>
      <button type="button" class="pl-disc" aria-expanded="false" aria-controls="pl-panel">
        <span class="pl-eq" aria-hidden="true"><i></i><i></i><i></i></span>
        <span class="pl-off" aria-hidden="true"></span>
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

  q(".pl-off").innerHTML = ICON.muted;
  const SAY = {
    blocked: "Tap play to start",
    resume: "Tap play to resume",
    network: "Didn\u2019t load. Tap play",
    missing: "Song file missing",
    invalid: "Song can\u2019t be played"
  };

  function render() {
    const t = tracks[wanted], bad = problem[wanted];
    const msg = bad ? SAY[bad] : !wantPlay && note ? SAY[note] : "";
    const playing = !audio.paused && heard && !stalled && wantPlay && !msg;   // only once it really is
    const loading = !playing && !audio.paused && wantPlay && !msg;
    player.hidden = !choice || !!document.getElementById("gate");
    player.classList.toggle("is-playing", playing && !muted);
    player.classList.toggle("is-muted", muted);
    player.classList.toggle("is-alert", !!msg);
    const text = (sel, v) => { const n = q(sel); if (n.textContent !== v) n.textContent = v; };
    text(".pl-song b", t.title);
    text(".pl-song span", msg || t.artist || "");
    const set = (b, icon, label) => { if (b.dataset.i !== icon) { b.dataset.i = icon; b.innerHTML = ICON[icon]; } b.setAttribute("aria-label", label); };
    const on = wantPlay && !bad;
    set(playBtn, on ? "pause" : "play", on ? "Pause music" : bad ? "Try the music again" : "Play music");
    set(muteBtn, muted ? "muted" : "sound", muted ? "Unmute music" : "Mute music");
    muteBtn.setAttribute("aria-pressed", String(muted));
    const status = msg || (playing ? (muted ? "Muted" : "Playing") : loading ? "Loading" : muted ? "Paused, muted" : "Paused");
    disc.setAttribute("aria-label", `Music: ${t.title}${t.artist ? ", " + t.artist : ""}. ${status}`);
  }

  let closer = 0;
  function open(yes, ms) {
    clearTimeout(closer);
    panel.hidden = !yes;
    disc.setAttribute("aria-expanded", String(yes));
    if (yes && ms) closer = setTimeout(() => (panel.contains(document.activeElement) ? open(true, ms) : open(false)), ms);
  }
  const announce = () => { if (wantPlay && !player.hidden) open(true, 3200); };
  const show = () => { render(); if (!player.hidden) open(true, 6000); };   // something needs a tap

  disc.addEventListener("click", () => open(panel.hidden, 6000));
  playBtn.addEventListener("click", () => { wantPlay && !problem[wanted] ? userPause() : userPlay(); open(true, 6000); });
  muteBtn.addEventListener("click", () => {
    muted = !muted;
    store.set("aw-muted", muted ? "1" : "0");
    setLevel(level);
    if (!muted && wantPlay) { unlock(); if (gain && !awake()) changed(); }
    render(); open(true, 6000);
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
      if (picked === "sound") {
        muted = false; store.set("aw-muted", "0");       // "with sound" means with sound
        userPlay(); announce();
      } else render();
    };
    gate.querySelector(".g-on").addEventListener("click", (e) => { e.stopPropagation(); close("sound"); });
    gate.querySelector(".g-off").addEventListener("click", (e) => { e.stopPropagation(); close("silent"); });
    gate.querySelector(".g-on").focus({ preventScroll: true });
  }

  wanted = candidate = onScreen();
  if (!choice) showGate();
  render();
  window.page.on(look);

  window.soundtrack = {
    state: () => ({
      choice, wantPlay, muted, atEnd, wanted: tracks[wanted].file, loaded: loaded === null ? null : tracks[loaded].file,
      paused: audio.paused, time: audio.currentTime, level, gain: gain ? gain.gain.value : audio.volume, webAudio: !!gain,
      context: ctx ? ctx.state : null, note, problem: problem[wanted] || null, pending: !!req
    }),
    get element() { return audio; }
  };
})();
