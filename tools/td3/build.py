# td2(명당+상성)를 바탕으로 td3(이야기판)을 조립한다:  python build.py
import os
R=os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))); H=os.path.dirname(os.path.abspath(__file__))
s=open(R+'/td2/index.html',encoding='utf-8').read()
def rep(o,n,c=1):
    global s
    k=s.count(o); assert k==c,(k,o[:100]); s=s.replace(o,n)
def block(a0,b0,new):
    global s
    assert s.count(a0)==1,(s.count(a0),a0); a=s.index(a0); b=s.index(b0,a+1); s=s[:a]+new+s[b:]
rep('<title>천하수성 — 명당 디펜스 (시제품)</title>','<title>천하수성 — 제1장 도원의 맹세</title>')
s=s.replace("'td2.best'","'td3.best'").replace("'td2.stars'","'td3.stars'")

# ── 음악: 이야기·본영에서는 북 대신 잔잔한 현 ──
rep("  if (bT < AC.currentTime) bT = AC.currentTime + 0.05;\n  while","  if (typeof M !== 'undefined' && M !== 'battle') { calmTick(); bT = 0; return; }\n  if (bT < AC.currentTime) bT = AC.currentTime + 0.05;\n  while")
rep("bgmBus.gain.setTargetAtTime(0.3 * q,","bgmBus.gain.setTargetAtTime(0.22 * q,")

# ── 맵 세 벌 ──
block("const CTRL = [[","function catmull(",open(H+'/maps.js',encoding='utf-8').read())
rep("const PTS = catmull(CTRL);\n","let PTS = [], CUM = [0], LEN = 0;\n")
block("const CUM = [0];","function posAt(d)","""function calcPath() { PTS = catmull(CTRL); CUM = [0]; for (let i = 1; i < PTS.length; i++) CUM.push(CUM[i - 1] + Math.hypot(PTS[i][0] - PTS[i - 1][0], PTS[i][1] - PTS[i - 1][1])); LEN = CUM[CUM.length - 1]; }
""")
rep("const DECO = (() => {","let DECO = [];\nfunction makeDeco() {")
rep("  return out.sort((a, b) => a[1] - b[1]);\n})();","  return out.sort((a, b) => a[1] - b[1]);\n}")
rep("'#8b9358'); gr.addColorStop(1, '#5f6a3a')","CUR.map.grass[0]); gr.addColorStop(1, CUR.map.grass[1])")
rep("gr.addColorStop(0, 'rgba(139,147,88,0)'); gr.addColorStop(1, '#8b9358')","gr.addColorStop(0, CUR.map.grass[0] + '00'); gr.addColorStop(1, CUR.map.grass[0])")
s=s.replace("'#3d4f26']","CUR.map.tree[0]]").replace("'#5b6c33']","CUR.map.tree[1]]").replace("'#7a8744']","CUR.map.tree[2]]")
rep("Math.hypot(q[0] - 482, q[1] - 588) < Math.hypot(PTS[b][0] - 482, PTS[b][1] - 588)","Math.hypot(q[0] - CUR.map.br[0], q[1] - CUR.map.br[1]) < Math.hypot(PTS[b][0] - CUR.map.br[0], PTS[b][1] - CUR.map.br[1])")
rep("  bgCastle(g);\n}","  CUR.fort === 'castle' ? bgCastle(g) : bgVillage(g);\n}")
rep("    text('蜀', fx + 21,","    text(SI ? '劉' : '義', fx + 21,")

