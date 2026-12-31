/* Fetches each picture before she gets to it: nearest first, a couple at a time.
   A picture stays loading="lazy" until then, so the far end of the page is not downloaded early.
   Anything already on screen is fetched at once. */
(function () {
  "use strict";
  if (!("IntersectionObserver" in window)) return;       // the browser's own lazy loading carries on
  const AT_ONCE = 2;
  const pictures = Array.from(document.querySelectorAll("#story img"));
  const waiting = new Set(), asked = new Set();
  let busy = 0;

  function fetch(img, priority) {
    if (asked.has(img)) return;
    asked.add(img);
    waiting.delete(img);
    if (img.complete && img.naturalWidth) return;
    busy++;
    let over = false;
    const done = () => {
      if (over) return;
      over = true;
      clearTimeout(giveUp);
      busy--;
      next();
    };
    const giveUp = setTimeout(done, 15000);               // a stuck one must not hold up the rest
    img.addEventListener("load", done, { once: true });
    img.addEventListener("error", done, { once: true });
    img.fetchPriority = priority;
    img.loading = "eager";
  }
  function next() {
    for (const img of pictures) {                        // page order, so the closest one below goes first
      if (busy >= AT_ONCE) return;
      if (waiting.has(img)) fetch(img, "low");
    }
  }
  function watch(rootMargin, arrived, left) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => (e.isIntersecting ? arrived(e.target) : left && left(e.target)));
      next();
    }, { rootMargin });
    pictures.forEach((img) => io.observe(img));
  }
  watch("25% 0px 50% 0px", (img) => fetch(img, "high"));                             // on screen, or about to be
  watch("25% 0px 450% 0px", (img) => asked.has(img) || waiting.add(img), (img) => waiting.delete(img));   // a few screens ahead
})();
