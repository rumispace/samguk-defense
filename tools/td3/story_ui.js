/*SCRIPT*/
// ───────── 저장 ─────────
const NAME = { liubei: '유비', guanyu: '관우', zhangfei: '장비', sol: '솔이', solkid: '솔이', zhaoyun: '조운', militia: '의용병', elder: '마을 어르신', merchant: '장세평', teacher: '노식', officer: '조정의 관리', neighbor: '이웃', grunt: '황건 병사', bandit: '정원지', zhangbao: '장보', lubu: '여포' };
const fresh = () => ({ i: 0, lv: {}, bond: {}, kills: {}, retry: {}, pts: 0, items: [], stars: [], flags: {}, talked: {} });
let SV = fresh(); try { SV = { ...fresh(), ...JSON.parse(localStorage.getItem('td3.save') || '{}') }; } catch (e) {}
function save() { try { localStorage.setItem('td3.save', JSON.stringify(SV)); } catch (e) {} }
const HSCALE = { sol: 0.82, militia: 0.88 };
const militiaCap = () => 2 + (SV.flags.spare === 'yes' ? 1 : 0);
let M = 'title', UT = 0, SC = null, CAMP = null, REPLAY = false;

// ───────── 잔잔한 현 (이야기·본영) ─────────
let calmT = 0, calmN = 0;
const CALM = [220, 0, 329.6, 0, 293.7, 261.6, 0, 220, 0, 196, 220, 0, 261.6, 0, 0, 0, 293.7, 0, 392, 0, 329.6, 293.7, 0, 261.6, 0, 220, 196, 0, 220, 0, 0, 0];
function calmTick() {
  bgmBus.gain.setTargetAtTime(0.3, AC.currentTime, 0.3);
  if (calmT < AC.currentTime) calmT = AC.currentTime + 0.05;
  while (calmT < AC.currentTime + 0.2) { const f = CALM[calmN % CALM.length]; if (f) pluck(f, calmT, 1.8, 0.4); if (calmN % 16 === 0) pluck(110, calmT, 2.6, 0.25); calmT += 0.42; calmN++; }
}

// ───────── 진행 ─────────
function enter(i) {
  SV.i = clamp(i, 0, FLOW.length - 1); const f = FLOW[SV.i]; CAMP = null; REPLAY = false;
  if (f.s) { startScene(SCENES[f.s], advance); }
  else if (f.b !== undefined) startBattle(f.b);
  else if (f.c !== undefined) { M = 'camp'; CAMP = { n: f.c, tab: null }; }
  else M = 'end';
  save();
}
function advance() { enter(SV.i + 1); }
function startBattle(n) {
  newGame('build', n); M = 'battle'; SFX('wave');
  G.fx.push({ k: 'banner', text: `제${n + 1}화 ${CUR.name}`, sub: CUR.gate === '성문' ? '성문을 지켜라' : `${CUR.gate}를 지켜라`, t: 0, max: 2 });
}
function battleWon() {
  const old = SV.stars[SI] || 0; G.earn = Math.max(0, G.stars - old) + (old ? 0 : 1); SV.pts += G.earn; SV.stars[SI] = Math.max(old, G.stars); SV.retry[SI] = 0;
  const b = Object.entries(G.killsBy).sort((a, c) => c[1] - a[1])[0]; G.mvp = b || null; save();
}
function joinHero(k) {
  if (!GEN_KEYS.includes(k)) { GEN_KEYS.push(k); layoutCards(); }
  G.fx.push({ k: 'txt', x: CPX + CPW - 60, y: CPY - 24, s: `${GENS[k].name} 합류!`, col: '#ffd84d', t: 0, max: 3, size: 26 }); SFX('win');
}
function cutin(k, s) { G.cuts.push({ k, s, t: 0, max: 2.2 + s.length * 0.06 }); }
function sayOnce(id, k, s) { if (!G.said[id]) { G.said[id] = 1; cutin(k, s); } }
function bark(t, s) { G.barks = (G.barks || []).filter(b => b.t !== t); G.barks.push({ t, s, at: G.t }); }

// ───────── 장면 ─────────
function startScene(sc, done, keep) { M = 'scene'; SC = { bg: sc.bg, mood: sc.mood, title: sc.title || '', goal: sc.goal || '', cast: sc.cast || [], lines: sc.lines, i: -1, at: UT, done, keep, card: null }; nextLine(); }
function nextLine() {
  while (true) {
    SC.i++; SC.at = UT; SC.card = null; const l = SC.lines[SC.i];
    if (!l) { const d = SC.done; SC = null; d(); return; }
    if (Array.isArray(l)) { LOG.push([l[0], lineText(l)]); if (LOG.length > 60) LOG.shift(); return; }
    if (l.choice) return;
    if (l.bg) SC.bg = l.bg; if (l.mood) SC.mood = l.mood; if (l.cast) SC.cast = l.cast; if (l.sfx) SFX(l.sfx);
    if (l.item) { if (!SV.items.includes(l.item)) SV.items.push(l.item); SC.card = { item: l.item }; SFX('ready'); return; }
    if (l.tip) { SC.card = { tip: typeof l.tip === 'function' ? l.tip() : l.tip }; return; }
  }
}
const lineText = l => typeof l[1] === 'function' ? l[1]() : l[1];
function sceneTap() {
  const l = SC.lines[SC.i]; if (l.choice) return;
  if (UT - SC.at < 0.12) return;
  if (Array.isArray(l) && (UT - SC.at) * 38 < lineText(l).length) { SC.at = UT - 99; return; }
  SFX('tap'); nextLine();
}
function chooseAt(j) { const l = SC.lines[SC.i]; if (!l || !l.choice) return; LOG.push(['', `→ ${l.choice[j][1]}`]); SV.flags[l.key] = l.choice[j][0]; save(); SFX('ready'); nextLine(); }
// 건너뛰기: 선택과 기념품은 건너뛰지 않는다
function skipScene() { while (SC) { nextLine(); if (!SC) return; const l = SC.lines[SC.i]; if (l.choice || l.item || l.tip) return; } }
function modeTap() { if (M === 'scene' && SC) sceneTap(); }