# ── 동료 ──
block("// st = 강한 적(피해 3배","const MATCH","""// st = 강한 적(피해 3배, 먼저 노린다) · wk = 약한 적(피해 절반). 장수는 이야기로 만난다 → 세우는 값이 없다
const GENS = {
  liubei:  { sk: '인덕의 깃발', name: '유비', hz: '劉備', cost: 0,  up: 80,  range: 1.6,  cd: 0.7,  dmg: 12, col: '#5fae6e', st: 'archer', wk: null,     desc: '쌍검 두 번 베기 · 곁의 동료가 빨라짐' },
  guanyu:  { sk: '청룡언월참', name: '관우', hz: '關羽', cost: 0,  up: 90,  range: 1.7,  cd: 0.95, dmg: 21, col: '#3f9a5c', st: 'shield', wk: 'runner', desc: '무거운 한 방 · 방패를 깬다' },
  zhangfei:{ sk: '사자후',     name: '장비', hz: '張飛', cost: 0,  up: 100, range: 1.7,  cd: 1.3,  dmg: 15, col: '#5a5a6e', st: 'runner', wk: 'taoist', desc: '크게 휘두르기 · 둘레 전부' },
  sol:     { sk: '세 갈래 화살', name: '솔이', hz: '',   cost: 0,  up: 60,  range: 2.5,  cd: 0.65, dmg: 9,  col: '#d08a4a', st: 'taoist', wk: 'shield', desc: '아직 서툰 활 · 도사를 먼저 쏜다' },
  zhaoyun: { sk: '칠진칠출',   name: '조운', hz: '趙雲', cost: 0,  up: 110, range: 1.85, cd: 0.4,  dmg: 17, col: '#9fb3cf', st: 'runner', wk: null,     desc: '창 연타 · 뒤의 적까지 꿰뚫음' },
  militia: { sk: '',           name: '의용병', hz: '義兵', cost: 60, up: 50,  range: 1.55, cd: 0.9,  dmg: 9,  col: '#b58a56', st: 'grunt',  wk: null,     desc: '곡괭이 대신 창을 든 마을 사람' },
};
""")
rep("const GEN_KEYS = Object.keys(GENS);","let GEN_KEYS = Object.keys(GENS);   // 이번 싸움에 나온 동료")
rep("const ULT = { guanyu: { need: 14 }, zhaoyun: { need: 22 }, zhuge: { need: 10 }, zhangfei: { need: 10 }, huangzhong: { need: 18 } };","""const ULT = { guanyu: { need: 14 }, zhaoyun: { need: 22 }, zhangfei: { need: 10 }, liubei: { need: 16 }, sol: { need: 16 } };
// 필살기는 이야기에서 익힌 뒤에 쓴다
const ULTAT = { guanyu: 1, zhangfei: 1, liubei: 2, sol: 3, zhaoyun: 0 };
const ultNeed = k => ULT[k] && SI >= ULTAT[k] ? ULT[k].need : Infinity;""")
s=s.replace("ULT[t.k].need","ultNeed(t.k)")
rep("const GOAL = 10;","let GOAL = 10;")
block("const ECO = {","// w번째 웨이브 (1부터)","""const ECO = { clear: 26, clearK: 4 };
function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; }
""")
block("// w번째 웨이브 (1부터)","// ───────── 상태 ─────────","const waveDef = w => G.plan[Math.min(w, G.plan.length) - 1];\n\n")
rep("function newGame(state = 'build') {\n","function newGame(state = 'build', si = SI) {\n  setStage(si);\n")
rep("castle: 20, castleMax: 20, gold: ECO.start, plan: makePlan(),","castle: 20, castleMax: 20, gold: CUR.gold + (SV.flags.spare === 'no' && SI >= 2 ? 50 : 0), plan: CUR.waves, skills: CUR.skills, cuts: [], said: {}, killsBy: {},")
rep("  lubu:   { name: '여포', hp: 7, ","""  paper:  { name: '종이병사', hp: 0.55, spd: 62, gold: 1, s: 0.7, col: '#d8d0bc' },
  bandit: { name: '정원지', hz: '程', hp: 7, spd: 36, gold: 60, s: 1.1, boss: true, harm: 8, col: '#a0522d', win: '정원지를 쓰러뜨렸다!' },
  zhangbao: { name: '장보', hz: '張', hp: 9, spd: 27, gold: 80, s: 1.12, boss: true, harm: 10, col: '#7a55a0', win: '검은 하늘이 걷힌다!' },
  lubu:   { name: '여포', hz: '呂', win: '여포가 말머리를 돌린다!', hp: 7, """)
rep("const HPG = { base: 46, lin: 0.2, v: 1.08, fin: 1 };\nconst baseHp = w => HPG.base * (1 + HPG.lin * (w - 1)) * Math.pow(HPG.v, w - 1);","const baseHp = w => CUR.hp * (1 + CUR.hpk * (w - 1));")
rep(" * (type === 'lubu' && G.wave === GOAL && !G.endless ? HPG.fin : 1);",";")
rep("text: '여포 격파!', sub: `현상금 +${e.gold}`","text: EN[e.type].win, sub: ''")
rep("G.gold += e.gold; G.kills++;","G.gold += e.gold; G.kills++; if (GENS[by]) { SV.kills[by] = (SV.kills[by] || 0) + 1; G.killsBy[by] = (G.killsBy[by] || 0) + 1; }")
block("  G.wave++; const w = G.wave, D","  G.queue = q;","""  G.wave++; const w = G.wave, D = waveDef(w), bk = D.boss, boss = !!bk;
  const lumps = []; for (const [k, n] of D.q) if (k !== bk) for (let i = 0; i < n; i += 3) lumps.push(Array(Math.min(3, n - i)).fill(k));
  const q = shuffle(lumps).flat(); if (boss) q.splice(q.length * 0.4 | 0, 0, bk);
""")
rep("text: fin ? '최후의 결전!' : boss ? '적장 여포 등장!' : D.name, sub: fin ? '여포가 전군을 이끌고 온다' : boss ? '(敵將 呂布 登場!)' : `${w} 웨이브`,","text: boss ? `적장 ${EN[bk].name} 등장!` : D.name, sub: boss ? D.name : `${w}번째 물결`,")
rep("t: 0, max: 1.5, boss });\n}","t: 0, max: 1.5, boss });\n  G.cuts = []; if (D.join) joinHero(D.join);\n  (D.say || []).forEach(([k, s]) => cutin(k, s));\n}")
rep("if (G.wave === GOAL && !G.endless) { win(); return; }","if (G.wave === GOAL) { win(); return; }")
block("  if (G.wave > G.best) G.best = G.wave;\n  if (G.stars","}\nfunction gameOver","  battleWon();\n")
block("  if (G.wave > G.best) { G.best","}\n\n","  SV.retry[SI] = (SV.retry[SI] || 0) + 1; save();\n")
rep("G.leak[e.type] = (G.leak[e.type] || 0) + e.harm;","G.leak[e.type] = (G.leak[e.type] || 0) + e.harm; if (G.castle <= 10 && G.castle > 0) sayOnce('low', ...LOWSAY[SI]);")

