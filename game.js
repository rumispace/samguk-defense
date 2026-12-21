'use strict';
// 천하수성 — 삼국지 합치기 디펜스 (시제품 v0.1)
// 모든 그림은 720×1280 논리 좌표로 그리고 화면에 맞게 줄이거나 늘린다.
(() => {
const W = 720, H = 1280;
const cvs = document.getElementById('c'), ctx = cvs.getContext('2d');
const ui = document.getElementById('ui');
let S = 1, OX = 0, OY = 0, DPR = 1;

const FT = (px, b) => `${b ? '700 ' : ''}${px}px Galmuri11, "Apple SD Gothic Neo", sans-serif`;
const HZ = px => `700 ${px}px "Apple SD Gothic Neo", "Hiragino Mincho ProN", "Noto Serif CJK KR", serif`;
const rnd = (a, b) => a + Math.random() * (b - a);
const pick = a => a[Math.floor(Math.random() * a.length)];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
// 받침에 맞춰 조사 붙이기: J('관우','이','가') → 관우가
const J = (w, a, b) => { const c = String(w).charCodeAt(String(w).length - 1) - 0xAC00; return w + (c >= 0 && c < 11172 && c % 28 ? a : b); };

// ───────────────────────── 자료 ─────────────────────────
const CLS = {
  bow:   { hz: '弓', name: ['궁수', '노궁수', '연노병'], gen: '황충',   color: '#2f7d32', dmg: [10, 24, 55, 125],  cd: 0.8,  minY: 0 },
  spear: { hz: '槍', name: ['창병', '장창병', '극병'],   gen: '장비',   color: '#b23a2e', dmg: [28, 66, 150, 340], cd: 1.15, minY: 540 },
  horse: { hz: '騎', name: ['기병', '경기병', '철기'],   gen: '관우',   color: '#2b5fa8', dmg: [15, 36, 82, 185],  cd: 1.3,  minY: 300, splash: 70 },
  strat: { hz: '策', name: ['책사', '모사', '군사'],     gen: '제갈량', color: '#6b3fa0', dmg: [6, 14, 32, 72],    cd: 1.0,  minY: 0, slow: [0.25, 0.32, 0.4, 0.5] },
};
const CLS_KEYS = Object.keys(CLS);
const CLS_LABEL = { bow: '궁병', spear: '창병', horse: '기병', strat: '책사' };

// 능력치는 이 게임이 직접 정한 값
const GEN = {
  관우:   { hz: '關', mu: 96, ji: 74,  tong: 94, mae: 92, cls: 'horse', skill: '청룡언월도 — 6초마다 가로 베기 3배', line: '청룡언월도를 받아라!' },
  장비:   { hz: '張', mu: 98, ji: 30,  tong: 82, mae: 45, cls: 'spear', skill: '호통 — 7초마다 성벽 앞 적 기절', line: '연인 장익덕이 여기 있다!' },
  황충:   { hz: '黃', mu: 92, ji: 60,  tong: 80, mae: 70, cls: 'bow',   skill: '백발백중 — 4발마다 3배', line: '늙었다고 얕보지 마라!' },
  제갈량: { hz: '亮', mu: 30, ji: 100, tong: 94, mae: 92, cls: 'strat', skill: '화공 대기 40%↓ · 위력 2배', line: '동남풍이 불어오는구나.' },
  주창:   { hz: '周', mu: 82, ji: 40,  tong: 60, mae: 55, recruit: true, skill: '등용 효과: 관우 공격 +25%' },
  요화:   { hz: '廖', mu: 74, ji: 62,  tong: 70, mae: 60, recruit: true, skill: '등용 효과: 성벽 +15% · 시작 군량 +30' },
};

// 장수·적장 초상 (art/gen_*.webp). HAVE 에 있는 것만 불러오고, 없으면 한자 칸으로 대신한다.
// x·y = 얼굴 가운데(그림 비율), s = 얼굴 칸 폭이 그림 폭에서 차지하는 비율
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
// 글상자용: 얼굴 칸 div (초상이 없으면 색 칸 + 한자)
function faceBox(n, W, H, col, hz, extra = '') {
  const p = PORTRAIT[n];
  if (p && HAVE.includes(p.f)) {
    const bw = W / p.s, bh = bw * 4 / 3, px = -(p.x * bw - W / 2), py = clamp(-(p.y * bh - H / 2), H - bh, 0);
    return `<div class="ic face" style="width:${W}px;height:${H}px;background:#000 url(art/gen_${p.f}.webp) ${px}px ${py}px / ${bw}px ${bh}px no-repeat;${extra}"></div>`;
  }
  return `<div class="ic face" style="width:${W}px;height:${H}px;background:${col};font-size:${Math.round(H * 0.5)}px;${extra}">${hz}</div>`;
}

const STAGES = [
  { name: '탁군', hz: '涿郡', x: 385, y: 245, boss: '정원지', bmu: 68, bline: '이 정원지가 상대해 주마!',
    story: ['때는 중평 원년(184년).', '장각이 일으킨 황건적이 천하를 어지럽히니, 머리에 누런 두건을 두른 무리가 들끓는다.', '탁군의 유비는 의병을 모아 고을을 지키기로 한다.'] },
  { name: '청주', hz: '靑州', x: 580, y: 545, boss: '주창', bmu: 82, bline: '황건의 주창이다! 덤벼라!', recruit: '주창',
    rline: '장군의 위엄에 감복했소. 이 주창, 평생 칼을 받들어 따르겠소!',
    story: ['청주성이 황건적에게 겹겹이 포위되었다.', '태수 공경이 구원을 청하는 글을 보내왔다.'] },
  { name: '영천', hz: '潁川', x: 220, y: 905, boss: '파재', bmu: 70, bline: '영천 땅은 내 것이다!',
    story: ['영천에서 관군과 황건 장수 파재가 맞서고 있다.', '의병을 이끌고 영천으로 달려간다.'] },
  { name: '광종', hz: '廣宗', x: 335, y: 660, boss: '장량', bmu: 74, bline: '인공장군 장량이 왔다!', recruit: '요화',
    rline: '황건에 몸담았던 요화, 이제 의로운 길을 걷고자 하오.',
    story: ['광종에서 황건 본대가 몰려온다.', '장각의 아우 장량이 대군을 이끌고 성을 노린다.'] },
  { name: '거록', hz: '鉅鹿', x: 285, y: 455, boss: '장각', bmu: 60, tellAcc: 0.55, bline: '창천은 이미 죽었다! 황천이 일어서리라!',
    story: ['마침내 황건의 근거지, 거록.', '대현량사 장각과의 마지막 결전이다.'] },
];

const EN = {
  foot:  { hp: 1,   spd: 42, rew: 3, dps: 3,  r: 20, col: '#8d6e3f' },
  pike:  { hp: 2.5, spd: 30, rew: 6, dps: 5,  r: 24, col: '#5d4030' },
  rider: { hp: 1.2, spd: 80, rew: 5, dps: 4,  r: 22, col: '#a0522d' },
  boss:  { hp: 28,  spd: 16, rew: 0, dps: 10, r: 46, col: '#5b2a86' },
};
const WAVES = 10, WALL_Y = 730, GRID_Y = 790, CELL_W = 132, CELL_H = 110, GRID_X = 30;
const baseHp = (s, w) => 36 * Math.pow(1.3, s) * Math.pow(1.17, Math.max(1, w) - 1);

const UPS = [
  { k: 'bow',   name: '궁병 훈련', hz: '弓', col: '#2f7d32', what: '공격', eff: l => `+${l * 12}%` },
  { k: 'spear', name: '창병 훈련', hz: '槍', col: '#b23a2e', what: '공격', eff: l => `+${l * 12}%` },
  { k: 'horse', name: '기병 훈련', hz: '騎', col: '#2b5fa8', what: '공격', eff: l => `+${l * 12}%` },
  { k: 'strat', name: '책사 수련', hz: '策', col: '#6b3fa0', what: '공격', eff: l => `+${l * 12}%` },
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

// ───────────────────────── 소리 (네모파 레트로) ─────────────────────────
let AC = null, lastHit = 0;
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
const SFX = {
  summon: () => { tone(523, 0.07); tone(784, 0.1, 'square', 0.05, 0.07); },
  merge:  () => { tone(392, 0.07); tone(523, 0.07, 'square', 0.05, 0.07); tone(659, 0.12, 'square', 0.05, 0.14); },
  gen:    () => { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.16, 'square', 0.06, i * 0.11)); },
  hit:    () => { const n = performance.now(); if (n - lastHit < 70) return; lastHit = n; tone(220, 0.04, 'square', 0.02, 0, 110); },
  kill:   () => tone(160, 0.08, 'triangle', 0.05, 0, 60),
  fire:   () => { tone(120, 0.5, 'sawtooth', 0.06, 0, 40); tone(300, 0.4, 'square', 0.03, 0.05, 80); },
  wall:   () => tone(90, 0.12, 'triangle', 0.06),
  no:     () => tone(140, 0.15, 'square', 0.04),
  win:    () => { [523, 523, 523, 698, 880].forEach((f, i) => tone(f, i === 4 ? 0.4 : 0.12, 'square', 0.06, i * 0.13)); },
  lose:   () => { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.22, 'square', 0.05, i * 0.2)); },
  syn:    () => { [392, 523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, 0.18, 'square', 0.06, i * 0.09)); },
  clash:  () => { tone(800, 0.06, 'square', 0.05, 0, 200); tone(1200, 0.08, 'triangle', 0.04, 0.03); },
};

