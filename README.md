# Beatfold (working name)

A static website that turns clips, a song and an optional voice-over into a reel cut to the beat, in 9:16, 16:9, 1:1 or 4:5. Everything runs in the browser.

Run it: `python3 -m http.server 8000` in this folder, then open http://localhost:8000

- `js/audio.js` beat, bar and best-section detection
- `js/render.js` drawing kit, preview, sound mix and MP4 export
- `js/templates.js` the templates. Each is one object: words, colours, `build()` for scenes and `caption()` for spoken words
- `js/memories.js` the templates that move many pictures at once: Year Roll, Fly Through, Every Moment
- `js/romance.js` the romantic templates, each with a slow reveal at the end: Red Thread, Lantern Night, Ink Bloom
- `js/cuts.js` the templates where words and objects pass behind the subject: Paper Cut, Headliner, Ribbon, Full Deck
- `js/edit.js` editing in the player: finds the words and photos in the picture being shown and changes them where they are
- `js/fit.js` moves, zooms, turns and flips a photo or clip before any style draws it
- `js/subject.js` lifts the subject out of a frame: people with MediaPipe Selfie Segmentation, and the skyline where there is open sky
- `js/compare.js` the two samples at the top of the page, remix and animate
- `js/film.js` Trip Film: gives every clip its main part (about 4 to 6 seconds), works out how long the film should be, then draws it
- `js/scan.js` looks through each clip for light, sharpness, shake, movement and colour, finds its best parts, and reads the filming date
- `js/library.js` built-in songs and voice-overs with word times
- `js/align.js` times typed words to a recorded voice, in the browser, with no speech recognition
- `js/kit.js` captions, hashtags and song ideas for a finished reel
- `js/demo.js` drawn sample footage
- `assets/` songs and voice-overs made in Invideo (ElevenLabs Music V2.5 and TTS V4); First Fold is our own, made by `demoSong()` in `js/audio.js`
- `vendor/` Mediabunny (MPL-2.0) and its AAC encoder, built on FFmpeg (LGPL-2.1); heic-to (LGPL-3.0) opens iPhone photos; `selfie/` is MediaPipe Selfie Segmentation (Apache-2.0), loaded only when a clip needs cutting out
- `test/align.cjs` caption timing against the six built-in recordings
- `test/scan.cjs` checks that the scanner picks the good part of clips that are shaky at the start and dark or blurred at the end
- `test/phone.cjs` pretends to be a phone that can only decode two or three videos at once, then adds clips and makes a video
- `test/edit.cjs` finds every piece of text in every style, then edits words and a photo by tapping
- `test/check.cjs` browser checks; run parts separately: `beats`, `sheets`, `export:Knockout`

The tests need Playwright with Chromium. `check.cjs` also needs its own folder of sample clips and songs; its first line lists them.

The songs and voice-overs were generated with AI. Check the Invideo and ElevenLabs terms before offering them to others. No licence is granted for the Beatfold code or audio; the files in `vendor/` keep their own licences.