# 배치: 의용병만 여러 명
rep("towerAt(i) || towerOf(k) || G.gold < g.cost","towerAt(i) || outOf(k) || G.gold < g.cost")
rep("const towerOf = k => G.towers.find(t => t.k === k);","""const towerOf = k => G.towers.find(t => t.k === k), countOf = k => G.towers.filter(t => t.k === k).length;
const capOf = k => k === 'militia' ? militiaCap() : 1;
const outOf = k => countOf(k) >= capOf(k) ? towerOf(k) : null;
// 결의: 유비·관우·장비가 가까이 있으면 서로 힘이 난다
const BRO = { liubei: 1, guanyu: 1, zhangfei: 1 }, OATH = { r: 265, dmg: 1.25 };
const bondMates = t => !BRO[t.k] || SI < 1 ? [] : G.towers.filter(o => o !== t && BRO[o.k] && Math.hypot(o.x - t.x, o.y - t.y) <= OATH.r);""")
rep("function towerDmg(t) { return GENS[t.k].dmg * Math.pow(UPG.dmg, t.lv - 1); }","""// 수련(영구) · 의리(영구) · 결의 · 다시 일어선 각오(질 때마다 조금씩)
function towerDmg(t) { return GENS[t.k].dmg * Math.pow(UPG.dmg, t.lv - 1) * (1 + 0.12 * ((SV.lv[t.k] || 1) - 1)) * (1 + 0.04 * ((SV.bond[t.k] || 0))) * (bondMates(t).length ? OATH.dmg : 1) * (1 + 0.12 * Math.min(3, SV.retry[SI] || 0)); }
const cdOf = t => GENS[t.k].cd * Math.pow(0.92, t.lv - 1) * (t.buffT > 0 ? 0.55 : 1) * (t.k !== 'liubei' && G.towers.some(o => o.k === 'liubei' && Math.hypot(o.x - t.x, o.y - t.y) <= OATH.r) ? 0.87 : 1);""")
rep("t.t = GENS[t.k].cd * Math.pow(0.92, t.lv - 1);","t.t = cdOf(t);")
rep("Math.round(GENS[t.k].cost * UPMUL[t.lv])","Math.round(GENS[t.k].up * UPMUL[t.lv])")
rep("stunT: 0, immT: 0, moveT: 0,","stunT: 0, immT: 0, moveT: 0, buffT: 0,")
rep("t.immT = Math.max(0, t.immT - dt);","t.immT = Math.max(0, t.immT - dt); t.buffT = Math.max(0, t.buffT - dt);")
rep("const FAR = { huangzhong: 1, zhuge: 1 };","const FAR = { sol: 1 };")
# 공격·필살기
rep("  } else if (t.k === 'zhangfei') {\n    const R = rangePx(t);\n    G.enemies","""  } else if (t.k === 'liubei') {
    hit(e, d); G.fx.push({ k: 'slash', x: e.x, y: e.y - 22, t: 0, max: 0.2, face: t.face });
    G.fx.push({ k: 'delay', t: 0, max: 0.13, fn: () => { if (e.hp > 0) { hit(e, d); G.fx.push({ k: 'slash', x: e.x, y: e.y - 22, t: 0, max: 0.2, face: -t.face }); } } });
  } else if (t.k === 'militia') {
    hit(e, d); G.fx.push({ k: 'thrust', x: e.x, y: e.y - 22, t: 0, max: 0.18, ang: Math.atan2(e.y - 22 - (t.y - 40), e.x - t.x) });
  } else if (t.k === 'zhangfei') {
    const R = rangePx(t);
    G.enemies""")
