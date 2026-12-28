/* 몬스터 공유 서버가 쓸 땅(벽, 시야, 마을)과 몬스터 배치, 능력치 표를 게임에서 읽어 server/gen/world.json.gz 를 만든다.
   게임을 브라우저로 한 번 띄워 게임의 함수(solid, sightBlock, town, free)에 직접 묻는다. 바깥 인터넷과 정식 Firebase에는 붙지 않는다.
   땅이나 몬스터 배치, 능력치가 바뀌면 다시 돌린다: NODE_PATH=$(npm root -g) node tools/build_server_world.js */
const http=require('http'),fs=require('fs'),path=require('path'),zlib=require('zlib'),{chromium}=require('playwright');
const ROOT=path.join(__dirname,'..'),PORT=+process.env.PORT||9390;
const MT={html:'text/html',js:'text/javascript',css:'text/css',webp:'image/webp',png:'image/png',json:'application/json'};
const srv=http.createServer((q,r)=>{const f=path.join(ROOT,decodeURIComponent(new URL(q.url,'http://x').pathname));if(!f.startsWith(ROOT))return r.writeHead(403).end();fs.readFile(f,(e,b)=>{if(e){r.writeHead(404);return r.end()}
  if(f.endsWith('index.html')){const K="addEventListener('pagehide',()=>{if(started)";const t=b.toString();if(t.split(K).length!==2)throw new Error('hook');b=t.replace(K,()=>'window.__ev=s=>eval(s);'+K)}
  r.writeHead(200,{'content-type':MT[f.split('.').pop()]||'application/octet-stream'});r.end(b)})}).listen(PORT);
