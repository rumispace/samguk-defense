'use strict';
// 천하수성 — 삼국지 진형 합치기 디펜스 (시제품 v0.3, 가로 화면)
// 모든 그림은 1280×720 논리 좌표로 그린다. 휴대폰을 세로로 들고 있으면 화면을 통째로 90° 돌린다.
(() => {
const W = 1280, H = 720;
const cvs = document.getElementById('c'), ctx = cvs.getContext('2d');
const ui = document.getElementById('ui');
let S = 1, OX = 0, OY = 0, DPR = 1, ROT = false, VW = 0, VH = 0;

const FT = (px, b) => `${b ? '700 ' : ''}${px}px Galmuri11, "Apple SD Gothic Neo", sans-serif`;
const HZ = px => `700 ${px}px "Apple SD Gothic Neo", "Hiragino Mincho ProN", "Noto Serif CJK KR", serif`;
const rnd = (a, b) => a + Math.random() * (b - a);
const pick = a => a[Math.floor(Math.random() * a.length)];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
// 받침에 맞춰 조사 붙이기: J('관우','이','가') → 관우가
const J = (w, a, b) => { const c = String(w).charCodeAt(String(w).length - 1) - 0xAC00; return w + (c >= 0 && c < 11172 && c % 28 ? a : b); };

// ───────────────────────── 자료 ─────────────────────────
// range: 자기 길에서 앞쪽으로 닿는 거리. 창은 붙어 싸우고, 활·책사는 멀리, 기병은 돌격.
const CLS = {
  spear: { hz: '槍', name: ['창병', '장창병', '극병'],   gen: '장비',   color: '#b23a2e', dmg: [26, 60, 140, 320], hp: [150, 340, 780, 1800], cd: 1.0, range: 90 },
  bow:   { hz: '弓', name: ['궁수', '노궁수', '연노병'], gen: '황충',   color: '#2f7d32', dmg: [12, 28, 64, 145],  hp: [60, 135, 310, 700],   cd: 0.9, range: 760 },
  horse: { hz: '騎', name: ['기병', '경기병', '철기'],   gen: '관우',   color: '#2b5fa8', dmg: [30, 70, 160, 360], hp: [110, 250, 570, 1300], cd: 3.6, range: 560 },
  strat: { hz: '策', name: ['책사', '모사', '군사'],     gen: '제갈량', color: '#6b3fa0', dmg: [9, 20, 46, 104],   hp: [55, 120, 270, 620],   cd: 1.6, range: 700, slow: [0.3, 0.36, 0.42, 0.5] },
};
const CLS_KEYS = Object.keys(CLS);
const CLS_LABEL = { bow: '궁병', spear: '창병', horse: '기병', strat: '책사' };
const CLS_ROLE = { spear: '앞에서 적을 막는다', bow: '멀리서 화살을 쏜다', horse: '돌격해 여럿을 친다', strat: '적을 느리게 한다' };

// 능력치는 이 게임이 직접 정한 값
const GEN = {
  관우:   { hz: '關', mu: 96, ji: 74,  tong: 94, mae: 92, cls: 'horse', skill: '청룡언월도 — 7초마다 길 전체 베기 3배', line: '청룡언월도를 받아라!' },
  장비:   { hz: '張', mu: 98, ji: 30,  tong: 82, mae: 45, cls: 'spear', skill: '호통 — 7초마다 가까운 적 모두 기절', line: '연인 장익덕이 여기 있다!' },
  황충:   { hz: '黃', mu: 92, ji: 60,  tong: 80, mae: 70, cls: 'bow',   skill: '백발백중 — 4발마다 세 길에 일제 사격', line: '늙었다고 얕보지 마라!' },
  제갈량: { hz: '亮', mu: 30, ji: 100, tong: 94, mae: 92, cls: 'strat', skill: '화공 대기 40%↓ · 위력 2배', line: '동남풍이 불어오는구나.' },
  주창:   { hz: '周', mu: 82, ji: 40,  tong: 60, mae: 55, recruit: true, skill: '등용 효과: 관우 공격 +25%' },
  요화:   { hz: '廖', mu: 74, ji: 62,  tong: 70, mae: 60, recruit: true, skill: '등용 효과: 성벽 +15% · 시작 군량 +30' },
};

// 장수·적장 초상 (art/gen_*.webp). HAVE 에 있는 것만 불러오고, 없으면 한자 칸으로 대신한다.
const HAVE = ['guanyu', 'zhangfei'];
const PORTRAIT = {
  관우: { f: 'guanyu', x: 0.53, y: 0.27, s: 0.5 }, 장비: { f: 'zhangfei', x: 0.52, y: 0.38, s: 0.5 },
  황충: { f: 'huangzhong' }, 제갈량: { f: 'zhugeliang' }, 주창: { f: 'zhouchang' }, 요화: { f: 'liaohua' },
  장각: { f: 'zhangjiao' }, 장량: { f: 'zhangliang' }, 정원지: { f: 'chengyuanzhi' }, 파재: { f: 'bocai' },
};
for (const p of Object.values(PORTRAIT)) {
  Object.assign(p, { x: p.x ?? 0.5, y: p.y ?? 0.3, s: p.s ?? 0.5 });
  if (HAVE.includes(p.f)) { p.img = new Image(); p.img.src = `art/gen_${p.f}.webp`; }
}
const hasFace = n => { const p = PORTRAIT[n]; return !!(p && p.img && p.img.complete && p.img.naturalWidth); };
function drawFace(n, dx, dy, dw, dh) {
  const p = PORTRAIT[n], im = p.img, iw = im.naturalWidth, ih = im.naturalHeight;
  let sw = p.s * iw, sh = sw * dh / dw; if (sh > ih) { sh = ih; sw = sh * dw / dh; }
  const sx = clamp(p.x * iw - sw / 2, 0, iw - sw), sy = clamp(p.y * ih - sh / 2, 0, ih - sh);
  ctx.drawImage(im, sx, sy, sw, sh, dx, dy, dw, dh);
}
function faceBox(n, W, H, col, hz, extra = '') {
  const p = PORTRAIT[n];
  if (p && HAVE.includes(p.f)) {
    const bw = W / p.s, bh = bw * 4 / 3, px = -(p.x * bw - W / 2), py = clamp(-(p.y * bh - H / 2), H - bh, 0);
    return `<div class="ic face" style="width:${W}px;height:${H}px;background:#000 url(art/gen_${p.f}.webp) ${px}px ${py}px / ${bw}px ${bh}px no-repeat;${extra}"></div>`;
  }
  return `<div class="ic face" style="width:${W}px;height:${H}px;background:${col};font-size:${Math.round(H * 0.5)}px;${extra}">${hz}</div>`;
}

const STAGES = [
  { name: '탁군', hz: '涿郡', x: 700, y: 150, boss: '정원지', bmu: 68, bline: '이 정원지가 상대해 주마!',
    story: ['때는 중평 원년(184년).', '장각이 일으킨 황건적이 천하를 어지럽히니, 머리에 누런 두건을 두른 무리가 들끓는다.', '탁군의 유비는 의병을 모아 고을을 지키기로 한다.'] },
  { name: '청주', hz: '靑州', x: 1000, y: 330, boss: '주창', bmu: 82, bline: '황건의 주창이다! 덤벼라!', recruit: '주창',
    rline: '장군의 위엄에 감복했소. 이 주창, 평생 칼을 받들어 따르겠소!',
    story: ['청주성이 황건적에게 겹겹이 포위되었다.', '태수 공경이 구원을 청하는 글을 보내왔다.'] },
  { name: '영천', hz: '潁川', x: 470, y: 560, boss: '파재', bmu: 70, bline: '영천 땅은 내 것이다!',
    story: ['영천에서 관군과 황건 장수 파재가 맞서고 있다.', '의병을 이끌고 영천으로 달려간다.'] },
  { name: '광종', hz: '廣宗', x: 660, y: 440, boss: '장량', bmu: 74, bline: '인공장군 장량이 왔다!', recruit: '요화',
    rline: '황건에 몸담았던 요화, 이제 의로운 길을 걷고자 하오.',
    story: ['광종에서 황건 본대가 몰려온다.', '장각의 아우 장량이 대군을 이끌고 성을 노린다.'] },
  { name: '거록', hz: '鉅鹿', x: 560, y: 290, boss: '장각', bmu: 60, tellAcc: 0.55, bline: '창천은 이미 죽었다! 황천이 일어서리라!',
    story: ['마침내 황건의 근거지, 거록.', '대현량사 장각과의 마지막 결전이다.'] },
];

// adps: 병사를 때리는 힘, wdps: 성벽을 때리는 힘
const EN = {
  foot:  { hp: 1,   spd: 40, rew: 3, adps: 9,  wdps: 1.5, s: 0.82 },
  pike:  { hp: 2.6, spd: 28, rew: 6, adps: 14, wdps: 2.5, s: 0.9 },
  rider: { hp: 1.3, spd: 78, rew: 5, adps: 11, wdps: 2,   s: 0.88 },
  boss:  { hp: 24,  spd: 15, rew: 0, adps: 55, wdps: 8,   s: 1.45 },
};
const WAVES = 10;
const LANE_Y = [238, 382, 526];          // 길 가운데
const FEET = r => LANE_Y[r] + 44;        // 그 길에 선 사람의 발 높이
const COL_X = [218, 322, 426, 530];      // 진형 칸 가운데 (오른쪽이 앞줄)
const CELL_W = 104, CELL_H = 144, GRID_L = 166;
const WALL_X = 158, SPAWN_X = 1330;
const baseHp = (s, w) => 30 * Math.pow(1.3, s) * Math.pow(1.21, Math.max(1, w) - 1);

const UPS = [
  { k: 'spear', name: '창병 훈련', hz: '槍', col: '#b23a2e', what: '공격·체력', eff: l => `+${l * 12}%` },
  { k: 'bow',   name: '궁병 훈련', hz: '弓', col: '#2f7d32', what: '공격·체력', eff: l => `+${l * 12}%` },
  { k: 'horse', name: '기병 훈련', hz: '騎', col: '#2b5fa8', what: '공격·체력', eff: l => `+${l * 12}%` },
  { k: 'strat', name: '책사 수련', hz: '策', col: '#6b3fa0', what: '공격·체력', eff: l => `+${l * 12}%` },
  { k: 'wall',  name: '성벽 보수', hz: '城', col: '#6d6d6d', what: '성벽 내구', eff: l => `+${l * 10}%` },
  { k: 'food',  name: '군량 비축', hz: '糧', col: '#a07a1f', what: '시작 군량', eff: l => `+${l * 20}` },
];
const upCost = l => Math.round(12 * Math.pow(1.45, l));

// ───────────────────────── 저장 ─────────────────────────
const KEY = 'samguk.save.v1';
const DEF = () => ({ started: 0, conquered: [0, 0, 0, 0, 0], gong: 0, up: { bow: 0, spear: 0, horse: 0, strat: 0, wall: 0, food: 0 },
  recruited: {}, seen: {}, syn: {}, story: {}, harvestAt: Date.now(), tut: 0, sound: 1, plays: 0 });
let save = load();
function load() {
  try { const s = JSON.parse(localStorage.getItem(KEY)); if (s) { const d = DEF(); return Object.assign(d, s, { up: Object.assign(d.up, s.up) }); } } catch (e) {}
  return DEF();
}
function persist() { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) {} }

// ───────────────────────── 소리 ─────────────────────────
let AC = null; const lastS = {};
function ensureAudio() {
  if (!AC) { try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) {} }
  if (AC && AC.state === 'suspended') AC.resume();
}
function tone(f, d, type = 'square', v = 0.05, at = 0, f2 = 0) {
  if (!AC || !save.sound) return;
  const t = AC.currentTime + at, o = AC.createOscillator(), g = AC.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d);
  g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
  o.connect(g).connect(AC.destination); o.start(t); o.stop(t + d + 0.02);
}
let NB = null;
function noise(d, v = 0.05, at = 0, hp = 800) {
  if (!AC || !save.sound) return;
  if (!NB) { const n = AC.sampleRate | 0; NB = AC.createBuffer(1, n, AC.sampleRate); const ch = NB.getChannelData(0); for (let i = 0; i < n; i++) ch[i] = Math.random() * 2 - 1; }
  const t = AC.currentTime + at, s = AC.createBufferSource(), g = AC.createGain(), f = AC.createBiquadFilter();
  f.type = 'highpass'; f.frequency.value = hp; s.buffer = NB;
  g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
  s.connect(f).connect(g).connect(AC.destination); s.start(t); s.stop(t + d + 0.02);
}
const throttle = (k, ms) => { const n = performance.now(); if (n - (lastS[k] || 0) < ms) return true; lastS[k] = n; return false; };
const SFX = {
  summon: () => { tone(523, 0.07); tone(784, 0.1, 'square', 0.05, 0.07); },
  merge:  () => { tone(392, 0.07); tone(523, 0.07, 'square', 0.05, 0.07); tone(659, 0.12, 'square', 0.05, 0.14); },
  gen:    () => { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.16, 'square', 0.06, i * 0.11)); },
  bow:    () => { if (!throttle('bow', 90)) noise(0.08, 0.035, 0, 2500); },
  stab:   () => { if (!throttle('stab', 80)) { tone(300, 0.05, 'square', 0.03, 0, 120); noise(0.05, 0.03, 0, 1200); } },
  charge: () => { if (!throttle('ch', 200)) { noise(0.25, 0.05, 0, 300); tone(180, 0.2, 'triangle', 0.04, 0, 90); } },
  magic:  () => { if (!throttle('mg', 120)) tone(880, 0.12, 'sine', 0.035, 0, 440); },
  kill:   () => { if (!throttle('kill', 60)) tone(160, 0.08, 'triangle', 0.05, 0, 60); },
  fire:   () => { noise(0.8, 0.08, 0, 200); tone(120, 0.5, 'sawtooth', 0.05, 0, 40); },
  wall:   () => { if (!throttle('wall', 250)) tone(90, 0.12, 'triangle', 0.06); },
  hurt:   () => { if (!throttle('hurt', 200)) tone(140, 0.08, 'square', 0.03, 0, 90); },
  no:     () => tone(140, 0.15, 'square', 0.04),
  win:    () => { [523, 523, 523, 698, 880].forEach((f, i) => tone(f, i === 4 ? 0.4 : 0.12, 'square', 0.06, i * 0.13)); },
  lose:   () => { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.22, 'square', 0.05, i * 0.2)); },
  syn:    () => { [392, 523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, 0.18, 'square', 0.06, i * 0.09)); },
  clash:  () => { tone(800, 0.06, 'square', 0.05, 0, 200); tone(1200, 0.08, 'triangle', 0.04, 0.03); },
};