rep("  } else if (t.k === 'huangzhong') {\n    G.shots","  } else if (t.k === 'sol') {\n    G.shots")
rep("  if (t.k === 'guanyu') {            // 청룡","""  bark(t, ULTSAY[t.k][SV.kills[t.k] % ULTSAY[t.k].length || 0]);
  if (t.k === 'liubei') {            // 인덕의 깃발: 모두 묶임이 풀리고 5초 동안 빨라진다
    G.towers.forEach(o => { o.buffT = 5; o.stunT = 0; o.immT = 5; if (o !== t) o.sp = Math.min(o.sp + 3, ULT[o.k] ? ULT[o.k].need : 0); G.fx.push({ k: 'ring', x: o.x, y: o.y - 20, r: 60, t: 0, max: 0.6 }); });
  } else if (t.k === 'sol') {        // 세 갈래 화살
    G.enemies.filter(o => inR(o, R * 1.3)).sort((a, b) => b.hp - a.hp).slice(0, 3).forEach(o => { hurt(o, d * 12, 'crit', t.k); G.fx.push({ k: 'beam', x: t.x, y: t.y - 50, x2: o.x, y2: o.y - 30, t: 0, max: 0.45 }); });
  } else if (t.k === 'guanyu') {            // 청룡""")
rep("'화살에 묶였다!', col","'화살에 묶였다!', col")
# 장보의 종이 병사
rep("    e.healT = Math.max(0, e.healT - dt);","""    if (e.type === 'zhangbao' && e.d > 60 && e.stunT <= 0) { e.sumT = (e.sumT ?? 3) - dt; if (e.sumT <= 0) { e.sumT = 6.5; for (let k = 0; k < 4; k++) { spawn('paper'); const o = G.enemies[G.enemies.length - 1]; o.d = Math.max(0, e.d - 30 - k * 26); } G.fx.push({ k: 'txt', x: e.x, y: e.y - 140, s: '일어나라, 종이 병사!', col: '#d9b8ff', t: 0, max: 1.1, size: 22 }); SFX('zhuge'); } }
    e.healT = Math.max(0, e.healT - dt);""")
rep("    if (e.boss) { e.chT -= dt;","    if (e.boss && e.type !== 'zhangbao') { e.chT -= dt;")

rep("hurt(o, z.dmg, 'fire');","hurt(o, z.dmg * (o.type === 'paper' ? 8 : 1), 'fire');")
# ── 인물 생김새 ──
rep("  liubei:   { body: '#5fae6e', trim: '#e0c060', skin: '#ffe0c7', hair: '#2a201c', hat: 'crown', beard: 'mous', weapon: 'none' },","""  liubei:   { body: '#6f9a6a', trim: '#c9b27a', skin: '#ffe0c7', hair: '#2a201c', hat: 'knot', beard: 'mous', weapon: 'sword' },
  sol:      { body: '#c98a50', trim: '#7d5a36', skin: '#ffe0c7', hair: '#3a2a22', hat: 'knot', weapon: 'bow' },
  solkid:   { body: '#b9a98c', trim: '#8a7a60', skin: '#ffe0c7', hair: '#3a2a22', hat: 'knot', weapon: 'none' },
  militia:  { body: '#b79b74', trim: '#7d6546', skin: '#f6d3b2', hair: '#3a2a22', hat: 'straw', weapon: 'spear' },
  elder:    { body: '#a59a86', trim: '#7a705e', skin: '#f3d3b4', hair: '#e8e4da', hat: 'knot', beard: 'white', weapon: 'none' },
  merchant: { body: '#6d86b0', trim: '#c9a052', skin: '#ffe0c7', hair: '#2a201c', hat: 'kerchief', beard: 'mous', weapon: 'none' },
  teacher:  { body: '#d9d2c0', trim: '#8a8272', skin: '#f3d3b4', hair: '#d8d4ca', hat: 'crown', beard: 'white', weapon: 'none' },
  officer:  { body: '#8d3a4a', trim: '#c9a052', skin: '#ffe3cc', hair: '#2a201c', hat: 'crown', beard: 'thin', weapon: 'none' },
  neighbor: { body: '#c2a878', trim: '#8a7048', skin: '#f3d3b4', hair: '#5a4030', hat: 'none', weapon: 'none' },
  paper:    { body: '#f4efe2', trim: '#d8d0bc', skin: '#fffdf6', hair: '#d8d0bc', hat: 'none', weapon: 'dagger' },
  bandit:   { body: '#a0522d', trim: '#5e2f1a', skin: '#f3c9a2', hair: '#2a1f1f', hat: 'turban', beard: 'bristle', weapon: 'halberd', fierce: true },
  zhangbao: { body: '#7a55a0', trim: '#c9a052', skin: '#efe0d0', hair: '#2a1f1f', hat: 'tao', beard: 'long', weapon: 'staff', fierce: true },""")
