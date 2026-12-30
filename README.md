# Beatfold (working name)

A static website that turns clips, a song and an optional voice-over into a reel cut to the beat, in 9:16, 16:9, 1:1 or 4:5. Everything runs in the browser.

Run it: `python3 -m http.server 8000` in this folder, then open http://localhost:8000

- `js/audio.js` beat, bar and best-section detection
- `js/render.js` drawing kit, preview, sound mix and MP4 export
- `js/templates.js` the templates. Each is one object: words, colours, `build()` for scenes and `caption()` for spoken words
- `js/memories.js` the templates that move many pictures at once: Year Roll, Fly Through, Every Moment
- `js/library.js` built-in songs and voice-overs with word times
- `js/align.js` times typed words to a recorded voice, in the browser, with no speech recognition
- `js/kit.js` captions, hashtags and song ideas for a finished reel
- `js/demo.js` drawn sample footage
- `assets/` songs and voice-overs made in Invideo (ElevenLabs Music V2.5 and TTS V4); First Fold is our own, made by `demoSong()` in `js/audio.js`
- `vendor/` Mediabunny (MPL-2.0) and its AAC encoder, built on FFmpeg (LGPL-2.1); heic-to (LGPL-3.0) opens iPhone photos
- `test/align.cjs` caption timing against the six built-in recordings
- `test/check.cjs` browser checks; run parts separately: `beats`, `sheets`, `export:Knockout`

The tests need Playwright with Chromium. `check.cjs` also needs its own folder of sample clips and songs; its first line lists them.

The songs and voice-overs were generated with AI. Check the Invideo and ElevenLabs terms before offering them to others. No licence is granted for the Beatfold code or audio; the files in `vendor/` keep their own licences.
