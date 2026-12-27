// 손맛 온라인 반복 자동 검수 (Node 18 이상, Playwright)
//   npm i playwright && npx playwright install chromium
//   node run.mjs                          기사·요정·법사 기능 검수 + 기사 집단 전투, PC와 폰 크기
//   node run.mjs --repeat 5 --what func   기능 검수만 5번
//   node run.mjs --cls mage --lv 25 --mob ogolem --what crowd --sec 30 --device phone
//   node run.mjs --build space --space e12 --what crowd   새 공간 엔진 시험판 (space 를 빼면 같은 판의 기존 엔진)
//   node run.mjs --base http://localhost:8000/   내려받은 저장소를 직접 띄워 시험
// 가짜 서버만 쓰므로 정식 서버에 부하가 없습니다. 한 번에 창 하나만 엽니다. 정식 서버로 나가는 요청이 보이면 막고 실패로 적습니다.
import{chromium}from'playwright';
import fs from'node:fs';
const a=process.argv.slice(2),opt=(k,d)=>{const i=a.indexOf('--'+k);return i<0?d:a[i+1]};
const BASE=opt('base','https://ab34924879-afk.github.io/sonmat-online/'),REP=Math.max(1,Math.min(50,+opt('repeat',1))),SEC=Math.max(5,Math.min(60,+opt('sec',20))),OUT=opt('out','qa-result.json');
const list=(v,all)=>v=='all'?all:v.split(','),what=opt('what','both'),proxy=process.env.HTTPS_PROXY||process.env.https_proxy;
const CLS=list(opt('cls','all'),['knight','elf','mage']),DEV=list(opt('device','all'),['pc','phone']);
const jobs=[];
for(let n=1;n<=REP;n++)for(const d of DEV)CLS.forEach((c,i)=>{if(what!='crowd')jobs.push({n,d,c,w:'func'});if(what!='func'&&(i==0||what=='crowd'))jobs.push({n,d,c,w:'crowd'})});
const VIEW={pc:{viewport:{width:1366,height:768}},phone:{viewport:{width:915,height:412},deviceScaleFactor:2,hasTouch:true,isMobile:true,userAgent:'Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Mobile Safari/537.36'}};
const LIVE=/sonmat-online[^/]*\.(firebasedatabase\.app|firebaseio\.com|cloudfunctions\.net)|projects\/sonmat-online\b/;
const browser=await chromium.launch({headless:!a.includes('--show'),proxy:proxy?{server:proxy,bypass:'localhost,127.0.0.1'}:undefined,args:['--enable-precise-memory-info']});
const all=[];let bad=0;
for(const j of jobs){const ctx=await browser.newContext(VIEW[j.d]),p=await ctx.newPage(),out=[],errs=[];
  await ctx.route(u=>LIVE.test(u.href),r=>{out.push(r.request().url().slice(0,120));r.abort()});p.on('pageerror',e=>errs.push(e.message));
  const q=new URLSearchParams({cls:j.c,lv:opt('lv','15'),enh:opt('enh','3'),auto:j.w,sec:String(SEC),gfx:'0',drsmin:'1'});if(opt('mob'))q.set('mob',opt('mob'));if(opt('space'))q.set('space',opt('space'));if(opt('build'))q.set('build',opt('build'));
  let r=null,err='';try{await p.goto(BASE.replace(/\/?$/,'/')+'qa/play.html?'+q,{waitUntil:'load',timeout:120000});await p.waitForFunction(()=>document.body&&document.body.dataset.qa=='done'||/^QA 실패/.test(document.title),null,{timeout:240000+SEC*8000,polling:500});r=await p.evaluate(()=>window.QA&&QA.report())}catch(e){err=String(e).slice(0,300)}
  if(!r&&!err)err=await p.title();
  const f=r?r.기능.filter(x=>x.결과=='실패'):[],fail=!r||f.length>0||r.오류.length>0||r.정식서버차단.length>0||out.length>0||errs.length>0;if(fail)bad++;
  all.push({회차:j.n,기기:j.d,직업:j.c,종류:j.w,결과:fail?'실패':'통과',보고:r,멈춤:err,정식서버요청:out,페이지오류:errs});fs.writeFileSync(OUT,JSON.stringify(all,null,1));
  console.log(`${fail?'실패':'통과'} ${j.n}회 ${j.d} ${j.c} ${j.w}: ${r?r.요약:err}`);for(const x of f)console.log('   - '+x.시험+': '+x.내용+(x.보정결과=='통과'?' [느린 화면을 감안하면 통과]':''));
  if(r)for(const x of r.성능)console.log(`   ${x.시험}: 평균 ${x.평균FPS}FPS, 하위1% ${x.하위1퍼센트FPS}, p95 ${x.프레임p95ms}ms, 최장 ${x.최장프레임ms}ms, 메모리 ${x.메모리MB}MB${x.참고?' (소프트웨어 그리기, 실제 기기 값 아님)':''}`);
  await ctx.close()}
await browser.close();console.log(`${jobs.length}개 가운데 실패 ${bad}개. 자세한 기록: ${OUT}`);process.exit(bad?1:0);