rep("  if (L.hat === 'turban' && L.tails)","""  if (L.hat === 'none' || L.hat === 'knot') { ctx.beginPath(); ctx.arc(0, hy, 28, Math.PI * 1.02, Math.PI * 1.98); ctx.closePath(); fillStroke(C(L.hair)); if (L.hat === 'knot') { circle(0, hy - 32, 9, C(L.hair), 2.5); ctx.fillStyle = C(L.trim); ctx.fillRect(-9, hy - 27, 18, 5); } }
  if (L.hat === 'straw') { ctx.beginPath(); ctx.moveTo(-40, hy - 8); ctx.quadraticCurveTo(0, hy - 58, 40, hy - 8); ctx.closePath(); fillStroke(C('#d9b86a')); ctx.strokeStyle = 'rgba(110,80,30,.5)'; ctx.lineWidth = 2; for (const q of [-22, 0, 22]) { ctx.beginPath(); ctx.moveTo(0, hy - 34); ctx.lineTo(q, hy - 9); ctx.stroke(); } }
  if (L.hat === 'turban' && L.tails)""")
rep("  else if (L.weapon === 'staff')","  else if (L.weapon === 'sword') { ctx.rotate(-0.4 + sw * 1.5); stick(0, 8, 0, -8, '#6a4526', 4); stick(-7, -8, 7, -8, '#c9a052', 3); ctx.beginPath(); ctx.moveTo(-4, -10); ctx.lineTo(-3, -46); ctx.lineTo(0, -54); ctx.lineTo(3, -46); ctx.lineTo(4, -10); ctx.closePath(); fillStroke('#e9f3f7', 2); }\n  else if (L.weapon === 'staff')")
rep("  if (e.boss) { rr(e.x - 64,","  if (e.boss) { rr(e.x - 64,"); rep("text('呂', e.x - 50,","text(EN[e.type].hz, e.x - 50,"); rep("text('여포', e.x + 6,","text(EN[e.type].name, e.x + 6,")
rep("else chibi(46, type === 'taoist' ? 140 : 128, type === 'lubu' ? 1 : 1.12, { look: type, face: 1, anim: 0, boss: type === 'lubu' });","else chibi(46, type === 'taoist' || type === 'zhangbao' ? 140 : 128, type === 'lubu' ? 1 : 1.12, { look: type, face: 1, anim: 0, boss: !!EN[type].boss });")
s=s.replace("k !== 'lubu') text(String(n)","!EN[k].boss) text(String(n)")
rep("ctx.arc(ex + 1, hy + 11, 4, 0.2, Math.PI - 0.2); ctx.stroke(); }","L.sad ? ctx.arc(ex + 1, hy + 18, 4, Math.PI + 0.3, -0.3) : ctx.arc(ex + 1, hy + 11, 4, 0.2, Math.PI - 0.2); ctx.stroke(); }")
# 솔이는 작다
rep("const s = (0.78 + 0.045 * (t.lv - 1)) * grow;","const s = (0.78 + 0.045 * (t.lv - 1)) * grow * (HSCALE[t.k] || 1);")
rep("    if (ART[key]) { const h = (100" if False else "  if (ART[key]) { const h = (100","  if (ART[key]) { const h = (100")
rep("  rr(t.x - 23, t.y + 14, 46, 8, 4); ctx.fillStyle = 'rgba(20,12,8,.8)'; ctx.fill();\n","  if (need < 1e9) { rr(t.x - 23, t.y + 14, 46, 8, 4); ctx.fillStyle = 'rgba(20,12,8,.8)'; ctx.fill();\n")
rep("6, 3); ctx.fillStyle = full ? '#ffd84d' : '#d98b2b'; ctx.fill();\n  if (full) { const by","6, 3); ctx.fillStyle = full ? '#ffd84d' : '#d98b2b'; ctx.fill(); }\n  if (full) { const by")

