load('stub.js'); load('td2.js');
const T=window.TD, K=['guanyu','zhaoyun','zhuge','zhangfei','huangzhong'];
const L0={zhuge:1,zhangfei:3,guanyu:4,zhaoyun:0,huangzhong:2};
const BEST={ grunt:{zhuge:1,zhangfei:3,guanyu:4,zhaoyun:0,huangzhong:2}, runner:{zhangfei:3,zhuge:4,guanyu:6,zhaoyun:1,huangzhong:2}, shield:{guanyu:4,zhangfei:1,zhaoyun:0,zhuge:3,huangzhong:2}, archer:{zhaoyun:0,guanyu:6,zhangfei:3,huangzhong:2,zhuge:4}, taoist:{huangzhong:2,zhuge:3,guanyu:4,zhaoyun:0,zhangfei:1} };
const dist=(e,x,y)=>Math.hypot(e.x-x,e.y-y);
function smartUlt(t){ const G=T.G,R=T.GENS[t.k].range*80*1.4; const near=G.enemies.filter(e=>e.hp>0&&e.d>0&&dist(e,t.x,t.y)<R).length, boss=G.enemies.some(e=>e.boss&&e.hp>0); if(t.k==='huangzhong'?G.enemies.some(e=>e.d>100):near>=3||(near&&boss)) T.ult(t); }
function skills(){ const G=T.G; for(const k of ['fire','rock']) if(G.cd[k]<=0){ let b=null,bn=0; for(const e of G.enemies){ if(e.d<150)continue; const n=G.enemies.filter(o=>dist(o,e.x,e.y)<70).length+(e.boss?5:0)+e.d/2000; if(n>bn){bn=n;b=e;} } if(b&&bn>=4) T.castSkill(k,b.x,b.y-10);} }
// 판 하나. o: max 장수 수, layout(D)->{장수:칸}, ult, sk, up
function run(o){
  T.newGame('build'); const G=T.G; G.endless=false; let th=0; const log=[]; let prev=20;
  const order=o.order||['zhuge','zhangfei','huangzhong','guanyu','zhaoyun'];
  function plan(){ const D=T.waveDef(G.wave+1), L=o.layout(D);
    for(const k of order){ if(G.towers.length>=(o.max||5))break; if(!T.towerOf(k)&&G.gold>=T.GENS[k].cost){ let p=L[k]; if(p===undefined||T.towerAt(p)) p=T.PADS.findIndex((_,i)=>!T.towerAt(i)); T.place(p,k);} }
    if(o.move!==false) for(const k of order){ const t=T.towerOf(k); if(t&&L[k]!==undefined&&t.pad!==L[k]) T.move(t,L[k]); }
    if(o.up!==false&&(G.towers.length>=(o.max||5))) for(let r=0;r<4;r++){ const pri=o.pri?o.pri(D):order; const t=pri.map(T.towerOf).find(t=>t&&t.lv<T.MAXLV&&T.upCost(t)<=G.gold); if(t)T.upgrade(t); else break; }
  }
  let guard=0;
  while(G.state!=='over'&&G.state!=='win'&&guard++<200000){
    if(G.state==='build'){ plan(); T.startWave(); if(G.state==='build'){G.state='over';} }
    T.update(1/20); th+=1/20;
    if(th>1){ th=0; if(o.ult!==false) G.towers.forEach(smartUlt); if(o.sk!==false) skills(); }
    if(G.state!=='wave'){ log.push(prev-G.castle); prev=G.castle; }
  }
  return {win:G.state==='win',wave:G.wave,castle:G.castle,stars:G.stars,log,gold:G.gold,lv:G.towers.map(t=>t.lv).join('')};
}
function many(name,mk,n=30){ const r=[];for(let i=0;i<n;i++)r.push(run(mk())); const av=f=>(r.reduce((a,x)=>a+f(x),0)/n).toFixed(1);
  const leak=[];for(let w=0;w<10;w++){const v=r.filter(x=>x.log.length>w).map(x=>x.log[w]);leak.push(v.length?(v.reduce((a,b)=>a+b,0)/v.length).toFixed(1):'-');}
  print(name.padEnd(16),'승률',Math.round(100*r.filter(x=>x.win).length/n)+'%','평균웨이브',av(x=>x.wave),'성문',av(x=>x.castle),'별',av(x=>x.stars),'| 누수',leak.join(' '),'| 강화',r[0].lv,'남은금',r[0].gold); }
const rndL=()=>{const p=[0,1,2,3,4,5,6].sort(()=>Math.random()-.5);const L={};K.forEach((k,i)=>L[k]=p[i]);return L;};
const best=D=>BEST[D.main]||L0;