// ───────────────────────── 화면 크기 (세로로 들면 90° 돌림) ─────────────────────────
function resize() {
  DPR = Math.min(window.devicePixelRatio || 1, 2);
  VW = innerWidth; VH = innerHeight; ROT = VH > VW;
  const ew = ROT ? VH : VW, eh = ROT ? VW : VH;
  S = Math.min(ew / W, eh / H); OX = (ew - W * S) / 2; OY = (eh - H * S) / 2;
  cvs.width = Math.round(VW * DPR); cvs.height = Math.round(VH * DPR);
  ui.style.transform = (ROT ? `translate(${VW}px,0) rotate(90deg) ` : '') + `translate(${OX}px,${OY}px) scale(${S})`;
}
addEventListener('resize', resize); addEventListener('orientationchange', () => setTimeout(resize, 200)); resize();
function toLogical(e) {
  const ex = ROT ? e.clientY : e.clientX, ey = ROT ? VW - e.clientX : e.clientY;
  return { x: (ex - OX) / S, y: (ey - OY) / S };
}

// ───────────────────────── 글상자 ─────────────────────────
let modals = 0;
function el(html, cls) { const d = document.createElement('div'); if (cls) d.className = cls; d.innerHTML = html; return d; }
function modal(html, { top = 90, w = 660 } = {}) {
  const wrap = el('', ''); wrap.style.cssText = 'position:absolute;inset:0';
  wrap.appendChild(el('', 'dim'));
  const box = el(html, 'win'); box.style.left = (W - w) / 2 + 'px'; box.style.width = w + 'px'; box.style.top = top + 'px';
  wrap.appendChild(box); ui.appendChild(wrap); modals++;
  wrap.close = () => { if (wrap.parentNode) { wrap.remove(); modals--; } };
  return wrap;
}
function on(root, sel, fn) { root.querySelectorAll(sel).forEach(b => b.addEventListener('click', e => { ensureAudio(); fn(e, b); })); }
function toast(t, col) { const d = el(t, 'toast'); if (col) d.style.color = col; ui.appendChild(d); setTimeout(() => d.remove(), 2300); }
function showAd(cb) {
  const d = el('<div>광고 자리 (시제품)</div><div class="n">3</div><div style="font-size:22px;color:#8a8">앱 출시 때 보상형 광고가 들어갈 자리예요</div>', '');
  d.id = 'adwall'; ui.appendChild(d); modals++;
  let n = 3; const iv = setInterval(() => { n--; d.querySelector('.n').textContent = n; if (n <= 0) { clearInterval(iv); d.remove(); modals--; cb(); } }, 800);
}

// ───────────────────────── 제목 ─────────────────────────
let scene = 'title';
function clearUI() { ui.innerHTML = ''; modals = 0; }

const LORDS = [
  { k: 'liubei',  name: '유비', zi: '현덕', hz: '劉備', land: '蜀', col: '#2e7d32', open: true,
    line: '"악이 작다 하여 행하지 말고, 선이 작다 하여 아니 하지 마라."', desc: '인덕의 군주 · 사람을 모으는 매력' },
  { k: 'caocao',  name: '조조', zi: '맹덕', hz: '曹操', land: '魏', col: '#1f4fa8',
    line: '"내가 천하를 저버릴지언정, 천하가 나를 저버리게 두지 않겠다."', desc: '난세의 간웅 · 인재와 계략' },
  { k: 'sunquan', name: '손권', zi: '중모', hz: '孫權', land: '吳', col: '#b3261e',
    line: '"강동의 호랑이는 결코 무릎 꿇지 않는다."', desc: '강동의 젊은 패자 · 수군과 화공' },
];
function goTitle() {
  scene = 'title'; window.IN_BATTLE = false; clearUI();
  const d = el(`
    <div class="hero"><img id="heroImg" src="art/lord_liubei.webp" alt=""></div>
    <div class="shade"></div>
    <div class="right">
      <div class="logo"><div class="hanja">天下守城</div><div class="name">천하수성</div><div class="sub">삼국지 진형 합치기 디펜스</div></div>
      <div class="who" id="who"></div>
      <div class="lords">${LORDS.map((l, i) => `<div class="lord ${l.open ? '' : 'lock'}" data-i="${i}" style="--c:${l.col}">
        <div class="pic"><img src="art/lord_${l.k}.webp" alt=""></div>
        <div class="nm"><span class="land">${l.land}</span>${l.name}</div>${l.open ? '' : '<div class="lk">🔒 준비 중</div>'}</div>`).join('')}</div>
      <div class="scen">시나리오 1 · 184년 「황건적의 난」</div>
      <button class="btn gold" id="go"></button>
    </div>
    <div class="ver">시제품 v0.3 · ${window.APP_VER || ''}</div>`, '');
  d.id = 'title'; ui.appendChild(d);
  const img = d.querySelector('#heroImg');
  let cur = 0;
  const sel = i => {
    cur = i; const l = LORDS[i];
    d.querySelectorAll('.lord').forEach((c, j) => c.classList.toggle('sel', j === i));
    if (!img.src.endsWith(`lord_${l.k}.webp`)) { img.style.opacity = 0; setTimeout(() => { img.src = `art/lord_${l.k}.webp`; img.style.opacity = 1; }, 180); }
    d.querySelector('#who').innerHTML = `<div class="plate"><span class="land" style="background:${l.col}">${l.land}</span><b>${l.name}</b> <i>${l.zi}</i> <span class="hz">${l.hz}</span></div><div class="line">${l.line}</div><div class="desc">${l.desc}</div>`;
    const b = d.querySelector('#go');
    b.className = 'btn ' + (l.open ? 'gold' : 'off');
    b.textContent = l.open ? (save.started ? '이어서 하기' : '유비로 시작하기') : `${l.name} — 다음 시나리오에서 열려요`;
  };
  sel(0);
  on(d, '.lord', (e, c) => sel(+c.dataset.i));
  on(d, '#go', () => { if (!LORDS[cur].open) { SFX.no(); return; } save.started = 1; persist(); goMap(); });
}

// ───────────────────────── 지도 ─────────────────────────
let mapT = 0;
const nextStage = () => { const i = save.conquered.indexOf(0); return i < 0 ? STAGES.length : i; };
function harvestAmount() {
  const hrs = Math.min(8, (Date.now() - save.harvestAt) / 3600000);
  return Math.floor(hrs * (6 + 2 * save.conquered.reduce((a, b) => a + b, 0)));
}
function goMap() {
  scene = 'map'; window.IN_BATTLE = false; clearUI();
  const top = el(`<div class="ttl">184 황건적의 난 · 군주 <b style="color:#7fe3ff">유비</b></div><div class="gong">功 <span id="gongN">${save.gong}</span></div>
    <div class="btns"><button class="btn small" id="camp">軍 군영</button><button class="btn small" id="book">冊 도감</button><button class="btn small" id="farm">田 둔전<span class="badge" id="farmN" hidden></span></button><button class="btn small" id="cfg">⚙</button></div>`, '');
  top.id = 'maptop'; ui.appendChild(top);
  refreshMapUI();
  on(top, '#cfg', openSettings); on(top, '#camp', openCamp); on(top, '#book', openBook); on(top, '#farm', openFarm);
  if (nextStage() >= STAGES.length && !save.allDone) { save.allDone = 1; persist(); setTimeout(allClear, 400); }
}
function refreshMapUI() {
  const g = document.getElementById('gongN'); if (g) g.textContent = save.gong;
  const f = document.getElementById('farmN'); if (f) { const a = harvestAmount(); f.hidden = a < 1; f.textContent = '+' + a; }
}
function allClear() {
  const m = modal(`<h2>황건적의 난 평정!</h2><p>다섯 성을 모두 지켜 냈다. 유비의 이름이 천하에 알려지기 시작한다.</p>
    <p style="color:#ffe9a8">다음 시나리오 「190 반동탁연합」 — 호로관의 여포가 기다린다. (준비 중)</p>
    <p style="font-size:20px;color:#9fb4ff">점령한 성에 다시 출진해 공적을 모을 수 있어요.</p><button class="btn gold" id="ok">확인</button>`, { top: 150 });
  on(m, '#ok', () => m.close());
}
function openStage(i) {
  const st = STAGES[i], done = save.conquered[i];
  const rec = st.recruit && !save.recruited[st.recruit] ? `<p>등용 가능: <span class="who">${st.recruit}</span></p>` : '';
  const m = modal(`<h2>${st.name} <span style="font-family:serif">${st.hz}</span></h2>
    <p>적장: <span class="who">${st.boss}</span> (무력 ${st.bmu}) · ${WAVES}파</p>${rec}
    <p>보상: 공적 +${30 * (i + 1) * (done ? 1 : 2)} ${done ? '' : '(첫 점령 2배)'}</p>
    <p style="color:#ffe9a8">${done ? '✔ 점령한 성 — 다시 지켜 공적을 모을 수 있다' : '황건적이 성을 노리고 있다'}</p>
    <div class="row"><button class="btn" id="x">닫기</button><button class="btn gold" id="go">출진</button></div>`, { top: 150 });
  on(m, '#x', () => m.close());
  on(m, '#go', () => { m.close(); startBattle(i); });
}
function openSettings() {
  const m = modal(`<h2>설정</h2><div class="row"><button class="btn" id="snd">소리 ${save.sound ? '끄기' : '켜기'}</button><button class="btn" id="ttl">제목 화면</button></div>
    <button class="btn red" id="reset">처음부터 새로 하기</button><button class="btn" id="x">닫기</button>
    <p style="font-size:19px;color:#9fb4ff;margin-top:14px">진행은 이 기기 브라우저에 저장돼요.</p>`, { top: 130 });
  on(m, '#snd', (e, b) => { save.sound = save.sound ? 0 : 1; persist(); b.textContent = `소리 ${save.sound ? '끄기' : '켜기'}`; });
  on(m, '#ttl', () => { m.close(); goTitle(); });
  on(m, '#reset', () => {
    const c = modal(`<h2>정말 지울까요?</h2><p>점령·공적·강화·등용이 모두 사라져요.</p><div class="row"><button class="btn" id="n">아니오</button><button class="btn red" id="y">지우기</button></div>`, { top: 200 });
    on(c, '#n', () => c.close());
    on(c, '#y', () => { save = DEF(); persist(); c.close(); m.close(); goTitle(); });
  });
  on(m, '#x', () => m.close());
}
function openCamp() {
  const m = modal(`<h2>軍 군영 — 공적으로 강화</h2><div class="list grid2" id="ul"></div><button class="btn" id="x">닫기</button>`, { top: 40, w: 1000 });
  const draw = () => {
    m.querySelector('#ul').innerHTML = UPS.map(u => {
      const l = save.up[u.k], c = upCost(l);
      return `<div class="item"><div class="ic" style="background:${u.col}">${u.hz}</div><div class="tx"><b>${u.name}</b> Lv.${l}<br>${u.what} ${u.eff(l)} → <span style="color:#9f9">${u.eff(l + 1)}</span></div>
        <button class="btn ${save.gong >= c ? 'gold' : 'off'}" data-k="${u.k}">功 ${c}</button></div>`;
    }).join('') + `<p style="grid-column:1/-1;font-size:20px;color:#9fb4ff;margin:10px 0 0">공적: ${save.gong} · 점령했던 성을 다시 지키거나 둔전에서 모을 수 있어요.</p>`;
    on(m, '[data-k]', (e, b) => {
      const k = b.dataset.k, c = upCost(save.up[k]);
      if (save.gong < c) { SFX.no(); toast('공적이 모자라요'); return; }
      save.gong -= c; save.up[k]++; persist(); SFX.merge(); draw(); refreshMapUI();
    });
  };
  draw(); on(m, '#x', () => m.close());
}
function statsHtml(g) { return `<div class="stats"><span><i>무</i> ${g.mu}</span><span><i>지</i> ${g.ji}</span><span><i>통</i> ${g.tong}</span><span><i>매</i> ${g.mae}</span></div>`; }
function openBook() {
  const gens = Object.entries(GEN).map(([n, g]) => {
    const known = g.recruit ? save.recruited[n] : save.seen[n];
    const col = g.cls ? CLS[g.cls].color : '#8a6d1f';
    if (!known) return `<div class="item"><div class="ic" style="background:#333">?</div><div class="tx"><b>???</b><br><span style="color:#9fb4ff">${g.recruit ? '어느 성의 전투 뒤에 등용할 수 있다' : CLS_LABEL[g.cls] + ' 계열을 4단계까지 합치면…'}</span></div></div>`;
    return `<div class="item">${faceBox(n, 84, 84, col, g.hz)}<div class="tx"><b>${n}</b> ${g.recruit ? '(등용)' : '· ' + CLS_LABEL[g.cls] + ' 장수'}${statsHtml(g)}<span style="font-size:19px;color:#ffe9a8">${g.skill}</span></div></div>`;
  }).join('');
  const syn = `<div class="item"><div class="ic" style="background:${save.syn.도원결의 ? '#1d6b45' : '#333'}">桃</div><div class="tx"><b>${save.syn.도원결의 ? '도원결의' : '???'}</b><br>${save.syn.도원결의 ? '관우·장비가 함께 서면 전 병사 공격 +30%' : '복숭아꽃 아래 맹세한 형제들이 모이면…'}</div></div>
    <div class="item"><div class="ic" style="background:#333">虎</div><div class="tx"><b>???</b> <small>(다음 단계)</small><br>다섯 호랑이 장수가 모이면…</div></div>`;
  const m = modal(`<h2>冊 장수 도감</h2><div class="list grid2">${gens}<h2 style="grid-column:1/-1;margin:14px 0 0">인연</h2>${syn}</div><button class="btn" id="x">닫기</button>`, { top: 20, w: 1100 });
  on(m, '#x', () => m.close());
}
function openFarm() {
  const a = harvestAmount(), rate = 6 + 2 * save.conquered.reduce((x, y) => x + y, 0);
  const m = modal(`<h2>田 둔전</h2><p>병사들이 농사를 지어 공적을 모은다. 한 시간에 <b style="color:#ffd54a">${rate}</b> · 최대 8시간치까지 쌓인다.</p>
    <p style="font-size:32px;color:#ffd54a">수확: 功 +${a}</p>
    ${a >= 1 ? `<div class="row"><button class="btn gold" id="get">받기</button><button class="btn ad" id="adx">광고 보고 2배 (+${a * 2})</button></div>` : '<p style="color:#9fb4ff">아직 수확할 것이 없어요. 성을 점령할수록 빨리 쌓여요.</p>'}
    <button class="btn" id="x">닫기</button>`, { top: 130 });
  on(m, '#get', () => { save.gong += a; save.harvestAt = Date.now(); persist(); m.close(); toast(`공적 +${a}`); SFX.merge(); refreshMapUI(); });
  on(m, '#adx', () => { m.close(); showAd(() => { save.gong += a * 2; save.harvestAt = Date.now(); persist(); toast(`공적 +${a * 2}`); SFX.win(); refreshMapUI(); }); });
  on(m, '#x', () => m.close());
}

