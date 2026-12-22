load('sim.js');
// 한 주제 웨이브만: 배치 L, 장수 단계 lv 로 새어 나간 수
function test(th,L,lv,reps,ks){ let s=0; for(let r=0;r<reps;r++){ T.newGame('build'); const G=T.G; G.gold=1e6; for(const k of (ks||K)){ T.place(L[k],k); T.towerOf(k).lv=lv; } G.wave=5; G.plan[5]={...T.THEMES[th],main:th}; G.castle=G.castleMax=9999; T.startWave(); let n=0; while(G.state==='wave'&&n++<6000)T.update(1/20); s+=9999-G.castle; } return s/reps; }
const th=arguments[0], base=+arguments[1]; T.HPG.base=base;
const rs=[]; for(let i=0;i<70;i++){const L=rndL(); rs.push([test(th,L,2,3),L]);} rs.sort((a,b)=>a[0]-b[0]);
const top=rs.slice(0,6).map(r=>[test(th,r[1],2,8),r[1]]).sort((a,b)=>a[0]-b[0]);
const nm=['숲왼','굽이왼','언덕중','다리목','굽이오','언덕오','숲오'], q=f=>rs[Math.floor(f*69)][0].toFixed(1);
const c=T.THEMES[th].q[0][1]; const N=T.THEMES[th].q.reduce((a,x)=>a+x[1],0);
let noC=0; const cn=K.find(k=>T.GENS[k].st===th); noC=test(th,top[0][1],2,8,K.filter(k=>k!==cn));
print(th.padEnd(7),'적',N,'| 샌 수 최고',top[0][0].toFixed(1),'중간',q(.5),'최악',q(1),'| 상성 장수 빼면',noC.toFixed(1),'|',K.map(k=>T.GENS[k].name+':'+nm[top[0][1][k]]).join(' '), JSON.stringify(top[0][1]));
