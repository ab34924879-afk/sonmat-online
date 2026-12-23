/* 시험용 사본 만들기: 게임 index.html을 복사해서 서버 연결 자리만 끼워 넣는다. 저장소의 index.html은 건드리지 않는다.
   node gameserver/mk.js <출력 폴더>   (출력 폴더 안의 game.html 하나. 그림과 소리는 저장소 것을 그대로 쓴다) */
'use strict';
const fs=require('fs'),path=require('path'),ROOT=path.join(__dirname,'..');
module.exports=function(){let s=fs.readFileSync(ROOT+'/index.html','utf8');
  const r=(a,b)=>{const n=s.split(a).length-1;if(n!=1)throw new Error(`게임 코드가 바뀌어서 끼울 자리를 못 찾음 (${n}개): ${a.slice(0,90)}`);s=s.replace(a,()=>b)};
  /* 몬스터: 서버가 움직인다 */
  r("for(const m of mobs){if(m.pk)continue;\n    if(m.dead)","for(const m of mobs){if(m.pk)continue;if(m.net){MMO.step(m,dt);continue}\n    if(m.dead)");
  r("if(!m.t.boss||m.tmp)continue;const at=","if(!m.t.boss||m.tmp||m.net)continue;const at=");
  r("m._fa=Math.atan2(P.y-m.y,P.x-m.x)","m._fa=MMO.face(m)");r("m._afa=Math.atan2(P.y-m.y,P.x-m.x)","m._afa=MMO.face(m)");
  /* 때리기: 물어보고, 답(nt)이 오면 같은 연출을 보여 준다 */
  r("function hit(m,mult,sp,dk){if(P.voy)return;","function hit(m,mult,sp,dk,nt){if(P.voy)return;if(m.net&&!nt){MMO.hit(m,mult,sp);return}");
  r("if(!los(P.x,P.y,m.x,m.y)){blockedMsg();return}if(!(sp&&P.cls=='mage')&&R()>hitChance(m))","if(!nt&&!los(P.x,P.y,m.x,m.y)){blockedMsg();return}if(nt?nt.miss:!(sp&&P.cls=='mage')&&R()>hitChance(m))");
  r("const crit=R()<CL().crit;if(crit)dmg=Math.round(dmg*1.5);if(nightUD(m))dmg=Math.round(dmg*UDN.def);dmg=Math.max(1,dmg);\n  m.hp-=dmg;","let crit=R()<CL().crit;if(crit)dmg=Math.round(dmg*1.5);if(nightUD(m))dmg=Math.round(dmg*UDN.def);dmg=Math.max(1,dmg);if(nt){dmg=nt.d;crit=nt.c}\n  m.hp=nt?nt.hp:m.hp-dmg;");
  r("  weaponProc(m,dmg);\n  if(m.hp<=0)kill(m)\n","  if(!nt||nt.pr)weaponProc(m,dmg,!!nt);\n  if(m.hp<=0&&!nt)kill(m)\n");
  r("function weaponProc(m,dmg){","function weaponProc(m,dmg,nt){");r("if(!pk||procLock||R()>=procChance(e))return;","if(!pk||procLock||!nt&&R()>=procChance(e))return;");
  r("const dmgT=(t,d,tag,col)=>{t.hp-=d;","const dmgT=(t,d,tag,col)=>{if(t.net){t.fl=.12;return}t.hp-=d;");
  /* 죽음과 보상: 경험치는 서버가 준 몫(gx), 드롭은 서버가 한 번만 */
  r("if(m.t.boss)bossKilled(m);SND.play('die'","if(m.t.boss&&!m.net)bossKilled(m);SND.play('die'");
  r("P.xp+=m.t.xp;const dn0=drops.length;","if(m.net&&!m.gx)return;P.xp+=m.net?m.gx:m.t.xp;const dn0=drops.length;if(!m.net){");
  r("  log(`${m.t.name}을(를) 쓰러뜨렸습니다. 경험치 +${fmtN(m.t.xp)}`);","  }log(`${m.t.name}을(를) 쓰러뜨렸습니다. 경험치 +${fmtN(m.net?m.gx:m.t.xp)}`);");
  r("for(let i=drops.length-1;i>=0;i--){const d=drops[i];d.t+=dt;\n","for(let i=drops.length-1;i>=0;i--){const d=drops[i];d.t+=dt;if(d.nid){MMO.drop(d);continue}\n");
  /* 맞기 */
  r("function hurt(m,k=1,mag=0){if(P.voy)return;","function hurt(m,k=1,mag=0,nt){if(P.voy)return;if(m&&m.net&&!nt)return;");
  r("let dmg=mobBlow(m,k,mag);if(mag)","let dmg=nt?nt.d:mobBlow(m,k,mag);if(mag&&!nt)");
  r("function drink(g=1){","function drink(g=1){if(MMO.on)return started&&!P.dead?MMO.drink(g):0;");r("function drinkSpd(){","function drinkSpd(){if(MMO.on)return started&&!P.dead?MMO.haste():0;");
  r("if(P.rgH>=hMax){P.rgH-=hMax;","if(P.rgH>=hMax&&!MMO.on){P.rgH-=hMax;");
  r("  $('deadOv').hidden=true;log(`${sp.n}에서 부활했습니다.","  if(MMO.on)MMO.revive();$('deadOv').hidden=true;log(`${sp.n}에서 부활했습니다.");
  /* 다른 모험가: Firebase 대신 게임 서버를 지난다 */
  r("  async function send(method,body,ka){","  async function send(method,body,ka){return MMO.pres(body);");
  r("  async function open(){close();","  async function open(){return;close();");
  r("return{tick,list,say,hush,leave,ACTD,","return{feed:(u,v)=>upd(u,v),again:()=>{lookSig='';others.clear()},tick,list,say,hush,leave,ACTD,");
  const a="addEventListener('pagehide',()=>{try{if(started)sessionStorage.setItem('af-ldz'";
  r(a,"window.__ev=s=>eval(s);\n"+fs.readFileSync(__dirname+'/client.js','utf8')+"setInterval(()=>MMO.tick(.25),250);\n"+a);
  r('if("serviceWorker" in navigator','if(false&&"serviceWorker" in navigator');
  s=s.replace('<head>','<head><script src="mock.js"></script>').replaceAll('location.search','(window.__Q||"")');
  return s};
if(require.main===module){const o=process.argv[2];fs.mkdirSync(o,{recursive:true});fs.writeFileSync(path.join(o,'game.html'),module.exports());console.log('game.html')}
