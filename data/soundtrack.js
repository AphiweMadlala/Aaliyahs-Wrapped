/* ============================================================
   SOUNDTRACK
   Change songs, start times or chapters here only.
   start    "mm:ss", where the song begins
   chapters the chapter numbers (ch1 to ch9) the song plays over.
            Interludes keep the song of the chapter above them.
   ============================================================ */
window.SOUNDTRACK = {
  folder: "assets/music/",
  volume: 0.85,     // overall loudness, 0 to 1
  fadeOut: 1.1,     // seconds: the old song leaves
  fadeIn: 1.6,      // seconds: the new song arrives
  endFade: 6,       // seconds: the fade on the final screen
  settle: 700,      // ms a new chapter must stay put before the song changes
  tracks: [
    { file: "cico-buff.mp3",         title: "Cico Buff",         artist: "Cocteau Twins",  start: "00:22", chapters: [1] },
    { file: "bags.mp3",              title: "Bags",              artist: "Clairo",         start: "00:55", chapters: [2, 3, 4, 5] },
    { file: "mystery-of-love.mp3",   title: "Mystery of Love",   artist: "Sufjan Stevens", start: "00:15", chapters: [6, 7] },
    { file: "pink-in-the-night.mp3", title: "Pink in the Night", artist: "Mitski",         start: "00:55", chapters: [8] },
    { file: "sienna.mp3",            title: "Sienna",            artist: "The Marías",     start: "00:25", chapters: [9] }
  ]
};
