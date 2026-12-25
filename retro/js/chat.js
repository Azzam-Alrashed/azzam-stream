// Orders from the TikTok chat, once a second. pc.py reads the messages and passes on only the orders it knows, never the
// text or the names, so nothing a viewer writes can get onto the PC.
export function listen(act) {
  let last = null;                                                        // the newest message seen; what came before the page opened is not done again
  setInterval(async () => {
    try {
      const reply = await fetch('chat', { cache: 'no-cache' });
      if (!reply.ok) return;
      const { newest, orders } = await reply.json();
      if (last !== null && newest >= last) for (const [id, what, number] of orders) if (id > last) act(what, number);
      last = newest;                                                      // smaller than before: the chat reader started again
    } catch {}
  }, 1000);
}
