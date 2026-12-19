// 손맛 온라인: 항상 서버에서 최신 버전을 먼저 확인하고, 오프라인일 때만 저장해 둔 사본을 씁니다.
const CACHE='sonmat-v6';
const CORE=['./','./index.html','./manifest.webmanifest','./icons/icon-192.png','./icons/icon-512.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(CORE.map(u=>new Request(u,{cache:'reload'})))).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
  const r=e.request;if(r.method!=='GET')return;
  const u=new URL(r.url),same=u.origin===location.origin;
  // 서버 저장(로그인·캐릭터 기록)은 절대 캐시하지 않습니다.
  if(/(googleapis\.com|firebaseio\.com|firebasedatabase\.app)$/.test(u.hostname))return;
  // 음악·효과음 파일은 저장해 둔 사본을 바로 쓰고, 뒤에서 새 파일을 받아 다음 실행부터 바꿉니다 (앱을 켜자마자 음악이 나오게).
  if(same&&/\/audio\//.test(u.pathname)&&!r.headers.has('range')){
    const fresh=fetch(r,{cache:'no-cache'}).then(res=>{if(res.ok&&res.status===200){const cp=res.clone();caches.open(CACHE).then(c=>c.put(r,cp))}return res});
    e.respondWith(caches.open(CACHE).then(c=>c.match(r)).then(m=>{if(m){e.waitUntil(fresh.catch(()=>{}));return m}return fresh}));return;
  }
  // 같은 사이트 파일은 브라우저 HTTP 캐시도 건너뛰고(ETag로 확인) 최신본을 받습니다.
  const net=same?fetch(r,{cache:'no-cache'}):fetch(r);
  e.respondWith(net.then(res=>{if(res.ok&&res.status!==206&&!r.headers.has('range')&&(res.type==='basic'||res.type==='cors')){const cp=res.clone();const key=r.mode==='navigate'?'./index.html':r;caches.open(CACHE).then(c=>c.put(key,cp))}return res}).catch(()=>caches.match(r,{ignoreSearch:true}).then(m=>m||(r.mode==='navigate'?caches.match('./index.html'):Response.error()))));
});
