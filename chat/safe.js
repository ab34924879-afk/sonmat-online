/* b523 채팅 차단·신고 (SAFE, B-038)
   - 차단: 그 모험가의 채팅, 말풍선, 파티 신청이 내 화면에 나오지 않습니다. 계정 고유번호로 막아서 캐릭터를 바꿔도 이어집니다.
     목록은 이 기기에만, 로그인한 계정별로 저장합니다. 캐릭터 저장(saves)과 서버에는 아무것도 보내지 않습니다.
   - 신고: 대상, 사유, 최근 대화를 정리해 운영자 문의 메일로 보낼 글을 만듭니다. 보내기는 이용자가 메일 앱에서 직접 누릅니다.
   게임 본체(index.html)의 함수는 SAFE.init(api)로 한 번 넘겨받습니다. */
(function(){
'use strict';
var MAX=200,HEARD=200,LINES=10,TO='sonmat.online.help@gmail.com';
var WHY=['욕설·비방·괴롭힘','도배·광고','혐오·차별 표현','부적절한 이름','운영자 사칭','현금·계정 거래','비인가 프로그램','기타'];
var $=function(id){return document.getElementById(id)},A=null,NET,toast,log,ptyPop,ptyMenu,showUI,closeUI,gmEsc;
function init(a){A=a;NET=a.NET;toast=a.toast;log=a.log;ptyPop=a.ptyPop;ptyMenu=a.ptyMenu;showUI=a.showUI;closeUI=a.closeUI;gmEsc=a.esc}
var list=null,key='',heard=[],rep=null;

function lsKey(){return 'sonmat-block:'+(A.acct||'-')}
function load(){var k=lsKey();if(list&&key===k)return list;key=k;list=new Map();
  try{var a=JSON.parse(localStorage.getItem(k)||'[]');if(Array.isArray(a))a.forEach(function(x){if(x&&typeof x.u=='string')list.set(x.u,{u:x.u,n:String(x.n||'모험가').slice(0,24),t:+x.t||0})})}catch(e){}
  return list}
function keep(){try{localStorage.setItem(key,JSON.stringify(Array.from(list.values())));return true}catch(e){return false}}
function blocked(u){return load().has(u)}

/* 다른 모험가의 채팅 한 줄 (화면에 나온 그대로). 이 접속 동안만 기억합니다 */
function onChat(u,n,x){heard.push({u:u,n:n,x:x,t:Date.now()});if(heard.length>HEARD)heard.shift();if(A.ui()=='safeOv'&&!rep)draw()}
function nameOf(u){for(var i=heard.length-1;i>=0;i--)if(heard[i].u===u)return heard[i].n;var b=load().get(u);return b?b.n:'모험가'}
function here(u){return NET.list().find(function(r){return r.uid===u})}

function block(u,n){load();if(list.has(u))return;
  if(list.size>=MAX){toast('차단은 '+MAX+'명까지 할 수 있어요. 목록에서 먼저 해제해 주세요');return}
  list.set(u,{u:u,n:String(n||'모험가').slice(0,24),t:Date.now()});var ok=keep();
  document.querySelectorAll('#log [data-u],#dkLog [data-u]').forEach(function(d){if(d.dataset.u===u)d.remove()});
  NET.hush(u);var r=here(u);
  toast(n+'님을 차단했어요'+(ok?'':'. 이 기기에 저장하지 못해 다시 접속하면 풀려요'));
  if(r&&NET.inParty(r))log('차단한 '+n+'님과는 아직 같은 파티예요. 파티를 나가려면 그 모험가를 눌러 주세요.','#c8c8c8');
  if(A.ui()=='safeOv')draw()}
function unblock(u){load();var b=list.get(u);if(!b)return;list.delete(u);keep();toast(b.n+'님의 차단을 풀었어요');if(A.ui()=='safeOv')draw()}

/* 채팅 줄을 눌렀을 때: 근처에 있으면 원래 모험가 메뉴, 없으면 차단·신고만 */
function lineMenu(u,x,y){var r=here(u);if(r){ptyMenu(r,x,y);return}var n=nameOf(u);A.click();
  var p=ptyPop('<b>'+gmEsc(n)+'</b><div>'+btns(u)+'<button data-p="x">닫기</button></div>',x,y,8000);
  p.onclick=function(e){var b=e.target.closest('button');if(!b)return;e.stopPropagation();p.hidden=true;act(b.dataset.p,u,n)}}
function btns(u){return (blocked(u)?'<button data-p="u">차단 해제</button>':'<button data-p="b">차단</button>')+'<button data-p="r">신고</button>'}
function act(k,u,n){if(k=='b')block(u,n);else if(k=='u')unblock(u);else if(k=='r')report(u,n)}

/* ---------- 창: 최근 대화 · 차단 목록 · 신고서 ---------- */
function panel(){var o=$('safeOv');if(o)return o;o=document.createElement('div');o.id='safeOv';o.className='ov';o.hidden=true;
  o.innerHTML='<div class="pnl sfP" role="dialog" aria-label="차단·신고"><div class="ph"><h3></h3><button class="x" type="button" aria-label="닫기">닫기</button></div><div id="sfB"></div></div>';
  ($('escOv')||document.body).insertAdjacentElement($('escOv')?'afterend':'beforeend',o);
  o.querySelector('.x').onclick=function(){closeUI()};
  o.addEventListener('keydown',function(e){e.stopPropagation();if(e.key=='Escape'){e.preventDefault();closeUI()}});
  o.addEventListener('click',click);return o}
function open(){rep=null;panel();showUI('safeOv');draw();$('safeOv').querySelector('.sfP').scrollTop=0}
function report(u,n){rep={u:u,n:n||nameOf(u),why:-1,memo:'',at:Date.now(),z:A.zone(),lines:heard.filter(function(h){return h.u===u}).slice(-LINES)};panel();showUI('safeOv');draw();$('safeOv').querySelector('.sfP').scrollTop=0}
function clock(t){return new Date(t).toLocaleTimeString('ko-KR',{hour:'2-digit',minute:'2-digit'})}
function draw(){var B=$('sfB'),T=$('safeOv').querySelector('h3');
  if(rep){T.textContent='신고하기';
    B.innerHTML='<p class="sfWho"><b>'+gmEsc(rep.n)+'</b>님을 신고하는 이유를 골라 주세요</p><div class="sfW">'+WHY.map(function(w,i){return '<button type="button" data-w="'+i+'" aria-pressed="false">'+w+'</button>'}).join('')+'</div>'+
      '<input id="sfMemo" maxlength="150" autocomplete="off" placeholder="덧붙일 말 (선택)" aria-label="덧붙일 말">'+
      '<h4>함께 보낼 대화 '+rep.lines.length+'줄</h4><div class="sfL">'+(rep.lines.map(function(h){return '<p><i>'+clock(h.t)+'</i> '+gmEsc(h.x)+'</p>'}).join('')||'<p class="sfN">이번 접속에서 들은 대화가 없어요. 이름이나 행동은 그대로 신고할 수 있어요.</p>')+'</div>'+
      '<div class="sfA"><button type="button" class="go" data-a="mail">메일로 신고</button><button type="button" class="go alt" data-a="copy">내용 복사</button></div>'+
      '<p class="sfN">메일 앱이 열리면 보내기를 눌러야 접수돼요. 메일 앱이 없으면 내용을 복사해 <b>'+TO+'</b>로 보내 주세요. 보낸 사람 메일 주소는 운영자에게 보여요.</p>'+
      (blocked(rep.u)?'':'<button type="button" class="sfBk" data-a="block">이 모험가 차단하기</button>');
    $('sfMemo').oninput=function(e){rep.memo=e.target.value};return}
  T.textContent='차단·신고';
  var seen=new Set(),rec=[];for(var i=heard.length-1;i>=0&&rec.length<20;i--){var h=heard[i];if(seen.has(h.u))continue;seen.add(h.u);if(!blocked(h.u))rec.push(h)}
  var bl=Array.from(load().values()).sort(function(a,b){return b.t-a.t});
  B.innerHTML='<h4>최근에 말한 모험가</h4><div class="sfR">'+(rec.map(function(h){return '<div><span><b>'+gmEsc(h.n)+'</b><i>'+gmEsc(h.x)+'</i></span><button type="button" data-r="'+h.u+'">신고</button><button type="button" data-b="'+h.u+'">차단</button></div>'}).join('')||'<p class="sfN">이번 접속에서 말한 모험가가 아직 없어요.</p>')+'</div>'+
    '<h4>차단한 모험가 '+bl.length+'명</h4><div class="sfR">'+(bl.map(function(b){return '<div><span><b>'+gmEsc(b.n)+'</b></span><button type="button" data-r="'+b.u+'">신고</button><button type="button" data-u="'+b.u+'">해제</button></div>'}).join('')||'<p class="sfN">차단한 모험가가 없어요.</p>')+'</div>'+
    '<p class="sfN">차단하면 채팅, 말풍선, 파티 신청이 보이지 않아요. 목록은 이 기기에만 저장돼요.</p>'}
function click(e){if(e.target===$('safeOv')){closeUI();return}var b=e.target.closest('button');if(!b)return;var d=b.dataset;
  if(d.w!=null&&rep){rep.why=+d.w;$('sfB').querySelectorAll('[data-w]').forEach(function(x){var on=x===b;x.classList.toggle('on',on);x.setAttribute('aria-pressed',on)});return}
  if(d.r)report(d.r,nameOf(d.r));else if(d.b)block(d.b,nameOf(d.b));else if(d.u)unblock(d.u);
  else if(d.a=='block'&&rep){block(rep.u,rep.n);b.remove()}
  else if((d.a=='mail'||d.a=='copy')&&rep){if(rep.why<0){toast('신고하는 이유를 먼저 골라 주세요');return}d.a=='mail'?mail():copy(text()).then(function(ok){toast(ok?'신고 내용을 복사했어요':'복사하지 못했어요. 화면을 찍어 메일로 보내 주세요')})}}

/* 신고서 글. n줄만 담을 수도 있음 (메일 주소줄 길이 제한 때문에) */
function text(n){var L=rep.lines.slice(n==null?0:rep.lines.length-n),st=function(t){return new Date(t).toLocaleString('ko-KR',{timeZone:'Asia/Seoul',hour12:false})};
  return ['[손맛 온라인 신고]','대상 캐릭터: '+rep.n,'대상 고유번호: '+rep.u,'사유: '+WHY[rep.why]].concat(rep.memo.trim()?['덧붙임: '+rep.memo.trim()]:[],
    ['서버: '+A.srv()+(rep.z?' / '+rep.z:''),'신고 시각: '+st(rep.at)+' (한국 시간)','신고한 캐릭터: '+A.me()],
    L.length?['','대화:'].concat(L.map(function(h){return st(h.t)+' '+h.n+': '+h.x})):[]).join('\n')}
function mailUrl(){var cap=document.body.classList.contains('touch')?8000:2000,n=rep.lines.length,u;
  do{u='mailto:'+TO+'?subject='+encodeURIComponent('[손맛 온라인] 신고')+'&body='+encodeURIComponent(text(n).replace(/\n/g,'\r\n'));if(u.length<=cap)break}while(n-->0);
  return{u:u,cut:n<rep.lines.length}}
function mail(){var m=mailUrl(),a=document.createElement('a');
  copy(text()).then(function(ok){a.href=m.u;document.body.append(a);a.click();a.remove();
    toast(ok?(m.cut?'대화가 길어 일부만 담겼어요. 전체 내용을 복사해 뒀으니 메일에 붙여 넣어 주세요':'메일 앱에서 보내기를 눌러 주세요. 내용도 복사해 뒀어요'):'메일 앱에서 보내기를 눌러 주세요')})}
function copy(t){var old=function(){try{var x=document.createElement('textarea');x.value=t;x.style.cssText='position:fixed;opacity:0';document.body.append(x);x.select();var ok=document.execCommand('copy');x.remove();return ok}catch(e){return false}};
  try{return navigator.clipboard.writeText(t).then(function(){return true},old)}catch(e){return Promise.resolve(old())}}

window.SAFE={init:init,blocked:blocked,onChat:onChat,block:block,unblock:unblock,report:report,open:open,btns:btns,act:act,lineMenu:lineMenu}})();
