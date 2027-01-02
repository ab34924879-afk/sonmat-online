'use strict';
/* 폰 연결과 터치 입력. GPT가 만든 joint-nav.cjs의 연결 방식을 그대로 옮긴 것.
   기기 번호는 메모리에서만 쓰고 적지 않는다. 내가 만든 탭과 연결만 지운다. */
const fs=require('fs'),path=require('path'),cp=require('child_process'),assert=require('assert/strict');
let chromium;for(const m of['playwright','playwright-core'])try{chromium=require(m).chromium;break}catch{}
if(!chromium)throw Error('playwright-core가 없습니다. 이 폴더에서: npm install --no-save playwright-core');
const PHONES=[{name:'A165',re:/^SM-A165/,id:'test1'},{name:'S21+',re:/^SM-G996/,id:'test3'},{name:'Flip4',re:/^SM-F721/,id:'test3'}];
const wait=ms=>new Promise(r=>setTimeout(r,ms)),arg=(k,d)=>{const a=process.argv.find(x=>x.startsWith('--'+k+'='));return a?a.slice(k.length+3):process.argv.includes('--'+k)?true:d};
const pc=!!arg('pc',false),adb=process.env.PAL_ADB||'adb',PORT=String(process.env.PAL_ADB_PORT||5037);
const cmd=(...a)=>cp.execFileSync(adb,['-P',PORT,...a],{timeout:9000,stdio:['ignore','pipe','pipe'],windowsHide:true}).toString().trim();
function logger(dir){const t0=Date.now(),f=path.join(dir,'data.jsonl');return(k,v)=>{const r=JSON.stringify({ms:Date.now()-t0,k,v});fs.appendFileSync(f,r+'\n');if(k!=='sample')console.log(r.slice(0,1500))}}
function pick(names){const all=PHONES.filter(p=>names.includes(p.name)).map(p=>({...p}));assert.equal(all.length,names.length,'폰 이름: '+PHONES.map(p=>p.name).join(', '));if(pc)return all;
  const L=cmd('devices','-l').split(/\r?\n/).map(l=>l.match(/^(\S+)\s+device\s+.*model:(\S+)/)).filter(Boolean).map(m=>({sn:m[1],model:m[2].replaceAll('_','-')}));
  for(const p of all){const a=L.filter(q=>p.re.test(q.model)&&!/[.:]/.test(q.sn));assert.equal(a.length,1,p.name+'이(가) 한 대로 보이지 않습니다. USB 디버깅 허용과 잠금을 확인하세요');p.cmd=(...x)=>cmd('-s',a[0].sn,...x);assert(p.re.test(p.cmd('shell','getprop','ro.product.model')))}return all}
async function open(p,port,{size={width:800,height:360},init}={}){
  p.origin='http://127.0.0.1:'+port;
  if(pc){p.browser=await chromium.launch();p.ctx=await p.browser.newContext({viewport:size,hasTouch:true,isMobile:true,deviceScaleFactor:1,serviceWorkers:'block'});p.page=await p.ctx.newPage()}
  else{p.fwd=p.cmd('forward','tcp:0','localabstract:chrome_devtools_remote');assert(/^\d+$/.test(p.fwd),'폰에서 Chrome을 한 번 열어 주세요');const ep='tcp:'+port;assert(!p.cmd('reverse','--list').split(/\s/).includes(ep));p.cmd('reverse','--no-rebind',ep,ep);p.rev=ep;
    p.browser=await chromium.connectOverCDP('http://127.0.0.1:'+p.fwd,{timeout:15000});p.page=await p.browser.contexts()[0].newPage()}
  const t=p.page;t.setDefaultTimeout(30000);p.errs=[];t.on('pageerror',e=>p.errs.length<50&&p.errs.push(e.message.slice(0,200)));
  await t.route('**/*',r=>new URL(r.request().url()).origin===p.origin?r.continue():r.abort());if(init)await t.addInitScript(init);
  p.cdp=await t.context().newCDPSession(t);p.n={tap:0,drag:0,covered:0,direct:0};
  const send=(type,pts)=>p.cdp.send('Input.dispatchTouchEvent',{type,touchPoints:pts.map(([x,y])=>({x,y,id:1}))});
  p.tap=async(x,y)=>{p.n.tap++;await send('touchStart',[[x,y]]);await wait(40);await send('touchEnd',[])};
  /* 몬스터를 누르고 30px 끌면 공격이 이어진다 (게임의 진짜 조작) */
  p.drag=async(x,y)=>{p.n.drag++;await send('touchStart',[[x,y]]);await wait(30);await send('touchMove',[[x+16,y+4]]);await wait(20);await send('touchMove',[[x+32,y+8]]);await wait(20);await send('touchEnd',[])};
  return p}