// 지도 그림 (한 번 그려 두고 재사용)
let mapBg = null;
function buildMapBg() {
  const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
  g.fillStyle = '#d8c393'; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 1400; i++) { g.fillStyle = Math.random() < 0.5 ? 'rgba(120,90,40,.10)' : 'rgba(255,255,255,.10)'; g.fillRect(Math.random() * W | 0, Math.random() * H | 0, 4, 4); }
  g.fillStyle = '#3d6fb0'; g.beginPath(); g.moveTo(W, 60); g.lineTo(1110, 70); g.lineTo(1060, 200); g.lineTo(1150, 300); g.lineTo(1120, 450); g.lineTo(1180, 560); g.lineTo(1150, H); g.lineTo(W, H); g.closePath(); g.fill();
  g.fillStyle = '#cfe2f7'; g.font = FT(24, 1); g.fillText('발해', 1170, 180);
  g.strokeStyle = '#4f86c6'; g.lineWidth = 16; g.lineCap = 'round'; g.beginPath(); g.moveTo(0, 520); g.bezierCurveTo(250, 440, 420, 540, 620, 500); g.bezierCurveTo(800, 470, 900, 410, 1110, 420); g.stroke();
  g.strokeStyle = '#7fb0e6'; g.lineWidth = 5; g.stroke();
  g.fillStyle = '#2d5d96'; g.font = FT(22, 1); g.fillText('황하', 120, 480);
  const mt = (x, y, s) => { g.fillStyle = '#8a7650'; g.beginPath(); g.moveTo(x - s, y); g.lineTo(x, y - s * 1.1); g.lineTo(x + s, y); g.fill(); g.fillStyle = '#efe6cf'; g.beginPath(); g.moveTo(x - s * 0.3, y - s * 0.77); g.lineTo(x, y - s * 1.1); g.lineTo(x + s * 0.3, y - s * 0.77); g.fill(); };
  [[160, 200, 44], [230, 230, 32], [100, 330, 38], [880, 620, 34], [820, 660, 26], [200, 650, 40], [900, 160, 30], [380, 140, 36]].forEach(a => mt(...a));
  g.strokeStyle = 'rgba(90,50,20,.7)'; g.lineWidth = 6; g.setLineDash([14, 12]); g.beginPath();
  STAGES.forEach((s, i) => i ? g.lineTo(s.x, s.y) : g.moveTo(s.x, s.y)); g.stroke(); g.setLineDash([]);
  return c;
}
function drawMap(dt) {
  mapT += dt;
  if (!mapBg) mapBg = buildMapBg();
  ctx.drawImage(mapBg, 0, 0);
  const nx = nextStage();
  STAGES.forEach((s, i) => {
    const won = save.conquered[i], avail = i <= nx, col = won ? '#2e7d32' : avail ? '#c9a21a' : '#7a6a4a';
    if (i === nx) { const p = (mapT % 1.6) / 1.6; ctx.strokeStyle = `rgba(255,213,74,${1 - p})`; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(s.x, s.y, 46 + p * 40, 0, 7); ctx.stroke(); }
    ctx.fillStyle = '#000'; ctx.fillRect(s.x - 44, s.y - 30, 88, 66); ctx.fillStyle = col; ctx.fillRect(s.x - 40, s.y - 26, 80, 58);
    for (let k = 0; k < 4; k++) { ctx.fillStyle = '#000'; ctx.fillRect(s.x - 44 + k * 26, s.y - 42, 16, 14); ctx.fillStyle = col; ctx.fillRect(s.x - 41 + k * 26, s.y - 39, 10, 10); }
    txt(won ? '劉' : '黃', s.x, s.y + 3, HZ(34), '#fff', 'center', 0);
    txt(s.name, s.x, s.y + 58, FT(26, 1), won ? '#c8ffc8' : '#fff', 'center', 6);
    if (!avail) txt('🔒', s.x + 46, s.y - 40, FT(20), '#fff', 'center', 0);
  });
  ctx.fillStyle = 'rgba(0,0,0,.55)'; ctx.fillRect(0, 668, W, 52);
  txt(nx < STAGES.length ? `▶ ${STAGES[nx].name} 성을 눌러 출진하세요` : '황건적의 난 평정! 성을 눌러 다시 출진', W / 2, 694, FT(24, 1), '#ffe9a8', 'center', 0);
  if ((mapT % 5) < dt) refreshMapUI();
}
function mapTap(x, y) {
  if (modals) return;
  const nx = nextStage();
  STAGES.forEach((s, i) => { if (Math.hypot(x - s.x, y - s.y) < 70) { if (i <= nx) openStage(i); else { SFX.no(); toast('앞의 성부터 점령하세요'); } } });
}

// ───────────────────────── 전투: 세 갈래 길 진형전 ─────────────────────────
let B = null;
const cellRow = i => (i / 4) | 0, cellCol = i => i % 4;
function cellAt(x, y) {
  if (x < GRID_L || x >= GRID_L + 4 * CELL_W) return -1;
  for (let r = 0; r < 3; r++) if (Math.abs(y - LANE_Y[r]) < CELL_H / 2) return r * 4 + ((x - GRID_L) / CELL_W | 0);
  return -1;
}
const BTN = { summon: { x: 860, y: 628, w: 250, h: 84 }, fire: { x: 1120, y: 628, w: 76, h: 84 }, speed: { x: 1204, y: 628, w: 68, h: 84 }, pause: { x: 1200, y: 6, w: 70, h: 46 } };
const inR = (r, x, y) => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;

function startBattle(si) {
  clearUI(); scene = 'battle'; window.IN_BATTLE = true; save.plays++; persist();
  const wallMax = Math.round(100 * (1 + 0.1 * save.up.wall) * (save.recruited.요화 ? 1.15 : 1));
  B = { st: si, wave: 0, food: 100 + 40 * si + 20 * save.up.food + (save.recruited.요화 ? 30 : 0), summons: 0, wallHp: wallMax, wallMax,
    grid: Array(12).fill(null), enemies: [], dead: [], shots: [], fx: [], spawnQ: [], spawnT: 0, spawnGap: 1, state: 'intro', breakT: 0,
    speed: 1, fireCd: 8, fireMax: 35, revived: false, duelAsked: false, synOn: false, synShown: false, aura: Array(12).fill(1),
    maeMul: 1, fireMul: 1, liang: false, towerT: 1, kills: 0, cleared: 0, drag: null, wallFlash: 0, t: 0, tutT: 0, heavy: 1 };
  recalc();
  const st = STAGES[si];
  const begin = () => { B.state = 'break'; B.breakT = 1.2; };
  if (!save.story[si]) {
    save.story[si] = 1; persist();
    let k = 0;
    const m = modal(`<p class="who">— ${st.name} —</p><p id="sl"></p><button class="btn gold" id="nx">다음 ▶</button>`, { top: 220 });
    const show = () => { m.querySelector('#sl').textContent = st.story[k]; m.querySelector('#nx').textContent = k < st.story.length - 1 ? '다음 ▶' : '출진!'; };
    show();
    on(m, '#nx', () => { k++; if (k < st.story.length) show(); else { m.close(); begin(); } });
  } else begin();
}

const unitMaxHp = u => CLS[u.cls].hp[u.tier - 1] * (1 + 0.12 * save.up[u.cls]);
function mkUnit(cls, tier) {
  const u = { cls, tier, gen: null, t: rnd(0, 0.5), mt: 0, shots: 0, specT: 3, dx: 0, mode: 'idle', act: 0, bump: 0, restT: 0, flash: 0, tx: 0, anim: rnd(0, 6) };
  u.hp = u.maxHp = unitMaxHp(u); return u;
}
function genOn(name) { return B.grid.some(u => u && u.gen === name); }
function recalc() {
  B.aura = Array(12).fill(1); let mae = 0, ji = 0;
  B.grid.forEach((u, i) => {
    if (!u) return;
    const nm = unitMaxHp(u); u.hp = u.hp / u.maxHp * nm; u.maxHp = nm;
    if (!u.gen) return;
    const g = GEN[u.gen]; mae += g.mae; ji = Math.max(ji, g.ji);
    const c = cellCol(i), r = cellRow(i);
    [[c - 1, r], [c + 1, r], [c, r - 1], [c, r + 1]].forEach(([cc, rr]) => { if (cc >= 0 && cc < 4 && rr >= 0 && rr < 3) B.aura[rr * 4 + cc] += g.tong / 500; });
  });
  B.maeMul = 1 + mae / 400; B.liang = genOn('제갈량');
  B.fireMul = (1 + ji / 100) * (B.liang ? 2 : 1); B.fireMax = B.liang ? 21 : 35;
  const syn = genOn('관우') && genOn('장비');
  if (syn && !B.synOn && !B.synShown) {
    B.synShown = true; const first = !save.syn.도원결의; save.syn.도원결의 = 1; persist();
    B.fx.push({ k: 'banner', text: '桃園結義', sub: first ? '도원결의! 새 인연 발견 — 전 병사 공격 +30%' : '도원결의! 전 병사 공격 +30%', t: 0, max: 3.2 });
    SFX.syn();
  }
  B.synOn = syn;
}
function summon() {
  const cost = 20 + 5 * B.summons;
  const empty = B.grid.map((u, i) => u ? -1 : i).filter(i => i >= 0);
  if (!empty.length) { SFX.no(); toast('자리가 없어요 — 합치거나, 병사를 소환 단추로 끌어 방출'); return; }
  if (B.food < cost) { SFX.no(); return; }
  B.food -= cost; B.summons++;
  // 빈자리 중 앞줄을 조금 더 자주 고른다
  const i = empty.map(k => [k, cellCol(k) + rnd(0, 2.5)]).sort((a, b) => b[1] - a[1])[0][0];
  const u = mkUnit(pick(CLS_KEYS), 1); u.bump = 1; B.grid[i] = u;
  for (let k = 0; k < 10; k++) B.fx.push({ k: 'p', x: COL_X[cellCol(i)], y: FEET(cellRow(i)) - 10, vx: rnd(-120, 120), vy: rnd(-220, -40), t: 0, max: 0.5, col: '#fff3c4' });
  SFX.summon(); recalc();
  if (save.tut === 0 && B.summons >= 2) { save.tut = 1; persist(); }
}
function awaken(u) {
  const name = CLS[u.cls].gen;
  if (genOn(name)) { u.gen = null; B.fx.push({ k: 'txt', x: 380, y: 300, s: `${name} 친위대 편성`, col: '#ffd54a', t: 0, max: 1.6, size: 32 }); SFX.merge(); return; }
  u.gen = name;
  B.fx.push({ k: 'card', gen: name, first: !save.seen[name], t: 0, max: 3 });
  save.seen[name] = 1; persist(); SFX.gen();
}
function dropUnit(from, to) {
  const a = B.grid[from], b = B.grid[to];
  if (from === to || !a) return;
  if (!b) { B.grid[to] = a; B.grid[from] = null; a.dx = 0; a.mode = 'idle'; }
  else if (b.cls === a.cls && b.tier === a.tier && a.tier < 4) {
    B.grid[from] = null; const nu = mkUnit(a.cls, a.tier + 1); nu.bump = 1.4; B.grid[to] = nu;
    for (let k = 0; k < 16; k++) B.fx.push({ k: 'p', x: COL_X[cellCol(to)], y: FEET(cellRow(to)) - 40, vx: rnd(-240, 240), vy: rnd(-280, 60), t: 0, max: 0.55, col: '#ffd54a' });
    if (nu.tier === 4) awaken(nu); else SFX.merge();
    if (save.tut === 1) { save.tut = 2; B.tutT = 0; persist(); }
  } else { B.grid[to] = a; B.grid[from] = b; a.dx = b.dx = 0; a.mode = b.mode = 'idle'; }
  recalc();
}
function sellUnit(i) {
  const u = B.grid[i]; if (!u) return;
  const v = 8 * Math.pow(2, u.tier - 1); B.food += v; B.grid[i] = null; recalc(); SFX.kill();
  B.fx.push({ k: 'txt', x: 985, y: 600, s: `방출 糧 +${v}`, col: '#ffe9a8', t: 0, max: 1, size: 26 });
}

