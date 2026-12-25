---
description: Fix the stream overlay/animations not showing in TikTok LIVE Studio
---

The overlay animations aren't showing on my TikTok live. Fix it yourself, end to end; I'm busy streaming.

1. Run `curl -s -o /dev/null -w "%{http_code}" http://127.0.0.1:8765/stream.html`. If it isn't 200, stop any stale `http.server 8765` process, then start `python3 -m http.server 8765 --bind 127.0.0.1` from this repo in a Terminal panel tab with run_in_terminal (title "overlay server"). Don't run it as a Bash background job. Also check that `typing-server.py` and `node reader.js` are running, and restart them the same way if they aren't.
2. Use computer use on TikTok LIVE Studio. It's usually on the "Sidecar Display (AirPlay)" monitor. Request full-screen control, bring the app forward, click the "Link" source in the sources list, then click the circular refresh icon at the far left of the toolbar that appears above the preview.
3. Zoom in on the preview to confirm the word ring, waves and combo meter are back. Then release full-screen control and the app locks.
4. Tell me in one line what was broken and that it's fixed.