/* 화면에서 그 몬스터가 실제로 눌리는 자리를 찾는다. fn: 게임 안에서 식을 셈하는 함수 이름, sel: 몬스터를 고르는 식 */
const spot=sel=>`(()=>{const m=mobs.find(m=>!m.dead&&(${sel}));if(!m)return null;const b=cv.getBoundingClientRect(),[X,Y]=iso(m.x,m.y),h=tapH(m);for(const k of[.45,.7,.25,.9,.1])for(const dx of[0,-12,12,-22,22]){const x=X*ZM+dx,y=(Y-h*k)*ZM,cx=b.left+x,cy=b.top+y;if(x<4||y<4||x>b.width-40||y>b.height-12)continue;if(document.elementFromPoint(cx,cy)!==cv)continue;if(mobAt(x,y,true)===m)return[cx,cy]}return 0})()`;
/* 돌려주는 값: 'touch' 터치로 침, 'direct' 가려져서 함수로 침, null 없음 */
async function attack(p,ev,sel){const held=await ev(`!!(mobHold&&mobHold.lockT&&!mobHold.dead&&(m=>${sel})(mobHold))`);if(held)return'held';const s=await ev(spot(sel));if(s===null)return null;if(s){await p.drag(s[0],s[1]);await wait(60);if(await ev(`!!(mobHold&&!mobHold.dead)`))return'touch'}else p.n.covered++;
  p.n.direct++;await ev(`(()=>{const m=mobs.find(m=>!m.dead&&(${sel}));m&&atkLock(m,true);return 1})()`);return'direct'}
async function walk(p,ev,x,y){const s=await ev(`(()=>{const b=cv.getBoundingClientRect(),[X,Y]=iso(${x},${y}),w=b.width,h=b.height;let dx=X*ZM-w/2,dy=Y*ZM-h/2;const k=Math.min(1,w*.3/Math.max(1,Math.abs(dx)),h*.28/Math.max(1,Math.abs(dy)));const q=[w/2+dx*k,h/2+dy*k];return document.elementFromPoint(b.left+q[0],b.top+q[1])===cv&&!mobAt(q[0],q[1],true)?[b.left+q[0],b.top+q[1]]:0})()`);if(s)await p.tap(s[0],s[1]);return!!s}
async function shut(ps){let clean=true;for(const p of ps){const s=async f=>{try{await Promise.race([Promise.resolve().then(f),wait(5000).then(()=>{throw 0})])}catch{clean=false}};
  if(p.page){await s(()=>p.page.evaluate(o=>{if(location.origin===o){sessionStorage.clear();localStorage.clear()}},p.origin));await s(()=>p.page.close({runBeforeUnload:false}))}if(p.browser)await s(()=>p.browser.close());if(p.rev)await s(()=>p.cmd('reverse','--remove',p.rev));if(p.fwd)await s(()=>p.cmd('forward','--remove','tcp:'+p.fwd))}return clean}
module.exports={pc,arg,wait,logger,pick,open,attack,walk,shut};
