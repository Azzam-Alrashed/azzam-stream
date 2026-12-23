# Bootcamp ad theme

A full-screen ad for the developer bootcamp in the same style as the main overlay. No camera, no screen capture.

**Use it:** start the overlay server from the repo root (`python3 -m http.server 8765 --bind 127.0.0.1`), then add this **Link** source in TikTok LIVE Studio at 1080 × 1920, on top of everything else:

    http://127.0.0.1:8765/bootcamp/stream.html

The page is opaque, so it covers the camera, but hide or mute the sources you don't want sent.

**Change the offer:** edit the text inside `<div id="poster">` in `stream.html`. The new price appears twice on its line (`data-text` and the text itself); keep both the same. "50%" is also in the ring at the bottom, in two places: `#half` and the last `paintRing` line.

**Motion:** the waves react gently to your voice (mic), chat, likes, joins and gifts. No names are shown. Without a mic or the chat reader they just stay calm.

**Loop and sound:** every 24 seconds the price, the discount, Tabby and Tamara, and the phone number each take a turn, with keyboard, mouse and fan sounds. To send the sound, switch on "Turn on sound" for this Link source. To silence it, set `VOLUME` to 0 in `stream.html`.

**Phone number:** read from `phone.txt` in the repo root (keep it git-ignored). Use one local 10-digit number, like 05XXXXXXXX; longer ones do not fit. No file means no number line.

| File | What it does |
|---|---|
| `stream.html` | The poster and the neon word ring. |
| `waves.html` | Copy of the main theme's waves that fills the whole frame. Separate, so neither theme can break the other. |
| `logos/` | Tabby and Tamara logos. |
