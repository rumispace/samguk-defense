// 제1장 난이도 재기:  jsc sim.js -- <normal|clumsy|one> <장 수> [전투별 hp 배율 JSON]
load('../td2_sim/stub.js'); load('td3.js');
const [mode, N, cfg] = [arguments[0], +arguments[1], arguments[2] ? JSON.parse(arguments[2]) : null];
const T = TD; if (cfg) T.STAGES.forEach((s, i) => { s.hp = cfg[i]; });
const PREF = { sol: ['hill', 'forest', 'plain'], liubei: ['plain', 'bridge', 'forest', 'hill'], guanyu: ['plain', 'bridge', 'forest', 'hill'], zhangfei: ['plain', 'bridge', 'forest', 'hill'], zhaoyun: ['plain', 'bridge', 'forest', 'hill'], militia: ['bridge', 'forest', 'plain', 'hill'] };
function setup() {
  const G = T.G, order = mode === 'one' ? ['guanyu'] : T.KEYS.filter(k => k !== 'militia').concat(T.KEYS.includes('militia') ? ['militia', 'militia', 'militia'] : []);
  for (const k of order) { if (T.outOf(k)) continue; let free = T.PADS.map((_, i) => i).filter(i => !T.towerAt(i)); if (!free.length) break;
    if (mode === 'clumsy') free.sort(() => Math.random() - .5); else free.sort((a, b) => PREF[k].indexOf(T.PADT[a]) - PREF[k].indexOf(T.PADT[b]) + (Math.random() - .5) * .6);
    T.place(free[0], k); }
}
function spend() { const G = T.G; for (let q = 0; q < 6; q++) { const c = G.towers.filter(t => t.lv < T.MAXLV && T.upCost(t) <= G.gold && (t.k !== 'militia')).sort((a, b) => T.upCost(a) - T.upCost(b)); if (!c.length) return; T.upgrade(c[0]); } }
function battle(n) {
  T.newGame('build', n); const G = T.G; let t = 0, react = mode === 'clumsy' ? 5 : 2, wait = {}, sk = 0;
  while (G.state !== 'over' && G.state !== 'win' && t < 1500) {
    if (G.state === 'build') { setup(); spend(); T.startWave(); }
    T.update(0.05); t += 0.05;
    G.towers.forEach(o => { const u = T.ULT[o.k]; if (u && o.sp >= u.need) { wait[o.k] = (wait[o.k] || 0) + 0.05; if (wait[o.k] > react) { if (T.ult(o)) wait[o.k] = 0; } } });
    sk -= 0.05; if (sk <= 0) { sk = react; for (const k of T.CUR.skills) if (G.cd[k] <= 0) { const es = G.enemies.filter(e => e.hp > 0 && e.d > 80); let b = null, bn = 0; es.forEach(e => { const m = es.filter(o => Math.hypot(o.x - e.x, o.y - e.y) < 80).length + (e.boss ? 5 : 0); if (m > bn) { bn = m; b = e; } }); if (bn >= 4) T.castSkill(k, b.x, b.y); } }
  }
  return { win: G.state === 'win', st: G.stars, hp: G.castle, w: G.wave, t, leak: JSON.stringify(G.leak) };
}
const R = T.STAGES.map(() => ({ w: 0, st: 0, hp: 0, tries: 0, wave: 0, t: 0, lost: {} }));
for (let c = 0; c < N; c++) {
  T.setSV({ i: 0, lv: {}, bond: {}, kills: {}, retry: {}, pts: 0, items: [], stars: [], flags: { spare: c % 2 ? 'yes' : 'no' }, talked: {} });
  for (let n = 0; n < T.STAGES.length; n++) { let r, k = 0; do { r = battle(n); if (!k) { R[n].w += r.win; R[n].st += r.win ? r.st : 0; R[n].hp += r.hp; R[n].wave += r.w; R[n].t += r.t; if (!r.win) R[n].lost[r.w] = (R[n].lost[r.w] || 0) + 1; } k++; } while (!r.win && k < 5); R[n].tries += k;
    const S = T.SV; if (!r.win) { S.pts += 1; S.retry[n] = 0; } const ks = ['liubei', 'guanyu', 'zhangfei', ...(n >= 2 ? ['sol'] : [])]; ks.forEach(k => S.bond[k] = Math.min(4, n + 1));
    for (;;) { ks.sort((a, b) => (S.lv[a] || 1) - (S.lv[b] || 1)); const k = ks[0], q = S.lv[k] || 1; if (q >= 5 || S.pts < q) break; S.pts -= q; S.lv[k] = q + 1; } }
}
print(`${mode}: ` + R.map((r, i) => `${i + 1} first ${Math.round(100 * r.w / N)}% star${(r.st / Math.max(1, r.w)).toFixed(1)} gate${(r.hp / N).toFixed(0)} tries${(r.tries / N).toFixed(1)} ${Math.round(r.t / N)}s lost${JSON.stringify(r.lost)}`).join(' | '));