function startWave() {
  B.wave++; const w = B.wave, s = B.st;
  const n = 9 + 2 * w + 2 * (s + 1), q = [];
  for (let i = 0; i < n; i++) { const r = Math.random(); q.push(w >= 5 && r < 0.2 ? 'rider' : w >= 3 && r < 0.45 ? 'pike' : 'foot'); }
  if (w === WAVES) q.splice(n >> 1, 0, 'boss');
  B.spawnQ = q; B.spawnT = 0.3; B.spawnGap = Math.max(0.45, 1 - 0.04 * w); B.state = 'fight';
  B.heavy = Math.floor(Math.random() * 3);   // 이번 파에 적이 몰려올 길
  B.fx.push({ k: 'banner', text: w === WAVES ? '최후의 결전' : `제 ${w} 파`, sub: w === WAVES ? `적장 ${STAGES[s].boss} 출현!` : `${['위', '가운데', '아래'][B.heavy]} 길로 적이 몰려온다!`, t: 0, max: 1.8, small: true });
}
function spawn(type) {
  const d = EN[type], s = B.st, hp = baseHp(s, B.wave) * d.hp;
  const lane = type === 'boss' ? 1 : Math.random() < 0.45 ? B.heavy : Math.floor(Math.random() * 3);
  const e = { type, lane, x: SPAWN_X + rnd(0, 40), yo: rnd(-9, 9), hp, max: hp, spd: d.spd * rnd(0.92, 1.08), adps: d.adps * (1 + 0.2 * s), wdps: d.wdps * (1 + 0.2 * s),
    rew: d.rew, s: d.s, slowT: 0, slowF: 0, stunT: 0, burnT: 0, burnD: 0, flash: 0, anim: rnd(0, 6), kb: 0, fighting: false };
  if (type === 'boss') { e.boss = true; e.name = STAGES[s].boss; e.rew = 60 * (s + 1); }
  B.enemies.push(e);
}
const eY = e => FEET(e.lane) + e.yo;
function hurt(e, d, crit) {
  if (e.hp <= 0) return;
  e.hp -= d; e.flash = 0.1;
  if (crit) B.fx.push({ k: 'txt', x: e.x, y: eY(e) - 110 * e.s, s: Math.round(d), col: '#ffd54a', t: 0, max: 0.8, size: 26 });
  if (e.hp <= 0) {
    const gain = Math.round(e.rew * (1 + 0.15 * B.st) * B.maeMul); B.food += gain; B.kills++;
    B.dead.push({ e, t: 0 });
    for (let k = 0; k < (e.boss ? 40 : 6); k++) B.fx.push({ k: 'p', x: e.x, y: eY(e) - 40, vx: rnd(-160, 220), vy: rnd(-240, 20), t: 0, max: 0.5, col: k % 2 ? '#e0b020' : '#8a5a2b' });
    B.fx.push({ k: 'txt', x: e.x, y: eY(e) - 100 * e.s, s: `+${gain}`, col: '#ffe9a8', t: 0, max: 0.8, size: e.boss ? 36 : 20 });
    SFX.kill();
    if (e.boss) toast(`적장 ${J(e.name, '을', '를')} 물리쳤다!`);
  }
}
function unitDmg(u, i) {
  let d = CLS[u.cls].dmg[u.tier - 1] * (1 + 0.12 * save.up[u.cls]) * B.aura[i] * (B.synOn ? 1.3 : 1);
  if (u.gen === '관우' && save.recruited.주창) d *= 1.25;
  return d;
}
const laneEnemies = r => B.enemies.filter(e => e.lane === r && e.hp > 0 && e.x < W + 10);
const ux = (u, i) => COL_X[cellCol(i)] + u.dx;
// 옆 길(d 칸 이내)에서 사거리 안, 성에 가장 가까운 적
function reach(r, d, x0, range) { let b = null; for (const e of B.enemies) if (e.hp > 0 && e.lane !== r && Math.abs(e.lane - r) <= d && e.x > x0 + 20 && e.x - x0 <= range && e.x < W && (!b || e.x < b.x)) b = e; return b; }
function spark(x, y, col = '#fff') { for (let k = 0; k < 5; k++) B.fx.push({ k: 'p', x, y, vx: rnd(-160, 160), vy: rnd(-160, 80), t: 0, max: 0.28, col }); }
function fire() {
  if (B.state !== 'fight' || B.fireCd > 0) { SFX.no(); return; }
  let best = -1, bestHp = 0;
  for (let r = 0; r < 3; r++) { const h = laneEnemies(r).reduce((a, e) => a + e.hp, 0); if (h > bestHp) { bestHp = h; best = r; } }
  if (best < 0) { SFX.no(); toast('불태울 적이 없어요'); return; }
  const base = baseHp(B.st, B.wave);
  laneEnemies(best).forEach(e => { hurt(e, base * 1.2 * B.fireMul); e.burnT = 4; e.burnD = base * 0.15 * B.fireMul; });
  B.fx.push({ k: 'fire', lane: best, t: 0, max: 1.3 });
  B.fireCd = B.fireMax; SFX.fire();
  B.fx.push({ k: 'txt', x: 900, y: LANE_Y[best] - 80, s: B.liang ? '화공! 동남풍이 분다!' : '화공!', col: '#ff8a3d', t: 0, max: 1.2, size: 44 });
}

function update(dt) {
  B.t += dt; B.tutT += dt;
  for (const f of B.fx) f.t += dt; B.fx = B.fx.filter(f => f.t < f.max);
  for (const d of B.dead) d.t += dt; B.dead = B.dead.filter(d => d.t < 0.9);
  B.wallFlash = Math.max(0, B.wallFlash - dt);
  B.grid.forEach(u => { if (u) { u.bump = Math.max(0, u.bump - dt * 4); u.act = Math.max(0, u.act - dt * 3); u.flash = Math.max(0, u.flash - dt); u.anim += dt; } });
  if (B.state === 'intro' || B.state === 'over') return;
  if (B.fireCd > 0) B.fireCd -= dt;
  if (B.state === 'break') { B.breakT -= dt; if (B.breakT <= 0) startWave(); }
  if (B.state === 'fight' && B.spawnQ.length) { B.spawnT -= dt; if (B.spawnT <= 0) { spawn(B.spawnQ.shift()); B.spawnT = B.spawnGap * rnd(0.6, 1.4); } }

  // 퇴각했던 병사 복귀
  B.grid.forEach(u => { if (u && u.restT > 0) { u.restT -= dt; if (u.restT <= 0) { u.restT = 0; u.hp = u.maxHp; u.bump = 1; } } });

  // 적: 길을 따라 왼쪽으로. 앞을 막는 병사가 있으면 멈춰서 싸우고, 없으면 성벽을 때린다
  for (const e of B.enemies) {
    if (e.hp <= 0) continue;
    e.flash = Math.max(0, e.flash - dt); e.anim += dt;
    if (e.kb) { e.x = Math.min(SPAWN_X, e.x + e.kb * dt); e.kb *= Math.pow(0.02, dt); if (Math.abs(e.kb) < 5) e.kb = 0; }
    if (e.burnT > 0) { e.burnT -= dt; hurt(e, e.burnD * dt); if (e.hp <= 0) continue; }
    if (e.stunT > 0) { e.stunT -= dt; e.fighting = false; continue; }
    let sp = e.spd; if (e.slowT > 0) { e.slowT -= dt; sp *= 1 - e.slowF; }
    let blk = -1, bx = -1e9;
    for (let c = 0; c < 4; c++) { const i = e.lane * 4 + c, u = B.grid[i]; if (u && u.restT <= 0 && u.mode === 'idle' && COL_X[c] < e.x && COL_X[c] > bx) { bx = COL_X[c]; blk = i; } }
    const stopX = blk >= 0 ? bx + 46 + 22 * e.s : WALL_X + 18 * e.s;
    if (e.x > stopX + 1) { e.x = Math.max(stopX, e.x - sp * dt); e.fighting = false; }
    else {
      e.fighting = true;
      if (blk >= 0) {
        const u = B.grid[blk]; u.hp -= e.adps * dt; u.flash = 0.06;
        if (u.hp <= 0) { u.hp = 0; u.restT = 10; B.fx.push({ k: 'txt', x: COL_X[blk % 4], y: FEET(e.lane) - 100, s: '퇴각!', col: '#ff8a80', t: 0, max: 1.2, size: 26 }); SFX.hurt(); }
      } else { B.wallHp -= e.wdps * dt; B.wallFlash = 0.12; SFX.wall(); }
    }
    if (e.boss && !B.duelAsked && e.x <= 980) { B.duelAsked = true; askDuel(e); }
  }
  B.enemies = B.enemies.filter(e => e.hp > 0);

  // 아군
  B.grid.forEach((u, i) => {
    if (!u || u.restT > 0) return;
    const c = CLS[u.cls], r = cellRow(i), x0 = COL_X[cellCol(i)], fy = FEET(r);
    const L = laneEnemies(r);
    const ahead = L.filter(e => e.x > x0 - 30).sort((a, b) => a.x - b.x);
    const front = ahead[0];
    // 장수 특기
    if (u.gen === '장비') {
      u.specT -= dt;
      if (u.specT <= 0) { const t = B.enemies.filter(e => e.hp > 0 && Math.abs(e.x - x0) < 380 && Math.abs(e.lane - r) <= 1); if (t.length) { t.forEach(e => { e.stunT = Math.max(e.stunT, 1.6); e.kb = 120; }); u.specT = 7; u.act = 1;
        B.fx.push({ k: 'ring', x: x0, y: fy - 50, t: 0, max: 0.6 }); B.fx.push({ k: 'txt', x: x0 + 160, y: fy - 120, s: GEN.장비.line, col: '#ff6b5b', t: 0, max: 1.4, size: 30 }); SFX.clash(); } }
    }
    if (u.gen === '관우') {
      u.specT -= dt;
      if (u.specT <= 0 && L.length) { const d = unitDmg(u, i) * 3; L.forEach(e => hurt(e, d, true)); u.specT = 7; u.act = 1;
        B.fx.push({ k: 'slash', lane: r, t: 0, max: 0.55 }); B.fx.push({ k: 'txt', x: 760, y: LANE_Y[r] - 70, s: '청룡언월도!', col: '#7fe3ff', t: 0, max: 1.2, size: 40 }); SFX.clash(); }
    }
    if (u.cls === 'spear') {
      u.t -= dt;
      if (front && front.x - x0 <= c.range && u.t <= 0) { u.t = c.cd; u.act = 1; hurt(front, unitDmg(u, i)); spark(front.x - 20, fy - 50); SFX.stab(); }
    } else if (u.cls === 'bow') {
      u.t -= dt;
      // 활은 자기 길을 먼저, 없으면 다른 길에서 성에 가장 가까운 적을 쏜다
      const tg = ahead.find(e => e.x > x0 + 20 && e.x - x0 <= c.range) || reach(r, 2, x0, c.range);
      if (tg && u.t <= 0) {
        u.t = c.cd; u.act = 1; u.shots++;
        const volley = u.gen === '황충' && u.shots % 4 === 0;
        const d = unitDmg(u, i) * (volley ? 2 : 1);
        const targets = volley ? [0, 1, 2].map(rr => laneEnemies(rr).filter(e => e.x > 200).sort((a, b) => a.x - b.x)[0]).filter(Boolean) : [tg];
        targets.forEach(t => B.shots.push({ k: 'arrow', x0: x0 + 24, y0: fy - 62, tg: t, t: 0, dur: Math.max(0.25, (t.x - x0) / 1100), dmg: d, gen: !!u.gen, crit: volley }));
        if (volley) B.fx.push({ k: 'txt', x: x0 + 60, y: fy - 120, s: '백발백중!', col: '#9f9', t: 0, max: 0.9, size: 26 });
        SFX.bow();
      }
    } else if (u.cls === 'horse') {
      if (u.mode === 'idle') {
        u.t -= dt; u.mt -= dt;
        if (front && front.x - x0 < 80 && u.mt <= 0) { u.mt = 1.1; u.act = 1; hurt(front, unitDmg(u, i) * 0.5); spark(front.x - 20, fy - 60); SFX.stab(); }
        else if (u.t <= 0 && front && front.x - x0 > 100 && front.x - x0 <= c.range) { u.mode = 'charge'; u.tx = front.x - x0 - 40; u.t = c.cd; SFX.charge(); }
      } else if (u.mode === 'charge') {
        u.dx += 700 * dt;
        if (Math.random() < dt * 30) B.fx.push({ k: 'p', x: x0 + u.dx - 40, y: fy - 4, vx: rnd(-80, -20), vy: rnd(-60, -10), t: 0, max: 0.45, col: '#c9b48a' });
        const hit = L.find(e => e.x - (x0 + u.dx) < 50 && e.x > x0 + u.dx - 60);
        if (hit || u.dx >= u.tx) {
          const px = x0 + u.dx, rad = u.gen ? 150 : 80, d = unitDmg(u, i);
          L.filter(e => Math.abs(e.x - px) < rad).forEach(e => { hurt(e, d, !!u.gen); e.kb = 160; });
          u.act = 1; u.mode = 'back'; spark(px + 30, fy - 50, '#ffe082'); SFX.clash();
        }
      } else if (u.mode === 'back') {
        u.dx -= 380 * dt; if (u.dx <= 0) { u.dx = 0; u.mode = 'idle'; }
      }
    } else if (u.cls === 'strat') {
      u.t -= dt;
      const tg = ahead.find(e => e.x > x0 + 20 && e.x - x0 <= c.range) || reach(r, 1, x0, c.range);
      if (tg && u.t <= 0) { u.t = c.cd; u.act = 1; B.shots.push({ k: 'orb', x0: x0 + 22, y0: fy - 70, tg, t: 0, dur: Math.max(0.3, (tg.x - x0) / 800), dmg: unitDmg(u, i), slow: c.slow[u.tier - 1], rad: u.gen ? 150 : 80, lane: tg.lane }); SFX.magic(); }
    }
  });

  // 성루 궁수: 성벽 가까이 온 적을 쏜다
  B.towerT -= dt;
  if (B.towerT <= 0) {
    const t = B.enemies.filter(e => e.hp > 0 && e.x < WALL_X + 320).sort((a, b) => a.x - b.x)[0];
    if (t) { B.towerT = 1.1; B.shots.push({ k: 'arrow', x0: 150, y0: FEET(t.lane) - 120, tg: t, t: 0, dur: 0.3, dmg: baseHp(B.st, B.wave) * 0.4 * (1 + 0.1 * save.up.wall), gen: false }); SFX.bow(); }
  }
  // 화살·책략 구슬
  for (const s of B.shots) {
    s.t += dt;
    if (s.t >= s.dur && !s.done) {
      s.done = true;
      if (s.k === 'arrow') { if (s.tg.hp > 0) { hurt(s.tg, s.dmg, s.crit); spark(s.tg.x, eY(s.tg) - 50, '#f5f5dc'); } }
      else { const cx = s.tg.x; B.enemies.filter(e => e.lane === s.lane && Math.abs(e.x - cx) < s.rad).forEach(e => { hurt(e, s.dmg); e.slowF = e.slowT > 0 ? Math.max(e.slowF, s.slow) : s.slow; e.slowT = 1.8; });
        B.fx.push({ k: 'burst', x: cx, y: FEET(s.lane) - 40, r: s.rad, t: 0, max: 0.4 }); }
    }
  }
  B.shots = B.shots.filter(s => !s.done);

  if (B.wallHp <= 0 && B.state === 'fight') { B.wallHp = 0; defeat(); return; }
  if (B.state === 'fight' && !B.spawnQ.length && !B.enemies.length) {
    B.cleared = B.wave; const bonus = 15 + 2 * B.wave; B.food += bonus;
    if (B.wave >= WAVES) { victory(); return; }
    B.state = 'break'; B.breakT = 3;
    B.fx.push({ k: 'txt', x: 760, y: 300, s: `막아 냈다! 군량 +${bonus}`, col: '#ffe9a8', t: 0, max: 1.6, size: 32 });
  }
}