# ── 화면 말 고치기 ──
rep("textS('유비', 116, 31, 24, UI.cream, 'left'); text(G.endless ? `무한 ${G.wave}` : `WAVE ${G.wave} / ${GOAL}`, 340, 31, 17, UI.goldL, 'right');","textS('유비', 116, 31, 24, UI.cream, 'left'); text(`물결 ${G.wave} / ${GOAL}`, 340, 31, 17, UI.goldL, 'right');")
rep("`성문 내구도 ${G.castle} / ${G.castleMax}`","`${CUR.gate} ${G.castle} / ${G.castleMax}`")
rep("`최고 ${G.best}웨이브 · 별 ${G.starsBest}/3 · 처치 ${G.kills}`","`제${SI + 1}화 ${CUR.name}`")
rep("[[1, '1x'], [2, '2x'], ['auto', 'AUTO']]","[[1, '1배'], [2, '2배'], ['auto', '자동']]"); rep("v === 'auto' ? 17 : 22, on ?","18, on ?")
rep("text('금화', 820,","text('군자금', 818,"); rep("`예고 ${G.wave + 1}웨이브 · ${D.name}`","`다음 물결 ${G.wave + 1} · ${D.name}`")
rep("'▶ 다음 웨이브'","'▶ 다음 물결'")
rep("tip = !G.towers.length ? '① 아래 장수 카드를 명당으로 끌어다 놓으세요' : G.gold >= 80 ? '② 한 명 더 세우고 전투 시작!' : '② 위의 「전투 시작」을 누르세요';","tip = !G.towers.length ? '아래 카드를 빛나는 명당으로 끌어다 놓으세요' : GEN_KEYS.some(k => !GENS[k].cost && !towerOf(k)) ? '동료를 모두 세워 주세요' : '위의 「전투 시작」을 누르세요';")
rep("`${G.wave} 웨이브 · 금화 ${G.gold}`","`제${SI + 1}화 ${CUR.name}`")
s=s.replace("'금화가 부족해요'","'군자금이 부족해요'").replace("`Lv.${t.lv}!`","`기세 ${t.lv}단!`")
rep("`Lv.${out.lv}`","`기세 ${out.lv}`")
rep("top ? '최고 단계' : '강화'","top ? '기세 최고' : '기세 ↑'"); rep("`판매 +${sellValue(t)}`","t.spent ? `물리기 +${sellValue(t)}` : '물리기'"); rep("'최고 단계예요'","'기세가 최고예요'")
rep("  text(`필살기 ${g.sk}`, px + 18, py + 118, 15, UI.goldL, 'left');\n  rr(px + 170,","  if (need > 1e9) text(ULT[t.k] ? '필살기는 아직 익히지 못했다' : '마을을 지키러 나온 사람', px + 18, py + 118, 15, UI.dim, 'left');\n  else { text(`필살기 ${g.sk}`, px + 18, py + 118, 15, UI.goldL, 'left');\n  rr(px + 170,")
rep("12, 6); ctx.fillStyle = full ? '#ffd84d' : '#d98b2b'; ctx.fill();\n  if (full) text('장수를","12, 6); ctx.fillStyle = full ? '#ffd84d' : '#d98b2b'; ctx.fill(); }\n  if (full) text('장수를")
rep("(GENS[t.k].cd * Math.pow(0.92, t.lv - 1)).toFixed(2)","cdOf(t).toFixed(2)")
# 카드
rep("const CW = 100, CH = 140, CGAP = 6, CPW = GEN_KEYS.length * CW + (GEN_KEYS.length - 1) * CGAP + 16, CPX = W - CPW - 8, CPY = H - CH - 16;","const CW = 100, CH = 140, CGAP = 6, CPY = H - CH - 16; let CPW = 0, CPX = 0;\nfunction layoutCards() { CPW = GEN_KEYS.length * CW + (GEN_KEYS.length - 1) * CGAP + 16; CPX = W - CPW - 8; }\nconst faceKey = k => k === 'liubei' && !ART.card_liubei ? 'lord_liubei' : `card_${k}`;")
rep("out = towerOf(k), ok = !out","out = outOf(k), ok = !out"); rep("art = ART[`card_${k}`]","art = ART[faceKey(k)]"); rep("face(`card_${k}`, k, x, y, CW, 80, g.col);","face(faceKey(k), k, x, y, CW, 80, g.col);")
rep("else { coin(x + CW - 14 - cw, y + 90, 7);","else if (!g.cost) text('동료', x + CW - 7, y + 90, 13, '#9fd08a', 'right'); else { coin(x + CW - 14 - cw, y + 90, 7);")
rep("text('출전 중', x + CW / 2, y + 41, 14, '#fff'); }","text('출전 중', x + CW / 2, y + 41, 14, '#fff'); }\n    if (k === 'militia') { circle(x + CW - 18, y + 18, 13, '#3a2a18', 2); text(`${countOf(k)}/${capOf(k)}`, x + CW - 18, y + 19, 12, UI.goldL); }")
rep("  const out = towerOf(k); if (out) { G.sel","  const out = outOf(k); if (out) { G.sel"); rep("if (c) { const t = towerOf(c); drag","if (c) { const t = outOf(c); drag")
rep("['fire', 'rock'].forEach((k, i) => {","G.skills.forEach((k, i) => {")
# 결의 줄 + 말풍선 + 컷인 + 날씨
rep("  PADS.forEach(([x, y], i) => {\n    const P = PT[PADT[i]], t = towerAt(i);","""  G.towers.forEach((a, i) => bondMates(a).forEach(b => { if (G.towers.indexOf(b) < i) return; ctx.save(); ctx.lineCap = 'round'; ctx.globalAlpha = 0.45 + 0.2 * Math.sin(G.t * 3); ctx.beginPath(); ctx.moveTo(a.x, a.y - 8); ctx.quadraticCurveTo((a.x + b.x) / 2, (a.y + b.y) / 2 + 26, b.x, b.y - 8); ctx.lineWidth = 7; ctx.strokeStyle = 'rgba(255,150,170,.55)'; ctx.stroke(); ctx.lineWidth = 2.5; ctx.strokeStyle = '#ffd9e0'; ctx.stroke(); ctx.restore(); }));
  PADS.forEach(([x, y], i) => {
    const P = PT[PADT[i]], t = towerAt(i);""")
