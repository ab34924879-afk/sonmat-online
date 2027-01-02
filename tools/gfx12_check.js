/* 그래픽 12차 첫 묶음확인. 묶음은 앞에 LV=1, 2, 3. 쓰는 법: NODE_PATH=$(npm root -g) node tools/gfx12_check.js <견줄 정식 폴더> <그림을 넣을 폴더> [지역,지역]   밤은 앞에 TOD=night
   같은 시각에 멈춘 같은 장면을 세 번 그림: 정식, 스위치 끔(화소가 정식과 같아야 함), 스위치 켬. 그리는 시간도 잼. 바깥 연결은 막음 */
const L=require('./r21/lib'),fs=require('fs'),path=require('path'),B=process.argv[2],OUT=process.argv[3],ONLY=(process.argv[4]||'').split(',').filter(Boolean);
const TOD=process.env.TOD||'day',PL={sol:[138,147,0,''],soledge:[150,160,0,''],dawn:[306,318,0,''],dawnroad:[330,306,0,''],field:[334,344,0,'orc,goblin,gwolf,slime'],web:[100,290,0,'vspider,wspider,orc'],desert:[547,469,0,'scorp,mummy,orca'],many:[334,344,0,'orc,wwarch,scorp,gwolf']};
const RUN=async(dir,x)=>{const S=await L.serve(dir),O=await L.open(S.port,'cls=knight&g=m&lv=30&enh=3&gfx=0&drsmin=1&tod='+TOD+x,{seed:7,vp:{width:1100,height:640}}),out={};
 for(const k in PL){if(ONLY.length&&!ONLY.includes(k))continue;const r=await O.p.evaluate(async([k,[x,y,n,t]])=>{const q=window.__qa,G=QA.G;if(!window.__raf){window.__raf=window.requestAnimationFrame;window.requestAnimationFrame=()=>0;await new Promise(r=>setTimeout(r,1500))}/* 아래 단추 줄이 놓이는 때에 따라 배율이 달라져 1.5로 고정 */
   QA.clear();q('mobs.length=0;eproj.length=0;drops.length=0;parts.length=0;target=null');G.place(x,y);q(`time=500;P.fx=1;P.fy=0;P.mv=null`);
   const T=t.split(',').filter(t=>t&&q('MT')[t]),c=k=='many'?40:T.length*2,M=q('mobs');for(let i=0;i<c;i++){const a=i*2.4+.6,r=c>9?2+i*.12:2.3+(i%2)*.9,m=G.mk(T[i%T.length],x+Math.cos(a)*r,y+Math.sin(a)*r);M.includes(m)||M.push(m);m.ph=i*.3;m.st='idle';m.face=i%2?1:-1}
   const dr=q('()=>{time=500;ZM=1.5;frameDt=.016;draw()}'),cv=document.getElementById('cv');for(let i=0;i<90;i++){dr();await new Promise(r=>setTimeout(r,12))}
   let t0=performance.now();for(let i=0;i<30;i++)dr();cv.getContext('2d').getImageData(0,0,1,1);const ms=(performance.now()-t0)/30;
   return{url:cv.toDataURL('image/png'),ms,zone:q('zoneOf')(x,y),nk:q('NK'),zm:q('ZM+"x"+DPR'),n:M.length}},[k,PL[k]]);out[k]=r}
 out.err=O.err;await O.b.close();S.close();return out};
(async()=>{const here=path.join(__dirname,'..'),LV='&gfx12='+(process.env.LV||1),R=await Promise.all(process.env.BAKE?[RUN(here,LV+'&figbake=0'),RUN(here,LV+'&figbake=0'),RUN(here,LV)]:[RUN(B,''),RUN(here,''),RUN(here,LV)]);/* BAKE=1: 미리 구운 발밑 그림과 그때그때 그린 것을 견줌(정식, 끔 자리에 figbake=0) */fs.mkdirSync(OUT,{recursive:true});let bad=0;
 for(const k in R[0]){if(k=='err')continue;const same=R[0][k].url===R[1][k].url;if(!same)bad++;console.log(TOD,k,R[0][k].zone,'밤 정도',R.map(r=>r[k].nk).join('/'),same?'통과 끄면 정식과 화소가 같음':'실패 끈 화면이 정식과 다름','배율',R.map(r=>r[k].zm).join('/'),'그리기 ms',R.map(r=>r[k].ms.toFixed(1)).join(' / '));['base','off','on'].forEach((n,i)=>fs.writeFileSync(`${OUT}/${k}-${TOD}-${n}.png`,Buffer.from(R[i][k].url.split(',')[1],'base64')))}
 console.log('오류',R.map(r=>r.err.length).join('/'),[...new Set(R.flatMap(r=>r.err))].slice(0,3));process.exit(bad||R.some(r=>r.err.length)?1:0)})();
