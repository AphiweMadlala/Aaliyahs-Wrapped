/* The one scroll and resize listener for the whole page.
   Positions are measured once, in one batch, and measured again only when the layout changes.
   Everything that follows the scroll subscribes here, reads these numbers and only writes. */
(function () {
  "use strict";
  const story = document.getElementById("story");
  const find = (s) => Array.from(document.querySelectorAll(s));
  const els = {
    chapters: find(".chapter"), roll: find("#roll"), next: find("#next-year"),
    lily: find("#lily"), end: find("#the-end"), track: find(".track"), lane: find(".lane")
  };
  const subscribers = [];
  let marks = null, stale = true, frame = 0;

  function measure() {
    const y = window.scrollY;
    const box = (el) => {
      if (!el) return null;
      const r = el.getBoundingClientRect();
      return { top: r.top + y, bottom: r.bottom + y, height: r.height };
    };
    marks = {
      chapters: els.chapters.map((c) => Object.assign(box(c), { n: Number(c.dataset.ch) })),
      roll: box(els.roll[0]), next: box(els.next[0]), lily: box(els.lily[0]),
      end: box(els.end[0]), track: box(els.track[0]), lane: box(els.lane[0]),
      height: document.documentElement.scrollHeight
    };
    stale = false;
  }

  function state() {
    if (stale) measure();
    const y = window.scrollY, h = window.innerHeight;
    let index = 0;                                  // interludes belong to the chapter before them
    marks.chapters.forEach((c, i) => { if (c.top <= y + h * 0.5) index = i; });
    return { y, h, index, marks };
  }

  function run() {
    frame = 0;
    const s = state();
    subscribers.forEach((fn) => fn(s));
  }
  const schedule = () => { if (!frame) frame = requestAnimationFrame(run); };
  const remeasure = () => { stale = true; schedule(); };

  addEventListener("scroll", schedule, { passive: true });
  addEventListener("resize", remeasure);
  addEventListener("load", remeasure);
  if (window.ResizeObserver) new ResizeObserver(remeasure).observe(story);
  if (document.fonts) document.fonts.ready.then(remeasure);

  window.page = {
    on(fn) { subscribers.push(fn); fn(state()); },
    state,
    refresh: remeasure
  };
})();