// ───────────────────────── 화면 크기 ─────────────────────────
function resize() {
  DPR = Math.min(window.devicePixelRatio || 1, 2);
  const vw = innerWidth, vh = innerHeight;
  S = Math.min(vw / W, vh / H); OX = (vw - W * S) / 2; OY = (vh - H * S) / 2;
  cvs.width = Math.round(vw * DPR); cvs.height = Math.round(vh * DPR);
  ui.style.transform = `translate(${OX}px,${OY}px) scale(${S})`;
}
addEventListener('resize', resize); resize();

// ───────────────────────── 글상자 ─────────────────────────
let modals = 0;
function el(html, cls) { const d = document.createElement('div'); if (cls) d.className = cls; d.innerHTML = html; return d; }
function modal(html, { top = 260, wide = false } = {}) {
  const wrap = el('', ''); wrap.style.cssText = 'position:absolute;inset:0';
  wrap.appendChild(el('', 'dim'));
  const w = el(html, 'win'); w.style.left = wide ? '30px' : '50px'; w.style.right = wide ? '30px' : '50px'; w.style.top = top + 'px';
  wrap.appendChild(w); ui.appendChild(wrap); modals++;
  wrap.close = () => { if (wrap.parentNode) { wrap.remove(); modals--; } };
  wrap.win = w;
  return wrap;
}
function on(root, sel, fn) { root.querySelectorAll(sel).forEach(b => b.addEventListener('click', e => { ensureAudio(); fn(e, b); })); }
function toast(t, col) { const d = el(t, 'toast'); if (col) d.style.color = col; ui.appendChild(d); setTimeout(() => d.remove(), 2300); }
// 광고 자리: 시제품에선 3초 기다리면 보상
function showAd(cb) {
  const d = el('<div>광고 자리 (시제품)</div><div class="n">3</div><div style="font-size:24px;color:#8a8">앱 출시 때 보상형 광고가 들어갈 자리예요</div>', '');
  d.id = 'adwall'; ui.appendChild(d); modals++;
  let n = 3; const iv = setInterval(() => { n--; d.querySelector('.n').textContent = n; if (n <= 0) { clearInterval(iv); d.remove(); modals--; cb(); } }, 800);
}