// ───────────────────────── 일기토 ─────────────────────────
const ACT = { atk: '공격', def: '방어', spc: '필살' };
const BEATS = { atk: 'spc', spc: 'def', def: 'atk' };
const TELL = { atk: '칼을 높이 치켜든다', def: '방패를 앞세우고 자세를 낮춘다', spc: '숨을 깊이 들이쉬며 기를 모은다' };
const BASE = { atk: 22, def: 16, spc: 36 };
function askDuel(boss) {
  const st = STAGES[B.st];
  const gens = B.grid.map((u, i) => ({ u, i })).filter(o => o.u && o.u.gen && !(o.u.restT > 0));
  if (!gens.length) { B.fx.push({ k: 'txt', x: 760, y: 200, s: `${st.boss}의 일기토 신청… 받을 장수가 없다!`, col: '#ffb3b3', t: 0, max: 2.2, size: 28 }); return; }
  const m = modal(`<p><span class="who">${st.boss}</span>: "${st.bline}"</p><p>적장이 <b style="color:#ffd54a">일기토</b>를 청해 왔다! 누구를 내보내시겠습니까?</p>
    <div class="row">${gens.map(o => `<button class="btn gold" data-i="${o.i}">${o.u.gen} (무력 ${GEN[o.u.gen].mu})</button>`).join('')}</div>
    <button class="btn" id="no">거절한다</button>`, { top: 140 });
  on(m, '[data-i]', (e, b) => { m.close(); duel(+b.dataset.i, boss); });
  on(m, '#no', () => { m.close(); toast('일기토를 거절했다'); });
}
function duel(ci, boss) {
  const u = B.grid[ci], g = GEN[u.gen], st = STAGES[B.st];
  const pm = g.mu, bm = st.bmu, acc = st.tellAcc || 0.7;
  let php = 100, bhp = 100, round = 0, bAct = null, busy = false, lastLine = '';
  const m = modal(`<div id="duel"><h2 style="text-align:center;margin-bottom:6px">一騎討 일기토</h2>
    <div class="vs"><div class="fighter">${faceBox(u.gen, 200, 150, CLS[u.cls].color, g.hz, 'margin:0 auto 6px')}<b>${u.gen}</b> 무력 ${pm}<div class="hp"><i id="php" style="width:100%"></i></div></div>
    <div class="mid">VS</div>
    <div class="fighter">${faceBox(st.boss, 200, 150, '#5b2a86', '黃', 'margin:0 auto 6px')}<b>${st.boss}</b> 무력 ${bm}<div class="hp"><i id="bhp" style="width:100%"></i></div></div></div>
    <div class="log" id="log"></div>
    <div class="row" id="acts"><button class="btn red" data-a="atk">공격</button><button class="btn" data-a="def">방어</button><button class="btn gold" data-a="spc">필살</button></div>
    <p style="font-size:18px;color:#9fb4ff;margin:10px 0 0;text-align:center">공격은 필살을 끊고 · 필살은 방어를 깨고 · 방어는 공격을 받아친다</p></div>`, { top: 14, w: 780 });
  const log = m.querySelector('#log');
  const nextRound = () => {
    round++;
    const r = Math.random(); bAct = r < 0.4 ? 'atk' : r < 0.7 ? 'def' : 'spc';
    const shown = Math.random() < acc ? bAct : pick(Object.keys(ACT).filter(a => a !== bAct));
    log.innerHTML = (lastLine ? `<span style="color:#cfd8ff">${lastLine}</span><br>` : '') + `<b>제 ${round} 합</b> <span class="tell">${J(st.boss, '이', '가')} ${TELL[shown]}…</span>`;
  };
  const end = () => {
    const win = bhp <= 0 || (php > 0 && bhp < php);
    m.querySelector('#acts').innerHTML = `<button class="btn gold" id="back">전장으로</button>`;
    if (win) { boss.hp = Math.max(1, boss.hp - boss.max * 0.5); boss.stunT = 3; log.innerHTML += `<br><b style="color:#ffd54a">${u.gen}의 승리! ${st.boss}의 기세가 꺾였다! (적장 체력 −50%)</b>`; SFX.win(); }
    else { u.restT = 12; u.hp = 0; log.innerHTML += `<br><b style="color:#ffb3b3">${J(u.gen, '이', '가')} 물러났다… (12초 동안 쉼)</b>`; SFX.lose(); }
    on(m, '#back', () => m.close());
  };
  nextRound();
  on(m, '[data-a]', (e, b) => {
    if (busy || php <= 0 || bhp <= 0 || round > 5) return;
    busy = true; const a = b.dataset.a; let line;
    if (a === bAct) { php -= 8; bhp -= 8; line = `서로 ${ACT[a]}! 칼날이 부딪친다. (둘 다 −8)`; SFX.clash(); }
    else if (BEATS[a] === bAct) { const d = Math.round(BASE[a] * Math.pow(pm / bm, 1.2)); bhp -= d; line = `${u.gen}의 ${J(ACT[a], '이', '가')} ${st.boss}의 ${J(ACT[bAct], '을', '를')} 꺾었다! (−${d})`; SFX.clash(); }
    else { const d = Math.round(BASE[bAct] * Math.pow(bm / pm, 1.2)); php -= d; line = `${st.boss}의 ${ACT[bAct]}에 당했다! (−${d})`; SFX.hurt(); }
    m.querySelector('#php').style.width = Math.max(0, php) + '%'; m.querySelector('#bhp').style.width = Math.max(0, bhp) + '%';
    lastLine = line; log.innerHTML = `<b>제 ${round} 합</b> — ${line}`;
    if (php <= 0 || bhp <= 0 || round >= 5) { setTimeout(end, 500); round = 99; }
    else setTimeout(() => { nextRound(); busy = false; }, 900);
  });
}

// ───────────────────────── 승패 ─────────────────────────
function victory() {
  B.state = 'over'; SFX.win();
  const si = B.st, first = !save.conquered[si], gain = 30 * (si + 1) * (first ? 2 : 1);
  save.conquered[si] = 1; persist();
  B.fx.push({ k: 'banner', text: '守城成功', sub: `${STAGES[si].name} 수성 성공!`, t: 0, max: 2.4 });
  setTimeout(() => result(true, gain), 1500);
}
function defeat() {
  B.state = 'over'; SFX.lose();
  if (!B.revived) {
    const m = modal(`<h2>성벽이 무너진다!</h2><p>이대로는 버틸 수 없다. 이웃 고을에 <b style="color:#ffd54a">원군</b>을 청하시겠습니까?</p>
      <div class="row"><button class="btn red" id="no">퇴각한다</button><button class="btn ad" id="adx">원군 요청 (광고)</button></div>`, { top: 190 });
    on(m, '#adx', () => { m.close(); showAd(() => {
      B.revived = true; B.wallHp = B.wallMax * 0.5; B.enemies.forEach(e => { e.x = Math.min(SPAWN_X, e.x + 300); e.stunT = 2; });
      B.grid.forEach(u => { if (u) { u.restT = 0; u.hp = u.maxHp; } }); B.state = 'fight';
      B.fx.push({ k: 'banner', text: '援軍到着', sub: '원군이 도착했다! 적을 밀어내고 병사들이 기운을 되찾았다', t: 0, max: 2.2 }); SFX.syn();
    }); });
    on(m, '#no', () => { m.close(); result(false, Math.round(B.cleared * (B.st + 1) * 1.5)); });
  } else result(false, Math.round(B.cleared * (B.st + 1) * 1.5));
}
function result(win, gain) {
  const st = STAGES[B.st];
  const m = modal(`<h2>${win ? st.name + ' 수성 성공!' : st.name + ' 수성 실패…'}</h2>
    <p>${win ? '황건적을 모두 물리쳤다.' : `${B.cleared}파까지 버텼다.`} 처치 ${B.kills}</p>
    <p style="font-size:32px;color:#ffd54a">功 +${gain}</p>
    <div class="row"><button class="btn gold" id="ok">${gain > 0 ? '받기' : '확인'}</button>${gain > 0 ? `<button class="btn ad" id="adx">광고 보고 2배 (+${gain * 2})</button>` : ''}</div>
    ${win ? '' : '<p style="font-size:19px;color:#9fb4ff;margin-top:10px">창병을 앞줄(오른쪽)에 세워 길을 막고, 군영에서 강화하면 더 오래 버틸 수 있어요.</p>'}`, { top: 140 });
  const after = () => { if (win && st.recruit && !save.recruited[st.recruit]) recruit(st); else goMap(); };
  on(m, '#ok', () => { save.gong += gain; persist(); m.close(); after(); });
  on(m, '#adx', () => { m.close(); showAd(() => { save.gong += gain * 2; persist(); toast(`공적 +${gain * 2}`); after(); }); });
}
function recruit(st) {
  const n = st.recruit, g = GEN[n];
  const m = modal(`<h2>등용</h2><div class="item" style="border:0">${faceBox(n, 110, 110, '#8a6d1f', g.hz)}<div class="tx"><b>${n}</b>${statsHtml(g)}</div></div>
    <p><span class="who">${n}</span>: "${st.rline}"</p><p style="color:#ffe9a8">${g.skill}</p>
    <div class="row"><button class="btn gold" id="try">등용한다 (50%)</button><button class="btn ad" id="adx">광고 보고 등용 (80%)</button></div><button class="btn" id="no">그냥 보낸다</button>`, { top: 50, w: 760 });
  const go = p => {
    const ok = Math.random() < p;
    if (ok) { save.recruited[n] = 1; persist(); SFX.syn(); } else SFX.no();
    const r = modal(`<h2>${ok ? '등용 성공!' : '등용 실패…'}</h2><p>${ok ? `${J(n, '이', '가')} 유비의 휘하에 들어왔다!<br><span style="color:#ffe9a8">${g.skill}</span>` : `${J(n, '은', '는')} 고개를 저으며 떠났다.<br>${J(st.name, '을', '를')} 다시 지키면 또 만날 수 있다.`}</p><button class="btn gold" id="ok">지도로</button>`, { top: 200 });
    on(r, '#ok', () => { r.close(); goMap(); });
  };
  on(m, '#try', () => { m.close(); go(0.5); });
  on(m, '#adx', () => { m.close(); showAd(() => go(0.8)); });
  on(m, '#no', () => { m.close(); goMap(); });
}
function openPause() {
  if (modals || !B || B.state === 'over') return;
  const m = modal(`<h2>잠시 멈춤</h2><button class="btn gold" id="c">계속하기</button><div class="row"><button class="btn" id="snd">소리 ${save.sound ? '끄기' : '켜기'}</button><button class="btn red" id="q">퇴각 (지도로)</button></div>`, { top: 180 });
  on(m, '#c', () => m.close());
  on(m, '#snd', (e, b) => { save.sound = save.sound ? 0 : 1; persist(); b.textContent = `소리 ${save.sound ? '끄기' : '켜기'}`; });
  on(m, '#q', () => { m.close(); B.state = 'over'; result(false, Math.round(B.cleared * (B.st + 1) * 1.5)); });
}
document.addEventListener('visibilitychange', () => { if (document.hidden && scene === 'battle') openPause(); });

