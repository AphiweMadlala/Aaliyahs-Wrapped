# Scrolling, spacing and lily scene

## Measured (headless Chromium, 390x844, processor slowed 4x, 3D off)

| While scrolling the whole page | Before | After |
|---|---|---|
| Layout measurements per frame | 35.9 | 0 |
| Script per frame | 1.57 ms | 0.60 ms |
| Style and layout per frame | 3.29 ms | 1.29 ms |
| Main thread per frame | 14.7 ms | 10.9 ms |
| Endless animations running while off screen | 17 | 0 |

| Page length, every picture loaded (screens) | Before | After |
|---|---|---|
| Whole page | 52.5 | 45.3 |
| End credits | 8.3 | 6.3 |
| 2027 letter | 2.6 | 1.4 |
| Lily scene | 2.6 | 1.04 (1.2 landscape and desktop) |
| Last line of the letter to the lily scene | 346 px | 25 px |

Preparing the flower blocked the page for about 1.5 s before and under 0.1 s after (software graphics).

## How it works now

- `js/page.js` holds the only scroll listener. Positions are measured when the layout changes, not while scrolling.
- The credits roll starts only from its button and stops at a touch.
- Pictures reserve their space from `data/sizes.js` before loading. A new picture not listed there still works.
- The scrapbook paper grain is a small image instead of a live filter.
- The progress bar no longer uses a blend mode.
- The lily points are worked out in a background worker (`flower/lily-geometry.js`), with a step-by-step
  fallback on the page. The flower is drawn only while on screen, at half rate while the page is moving,
  and is kept, not rebuilt, when scrolling away and back.

## Pictures

- Each photo that benefits has a `.webp` copy at the same pixel size and colour profile; the `.jpg` is the fallback.
  A new photo works without one. Listed in `data/sizes.js` (`window.WEBP`).
- `js/images.js` fetches pictures a few screens before she reaches them, two at a time.

## Not tested

A real iPhone or Safari, and frame rate or battery use on a real graphics chip.
