var noop=function(){};
var P=new Proxy(function(){},{get(t,k){ if(k===Symbol.toPrimitive)return()=>0; if(k==='width'||k==='height')return 100; return P;},set(){return true},apply(){return P}});
var window=globalThis; window.TD=null;
var document={getElementById:()=>({getContext:()=>P,addEventListener:noop,style:{},width:1,height:1}),createElement:()=>({getContext:()=>P,style:{}}),addEventListener:noop,body:{},documentElement:{style:{}}};
var _ls={};var localStorage={getItem:k=>_ls[k]??null,setItem:(k,v)=>{_ls[k]=v}};
var Image=function(){};var addEventListener=noop,requestAnimationFrame=noop,setInterval=noop,setTimeout=noop;
var performance={now:()=>0};var innerWidth=1280,innerHeight=720,devicePixelRatio=1;var navigator={};var location={search:'',href:''};