// ───────────────────────── 그림 도구 ─────────────────────────
function txt(s, x, y, font, col, align = 'center', stroke = 6) {
  ctx.font = font; ctx.textAlign = align; ctx.textBaseline = 'middle';
  if (stroke) { ctx.lineWidth = stroke; ctx.strokeStyle = '#000'; ctx.lineJoin = 'round'; ctx.strokeText(s, x, y); }
  ctx.fillStyle = col; ctx.fillText(s, x, y);
}
const INK = '#24160c';
function shape(fill, build, lw = 3) { ctx.beginPath(); build(); ctx.fillStyle = fill; ctx.fill(); ctx.lineWidth = lw; ctx.strokeStyle = INK; ctx.lineJoin = 'round'; ctx.stroke(); }
const E = (x, y, rx, ry, rot = 0) => () => ctx.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
const C = (x, y, r) => () => ctx.arc(x, y, r, 0, Math.PI * 2);
const P = (...p) => () => { ctx.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) ctx.lineTo(p[i], p[i + 1]); ctx.closePath(); };
const RR = (x, y, w, h, r) => () => { ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); };
function line(x1, y1, x2, y2, col, w) { ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.lineWidth = w + 3; ctx.strokeStyle = INK; ctx.lineCap = 'round'; ctx.stroke(); ctx.lineWidth = w; ctx.strokeStyle = col; ctx.stroke(); }

// 병사 생김새: 아군은 병과 색 옷, 황건적은 누런 두건
const LOOK = {
  spear: { body: '#b23a2e', trim: '#7a1f17' }, bow: { body: '#2f7d32', trim: '#1b4d1e' },
  horse: { body: '#2b5fa8', trim: '#173a6b' }, strat: { body: '#6b3fa0', trim: '#45246a', robe: true },
  foot: { body: '#a07c3a', trim: '#6e5224', turban: true }, pike: { body: '#7d5a2b', trim: '#523a1a', turban: true },
  rider: { body: '#9a6a2c', trim: '#64441a', turban: true }, boss: { body: '#d9b02c', trim: '#8a6a10', turban: true, robe: true },
};
const GLOOK = {
  관우: { body: '#2e7d32', trim: '#1b5e20', skin: '#b8483a', beard: 'long', hat: 'green', horse: '#7a2618', weapon: 'glaive' },
  장비: { body: '#2b2b2b', trim: '#111', skin: '#c48a5c', beard: 'bristle', hat: 'black', weapon: 'snake' },
  황충: { body: '#c9a227', trim: '#8a6a10', beard: 'white', hat: 'gold' },
  제갈량: { body: '#f2efe6', trim: '#b9b4a6', robe: true, beard: 'thin', hat: 'kerchief' },
};
// o: { kind, tier, gen, t, act, walk, flash, face(1 오른쪽/-1 왼쪽), s, alpha }
function drawPerson(x, y, o) {
  const L = Object.assign({}, LOOK[o.kind], o.gen ? GLOOK[o.gen] : {});
  const fl = o.flash > 0, col = c => fl ? '#ffffff' : c;
  const skin = col(L.skin || '#f1c8a0');
  const mounted = o.kind === 'horse' || o.kind === 'rider';
  ctx.save(); ctx.translate(x, y); ctx.scale(o.face * o.s, o.s);
  if (o.alpha) ctx.globalAlpha = o.alpha;
  ctx.fillStyle = 'rgba(0,0,0,.28)'; ctx.beginPath(); ctx.ellipse(0, 0, mounted ? 46 : 26, 8, 0, 0, 7); ctx.fill();
  const ph = o.walk ? Math.sin(o.t * (mounted ? 16 : 10)) : 0;
  if (mounted) { drawHorse(o.t, o.walk, col(L.horse || (o.kind === 'rider' ? '#6d4a2a' : '#8d5a2b')), fl); ctx.translate(-4, -36); }
  else { shape(col('#3a2a1a'), RR(-11 + ph * 4, -24, 9, 24, 3)); shape(col('#3a2a1a'), RR(2 - ph * 4, -24, 9, 24, 3)); }
  if (o.walk && !mounted) ctx.translate(0, -Math.abs(ph) * 2);
  // 몸통
  if (L.robe) shape(col(L.body), P(-15, -50, 15, -50, 21, mounted ? -18 : -4, -21, mounted ? -18 : -4));
  else shape(col(L.body), RR(-16, -52, 32, 32, 9));
  ctx.fillStyle = col(L.trim); ctx.fillRect(-15, -27, 30, 5);
  if (o.tier >= 2 && !L.robe) { shape(col('#8b95a5'), RR(-11, -48, 22, 18, 4), 2); ctx.fillStyle = col('#6b7585'); ctx.fillRect(-9, -40, 18, 2); }
  if (o.tier >= 3) { shape(col('#d4a72c'), E(-15, -48, 8, 6)); shape(col('#d4a72c'), E(15, -48, 8, 6)); }
  // 머리
  if (L.beard === 'white') shape(col('#eeeeee'), C(-6, -86, 7));
  shape(skin, C(0, -66, 17));
  ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(6, -67, 2.3, 0, 7); ctx.arc(12, -67, 2.3, 0, 7); ctx.fill();
  ctx.lineWidth = 2.5; ctx.strokeStyle = INK; ctx.beginPath(); ctx.moveTo(3, -73); ctx.lineTo(9, -72); ctx.moveTo(11, -72); ctx.lineTo(16, -73); ctx.stroke();
  if (L.beard === 'long') shape(col('#151515'), P(0, -58, 15, -58, 13, -28, 5, -22, 2, -40));
  else if (L.beard === 'bristle') shape(col('#151515'), P(-2, -60, 4, -48, 8, -54, 11, -44, 14, -54, 18, -48, 17, -60));
  else if (L.beard === 'white') shape(col('#f5f5f5'), P(1, -58, 15, -58, 12, -34, 6, -30));
  else if (L.beard === 'thin') shape(col('#151515'), P(6, -56, 12, -56, 10, -46));
  else if (o.kind === 'boss') shape(col('#555'), P(2, -58, 15, -58, 11, -38, 5, -40));
  // 머리에 쓴 것
  if (L.turban) { shape(col('#f2c230'), E(0, -78, 19, 10)); shape(col('#f2c230'), C(-16, -74, 6)); ctx.fillStyle = col('#c99a14'); ctx.fillRect(-17, -73, 34, 4); }
  else if (L.hat === 'green') { shape(col('#2e7d32'), E(-1, -79, 19, 11)); shape(col('#2e7d32'), C(-16, -76, 6)); }
  else if (L.hat === 'black') { shape(col('#2b2b2b'), () => ctx.arc(0, -68, 20, Math.PI, 0)); ctx.fillStyle = col('#555'); ctx.fillRect(-21, -70, 42, 5); }
  else if (L.hat === 'gold') { shape(col('#d4a72c'), () => ctx.arc(0, -68, 20, Math.PI, 0)); shape(col('#c62828'), E(-2, -92, 5, 9)); }
  else if (L.hat === 'kerchief') { shape(col('#222'), RR(-14, -92, 28, 16, 4)); ctx.fillStyle = col('#222'); ctx.fillRect(-18, -80, 4, 14); }
  else if (o.tier >= 2) {
    shape(col(o.tier >= 3 ? '#9aa4b4' : '#8b95a5'), () => ctx.arc(0, -68, 20, Math.PI, 0)); ctx.fillStyle = col('#5d6676'); ctx.fillRect(-21, -70, 42, 5);
    if (o.tier >= 3) shape(col('#c62828'), E(-2, -94, 5, 10));
  } else { ctx.fillStyle = col('#c62828'); ctx.fillRect(-17, -76, 34, 6); line(-16, -73, -26, -64, col('#c62828'), 3); }
  // 무기
  const a = o.act, swing = Math.sin(a * Math.PI);
  const kind = o.gen && GLOOK[o.gen].weapon ? GLOOK[o.gen].weapon : o.kind;
  if (kind === 'spear' || kind === 'pike' || kind === 'snake') {
    const th = swing * 18;
    line(-14 + th, -30, 56 + th, -44, '#6b4a2b', 4);
    if (kind === 'snake') shape('#cfd8dc', P(56 + th, -48, 72 + th, -46, 64 + th, -44, 76 + th, -42, 56 + th, -40));
    else shape('#cfd8dc', P(56 + th, -49, 72 + th, -45, 56 + th, -39));
    shape(skin, C(18 + th * 0.6, -36, 5), 2);
  } else if (kind === 'bow') {
    const pull = a > 0.4 ? (a - 0.4) / 0.6 : 0;
    ctx.lineWidth = 5; ctx.strokeStyle = INK; ctx.beginPath(); ctx.arc(10, -46, 24, -1.15, 1.15); ctx.stroke();
    ctx.lineWidth = 3; ctx.strokeStyle = '#8a5a26'; ctx.stroke();
    const sx = 10 + Math.cos(1.15) * 24, sy1 = -46 - Math.sin(1.15) * 24, sy2 = -46 + Math.sin(1.15) * 24, px = sx - pull * 16;
    ctx.lineWidth = 1.5; ctx.strokeStyle = '#eee'; ctx.beginPath(); ctx.moveTo(sx, sy1); ctx.lineTo(px, -46); ctx.lineTo(sx, sy2); ctx.stroke();
    if (pull > 0) line(px, -46, 40, -46, '#d7c19a', 2);
    shape(skin, C(32, -46, 5), 2); shape(skin, C(px, -46, 4.5), 2);
  } else if (kind === 'horse' || kind === 'rider' || kind === 'glaive') {
    const rot = -0.25 - swing * 0.6;
    ctx.save(); ctx.translate(10, -38); ctx.rotate(rot);
    line(-20, 0, 54, 0, '#6b4a2b', 4);
    if (kind === 'glaive') shape('#dfe6ea', () => { ctx.moveTo(50, -4); ctx.quadraticCurveTo(76, -26, 80, 4); ctx.quadraticCurveTo(66, 6, 50, 4); ctx.closePath(); });
    else shape('#cfd8dc', P(54, -5, 70, 0, 54, 5));
    ctx.restore(); shape(skin, C(14, -38, 5), 2);
  } else if (kind === 'strat') {
    shape(col('#fafafa'), () => { ctx.moveTo(20, -40); ctx.arc(20, -40, 15, -2.2, -0.4); ctx.closePath(); }, 2);
    shape(skin, C(19, -38, 4.5), 2);
    if (a > 0) { ctx.globalAlpha = a * (o.alpha || 1); ctx.fillStyle = '#d1a6ff'; ctx.beginPath(); ctx.arc(30, -56, 14 * a + 6, 0, 7); ctx.fill(); ctx.globalAlpha = o.alpha || 1; }
  } else if (kind === 'foot') {
    ctx.save(); ctx.translate(14, -38); ctx.rotate(-0.9 + swing * 1.6); line(0, 0, 0, -30, '#7b5a35', 5); ctx.restore(); shape(skin, C(14, -38, 5), 2);
  } else if (kind === 'boss') {
    line(22, 4, 22 + swing * 8, -100, '#5a3a1a', 5); shape('#ffe082', C(22 + swing * 8, -104, 8)); shape(skin, C(21, -40, 5), 2);
  }
  ctx.restore();
}
function drawHorse(t, moving, colr, fl) {
  const ph = moving ? Math.sin(t * 16) : Math.sin(t * 2) * 0.15;
  const leg = (x, o) => line(x, -24, x + o * 9, -2, '#3d2614', 5);
  leg(-22, ph); leg(-12, -ph); leg(16, -ph); leg(26, ph);
  ctx.beginPath(); ctx.moveTo(-34, -36); ctx.quadraticCurveTo(-50, -30, -48 + ph * 3, -12); ctx.lineWidth = 8; ctx.strokeStyle = INK; ctx.stroke(); ctx.lineWidth = 5; ctx.strokeStyle = '#2a1a10'; ctx.stroke();
  shape(colr, E(0, -34, 36, 15));
  shape(colr, P(22, -42, 34, -66, 46, -62, 34, -30));
  shape(colr, E(46, -64, 14, 8, 0.35));
  ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(47, -68, 2, 0, 7); ctx.fill();
  ctx.lineWidth = 5; ctx.strokeStyle = '#1e140c'; ctx.beginPath(); ctx.moveTo(24, -46); ctx.lineTo(36, -68); ctx.stroke();
  shape(fl ? '#fff' : '#a33', RR(-14, -52, 28, 9, 3), 2);
}

