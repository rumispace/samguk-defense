load('sim.js');
Object.assign(BEST,{ grunt:{zhuge:1,zhangfei:4,guanyu:6,zhaoyun:3,huangzhong:2}, runner:{zhangfei:4,zhaoyun:1,zhuge:2,guanyu:3,huangzhong:5}, shield:{guanyu:1,zhaoyun:4,zhangfei:3,zhuge:2,huangzhong:5}, archer:{zhaoyun:1,guanyu:6,zhangfei:4,huangzhong:0,zhuge:2}, taoist:{huangzhong:2,guanyu:1,zhangfei:4,zhaoyun:3,zhuge:5}});
Object.assign(L0,{zhuge:2,zhangfei:4,guanyu:1,zhaoyun:3,huangzhong:5});
const c=JSON.parse(arguments[0]); T.HPG.base=c.b;T.HPG.v=c.v;T.HPG.lin=c.l;T.ULTMUL.v=c.u;T.SKILLS.rock.dmg=c.r;T.SKILLS.fire.dmg=c.f;T.EN.lubu.hp=c.boss;T.ECO.start=c.s;T.ECO.clear=c.e;T.ECO.clearK=c.k;
const CN={grunt:'zhuge',runner:'zhangfei',shield:'guanyu',archer:'zhaoyun',taoist:'huangzhong'};
// 예고를 보는 사람: 다음 주제의 상성 장수부터 사고, 강화도 그 장수부터
const base=run; const T0=['guanyu','huangzhong','zhangfei','zhuge','zhaoyun'];
function smart(D){const c0=CN[D.main];return c0?[c0,...T0.filter(k=>k!==c0)]:T0;}
run=function(o){ if(!o.smart) return base(o); o.order=T0.slice(); const lay=o.layout; o.layout=D=>{ const n=smart(D); o.order.splice(0,5,...n); return lay(D);}; o.pri=smart; return base(o); };
let out=[JSON.stringify(c)]; const pr=print; print=(...a)=>out.push(a.join(' '));
many('예고 보고 대응',()=>({layout:best,smart:1}),24);
many('좋은자리 고정',()=>({layout:()=>L0,move:false}),24);
many('아무데나',()=>{const L=rndL();return{layout:()=>L,move:false,order:K.slice().sort(()=>Math.random()-.5)}},24);
many('한명 관우',()=>({layout:()=>L0,max:1,order:['guanyu']}),8);
many('세명',()=>({layout:best,max:3,smart:1}),12);
many('필살·계책 없음',()=>({layout:best,smart:1,ult:false,sk:false}),12);
pr(out.join('\n'));