rep("  drawShocks();\n  if (G.state","  drawShocks();\n  drawMood(CUR.mood, G.t);\n  drawBarks();\n  if (G.state")
rep("  drawSel();\n  drawDrag();","  drawCutin();\n  drawSel();\n  drawDrag();")
rep("function draw() {\n  BTNS = [];","function draw() {\n  BTNS = [];\n  if (M !== 'battle') { drawMode(); return; }")
# 승리·패배
block("function drawWin() {","function drawTitle() {","")
block("function drawTitle() {","function drawHUD() {",open(H+'/story_ui.js',encoding='utf-8').read().replace('/*SCRIPT*/',open(H+'/script.js',encoding='utf-8').read()))
rep("overlay('성이 함락되었습니다', [`${G.wave} 웨이브까지 버텼어요 · 처치 ${G.kills}`, leakTip()], '다시 하기', () => { newGame(); SFX('wave'); });","overlay('무너졌다. 하지만', [LOSESAY[(SV.retry[SI] || 1) % LOSESAY.length], leakTip()], '다시 일어선다', () => { newGame('build', SI); SFX('wave'); cutin('guanyu', '형님, 이번엔 더 단단히 버팁시다.'); });")
block("  return { grunt: '졸개 떼에","}\nfunction overlay","""  return { grunt: '졸개 떼에 뚫렸다 → 장비와 의용병을 굽이에', runner: '기병에 뚫렸다 → 장비를 굽이나 다리목에', shield: '방패에 뚫렸다 → 관우의 기세를 올려 굽이에', archer: '궁병에 뚫렸다 → 유비를 굽이에, 나머지는 숲에', taoist: '도사에 뚫렸다 → 솔이를 언덕에', paper: '종이 병사에 뚫렸다 → 화계로 태우자', bandit: '정원지에 뚫렸다 → 낙석을 아껴 두자', zhangbao: '장보에 뚫렸다 → 솔이를 언덕에', lubu: '여포에 뚫렸다 → 삼형제를 가까이 세우자' }[k];
""")
# 입력
rep("const canPlay = () => G && (","const canPlay = () => M === 'battle' && G && (")
rep("  if (G.state === 'title') { G.state = 'build'; SFX('wave'); return; }\n","  if (M !== 'battle') { modeTap(p); return; }\n")
rep("  let dt = Math.min(0.05, (now - last) / 1000); last = now;\n  if (!G.paused) {","  let dt = Math.min(0.05, (now - last) / 1000); last = now; UT += dt;\n  if (M === 'battle' && !G.paused) {\n    if (G.cuts.length) { const c = G.cuts[0]; c.t += dt; if (c.t > c.max) G.cuts.shift(); }")
rep("if (document.hidden && G && G.state !== 'title'","if (document.hidden && G && M === 'battle'")
rep("newGame('title');\n","newGame('build', 0); M = 'title';\n")
block("window.TD = {","requestAnimationFrame(frame);\n})();","""window.TD = { get G() { return G; }, get SV() { return SV; }, get M() { return M; }, set M(v) { M = v; }, get PADS() { return PADS; }, get PADT() { return PADT; }, get LEN() { return LEN; }, get CUR() { return CUR; }, get SC() { return SC; }, get KEYS() { return GEN_KEYS; },
  STAGES, FLOW, SCENES, enter, advance, sceneTap, chooseAt, move, waveDef, towerOf, countOf, capOf, outOf, castAt: posAt, update, place, ult, castSkill, ULT, SKILLS, ULTMUL, UPG, EN, GENS, spawn, newGame, startWave, upgrade, upCost, MAXLV, sell, towerAt, setSV: v => { SV = v; } };
""")

