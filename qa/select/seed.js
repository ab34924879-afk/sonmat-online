/* 캐릭터 선택창 폰 시험: 저장소를 메모리로 바꾸고 모의 캐릭터 두 명을 넣음. 실제 저장과 서버에는 닿지 않음 */
(()=>{const mem=()=>{const m=new Map();return{getItem:k=>m.has(String(k))?m.get(String(k)):null,setItem:(k,v)=>{m.set(String(k),String(v))},removeItem:k=>{m.delete(String(k))},clear:()=>m.clear(),key:i=>[...m.keys()][i]??null,get length(){return m.size},dump:()=>Object.fromEntries(m)}};
const L=mem(),S=mem();Object.defineProperty(window,'localStorage',{configurable:true,get:()=>L});Object.defineProperty(window,'sessionStorage',{configurable:true,get:()=>S});
window.SONMAT_TEST=true;window.QA_SRV='local';window.QA_LIVEKEY='-';window.QA_ERR=[];
addEventListener('error',e=>{if(e.message)QA_ERR.push(String(e.message).slice(0,200)+' @'+String(e.filename||'').split('/').pop()+':'+e.lineno)});
addEventListener('unhandledrejection',e=>QA_ERR.push('약속 오류: '+String(e.reason&&e.reason.message||e.reason||'').slice(0,200)));
const EQ={mage:{w:'st_star+2',a:'a_robe+1',h:'h_star',b:'b_leather'},knight:{w:'w_knight+3',sh:'sh_kite+1',a:'a_mail+2',h:'h_iron+1',g:'g_iron',b:'b_iron'}},c=(cls,lv,g,nm)=>({lv,xp:0,cls,gender:g,nm,inv:{bag:[],eq:EQ[cls]},store:[],gold:0,wv:4}),box=[c('knight',38,'f','솔바람'),c('mage',21,'m','별지기'),null];
S.setItem('af-acct','qa');S.setItem('af-srv','yeomyeong');S.setItem('af-offline','1');L.setItem('ashen-frontier-accounts','{"qa":{"h":"x","rc":1}}');L.setItem('ashen-frontier-proto-v1:qa',JSON.stringify(Object.assign({},box[0],{v:2,slots:box})));L.setItem('sonmat-policy-agree','{"qa":{"v":"2026-12-20-r2","t":1}}')})();
/* 묶어 둔 그림과 소리(pack*.js)를 원래 주소로 부르면 꺼내 줌. 파일 수를 줄이려는 것이고 내용은 같음 */
(()=>{const M=new Map(),U=new Map(),T={webp:'image/webp',jpg:'image/jpeg',png:'image/png',wav:'audio/wav',mp3:'audio/mpeg'},B=new URL('.',location.href).href;
window.__PK=(ix,b64)=>{const s=atob(b64),a=new Uint8Array(s.length);for(let i=0;i<s.length;i++)a[i]=s.charCodeAt(i);let o=0;for(const[n,l]of ix){M.set(n,new Blob([a.subarray(o,o+l)],{type:T[n.split('.').pop()]}));o+=l}};
const key=u=>{try{const x=new URL(u,document.baseURI).href.split(/[?#]/)[0];return x.startsWith(B)?decodeURI(x.slice(B.length)):''}catch(e){return''}},url=n=>{let v=U.get(n);if(!v)U.set(n,v=URL.createObjectURL(M.get(n)));return v};
for(const C of[HTMLImageElement,HTMLMediaElement]){const d=Object.getOwnPropertyDescriptor(C.prototype,'src');Object.defineProperty(C.prototype,'src',{configurable:true,enumerable:true,get:d.get,set(v){const n=key(v);d.set.call(this,M.has(n)?url(n):v)}})}
const f=window.fetch.bind(window);window.fetch=(i,o)=>{const n=typeof i=='string'||i instanceof URL?key(String(i)):'';return M.has(n)?Promise.resolve(new Response(M.get(n),{status:200})):f(i,o)}})();
