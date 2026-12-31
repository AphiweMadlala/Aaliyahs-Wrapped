/* Reveals, navigation, counters, lightbox and the credits roll.
   Scroll position comes from js/page.js; nothing here measures the page while you scroll. */
(function () {
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));

  /* ---------- reveals + counters ---------- */
  function count(el) {
    const end = Number(el.dataset.count), t0 = performance.now();
    let shown = "";
    (function step(t) {
      const k = Math.max(0, Math.min(1, (t - t0) / 900));
      const text = Math.round(end * (1 - Math.pow(1 - k, 3))).toLocaleString("en-US");
      if (text !== shown) el.textContent = shown = text;
      if (k < 1) requestAnimationFrame(step);
    })(t0);
  }
  /* call fn once, the first time each element comes on screen */
  function once(selector, fn, options) {
    const io = new IntersectionObserver((entries) => entries.forEach((e) => {
      if (!e.isIntersecting) return;
      io.unobserve(e.target);
      fn(e.target);
    }), options);
    $$(selector).forEach((el) => io.observe(el));
  }
  if ("IntersectionObserver" in window) {
    if (!reduce) {
      document.documentElement.classList.add("anim");
      once("[data-reveal]", (el) => el.classList.add("in"), { rootMargin: "0px 0px -2% 0px", threshold: 0.01 });
      /* the large quiet paragraphs brighten a little before they reach the middle */
      once("[data-read]", (el) => el.classList.add("lit"), { rootMargin: "0px 0px -8% 0px" });
      once("[data-count]", count, { threshold: 0.6 });
    }
    /* endless animations only run while their section is on screen */
    const idle = new IntersectionObserver((entries) => entries.forEach((e) =>
      e.target.classList.toggle("idle", !e.isIntersecting)));
    $$(".c1-hero, .twist, .sixes").forEach((el) => idle.observe(el));
  }

  /* ---------- guessing games: one guess, then the ranking ---------- */
  document.addEventListener("click", (e) => {
    const pick = e.target.closest("[data-guess]");
    if (!pick) return;
    const panel = pick.closest(".panel"), list = $(".ranking", panel);
    if (!list.hidden) return;
    $$("[data-guess]", panel).forEach((b) => {
      b.disabled = true;
      b.setAttribute("aria-pressed", String(b === pick));
    });
    $$("li", list).forEach((li) => {
      if (li.dataset.answer === pick.dataset.guess) li.insertAdjacentHTML("beforeend", "<em>your guess</em>");
    });
    list.hidden = false;
    list.scrollIntoView({ block: "nearest", behavior: reduce ? "auto" : "smooth" });
  });

  /* ---------- chapter navigation ---------- */
  const chapters = $$(".chapter");
  const names = chapters.map((c) => window.CONTENT["c" + c.dataset.ch].nav);
  const bar = $("#bar"), pill = $("#pill"), menu = $("#menu");
  bar.innerHTML = chapters.map(() => "<i><b></b></i>").join("");
  menu.innerHTML = "<ol>" + names.map((n, i) => `<li><button type="button" data-go="${i}">${n}</button></li>`).join("") + "</ol>";
  const fills = $$("b", bar);
  const toggle = (open) => { menu.hidden = !open; pill.setAttribute("aria-expanded", String(open)); };
  pill.addEventListener("click", () => toggle(menu.hidden));
  menu.addEventListener("click", (e) => {
    const b = e.target.closest("[data-go]");
    if (b) { stopRoll(); chapters[b.dataset.go].scrollIntoView({ behavior: "instant", block: "start" }); }
    toggle(false);
  });
  addEventListener("keydown", (e) => {
    if (e.key === "Escape") { toggle(false); closeBox(); }
    else if (e.key === "ArrowRight" && !box.hidden && memories) memories.next();
  });

  const fill = $(".track .fill"), rollBtn = $("#rollbtn");
  const laneBox = $(".lane");
  const lane = laneBox ? laneBox.appendChild(document.createElement("i")) : null;
  const clamp = (x) => Math.max(0, Math.min(1, x));

  /* write to the page only when a value has really changed */
  const last = new Map();
  function put(key, value, write) {
    if (last.get(key) === value) return;
    last.set(key, value);
    write(value);
  }

  window.page.on(({ y, h, index, marks }) => {
    marks.chapters.forEach((c, i) => put("f" + i, clamp((y + h - c.top) / (c.height || 1)).toFixed(3),
      (v) => (fills[i].style.transform = `scaleX(${v})`)));
    put("pill", `${index + 1}/9  ${names[index]}`, (v) => (pill.textContent = v));
    put("credits", marks.chapters[8].top - y < h * 0.2, (v) => document.body.classList.toggle("in-credits", v));
    put("button", !reduce && marks.roll.top - y < h * 0.4 && marks.roll.bottom - y > h * 0.9,
      (v) => (rollBtn.hidden = !v));
    if (lane && !reduce) {                       // road markings slide only while the road is in view
      const top = marks.lane.top - y;
      if (top < h && top > -40) put("lane", ((y * 0.6) % 100).toFixed(1),
        (v) => (lane.style.transform = `translateX(${-v}px)`));
    }
    if (fill) put("track", (reduce ? 1 : clamp((y + h * 0.7 - marks.track.top) / marks.track.height)).toFixed(3),
      (v) => (fill.style.transform = `scaleY(${v})`));
  });

  /* ---------- credits roll: only ever starts from its button; any touch stops it ---------- */
  const STOP_ON = ["touchstart", "wheel", "keydown", "mousedown"];
  let rolling = false, raf = 0, pos = 0, then = 0, until = 0;
  const interrupt = (e) => { if (e.target !== rollBtn) stopRoll(); };
  function stopRoll() {
    if (!rolling) return;
    rolling = false;
    cancelAnimationFrame(raf);
    STOP_ON.forEach((ev) => removeEventListener(ev, interrupt));
    rollBtn.textContent = "Roll credits";
  }
  function step(t) {
    pos = Math.min(until, pos + (Math.max(0, Math.min(50, t - then)) / 1000) * 48);
    then = t;
    scrollTo({ top: pos, behavior: "instant" });
    if (pos >= until) return stopRoll();
    raf = requestAnimationFrame(step);
  }
  function startRoll() {
    if (rolling || reduce) return;
    const { y, h, marks } = window.page.state();
    until = Math.min(marks.next.top, marks.height - h);
    rolling = true; pos = y; then = performance.now();
    rollBtn.textContent = "Pause credits";
    STOP_ON.forEach((ev) => addEventListener(ev, interrupt, { passive: true }));
    raf = requestAnimationFrame(step);
  }
  rollBtn.textContent = "Roll credits";
  rollBtn.addEventListener("click", () => (rolling ? stopRoll() : startRoll()));
  document.addEventListener("visibilitychange", () => { if (document.hidden) stopRoll(); });
  addEventListener("pagehide", stopRoll);

  /* ---------- photo pile + lightbox ---------- */
  const box = $("#box"), boxImg = $("img", box);
  let opener = null, memories = null, openedAt = 0;
  function closeBox() {
    if (box.hidden) return;
    box.hidden = true;
    if (memories) memories.closed();
    memories = null;
    if (opener) opener.focus();
  }
  /* photo = { src, alt, wide }, or { memories } for the lilies, which choose what to show */
  function openBox(photo, from) {
    if (memories) memories.closed();
    memories = photo.memories || null;
    opener = from;
    openedAt = performance.now();
    boxImg.removeAttribute("src");                    // never show the last photo while the next loads
    boxImg.className = "";
    delete boxImg.dataset.retry;
    $(".cap", box).textContent = $(".note", box).textContent = "";
    box.classList.toggle("memories", !!memories);
    box.classList.toggle("wide", !!photo.wide);
    if (!memories) { boxImg.src = photo.src; boxImg.alt = photo.alt; }
    box.hidden = false; $(".pan", box).scrollLeft = 0; $("button", box).focus();
    if (memories) memories.start();
  }
  window.viewer = { open: openBox };
  /* for the lilies: the photo or the arrow brings the next one; anywhere around them closes */
  box.addEventListener("click", (e) => {
    if (memories) {
      if (e.target === boxImg || e.target.closest(".next")) return memories.next();
      if (e.target.closest(".cap")) return;
      if (!e.target.closest("button") && performance.now() - openedAt < 350) return;   // the second half of a double tap
    }
    closeBox();
  });
  /* or swipe to the left */
  let swipe = null;
  box.addEventListener("pointerdown", (e) => { swipe = e.isPrimary ? [e.clientX, e.clientY] : null; });
  box.addEventListener("pointerup", (e) => {
    if (!memories || !swipe || (window.visualViewport && visualViewport.scale > 1.05)) return;
    const dx = e.clientX - swipe[0], dy = e.clientY - swipe[1];
    swipe = null;
    if (dx < -45 && Math.abs(dx) > Math.abs(dy) * 1.5) memories.next();
  });
  document.addEventListener("click", (e) => {
    const snap = e.target.closest(".snap");
    if (snap && !snap.classList.contains("lifted")) {
      $$(".snap.lifted").forEach((s) => s.classList.remove("lifted"));
      snap.classList.add("lifted");
      return;
    }
    const z = e.target.closest(".zoom");
    if (z) {
      openBox({ src: $("img", z).currentSrc || $("img", z).src, alt: $("img", z).alt, wide: z.hasAttribute("data-pan") }, z);
    }
  });
  $$(".snap:not(:has(.zoom))").forEach((s) => (s.tabIndex = 0));
})();

/* A picture that fails on a weak connection gets two more tries. */
(function () {
  const retry = (img) => {
    const n = Number(img.dataset.retry || 0);
    if (n >= 2) return;
    img.dataset.retry = n + 1;
    if (n === 1 && img.parentNode.tagName === "PICTURE")    // last try: the .jpg
      img.parentNode.querySelectorAll('source[type="image/webp"]').forEach((s) => s.remove());
    const src = img.getAttribute("src");
    setTimeout(() => {
      if (img.getAttribute("src") !== src) return;          // it has moved on to another picture
      img.removeAttribute("src"); img.setAttribute("src", src);
    }, 800 * (n + 1));
  };
  document.addEventListener("error", (e) => { if (e.target.tagName === "IMG") retry(e.target); }, true);
  /* anything that had already failed before this script ran */
  document.querySelectorAll("img[src]").forEach((i) => { if (i.complete && !i.naturalWidth && i.loading !== "lazy") retry(i); });
})();