function wrap(s, px, w) {
  ctx.font = FONT(px); const out = []; let cur = '';
  for (const word of s.split(' ')) { const n = cur ? cur + ' ' + word : word; if (ctx.measureText(n).width > w && cur) { out.push(cur); cur = word; } else cur = n; }
  if (cur) out.push(cur); return out;
}
const PAINT = {};
function paintBG(kind) {
  if (ART['scene_' + kind]) return ART['scene_' + kind];
  if (PAINT[kind]) return PAINT[kind];
  const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
  const sky = { road: ['#e8b878', '#f3ddb0'], ruin: ['#8a4a3c', '#d9966a'], peach: ['#bcd8e2', '#f8e6e2'], mount: ['#a8a690', '#e2d3aa'], castle: ['#aab8c4', '#e4e6e4'], camp: ['#141a30', '#33395a'], title: ['#d98a5a', '#f7dba8'] }[kind];
  const gnd = { road: ['#b79a66', '#8a6f46'], ruin: ['#6e5642', '#4a392c'], peach: ['#a2b26c', '#75864a'], mount: ['#988a58', '#6b5f3e'], castle: ['#b8bab2', '#8c9088'], camp: ['#3a3a34', '#22221f'], title: ['#a8a060', '#6e6a3c'] }[kind];
  const ink = kind === 'camp' ? '30,36,66' : kind === 'ruin' ? '70,34,34' : '84,92,96';
  let gr = g.createLinearGradient(0, 0, 0, 430); gr.addColorStop(0, sky[0]); gr.addColorStop(1, sky[1]); g.fillStyle = gr; g.fillRect(0, 0, W, H);
  g.fillStyle = kind === 'camp' ? '#f4ecc8' : 'rgba(255,240,205,.85)'; g.beginPath(); g.arc(kind === 'camp' ? 1010 : 930, 120, kind === 'camp' ? 34 : 52, 0, 7); g.fill();
  if (kind === 'camp') for (let i = 0; i < 90; i++) { g.fillStyle = `rgba(255,250,225,${0.2 + Math.random() * 0.6})`; g.fillRect(Math.random() * W, Math.random() * 300, 2, 2); }
  for (let L = 0; L < 3; L++) { g.fillStyle = `rgba(${ink},${0.2 + L * 0.16})`; g.beginPath(); g.moveTo(0, 440); for (let x = 0; x <= W; x += 16) g.lineTo(x, 250 + L * 52 - Math.abs(Math.sin(x * 0.0042 + L * 1.9)) * (120 - L * 26) - Math.sin(x * 0.021 + L) * 11); g.lineTo(W, 440); g.fill(); }
  gr = g.createLinearGradient(0, 390, 0, H); gr.addColorStop(0, gnd[0]); gr.addColorStop(1, gnd[1]); g.fillStyle = gr; g.beginPath(); g.moveTo(0, 408); g.quadraticCurveTo(W / 2, 376, W, 408); g.lineTo(W, H); g.lineTo(0, H); g.fill();
  const house = (x, y, s, burnt) => { g.save(); g.translate(x, y); g.scale(s, s); g.fillStyle = burnt ? '#3a2a22' : '#c9ad7c'; g.fillRect(-62, -66, 124, 68); g.strokeStyle = '#4a3420'; g.lineWidth = 4; g.strokeRect(-62, -66, 124, 68); g.fillStyle = '#4a3420'; g.fillRect(-14, -48, 28, 50);
    if (burnt) { g.strokeStyle = '#1e1511'; g.lineWidth = 9; g.beginPath(); g.moveTo(-78, -62); g.lineTo(-20, -112); g.moveTo(24, -108); g.lineTo(70, -58); g.moveTo(-40, -66); g.lineTo(-34, -100); g.stroke(); }
    else { g.fillStyle = '#a5803f'; g.beginPath(); g.moveTo(-88, -58); g.quadraticCurveTo(-46, -122, 0, -124); g.quadraticCurveTo(46, -122, 88, -58); g.closePath(); g.fill(); g.stroke(); g.lineWidth = 1.5; g.strokeStyle = 'rgba(80,54,20,.5)'; for (let k = -4; k <= 4; k++) { g.beginPath(); g.moveTo(k * 7, -120); g.lineTo(k * 19, -60); g.stroke(); } }
    g.restore(); };
  const tree = (x, y, s, cols) => { g.save(); g.translate(x, y); g.scale(s, s); g.strokeStyle = '#4e3524'; g.lineCap = 'round'; g.lineWidth = 15; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(-12, -70, 8, -130); g.stroke(); g.lineWidth = 8; g.beginPath(); g.moveTo(-3, -72); g.lineTo(-56, -132); g.moveTo(2, -88); g.lineTo(58, -142); g.stroke();
    for (let i = 0; i < 46; i++) { const a = i * 2.4, r = Math.sqrt(i / 46) * 92; g.fillStyle = cols[i % 3]; g.beginPath(); g.arc(Math.cos(a) * r, -168 + Math.sin(a) * r * 0.62, 17 + (i * 7) % 9, 0, 7); g.fill(); } g.restore(); };
  const PK = ['#eda9bb', '#f7cdd7', '#e592a9'], GN = ['#6f8246', '#86985a', '#5c6e3a'], SN = ['#8d9a94', '#e9eeee', '#a9b4ae'];
  if (kind === 'road') { house(170, 440, 1.25); house(1090, 436, 1.35); house(330, 412, 0.8); tree(980, 430, 0.9, GN); }
  if (kind === 'ruin') { house(1080, 440, 1.4, 1); house(170, 430, 1.15, 1); house(940, 410, 0.8, 1); }
  if (kind === 'peach') { tree(150, 452, 1.5, PK); tree(1120, 452, 1.55, PK); tree(410, 418, 0.85, PK); tree(860, 414, 0.8, PK); }
  if (kind === 'mount') { tree(120, 446, 1.2, ['#b8662c', '#d9923c', '#8a4a26']); tree(1150, 446, 1.3, ['#b8662c', '#d9923c', '#8a4a26']); }
  if (kind === 'castle') { g.fillStyle = '#7f8580'; g.fillRect(700, 210, 580, 204); g.strokeStyle = 'rgba(50,56,56,.35)'; g.lineWidth = 2; for (let y = 226; y < 410; y += 22) { g.beginPath(); g.moveTo(700, y); g.lineTo(W, y); g.stroke(); } g.fillStyle = '#7f8580'; for (let x = 700; x < W; x += 44) g.fillRect(x, 190, 26, 24); g.fillStyle = '#3a2c20'; g.beginPath(); g.moveTo(1010, 414); g.lineTo(1010, 320); g.quadraticCurveTo(1060, 270, 1110, 320); g.lineTo(1110, 414); g.fill(); tree(140, 446, 1.2, SN); }
  if (kind === 'camp') { for (const [x, s] of [[150, 1.3], [1130, 1.4]]) { g.save(); g.translate(x, 440); g.scale(s, s); g.fillStyle = '#5d5240'; g.beginPath(); g.moveTo(-92, 0); g.lineTo(0, -120); g.lineTo(92, 0); g.closePath(); g.fill(); g.strokeStyle = '#2a231a'; g.lineWidth = 4; g.stroke(); g.fillStyle = '#231d15'; g.beginPath(); g.moveTo(-22, 0); g.lineTo(0, -74); g.lineTo(22, 0); g.fill(); g.restore(); } }
  if (kind === 'title') { tree(130, 640, 2.1, PK); tree(1170, 640, 2, PK); }
  return PAINT[kind] = c;
}
function drawMood(m, t) {
  ctx.save();
  if (m === 'dusk') { ctx.fillStyle = 'rgba(200,90,40,.12)'; ctx.fillRect(0, 0, W, H); }
  if (m === 'night') { ctx.fillStyle = 'rgba(18,26,70,.36)'; ctx.fillRect(0, 0, W, H); for (let i = 0; i < 16; i++) { const x = (i * 97 + Math.sin(t * 0.5 + i) * 40) % W, y = 200 + (i * 61) % 380 + Math.sin(t * 0.8 + i * 2) * 18; ctx.globalAlpha = 0.35 + 0.35 * Math.sin(t * 1.4 + i); ctx.fillStyle = '#ffe890'; ctx.beginPath(); ctx.arc(x, y, 3, 0, 7); ctx.fill(); } }
  if (m === 'petal') for (let i = 0; i < 26; i++) { const x = (i * 131 + t * (22 + i % 5 * 6)) % (W + 40) - 20, y = (i * 83 + t * (28 + i % 4 * 8)) % (H + 40) - 20; ctx.save(); ctx.translate(x, y); ctx.rotate(t * 0.8 + i); ctx.fillStyle = i % 2 ? '#f6c3cf' : '#eda5b8'; ctx.beginPath(); ctx.ellipse(0, 0, 7, 4, 0, 0, 7); ctx.fill(); ctx.restore(); }
  if (m === 'snow') { ctx.fillStyle = 'rgba(210,225,240,.10)'; ctx.fillRect(0, 0, W, H); ctx.fillStyle = 'rgba(255,255,255,.9)'; for (let i = 0; i < 60; i++) { const x = (i * 71 + Math.sin(t * 0.6 + i) * 26 + t * 12) % W, y = (i * 47 + t * (34 + i % 5 * 9)) % H; ctx.beginPath(); ctx.arc(x, y, 1.6 + i % 3, 0, 7); ctx.fill(); } }
  if (m === 'rain') { ctx.fillStyle = 'rgba(24,30,48,.26)'; ctx.fillRect(0, 0, W, H); ctx.strokeStyle = 'rgba(200,215,235,.34)'; ctx.lineWidth = 2; ctx.beginPath(); for (let i = 0; i < 60; i++) { const y = (i * 53 + t * 720) % (H + 60) - 30, x = (i * 89 - y * 0.18 + W) % W; ctx.moveTo(x, y); ctx.lineTo(x - 5, y + 24); } ctx.stroke(); }
  ctx.restore();
}
function portrait(k, x, y, w, h) {
  ctx.save(); rr(x, y, w, h, 12); ctx.clip(); ctx.fillStyle = '#3a2d20'; ctx.fillRect(x, y, w, h); face(faceKey(k), k, x, y, w, h, GENS[k] ? GENS[k].col : '#8a7a5e'); ctx.restore();
  rr(x, y, w, h, 12); ctx.lineWidth = 3; ctx.strokeStyle = UI.gold; ctx.stroke();
}
function itemIcon(k, x, y, s) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  if (k === 'shoe') { ellipse(0, 4, 30, 14, '#d8b56a'); ctx.beginPath(); ctx.moveTo(-14, -4); ctx.quadraticCurveTo(4, -26, 20, -2); ctx.lineWidth = 5; ctx.strokeStyle = '#8a6430'; ctx.stroke(); }
  if (k === 'cloth') { rr(-24, -14, 48, 34, 10); fillStroke('#c86a5a'); circle(0, -18, 8, '#c86a5a'); ctx.strokeStyle = 'rgba(255,240,220,.6)'; ctx.lineWidth = 2; ctx.strokeRect(-14, -4, 28, 14); }
  if (k === 'branch') { stick(-26, 20, 24, -18, '#6a4526', 5); for (const [a, b] of [[-10, 2], [6, -12], [22, -22], [2, 8]]) circle(a, b, 8, '#f3b3c2', 2); }
  if (k === 'iron') { ctx.beginPath(); ctx.moveTo(-26, 14); ctx.lineTo(-14, -14); ctx.lineTo(18, -18); ctx.lineTo(28, 10); ctx.closePath(); fillStroke('#8f9aa6'); }
  if (k === 'book') { rr(-20, -26, 40, 52, 4); fillStroke('#4f6f8f'); ctx.fillStyle = '#f3e4c2'; ctx.fillRect(-6, -20, 14, 34); }
  if (k === 'mane') { for (let q = -3; q <= 3; q++) { ctx.beginPath(); ctx.moveTo(q * 3, -22); ctx.quadraticCurveTo(q * 9, 4, q * 7, 26); ctx.lineWidth = 5; ctx.strokeStyle = q % 2 ? '#fff' : '#d8dde4'; ctx.stroke(); } circle(0, -22, 8, '#b8452f', 2); }
  ctx.restore();
}
// 이야기 장면에서는 무기를 내려놓는다 (여포만 든다)
function actor(x, y, s, o) { const L = LOOKS[o.look], w = L.weapon; if (o.look !== 'lubu') L.weapon = 'none'; if (o.look === 'solkid') L.sad = !SV.flags.gift; chibi(x, y, s, o); L.weapon = w; }
function drawScene() {
  ctx.drawImage(paintBG(SC.bg), 0, 0); if (SC.bg === 'camp') bonfire(540, 500);
  const l = SC.lines[SC.i], who = Array.isArray(l) ? l[0] : null;
  SC.cast.forEach(([k, x, f], i) => { const on = who === k, s = (k === 'solkid' ? 1.65 : k === 'sol' ? 1.9 : k === 'lubu' ? 2.6 : 2.3) * (on ? 1.04 : 1); actor(x, 548 - (on ? Math.abs(Math.sin((UT - SC.at) * 7)) * 9 * Math.max(0, 1 - (UT - SC.at)) : 0), s, { look: k, face: f, anim: UT + i * 0.7, boss: k === 'lubu' }); });
  drawMood(SC.mood, UT);
  if (AUTOP && !LOGV && !SC.keep && !l.choice && UT - SC.at > (SC.card ? 4 : lineText(l).length / 38 + 1.7)) { nextLine(); if (!SC) { BTNS = []; return; } }
  if (LOGV) { drawLog(); return; }
  if (!SC.card) sceneTop();
  if (SC.card) { drawCard(); return; }
  if (l.choice) {
    ctx.fillStyle = 'rgba(10,6,4,.45)'; ctx.fillRect(0, 0, W, H); textS(l.key === 'why' ? '무엇이라 답할까?' : '어떻게 할까?', W / 2, 200, 38, UI.goldL, 'center', 6, '#1a1008');
    l.choice.forEach(([, s], j) => { const y = 260 + j * 110; panel(W / 2 - 330, y, 660, 86, 18); text(s, W / 2, y + 44, 26, UI.cream); btn(W / 2 - 330, y, 660, 86, () => chooseAt(j)); });
    text('이 선택은 나중에 다시 돌아옵니다', W / 2, 508, 18, UI.dim, 'center', 4, '#1a1008'); return;
  }
  const s = lineText(l), x0 = who ? 312 : 190, shown = s.slice(0, Math.floor((UT - SC.at) * 38));
  woodBox(146, 562, 988, 148);
  if (who) { ribbon(262, 540, 60 + (NAME[who].length + (HANJA[who] ? 3.4 : 0)) * 25, 44, HANJA[who] ? `${NAME[who]} [${HANJA[who]}]` : NAME[who], 24, 34); portrait(who, 166, 548, 122, 122); }
  let n = shown.length; wrap(s, 27, 1096 - x0).forEach((ln, j) => { if (n > 0) text(ln.slice(0, n), x0, (who ? 614 : 602) + j * 38, 27, who ? '#fff6df' : '#eed9a8', 'left', 3, '#2a1a0e'); n -= ln.length + 1; });
  if (shown.length >= s.length) { ctx.globalAlpha = 0.65 + 0.35 * Math.sin(UT * 4); text('▶ 눌러서 계속', 1106, 688, 17, UI.goldL, 'right', 3, '#2a1a0e'); ctx.globalAlpha = 1; }
}
const HANJA = { liubei: '劉備', guanyu: '關羽', zhangfei: '張飛', zhaoyun: '趙雲', lubu: '呂布', teacher: '盧植', zhangbao: '張寶', bandit: '程遠志', merchant: '張世平' };
function wood(y, h) { const g = ctx.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, '#7a5233'); g.addColorStop(0.5, '#5f3d25'); g.addColorStop(1, '#4a2e1b'); return g; }
function ribbon(x, y, w, h, s, px, tx = 24) {
  ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + w - h * 0.42, y); ctx.lineTo(x + w, y + h / 2); ctx.lineTo(x + w - h * 0.42, y + h); ctx.lineTo(x, y + h); ctx.closePath(); ctx.fillStyle = wood(y, h); ctx.fill(); ctx.lineWidth = 5; ctx.strokeStyle = '#3a2314'; ctx.stroke(); ctx.lineWidth = 2; ctx.strokeStyle = '#c99a5a'; ctx.stroke(); text(s, x + tx, y + h / 2 + 1, px, '#ffedc8', 'left', 4, '#2e1b0f');
}
function woodBox(x, y, w, h) {
  rr(x, y + 5, w, h, 10); ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.fill(); rr(x, y, w, h, 10); ctx.fillStyle = wood(y, h); ctx.fill(); ctx.lineWidth = 6; ctx.strokeStyle = '#3a2314'; ctx.stroke(); ctx.lineWidth = 2.5; ctx.strokeStyle = '#c99a5a'; ctx.stroke();
  rr(x + 12, y + 12, w - 24, h - 24, 6); ctx.fillStyle = 'rgba(38,22,12,.72)'; ctx.fill(); ctx.lineWidth = 1.5; ctx.strokeStyle = 'rgba(201,154,90,.6)'; ctx.stroke();
  ctx.lineWidth = 3; ctx.strokeStyle = '#d9b071'; for (const [cx, cy, a, b] of [[x + 8, y + 8, 1, 1], [x + w - 8, y + 8, -1, 1], [x + 8, y + h - 8, 1, -1], [x + w - 8, y + h - 8, -1, -1]]) { ctx.beginPath(); ctx.moveTo(cx, cy + b * 30); ctx.lineTo(cx, cy); ctx.lineTo(cx + a * 30, cy); ctx.moveTo(cx + a * 8, cy + b * 22); ctx.lineTo(cx + a * 8, cy + b * 8); ctx.lineTo(cx + a * 22, cy + b * 8); ctx.stroke(); }
}
function woodBtn(x, y, w, h, s, fn, on) { rr(x, y, w, h, 9); ctx.fillStyle = on ? '#a8552e' : wood(y, h); ctx.fill(); ctx.lineWidth = 5; ctx.strokeStyle = '#3a2314'; ctx.stroke(); ctx.lineWidth = 2; ctx.strokeStyle = on ? '#ffe29a' : '#c99a5a'; ctx.stroke(); text(s, x + w / 2, y + h / 2 + 1, 20, '#ffedc8', 'center', 4, '#2e1b0f'); btn(x - 4, y - 4, w + 8, h + 8, fn); }
let AUTOP = false, LOGV = false, LOG = [];
function sceneTop() {
  if (SC.keep) return;
  ribbon(0, 20, 96 + SC.title.length * 25, 58, SC.title, 27, 92);
  ctx.beginPath(); ctx.moveTo(18, 12); ctx.lineTo(80, 12); ctx.lineTo(80, 82); ctx.lineTo(49, 100); ctx.lineTo(18, 82); ctx.closePath(); ctx.fillStyle = '#a8402c'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = '#e0b070'; ctx.stroke(); text('이야기', 49, 50, 18, '#ffedc8', 'center', 3, '#4a1408');
  if (SC.goal) ribbon(0, 200, 66 + SC.goal.length * 19, 48, `목표 · ${SC.goal}`, 19, 18);
  woodBtn(1006, 20, 100, 56, '건너뛰기', skipScene); woodBtn(1118, 20, 72, 56, '자동', () => { AUTOP = !AUTOP; SFX('tap'); }, AUTOP); woodBtn(1202, 20, 66, 56, '기록', () => { LOGV = true; SFX('tap'); });
}
function drawLog() {
  BTNS = []; ctx.fillStyle = 'rgba(8,6,4,.6)'; ctx.fillRect(0, 0, W, H); btn(0, 0, W, H, () => { LOGV = false; }); woodBox(140, 50, 1000, 620); textS('지난 대사', W / 2, 96, 32, UI.goldL);
  let y = 640; for (let i = LOG.length - 1; i >= 0 && y > 160; i--) { const [k, s] = LOG[i], ls = wrap(s, 20, 780); y -= ls.length * 28 + 12; if (y < 130) break; if (k) text(NAME[k], 270, y + 14, 19, UI.goldL, 'right'); ls.forEach((q, j) => text(q, 292, y + 14 + j * 28, 20, k ? '#fff6df' : '#cdb98c', 'left')); }
}
function drawCard() {
  const c = SC.card; ctx.fillStyle = 'rgba(10,6,4,.5)'; ctx.fillRect(0, 0, W, H); panel(W / 2 - 330, 210, 660, 270, 22);
  if (c.item) { const it = ITEMS[c.item]; text('추억함에 담았습니다', W / 2, 246, 18, UI.dim); itemIcon(it.icon(), W / 2, 304, 1.5); textS(it.name(), W / 2, 366, 34, UI.goldL); wrap(it.text(), 22, 600).forEach((s, i) => text(s, W / 2, 410 + i * 30, 22, UI.cream)); }
  else { textS('알아 두기', W / 2, 254, 30, UI.goldL); wrap(c.tip, 25, 590).forEach((s, i) => text(s, W / 2, 312 + i * 38, 25, UI.cream)); }
  ctx.globalAlpha = 0.6 + 0.4 * Math.sin(UT * 4); text('화면을 누르면 계속', W / 2, 520, 20, UI.goldL, 'center', 4, '#1a1008'); ctx.globalAlpha = 1;
}
function bonfire(x, y) {
  const gl = ctx.createRadialGradient(x, y, 10, x, y, 320); gl.addColorStop(0, `rgba(255,170,70,${0.42 + 0.05 * Math.sin(UT * 5)})`); gl.addColorStop(1, 'rgba(255,140,40,0)'); ctx.fillStyle = gl; ctx.fillRect(x - 330, y - 330, 660, 660);
  stick(x - 34, y + 8, x + 34, y - 4, '#5a3a20', 9); stick(x - 34, y - 4, x + 34, y + 8, '#6a4526', 9); const t0 = G.t; G.t = UT; flame(x - 14, y, 50, 1); flame(x + 14, y, 46, 1); flame(x, y, 78, 1); G.t = t0;
}