(async()=>{const b=await chromium.launch(),c=await b.newContext({viewport:{width:900,height:500},serviceWorkers:'block'});await c.route(u=>u.hostname!=='localhost',r=>r.abort());
  await c.addInitScript(()=>{const S=sessionStorage,L=localStorage;L.setItem('ashen-frontier-accounts','{"qa":{"h":"x"}}');L.setItem('sonmat-policy-agree',JSON.stringify({qa:{v:'2026-12-20-r2',t:1}}));
    L.setItem('ashen-frontier-proto-v1:qa',JSON.stringify({v:2,slots:[{lv:35,xp:0,cls:'knight',gender:'m',nm:'qa',gold:0,pot:0,mpot:0,clsLv:1,inv:{bag:[],eq:{w:'w_iron',a:'a_practice'}},wv:4},null,null]}));S.setItem('af-acct','qa');S.setItem('af-slot','0');S.setItem('af-srv','s1');S.setItem('af-offline','1')});
  const p=await c.newPage();p.on('pageerror',e=>console.log('페이지 오류',e.message));await p.goto(`http://localhost:${PORT}/index.html?gfx=0`);await p.waitForFunction(()=>window.__ev&&__ev('started'),null,{timeout:90000,polling:500});
  const G=(f,a)=>p.evaluate(([s,a])=>__ev('('+s+')')(a),[f.toString(),a]);
  await G(()=>{window.requestAnimationFrame=()=>0;loop=()=>{}});
  const head=await G(()=>{const l0=DLAY;setLayer(0);
    /* 화면을 켠 뒤에 조금씩 걸어 다녔을 수 있으므로 위치는 제 집 자리로 적는다 */
    const L=mobs.filter(m=>!m.tmp).map(m=>[m.type,+(m.hx-(m.pk?PKD:0)).toFixed(3),+m.hy.toFixed(3),m.lay||0,m.gname||0]);
    const T={};for(const k in MT){const t=Object.assign({},MT[k]);delete t._optd;T[k]=t}
    const ready=MOBART.ready;MOBART.ready=()=>true;const wind={};for(const k in MT)for(const s of['sting','charge'])if(window.FX2&&FX2.wind(s,k))(wind[s]=wind[s]||[]).push(k);MOBART.ready=ready;
    const br={};for(const k in MT)br[k]=MOBR({type:k,t:MT[k]});
    const isle=[];for(let j=0;j<N;j++){let s='';for(let i=0;i<N;i++)s+=isle1(i+.5,j+.5)?1:0;isle.push(s)}
    /* 초급 속도 물약을 가지고 있을 수 있는 섬과 선착장 (spd0Leave) */const isleE=[];for(let j=0;j<N;j++){let s='';for(let i=0;i<N;i++)s+=S1E(i+.5,j+.5)<1.08?1:0;isleE.push(s)}
    return{N,lays:[0,...Object.keys(LAYS).map(Number)],mobs:L,MT:T,MSK,wind,br,MARTH,M3MUL,speed:BASE_SPEED,PROCW,isle,isleE,RG:[...RG],C,RESPF,start:[C+1.5,C+3.5],
      /* 층을 오가는 계단과 문, 배와 비행선이 닿는 곳 [이쪽들, 저쪽들] */doors:DPORT.map(p=>({l:p.fl,x:p.x,y:p.y,tl:p.lay,tx:p.tx,ty:p.ty})),docks:[[[[HPE.x,HPE.y]],[[IPE.x,IPE.y]]],[[[AP.x,AP.y]],[[IKP.x,IKP.y]]],[[[RFT1.x,RFT1.y],[RFT2.tx,RFT2.ty]],[[RFT2.x,RFT2.y],[RFT1.tx,RFT1.ty]]]],
      /* 상인과 창고지기, 사냥 정보 게시판(증표 교환) */npcs:NPCS.filter(n=>['weapon','armor','smith','potion','acc','skill','store','ferry','airship','hunt'].includes(n.kind)).map(n=>[n.kind,+n.x.toFixed(2),+n.y.toFixed(2),n.starter?1:0,n.name])}});
  /* 1층의 굽은 난간은 그림을 받은 뒤에야 정해진다 */await G(()=>{setLayer(1);});await p.waitForFunction(()=>__ev('!!window.DK1&&DK1.ready()'),null,{timeout:60000,polling:300});
  const maps={};for(const l of head.lays){const t0=Date.now();
    maps[l]=await G(l=>{setLayer(l);const out={};const F={solid:(x,y)=>solid(x,y),sight:(x,y)=>sightBlock(x,y),hero:(x,y)=>!free(x,y,.26,false),mob:(x,y)=>!free(x,y,.3,true)};if(!l){F.town=(x,y)=>town(x,y);
        /* 상점과 집: 문은 앞에 선 사람에게만 열리고, 집 안의 벽과 가구는 안에 있는 사람에게만 있다. 서버의 땅은 하나라서, 문이 열렸을 때나 닫혔을 때 가운데 한쪽에서라도 설 수 있는 자리면 유저가 설 수 있다.
           적지 않으면 서버는 문을 벽으로 알고 유저를 문 앞으로 되돌린다 (시험 2) */
        const S=window.SHOPW?SHOPW.shops:[],Q=window.HOMES?HOMES.list:[],near=new Set();for(const b of[...S.map(b=>b.F),...Q])for(let j=Math.floor(b.y0)-1;j<=b.y1+1;j++)for(let i=Math.floor(b.x0)-1;i<=b.x1+1;i++)near.add(j*N+i);
        const door=v=>{for(const b of S)b.op=v;for(const h of Q){h.op=h.inn=v;h.dt=v?1:0}};door(false);const shut=F.hero;F.hero=(x,y)=>{if(!shut(x,y))return false;if(!near.has(Math.floor(y)*N+Math.floor(x)))return true;door(true);const r=shut(x,y);door(false);return r}}
      for(const k in F){const f=F[k],g=new Uint16Array(N*N),B=[],key=new Map();for(let j=0;j<N;j++)for(let i=0;i<N;i++){const c=f(i+.5,j+.5);let same=true;for(let a=0;a<8&&same;a++)for(let b=0;b<8;b++)if(f(i+(a+.5)/8,j+(b+.5)/8)!==c){same=false;break}
          if(same){g[j*N+i]=c?1:0;continue}let s='';for(let b=0;b<16;b++){let w=0;for(let a=0;a<16;a++)if(f(i+(a+.5)/16,j+(b+.5)/16))w|=1<<a;s+=w.toString(16).padStart(4,'0')}let n=key.get(s);if(n==null){n=B.length+2;key.set(s,n);B.push(s)}g[j*N+i]=n}
        /* 길이 줄임: [값, 몇 칸] */const r=[];let v=g[0],n=0;for(const x of g){if(x===v)n++;else{r.push(v,n);v=x;n=1}}r.push(v,n);out[k]={g:r,b:B}}
      
      /* 랜덤이동주문서로 갈 수 있는 땅: 같은 번호 안에서만 옮긴다 (useTeleport와 같은 조건) */{const g=new Uint16Array(N*N),FL=l==1?dunR:l==3?sdnR:l==4?fcvR:towF;if(l)for(const q of LAYS[l].RQ){if(T[q]!=CAVE)g[q]=1+(FL(q%N+.5,Math.floor(q/N)+.5)|0)}else for(let q=0;q<N*N;q++)if(!SEA[q]&&!PIERM[q])g[q]=1+(ISL[q]|0)*2+(isle1(q%N+.5,Math.floor(q/N)+.5)?1:0);const r=[];let v=g[0],n=0;for(const x of g){if(x===v)n++;else{r.push(v,n);v=x;n=1}}r.push(v,n);out.land={g:r,b:[]}}
      /* 1층에서 난간과 벽 곁인가를 알려면 바위 칸을 알아야 한다 (dk1Edge) */if(l==1){const r=[];let v=-1,n=0;for(let q=0;q<N*N;q++){const x=T[q]==CAVE&&dk1On(Math.floor(q/N)+.5)?1:0;if(x===v)n++;else{if(n)r.push(v,n);v=x;n=1}}r.push(v,n);out.cave={g:r,b:[]}}
      return out},l);console.log('층',l,((Date.now()-t0)/1000).toFixed(1)+'초',Object.entries(maps[l]).map(([k,v])=>k+' 조각 '+v.b.length).join(', '))}
  const o=JSON.stringify(Object.assign(head,{maps}));fs.mkdirSync(path.join(ROOT,'server/gen'),{recursive:true});fs.writeFileSync(path.join(ROOT,'server/gen/world.json.gz'),zlib.gzipSync(o,{level:9}));
  console.log('server/gen/world.json.gz',fs.statSync(path.join(ROOT,'server/gen/world.json.gz')).size,'바이트, 몬스터',head.mobs.length);await b.close();srv.close();process.exit(0)})().catch(e=>{console.error(e);process.exit(1)});
