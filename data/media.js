/* ============================================================
   PHOTOS AND SCREENSHOTS
   To add one: put the file in the folder shown in `file`,
   then set src to that same path, for example:
       src: "assets/chapter-2/horse-pfp.jpg"
   While src is empty a labelled placeholder is shown instead.
   The layout adapts to the photo's own shape, so nothing is cropped
   (except the round horse profile picture).
   Lists (funny, little, moments, together) can be made longer or shorter.
   ============================================================ */
(function () {
  const slot = (file, label, ratio, caption, alt) =>
    ({ src: "", file: "assets/" + file, label, ratio, caption: caption || "", alt: alt || label });

  window.MEDIA = {
    opener: slot("chapter-1/opening-portrait.jpg", "Opening portrait of Aaliyah", "4/5"),

    horse:  slot("chapter-2/horse-pfp.jpg", "The horse pfp", "1/1"),
    start: [
      slot("chapter-2/first-messages-1.jpg", "Screenshot: the first messages", "9/16"),
      slot("chapter-2/first-messages-2.jpg", "Screenshot: what came next", "9/16"),
      slot("chapter-2/early-photo.jpg", "A photo from early on", "4/5")
    ],

    driving: slot("chapter-3/driving/driving.jpg", "The funny driving photo", "4/5"),
    results: slot("chapter-3/results/results.jpg", "Screenshot of your exam results (crop out ID and student numbers)", "3/4"),
    work:    slot("chapter-3/work/at-work.jpg", "Aaliyah at work", "4/5"),

    funny: [1, 2, 3, 4, 5, 6].map((n) =>
      slot(`chapter-4/funny-${n}.jpg`, `Funny photo ${n}`, ["4/5", "1/1", "3/4", "4/3", "4/5", "1/1"][n - 1], ["😏", "😾", "🥺", "6️⃣🤷🏻‍♀️7️⃣🤷🏻‍♀️", "Best meme btw", "You somehow look good with every expression"][n - 1])),

    jeansBoots: slot("chapter-5/jeans-and-boots.jpg", "Jeans and boots", "3/4"),
    pinkDress:  slot("chapter-5/parisian-vintage.jpg", "Parisian vintage", "1170/2076"),
    pinkTop:    slot("chapter-5/gas-outfit.jpg", "Gas Outfit", "1170/1537"),

    little: [1, 2, 3, 4].map((n) =>
      slot(`chapter-6/little-${n}.jpg`, `Childhood photo ${n}`, ["1170/1157", "871/1170", "933/1600", "1170/1163"][n - 1],
        ["You had that shi on", "You’ve always had a beautiful smile", "😎", "Still just as cute"][n - 1])),
    haircut: slot("chapter-6/the-haircut.jpg", "Honourable mention", "1170/1540"),

    moments: [1, 2, 3, 4].map((n) =>
      slot(`chapter-7/moment-${n}.jpg`, `Screenshot: funny moment ${n}`, ["9/14", "9/12", "4/5", "9/14"][n - 1])),

    together: [1, 2, 3, 4, 5, 6].map((n) =>
      slot(`chapter-9/together-${n}.jpg`, `Photo of the two of you ${n}`, ["4/5", "4/3", "4/5", "1/1", "4/5", "4/3"][n - 1]))
  };
})();

/* Photos added so far */
MEDIA.opener.src = MEDIA.opener.file;
MEDIA.horse.src = MEDIA.horse.file;
MEDIA.horse.focus = "50% 12%";   /* which part shows inside the circle */
MEDIA.start[0].src = MEDIA.start[0].file;
MEDIA.start[1].src = MEDIA.start[1].file;
MEDIA.start[2].src = MEDIA.start[2].file;
/* chapter one loads with the page, so it is there before she scrolls to it */
MEDIA.horse.eager = true;
MEDIA.start.forEach((m) => (m.eager = true));
MEDIA.driving.src = MEDIA.driving.file;
MEDIA.results.src = MEDIA.results.file;
MEDIA.work.src = MEDIA.work.file;
/* [top %, height %] of each distinction row */
MEDIA.results.highlights = [[11.39, 2.99], [20.93, 2.99], [24.2, 2.99], [27.48, 2.99], [43.42, 2.99], [46.7, 2.99], [59.51, 2.99], [62.78, 2.99], [65.92, 2.99], [69.19, 2.99], [72.32, 2.99], [78.87, 2.99]];
MEDIA.results.pan = true;   /* opens large on a phone, so the marks can be read */
MEDIA.funny.forEach((m) => (m.src = m.file));
MEDIA.jeansBoots.src = MEDIA.jeansBoots.file;
MEDIA.pinkDress.src = MEDIA.pinkDress.file;
MEDIA.pinkTop.src = MEDIA.pinkTop.file;
MEDIA.little.forEach((m) => (m.src = m.file));
MEDIA.haircut.src = MEDIA.haircut.file;
MEDIA.moments[0].src = MEDIA.moments[0].file;
MEDIA.moments[0].ratio = "924/2000";
/* looping, silent clip with 67s around it */
Object.assign(MEDIA.moments[2], {
  file: "assets/chapter-7/moment-3.webp", src: "assets/chapter-7/moment-3.webp",
  still: "assets/chapter-7/moment-3-still.jpg", ratio: "640/854",
  label: "Video: funny moment 3", alt: "Video: funny moment 3", sixSeven: true
});
MEDIA.moments[1].src = MEDIA.moments[1].file;
MEDIA.moments[1].ratio = "1233/960";
MEDIA.moments[3].src = MEDIA.moments[3].file;
MEDIA.moments[3].ratio = "1125/2000";
MEDIA.together.forEach((m, i) => { m.src = m.file; m.ratio = ["720/960", "897/1600", "900/1600", "900/1600", "1528/1170", "900/1600"][i]; });
MEDIA.signoff = { file: "assets/chapter-9/made-by.jpg", src: "assets/chapter-9/made-by.jpg", ratio: "1200/1600", label: "Photo of Aphiwe", alt: "Aphiwe holding a paper heart", caption: "" };
Object.assign(MEDIA.start[1], { file: "assets/chapter-2/horse-sitting.jpg", src: "assets/chapter-2/horse-sitting.jpg", ratio: "892/892", label: "A sitting horse", alt: "A horse sitting on the grass", caption: "The cousin that was “in your possession”" });
