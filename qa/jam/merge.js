/* 측정 파일 합치기: node merge.js 파일1.json 파일2.json ...  시험자마다 받은 집계를 더해 발생률과 오차 범위를 낸다. */
const fs=require('fs'),E=module.exports={};
/* 푸아송 95% 범위 (정확한 방법): 횟수 n, 시간 h */
const cdf=(k,m)=>{let t=Math.exp(-m),s=t;for(let i=1;i<=k;i++){t*=m/i;s+=t}return s};
const root=(f,a,b)=>{for(let i=0;i<200;i++){const c=(a+b)/2;if(f(c)>0)a=c;else b=c}return(a+b)/2};
E.ci=(n,h)=>{const hi=root(m=>cdf(n,m)-.025*(n?1:2),0,n*3+20),lo=n?root(m=>.025-(1-cdf(n-1,m)),0,n*3+20):0;return[lo/h,hi/h].map(x=>+x.toFixed(3))};/* 0회일 때는 한쪽 95% 상한 */
E.merge=L=>{const seen=new Set(),out={중복:0,다른엔진:0,기기부적합:0,구간:0};const G={};for(const r of L){if(seen.has(r.구간)){out.중복++;continue}seen.add(r.구간);if(r.규격!==3||r.엔진!=='R22-54d0810'){out.다른엔진++;continue}if(!r.기기적합){out.기기부적합++;continue}out.구간++;const g=G[r.유형]=G[r.유형]||{분:0,시도:0,마주침:0,교착:0,열초:0,서른초:0,초합:0,최대초:0,해소:{},대기초합:0,대기수:0,대기최대:0,크기별:{},통로별:{},무리별:{}};
 g.분+=r.플레이분;g.시도+=r.시도;g.마주침+=r.마주침;g.교착+=r.교착.전체;g.열초+=r.교착['10초이상'];g.서른초+=r.교착['30초이상'];g.초합+=r.교착.초합;g.최대초=Math.max(g.최대초,r.교착.최대초);g.대기초합+=r.대기.초합;g.대기수+=r.대기.시도수;g.대기최대=Math.max(g.대기최대,r.대기.최대초);for(const k of['해소','크기별','통로별','무리별'])for(const j in r[k])g[k][j]=(g[k][j]||0)+r[k][j]}
 const few=o=>{const r={};let n=0;for(const k in o)if(o[k]<3)n+=o[k];else r[k]=o[k];if(n)r['3건미만 합침']=n;return r};
 for(const t in G){const g=G[t],h=g.분/60,done=g.교착-(g.해소.관찰끝||0);G[t]={시간:+h.toFixed(1),진입시도:g.시도,마주침:g.마주침,교착:g.교착,'10초이상':g.열초,'30초이상':g.서른초,시간당:h?{교착:+(g.교착/h).toFixed(3),교착범위:E.ci(g.교착,h),'10초이상':+(g.열초/h).toFixed(3),'10초이상범위':E.ci(g.열초,h)}:null,시도100회당교착:g.시도?+(g.교착/g.시도*100).toFixed(2):null,마주침100회당교착:g.마주침>=100?+(g.교착/g.마주침*100).toFixed(1):'표본 부족',교착평균초:g.교착?+(g.초합/g.교착).toFixed(1):0,교착최대초:g.최대초,대기평균초:g.대기수?+(g.대기초합/g.대기수).toFixed(2):0,대기최대초:g.대기최대,해소:g.해소,자연해소율:done?+((g.해소.자연해소||0)/done).toFixed(3):null,크기별:few(g.크기별),통로별:few(g.통로별),무리별:few(g.무리별)}}
 const f=G.자유;let v='자유 사냥 기록이 없음';if(f){const hi=f.시간당['10초이상범위'][1],lo=f.시간당['10초이상'];v=lo>.5&&f['10초이상']>=3||f['30초이상']>=2?'기준 초과: 최소 수정 기술 비교 시작':f.시간<30||f.진입시도<500?'아직 부족: 계속 측정':hi<.1||f['10초이상']/f.시간<.1&&f['30초이상']<=1?'기준 아래: R24 보관, 추가 개발 안 함':'그 사이: 많이 생긴 통로만 확인'}
 return{...out,결과:G,판단:v,주의:'같은 사람의 플레이는 서로 비슷해서 실제 오차는 이 범위보다 클 수 있음'}};
if(require.main===module){const L=process.argv.slice(2).flatMap(f=>{const j=JSON.parse(fs.readFileSync(f,'utf8'));return Array.isArray(j)?j:[j]});console.log(JSON.stringify(E.merge(L),null,1))}
