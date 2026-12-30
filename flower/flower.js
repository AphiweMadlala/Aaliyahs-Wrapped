/* Puts the lily cluster at the end of Chapter 9. The points are worked out in a background
   worker well before she gets there, drawn only while the flower is on screen, and kept
   while she scrolls about so it is never rebuilt along the way. */
(function () {
  "use strict";
  const section = document.getElementById("lily");
  if (!section) return;
  const view = section.querySelector(".lily-view");
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const phone = matchMedia("(pointer: coarse)").matches || innerWidth < 700;
  /* iPhones do not report memory and under-report cores, so only a phone that says it is small counts */
  const weak = phone && (navigator.deviceMemory || 8) <= 2;
  const quality = phone
    ? { keep: weak ? 0.45 : 0.6, pointScale: weak ? 1.3 : 1.18, maxDpr: weak ? 1.25 : 1.5, antialias: false }
    : { keep: 1, pointScale: 1, maxDpr: 2, antialias: true };
  const STILL = 4;                                   // the moment shown when motion is reduced
  const FADE = 900;                                  // matches the fade-out in flower.css

  let points = null, fetching = null, how = "";      // the geometry, and where it was made
  let photos = null;
  let lily = null, canvas = null, events = null, building = false, lost = 0, fallback = false;
  let near = false, seen = false, on = false, offAt = 0, scrolledAt = 0, lastY = -1;
  let raf = 0, last = 0, slow = 0, frames = 0, size = "";

  /* ---------- the points ---------- */
  function inWorker() {
    return new Promise((ok, no) => {
      const worker = new Worker("flower/lily-geometry.js");   // throws where workers are not allowed
      const end = (fn, value) => { clearTimeout(limit); worker.terminate(); fn(value); };
      const limit = setTimeout(() => end(no, new Error("worker timed out")), 20000);
      worker.onmessage = (e) => { how = "worker"; end(ok, e.data); };
      worker.onerror = (e) => { e.preventDefault(); end(no, e); };
      worker.postMessage({ keep: quality.keep });
    });
  }
  function onPage() {                                // the same code, a few milliseconds at a time
    return new Promise((ok, no) => {
      const script = document.createElement("script");
      script.src = "flower/lily-geometry.js";
      script.onerror = no;
      script.onload = () => {
        const job = window.lilyGeometry({ keep: quality.keep });
        (function slice() {
          try {
            const from = performance.now();
            let step;
            do step = job.next(); while (!step.done && performance.now() - from < 10);
            if (!step.done) return setTimeout(slice, 16);
            how = "page";
            ok(step.value);
          } catch (e) { no(e); }
        })();
      };
      document.head.appendChild(script);
    });
  }
  function gather() {
    if (points) return Promise.resolve(points);
    if (!fetching) {
      fetching = new Promise((ok, no) => { try { inWorker().then(ok, no); } catch (e) { no(e); } })
        .catch(onPage)
        .then((made) => { points = made; fetching = null; return made; });
      fetching.catch(useStill);
    }
    return fetching;
  }

  /* ---------- the scene ---------- */
  function useStill() {
    if (fallback) return;
    fallback = true;
    drop();
    view.innerHTML = '<img src="flower/lily-still.jpg" alt="">';
    window.page.refresh();
  }
  function build() {
    if (lily || building || fallback) return;
    building = true;
    gather().then(() => requestAnimationFrame(() => {
      building = false;
      if (lily || fallback || !near || !points) return;
      const el = document.createElement("canvas");
      view.appendChild(el);
      try {
        /* tap targets on the seven open lilies (flower/lily-photos.js) */
        photos = window.lilyPhotos.attach(view);
        const options = Object.assign({ onFrame: photos.frame }, quality);
        lily = window.createLilyCluster(el, points, options);
      } catch (e) { el.remove(); return useStill(); }
      canvas = el;
      points = null;                                 // now held by the graphics chip
      size = el.clientWidth + "x" + el.clientHeight;
      events = new AbortController();
      listen(el, events.signal);
      lily.render(reduce ? STILL : 0);
      window.page.refresh();
    }), () => { building = false; });
  }
  function drop() {
    cancelAnimationFrame(raf); raf = 0;
    if (events) events.abort();
    if (lily) lily.destroy();
    if (canvas) canvas.remove();
    lily = canvas = events = photos = null;
    slow = frames = 0;
  }

  /* listeners live on the canvas only; vertical swipes stay with the page */
  function listen(el, signal) {
    const SLOP = 8;                   // a finger may wobble this far and still be a tap
    const viewer = document.getElementById("box");
    let held = null, x = 0, y = 0, downX = 0, downY = 0, dragging = false;
    const under = (e) => {                       // measured from the canvas itself, the same in every browser
      const r = el.getBoundingClientRect();
      return photos.pick(e.clientX - r.left, e.clientY - r.top, r.width, r.height);
    };
    const add = (type, fn) => el.addEventListener(type, fn, { signal, passive: true });
    add("pointerdown", (e) => { held = e.pointerId; dragging = false; x = downX = e.clientX; y = downY = e.clientY; });
    /* a tap or click that did not travel opens the lily under it; a drag only turns the flower */
    add("click", (e) => { if (!dragging && Math.hypot(e.clientX - downX, e.clientY - downY) < SLOP) photos.open(under(e), null); });
    add("pointermove", (e) => {
      const mouse = e.pointerType === "mouse";
      if (mouse) el.style.cursor = held === null && under(e) ? "pointer" : "";
      if (mouse && !reduce) lily.hover(e.offsetX / el.clientWidth * 2 - 1, e.offsetY / el.clientHeight * 2 - 1);
      if (held !== e.pointerId) return;
      if (!dragging && Math.hypot(e.clientX - downX, e.clientY - downY) < SLOP) return;   // still a tap
      dragging = true;
      lily.drag(e.clientX - x, mouse ? e.clientY - y : 0);
      x = e.clientX; y = e.clientY;
      if (reduce) lily.settle();                               // redraw at the new angle, time stands still
    });
    const release = () => { held = null; };
    add("pointerup", release);
    add("pointercancel", release);
    /* a photo opening over the scene is not the mouse leaving: hold the angle for when it closes */
    add("pointerleave", () => { release(); if (!reduce && viewer.hidden) lily.hover(0, 0); });
    add("webglcontextlost", () => {             // start again on a fresh canvas
      drop();
      if (++lost > 2) useStill();
      else setTimeout(window.page.refresh, 400);
    });
  }

  /* ---------- drawing: only while it can be seen ---------- */
  const drawable = () => lily && !reduce && seen && !document.hidden && (on || performance.now() - offAt < FADE);
  function loop(now) {
    raf = 0;
    if (!drawable()) return;
    raf = requestAnimationFrame(loop);
    const scrolling = now - scrolledAt < 140;
    if (scrolling && now - last < 30) return;        // half rate while her finger is moving the page
    const gap = now - last;
    last = now;
    lily.render(Math.max(0, Math.min(0.05, gap / 1000)));
    /* struggling phone: lower the resolution once */
    if (!scrolling && frames < 90) {
      frames++; slow += Math.min(gap, 200);
      if (frames === 90 && slow / 90 > 30) { lily.resize(1); lily.render(0); }   // redraw at once: no blank frame
    }
  }
  function start() { if (!raf && drawable()) { last = performance.now() - 16; raf = requestAnimationFrame(loop); } }

  /* ---------- following the scroll (numbers from page.js, nothing measured here) ---------- */
  window.page.on(({ y, h, marks }) => {
    if (y !== lastY) { scrolledAt = performance.now(); lastY = y; }
    const top = marks.lily.top - y, bottom = marks.lily.bottom - y;
    near = top < h * 2.5 && bottom > -h * 1.5;
    seen = top < h && bottom > 0;
    if (!fallback && !lily && top < h * 5 && bottom > -h * 2) gather().catch(() => {});
    if (near && !lily) build();

    /* in as soon as its top edge is properly on screen, out as the last screen takes over */
    const show = (!!lily || fallback) && top < h * 0.88 && marks.end.top - y > h * 0.55;
    if (show !== on) {
      on = show;
      if (!show) offAt = performance.now();
      view.classList.toggle("on", show);
    }
    start();
  });

  addEventListener("resize", () => {
    if (!lily) return;
    const next = canvas.clientWidth + "x" + canvas.clientHeight;
    if (next === size) return;                       // Safari's toolbar moving does not change the scene
    size = next;
    lily.resize();
    lily.render(0);
  });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) { cancelAnimationFrame(raf); raf = 0; } else start();
  });
  addEventListener("pagehide", drop);
  addEventListener("pageshow", () => window.page.refresh());

  window.lilyScene = {
    state: () => ({ built: !!lily, drawing: !!raf, on, opacity: Number(getComputedStyle(view).opacity),
                    fallback, points: lily ? lily.points : 0, madeIn: how, quality })
  };
})();
