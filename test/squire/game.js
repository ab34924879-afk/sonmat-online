// fake Firebase (auth, Firestore save, realtime db + event stream) + static game server, with switchable network faults
const http=require('http'),fs=require('fs'),path=require('path'),zlib=require('zlib');
module.exports=(ROOT,PORT)=>{const DB={saves:{},pres:{}},F={},L=[],ES=new Set();let clk=0;
const MT={html:'text/html',js:'text/javascript',css:'text/css',webp:'image/webp',png:'image/png',jpg:'image/jpeg',json:'application/json',wav:'audio/wav',mp3:'audio/mpeg',woff2:'font/woff2',svg:'image/svg+xml',txt:'text/plain'};
const J=(r,c,o)=>{r.writeHead(c,{'content-type':'application/json','access-control-allow-origin':'*'});r.end(JSON.stringify(o))};
const ut=()=>new Date(1.7e12+(++clk)*1000).toISOString();
const ev=(type,p,d)=>{for(const e of ES)if(!e.dead)e.r.write(`event: ${type}\ndata: ${JSON.stringify({path:p,data:d})}\n\n`)};
const s=http.createServer((q,r)=>{let b='';q.on('data',d=>b+=d);q.on('end',()=>{const u=new URL(q.url,'http://x'),p=decodeURIComponent(u.pathname);
 if(p.startsWith('/fs/')){const uid=p.split('/').pop(),kind=p.includes('/saves/')?'save':'other';if(kind=='other')return J(r,404,{error:{status:'NOT_FOUND',message:'x'}});
  if(q.method=='GET'){L.push('GET');if(F.hangGet){return}const d=DB.saves[uid];return d?J(r,200,{fields:{data:{stringValue:d.raw}},updateTime:d.ut}):J(r,404,{error:{status:'NOT_FOUND'}})}
  if(F.hangPut){F.hangPut--;L.push('PUT-hang');return}
  const d=DB.saves[uid],w=u.searchParams.get('currentDocument.updateTime'),x=u.searchParams.get('currentDocument.exists');
  if(w&&(!d||d.ut!=w)||x=='false'&&d){L.push('PUT-409');return J(r,400,{error:{status:'FAILED_PRECONDITION',message:'stale'}})}
  const n=DB.saves[uid]={raw:JSON.parse(b).fields.data.stringValue,ut:ut()};
  if(F.lose){F.lose--;L.push('PUT-lost');return q.socket.destroy()}L.push('PUT');return J(r,200,{updateTime:n.ut})}
 if(p.startsWith('/tok/')||p.startsWith('/idt/'))return J(r,200,{id_token:'t',refresh_token:'r',expires_in:'3600',idToken:'t',refreshToken:'r',localId:'me',expiresIn:'3600'});
 if(p.startsWith('/rt/')){const a=p.slice(4).replace(/\.json$/,'').split('/');if((q.headers.accept||'').includes('event-stream')){r.writeHead(200,{'content-type':'text/event-stream','access-control-allow-origin':'*'});const e={r,dead:false};ES.add(e);L.push('SSE');r.on('close',()=>ES.delete(e));r.write(`event: put\ndata: ${JSON.stringify({path:'/',data:DB.pres})}\n\n`);return}
  if(F.hangNet){L.push('NET-hang');return}
  if(a[0]=='pres'&&a.length>=4){const id=a[3],o=b?JSON.parse(b):null;if(q.method=='DELETE'){delete DB.pres[id];ev('put','/'+id,null)}else if(q.method=='PUT'){DB.pres[id]=o;ev('put','/'+id,o)}else{DB.pres[id]=Object.assign(DB.pres[id]||{},o);ev('patch','/'+id,o)}}
  return J(r,200,{})}
 const f=path.join(ROOT,p.replace(/\/$/,'/index.html'));fs.readFile(f,(e,b)=>{if(e){r.writeHead(404);return r.end()}
  if(f.endsWith('/index.html')&&p.length<13){const o='http://localhost:'+PORT;let t=b.toString();const K="addEventListener('pagehide',()=>{try{if(started)";if(t.split(K).length!=2)throw 'hook';
   t=t.replace(K,()=>'window.__ev=s=>eval(s);'+K).replaceAll('https://firestore.googleapis.com',o+'/fs').replaceAll('https://securetoken.googleapis.com',o+'/tok').replaceAll('https://identitytoolkit.googleapis.com',o+'/idt').replaceAll('https://sonmat-online-default-rtdb.asia-southeast1.firebasedatabase.app',o+'/rt');b=Buffer.from(t)}
  r.writeHead(200,{'content-type':MT[f.split('.').pop()]||'application/octet-stream'});r.end(b)})})}).listen(PORT);
return{DB,F,L,ES,ev,ut,close(){s.closeAllConnections();s.close()}}};
