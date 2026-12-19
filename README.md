# azzam-stream

Browser-source overlays for TikTok live streams: animated rings, waves, a chat ticker, stats chips and more.

## Pieces

- `combo.html`, `waves.html`, `arabic-ring.html`, `sound-ring.html`, `compile-race.html`, `ticker.html` — overlay pages (add as browser sources in OBS or similar).
- `chat/reader.js` — connects to a TikTok live and writes `chat.json`, `events.json` and `stats.json`, which the pages poll.
- `typing-server.py` — small local helper server.

## Run

```bash
cd chat && npm install
node reader.js <tiktok-username>
```

Then serve the folder locally (e.g. `python3 -m http.server`) and open the overlay pages.

## License

MIT — see [LICENSE](LICENSE).