# ── 받은 그림 넣기 (없는 그림은 코드 그림으로) ──
import json,re,base64
G3=os.environ.get('ART3',R+'/art_src/td3')+'/gen'; got={}
if os.path.isdir(G3):
    for fn in sorted(os.listdir(G3)):
        if fn.endswith('.webp'): got[fn[:-5]]='data:image/webp;base64,'+base64.b64encode(open(G3+'/'+fn,'rb').read()).decode()
meta=json.load(open(G3+'/meta.json')) if os.path.exists(G3+'/meta.json') else {}
m=re.search(r'const ART_SRC = (\{.*?\});',s); src=json.loads(m.group(1)); [src.pop(k,None) for k in('card_huangzhong','card_zhuge')]; src.update(got)
s=s[:m.start()]+'const ART_SRC = '+json.dumps(src,separators=(',',':'))+';\nconst ART_K = '+json.dumps(meta)+';'+s[m.end():]
rep("if (k === 'bg_map') BG = null; };","if (k.startsWith('map_')) BG = null; for (const q in EICON) delete EICON[q]; };")
rep("  if (ART.bg_map) { g.drawImage(ART.bg_map, 0, 0, W, H); return; }","  { const ma = ART['map_' + CUR.mapKey]; if (ma) { g.drawImage(ma, 0, 0, W, H); return; } }")
rep("  const w = im.width * h / im.height;\n","  h *= ART_K[key] || 1; const w = im.width * h / im.height;\n")
rep("const ENART = { grunt: 'enemy_grunt', runner: 'enemy_rider', shield: 'enemy_shield', lubu: 'boss_lubu' };","const ENART = { grunt: 'enemy_grunt', runner: 'enemy_rider', shield: 'enemy_shield', archer: 'enemy_archer', taoist: 'enemy_taoist', paper: 'enemy_paper', bandit: 'boss_bandit', zhangbao: 'boss_zhangbao', lubu: 'boss_lubu' };")
rep("const ENH = { grunt: 62, runner: 82, shield: 66, lubu: 150 };","const ENH = { grunt: 66, runner: 86, shield: 70, archer: 66, taoist: 72, paper: 62, bandit: 118, zhangbao: 122, lubu: 150 };")
rep("  const key = `hero_${t.k}_${t.act > 0.3 ? 1 : 0}`, grow","  const k1 = `hero_${t.k}_1`, one = !ART[k1], key = t.act > 0.3 && !one ? k1 : `hero_${t.k}_0`, grow")
rep("shadow(t.x, t.y, 24); sprite(key, t.x, t.y + 2, h, t.face); top","shadow(t.x, t.y, 26); if (one && t.act > 0) { const q = Math.sin(t.act * Math.PI); ctx.save(); ctx.translate(t.x + t.face * q * 12, t.y + 2); ctx.rotate(t.face * q * 0.24); ctx.translate(-t.x, -t.y - 2); sprite(key, t.x, t.y + 2, h, t.face); ctx.restore(); } else sprite(key, t.x, t.y + 2, h, t.face); top")
rep("const h = (100 + 4 * (t.lv - 1)) * grow *","const h = (114 + 4 * (t.lv - 1)) * grow * (HSCALE[t.k] || 1) *")
rep("function actor(x, y, s, o) {","function actor(x, y, s, o) { const ak = ENART[o.look] ? ENART[o.look] + '_0' : `hero_${o.look}_0`; if (ART[ak]) { shadow(x, y, 26 * s / 1.6); sprite(ak, x, y + Math.sin(o.anim * 2.4) * 1.2, 108 * s, o.face); return; } s *= 0.92;")
rep("    if (type === 'runner') { pony(","    const ia = ART[ENART[type] + '_0']; if (ia) { const ih = type === 'runner' || type === 'lubu' ? 118 : 150; ctx.drawImage(ia, 48 - ia.width * ih / ia.height / 2, 6, ia.width * ih / ia.height, ih); }\n    else if (type === 'runner') { pony(")
rep("function drawCastleFx() {\n  for (const [fx, fy] of","function drawCastleFx() {\n  if (!ART['map_' + CUR.mapKey]) for (const [fx, fy] of")
OUT=os.environ.get('OUT3',R+'/td3/index.html'); open(OUT,'w',encoding='utf-8').write(s); print('조립 완료',len(s)//1024,'KB · 받은 그림',len(got))
open(H+'/td3.js','w',encoding='utf-8').write(re.findall(r'<script>(.*?)</script>',s,re.S)[-1])
