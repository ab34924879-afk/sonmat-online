/* 검수 전용: 콘솔 오류 글, 못 받은 파일, 실패한 요청을 모읍니다. 게임 동작은 바꾸지 않습니다.
   주소의 ? 뒤(로그인 열쇠가 들어감)와 계정 번호는 적지 않습니다. */
(()=>{const T0=performance.now(),L=window.QA_LOG={콘솔오류:[],실패요청:[]};
const at=()=>+((performance.now()-T0)/1000).toFixed(1),add=(k,o)=>{const a=L[k],p=a.find(x=>x.내용==o.내용&&x.흉내==o.흉내);if(p){p.횟수++;return}if(a.length<100)a.push(Object.assign({초:at(),횟수:1},o))};
const clean=u=>{try{const x=new URL(u,document.baseURI);return x.host+x.pathname.replace(/(\/(?:saves|growth|pres\/[^/]+(?:\/[^/]+)?)\/)[^/]+$/,'$1(계정)').slice(0,140)}catch(e){return String(u).split('?')[0].slice(0,140)}};
L.fail=(u,why,sim)=>add('실패요청',{내용:clean(u)+' · '+why,흉내:sim||''});
for(const k of['error','warn']){const f=console[k].bind(console);console[k]=(...a)=>{try{add('콘솔오류',{종류:k=='error'?'오류':'경고',내용:a.map(x=>x instanceof Error?x.message:typeof x=='object'?JSON.stringify(x):String(x)).join(' ').replace(/([?&][\w.]+=)[^\s&"')]+/g,'$1…').slice(0,300)})}catch(e){}return f(...a)}}
addEventListener('error',e=>{const t=e.target;if(t&&t!==window&&(t.src||t.href))L.fail(t.src||t.href,'파일을 받지 못함')},true);
const f0=window.fetch.bind(window);window.fetch=async(i,o)=>{const u=typeof i=='string'?i:i&&i.url||String(i);try{const r=await f0(i,o);if(!r.ok)L.fail(u,'응답 '+r.status);return r}catch(e){L.fail(u,String(e&&e.message||e).slice(0,80));throw e}};
})();
