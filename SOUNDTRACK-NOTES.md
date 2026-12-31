# Soundtrack handoff

## Files
Created: data/soundtrack.js (settings), js/audio.js (player), css/audio.css, assets/music/ (5 songs)
Modified: index.html (3 added lines), assets/README.txt

## Songs
| Chapters | File | Start | Length | Matched by |
|---|---|---|---|---|
| 1 | cico-buff.mp3 | 0:22 | 3:46 | embedded tags (Cocteau Twins, Blue Bell Knoll) |
| 2-5 | bags.mp3 | 0:55 | 4:20 | file name, length |
| 6-7 | mystery-of-love.mp3 | 0:15 | 4:10 | file name, length |
| 8 | pink-in-the-night.mp3 | 0:55 | 2:16 | file name, length |
| 9 | sienna.mp3 | 0:25 | 3:45 | file name, length |

The audio itself has not been listened to.

## Behaviour
- One audio element. A change is fade out (1.1s), swap, fade in (1.6s), so songs never overlap.
- A new chapter must stay on screen for 0.7s before the song changes. Interludes keep the song above them.
- The first visit to a song starts at its timestamp. Returning to it resumes where it left off.
- A song that runs out starts again from its timestamp.
- The last screen fades out over 6s. Scrolling back up brings the music back.
- Pause and mute hold across chapters. The music pauses when the page is hidden.
- The sound choice is remembered for the visit. After a reload, music waits for a tap on play.
- The player is never hidden by a failure. It says why, and a tap on play tries again (so does revisiting the chapter).
- Only one play() request can be waiting at a time.
- iPhone and iPad use the plain audio element only: Web Audio routing left songs silent on a real phone. There are no
  gradual fades there, and the phone's volume buttons set the loudness.
- On trial, add `?fade=1` to the link: songs play from decoded Web Audio buffers (`js/buffer-player.js`), so they fade
  on iPhone too. Not yet tried on a real phone.
- Elsewhere fades use Web Audio once it is running. If it cannot be woken, the player drops it after a second tap.

## Tests run (Chromium with the real files, phone and desktop sizes)
Passed: opening choice; no audio downloaded before the choice; each start time; no restarts within chapters 2-5;
backwards and boundary scrolling; rapid scrolling (no overlap); fades; pause; mute; final fade; end-of-song loop;
page hidden; reload; silent mode; missing, damaged and failing files; widths 320, 390 and 1440 with no overflow or
overlap with the existing buttons; reduced motion; opening without a server; sections, text, images, menu,
guessing game, photo viewer and credits roll unchanged.

## Not tested
iPhone and Safari (not available here). How the songs and fades sound to a listener.
Opened as a file without a server, iPhones will not fade between songs.
