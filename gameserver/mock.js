/* 시험용 사본에서 게임보다 먼저 도는 파일: 저장은 메모리에만 두고, 바깥 서버(Firebase 포함) 접속은 모두 막고, 게임 서버와 잇는 통로를 만든다.
   주소 뒤 #계정/통로 : 통로가 ws:포트면 진짜 WebSocket, 없으면 바깥 페이지(시험 페이지) 안에서 도는 서버와 postMessage로 잇는다. */
(()=>{
const[ACC='t-knight',VIA='']=decodeURIComponent(location.hash.slice(1)).split('/'),ch=MMOCHARS.make(ACC)||MMOCHARS.make('t-knight'),f=ch.cls=='elf'||ch.cls=='mage';
const BTN={knight:['sk:main','sk:dash','sk:whirl','sk:dawn',null],elf:['sk:main','sk:rain','sk:sight','sk:edge',null],mage:['sk:main','sk:farrow','sk:thunder','sk:star',null]}[ch.cls];
const slot=Object.assign({},ch,{hot:['hp','hp2','mp','spd','ret','enh',...BTN].concat(Array(25).fill(null)).slice(0,25),tsk:BTN,hotV2:1,hp:999,mp:999,tp:0,ret:0,gender:f?'f':'m',hpF:ch.lv,tut:0,grad:1,buffs:[],inv:{bag:ch.bag.slice(),eq:{...ch.eq}},wv:4,pos:{x:436,y:272}});
const mem=o=>{const m=new Map(Object.entries(o));return{getItem:k=>m.has(String(k))?m.get(String(k)):null,setItem:(k,v)=>{m.set(String(k),String(v))},removeItem:k=>{m.delete(String(k))},clear:()=>m.clear(),key:i=>[...m.keys()][i]??null,get length(){return m.size}}};
const box=JSON.stringify({v:2,slots:[slot,null,null]});
const L=mem({'ashen-frontier-accounts':JSON.stringify({test01:{h:'x'}}),'sonmat-policy-agree':JSON.stringify({test01:{v:'2026-12-20-r2',t:1}}),'ashen-frontier-proto-v1:test01':box,'af-cbase:test01':'u0','af-grow:test01':'x'}),SS=mem({'af-acct':'test01','af-slot':'0','af-srv':'yeomyeong','af-cloud':JSON.stringify({id:'test01',uid:ACC,tok:'t',rt:'r',exp:Date.now()+864e5})});
Object.defineProperty(window,'localStorage',{value:L,configurable:true});Object.defineProperty(window,'sessionStorage',{value:SS,configurable:true});window.__Q='';window.__BLK=[];window.__ERR=[];
addEventListener('error',e=>{if(e.message)__ERR.push(e.message+' @'+e.lineno)});addEventListener('unhandledrejection',e=>__ERR.push('P:'+(e.reason&&e.reason.message||e.reason)));
const own=u=>{try{const x=new URL(u&&u.url||u,document.baseURI);return x.protocol=='blob:'||x.protocol=='data:'||x.origin==new URL(document.baseURI).origin}catch(e){return false}},no=u=>{window.__BLK.push(String(u&&u.url||u).slice(0,80))};
let ut=0,saved=box;const res=(o,st=200)=>new Response(JSON.stringify(o),{status:st,headers:{'Content-Type':'application/json'}}),f0=window.fetch.bind(window),WS=window.WebSocket;
window.fetch=async(u,o={})=>{if(own(u))return f0(u,o);const s=String(u&&u.url||u),M=o.method||'GET';
 if(s.includes('firebasedatabase.app'))return res(null);
 if(s.includes('/documents/saves/')){if(M=='PATCH'){saved=JSON.parse(o.body).fields.data.stringValue;ut++}return res({updateTime:'u'+ut,fields:{data:{stringValue:saved}}})}
 if(s.includes('googleapis.com'))return res({error:{status:'NOT_FOUND',message:'NOT_FOUND'}},404);no(s);throw new TypeError('blocked in test')};
window.EventSource=function(){this.readyState=1;this.addEventListener=()=>{};this.close=()=>{}};
const X=XMLHttpRequest.prototype.open;XMLHttpRequest.prototype.open=function(m,u,...a){if(!own(u)){no(u);throw new Error('blocked in test')}return X.call(this,m,u,...a)};
window.WebSocket=function(u){no(u);throw new Error('blocked in test')};navigator.sendBeacon=u=>{no(u);return false};
Element.prototype.requestFullscreen=function(){return Promise.resolve()};Element.prototype.webkitRequestFullscreen=function(){};for(const k of['fullscreenElement','webkitFullscreenElement'])Object.defineProperty(document,k,{get:()=>document.documentElement,configurable:true});
/* ---------- 게임 서버와 잇는 통로 ---------- */
const io=window.__IO={in:0,out:0,nin:0,nout:0,cut:false};let on,st,stop=false;
const got=s=>{io.in+=s.length;io.nin++;on(JSON.parse(s))};
if(VIA.startsWith('ws:')){let w=null,back=500;const dial=()=>{if(stop||io.cut)return setTimeout(()=>stop||dial(),300);w=new WS('ws://127.0.0.1:'+VIA.slice(3));w.onopen=()=>{back=500;st(true)};w.onmessage=e=>got(e.data);w.onclose=()=>{st(false);if(!stop)setTimeout(dial,back=Math.min(8000,back*1.6))}};
 /* 화면을 껐다 켜면 끊긴 줄 모르고 있을 수 있어서, 돌아오자마자 확인한다 */document.addEventListener('visibilitychange',()=>{if(!document.hidden&&w&&w.readyState>1){back=500;dial()}});
 window.MMOLINK={open(a,b){on=a;st=b;dial()},send(o){if(w&&w.readyState==1){const s=JSON.stringify(o);io.out+=s.length;io.nout++;w.send(s)}},stop(){stop=true;w&&w.close()}};io.drop=()=>w.close()}
else{addEventListener('message',e=>{if(e.source!==parent||!e.data||!e.data.mmo)return;const d=e.data;if(d.up!=null)st(d.up);else got(d.s)});
 window.MMOLINK={open(a,b){on=a;st=b;parent.postMessage({mmo:1,open:ACC},'*')},send(o){const s=JSON.stringify(o);io.out+=s.length;io.nout++;parent.postMessage({mmo:1,s},'*')},stop(){stop=true}}}
const say=m=>{if(parent!==window)parent.postMessage(Object.assign({src:'mmo-test'},m),'*')};
(async()=>{const wait=ms=>new Promise(r=>setTimeout(r,ms));for(let i=0;i<400&&!window.__ev;i++)await wait(300);if(!window.__ev)return say({fail:1});const ev=window.__ev;for(let i=0;i<300&&!ev('started');i++)await wait(250);
 ev('P.tut=0;0');const skip=setInterval(()=>{for(const x of document.querySelectorAll('button'))if(x.textContent.trim()=='건너뛰기'&&x.offsetParent)x.click()},400);setTimeout(()=>clearInterval(skip),15000);
 if(!window.MMO)return;MMO.start(MMOLINK);for(let i=0;i<80&&!MMO.on;i++)await wait(250);window.__READY=MMO.on;say(MMO.on?{ready:1}:{fail:1});
 let n=0,long=0,last=0,G=[];const fr=x=>{const g=x-last;if(last&&!document.hidden&&g<3000){n++;G.push(g);if(g>100)long++}last=x;requestAnimationFrame(fr)};requestAnimationFrame(fr);let t=performance.now();
 window.__PERF=()=>{const s=G.slice().sort((a,b)=>a-b),l=MMO.lat.slice().sort((a,b)=>a-b);return{fps:s.length?Math.round(1000/(s.reduce((a,b)=>a+b,0)/s.length)):0,p95:Math.round(s[s.length*.95|0]||0),long,lat:Math.round(l[l.length>>1]||0),lat95:Math.round(l[l.length*.95|0]||0),in:io.in,out:io.out}};
 setInterval(()=>{if(G.length>20000)G=G.slice(-10000);say({perf:window.__PERF(),err:__ERR.slice(0,3)})},3000)})()})();