// ───────────────────────── 전장 배경 ─────────────────────────
let fieldBg = null;
function buildField() {
  const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
  const sky = g.createLinearGradient(0, 0, 0, 200); sky.addColorStop(0, '#9cc7e6'); sky.addColorStop(1, '#f3e2bd'); g.fillStyle = sky; g.fillRect(0, 0, W, 200);
  const hills = (col, base, amp, seed) => { g.fillStyle = col; g.beginPath(); g.moveTo(0, 200); for (let x = 0; x <= W; x += 20) g.lineTo(x, base - Math.abs(Math.sin(x * 0.006 + seed)) * amp - Math.sin(x * 0.021 + seed * 2) * amp * 0.25); g.lineTo(W, 200); g.closePath(); g.fill(); };
  hills('#9fb1c4', 150, 70, 1); hills('#7f9a86', 175, 45, 4);
  const gr = g.createLinearGradient(0, 160, 0, 620); gr.addColorStop(0, '#7da150'); gr.addColorStop(1, '#5c7f37'); g.fillStyle = gr; g.fillRect(0, 160, W, 460);
  for (let i = 0; i < 900; i++) { g.fillStyle = pick(['rgba(40,70,20,.35)', 'rgba(160,190,90,.3)', 'rgba(90,120,40,.4)']); g.fillRect(Math.random() * W, 165 + Math.random() * 450, 3, 3); }
  // 세 갈래 흙길
  for (let r = 0; r < 3; r++) {
    const y = FEET(r);
    const rd = g.createLinearGradient(0, y - 30, 0, y + 16); rd.addColorStop(0, '#b39a6a'); rd.addColorStop(1, '#9b8155');
    g.fillStyle = rd; g.beginPath(); g.moveTo(140, y - 26); g.lineTo(W, y - 34); g.lineTo(W, y + 18); g.lineTo(140, y + 14); g.closePath(); g.fill();
    for (let i = 0; i < 160; i++) { g.fillStyle = pick(['rgba(70,50,25,.25)', 'rgba(255,240,200,.25)']); g.fillRect(150 + Math.random() * 1130, y - 26 + Math.random() * 40, 4, 2); }
  }
  for (let i = 0; i < 70; i++) { const x = 600 + Math.random() * 680, y = 170 + Math.random() * 440; g.fillStyle = '#4a6a2a'; g.fillRect(x, y, 3, 9); g.fillRect(x + 5, y - 4, 3, 13); g.fillRect(x + 10, y, 3, 9); }
  // 성 (왼쪽)
  g.fillStyle = '#5a5650'; g.fillRect(0, 120, 150, 500);
  for (let r = 0; r < 25; r++) for (let x = (r % 2) * -20; x < 150; x += 40) { g.fillStyle = (x / 40 + r) % 3 ? '#8b8780' : '#7a766f'; g.fillRect(x + 2, 124 + r * 20, 36, 17); }
  for (let y = 124; y < 620; y += 44) { g.fillStyle = '#3e3a34'; g.fillRect(146, y, 26, 26); g.fillStyle = '#9a968e'; g.fillRect(149, y + 3, 20, 20); }
  g.fillStyle = '#2a2218'; for (let r = 0; r < 3; r++) { g.beginPath(); g.moveTo(96, FEET(r) + 14); g.lineTo(96, FEET(r) - 44); g.arc(122, FEET(r) - 44, 26, Math.PI, 0); g.lineTo(148, FEET(r) + 14); g.closePath(); g.fill(); }
  g.fillStyle = '#7a3b1e'; g.fillRect(0, 96, 160, 30); g.fillStyle = '#5a2a14'; for (let x = 0; x < 160; x += 20) g.fillRect(x, 96, 10, 30);
  // 아래 판자
  const wd = g.createLinearGradient(0, 616, 0, H); wd.addColorStop(0, '#4a3420'); wd.addColorStop(1, '#2a1c10'); g.fillStyle = wd; g.fillRect(0, 616, W, 104);
  g.fillStyle = '#c9a227'; g.fillRect(0, 616, W, 4);
  // 위 판자
  g.fillStyle = 'rgba(10,14,40,.85)'; g.fillRect(0, 0, W, 58); g.fillStyle = '#c9a227'; g.fillRect(0, 58, W, 3);
  return c;
}
function drawBattle() {
  if (!fieldBg) fieldBg = buildField();
  ctx.drawImage(fieldBg, 0, 0);
  // 성 위 깃발
  for (let k = 0; k < 2; k++) { const fx = 30 + k * 72; ctx.fillStyle = '#4a2a10'; ctx.fillRect(fx, 62, 5, 40); ctx.fillStyle = '#2e7d32'; ctx.beginPath(); ctx.moveTo(fx + 5, 63); ctx.lineTo(fx + 46 + Math.sin(B.t * 3 + k) * 4, 74); ctx.lineTo(fx + 5, 90); ctx.fill(); txt('劉', fx + 20, 76, HZ(16), '#fff', 'center', 0); }
  if (B.wallFlash > 0) { ctx.fillStyle = 'rgba(255,60,40,.28)'; ctx.fillRect(0, 120, 172, 500); }
  // 진형 자리
  const dr = B.drag;
  for (let i = 0; i < 12; i++) {
    const x = COL_X[cellCol(i)], y = FEET(cellRow(i));
    let fill = 'rgba(255,255,255,.10)', strokeC = 'rgba(255,255,255,.35)';
    if (dr && dr.moved) { const a = B.grid[dr.from], u = B.grid[i]; if (u && a && i !== dr.from && u.cls === a.cls && u.tier === a.tier && a.tier < 4) { fill = `rgba(255,213,74,${0.45 + 0.2 * Math.sin(B.t * 10)})`; strokeC = '#ffd54a'; } else if (cellAt(dr.x, dr.y) === i) { fill = 'rgba(127,227,255,.3)'; strokeC = '#7fe3ff'; } }
    ctx.fillStyle = fill; ctx.beginPath(); ctx.ellipse(x, y, 46, 15, 0, 0, 7); ctx.fill(); ctx.setLineDash([6, 5]); ctx.lineWidth = 2; ctx.strokeStyle = strokeC; ctx.stroke(); ctx.setLineDash([]);
  }
  // 사람들을 발 높이 순서로
  const list = [];
  B.grid.forEach((u, i) => { if (u && !(dr && dr.moved && dr.from === i)) list.push({ y: FEET(cellRow(i)) + 0.1, u, i }); });
  B.enemies.forEach(e => list.push({ y: eY(e), e }));
  B.dead.forEach(d => list.push({ y: eY(d.e) - 1, d }));
  list.sort((a, b) => a.y - b.y);
  for (const o of list) {
    if (o.u) drawUnit(o.u, o.i);
    else if (o.e) drawEnemy(o.e);
    else { const e = o.d.e, p = o.d.t / 0.9; ctx.save(); ctx.translate(e.x, eY(e)); ctx.rotate(p * 1.3); ctx.globalAlpha = 1 - p; drawPerson(0, 0, { kind: e.type, tier: 1, t: 0, act: 0, walk: false, face: -1, s: e.s }); ctx.restore(); }
  }
  // 화살·구슬
  for (const s of B.shots) {
    const p = Math.min(1, s.t / s.dur), tx = s.tg.x, ty = eY(s.tg) - 50;
    const arc = s.k === 'arrow' ? Math.min(110, Math.abs(tx - s.x0) * 0.18) : 30;
    const at = q => [lerp(s.x0, tx, q), lerp(s.y0, ty, q) - arc * 4 * q * (1 - q)];
    const [x, y] = at(p);
    if (s.k === 'arrow') {
      const [x2, y2] = at(Math.min(1, p + 0.03)), ang = Math.atan2(y2 - y, x2 - x);
      ctx.save(); ctx.translate(x, y); ctx.rotate(ang); ctx.fillStyle = s.gen ? '#ffd54a' : '#f3ead2'; ctx.fillRect(-18, -1.5, 22, 3); ctx.fillStyle = '#bbb'; ctx.beginPath(); ctx.moveTo(4, -4); ctx.lineTo(11, 0); ctx.lineTo(4, 4); ctx.fill(); ctx.fillStyle = '#c62828'; ctx.fillRect(-20, -3, 5, 6); ctx.restore();
    } else { ctx.fillStyle = 'rgba(209,166,255,.45)'; ctx.beginPath(); ctx.arc(x, y, 15, 0, 7); ctx.fill(); ctx.fillStyle = '#efe0ff'; ctx.beginPath(); ctx.arc(x, y, 7, 0, 7); ctx.fill(); }
  }
  // 효과
  for (const f of B.fx) {
    const p = f.t / f.max;
    if (f.k === 'p') { ctx.globalAlpha = 1 - p; ctx.fillStyle = f.col; ctx.fillRect(f.x + f.vx * f.t, f.y + f.vy * f.t + 400 * f.t * f.t, 5, 5); ctx.globalAlpha = 1; }
    else if (f.k === 'fire') {
      const y = FEET(f.lane); ctx.globalAlpha = Math.min(1, (1 - p) * 1.6);
      ctx.fillStyle = 'rgba(255,90,0,.22)'; ctx.fillRect(160, y - 90, W, 110);
      for (let i = 0; i < 60; i++) { const x = 180 + ((i * 53) % 1100), h = 40 + ((i * 37) % 60) * (1 - p * 0.4), w2 = Math.sin(B.t * 20 + i) * 3; ctx.fillStyle = i % 3 ? '#ff6d00' : '#ffd600'; ctx.beginPath(); ctx.moveTo(x - 12, y + 6); ctx.quadraticCurveTo(x + w2, y - h, x + 12, y + 6); ctx.fill(); }
      ctx.globalAlpha = 1;
    } else if (f.k === 'slash') { const y = FEET(f.lane) - 45; ctx.globalAlpha = 1 - p; ctx.fillStyle = '#bfefff'; ctx.fillRect(p * 900, y - 6, 600, 12); ctx.fillStyle = '#4fc3f7'; ctx.fillRect(p * 900 - 40, y - 16, 640, 4); ctx.globalAlpha = 1; }
    else if (f.k === 'burst') { ctx.globalAlpha = 1 - p; ctx.strokeStyle = '#d1a6ff'; ctx.lineWidth = 6; ctx.beginPath(); ctx.ellipse(f.x, f.y + 40, f.r * (0.4 + p * 0.6), f.r * 0.25 * (0.4 + p * 0.6), 0, 0, 7); ctx.stroke(); ctx.globalAlpha = 1; }
    else if (f.k === 'ring') { ctx.globalAlpha = 1 - p; ctx.strokeStyle = '#ff8a80'; ctx.lineWidth = 8; ctx.beginPath(); ctx.arc(f.x, f.y, 40 + p * 340, 0, 7); ctx.stroke(); ctx.globalAlpha = 1; }
  }
  for (const f of B.fx) if (f.k === 'txt') { const p = f.t / f.max; ctx.globalAlpha = Math.min(1, (1 - p) * 2); txt(String(f.s), f.x, f.y - p * 30, FT(f.size || 24, 1), f.col, 'center', 5); ctx.globalAlpha = 1; }

  // 위 정보줄
  txt(`${STAGES[B.st].name}`, 20, 29, FT(28, 1), '#7fe3ff', 'left', 0);
  txt(B.wave ? `제 ${B.wave} / ${WAVES} 파` : '준비', 110, 30, FT(22), '#fff', 'left', 0);
  txt(`糧 ${B.food}`, 520, 30, FT(36, 1), '#ffd54a', 'center', 5);
  if (B.synOn) txt('桃 도원결의 +30%', 740, 30, FT(20, 1), '#ffb3d9', 'center', 4);
  const pb = BTN.pause;
  ctx.fillStyle = '#2a3fae'; ctx.fillRect(pb.x, pb.y, pb.w, pb.h); ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.strokeRect(pb.x, pb.y, pb.w, pb.h);
  txt('Ⅱ', pb.x + 35, pb.y + 24, FT(26, 1), '#fff', 'center', 0);
  const boss = B.enemies.find(e => e.boss);
  if (boss) {
    ctx.fillStyle = '#000'; ctx.fillRect(880, 12, 300, 34); ctx.fillStyle = '#8e24aa'; ctx.fillRect(884, 16, 292 * Math.max(0, boss.hp / boss.max), 26);
    txt(`적장 ${boss.name}`, 1030, 30, FT(18, 1), '#fff', 'center', 4);
  }
  if (B.state === 'break' && B.wave > 0) txt(`다음 파까지 ${Math.ceil(B.breakT)}`, 860, 110, FT(28, 1), '#fff', 'center', 6);

  // 아래 판: 성벽 · 안내 · 단추
  const wr = B.wallHp / B.wallMax;
  txt('城', 34, 664, HZ(34), '#ddd', 'center', 4);
  ctx.fillStyle = '#000'; ctx.fillRect(60, 648, 300, 30); ctx.fillStyle = wr > 0.5 ? '#43a047' : wr > 0.25 ? '#f9a825' : '#e53935'; ctx.fillRect(63, 651, 294 * Math.max(0, wr), 24);
  txt(`성벽 ${Math.ceil(B.wallHp)} / ${B.wallMax}`, 210, 664, FT(18, 1), '#fff', 'center', 4);
  const cost = 20 + 5 * B.summons, can = B.food >= cost && B.grid.some(u => !u);
  const sb = BTN.summon, selling = dr && dr.moved;
  ctx.fillStyle = '#000'; ctx.fillRect(sb.x, sb.y + 6, sb.w, sb.h);
  ctx.fillStyle = selling ? (dr.overSell ? '#c62828' : '#8e2a22') : can ? '#b8860b' : '#3a3f55'; ctx.fillRect(sb.x, sb.y, sb.w, sb.h);
  ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.strokeRect(sb.x + 2, sb.y + 2, sb.w - 4, sb.h - 4);
  if (selling) { const u = B.grid[dr.from]; txt('여기로 끌면 방출', sb.x + sb.w / 2, sb.y + 30, FT(24, 1), '#fff', 'center', 4); txt(`糧 +${8 * Math.pow(2, u.tier - 1)}`, sb.x + sb.w / 2, sb.y + 62, FT(22, 1), '#ffe9a8', 'center', 4); }
  else { txt('召 소환', sb.x + sb.w / 2, sb.y + 32, FT(34, 1), '#fff', 'center', 5); txt(`糧 ${cost}`, sb.x + sb.w / 2, sb.y + 64, FT(22, 1), can ? '#fff3c4' : '#99a', 'center', 4); }
  const fb = BTN.fire, ready = B.fireCd <= 0;
  ctx.fillStyle = '#000'; ctx.fillRect(fb.x, fb.y + 6, fb.w, fb.h); ctx.fillStyle = ready ? '#c62828' : '#3a3f55'; ctx.fillRect(fb.x, fb.y, fb.w, fb.h);
  if (!ready) { ctx.fillStyle = '#c62828'; const h = fb.h * (1 - B.fireCd / B.fireMax); ctx.fillRect(fb.x, fb.y + fb.h - h, fb.w, h); }
  ctx.strokeStyle = '#fff'; ctx.strokeRect(fb.x + 2, fb.y + 2, fb.w - 4, fb.h - 4);
  txt('火', fb.x + fb.w / 2, fb.y + 32, HZ(36), '#fff', 'center', 4); txt(ready ? '화공' : Math.ceil(B.fireCd) + '초', fb.x + fb.w / 2, fb.y + 66, FT(18, 1), '#fff', 'center', 3);
  const xb = BTN.speed;
  ctx.fillStyle = '#000'; ctx.fillRect(xb.x, xb.y + 6, xb.w, xb.h); ctx.fillStyle = B.speed > 1 ? '#1d6b45' : '#2a3fae'; ctx.fillRect(xb.x, xb.y, xb.w, xb.h);
  ctx.strokeRect(xb.x + 2, xb.y + 2, xb.w - 4, xb.h - 4); txt(`×${B.speed}`, xb.x + xb.w / 2, xb.y + 34, FT(28, 1), '#fff', 'center', 4); txt('배속', xb.x + xb.w / 2, xb.y + 66, FT(16, 1), '#fff', 'center', 3);

  // 처음 하는 사람 안내 (아래 판 가운데)
  let hint = '';
  if (save.tut === 0 && B.state !== 'intro') hint = '▶ 소환을 눌러 병사를 부르세요';
  else if (save.tut === 1) { const pairs = CLS_KEYS.some(k => [1, 2, 3].some(t => B.grid.filter(u => u && u.cls === k && u.tier === t).length >= 2)); hint = pairs ? '같은 병사 둘을 끌어 겹치면 한 단계 올라가요' : '창병을 앞줄(오른쪽)에 두면 적을 막아요'; }
  else if (save.tut === 2) { if (B.tutT < 8) hint = '4단계가 되면 장수로 각성! 관우와 장비가 모이면…?'; else { save.tut = 3; persist(); } }
  if (hint) txt(hint, 610, 698, FT(20, 1), '#ffe9a8', 'center', 4);
  else txt('병사를 끌어 자리를 바꾸고, 같은 병사끼리 겹쳐 합치세요', 610, 698, FT(17), '#b9a98a', 'center', 0);

  if (dr && dr.moved) drawUnitAt(B.grid[dr.from], dr.x, dr.y + 40, 0.85);

  // 장수 각성 카드 · 큰 글씨
  for (const f of B.fx) {
    const p = f.t / f.max, a = Math.min(1, Math.min(f.t * 5, (1 - p) * 4));
    if (f.k === 'card') {
      const g = GEN[f.gen]; ctx.globalAlpha = a;
      const X = 340, Y = 150;
      ctx.fillStyle = '#000'; ctx.fillRect(X + 6, Y + 6, 600, 280); ctx.fillStyle = '#10207a'; ctx.fillRect(X, Y, 600, 280); ctx.strokeStyle = '#fff'; ctx.lineWidth = 4; ctx.strokeRect(X + 6, Y + 6, 588, 268);
      if (hasFace(f.gen)) drawFace(f.gen, X + 28, Y + 28, 150, 150); else { ctx.fillStyle = CLS[g.cls].color; ctx.fillRect(X + 28, Y + 28, 150, 150); txt(g.hz, X + 103, Y + 106, HZ(92), '#fff', 'center', 6); }
      ctx.strokeStyle = '#ffd54a'; ctx.lineWidth = 5; ctx.strokeRect(X + 28, Y + 28, 150, 150);
      txt(`${f.gen} 각성!`, X + 205, Y + 50, FT(38, 1), '#ffd54a', 'left', 5);
      [['무력', g.mu], ['지력', g.ji], ['통솔', g.tong], ['매력', g.mae]].forEach(([k, v], j) => {
        const y = Y + 98 + j * 26; txt(k, X + 205, y, FT(19, 1), '#7fe3ff', 'left', 0);
        ctx.fillStyle = '#0a1240'; ctx.fillRect(X + 265, y - 9, 260, 18); ctx.fillStyle = v >= 90 ? '#ffd54a' : '#4fc3f7'; ctx.fillRect(X + 265, y - 9, 260 * v / 100 * Math.min(1, f.t * 2), 18);
        txt(String(v), X + 555, y, FT(21, 1), '#fff', 'center', 3);
      });
      txt(`"${g.line}"`, X + 300, Y + 218, FT(23, 1), '#fff', 'center', 0);
      txt(f.first ? '새 장수 — 도감에 기록되었다' : g.skill, X + 300, Y + 252, FT(18), '#ffe9a8', 'center', 0);
      ctx.globalAlpha = 1;
    } else if (f.k === 'banner') {
      ctx.globalAlpha = a; ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.fillRect(0, 250, W, f.small ? 104 : 160);
      txt(f.text, W / 2, f.small ? 290 : 312, f.small ? FT(46, 1) : HZ(80), f.small ? '#fff' : '#ffd54a', 'center', 8);
      if (f.sub) txt(f.sub, W / 2, f.small ? 332 : 382, FT(24, 1), '#ffe9a8', 'center', 5);
      ctx.globalAlpha = 1;
    }
  }
}
function drawUnitAt(u, x, y, alpha = 1, i = -1) {
  const isGen = u.tier === 4;
  const s = [0.82, 0.9, 0.98, 1.08][u.tier - 1] * (1 + u.bump * 0.12);
  const rest = u.restT > 0;
  drawPerson(x, y, { kind: u.cls, tier: u.tier, gen: u.gen, t: u.anim, act: u.act, walk: u.mode !== 'idle', flash: u.flash, face: 1, s, alpha: rest ? 0.4 : alpha });
  const top = y - (u.cls === 'horse' ? 140 : 108) * s;
  if (isGen && u.gen) {
    // 장수 초상 휘장
    ctx.save(); ctx.beginPath(); ctx.arc(x - 30, top + 4, 22, 0, 7); ctx.closePath();
    if (hasFace(u.gen)) { ctx.save(); ctx.clip(); drawFace(u.gen, x - 52, top - 18, 44, 44); ctx.restore(); }
    else { ctx.fillStyle = CLS[u.cls].color; ctx.fill(); txt(GEN[u.gen].hz, x - 30, top + 5, HZ(22), '#fff', 'center', 0); }
    ctx.lineWidth = 4; ctx.strokeStyle = '#ffd54a'; ctx.beginPath(); ctx.arc(x - 30, top + 4, 22, 0, 7); ctx.stroke(); ctx.restore();
    txt(u.gen, x + 6, top + 4, FT(17, 1), '#ffd54a', 'left', 4);
  } else {
    for (let k = 0; k < u.tier; k++) { ctx.fillStyle = '#000'; ctx.fillRect(x - 22 + k * 13, top - 1, 11, 11); ctx.fillStyle = isGen ? '#fff' : '#ffd54a'; ctx.fillRect(x - 21 + k * 13, top, 9, 9); }
  }
  if (i >= 0 && B.aura[i] > 1.001 && !u.gen) txt('▲', x + 34, top + 4, FT(14, 1), '#7fe3ff', 'center', 3);
  if (rest) txt(`퇴각 ${Math.ceil(u.restT)}`, x, y - 50, FT(18, 1), '#ffb3b3', 'center', 4);
  else if (u.hp < u.maxHp - 0.5) { ctx.fillStyle = '#000'; ctx.fillRect(x - 26, y + 10, 52, 7); ctx.fillStyle = '#43a047'; ctx.fillRect(x - 25, y + 11, 50 * u.hp / u.maxHp, 5); }
}
function drawUnit(u, i) { drawUnitAt(u, ux(u, i), FEET(cellRow(i)), 1, i); }
function drawEnemy(e) {
  const y = eY(e);
  drawPerson(e.x, y, { kind: e.type, tier: 1, t: e.anim, act: e.fighting ? Math.max(0, Math.sin(e.anim * 6)) : 0, walk: !e.fighting && e.stunT <= 0, flash: e.flash, face: -1, s: e.s });
  if (e.slowT > 0) { ctx.fillStyle = 'rgba(160,120,255,.35)'; ctx.beginPath(); ctx.ellipse(e.x, y, 26 * e.s, 8, 0, 0, 7); ctx.fill(); }
  if (e.stunT > 0) txt('★', e.x, y - 112 * e.s, FT(20), '#ffd54a', 'center', 3);
  if (e.burnT > 0) { ctx.fillStyle = `rgba(255,${100 + Math.random() * 80 | 0},0,.85)`; ctx.beginPath(); ctx.ellipse(e.x + rnd(-6, 6), y - 50 * e.s, 6, 12, 0, 0, 7); ctx.fill(); }
  if (e.boss) txt(e.name, e.x, y - 150, FT(20, 1), '#ffd54a', 'center', 4);
  else if (e.hp < e.max) { ctx.fillStyle = '#000'; ctx.fillRect(e.x - 22, y - 104 * e.s, 44, 7); ctx.fillStyle = '#e53935'; ctx.fillRect(e.x - 21, y - 103 * e.s, 42 * e.hp / e.max, 5); }
}

