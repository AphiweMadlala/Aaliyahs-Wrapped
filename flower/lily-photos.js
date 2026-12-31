/* A tap target on each of the seven open lilies. It draws nothing on the flower and has no
   loop of its own: the renderer hands over its camera after each frame it draws.
   All seven open one shared collection, listed in data/lilies.js. */
(function () {
  "use strict";
  /* bloom-N = position N in bloomSpecs (lily-geometry.js). centre = average of that flower's
     petal and stamen points; size = its petal length L. */
  const BLOOMS = {
    "bloom-2": { centre: [-0.092, -0.678,  1.124], size: 1.32 },
    "bloom-3": { centre: [ 0.971, -0.173, -0.378], size: 0.86 },
    "bloom-4": { centre: [-0.108, -0.595, -1.071], size: 1.24 },
    "bloom-5": { centre: [-1.103, -0.313,  0.164], size: 1.06 },
    "bloom-6": { centre: [ 0.826,  0.902,  0.934], size: 0.98 },
    "bloom-7": { centre: [ 0.329,  0.819, -1.040], size: 0.74 },
    "bloom-8": { centre: [-1.060,  0.928,  0.450], size: 0.80 }
  };
  const REACH = 0.45;     // target radius as a share of the petal length
  const FINGER = 22;      // never smaller than this radius, in CSS pixels

  /* the same gentle sway as the point shader, so a target moves with its flower */
  const flow = (p, t) => [
    Math.sin(p[1] * 1.8 + t * 0.52) + 0.6 * Math.sin(p[2] * 2.9 + p[0] * 1.2 + t * 0.35),
    Math.sin(p[0] * 2.1 + t * 0.45 + 1.7) + 0.6 * Math.sin(p[2] * 2.6 - t * 0.39 + p[1] * 0.85),
    Math.sin(p[0] * 2.7 + p[1] * 1.05 + t * 0.41) + 0.6 * Math.sin(p[1] * 2.4 - t * 0.49)
  ];
  const sway = (p, t) => {
    const a = flow(p, t), b = flow(p.map((v) => v * 3.6 + 4), t * 1.85);
    return p.map((v, i) => v + 0.042 * a[i] + 0.011 * b[i]);
  };

  /* ---------- the collection (data/lilies.js): shuffled, nothing twice until all have been seen ---------- */
  const MEMORIES = (window.LILY_MEMORIES || []).map((m) => (typeof m === "string" ? { photo: m } : m))
    .filter((m) => m && m.photo);
  const AHEAD = 2;                       // only the next two are fetched early, never the whole collection
  const queue = [];                      // what is still to come, one shuffled round after another
  const fetched = new Map();
  let tail = null;                       // the last photo of the newest round

  function fill(n) {
    while (MEMORIES.length && queue.length < n) {
      const round = MEMORIES.slice();
      for (let i = round.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [round[i], round[j]] = [round[j], round[i]];
      }
      if (round.length > 1 && round[0] === tail) {          // never the same photo twice running
        const j = 1 + Math.floor(Math.random() * (round.length - 1));
        [round[0], round[j]] = [round[j], round[0]];
      }
      queue.push(...round);
      tail = round[round.length - 1];
    }
  }

  function fetchPhoto(memory, priority) {
    let job = fetched.get(memory);
    if (!job) {
      job = new Promise((ok, no) => {
        const img = new Image();
        img.fetchPriority = priority;
        img.onload = () => ok(img);
        img.onerror = () => {
          if (img.getAttribute("src") !== memory.photo) { img.src = memory.photo; return; }   // fall back to the .jpg
          fetched.delete(memory); no(new Error("photo did not load"));
        };
        img.src = (window.WEBP || []).includes(memory.photo) ? memory.photo.replace(/\.jpg$/, ".webp") : memory.photo;
      });
      job.catch(() => {});                                  // whoever asks for it deals with a failure
      fetched.set(memory, job);
    }
    return job;
  }
  function fetchAhead() { fill(AHEAD); queue.slice(0, AHEAD).forEach((m) => fetchPhoto(m, "low")); }

  /* ---------- showing them, one at a time, in the page's photo viewer (js/motion.js) ---------- */
  const box = document.getElementById("box");
  const frame = box.querySelector("img"), caption = box.querySelector(".cap"), note = box.querySelector(".note");
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  const wait = (ms) => new Promise((ok) => setTimeout(ok, ms));
  let turn = 0, busy = false, taken = [], shownAt = 0;

  async function reveal() {
    if (busy || !MEMORIES.length) return;
    busy = true;
    const mine = ++turn, gone = () => mine !== turn;        // true once the viewer has been closed
    const faded = wait(frame.classList.contains("in") && !calm.matches ? 260 : 0);
    frame.classList.remove("in");
    note.textContent = "";
    let memory = null, img = null;
    while (!img && taken.length < Math.min(3, MEMORIES.length)) {
      fill(1);
      memory = queue.shift();
      taken.push(memory);
      img = await fetchPhoto(memory, "high")
        .catch(() => wait(600).then(() => fetchPhoto(memory, "high")))
        .catch(() => null);
      if (gone()) return;
    }
    await faded;
    if (gone()) return;
    if (!img) {                                             // no connection: keep them for later
      queue.unshift(...taken); taken = []; busy = false;
      frame.removeAttribute("src"); caption.textContent = "";
      note.textContent = "That photo didn\u2019t load. Tap the arrow to try again.";
      return;
    }
    frame.src = img.src;
    frame.alt = memory.alt || memory.caption || "Photo";
    caption.textContent = memory.caption || "";
    try { await frame.decode(); } catch (e) { /* it still draws */ }
    if (gone()) return;
    frame.classList.add("in");
    fetched.delete(memory);
    taken = []; busy = false; shownAt = performance.now();
    fetchAhead();
  }

  const memories = {
    start: reveal,
    next() { if (performance.now() - shownAt > 350) reveal(); },     // a double tap counts once
    closed() {                                              // anything not yet seen goes back in front
      turn++; busy = false;
      queue.unshift(...taken); taken = [];
    }
  };

  function attach(view) {
    fetchAhead();
    const old = view.querySelector(".lily-spots");
    if (old) old.remove();
    const layer = document.createElement("div");
    layer.className = "lily-spots";
    view.setAttribute("role", "group");               // it now holds buttons, so it is not just a picture

    /* one button per lily: fingers and mice are handled on the canvas, the button is for keyboards */
    const spots = Object.keys(BLOOMS).map((bloom, i) => {
      const el = layer.appendChild(document.createElement("button"));
      el.type = "button";
      el.dataset.bloom = bloom;
      el.setAttribute("aria-label", "Open a photo from lily " + (i + 1));
      return { flower: BLOOMS[bloom], el, x: -9, y: -9, depth: 0, reach: 0 };
    });
    view.appendChild(layer);

    /* the point shader's camera: q = R * p (column-major), then the same perspective divide.
       x, y and reach are fractions of the canvas, so nothing has to be measured here. */
    function frame(R, t, uF, asp) {
      spots.forEach((s) => {
        const p = sway(s.flower.centre, t);
        const q = [0, 1, 2].map((i) => R[i] * p[0] + R[i + 3] * p[1] + R[i + 6] * p[2]);
        const w = 8 - q[2];
        s.x = (q[0] * uF / asp / w + 1) / 2;
        s.y = (1 - (q[1] + 0.18) * uF / w) / 2;
        s.depth = q[2];
        s.reach = s.flower.size * REACH * uF / w / 2;       // as a fraction of the height
        const st = s.el.style;
        st.left = s.x * 100 + "%";
        st.top = s.y * 100 + "%";
        st.height = s.reach * 200 + "%";
        st.width = s.reach * 200 / asp + "%";
        st.zIndex = Math.round(s.depth * 100) + 500;
      });
    }

    /* the lily under a point: where two overlap, the one nearer to her wins */
    function pick(x, y, width, height) {
      let best = null, score = Infinity;
      spots.forEach((s) => {
        const radius = Math.max(FINGER, s.reach * height);
        const d = Math.hypot(x - s.x * width, y - s.y * height) / radius;
        if (d <= 1 && d - s.depth * 0.6 < score) { best = s; score = d - s.depth * 0.6; }
      });
      return best;
    }

    /* every lily is a way into the same collection */
    function open(spot, from) {
      if (!spot || !view.classList.contains("on")) return;
      window.viewer.open({ memories }, from);
    }

    layer.addEventListener("click", (e) => {
      const el = e.target.closest("button");
      if (el) open(spots.find((s) => s.el === el), el);
    });

    return { frame, pick, open };
  }

  window.lilyPhotos = { attach };
})();
