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

// Live stream stats for the stats strip: ../stats.json
const statsOut = path.join(__dirname, '..', 'stats.json');
const stats = { start: Date.now(), viewers: 0, peak: 0, likes: 0, chats: 0, gifts: 0, follows: 0, shares: 0, joins: 0 };
const saveStats = () => fs.writeFileSync(statsOut, JSON.stringify(stats));
saveStats();
live.on(WebcastEvent.ROOM_USER, d => { if (!global.ru) { global.ru = 1; console.log('ROOM_USER', JSON.stringify(d).slice(0, 400)); }
  stats.viewers = d.viewerCount ?? d.totalUser ?? d.total ?? stats.viewers; stats.peak = Math.max(stats.peak, stats.viewers); saveStats(); });
live.on(WebcastEvent.LIKE, d => {
  if (!global.lk) { global.lk = 1; const c = { ...d }; delete c.common; delete c.user; console.log('LIKE', JSON.stringify(c).slice(0, 400)); }
  const total = +(d.total ?? d.totalLikeCount ?? d.totalLikes ?? 0);   // TikTok's own running total for the room
  stats.likes = total > 0 ? Math.max(stats.likes, total) : stats.likes + (d.likeCount || d.count || 1); saveStats(); });
live.on(WebcastEvent.CHAT, () => { stats.chats++; saveStats(); });
live.on(WebcastEvent.MEMBER, () => { stats.joins++; saveStats(); });
live.on(WebcastEvent.FOLLOW, () => { stats.follows++; saveStats(); });
live.on(WebcastEvent.SHARE, () => { stats.shares++; saveStats(); });
live.on(WebcastEvent.GIFT, d => { if (d.giftType === 1 && !d.repeatEnd) return; stats.gifts += d.repeatCount || 1; saveStats(); });

// TikTok's sign server sometimes refuses; keep trying every 15 seconds.
function connect() {
  live.connect()
    .then(s => { console.log('Connected to room', s.roomId);
      const r = s.roomInfo || {}; const t = r.create_time || r.start_time || (r.data && r.data.create_time);
      console.log('ROOMINFO', t, Object.keys(r).slice(0, 30).join(','));
      if (t) stats.start = t * 1000;
      const rs = (r.data && r.data.stats) || r.stats || {}; console.log('ROOMSTATS', JSON.stringify(rs).slice(0, 300));
      if (rs.like_count) stats.likes = Math.max(stats.likes, +rs.like_count);
      if (rs.enter_count) stats.joins = Math.max(stats.joins, +rs.enter_count);   // TikTok's own totals since the live began
      if (rs.follow_count) stats.follows = Math.max(stats.follows, +rs.follow_count);
      saveStats(); })
    .catch(e => { console.error('Could not connect, retrying:', e.message); setTimeout(connect, 15000); });
}
connect();
