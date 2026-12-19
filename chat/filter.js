/* b336 채팅 욕설 필터 (CHATF)
   - 보낼 때와 받을 때 모두 거쳐서, 걸린 글자만 *로 가립니다. 대화 자체는 막지 않아요.
   - 띄어쓰기·기호·숫자 끼워 넣기(시.발, 시1발), 자모 쪼개기(ㅅㅣㅂㅏㄹ), 초성(ㅅㅂ, ㅂㅅ),
     늘려 쓰기(씨이이발, fuuuck), 영어 섞기(c발), 리트 표기(sh1t, f.u.c.k)까지 잡습니다.
   - 멀쩡한 말(시발점, 등신대, 새끼손가락, shiitake …)은 예외 목록으로 살려 둡니다.
   - 띄어 쓴 두 낱말을 이어 붙여 생기는 오탐(꽃병 신나 → 병신)은 낱말 경계 규칙으로 막습니다.
   예전 브라우저에서도 돌아가도록 정규식 lookbehind는 쓰지 않습니다. */
(function(){
'use strict';
var CHO='ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ',JUNG='ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ',
    JONG=['','ㄱ','ㄲ','ㄳ','ㄴ','ㄵ','ㄶ','ㄷ','ㄹ','ㄺ','ㄻ','ㄼ','ㄽ','ㄾ','ㄿ','ㅀ','ㅁ','ㅂ','ㅄ','ㅅ','ㅆ','ㅇ','ㅈ','ㅊ','ㅋ','ㅌ','ㅍ','ㅎ'],
    VV={'ㅗㅏ':'ㅘ','ㅗㅐ':'ㅙ','ㅗㅣ':'ㅚ','ㅜㅓ':'ㅝ','ㅜㅔ':'ㅞ','ㅜㅣ':'ㅟ','ㅡㅣ':'ㅢ'},
    LEET={'0':'o','1':'i','!':'i','|':'i','3':'e','4':'a','@':'a','5':'s','$':'s','7':'t'},
    LIKE_I={'1':1,'l':1,'i':1,'|':1,'!':1};   // ㅅl발, ㅅ1발 처럼 ㅣ 대신 쓰는 글자
function isSyl(c){return c>='가'&&c<='힣'}
function isJamo(c){return c>='ㄱ'&&c<='ㅣ'}
function isCons(c){return c>='ㄱ'&&c<='ㅎ'}
function isVow(c){return c>='ㅏ'&&c<='ㅣ'}
function isLat(c){return c>='a'&&c<='z'}
function isDig(c){return c>='0'&&c<='9'}
// 옛한글 조합용 자모(U+1100대)를 일반 호환 자모로
function compat(c){var k=c.charCodeAt(0);
  if(k>=0x1100&&k<=0x1112)return CHO[k-0x1100];
  if(k>=0x1161&&k<=0x1175)return JUNG[k-0x1161];
  if(k>=0x11A8&&k<=0x11C2)return JONG[k-0x11A7];
  return c}
function base(c){ // 전각·악센트 → 기본 라틴 소문자
  if(isSyl(c)||isJamo(c))return c;var k=c.charCodeAt(0);if(k>=0x1100&&k<=0x11FF)return compat(c);
  var n=c;try{n=c.normalize('NFKD').replace(/[\u0300-\u036f]/g,'')}catch(e){}
  return n.toLowerCase()}

/* 원문을 글자 단위 항목으로: 각 항목은 원문의 [a,b) 위치를 기억합니다. ts=낱말 첫 글자 */
function items(s){var out=[],ws=true,i=0;
  while(i<s.length){var k=s.codePointAt(i),w=k>0xffff?2:1,ch=s.substr(i,w);
    if(/\s/.test(ch)){ws=true;i+=w;continue}
    var b=base(ch);
    out.push({c:b.length===1?b:(b.charAt(0)||''),a:i,b:i+w,ts:ws});ws=false;i+=w}
  return out}

/* 한글 뼈대: 한글·자모·라틴만 남기고(숫자는 keepDig일 때만), 쪼갠 자모를 다시 조립 */
function koSkel(raw,keepDig){
  var L=[],i,it;
  for(i=0;i<raw.length;i++){it=raw[i];var c=it.c;
    if(LIKE_I[c]&&L.length&&isCons(L[L.length-1].c)&&i+1<raw.length){c='ㅣ'} // 자음 뒤 l/1/| → ㅣ
    if(isSyl(c)||isJamo(c)||isLat(c)||(keepDig&&isDig(c)))L.push({c:c,a:it.a,b:it.b,ts:it.ts});
    else if(it.ts&&i+1<raw.length&&!raw[i+1].ts)raw[i+1]={c:raw[i+1].c,a:raw[i+1].a,b:raw[i+1].b,ts:true}}
  var R=[];
  for(i=0;i<L.length;i++){var x=L[i],n=L[i+1],ci=CHO.indexOf(x.c);
    if(ci>=0&&n&&isVow(n.c)){
      var v=n.c,e=n.b,j=i+2;
      if(L[j]&&isVow(L[j].c)&&VV[v+L[j].c]){v=VV[v+L[j].c];e=L[j].b;j++}
      var f=0,t=L[j];
      if(t&&isCons(t.c)&&JONG.indexOf(t.c)>0&&!(L[j+1]&&isVow(L[j+1].c))){f=JONG.indexOf(t.c);e=t.b;j++}
      R.push({c:String.fromCharCode(0xAC00+(ci*21+JUNG.indexOf(v))*28+f),a:x.a,b:e,ts:x.ts});i=j-1;continue}
    // 받침만 따로 붙인 경우: 시바ㄹ → 시발 (ㅋㅋ처럼 자모가 이어지면 그대로)
    if(isSyl(x.c)&&(x.c.charCodeAt(0)-0xAC00)%28===0&&n&&isCons(n.c)&&!n.ts&&JONG.indexOf(n.c)>0&&!(L[i+2]&&isJamo(L[i+2].c))){
      R.push({c:String.fromCharCode(x.c.charCodeAt(0)+JONG.indexOf(n.c)),a:x.a,b:n.b,ts:x.ts});i++;continue}
    R.push(x)}
  return R}

/* 영어 뼈대: 라틴 글자 + 리트 숫자/기호. tl=그 낱말의 글자 수 */
function enSkel(raw){var R=[],tok=[],toks=[];
  for(var i=0;i<raw.length;i++){var it=raw[i];if(it.ts&&tok.length){toks.push(tok);tok=[]}
    var c=it.c;if(!isLat(c))c=LEET[c]||'';
    if(c)tok.push({c:c,a:it.a,b:it.b,ts:false})}
  if(tok.length)toks.push(tok);
  toks.forEach(function(t){
    t[0].ts=true;t.forEach(function(x){x.tl=t.length;R.push(x)})});
  return R}

function rep(w){return w.split('').map(function(c){return c+'+'}).join('')}
var X='[이으]*'; // 씨이이발, 병으신 같은 늘려 쓰기
/* p=정규식, lat=앞 글자가 라틴이면 무시(abc바 오탐 방지), dig=앞 글자가 숫자면 무시 */
var KO=[
 {p:'(?:[시씨쒸씌싀쓰]|ㅅ|ㅆ)'+X+'(?:[발빨팔벌뻘밸빡벨]|ㅂ|ㅃ)'},
 {p:'(?:[시씨쒸씌싀쓰]|ㅆ)'+X+'[바빠파]'},
 {p:'(?:c|s|ss|si|ssi|shi)(?:[발빨팔벌바빠]|ㅂ)',lat:1},
 {p:'ㅄ'},{p:'(?:[병븅빙뱅븽]|ㅂ)'+X+'(?:[신싄씬]|ㅅ)'},{p:'[병븅빙]딱'},
 {p:'[새섀쌔쎄]끼'},{p:'ㅅㄲ'},{p:'개(?:[새섀쌔세쎄색]|ㅅ)(?:[끼기키꺄]|ㄲ)'},
 {p:'[존좃좆][나내니]'},{p:'조낸'},{p:'ㅈㄴ'},{p:'좆(?:같|까)?'},{p:'좃'},{p:'조까'},
 {p:'[지찌]랄'},{p:'ㅈㄹ'},
 {p:'씹(?:[새세쌔색할년놈창알팔것]|ㅅ|ㄲ|ㄴ)'},
 {p:'엿(?:먹|머그|까)'},{p:'[염옘]병'},{p:'썅(?:년|놈)?'},{p:'쌍(?:년|놈|넘|뇬)'},
 {p:'(?:[미밋믿]친|미췬|ㅁㅊ)(?:[놈넘년뇬것개]|새끼|ㄴ)'},
 {p:'느금(?:마|빵)?'},{p:'느개비'},{p:'(?:니|느그)(?:[애에]미|[애에]비)'},{p:'니미럴'},{p:'니기미'},{p:'니미씨'},
 {p:'[애에]미(?:뒤|없|터|창)'},{p:'[애에]비(?:뒤|없)'},{p:'[엠앰]창'},
 {p:'등신'},{p:'찐따'},{p:'개(?:같|가튼|가틈)'},
 {p:'[섹쎅섻쌕]스'},{p:'[보자]지털'},{p:'[보자]짓'},{p:'좆물'},{p:'딸딸이'},{p:'강간'},{p:'윤간'},
 {p:'창녀'},{p:'호로자식'},{p:'후레자식'},{p:'틀딱'},{p:'한남충'},{p:'김치녀'},{p:'맘충'},{p:'급식충'}
];
var KO_DIG=[{p:'(?:[시씨]|ㅅ|ㅆ|c|ss)18'},{p:'18(?:놈|넘|롬|럼|새|색)',dig:1}];
var EN=['fuck','fuk','fck','fuq','phuck','fxck','shit','sht','bitch','btch','biatch','asshole','dumbass','bastard','cunt',
  'dick','pussy','cocksuck','motherf','whore','slut','nigg','fag','retard','wtf','stfu','porn','sex',
  // 한글을 영문 자판으로 친 것: 시발 tlqkf, 병신 qudtls, 존나 whssk, 개새끼 rotorl, 지랄 wlfkf, 섹스 tprtm
  'ssibal','sibal','shibal','tlqkf','qudtls','whssk','rotorl','wlfkf','tprtm'].map(function(w){return {p:rep(w)}});
// 멀쩡한 말: 이 안에 들어간 걸림은 무시
var KO_OK=['시발점','시발역','시발전','시발택','시발로','시바견','시바이누','시바스','가시바','다시바','병신청','병신기','병신나','병신발','병신고','병신호','병신경','병신선','병신문',
  '등신대','등신불','새끼손','새끼발','새끼줄','새끼를낳','새끼낳','강간호'];
var EN_OK=['shiitake','shitake','dickens','dickinson','scunthorpe','retardant','fagin','cocksure','essex','sussex','sextant','sexton'];

function scan(sk,list,ok,mark,mode){
  var str=sk.map(function(x){return x.c}).join('');if(!str)return;
  var okR=[];ok.forEach(function(w){var k=str.indexOf(w);while(k>=0){okR.push([k,k+w.length]);k=str.indexOf(w,k+1)}});
  list.forEach(function(e){var re=e.re||(e.re=new RegExp(e.p,'g')),m;re.lastIndex=0;
    while((m=re.exec(str))){var s=m.index,t=s+m[0].length;if(t===s){re.lastIndex++;continue}
      var prev=s>0?str.charAt(s-1):'';
      if(e.lat&&isLat(prev)||e.dig&&isDig(prev)){re.lastIndex=s+1;continue}
      var inOk=okR.some(function(r){return r[0]<=s&&t<=r[1]});
      if(!inOk&&spanOK(sk,s,t,mode))mark(sk,s,t);re.lastIndex=s+1}})}
// 띄어쓰기를 넘는 걸림: 한글은 낱말 첫 글자에서 시작해야(꽃병 신나 X / 병 신 O),
// 영어는 한 글자씩 띄어 쓴 경우만(f u c k O / is hit X)
function spanOK(sk,s,t,mode){
  for(var k=s+1;k<t;k++)if(sk[k].ts){
    if(mode==='en'){if(sk[k-1].tl!==1||sk[k].tl!==1)return false}
    else if(!sk[s].ts)return false}
  return true}

function clean(text){
  text=String(text==null?'':text);var hit=false;
  // 손가락 욕 이모지
  text=text.replace(/\uD83D\uDD95(?:\uD83C[\uDFFB-\uDFFF])?/g,function(){hit=true;return '*'});
  var raw=items(text),cut=new Uint8Array(text.length+1);
  function mark(sk,s,t){hit=true;for(var a=sk[s].a;a<sk[t-1].b;a++)cut[a]=1}
  var k1=koSkel(raw.slice(),false);
  scan(k1,KO,KO_OK,mark,'ko');
  scan(koSkel(raw.slice(),true),KO_DIG,[],mark,'ko');
  scan(enSkel(raw),EN,EN_OK,mark,'en');
  // 혼자 쓴 낱말만 거르는 말: 보지/자지/잠지(‘보지 마’, ‘보지?’는 살림), ㅗ
  var toks=[],cur=null;k1.forEach(function(x,i){if(x.ts||!cur){cur={s:i,t:i+1};toks.push(cur)}else cur.t=i+1});
  toks.forEach(function(tk,i){var w=k1.slice(tk.s,tk.t).map(function(x){return x.c}).join('');
    var next=toks[i+1]?k1[toks[i+1].s].c:'',after=text.charAt(k1[tk.t-1].b);
    if(/^ㅗ+$/.test(w)||(/^(?:보지|자지|잠지)$/.test(w)&&!/[마말않못도]/.test(next)&&after!=='?'))mark(k1,tk.s,tk.t)});
  if(!hit)return {text:text,hit:false};
  var out='';for(var i=0;i<text.length;){var cp=text.codePointAt(i),w=cp>0xffff?2:1,ch=text.substr(i,w);
    out+=cut[i]&&!/\s/.test(ch)?'*':ch;i+=w}
  return {text:out,hit:true}}

window.CHATF={clean:clean,has:function(t){return clean(t).hit}};
})();
