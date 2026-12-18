// Reads your TikTok live chat and keeps the last 30 messages in ../chat.json,
// which the ticker page reads every second. Run: node reader.js <username>
const fs = require('fs');
const path = require('path');
const { TikTokLiveConnection, WebcastEvent } = require('tiktok-live-connector');

const user = process.argv[2];
const out = path.join(__dirname, '..', 'chat.json');
let messages = [];
let id = 0;

function save() { fs.writeFileSync(out, JSON.stringify(messages)); }
save();

const live = new TikTokLiveConnection(user);
live.on(WebcastEvent.CHAT, data => {
  if (!global.seen) { global.seen = 1; const d={...data}; delete d.common; delete d.user; console.log(JSON.stringify(d).slice(0,800)); }
  messages.push({ id: ++id, name: data.user.nickname || data.user.uniqueId, text: data.comment ?? data.content ?? '' });
  messages = messages.slice(-30);
  save();
  console.log(`${data.user.uniqueId}: ${data.comment}`);
});
// Likes, gifts and new viewers go to ../events.json for the sea animation.
const evOut = path.join(__dirname, '..', 'events.json');
let events = [], evId = 0;
const nameOf = d => (d.user && (d.user.nickname || d.user.uniqueId)) || '';
function addEvent(type, name, count) {
  events.push({ id: ++evId, type, name, count });
  events = events.slice(-60);
  fs.writeFileSync(evOut, JSON.stringify(events));
}
addEvent('start', '', 0);
live.on(WebcastEvent.LIKE, d => addEvent('like', nameOf(d), d.likeCount || 1));
live.on(WebcastEvent.MEMBER, d => addEvent('join', nameOf(d), 1));
live.on(WebcastEvent.GIFT, d => {
  // Streakable gifts fire once per tap; count only when the streak ends.
  if (d.giftType === 1 && !d.repeatEnd) return;
  addEvent('gift', nameOf(d), d.repeatCount || 1);
});

// TikTok's sign server sometimes refuses; keep trying every 15 seconds.
function connect() {
  live.connect()
    .then(s => console.log('Connected to room', s.roomId))
    .catch(e => { console.error('Could not connect, retrying:', e.message); setTimeout(connect, 15000); });
}
connect();
