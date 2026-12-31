/* Plays a song from a decoded Web Audio buffer, so it can fade on iPhone without routing
   an <audio> element through Web Audio. It behaves like the parts of an audio element that
   js/audio.js uses. Only one song is held decoded at a time; the files themselves are kept. */
(function () {
  "use strict";
  const files = new Map();                       // url -> the downloaded file
  const fetchFile = (url) => {
    let job = files.get(url);
    if (!job) {
      job = fetch(url).then((r) => { if (!r.ok) throw new Error("HTTP " + r.status); return r.arrayBuffer(); });
      job.catch(() => files.delete(url));
      files.set(url, job);
    }
    return job;
  };

  window.BufferPlayer = function (context, output) {
    const listeners = {};
    const emit = (type) => (listeners[type] || []).forEach((fn) => fn());
    let url = "", offset = 0, buffer = null, node = null, startedAt = 0, asked = null;

    const now = () => (node ? Math.max(0, offset + context().currentTime - startedAt) : offset);
    function stop() {
      if (!node) return;
      const old = node;
      offset = now();
      node = null;
      old.onended = null;
      old.stop();
      old.disconnect();
    }
    function start() {
      const n = context().createBufferSource();
      n.buffer = buffer;
      n.connect(output());
      n.onended = () => {                        // only reached when the song runs out
        if (node !== n) return;
        node = null;
        offset = buffer.duration;
        player.paused = true;
        player.ended = true;
        emit("ended");
      };
      startedAt = context().currentTime;
      n.start(0, Math.min(offset, buffer.duration - 0.05));
      node = n;
    }
    function failed(code) {
      player.paused = true;
      player.error = { code };
      emit("error");
      return Promise.reject(new DOMException("song did not load", "NotSupportedError"));
    }
    const stopped = () => new DOMException("playback stopped", "AbortError");

    const player = {
      preload: "none", volume: 1, muted: false, paused: true, ended: false, error: null, readyState: 0,
      addEventListener(type, fn) { (listeners[type] = listeners[type] || []).push(fn); },
      get src() { return url; },
      set src(value) {
        stop();
        const [path, at] = String(value).split("#t=");
        url = path; offset = Number(at) || 0;
        buffer = null; asked = null;
        player.paused = true; player.ended = false; player.error = null; player.readyState = 0;
      },
      get duration() { return buffer ? buffer.duration : NaN; },
      get currentTime() { return now(); },
      set currentTime(t) {
        const running = !!node;
        stop();
        offset = t;
        player.ended = false;
        if (running) start();
      },
      play() {
        if (!player.paused) return asked || Promise.resolve();
        player.paused = false; player.ended = false;
        const want = url;
        if (buffer) { start(); Promise.resolve().then(() => emit("playing")); return Promise.resolve(); }
        const ticket = {};
        player.ticket = ticket;
        const current = () => player.ticket === ticket && url === want && !player.paused;
        asked = fetchFile(want).then(
          (file) => {
            if (!current()) throw stopped();
            return context().decodeAudioData(file.slice(0)).then((decoded) => {
              if (!current()) throw stopped();
              buffer = decoded;
              player.readyState = 4;
              emit("loadedmetadata");
              start();
              emit("playing");
            }, (e) => { if (!current()) throw stopped(); files.delete(want); return failed(3); });
          },
          () => { if (!current()) throw stopped(); return failed(2); });
        return asked;
      },
      pause() {
        if (player.paused) return;
        stop();
        player.paused = true; player.ticket = null; asked = null;
        Promise.resolve().then(() => emit("pause"));
      },
      removeAttribute() { player.src = ""; buffer = null; },
      load() {}
    };
    return player;
  };
  window.BufferPlayer.preload = (path) => { fetchFile(path).catch(() => {}); };
})();