// ───────── 본영 ─────────
const CAMPERS = n => ['guanyu', 'zhangfei', ...(n >= 2 ? ['sol'] : [])];
const trainCost = k => SV.lv[k] || 1;
function talk(k) {
  const id = CAMP.n + k; const back = () => { M = 'camp'; }; const c = CAMP;
  if (!SV.talked[id]) { SV.talked[id] = 1; SV.bond[k] = (SV.bond[k] || 0) + 1; SV.bond.liubei = Math.max(SV.bond.liubei || 0, SV.bond[k]); save(); c.up = k; c.upAt = UT; }
  SFX('tap'); startScene({ bg: 'camp', mood: 'none', cast: [[k, 380, 1], ['liubei', 720, -1]].concat(TALKS[c.n][k].some(q => q[0] === 'guanyu') && k === 'zhangfei' ? [['guanyu', 960, -1]] : []), lines: TALKS[c.n][k] }, back, true);
}
function drawCamp() {
  ctx.drawImage(paintBG('camp'), 0, 0); bonfire(640, 500);
  const next = FLOW.slice(SV.i).find(f => f.b !== undefined).b, pos = { guanyu: 360, zhangfei: 500, sol: 800 };
  actor(920, 520, 1.7, { look: 'liubei', face: -1, anim: UT }); text('유비', 920, 552, 20, UI.cream, 'center', 4, '#111');
  CAMPERS(CAMP.n).forEach((k, i) => { const x = pos[k], y = 520; actor(x, y, k === 'sol' ? 1.4 : 1.7, { look: k, face: x < 640 ? 1 : -1, anim: UT + i });
    text(NAME[k], x, y + 32, 20, UI.cream, 'center', 4, '#111'); for (let q = 0; q < 4; q++) drawHeart(x - 27 + q * 18, y + 54, 6, q < (SV.bond[k] || 0) ? '#ff8fa3' : '#77705f');
    if (!SV.talked[CAMP.n + k]) { const by = y - 205 + Math.sin(UT * 3 + i) * 4; rr(x - 58, by - 18, 116, 36, 18); ctx.fillStyle = '#fff8e6'; ctx.fill(); ctx.lineWidth = 2.5; ctx.strokeStyle = LINE; ctx.stroke(); text('할 말이 있다', x, by + 1, 17, '#3a2614'); }
    if (!CAMP.tab) btn(x - 65, y - 220, 130, 290, () => talk(k)); });
  textS('본영', 40, 48, 40, UI.goldL, 'left', 6, '#0c0a08'); text(`다음 싸움 · 제${next + 1}화 ${STAGES[next].name}`, 130, 50, 21, UI.cream, 'left', 4, '#0c0a08');
  text('모닥불 앞의 동료를 눌러 이야기를 나누세요. 정이 깊어지면 더 강해집니다.', 42, 92, 19, UI.dim, 'left', 4, '#0c0a08');
  if (!CAMP.tab) {
    bigBtn(40, 630, 230, 68, `수련 (훈련 ${SV.pts})`, UI.blue, () => { CAMP.tab = 'train'; SFX('tap'); });
    bigBtn(290, 630, 200, 68, `추억함 ${SV.items.length}/5`, UI.grey, () => { CAMP.tab = 'box'; SFX('tap'); });
    bigBtn(980, 630, 260, 68, '길을 떠난다 ▶', UI.red, () => { SFX('wave'); advance(); });
  } else if (CAMP.tab === 'train') drawTrain(); else drawBox(() => { CAMP.tab = null; });
  soundBtn(1206, 16, 54);
}
function drawTrain() {
  ctx.fillStyle = 'rgba(8,6,4,.55)'; ctx.fillRect(0, 0, W, H); btn(0, 0, W, H, () => {}); panel(190, 90, 900, 540, 22); textS('수련', 230, 134, 36, UI.goldL, 'left'); text(`남은 훈련 ${SV.pts}`, 1050, 136, 22, UI.cream, 'right');
  const ks = ['liubei', ...CAMPERS(CAMP.n)];
  ks.forEach((k, i) => { const y = 176 + i * 92, lv = SV.lv[k] || 1, c = trainCost(k), top = lv >= 5, ok = !top && SV.pts >= c; portrait(k, 226, y, 76, 76);
    textS(NAME[k], 324, y + 24, 26, UI.goldL, 'left'); for (let q = 0; q < 5; q++) drawStar(334 + q * 24, y + 56, 9, q < lv ? '#ffd84d' : '#4d4436'); text(`공격 +${(lv - 1) * 12}% · 정 +${(SV.bond[k] || 0) * 4}%`, 480, y + 56, 19, UI.cream, 'left');
    bigBtn(850, y + 8, 200, 58, top ? '다 익혔다' : `수련 (${c})`, ok ? UI.red : UI.grey, () => { if (!ok) { SFX('no'); return; } SV.pts -= c; SV.lv[k] = lv + 1; save(); SFX('ready'); }); });
  bigBtn(540, 556, 200, 56, '닫기', UI.grey, () => { CAMP.tab = null; SFX('tap'); });
}
function drawBox(close) {
  ctx.fillStyle = 'rgba(8,6,4,.55)'; ctx.fillRect(0, 0, W, H); btn(0, 0, W, H, () => {}); panel(150, 80, 980, 560, 22); textS('추억함', W / 2, 124, 36, UI.goldL);
  Object.entries(ITEMS).forEach(([k, it], i) => { const y = 160 + i * 78, has = SV.items.includes(k); rr(190, y, 900, 68, 12); ctx.fillStyle = 'rgba(255,240,205,.07)'; ctx.fill();
    if (has) { itemIcon(it.icon(), 236, y + 34, 0.85); text(it.name(), 290, y + 23, 22, UI.goldL, 'left'); text(it.text(), 290, y + 49, 18, UI.cream, 'left'); text(it.from, 1070, y + 23, 17, UI.dim, 'right'); } else text('아직 비어 있다', 290, y + 35, 19, '#6d655a', 'left'); });
  bigBtn(540, 566, 200, 56, '닫기', UI.grey, () => { SFX('tap'); close(); });
}

