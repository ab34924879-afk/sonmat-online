// 손맛 온라인 설치용 서비스 워커
// - 화면(index.html)은 항상 서버에서 최신본을 먼저 확인하고, 인터넷이 끊겼을 때만 저장본을 씁니다.
// - 그림·모델·글꼴·스크립트 같은 파일은 폰에 저장해 두고 바로 씁니다.
//   새 빌드(version.txt 숫자)가 올라오면 파일마다 한 번만 서버에 바뀌었는지 물어보고(대부분 304로 아주 짧음),
//   그 빌드 동안은 다시 묻지 않습니다. 그래서 머지된 새 버전은 다음 접속에 확실히 반영됩니다.
// - 로그인·캐릭터 저장(Firebase)은 절대 저장하지 않습니다.
// 이 파일은 빌드마다 고칠 필요가 없습니다. 빌드 번호는 version.txt에서 읽습니다.
const SHELL='sonmat-shell-v7';   // 화면 저장본 (인터넷 끊김 대비)
const FILES='sonmat-files-v1';   // 그림·모델·스크립트 등 (빌드가 바뀌어도 유지, 파일마다 확인)
const AUDIO='sonmat-v6';         // 음악·효과음 (예전 이름 그대로 써서 이미 받은 음악을 다시 받지 않음)
const META='sonmat-meta';
const KEEP=[SHELL,FILES,AUDIO,META];
const STAMP='x-sonmat-build';
const KEEP_BUILDS=40;            // 이만큼 빌드 동안 한 번도 안 쓴 파일은 정리

self.addEventListener('install',e=>{
  e.waitUntil(caches.open(SHELL).then(c=>c.addAll(['./','./manifest.webmanifest','./icons/icon-192.png','./icons/icon-512.png'].map(u=>new Request(u,{cache:'reload'})))).catch(()=>{}).then(()=>self.skipWaiting()));
});
// 배포에서 뺀 소리의 저장본은 새 서비스 워커가 시작될 때 지웁니다. 다른 소리, 화면, 저장 데이터는 건드리지 않습니다. (rights/deny-audio.csv 가운데 정식판에 있던 것)
const GONE=["audio/hero/c/knight_m_heavy1.wav","audio/hero/c/knight_m_heavy2.wav","audio/hero/c/knight_m_light1.wav","audio/hero/c/knight_m_light2.wav","audio/hero/c/knight_m_light3.wav","audio/hero/c/knight_m_light4.wav","audio/hero/d/knight_m_heavy1.wav","audio/hero/d/knight_m_heavy2.wav","audio/hero/d/knight_m_light1.wav","audio/hero/d/knight_m_light2.wav","audio/hero/d/knight_m_light3.wav","audio/hero/d/knight_m_light4.wav","audio/mob/bear_c2.wav","audio/mob/boar_c3.wav","audio/mob/bone_c2.wav","audio/mob/bow_d1.wav","audio/mob/bow_d2.wav","audio/mob/bow_d3.wav","audio/mob/fire_c1.wav","audio/mob/giant_c1.wav","audio/mob/stone_c2.wav","audio/mob/stone_c3.wav"];
const dropGone=()=>caches.open(AUDIO).then(c=>c.keys().then(ks=>Promise.all(ks.filter(k=>{const p=new URL(k.url).pathname;return GONE.some(g=>p.endsWith('/'+g))}).map(k=>c.delete(k))))).catch(()=>{});
self.addEventListener('activate',e=>{
  e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>!KEEP.includes(k)).map(k=>caches.delete(k)))).then(dropGone).then(()=>self.clients.claim()));
});

// ---- 지금 빌드 번호 ----
const metaReq=new Request('./__sonmat_build__');
let build=caches.open(META).then(c=>c.match(metaReq)).then(m=>m?m.text():'0').catch(()=>'0');
function checkBuild(){
  // 화면을 열 때마다 version.txt를 새로 받아 빌드 번호를 갱신. 3초 안에 안 오면 마지막 번호로 진행.
  const old=build;
  const net=fetch('./version.txt',{cache:'no-store'}).then(r=>r.ok?r.text():Promise.reject()).then(t=>{
    t=t.trim();if(!/^\d+$/.test(t))throw 0;
    return old.then(o=>{if(o!==t){caches.open(META).then(c=>c.put(metaReq,new Response(t)));sweep(+t)}return t});
  });
  build=Promise.race([net,new Promise(r=>setTimeout(r,3000)).then(()=>old)]).catch(()=>old);
  // 늦게 와도 다음 요청부터는 새 번호를 쓰게
  net.then(t=>{build=Promise.resolve(t)},()=>{});
  return build;
}
function sweep(cur){
  caches.open(FILES).then(c=>c.keys().then(ks=>Promise.all(ks.map(k=>c.match(k).then(m=>{
    const b=+(m&&m.headers.get(STAMP));if(b&&cur-b>KEEP_BUILDS)return c.delete(k);
  })))) ).catch(()=>{});
}
function stamp(res,b){
  const h=new Headers(res.headers);h.set(STAMP,b);
  return res.blob().then(body=>new Response(body,{status:res.status,statusText:res.statusText,headers:h}));
}

