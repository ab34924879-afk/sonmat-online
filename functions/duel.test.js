const D=require('./duel');let bad=0,n=0;const ok=(name,c,x)=>{n++;if(!c){bad++;console.log('FAIL',name,x===undefined?'':JSON.stringify(x))}else console.log('ok  ',name)};
const slot=o=>({nm:'갑',cls:'knight',lv:28,clsLv:10,hpA:Array(27).fill(12),learn:['sk:whirl','sk:dawn'],inv:{eq:{w:'w_knight+5',a:'a_plate+3'}},...o});
const mage=o=>slot({nm:'을',cls:'mage',hpA:[...Array(9).fill(12),...Array(18).fill(7)],learn:['sk:heal','sk:brain','sk:thunder'],inv:{eq:{w:'st_star+5'}},...o});
const near={a:{x:316,y:324,t:1},b:{x:316.6,y:324.3,t:1}},T0=1e12;
const start=(A=slot(),B=mage())=>{const fs={a:D.fighter('A',A,''),b:D.fighter('B',B,'')},d=D.create('id',fs.a,fs.b,T0);return{fs,d}};
const mid=()=>.5;
{const m=/const RING=\{([^}]*)\}/.exec(require('fs').readFileSync(__dirname+'/../world/duel.js','utf8')),c=Object.fromEntries(m[1].split(',').map(v=>v.split(':')).map(([k,v])=>[k,+v]));ok('결투장 범위: 게임과 심판이 같음',JSON.stringify(c)===JSON.stringify(D.RING),[c,D.RING])}
{const{d}=start();ok('능력치: 게임과 같은 HP',d.a.hp===344&&d.a.mm===46,d.a)}
{const{d,fs}=start();ok('카운트다운 중 공격 거절',D.act(d,'a',fs,{a:'hit',k:'atk'},near,T0+1000,mid)==='wait');
 const t=d.t0+10;ok('기본 공격 됨',D.act(d,'a',fs,{a:'hit',k:'atk'},near,t,mid)===null&&d.b.hp<d.b.mx,d.b);
 ok('간격보다 빠른 공격 거절',D.act(d,'a',fs,{a:'hit',k:'atk'},near,t+300,mid)==='fast');
 ok('제때 공격 됨',D.act(d,'a',fs,{a:'hit',k:'atk'},near,t+950,mid)===null);
 ok('멀면 거절',D.act(d,'a',fs,{a:'hit',k:'atk'},{a:near.a,b:{x:320.5,y:324,t:1}},t+3000,mid)==='far');
 ok('다른 직업 기술 거절',D.act(d,'a',fs,{a:'hit',k:'fire'},near,t+4000,mid)==='skill');
 ok('안 배운 기술 거절',D.act(d,'b',fs,{a:'hit',k:'farrow'},near,t+4000,mid)==='skill');
 ok('없는 기술 거절',D.act(d,'a',fs,{a:'hit',k:'constructor'},near,t+4000,mid)==='skill'&&D.act(d,'a',fs,{a:'hit',k:'__proto__'},near,t+4000,mid)==='skill');
 ok('2차 전직 기술 거절',D.act(d,'a',fs,{a:'hit',k:'kd1'},near,t+4000,mid)==='skill')}
{const{d,fs}=start();let c=0;for(let i=0;i<300;i++)if(D.act(d,'a',fs,{a:'hit',k:'atk'},near,d.t0+i*20,()=>.99)===null)c++;ok('6초 연타해도 정상 횟수',c<=8,c)}
{const{d,fs}=start();let c=0;for(let i=0;i<40;i++)if(D.act(d,'b',fs,{a:'hit',k:'brain'},near,d.t0+i*50,()=>.99)===null)c++;ok('벼락비 한 번에 최대 8번',c===8,c);ok('벼락비 MP 한 번만',d.b.mp>d.b.mm-46,d.b)}
{const{d,fs}=start();d.b.mp=2;d.b.mt=d.t0;ok('MP 모자라면 거절',D.act(d,'b',fs,{a:'hit',k:'thunder'},near,d.t0,mid)==='mp')}
{const{d,fs}=start();d.b.hp=1;D.act(d,'a',fs,{a:'hit',k:'atk'},near,d.t0,mid);ok('HP 바닥나면 승패',d.st==='done'&&d.res.w==='a'&&d.res.why==='hp',d.res);ok('끝난 뒤 공격 거절',D.act(d,'b',fs,{a:'hit',k:'atk'},near,d.t0+9,mid)==='over')}
{const{d}=start();const out={a:{x:325.1,y:332.9,t:2},b:near.b};D.check(d,out,d.t0-100);ok('시작 전에는 밖이어도 패배 아님',d.st==='fight');D.check(d,out,d.t0+100);ok('밖으로 나가면 패배',d.res&&d.res.w==='b'&&d.res.why==='out',d.res)}
{const{d}=start();const t=d.t0+1000,e0=d.end;let k=1;const p=()=>({x:316,y:324,t:++k});D.check(d,{a:null,b:p()},t);D.check(d,{a:null,b:p()},t+9000);ok('끊긴 지 9초는 기다림',d.st==='fight');const c=JSON.parse(JSON.stringify(d));
 D.check(c,{a:p(),b:p()},t+9500);ok('돌아오면 이어서 하고 시간 늘어남',c.st==='fight'&&c.end===e0+9500,c.end-e0);
 D.check(d,{a:null,b:p()},t+10001);ok('10초 끊기면 승패 없이 무효',d.st==='done'&&d.res.w===''&&d.res.why==='cut'&&d.res.cut==='a',d.res)}
{const{d}=start();const t=d.t0;D.check(d,{a:{x:316,y:324,t:5},b:{x:316,y:325,t:6}},t);D.check(d,{a:{x:316,y:324,t:5},b:{x:316,y:325,t:7}},t+13001);ok('갱신이 멈춰도 끊김',d.res&&d.res.cut==='a',d.res)}
{const{d}=start();let i=0;const p=()=>({a:{x:316,y:324,t:++i},b:{x:316,y:325,t:i}});for(let t=d.t0;t<d.end;t+=4000)D.check(d,p(),t);d.a.hp=100;D.check(d,p(),d.end+1);ok('시간 끝: HP 비율 높은 쪽',d.res.w==='b'&&d.res.why==='time',d.res)}
{const{d,fs}=start();d.b.hp=50;ok('치유 됨',D.act(d,'b',fs,{a:'heal',k:'heal'},near,d.t0,mid)===null&&d.b.hp>50,d.b.hp);ok('기사 치유 거절',D.act(d,'a',fs,{a:'heal',k:'heal'},near,d.t0,mid)==='skill')}
{const{d,fs}=start();ok('가호 켜기',D.act(d,'a',fs,{a:'buff',k:'dawn'},near,d.t0,mid)===null&&d.a.bf.dawn===1)}
{const{d,fs}=start(slot({lv:35,hpA:Array(34).fill(12),learn:['j2:kl']}));D.act(d,'a',fs,{a:'hit',k:'kl2'},near,d.t0,mid);ok('기절한 동안 공격 거절',D.act(d,'b',fs,{a:'hit',k:'fire'},near,d.t0+300,mid)==='stun');ok('기절이 풀리면 됨',D.act(d,'b',fs,{a:'hit',k:'fire'},near,d.t0+900,mid)===null)}
{let x=null;const t=Date.UTC(2026,0,1,3);x=D.cutCount(x,t);x=D.cutCount(x,t+1);ok('두 번까지는 제한 없음',!x.until);x=D.cutCount(x,t+2);ok('세 번째에 10분 제한',x.until===t+2+600000,x);const y=D.cutCount({d:'2025-12-31',n:2,until:0},t);ok('날짜가 바뀌면 다시 셈',y.n===1&&!y.until,y)}
{const len=[],N=60;for(const[A,B]of[[slot(),mage()],[slot(),slot()],[mage(),mage()]]){let s=0;for(let i=0;i<N;i++){const{d,fs}=start(A,B);let t=d.t0;const ka=d.a.c==='mage'?'fire':'atk',kb=d.b.c==='mage'?'fire':'atk';while(d.st==='fight'&&t<d.t0+170000){D.act(d,'a',fs,{a:'hit',k:ka},near,t);if(d.st==='fight')D.act(d,'b',fs,{a:'hit',k:kb},near,t+5);t+=50}s+=(t-d.t0)/1000}len.push(+(s/N).toFixed(1))}console.log('     서로 계속 때릴 때 한 판(초): 기사-법사, 기사-기사, 법사-법사',len.join(', '));ok('한 판 길이 10~60초',len.every(v=>v>10&&v<60),len)}
console.log(`\n${n-bad} passed, ${bad} failed`);process.exit(bad?1:0);