// ───────────────────────── 입력 ─────────────────────────
let down = null;
function unitAt(p) {
  let i = cellAt(p.x, p.y);
  if (i >= 0 && B.grid[i]) return i;
  for (let k = 0; k < 12; k++) { const u = B.grid[k]; if (u && Math.abs(p.x - COL_X[k % 4]) < 50 && p.y < FEET(cellRow(k)) + 15 && p.y > FEET(cellRow(k)) - 120) return k; }
  return -1;
}
cvs.addEventListener('pointerdown', e => {
  const p = toLogical(e); down = p; try { cvs.setPointerCapture(e.pointerId); } catch (err) {}
  if (scene !== 'battle' || modals || !B || B.state === 'over') return;
  const i = unitAt(p);
  if (i >= 0 && !(B.grid[i].restT > 0)) B.drag = { from: i, x: p.x, y: p.y, sx: p.x, sy: p.y, moved: false, overSell: false };
});
cvs.addEventListener('pointermove', e => {
  if (!B || !B.drag) return;
  const p = toLogical(e), d = B.drag; d.x = p.x; d.y = p.y;
  if (Math.hypot(p.x - d.sx, p.y - d.sy) > 12) d.moved = true;
  d.overSell = inR(BTN.summon, p.x, p.y);
});
function endPointer(e, cancel) {
  ensureAudio();
  const p = toLogical(e);
  if (scene === 'map' && down && !cancel && Math.hypot(p.x - down.x, p.y - down.y) < 20) mapTap(p.x, p.y);
  if (scene === 'battle' && B && !modals) {
    const d = B.drag; B.drag = null;
    if (d && d.moved && !cancel) {
      if (inR(BTN.summon, p.x, p.y)) sellUnit(d.from);
      else { const t = cellAt(p.x, p.y); if (t >= 0) dropUnit(d.from, t); }
    } else if (d && !cancel) {
      const u = B.grid[d.from];
      if (u && u.gen) B.fx.push({ k: 'card', gen: u.gen, first: false, t: 0.3, max: 2.4 });
      else if (u) B.fx.push({ k: 'txt', x: COL_X[d.from % 4] + 40, y: FEET(cellRow(d.from)) - 130, s: `${u.tier < 4 ? CLS[u.cls].name[u.tier - 1] : '친위대'} — ${CLS_ROLE[u.cls]}`, col: '#fff', t: 0, max: 1.4, size: 19 });
    } else if (down && !cancel && B.state !== 'over') {
      if (inR(BTN.summon, p.x, p.y)) summon();
      else if (inR(BTN.fire, p.x, p.y)) fire();
      else if (inR(BTN.speed, p.x, p.y)) B.speed = B.speed === 1 ? 2 : 1;
      else if (inR(BTN.pause, p.x, p.y)) openPause();
    }
  } else if (B) B.drag = null;
  down = null;
}
cvs.addEventListener('pointerup', e => endPointer(e, false));
cvs.addEventListener('pointercancel', e => endPointer(e, true));

// ───────────────────────── 돌리기 ─────────────────────────
let last = performance.now();
function frame(now) {
  const rdt = Math.min(0.05, (now - last) / 1000); last = now;
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = '#05081c'; ctx.fillRect(0, 0, cvs.width, cvs.height);
  if (ROT) ctx.setTransform(0, DPR, -DPR, 0, DPR * VW, 0); else ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  ctx.transform(S, 0, 0, S, OX, OY);
  ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, H); ctx.clip();
  if (scene === 'map') drawMap(rdt);
  else if (scene === 'battle' && B) {
    if (!modals) { for (let k = 0; k < B.speed; k++) update(rdt); }
    drawBattle();
  }
  ctx.restore();
  requestAnimationFrame(frame);
}
window.G = { get B() { return B; }, get save() { return save; }, set save(v) { save = v; }, startBattle, goMap, goTitle, update, summon, dropUnit, fire, STAGES, persist, mkUnit, recalc, awaken, drawBattle };

(document.fonts && document.fonts.load ? Promise.all([document.fonts.load(FT(20)), document.fonts.load(FT(20, 1))]).catch(() => {}) : Promise.resolve())
  .then(() => { goTitle(); requestAnimationFrame(frame); });
})();