const NO_CACHE_HOST=/(googleapis\.com|firebaseio\.com|firebasedatabase\.app|cloudfunctions\.net|firebaseapp\.com|identitytoolkit|securetoken)$/;

self.addEventListener('fetch',e=>{
  const r=e.request;if(r.method!=='GET')return;
  const u=new URL(r.url),same=u.origin===location.origin;
  // 서버 저장(로그인·캐릭터 기록)은 절대 캐시하지 않습니다. (구글 글꼴 파일 fonts.gstatic.com 은 아래에서 저장)
  if(NO_CACHE_HOST.test(u.hostname)&&u.hostname!=='fonts.googleapis.com')return;
  if(r.headers.has('range'))return;

  // 1) 화면 열기: 최신본 먼저, 끊기면 저장본
  if(r.mode==='navigate'){
    e.waitUntil(checkBuild());
    e.respondWith(fetch(r,{cache:'no-cache'}).then(res=>{
      if(res.ok&&res.type==='basic'){const cp=res.clone();caches.open(SHELL).then(c=>c.put(u.origin+u.pathname,cp))}
      return res;
    }).catch(()=>caches.match(r,{ignoreSearch:true}).then(m=>m||caches.match('./',{cacheName:SHELL,ignoreSearch:true})).then(m=>m||Response.error())));
    return;
  }
  if(!same){
    // 글꼴 등 다른 사이트 파일: 저장본 바로 쓰고 뒤에서 갱신
    if(!/^(fonts\.gstatic\.com|fonts\.googleapis\.com)$/.test(u.hostname))return;
    e.respondWith(caches.open(FILES).then(c=>c.match(r).then(m=>{
      const fresh=fetch(r).then(res=>{if(res.ok||res.type==='opaque')c.put(r,res.clone());return res});
      if(m){e.waitUntil(fresh.catch(()=>{}));return m}return fresh;
    })));
    return;
  }
  // 빌드 번호 파일과 서비스 워커 자신은 손대지 않음
  if(/\/(version\.txt|sw\.js)$/.test(u.pathname))return;

  // 2) 음악·효과음: 저장본을 바로 씀 (켜자마자 음악이 나오게). 새 빌드가 나왔으면 뒤에서 한 번만 확인해 다음 실행부터 바꿈.
  if(/\/audio\//.test(u.pathname)){
    e.respondWith(build.then(b=>caches.open(AUDIO).then(c=>c.match(r).then(m=>{
      const fresh=()=>fetch(r,{cache:'no-cache'}).then(res=>{if(res.ok&&res.status===200&&res.type==='basic')e.waitUntil(stamp(res.clone(),b).then(s=>c.put(r,s)).catch(()=>{}));return res});
      if(m){if(m.headers.get(STAMP)!==b)e.waitUntil(fresh().catch(()=>{}));return m}
      return fresh();
    }))).catch(()=>fetch(r)));
    return;
  }

  // 3) 그 밖의 파일(그림·스프라이트·모델·텍스처·스크립트·글꼴): 이번 빌드에서 이미 확인한 파일이면 폰 저장본,
  //    아니면 서버에 한 번 확인(바뀌지 않았으면 304라 금방)하고 이번 빌드 표시를 붙여 저장.
  e.respondWith(build.then(b=>caches.open(FILES).then(c=>c.match(r).then(m=>{
    if(m&&m.headers.get(STAMP)===b)return m;
    return fetch(r,{cache:'no-cache'}).then(res=>{
      if(!(res.ok&&res.status===200&&res.type==='basic'))return res;
      const cp=res.clone();
      e.waitUntil(stamp(cp,b).then(s=>c.put(r,s)).catch(()=>{}));
      return res;
    }).catch(()=>m||Response.error());
  }))).catch(()=>fetch(r)));
});
