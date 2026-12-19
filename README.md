# azzam-stream

The overlays I built live on TikTok: a typing combo meter, a ring of Arabic words around my camera, waves that react to chat and gifts, a chat bubble and live stats. Plain HTML pages and two tiny helper scripts. No build step, no account.

**→ [Landing page and full setup guide](https://azzam-alrashed.github.io/azzam-stream/)**

![Overlays in action: typing combo, stats chips, Arabic ring and waves](demo.gif)

## What's in it

| File | What it does |
| --- | --- |
| `stream.html` | **Use this one.** Every overlay in one page, so you need a single Link source. Saved me about 580 MB of RAM compared with one source per overlay. |
| `combo.html` | Every key press is a hit. Keep typing and the combo climbs through tiers; stop and it drops. |
| `arabic-ring.html` | Arabic words circling a round camera. Spins faster while you type. |
| `sound-ring.html` | A ring that reacts to your microphone. |
| `waves.html` | Fills the empty bottom of a vertical stream. Gifts, likes and chats make ripples. |
| `ticker.html` | The latest chat message, in a bubble. |
| `compile-race.html` | Chat types the next word of an Arabic program; when it's complete, it "compiles". |
| `chat/reader.js` | Connects to your live and writes `chat.json`, `events.json` and `stats.json` for the pages to read. |
| `typing-server.py` | Tells the pages how many keys you've pressed (port 8766). |

## Quick start

You need macOS, [Node.js](https://nodejs.org) 18+, Python 3 and TikTok LIVE Studio (OBS works too).

```bash
git clone https://github.com/Azzam-Alrashed/azzam-stream.git
cd azzam-stream
cd chat && npm install && cd ..
```

Then run these three, each in its own Terminal tab, and leave them running:

```bash
python3 -m http.server 8765 --bind 127.0.0.1
```

```bash
python3 typing-server.py
```

```bash
cd chat && while true; do node reader.js YOUR_USERNAME; sleep 5; done
```

The reader only connects once you're live; the loop keeps retrying.

Add `http://127.0.0.1:8765/stream.html` as a **Link** source at 1080 × 1920, sound off, "Always keep active" on. Then **Fit to screen** and **Bring to front**. The [setup guide](https://azzam-alrashed.github.io/azzam-stream/#setup) walks through every click.

## Fitting it to your camera

The overlays expect a round camera at `x=878, y=1490`, radius `130`, on a 1080 × 1920 frame. If yours is elsewhere, edit these in `stream.html`:

- **ring, combo:** `x`, `y`, `r`, the camera's center and radius
- **waves:** `hx`, `hy`, `hr` for the hole around the camera, and `bot` for where the band starts
- **ticker:** `x`, `y`, `r`, where the bubble sits

LIVE Studio caches the page, so add `?v=2` (then 3, 4…) to the link after each edit and click **Apply**.

## When something breaks

- **An overlay stops drawing:** delete the Link source and add it again. Old sources sometimes get stuck.
- **No chat or stats:** check the reader's tab. It can't connect until you're live, and the username goes without the `@`.
- **Combo doesn't move:** make sure `typing-server.py` is running. It only reads a key-press count from macOS (no key contents) and listens on 127.0.0.1 only.

## Say hi

I stream programming and AI on TikTok as [@azzam_dev](https://www.tiktok.com/@azzam_dev). If you use these, show me your setup in chat. If it saved you time, a 🌹 on [the live](https://www.tiktok.com/@azzam_dev/live) is a nice thanks.

Bugs and ideas: [open an issue](https://github.com/Azzam-Alrashed/azzam-stream/issues).

## License

MIT, see [LICENSE](LICENSE).
