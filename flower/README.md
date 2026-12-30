# Lily scene (Chapter 9)

Source: https://github.com/klint-droid/flower-online (commit 1943aa1, "init commit" by Klint),
used with the creator's permission as stated by the site owner. The repository has no licence file.

| File | What it is |
|---|---|
| lily-cluster.original.html | The creator's file, untouched |
| lily-geometry.js | The creator's geometry code: works out every point, in a background worker |
| lily-scene.js | The creator's butterflies, shaders and drawing code |
| flower.js | When to prepare and draw the scene, the fade, touch and mouse |
| lily-photos.js | Tap targets on the seven open lilies; all open one shuffled collection (listed in data/lilies.js) |
| flower.css | Scene size and soft edges |
| lily-still.jpg | A rendered frame, shown only if WebGL is unavailable |

## What changed from the original
- The renderer hands its camera to lily-photos.js after each frame; nothing drawn is changed.
- No page-wide scroll lock, window pointer listeners or Space-key pause.
- Points are prepared about 5 screens ahead in a worker, or in small steps on the page if a worker is not allowed.
- Once built the scene is kept while scrolling; it is only rebuilt after the browser takes the graphics context away.
- Phones: 60% of the points (slightly larger), resolution capped at 1.5x, no antialiasing.
  Drops to 1x if frames are slow.
- Drawing stops when out of view, faded out or the page is hidden, and runs at half rate while scrolling.
- Touch: sideways drag turns the flower; up and down scrolls the page. Mouse: hover and drag, as before.
- Reduced motion: a still pose that can be turned by dragging.

## Tests (headless Chromium, software graphics, 390x844 and 1280x800)
Passed: with every point drawn, the render is pixel-identical to the original at the same moment;
reveal and fade; animation; no text over the flower; no overflow; music unaffected; touch and mouse
turning; page scrolling over the flower; scrolling away and back; lost graphics context; no WebGL;
worker blocked; opened as a file; reduced motion; hidden page.

## Not tested
A real iPhone or Safari, and frame rate or battery on any real graphics chip.