// ───────────────────────── 장면 ─────────────────────────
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
    <div class="logo"><div class="hanja">天下守城</div><div class="name">천하수성</div><div class="sub">삼국지 합치기 디펜스</div></div>
    <div class="who" id="who"></div>
    <div class="lords">${LORDS.map((l, i) => `<div class="lord ${l.open ? '' : 'lock'}" data-i="${i}" style="--c:${l.col}">
      <div class="pic"><img src="art/lord_${l.k}.webp" alt=""></div>
      <div class="nm"><span class="land">${l.land}</span>${l.name}</div>${l.open ? '' : '<div class="lk">🔒 준비 중</div>'}</div>`).join('')}</div>
    <div class="scen">시나리오 1 · 184년 「황건적의 난」</div>
    <div class="go"><button class="btn gold" id="go"></button></div>
    <div class="ver">시제품 v0.2 · ${window.APP_VER || ''}</div>`, '');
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
  const top = el(`<div>184 황건적의 난 · 군주 <b style="color:#7fe3ff">유비</b></div><div class="gong">功 <span id="gongN">${save.gong}</span></div><button class="btn small" id="cfg" style="width:70px;margin:0">⚙</button>`, '');
  top.id = 'maptop'; ui.appendChild(top);
  const bot = el(`<button class="btn" id="camp">軍 군영</button><button class="btn" id="book">冊 도감</button><button class="btn ad0" id="farm">田 둔전<span class="badge" id="farmN" hidden></span></button>`, '');
  bot.id = 'mapbot'; ui.appendChild(bot);
  refreshMapUI();
  on(top, '#cfg', openSettings);
  on(bot, '#camp', openCamp);
  on(bot, '#book', openBook);
  on(bot, '#farm', openFarm);
  if (nextStage() >= STAGES.length && !save.allDone) { save.allDone = 1; persist(); setTimeout(allClear, 400); }
}
function refreshMapUI() {
  const g = document.getElementById('gongN'); if (g) g.textContent = save.gong;
  const f = document.getElementById('farmN'); if (f) { const a = harvestAmount(); f.hidden = a < 1; f.textContent = '+' + a; }
}
function allClear() {
  const m = modal(`<h2>황건적의 난 평정!</h2><p>다섯 성을 모두 지켜 냈다. 유비의 이름이 천하에 알려지기 시작한다.</p>
    <p style="color:#ffe9a8">다음 시나리오 「190 반동탁연합」 — 호로관의 여포가 기다린다. (준비 중)</p>
    <p style="font-size:22px;color:#9fb4ff">점령한 성에 다시 출진해 공적을 모을 수 있어요.</p><button class="btn gold" id="ok">확인</button>`);
  on(m, '#ok', () => m.close());
}
function openStage(i) {
  const st = STAGES[i], done = save.conquered[i];
  const rec = st.recruit && !save.recruited[st.recruit] ? `<p>등용 가능: <span class="who">${st.recruit}</span></p>` : '';
  const m = modal(`<h2>${st.name} <span style="font-family:serif">${st.hz}</span></h2>
    <p>적장: <span class="who">${st.boss}</span> (무력 ${st.bmu}) · ${WAVES}파</p>${rec}
    <p>보상: 공적 +${30 * (i + 1) * (done ? 1 : 2)} ${done ? '' : '(첫 점령 2배)'}</p>
    <p style="color:#ffe9a8">${done ? '✔ 점령한 성 — 다시 지켜 공적을 모을 수 있다' : '황건적이 성을 노리고 있다'}</p>
    <div class="row"><button class="btn" id="x">닫기</button><button class="btn gold" id="go">출진</button></div>`, { top: 330 });
  on(m, '#x', () => m.close());
  on(m, '#go', () => { m.close(); startBattle(i); });
}
function openSettings() {
  const m = modal(`<h2>설정</h2><button class="btn" id="snd">소리 ${save.sound ? '끄기' : '켜기'}</button>
    <button class="btn" id="ttl">제목 화면</button><button class="btn red" id="reset">처음부터 새로 하기</button>
    <button class="btn" id="x">닫기</button><p style="font-size:20px;color:#9fb4ff;margin-top:16px">진행은 이 기기 브라우저에 저장돼요.</p>`, { top: 300 });
  on(m, '#snd', (e, b) => { save.sound = save.sound ? 0 : 1; persist(); b.textContent = `소리 ${save.sound ? '끄기' : '켜기'}`; });
  on(m, '#ttl', () => { m.close(); goTitle(); });
  on(m, '#reset', () => {
    const c = modal(`<h2>정말 지울까요?</h2><p>점령·공적·강화·등용이 모두 사라져요.</p><div class="row"><button class="btn" id="n">아니오</button><button class="btn red" id="y">지우기</button></div>`, { top: 420 });
    on(c, '#n', () => c.close());
    on(c, '#y', () => { save = DEF(); persist(); c.close(); m.close(); goTitle(); });
  });
  on(m, '#x', () => m.close());
}
function openCamp() {
  const m = modal(`<h2>軍 군영 — 공적으로 강화</h2><div class="list" id="ul"></div><button class="btn" id="x">닫기</button>`, { top: 120, wide: true });
  const draw = () => {
    m.querySelector('#ul').innerHTML = UPS.map(u => {
      const l = save.up[u.k], c = upCost(l);
      return `<div class="item"><div class="ic" style="background:${u.col}">${u.hz}</div><div class="tx"><b>${u.name}</b> Lv.${l}<br>${u.what} ${u.eff(l)} → <span style="color:#9f9">${u.eff(l + 1)}</span></div>
        <button class="btn ${save.gong >= c ? 'gold' : 'off'}" data-k="${u.k}">功 ${c}</button></div>`;
    }).join('') + `<p style="font-size:21px;color:#9fb4ff;margin-top:12px">공적: ${save.gong} · 점령했던 성을 다시 지키거나 둔전에서 모을 수 있어요.</p>`;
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
    return `<div class="item">${faceBox(n, 84, 84, col, g.hz)}<div class="tx"><b>${n}</b> ${g.recruit ? '(등용)' : '· ' + CLS_LABEL[g.cls] + ' 장수'}${statsHtml(g)}<span style="font-size:20px;color:#ffe9a8">${g.skill}</span></div></div>`;
  }).join('');
  const syn = `<div class="item"><div class="ic" style="background:${save.syn.도원결의 ? '#1d6b45' : '#333'}">桃</div><div class="tx"><b>${save.syn.도원결의 ? '도원결의' : '???'}</b><br>${save.syn.도원결의 ? '관우·장비가 함께 서면 전 병사 공격 +30%' : '복숭아꽃 아래 맹세한 형제들이 모이면…'}</div></div>
    <div class="item"><div class="ic" style="background:#333">虎</div><div class="tx"><b>???</b> <small>(다음 단계)</small><br>다섯 호랑이 장수가 모이면…</div></div>`;
  const m = modal(`<h2>冊 장수 도감</h2><div class="list">${gens}<h2 style="margin-top:18px">인연</h2>${syn}</div><button class="btn" id="x">닫기</button>`, { top: 100, wide: true });
  on(m, '#x', () => m.close());
}
function openFarm() {
  const a = harvestAmount(), rate = 6 + 2 * save.conquered.reduce((x, y) => x + y, 0);
  const m = modal(`<h2>田 둔전</h2><p>병사들이 농사를 지어 공적을 모은다.<br>한 시간에 <b style="color:#ffd54a">${rate}</b> · 최대 8시간치까지 쌓인다.</p>
    <p style="font-size:34px;color:#ffd54a">수확: 功 +${a}</p>
    ${a >= 1 ? `<button class="btn ad" id="ad">광고 보고 2배 받기 (+${a * 2})</button><button class="btn gold" id="get">받기</button>` : '<p style="color:#9fb4ff">아직 수확할 것이 없어요. 성을 점령할수록 빨리 쌓여요.</p>'}
    <button class="btn" id="x">닫기</button>`, { top: 300 });
  const take = mult => { save.gong += a * mult; save.harvestAt = Date.now(); persist(); m.close(); toast(`공적 +${a * mult}`); SFX.merge(); refreshMapUI(); };
  on(m, '#get', () => take(1));
  on(m, '#ad', () => { m.close(); showAd(() => { save.gong += a * 2; save.harvestAt = Date.now(); persist(); toast(`공적 +${a * 2}`); SFX.win(); refreshMapUI(); }); });
  on(m, '#x', () => m.close());
}

// 지도 그림 (한 번 그려 두고 재사용)
let mapBg = null;
function buildMapBg() {
  const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
  g.fillStyle = '#d8c393'; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 900; i++) { g.fillStyle = Math.random() < 0.5 ? 'rgba(120,90,40,.10)' : 'rgba(255,255,255,.10)'; g.fillRect(Math.random() * W | 0, Math.random() * H | 0, 4, 4); }
  // 바다(동쪽)
  g.fillStyle = '#3d6fb0'; g.beginPath(); g.moveTo(W, 96); g.lineTo(640, 150); g.lineTo(560, 330); g.lineTo(680, 420); g.lineTo(700, 640); g.lineTo(650, 760); g.lineTo(690, 1000); g.lineTo(W, 1060); g.closePath(); g.fill();
  g.strokeStyle = '#a8c8ef'; g.lineWidth = 3; g.setLineDash([10, 10]); g.stroke(); g.setLineDash([]);
  g.fillStyle = '#cfe2f7'; g.font = FT(26, 1); g.fillText('발해', 640, 260);
  // 황하
  g.strokeStyle = '#4f86c6'; g.lineWidth = 16; g.lineCap = 'round'; g.beginPath(); g.moveTo(0, 820); g.bezierCurveTo(160, 700, 300, 800, 420, 760); g.bezierCurveTo(520, 730, 560, 650, 660, 640); g.stroke();
  g.strokeStyle = '#7fb0e6'; g.lineWidth = 5; g.stroke();
  g.fillStyle = '#2d5d96'; g.font = FT(24, 1); g.fillText('황하', 90, 770);
  // 산
  const mt = (x, y, s) => { g.fillStyle = '#8a7650'; g.beginPath(); g.moveTo(x - s, y); g.lineTo(x, y - s * 1.1); g.lineTo(x + s, y); g.fill(); g.fillStyle = '#efe6cf'; g.beginPath(); g.moveTo(x - s * 0.3, y - s * 0.77); g.lineTo(x, y - s * 1.1); g.lineTo(x + s * 0.3, y - s * 0.77); g.fill(); };
  [[90, 300, 40], [140, 330, 30], [60, 520, 36], [520, 1000, 34], [470, 1040, 26], [120, 1080, 40], [560, 220, 28]].forEach(a => mt(...a));
  // 길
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
    const won = save.conquered[i], avail = i <= nx;
    if (i === nx) { const p = (mapT % 1.6) / 1.6; ctx.strokeStyle = `rgba(255,213,74,${1 - p})`; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(s.x, s.y, 46 + p * 40, 0, 7); ctx.stroke(); }
    // 성 모양
    ctx.fillStyle = '#000'; ctx.fillRect(s.x - 44, s.y - 30, 88, 66);
    ctx.fillStyle = won ? '#2e7d32' : avail ? '#c9a21a' : '#7a6a4a';
    ctx.fillRect(s.x - 40, s.y - 26, 80, 58);
    for (let k = 0; k < 4; k++) { ctx.fillStyle = '#000'; ctx.fillRect(s.x - 44 + k * 26, s.y - 42, 16, 14); ctx.fillStyle = won ? '#2e7d32' : avail ? '#c9a21a' : '#7a6a4a'; ctx.fillRect(s.x - 41 + k * 26, s.y - 39, 10, 10); }
    ctx.fillStyle = '#fff'; ctx.font = HZ(36); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(won ? '劉' : '黃', s.x, s.y + 3);
    ctx.font = FT(28, 1); ctx.lineWidth = 6; ctx.strokeStyle = '#000'; ctx.strokeText(s.name, s.x, s.y + 62); ctx.fillStyle = won ? '#c8ffc8' : '#fff'; ctx.fillText(s.name, s.x, s.y + 62);
    if (!avail) { ctx.font = FT(22); ctx.fillText('🔒', s.x + 44, s.y - 40); }
  });
  ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  // 안내
  ctx.font = FT(24, 1); ctx.fillStyle = 'rgba(0,0,0,.55)'; ctx.fillRect(0, 1060, W, 52); ctx.fillStyle = '#ffe9a8'; ctx.textAlign = 'center';
  ctx.fillText(nx < STAGES.length ? `▶ ${STAGES[nx].name} 성을 눌러 출진하세요` : '황건적의 난 평정! 성을 눌러 다시 출진', W / 2, 1094); ctx.textAlign = 'left';
  if ((mapT % 5) < dt) refreshMapUI();
}
function mapTap(x, y) {
  if (modals) return;
  const nx = nextStage();
  STAGES.forEach((s, i) => {
    if (Math.hypot(x - s.x, y - s.y) < 70) {
      if (i <= nx) openStage(i); else { SFX.no(); toast('앞의 성부터 점령하세요'); }
    }
  });
}

// ───────────────────────── 전투 ─────────────────────────
let B = null;
function cellRect(i) { const c = i % 5, r = (i / 5) | 0; return { x: GRID_X + c * CELL_W, y: GRID_Y + r * CELL_H, w: CELL_W, h: CELL_H }; }
function cellAt(x, y) { if (x < GRID_X || x >= GRID_X + 5 * CELL_W || y < GRID_Y || y >= GRID_Y + 3 * CELL_H) return -1; return ((y - GRID_Y) / CELL_H | 0) * 5 + ((x - GRID_X) / CELL_W | 0); }
const BTN = { summon: { x: 30, y: 1140, w: 380, h: 116 }, fire: { x: 426, y: 1140, w: 150, h: 116 }, speed: { x: 590, y: 1140, w: 100, h: 116 }, pause: { x: 626, y: 14, w: 80, h: 64 } };
const inR = (r, x, y) => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;

function startBattle(si) {
  clearUI(); scene = 'battle'; window.IN_BATTLE = true; save.plays++; persist();
  const wallMax = Math.round(100 * (1 + 0.1 * save.up.wall) * (save.recruited.요화 ? 1.15 : 1));
  B = { st: si, wave: 0, food: 100 + 40 * si + 20 * save.up.food + (save.recruited.요화 ? 30 : 0), summons: 0, wallHp: wallMax, wallMax,
    grid: Array(15).fill(null), enemies: [], shots: [], fx: [], spawnQ: [], spawnT: 0, spawnGap: 1, state: 'intro', breakT: 0,
    speed: 1, fireCd: 8, fireMax: 35, revived: false, duelAsked: false, synOn: false, synShown: false, aura: Array(15).fill(1),
    maeMul: 1, fireMul: 1, liang: false, kills: 0, cleared: 0, drag: null, wallFlash: 0, t: 0, tutT: 0 };
  recalc();
  const st = STAGES[si];
  const begin = () => { B.state = 'break'; B.breakT = 1.2; };
  if (!save.story[si]) {
    save.story[si] = 1; persist();
    let k = 0;
    const m = modal(`<p class="who">— ${st.name} —</p><p id="sl"></p><button class="btn gold" id="nx">다음 ▶</button>`, { top: 380 });
    const show = () => { m.querySelector('#sl').textContent = st.story[k]; m.querySelector('#nx').textContent = k < st.story.length - 1 ? '다음 ▶' : '출진!'; };
    show();
    on(m, '#nx', () => { k++; if (k < st.story.length) show(); else { m.close(); begin(); } });
  } else begin();
}

function mkUnit(cls, tier) { return { cls, tier, gen: null, t: rnd(0, 0.4), shots: 0, specT: 3, off: 0, bump: 0 }; }
function genOn(name) { return B.grid.some(u => u && u.gen === name); }
function recalc() {
  B.aura = Array(15).fill(1); let mae = 0, ji = 0;
  B.grid.forEach((u, i) => {
    if (!u || !u.gen) return;
    const g = GEN[u.gen]; mae += g.mae; ji = Math.max(ji, g.ji);
    const c = i % 5, r = (i / 5) | 0;
    [[c - 1, r], [c + 1, r], [c, r - 1], [c, r + 1]].forEach(([cc, rr]) => { if (cc >= 0 && cc < 5 && rr >= 0 && rr < 3) B.aura[rr * 5 + cc] += g.tong / 500; });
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
  if (!empty.length) { SFX.no(); toast('자리가 없어요 — 합치거나 소환 버튼으로 끌어 방출'); return; }
  if (B.food < cost) { SFX.no(); return; }
  B.food -= cost; B.summons++;
  const i = pick(empty); B.grid[i] = mkUnit(pick(CLS_KEYS), 1); B.grid[i].bump = 1;
  SFX.summon(); recalc();
  if (save.tut === 0 && B.summons >= 2) save.tut = 1;
}
function awaken(u) {
  const name = CLS[u.cls].gen;
  if (genOn(name)) { u.gen = null; B.fx.push({ k: 'txt', x: 360, y: 640, s: `${name} 친위대 편성`, col: '#ffd54a', t: 0, max: 1.6, size: 34 }); return; }
  u.gen = name; const g = GEN[name];
  B.fx.push({ k: 'card', gen: name, first: !save.seen[name], t: 0, max: 3 });
  save.seen[name] = 1; persist(); SFX.gen();
}
function dropUnit(from, to) {
  const a = B.grid[from], b = B.grid[to];
  if (from === to || !a) return;
  if (!b) { B.grid[to] = a; B.grid[from] = null; }
  else if (b.cls === a.cls && b.tier === a.tier && a.tier < 4) {
    B.grid[from] = null; const nu = mkUnit(a.cls, a.tier + 1); nu.bump = 1.4; B.grid[to] = nu;
    const r = cellRect(to); for (let k = 0; k < 14; k++) B.fx.push({ k: 'p', x: r.x + 66, y: r.y + 55, vx: rnd(-220, 220), vy: rnd(-260, 80), t: 0, max: 0.5, col: '#ffd54a' });
    if (nu.tier === 4) awaken(nu); else SFX.merge();
    if (save.tut === 1) { save.tut = 2; B.tutT = 0; persist(); }
  } else { B.grid[to] = a; B.grid[from] = b; }
  recalc();
}
function sellUnit(i) {
  const u = B.grid[i]; if (!u) return;
  const v = 8 * Math.pow(2, u.tier - 1); B.food += v; B.grid[i] = null; recalc(); SFX.kill();
  B.fx.push({ k: 'txt', x: 220, y: 1120, s: `방출 +${v}`, col: '#ffe9a8', t: 0, max: 1, size: 30 });
}

function startWave() {
  B.wave++; const w = B.wave, s = B.st;
  const n = 8 + 2 * w + 2 * (s + 1), q = [];
  for (let i = 0; i < n; i++) { const r = Math.random(); q.push(w >= 5 && r < 0.2 ? 'rider' : w >= 3 && r < 0.45 ? 'pike' : 'foot'); }
  if (w === WAVES) q.splice(n >> 1, 0, 'boss');
  B.spawnQ = q; B.spawnT = 0.3; B.spawnGap = Math.max(0.45, 1 - 0.04 * w); B.state = 'fight';
  B.fx.push({ k: 'banner', text: w === WAVES ? '최후의 결전' : `제 ${w} 파`, sub: w === WAVES ? `적장 ${STAGES[s].boss} 출현!` : '', t: 0, max: 1.6, small: true });
}
function spawn(type) {
  const d = EN[type], s = B.st, hp = baseHp(s, B.wave) * d.hp;
  const e = { type, x: rnd(70, 650), y: 90, r: d.r, hp, max: hp, spd: d.spd * rnd(0.92, 1.08), dps: d.dps * (1 + 0.2 * s), rew: d.rew,
    slowT: 0, slowF: 0, stunT: 0, burnT: 0, burnD: 0, flash: 0, wob: rnd(0, 6) };
  if (type === 'boss') { e.x = 360; e.boss = true; e.name = STAGES[s].boss; e.rew = 60 * (s + 1); }
  B.enemies.push(e);
}
function hurt(e, d) {
  if (e.hp <= 0) return;
  e.hp -= d; e.flash = 0.08;
  if (e.hp <= 0) {
    const gain = Math.round(e.rew * (1 + 0.15 * B.st) * B.maeMul); B.food += gain; B.kills++;
    for (let k = 0; k < (e.boss ? 40 : 8); k++) B.fx.push({ k: 'p', x: e.x, y: e.y, vx: rnd(-200, 200), vy: rnd(-200, 120), t: 0, max: 0.5, col: k % 2 ? '#e0b020' : EN[e.type].col });
    B.fx.push({ k: 'txt', x: e.x, y: e.y - 20, s: `+${gain}`, col: '#ffe9a8', t: 0, max: 0.8, size: e.boss ? 40 : 22 });
    SFX.kill();
    if (e.boss) toast(`적장 ${J(e.name, '을', '를')} 물리쳤다!`);
  }
}
function frontTargets(minY) { return B.enemies.filter(e => e.hp > 0 && e.y >= Math.max(110, minY)); }
function unitDmg(u, i) {
  let d = CLS[u.cls].dmg[u.tier - 1] * (1 + 0.12 * save.up[u.cls]) * B.aura[i] * (B.synOn ? 1.3 : 1);
  if (u.gen === '관우' && save.recruited.주창) d *= 1.25;
  return d;
}
function unitPos(i) { const r = cellRect(i); return { x: r.x + r.w / 2, y: r.y + r.h / 2 }; }
function fire() {
  if (B.state !== 'fight' || B.fireCd > 0) { if (B.fireCd > 0) SFX.no(); return; }
  const list = B.enemies.filter(e => e.hp > 0 && e.y > 100);
  if (!list.length) { SFX.no(); toast('불태울 적이 없어요'); return; }
  // 적이 가장 몰린 띠를 고른다
  let best = 400, bestN = -1;
  for (let y = 160; y <= 700; y += 30) { const n = list.filter(e => Math.abs(e.y - y) < 90).length; if (n > bestN) { bestN = n; best = y; } }
  const base = baseHp(B.st, B.wave);
  list.forEach(e => { if (Math.abs(e.y - best) < 90) { hurt(e, base * 1.2 * B.fireMul); e.burnT = 4; e.burnD = base * 0.15 * B.fireMul; } });
  B.fx.push({ k: 'fire', y: best, t: 0, max: 1.1 });
  B.fireCd = B.fireMax; SFX.fire();
  B.fx.push({ k: 'txt', x: 360, y: best - 110, s: B.liang ? '화공! 동남풍이 분다!' : '화공!', col: '#ff8a3d', t: 0, max: 1.2, size: 46 });
}

function update(dt) {
  B.t += dt; B.tutT += dt;
  B.grid.forEach(u => { if (u) { u.bump = Math.max(0, u.bump - dt * 4); u.off = Math.max(0, u.off - dt * 3); if (u.restT > 0) u.restT -= dt; } });
  for (const f of B.fx) f.t += dt; B.fx = B.fx.filter(f => f.t < f.max);
  for (const s of B.shots) s.t -= dt; B.shots = B.shots.filter(s => s.t > 0);
  B.wallFlash = Math.max(0, B.wallFlash - dt);
  if (B.state === 'intro' || B.state === 'over') return;
  if (B.fireCd > 0) B.fireCd -= dt;
  if (B.state === 'break') { B.breakT -= dt; if (B.breakT <= 0) startWave(); }

  // 소환
  if (B.state === 'fight' && B.spawnQ.length) { B.spawnT -= dt; if (B.spawnT <= 0) { spawn(B.spawnQ.shift()); B.spawnT = B.spawnGap * rnd(0.6, 1.4); } }

  // 적 이동
  for (const e of B.enemies) {
    if (e.hp <= 0) continue;
    e.flash = Math.max(0, e.flash - dt); e.wob += dt * 6;
    if (e.burnT > 0) { e.burnT -= dt; hurt(e, e.burnD * dt); if (e.hp <= 0) continue; }
    if (e.stunT > 0) { e.stunT -= dt; continue; }
    let sp = e.spd; if (e.slowT > 0) { e.slowT -= dt; sp *= 1 - e.slowF; }
    const stop = WALL_Y - e.r + 6;
    if (e.y < stop) { e.y = Math.min(stop, e.y + sp * dt); e.atWall = false; }
    else { e.atWall = true; B.wallHp -= e.dps * dt; if (Math.random() < dt * 1.2) { B.wallFlash = 0.15; SFX.wall(); } }
    if (e.boss && !B.duelAsked && e.y >= 330) { B.duelAsked = true; askDuel(e); }
  }
  B.enemies = B.enemies.filter(e => e.hp > 0);

  // 아군 공격
  B.grid.forEach((u, i) => {
    if (!u || u.restT > 0) return;
    const c = CLS[u.cls], p = unitPos(i);
    // 장수 특기
    if (u.gen === '장비') {
      u.specT -= dt;
      if (u.specT <= 0) { const t = frontTargets(540); if (t.length) { t.forEach(e => e.stunT = Math.max(e.stunT, 1.5)); u.specT = 7; B.fx.push({ k: 'txt', x: 360, y: 600, s: GEN.장비.line, col: '#ff6b5b', t: 0, max: 1.3, size: 36 }); SFX.clash(); } }
    }
    if (u.gen === '관우') {
      u.specT -= dt;
      if (u.specT <= 0) {
        const t = frontTargets(c.minY);
        if (t.length) { const ty = t.reduce((a, e) => e.y > a.y ? e : a).y; const d = unitDmg(u, i) * 3; t.filter(e => Math.abs(e.y - ty) < 70).forEach(e => hurt(e, d));
          u.specT = 6; B.fx.push({ k: 'slash', y: ty, t: 0, max: 0.5 }); B.fx.push({ k: 'txt', x: 360, y: ty - 70, s: '청룡언월도!', col: '#7fe3ff', t: 0, max: 1.1, size: 40 }); SFX.clash(); }
      }
    }
    u.t -= dt; if (u.t > 0) return;
    const ts = frontTargets(c.minY); if (!ts.length) return;
    let tg = ts.reduce((a, e) => e.y > a.y ? e : a);
    if (u.cls === 'strat') { const ns = ts.filter(e => e.slowT <= 0); if (ns.length) tg = ns.reduce((a, e) => e.y > a.y ? e : a); }
    u.t = c.cd; u.off = 1; u.shots++;
    let d = unitDmg(u, i);
    if (u.gen === '황충' && u.shots % 4 === 0) { d *= 3; B.fx.push({ k: 'txt', x: tg.x, y: tg.y - 40, s: '백발백중!', col: '#9f9', t: 0, max: 0.8, size: 28 }); }
    hurt(tg, d); SFX.hit();
    if (c.splash) B.enemies.forEach(e => { if (e !== tg && e.hp > 0 && Math.hypot(e.x - tg.x, e.y - tg.y) < c.splash) hurt(e, d * 0.5); });
    if (c.slow) { const sl = c.slow[u.tier - 1]; const hit = u.gen === '제갈량' ? B.enemies.filter(e => Math.hypot(e.x - tg.x, e.y - tg.y) < 80) : [tg]; hit.forEach(e => { e.slowF = e.slowT > 0 ? Math.max(e.slowF, sl) : sl; e.slowT = 1.6; }); }
    B.shots.push({ x1: p.x, y1: p.y - 40, x2: tg.x, y2: tg.y, t: 0.12, max: 0.12, cls: u.cls, gen: !!u.gen });
  });

  // 성벽
  if (B.wallHp <= 0 && B.state === 'fight') { B.wallHp = 0; defeat(); return; }

  // 파 종료
  if (B.state === 'fight' && !B.spawnQ.length && !B.enemies.length) {
    B.cleared = B.wave; const bonus = 15 + 2 * B.wave; B.food += bonus;
    if (B.wave >= WAVES) { victory(); return; }
    B.state = 'break'; B.breakT = 3;
    B.fx.push({ k: 'txt', x: 360, y: 450, s: `막아 냈다! 군량 +${bonus}`, col: '#ffe9a8', t: 0, max: 1.6, size: 34 });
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
  if (!gens.length) { B.fx.push({ k: 'txt', x: 360, y: 300, s: `${st.boss}의 일기토 신청… 받을 장수가 없다!`, col: '#ffb3b3', t: 0, max: 2.2, size: 30 }); return; }
  const m = modal(`<p><span class="who">${st.boss}</span>: "${st.bline}"</p><p>적장이 <b style="color:#ffd54a">일기토</b>를 청해 왔다! 누구를 내보내시겠습니까?</p>
    ${gens.map(o => `<button class="btn gold" data-i="${o.i}">${o.u.gen} (무력 ${GEN[o.u.gen].mu})</button>`).join('')}
    <button class="btn" id="no">거절한다</button>`, { top: 300 });
  on(m, '[data-i]', (e, b) => { m.close(); duel(+b.dataset.i, boss); });
  on(m, '#no', () => { m.close(); toast('일기토를 거절했다'); });
}
function duel(ci, boss) {
  const u = B.grid[ci], g = GEN[u.gen], st = STAGES[B.st];
  const pm = g.mu, bm = st.bmu, acc = st.tellAcc || 0.7;
  let php = 100, bhp = 100, round = 0, bAct = null, busy = false, lastLine = '';
  const m = modal(`<div id="duel"><h2 style="text-align:center">一騎討 일기토</h2>
    <div class="vs"><div class="fighter">${faceBox(u.gen, 230, 190, CLS[u.cls].color, g.hz, 'margin:0 auto 8px')}<b>${u.gen}</b> 무력 ${pm}<div class="hp"><i id="php" style="width:100%"></i></div></div>
    <div class="mid">VS</div>
    <div class="fighter">${faceBox(st.boss, 230, 190, '#5b2a86', '黃', 'margin:0 auto 8px')}<b>${st.boss}</b> 무력 ${bm}<div class="hp"><i id="bhp" style="width:100%"></i></div></div></div>
    <div class="log" id="log"></div>
    <div class="row" id="acts"><button class="btn red" data-a="atk">공격</button><button class="btn" data-a="def">방어</button><button class="btn gold" data-a="spc">필살</button></div>
    <p style="font-size:19px;color:#9fb4ff;margin:12px 0 0;text-align:center">공격은 필살을 끊고 · 필살은 방어를 깨고 · 방어는 공격을 받아친다</p></div>`, { top: 150, wide: true });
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
    else { u.restT = 12; log.innerHTML += `<br><b style="color:#ffb3b3">${J(u.gen, '이', '가')} 물러났다… (12초 동안 쉼)</b>`; SFX.lose(); }
    on(m, '#back', () => m.close());
  };
  nextRound();
  on(m, '[data-a]', (e, b) => {
    if (busy || php <= 0 || bhp <= 0 || round > 5) return;
    busy = true; const a = b.dataset.a; let line;
    if (a === bAct) { php -= 8; bhp -= 8; line = `서로 ${ACT[a]}! 칼날이 부딪친다. (둘 다 −8)`; SFX.clash(); }
    else if (BEATS[a] === bAct) { const d = Math.round(BASE[a] * Math.pow(pm / bm, 1.2)); bhp -= d; line = `${u.gen}의 ${J(ACT[a], '이', '가')} ${st.boss}의 ${J(ACT[bAct], '을', '를')} 꺾었다! (−${d})`; SFX.clash(); }
    else { const d = Math.round(BASE[bAct] * Math.pow(bm / pm, 1.2)); php -= d; line = `${st.boss}의 ${ACT[bAct]}에 당했다! (−${d})`; SFX.wall(); }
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
      <button class="btn ad" id="ad">원군 요청 (광고)</button><button class="btn red" id="no">퇴각한다</button>`, { top: 380 });
    on(m, '#ad', () => { m.close(); showAd(() => {
      B.revived = true; B.wallHp = B.wallMax * 0.5; B.enemies.forEach(e => { e.y = Math.max(100, e.y - 250); e.stunT = 2; }); B.state = 'fight';
      B.fx.push({ k: 'banner', text: '援軍到着', sub: '원군이 도착했다! 적을 밀어냈다', t: 0, max: 2 }); SFX.syn();
    }); });
    on(m, '#no', () => { m.close(); result(false, Math.round(B.cleared * (B.st + 1) * 1.5)); });
  } else result(false, Math.round(B.cleared * (B.st + 1) * 1.5));
}
function result(win, gain) {
  const st = STAGES[B.st];
  const m = modal(`<h2>${win ? st.name + ' 수성 성공!' : st.name + ' 수성 실패…'}</h2>
    <p>${win ? '황건적을 모두 물리쳤다.' : `${B.cleared}파까지 버텼다.`} 처치 ${B.kills}</p>
    <p style="font-size:34px;color:#ffd54a">功 +${gain}</p>
    ${gain > 0 ? `<button class="btn ad" id="ad">광고 보고 2배 (+${gain * 2})</button>` : ''}<button class="btn gold" id="ok">${gain > 0 ? '받기' : '확인'}</button>
    ${win ? '' : '<p style="font-size:21px;color:#9fb4ff;margin-top:12px">군영에서 병과를 강화하면 더 오래 버틸 수 있어요.</p>'}`, { top: 330 });
  const after = () => { if (win && st.recruit && !save.recruited[st.recruit]) recruit(st); else goMap(); };
  on(m, '#ok', () => { save.gong += gain; persist(); m.close(); after(); });
  on(m, '#ad', () => { m.close(); showAd(() => { save.gong += gain * 2; persist(); toast(`공적 +${gain * 2}`); after(); }); });
}
function recruit(st) {
  const n = st.recruit, g = GEN[n];
  const m = modal(`<h2>등용</h2><div class="item" style="border:0">${faceBox(n, 110, 110, '#8a6d1f', g.hz)}<div class="tx"><b>${n}</b>${statsHtml(g)}</div></div>
    <p><span class="who">${n}</span>: "${st.rline}"</p><p style="color:#ffe9a8">${g.skill}</p>
    <button class="btn gold" id="try">등용한다 (성공률 50%)</button><button class="btn ad" id="ad">광고 보고 등용 (성공률 80%)</button><button class="btn" id="no">그냥 보낸다</button>`, { top: 260 });
  const go = p => {
    const ok = Math.random() < p;
    if (ok) { save.recruited[n] = 1; persist(); SFX.syn(); }
    else SFX.no();
    const r = modal(`<h2>${ok ? '등용 성공!' : '등용 실패…'}</h2><p>${ok ? `${J(n, '이', '가')} 유비의 휘하에 들어왔다!<br><span style="color:#ffe9a8">${g.skill}</span>` : `${J(n, '은', '는')} 고개를 저으며 떠났다.<br>${J(st.name, '을', '를')} 다시 지키면 또 만날 수 있다.`}</p><button class="btn gold" id="ok">지도로</button>`, { top: 400 });
    on(r, '#ok', () => { r.close(); goMap(); });
  };
  on(m, '#try', () => { m.close(); go(0.5); });
  on(m, '#ad', () => { m.close(); showAd(() => go(0.8)); });
  on(m, '#no', () => { m.close(); goMap(); });
}
function openPause() {
  if (modals || !B || B.state === 'over') return;
  const m = modal(`<h2>잠시 멈춤</h2><button class="btn gold" id="c">계속하기</button><button class="btn" id="snd">소리 ${save.sound ? '끄기' : '켜기'}</button><button class="btn red" id="q">퇴각 (지도로)</button>`, { top: 400 });
  on(m, '#c', () => m.close());
  on(m, '#snd', (e, b) => { save.sound = save.sound ? 0 : 1; persist(); b.textContent = `소리 ${save.sound ? '끄기' : '켜기'}`; });
  on(m, '#q', () => { m.close(); B.state = 'over'; result(false, Math.round(B.cleared * (B.st + 1) * 1.5)); });
}
document.addEventListener('visibilitychange', () => { if (document.hidden && scene === 'battle') openPause(); });