// ───────── 제목·끝·승리 ─────────
let ASK = false, BOX = false;
function drawTitle() {
  const ra = !!ART.scene_road; if (ra) ctx.drawImage(ART.scene_road, -330, -110, 1610, 906); else ctx.drawImage(paintBG('title'), 0, 0);
  [['zhangfei', 850], ['liubei', 640], ['guanyu', 430]].forEach(([k, x], i) => actor(x, 570, 2.5, { look: k, face: 1, anim: UT + i })); drawMood('petal', UT);
  if (ra) { const g = ctx.createLinearGradient(0, 0, 0, 290); g.addColorStop(0, 'rgba(30,16,8,.72)'); g.addColorStop(1, 'rgba(30,16,8,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, 290); }
  textS('천하수성', W / 2, 100, 96, UI.goldL, 'center', 12, '#2a1606'); textS('제1장 도원의 맹세', W / 2, 184, 36, '#fff3d6', 'center', 7, '#2a1606');
  text('짚신 장수가 처음으로 누군가를 지키기로 한 날의 이야기', W / 2, 228, 21, '#fff3d6', 'center', 5, '#2a1606');
  if (ASK) { ctx.fillStyle = 'rgba(8,6,4,.55)'; ctx.fillRect(0, 0, W, H); panel(W / 2 - 280, 240, 560, 220, 20); text('지금까지의 이야기를 지우고', W / 2, 288, 24, UI.cream); text('처음부터 시작할까요?', W / 2, 322, 24, UI.cream);
    bigBtn(W / 2 - 240, 366, 220, 64, '그만두기', UI.grey, () => { ASK = false; }); bigBtn(W / 2 + 20, 366, 220, 64, '처음부터', UI.red, () => { ASK = false; SV = fresh(); enter(0); }); return; }
  if (SV.i > 0) { bigBtn(W / 2 - 290, 590, 330, 76, '이어서 하기', UI.red, () => { SFX('wave'); enter(SV.i); }); bigBtn(W / 2 + 60, 590, 230, 76, '처음부터', UI.grey, () => { ASK = true; }); }
  else bigBtn(W / 2 - 165, 590, 330, 76, '이야기 시작', UI.red, () => { SFX('wave'); enter(0); });
  soundBtn(1206, 16, 54);
}
function drawEnd() {
  ctx.drawImage(paintBG('camp'), 0, 0); drawMood('snow', UT); if (BOX) { drawBox(() => { BOX = false; }); return; }
  textS('제1장 끝', W / 2, 74, 52, UI.goldL, 'center', 7, '#0c0a08'); textS('제2장 「허도의 밤」 솔이의 아버지를 찾아, 조조의 도성으로', W / 2, 128, 25, '#fff3d6', 'center', 5, '#0c0a08'); text('제2장은 준비하고 있습니다', W / 2, 164, 18, UI.dim);
  panel(150, 194, 980, 160, 18); const st = SV.stars.reduce((a, b) => a + (b || 0), 0), top = Object.entries(SV.kills).filter(q => GENS[q[0]]).sort((a, b) => b[1] - a[1])[0];
  const f = SV.flags; [`모은 별 ${st} / 15` + (top ? `  ·  가장 많이 싸운 동료 ${NAME[top[0]]} (${top[1]}명)` : ''),
    (f.gift === 'shoes' ? '솔이에게 짚신을 신겨 주었고, ' : '솔이에게 마지막 주먹밥을 주었고, ') + (f.spare === 'yes' ? '항복한 이들을 집으로 돌려보냈다.' : '항복한 이들을 관아에 넘겼다.'),
    f.whip === 'let' ? '장비가 관리를 혼내던 날, 유비는 하늘을 보았다.' : '장비가 주먹을 쥐던 날, 유비는 그 팔을 잡았다.'].forEach((s, i) => text(s, W / 2, 230 + i * 44, 22, UI.cream));
  text('다시 싸워 별 셋을 모아 보세요', W / 2, 396, 20, UI.dim);
  STAGES.forEach((S, i) => { const x = 104 + i * 218; panel(x, 420, 200, 126, 14); text(`제${i + 1}화`, x + 100, 446, 17, UI.dim); text(S.name, x + 100, 474, 20, UI.cream); for (let q = 0; q < 3; q++) drawStar(x + 72 + q * 28, 512, 11, q < (SV.stars[i] || 0) ? '#ffd84d' : '#4d4436'); btn(x, 420, 200, 126, () => { startBattle(i); REPLAY = true; }); });
  bigBtn(W / 2 - 270, 600, 250, 68, '추억함', UI.blue, () => { BOX = true; SFX('tap'); }); bigBtn(W / 2 + 20, 600, 250, 68, '첫 화면', UI.grey, () => { M = 'title'; });
}
function drawWin() {
  BTNS = []; const a = Math.min(1, (G.t - G.winT) * 2); ctx.fillStyle = `rgba(10,6,4,${0.6 * a})`; ctx.fillRect(0, 0, W, H); panel(W / 2 - 330, 120, 660, 470, 22);
  textS('지켜 냈다!', W / 2, 178, 50, UI.goldL, 'center', 6, '#1a1008'); for (let k = 0; k < 3; k++) { const on = k < G.stars, p = clamp((G.t - G.winT - 0.3 - k * 0.3) * 4, 0, 1); drawStar(W / 2 + (k - 1) * 84, 250, on ? 34 * (0.5 + 0.5 * p) : 30, on && p > 0 ? '#ffd84d' : '#4d4436'); }
  const [k, s] = CUR.winSay; portrait(k, W / 2 - 290, 306, 110, 110); text(NAME[k], W / 2 - 160, 332, 20, UI.goldL, 'left'); wrap(s, 23, 430).forEach((q, i) => text(q, W / 2 - 160, 366 + i * 32, 23, '#fff8e6', 'left'));
  text((G.mvp ? `가장 많이 쓰러뜨린 동료 ${NAME[G.mvp[0]]} (${G.mvp[1]}명)  ·  ` : '') + `훈련 +${G.earn}`, W / 2, 452, 20, UI.cream);
  bigBtn(W / 2 - 140, 492, 280, 72, REPLAY ? '돌아가기' : '이야기 계속 ▶', UI.red, () => { SFX('tap'); if (REPLAY) { REPLAY = false; M = 'end'; } else advance(); });
}
function drawMode() { M === 'title' ? drawTitle() : M === 'scene' ? drawScene() : M === 'camp' ? drawCamp() : drawEnd(); }

// ───────── 싸움 속의 말 ─────────
function drawCutin() {
  if (G.state === 'win' || G.state === 'over') return;
  const c = G.cuts[0]; if (!c) return; const a = Math.min(1, c.t * 5, (c.max - c.t) * 4), ls = wrap(c.s, 18, 330), x = 360, y = G.state === 'build' ? 184 : 80; ctx.save(); ctx.globalAlpha = Math.max(0, a);
  panel(x, y, 424, 72, 14); portrait(c.k, x + 7, y + 7, 58, 58); text(NAME[c.k], x + 78, y + 17, 14, UI.goldL, 'left'); ls.slice(0, 2).forEach((s, i) => text(s, x + 78, y + (ls.length > 1 ? 37 : 44) + i * 21, 18, '#fff8e6', 'left')); ctx.restore();
}
function drawBarks() {
  (G.barks || []).forEach(b => { const q = G.t - b.at; if (q > 1.7 || !G.towers.includes(b.t)) return; ctx.save(); ctx.globalAlpha = Math.min(1, (1.7 - q) * 4); ctx.font = FONT(18); const w = ctx.measureText(b.s).width + 28, x = clamp(b.t.x, w / 2 + 6, W - w / 2 - 6), y = b.t.y - 128; rr(x - w / 2, y - 18, w, 36, 16); ctx.fillStyle = '#fff8e6'; ctx.fill(); ctx.lineWidth = 2.5; ctx.strokeStyle = LINE; ctx.stroke(); text(b.s, x, y + 1, 18, '#3a2614'); ctx.restore(); });
}
// 마을 울타리·의병 진지
function bgVillage(g) {
  const camp = CUR.fort === 'camp'; g.fillStyle = camp ? '#8a7a56' : '#a39060'; g.fillRect(1078, 96, W - 1078, 520);
  const hut = (x, y) => { if (camp) { g.fillStyle = '#d6c8a4'; g.beginPath(); g.moveTo(x - 58, y + 34); g.lineTo(x, y - 46); g.lineTo(x + 58, y + 34); g.closePath(); g.fill(); g.strokeStyle = '#5a4630'; g.lineWidth = 3; g.stroke(); g.fillStyle = '#4a3826'; g.beginPath(); g.moveTo(x - 15, y + 34); g.lineTo(x, y - 6); g.lineTo(x + 15, y + 34); g.fill(); return; }
    g.fillStyle = '#d2b98a'; g.fillRect(x - 44, y - 8, 88, 44); g.strokeStyle = '#5a4022'; g.lineWidth = 3; g.strokeRect(x - 44, y - 8, 88, 44); g.fillStyle = '#5a4022'; g.fillRect(x - 10, y + 6, 20, 30); g.fillStyle = '#b08a48'; g.beginPath(); g.moveTo(x - 62, y); g.quadraticCurveTo(x - 30, y - 46, x, y - 48); g.quadraticCurveTo(x + 30, y - 46, x + 62, y); g.closePath(); g.fill(); g.stroke(); };
  hut(1200, 190); hut(1196, 330); hut(1200, 480);
  for (let y = 108; y < 600; y += 15) { if (y > 350 && y < 445) continue; g.fillStyle = y % 2 ? '#8a6238' : '#7a5530'; g.strokeStyle = '#3e2a16'; g.lineWidth = 2; g.beginPath(); g.moveTo(1062, y + 16); g.lineTo(1062, y - 10); g.lineTo(1071, y - 20); g.lineTo(1080, y - 10); g.lineTo(1080, y + 16); g.closePath(); g.fill(); g.stroke(); }
  for (const ty of [150, 556]) { g.strokeStyle = '#4a321c'; g.lineWidth = 6; g.beginPath(); g.moveTo(1074, ty + 34); g.lineTo(1080, ty - 40); g.moveTo(1122, ty + 34); g.lineTo(1116, ty - 40); g.stroke(); g.fillStyle = '#9a7040'; g.fillRect(1066, ty - 34, 64, 26); g.lineWidth = 3; g.strokeRect(1066, ty - 34, 64, 26); g.fillStyle = '#b08a48'; g.beginPath(); g.moveTo(1056, ty - 44); g.lineTo(1098, ty - 74); g.lineTo(1140, ty - 44); g.closePath(); g.fill(); g.stroke(); }
}
