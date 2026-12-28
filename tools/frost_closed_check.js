/* 서리 왕국 닫힘 확인. 실행: node tools/frost_closed_check.js [이전 빌드에서 DUMP=파일 로 남긴 값] (서버와 저장 데이터는 쓰지 않음) */
const{chromium}=require('playwright'),http=require('http'),fs=require('fs'),path=require('path'),root=path.join(__dirname,'..');
const k="requestAnimationFrame(loop);\n$('nameIn').value",raw=fs.readFileSync(root+'/index.html','utf8'),html=raw.replace(k,()=>"requestAnimationFrame(loop);window.__EV=c=>eval(c);\n$('nameIn').value");
if(html==raw)throw Error('시험용 연결 자리를 찾지 못함');
const TY={'.js':'text/javascript','.css':'text/css','.html':'text/html'};
const srv=http.createServer((q,r)=>{const f=path.join(root,decodeURIComponent(q.url.split('?')[0]).replace(/\/$/,'/index.html'));fs.readFile(f,(e,b)=>{if(e){r.writeHead(404);return r.end()}r.writeHead(200,{'Content-Type':TY[path.extname(f)]||'application/octet-stream'});r.end(f==path.join(root,'index.html')?html:b)})});
/* 자리만 다른 같은 캐릭터로 접속해 어디에서 시작하는지, 나머지가 그대로인지 */
const save=(pos,o)=>({lv:39,xp:12345,cls:'knight',clsLv:10,nm:'시험',gold:77777,aticket:3,ret:5,tp:5,hpF:39,inv:{bag:['w_practice'],eq:{w:'w_practice'}},wv:4,pos,...o});
const KEEP="JSON.stringify([P.lv,P.xp===GROW.load(39,12345)?12345:P.xp,P.gold,P.aticket,P.ret,P.tp,P.cls,P.clsLv,INV])";
(async()=>{await new Promise(r=>srv.listen(0,r));const port=srv.address().port,b=await chromium.launch(),errs=[];let n=0,ok=0;const T=(t,v,d)=>{n++;if(v)ok++;console.log(v?'ok  ':'NG  ',t,d===undefined?'':JSON.stringify(d))};
 const run=async(s,f)=>{const c=await b.newContext(),p=await c.newPage();
  await p.addInitScript(s=>{window.requestAnimationFrame=()=>0;window.setInterval=()=>0;/* 게임이 쓰는 난수를 고정해 몬스터 자리를 비교 */let r=7;Math.random=()=>(r=(r*16807)%2147483647)/2147483647;sessionStorage.setItem('af-acct','testacct');sessionStorage.setItem('af-offline','1');sessionStorage.setItem('af-slot','0');sessionStorage.setItem('af-srv','1');localStorage.setItem('ashen-frontier-accounts',JSON.stringify({testacct:{}}));if(s)localStorage.setItem('ashen-frontier-proto-v1:testacct',JSON.stringify({slots:[s,null,null]}))},s);
  await p.route(u=>!u.href.startsWith('http://localhost:'+port),r=>r.abort());p.on('pageerror',e=>errs.push(e.message));await p.goto(`http://localhost:${port}/index.html`,{waitUntil:'domcontentloaded',timeout:120000});await p.waitForFunction("typeof __EV!=='undefined'",null,{timeout:90000,polling:200});
  const o=await p.evaluate(c=>__EV(c),f);await c.close();return o};
 const at=`({x:P.x,y:P.y,ice:ISL[id(P.x|0,P.y|0)],lay:DLAY,zone:zoneOf(P.x,P.y),free:free(P.x,P.y,.26,false),keep:${KEEP}})`;
 const spots=await run(null,`({IKV:[IKV.x+1,IKV.y+2],IKP:[IKP.x-1.6,IKP.y+.9],FCE:[FCE.x+1.2,FCE.y+2.8],AP:[AP.x-1.6,AP.y+.9],DW:[DW.x+3,DW.y+3],OC:[OC.x+4,OC.y+4],IVC:[IVC.x+1.2,IVC.y+1.6],SOL:[C+1.5,C+3.5]})`);
 const P=q=>({x:q[0],y:q[1]}),keys=Object.keys(spots),got={};
 await Promise.all([0,1,2].map(async w=>{for(let i=w;i<keys.length;i+=3)got[keys[i]]=await run(save(P(spots[keys[i]])),at)}));
 const home=/여명의 마을/;
 T('서리성 마을에서 저장한 캐릭터는 여명의 마을에서 시작',home.test(got.IKV.zone)&&got.IKV.free&&!got.IKV.ice,got.IKV.zone);
 T('서리 왕국 승강장이나 비행 중에 저장해도 여명의 마을',home.test(got.IKP.zone)&&got.IKP.free,got.IKP.zone);
 T('서리 던전에서 저장해도 여명의 마을, 던전이 아닌 땅 위',home.test(got.FCE.zone)&&got.FCE.free&&got.FCE.lay==0,got.FCE.zone);
 for(const q of['AP','DW','OC','IVC','SOL'])T('다른 곳에서 저장한 캐릭터는 그 자리 그대로: '+got[q].zone,Math.hypot(got[q].x-spots[q][0],got[q].y-spots[q][1])<1.5);
 T('레벨, 경험치, 금화, 탑승권, 주문서, 장비는 자리와 상관없이 같음',new Set(keys.map(q=>got[q].keep)).size==1&&/^\[39,12345,77777,3,5,5,"knight",10/.test(got.IKV.keep),got.IKV.keep.slice(0,60));
 const o=await run(save(P(spots.AP)),`(()=>{started=true;P.dead=false;const o={},say=[];const t0=$('toast');const n=NPCS.find(n=>n.kind=='airship'&&Math.hypot(n.x-AP.x,n.y-AP.y)<9);o.title=n.title;const g=P.gold;openShop(n);o.shop=!$('shopOv').hidden;o.buy=[P.gold==g,P.aticket];
  o.ride=[];for(let i=0;i<30;i++){P.x=AP.x;P.y=AP.y;AOFF+=17;aWarn=0;airStep(.1,false,0,0);o.ride.push(!!P.voy)}o.tk=P.aticket;o.st=[...Array(20)].map((_,i)=>{AOFF+=25;const a=airNow();return a.st+Math.round(a.x-AP.x)+isFinite(a.hx+a.hy+a.alt)});
  P.x=IKV.x+3;P.y=IKV.y+3;o.rev=reviveSpot().n;P.warp=null;useReturn();o.ret=P.warp&&Math.hypot(P.warp.x-DW.x,P.warp.y-DW.y)<6;P.warp=null;
  o.tp=0;for(let i=0;i<60;i++){P.x=DW.x+3;P.y=DW.y+3;P.tp=9;P.warp=null;useTeleport();if(P.warp&&ISL[id(P.warp.x|0,P.warp.y|0)]==2)o.tp++}P.warp=null;
  o.guard=NPCS.filter(n=>n.say).flatMap(n=>n.say).filter(s=>/서리 왕국까지 단숨에/.test(s)).length;
  const h=a=>{let v=5381;for(const c of a)v=(v*33^c)>>>0;return v};o.world={mobs:mobs.length,ice:mobs.filter(m=>ISL[id(Math.max(0,m.hx-(m.pk?PKD:0))|0,m.hy|0)]==2||m.lay==4).length,mh:h([...JSON.stringify(mobs.map(m=>[m.type,+m.hx.toFixed(2),+m.hy.toFixed(2),m.t.hp,m.t.atk,m.t.xp]))].map(c=>c.charCodeAt(0))),T:h(T),O:h(O),ISL:h(ISL),npc:NPCS.length};return o})()`);
 T('비행사에게 말을 걸면 안내만 하고 탑승권을 팔지 않음',!o.shop&&o.buy[0]&&o.buy[1]==3,o.title);
 T('탑승권이 있어도 비행선에 오르지 않고 탑승권도 줄지 않음',o.ride.every(v=>!v)&&o.tk==3);T('비행선은 여명 비행장에 머묾',o.st.every(s=>s=='dockA0true'));
 T('서리 왕국 안에서 부활이나 귀환을 하면 여명의 마을',o.rev=='여명의 마을'&&!!o.ret,o.rev);T('랜덤이동으로 들어가지 않음',o.tp==0);T('경비대장 안내 글이 맞음',o.guard==0);
 T('서리 왕국의 몬스터가 그대로 있음',o.world.ice>0,o.world);
 if(process.argv[2]){const x=JSON.parse(fs.readFileSync(process.argv[2]));T('몬스터 수, 자리, 능력치와 지형이 이전 빌드와 같음',JSON.stringify(x.world)==JSON.stringify(o.world),x.world)}
 T('페이지 오류 없음',!errs.length,[...new Set(errs)]);console.log(ok+'/'+n);if(process.env.DUMP)fs.writeFileSync(process.env.DUMP,JSON.stringify(o));await b.close();srv.close();process.exit(ok==n?0:1)})();