// ───────────────────────── 전투 그리기 ─────────────────────────
let fieldBg = null;
function buildField() {
  const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 90, 0, WALL_Y); gr.addColorStop(0, '#5f6b3a'); gr.addColorStop(1, '#4a5a2c');
  g.fillStyle = gr; g.fillRect(0, 0, W, WALL_Y);
  for (let i = 0; i < 700; i++) { g.fillStyle = pick(['#6e7c44', '#3f4d25', '#7a6a3a', '#55652f']); g.fillRect(Math.random() * W | 0, 90 + Math.random() * (WALL_Y - 90) | 0, 4, 4); }
  for (let i = 0; i < 30; i++) { const x = Math.random() * W, y = 120 + Math.random() * 560; g.fillStyle = '#3a4a20'; g.fillRect(x, y, 4, 8); g.fillRect(x + 6, y - 4, 4, 12); g.fillRect(x + 12, y, 4, 8); }
  // 성벽
  g.fillStyle = '#2b2b2b'; g.fillRect(0, WALL_Y - 4, W, 58);
  for (let r = 0; r < 3; r++) for (let x = (r % 2) * -24; x < W; x += 48) { g.fillStyle = (x / 48 + r) % 3 ? '#8b8b86' : '#7a7a75'; g.fillRect(x + 2, WALL_Y + r * 17, 44, 15); }
  for (let x = 0; x < W; x += 48) { g.fillStyle = '#2b2b2b'; g.fillRect(x + 4, WALL_Y - 22, 30, 20); g.fillStyle = '#9a9a94'; g.fillRect(x + 7, WALL_Y - 19, 24, 16); }
  // 성 안 (진지)
  g.fillStyle = '#3b2f22'; g.fillRect(0, WALL_Y + 54, W, H - WALL_Y - 54);
  for (let i = 0; i < 300; i++) { g.fillStyle = pick(['#46382a', '#33281d']); g.fillRect(Math.random() * W | 0, WALL_Y + 54 + Math.random() * 500 | 0, 4, 4); }
  for (let i = 0; i < 15; i++) { const r = cellRect(i); g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(r.x + 6, r.y + 6, r.w - 12, r.h - 12); g.strokeStyle = 'rgba(255,255,255,.12)'; g.lineWidth = 2; g.strokeRect(r.x + 6, r.y + 6, r.w - 12, r.h - 12); }
  return c;
}
function rr(x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
function txt(s, x, y, font, col, align = 'center', stroke = 6) {
  ctx.font = font; ctx.textAlign = align; ctx.textBaseline = 'middle';
  if (stroke) { ctx.lineWidth = stroke; ctx.strokeStyle = '#000'; ctx.lineJoin = 'round'; ctx.strokeText(s, x, y); }
  ctx.fillStyle = col; ctx.fillText(s, x, y);
}
function drawUnit(u, x, y, ghost) {
  const c = CLS[u.cls], s = 1 + u.bump * 0.15, rest = u.restT > 0;
  ctx.save(); ctx.translate(x, y - u.off * 6); ctx.scale(s, s); if (ghost) ctx.globalAlpha = 0.85;
  const w = 112, h = 92;
  ctx.fillStyle = '#000'; rr(-w / 2, -h / 2 + 5, w, h, 12); ctx.fill();
  ctx.fillStyle = rest ? '#555' : c.color; rr(-w / 2, -h / 2, w, h, 12); ctx.fill();
  const face = u.tier === 4 && u.gen && hasFace(u.gen);
  if (face) {
    ctx.save(); rr(-w / 2, -h / 2, w, h, 12); ctx.clip(); drawFace(u.gen, -w / 2, -h / 2, w, h);
    ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.fillRect(-w / 2, h / 2 - 28, w, 28);
    if (rest) { ctx.fillStyle = 'rgba(40,40,40,.65)'; ctx.fillRect(-w / 2, -h / 2, w, h); }
    ctx.restore();
  }
  if (u.tier === 4) { ctx.strokeStyle = '#ffd54a'; ctx.lineWidth = 6; rr(-w / 2 + 3, -h / 2 + 3, w - 6, h - 6, 10); ctx.stroke(); }
  else { ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 3; rr(-w / 2 + 3, -h / 2 + 3, w - 6, h - 6, 10); ctx.stroke(); }
  if (u.tier === 4) {
    const g = u.gen ? GEN[u.gen] : null;
    if (face) txt(u.gen, 0, h / 2 - 14, FT(20, 1), '#ffd54a', 'center', 4);
    else { txt(g ? g.hz : c.hz, 0, -10, HZ(46), '#fff', 'center', 6); txt(u.gen || '친위대', 0, 30, FT(22, 1), '#ffd54a', 'center', 5); }
  } else {
    txt(c.hz, 0, -12, HZ(42), '#fff', 'center', 5);
    txt(c.name[u.tier - 1], 0, 22, FT(19, 1), '#fff', 'center', 4);
    for (let k = 0; k < u.tier; k++) { ctx.fillStyle = '#ffd54a'; ctx.fillRect(-w / 2 + 8 + k * 14, -h / 2 + 8, 10, 10); }
  }
  if (rest) txt(`쉼 ${Math.ceil(u.restT)}`, 0, 0, FT(24, 1), '#fff', 'center', 5);
  ctx.restore();
}
function drawEnemy(e) {
  const d = EN[e.type], bob = Math.sin(e.wob) * 3;
  ctx.save(); ctx.translate(e.x, e.y + bob);
  ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.beginPath(); ctx.ellipse(0, e.r * 0.9 - bob, e.r * 0.9, e.r * 0.3, 0, 0, 7); ctx.fill();
  if (e.type === 'rider') { ctx.fillStyle = '#6b4226'; ctx.fillRect(-e.r * 1.1, 0, e.r * 2.2, e.r * 0.8); ctx.fillRect(-e.r * 1.1, e.r * 0.8, 6, 10); ctx.fillRect(e.r * 0.9, e.r * 0.8, 6, 10); }
  ctx.fillStyle = e.flash > 0 ? '#fff' : (e.slowT > 0 ? '#7a6aa8' : d.col);
  ctx.fillRect(-e.r * 0.7, -e.r * 0.4, e.r * 1.4, e.r * 1.1);
  ctx.fillStyle = e.flash > 0 ? '#fff' : '#e8c49a'; ctx.fillRect(-e.r * 0.5, -e.r * 1.1, e.r, e.r * 0.8);
  ctx.fillStyle = '#e0b020'; ctx.fillRect(-e.r * 0.6, -e.r * 1.15, e.r * 1.2, e.r * 0.3); // 누런 두건
  ctx.fillStyle = '#000'; ctx.fillRect(-e.r * 0.25, -e.r * 0.7, 4, 4); ctx.fillRect(e.r * 0.15, -e.r * 0.7, 4, 4);
  if (e.type === 'pike') { ctx.fillStyle = '#ccc'; ctx.fillRect(e.r * 0.8, -e.r * 2, 4, e.r * 2.6); ctx.fillRect(e.r * 0.8 - 4, -e.r * 2.1, 12, 8); }
  if (e.boss) { ctx.fillStyle = '#e0b020'; ctx.fillRect(-e.r * 0.9, -e.r * 1.5, e.r * 1.8, e.r * 0.3); ctx.fillStyle = '#ffd54a'; ctx.fillRect(-6, -e.r * 1.9, 12, 14); }
  if (e.stunT > 0) txt('★', 0, -e.r * 1.6, FT(22), '#ffd54a', 'center', 3);
  if (e.burnT > 0) { ctx.fillStyle = `rgba(255,${100 + Math.random() * 80 | 0},0,.8)`; ctx.fillRect(-e.r * 0.5 + rnd(-4, 4), -e.r * 0.2, 8, 12); }
  ctx.restore();
  if (!e.boss && e.hp < e.max) { ctx.fillStyle = '#000'; ctx.fillRect(e.x - 22, e.y - e.r - 20, 44, 7); ctx.fillStyle = '#e53935'; ctx.fillRect(e.x - 21, e.y - e.r - 19, 42 * e.hp / e.max, 5); }
}
function drawBattle(dt) {
  if (!fieldBg) fieldBg = buildField();
  ctx.drawImage(fieldBg, 0, 0);
  // 성문의 유비 깃발
  ctx.fillStyle = '#5a3a1a'; ctx.fillRect(354, WALL_Y - 90, 6, 72);
  ctx.fillStyle = '#2e7d32'; ctx.beginPath(); ctx.moveTo(360, WALL_Y - 90); ctx.lineTo(410 + Math.sin(B.t * 3) * 4, WALL_Y - 78); ctx.lineTo(360, WALL_Y - 54); ctx.fill();
  txt('劉', 378, WALL_Y - 72, HZ(22), '#fff', 'center', 0);
  if (B.wallFlash > 0) { ctx.fillStyle = 'rgba(255,60,40,.35)'; ctx.fillRect(0, WALL_Y - 4, W, 58); }
  // 성벽 내구
  const wr = B.wallHp / B.wallMax;
  ctx.fillStyle = '#000'; ctx.fillRect(170, WALL_Y + 14, 380, 26); ctx.fillStyle = wr > 0.5 ? '#43a047' : wr > 0.25 ? '#f9a825' : '#e53935'; ctx.fillRect(173, WALL_Y + 17, 374 * Math.max(0, wr), 20);
  txt(`성벽 ${Math.ceil(B.wallHp)} / ${B.wallMax}`, 360, WALL_Y + 27, FT(20, 1), '#fff', 'center', 4);
  // 적
  B.enemies.slice().sort((a, b) => a.y - b.y).forEach(drawEnemy);
  // 화살·창
  for (const s of B.shots) {
    const a = s.t / s.max; ctx.globalAlpha = a;
    ctx.strokeStyle = s.cls === 'bow' ? '#f5f5dc' : s.cls === 'spear' ? '#ff8a80' : s.cls === 'horse' ? '#82b1ff' : '#d1a6ff';
    ctx.lineWidth = s.gen ? 6 : 3; ctx.beginPath(); ctx.moveTo(s.x1, s.y1); ctx.lineTo(s.x2, s.y2); ctx.stroke(); ctx.globalAlpha = 1;
  }
  // 효과
  for (const f of B.fx) {
    const p = f.t / f.max;
    if (f.k === 'p') { ctx.globalAlpha = 1 - p; ctx.fillStyle = f.col; ctx.fillRect(f.x + f.vx * f.t, f.y + f.vy * f.t + 300 * f.t * f.t, 6, 6); ctx.globalAlpha = 1; }
    else if (f.k === 'fire') {
      ctx.globalAlpha = Math.min(1, (1 - p) * 1.5);
      for (let i = 0; i < 40; i++) { const x = (i * 37 + f.t * 300) % W, h = 40 + ((i * 53) % 70); ctx.fillStyle = i % 3 ? '#ff6d00' : '#ffd600'; ctx.fillRect(x, f.y + 60 - h * (1 - p * 0.5), 18, h); }
      ctx.fillStyle = 'rgba(255,80,0,.25)'; ctx.fillRect(0, f.y - 90, W, 180); ctx.globalAlpha = 1;
    } else if (f.k === 'slash') { ctx.globalAlpha = 1 - p; ctx.fillStyle = '#bfefff'; ctx.fillRect(W * p - 200, f.y - 6, 600, 12); ctx.fillStyle = '#4fc3f7'; ctx.fillRect(W * p - 240, f.y - 14, 640, 4); ctx.globalAlpha = 1; }
  }
  // 칸과 병사
  const dr = B.drag;
  B.grid.forEach((u, i) => {
    const r = cellRect(i);
    if (dr && dr.moved) { const a = B.grid[dr.from]; if (u && a && i !== dr.from && u.cls === a.cls && u.tier === a.tier && a.tier < 4) { ctx.fillStyle = `rgba(255,213,74,${0.35 + 0.2 * Math.sin(B.t * 10)})`; ctx.fillRect(r.x + 4, r.y + 4, r.w - 8, r.h - 8); } }
    if (u && !(dr && dr.moved && dr.from === i)) drawUnit(u, r.x + r.w / 2, r.y + r.h / 2);
    if (u && B.aura[i] > 1.001 && !u.gen) { ctx.fillStyle = '#7fe3ff'; ctx.font = FT(16, 1); ctx.textAlign = 'right'; ctx.fillText('▲', r.x + r.w - 12, r.y + r.h - 14); ctx.textAlign = 'left'; }
  });
  for (const f of B.fx) if (f.k === 'txt') { const p = f.t / f.max; ctx.globalAlpha = Math.min(1, (1 - p) * 2); txt(f.s, f.x, f.y - p * 40, FT(f.size || 26, 1), f.col, 'center', 6); ctx.globalAlpha = 1; }

  // 위 정보줄
  ctx.fillStyle = 'rgba(5,8,28,.85)'; ctx.fillRect(0, 0, W, 90); ctx.fillStyle = '#fff'; ctx.fillRect(0, 88, W, 3);
  txt(`${STAGES[B.st].name}`, 24, 30, FT(28, 1), '#7fe3ff', 'left', 0);
  txt(B.wave ? `제 ${B.wave} / ${WAVES} 파` : '준비', 24, 64, FT(22), '#fff', 'left', 0);
  txt(`糧 ${B.food}`, 360, 46, FT(40, 1), '#ffd54a', 'center', 5);
  ctx.fillStyle = '#2a3fae'; ctx.fillRect(BTN.pause.x, BTN.pause.y, BTN.pause.w, BTN.pause.h); ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.strokeRect(BTN.pause.x, BTN.pause.y, BTN.pause.w, BTN.pause.h);
  txt('Ⅱ', BTN.pause.x + 40, BTN.pause.y + 33, FT(30, 1), '#fff', 'center', 0);
  if (B.synOn) txt('桃 도원결의 +30%', 560, 70, FT(18, 1), '#ffb3d9', 'center', 4);
  // 적장 체력
  const boss = B.enemies.find(e => e.boss);
  if (boss) { ctx.fillStyle = '#000'; ctx.fillRect(110, 100, 500, 30); ctx.fillStyle = '#8e24aa'; ctx.fillRect(113, 103, 494 * Math.max(0, boss.hp / boss.max), 24); txt(`적장 ${boss.name}`, 360, 115, FT(20, 1), '#fff', 'center', 4); }
  if (B.state === 'break' && B.wave > 0) txt(`다음 파까지 ${Math.ceil(B.breakT)}`, 360, 400, FT(30, 1), '#fff', 'center', 6);

  // 아래 단추
  const cost = 20 + 5 * B.summons, can = B.food >= cost && B.grid.some(u => !u);
  const sb = BTN.summon, selling = dr && dr.moved && dr.overSell;
  ctx.fillStyle = '#000'; ctx.fillRect(sb.x, sb.y + 8, sb.w, sb.h);
  ctx.fillStyle = selling ? '#8e2a22' : can ? '#b8860b' : '#3a3f55'; ctx.fillRect(sb.x, sb.y, sb.w, sb.h);
  ctx.strokeStyle = '#fff'; ctx.lineWidth = 4; ctx.strokeRect(sb.x + 2, sb.y + 2, sb.w - 4, sb.h - 4);
  if (dr && dr.moved) { const u = B.grid[dr.from]; txt('여기로 끌면 방출', sb.x + sb.w / 2, sb.y + 42, FT(30, 1), '#fff', 'center', 5); txt(`糧 +${8 * Math.pow(2, u.tier - 1)}`, sb.x + sb.w / 2, sb.y + 84, FT(26, 1), '#ffe9a8', 'center', 4); }
  else { txt('召 소환', sb.x + sb.w / 2, sb.y + 42, FT(40, 1), '#fff', 'center', 5); txt(`糧 ${cost}`, sb.x + sb.w / 2, sb.y + 86, FT(28, 1), can ? '#fff3c4' : '#99a', 'center', 4); }
  const fb = BTN.fire, ready = B.fireCd <= 0;
  ctx.fillStyle = '#000'; ctx.fillRect(fb.x, fb.y + 8, fb.w, fb.h);
  ctx.fillStyle = ready ? '#c62828' : '#3a3f55'; ctx.fillRect(fb.x, fb.y, fb.w, fb.h);
  if (!ready) { ctx.fillStyle = '#c62828'; const h = fb.h * (1 - B.fireCd / B.fireMax); ctx.fillRect(fb.x, fb.y + fb.h - h, fb.w, h); }
  ctx.strokeStyle = '#fff'; ctx.strokeRect(fb.x + 2, fb.y + 2, fb.w - 4, fb.h - 4);
  txt('火', fb.x + fb.w / 2, fb.y + 44, HZ(46), '#fff', 'center', 5); txt(ready ? '화공' : Math.ceil(B.fireCd) + '초', fb.x + fb.w / 2, fb.y + 92, FT(22, 1), '#fff', 'center', 4);
  const xb = BTN.speed;
  ctx.fillStyle = '#000'; ctx.fillRect(xb.x, xb.y + 8, xb.w, xb.h); ctx.fillStyle = B.speed > 1 ? '#1d6b45' : '#2a3fae'; ctx.fillRect(xb.x, xb.y, xb.w, xb.h);
  ctx.strokeRect(xb.x + 2, xb.y + 2, xb.w - 4, xb.h - 4); txt(`×${B.speed}`, xb.x + xb.w / 2, xb.y + 46, FT(34, 1), '#fff', 'center', 4); txt('배속', xb.x + xb.w / 2, xb.y + 90, FT(20, 1), '#fff', 'center', 3);

  // 끌고 있는 병사
  if (dr && dr.moved) drawUnit(B.grid[dr.from], dr.x, dr.y - 30, true);

  // 장수 각성 카드 · 큰 글씨
  for (const f of B.fx) {
    const p = f.t / f.max, a = Math.min(1, Math.min(f.t * 5, (1 - p) * 4));
    if (f.k === 'card') {
      const g = GEN[f.gen]; ctx.globalAlpha = a;
      ctx.fillStyle = '#000'; ctx.fillRect(66, 196, 600, 300); ctx.fillStyle = '#10207a'; ctx.fillRect(60, 190, 600, 300); ctx.strokeStyle = '#fff'; ctx.lineWidth = 4; ctx.strokeRect(66, 196, 588, 288);
      if (hasFace(f.gen)) drawFace(f.gen, 90, 220, 150, 150); else { ctx.fillStyle = CLS[g.cls].color; ctx.fillRect(90, 220, 150, 150); txt(g.hz, 165, 298, HZ(92), '#fff', 'center', 6); }
      ctx.strokeStyle = '#ffd54a'; ctx.lineWidth = 5; ctx.strokeRect(90, 220, 150, 150);
      txt(`${f.gen} 각성!`, 265, 240, FT(40, 1), '#ffd54a', 'left', 5);
      [['무력', g.mu], ['지력', g.ji], ['통솔', g.tong], ['매력', g.mae]].forEach(([k, v], j) => {
        const y = 290 + j * 26; txt(k, 265, y, FT(20, 1), '#7fe3ff', 'left', 0);
        ctx.fillStyle = '#0a1240'; ctx.fillRect(330, y - 9, 250, 18); ctx.fillStyle = v >= 90 ? '#ffd54a' : '#4fc3f7'; ctx.fillRect(330, y - 9, 250 * v / 100 * Math.min(1, f.t * 2), 18);
        txt(String(v), 610, y, FT(22, 1), '#fff', 'center', 3);
      });
      txt(`"${g.line}"`, 360, 420, FT(24, 1), '#fff', 'center', 0);
      txt(f.first ? '새 장수 — 도감에 기록되었다' : g.skill, 360, 458, FT(19), '#ffe9a8', 'center', 0);
      ctx.globalAlpha = 1;
    } else if (f.k === 'banner') {
      ctx.globalAlpha = a; ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.fillRect(0, 420, W, f.small ? 110 : 170);
      txt(f.text, 360, f.small ? 462 : 480, f.small ? FT(48, 1) : HZ(84), f.small ? '#fff' : '#ffd54a', 'center', 8);
      if (f.sub) txt(f.sub, 360, f.small ? 506 : 556, FT(26, 1), '#ffe9a8', 'center', 5);
      ctx.globalAlpha = 1;
    }
  }
  // 처음 하는 사람 안내
  let hint = '';
  if (save.tut === 0 && B.state !== 'intro') hint = '▼ 소환을 눌러 병사를 부르세요';
  else if (save.tut === 1) { const pairs = CLS_KEYS.some(k => [1, 2, 3].some(t => B.grid.filter(u => u && u.cls === k && u.tier === t).length >= 2)); if (pairs) hint = '같은 병사 둘을 끌어서 겹치면 한 단계 올라가요'; }
  else if (save.tut === 2) { if (B.tutT < 7) hint = '4단계가 되면 장수로 각성! 관우와 장비가 모이면…?'; else { save.tut = 3; persist(); } }
  if (hint) { ctx.fillStyle = 'rgba(16,32,122,.92)'; ctx.fillRect(30, 640, 660, 60); ctx.strokeStyle = '#ffd54a'; ctx.lineWidth = 3; ctx.strokeRect(30, 640, 660, 60); txt(hint, 360, 670, FT(24, 1), '#fff', 'center', 0); }
}

// ───────────────────────── 입력 ─────────────────────────
function toLogical(e) { return { x: (e.clientX - OX) / S, y: (e.clientY - OY) / S }; }
let down = null;
cvs.addEventListener('pointerdown', e => {
  const p = toLogical(e); down = p; try { cvs.setPointerCapture(e.pointerId); } catch (err) {}
  if (scene !== 'battle' || modals || !B || B.state === 'over') return;
  const i = cellAt(p.x, p.y);
  if (i >= 0 && B.grid[i] && !(B.grid[i].restT > 0)) B.drag = { from: i, x: p.x, y: p.y, sx: p.x, sy: p.y, moved: false, overSell: false };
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
      else if (u) B.fx.push({ k: 'txt', x: cellRect(d.from).x + 66, y: cellRect(d.from).y - 8, s: `${u.tier < 4 ? CLS[u.cls].name[u.tier - 1] : '친위대'} · 공격 ${Math.round(unitDmg(u, d.from))}`, col: '#fff', t: 0, max: 1.2, size: 22 });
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
  ctx.setTransform(DPR * S, 0, 0, DPR * S, DPR * OX, DPR * OY);
  ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, H); ctx.clip();
  if (scene === 'map') drawMap(rdt);
  else if (scene === 'battle' && B) {
    if (!modals) { const steps = B.speed; for (let k = 0; k < steps; k++) update(rdt); }
    drawBattle(rdt);
  }
  ctx.restore();
  requestAnimationFrame(frame);
}
// 시험용 손잡이
window.G = { get B() { return B; }, get save() { return save; }, set save(v) { save = v; }, startBattle, goMap, update, summon, dropUnit, fire, STAGES, persist };

(document.fonts && document.fonts.load ? Promise.all([document.fonts.load(FT(20)), document.fonts.load(FT(20, 1))]).catch(() => {}) : Promise.resolve())
  .then(() => { goTitle(); requestAnimationFrame(frame); });
})();
