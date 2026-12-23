// Two ways for an open page to pick up new code by itself:
//   ?dev     reloads whenever a file of the theme changes, and fits the browser window (for building)
//   ?follow  reloads only when someone runs "touch retro/.release" (for a live stream: finished steps only)
const params = new URLSearchParams(location.search);
if (params.has('dev')) {
  const fit = () => { document.documentElement.style.zoom = Math.min(innerWidth / 1080, innerHeight / 1920); };
  addEventListener('resize', fit); fit();
}
const watch = params.has('dev') ? 'version' : params.has('follow') ? 'release' : null;
if (watch) {
  let version;
  setInterval(async () => {
    try {
      const reply = await fetch(watch);
      if (!reply.ok) return;
      const now = await reply.text();
      if (version && now !== version) location.reload();
      version = now;
    } catch {}
  }, 1000);
}
