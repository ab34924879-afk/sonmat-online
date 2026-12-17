  /* ---------- recorded sound (CC0 files in audio/, sources in audio/CREDITS.md) ----------
     music: one track per region, streamed through two <audio> elements that crossfade on a region change.
     hits and deaths: short pre-mixed samples per monster body type. If a file cannot load (offline, opened as a
     local file) everything falls back to the synthesised sounds above. */
  const AUD='audio/',BGM={town:'town',harbor:'harbor',ember:'ember',field:'field',forest:'forest',wolf:'wolf',orc:'orc',desert:'desert',giant:'giant',volcano:'volcano',sea:'sea',dungeon:'dungeon'};
  const MUS={ok:false,el:null,g:null,name:null,tm:0};
  const SB={};let sLoaded=false,hitN=0,hitT=0;
  const HITK={small:'flesh',big:'flesh',beast:'flesh',boar:'flesh',undead:'flesh',stone:'hard',crystal:'hard',metal:'metal',metalbug:'metal',bone:'bone',slime:'slime',insect:'shell',spirit:'spirit'};
  const DIEK={small:['small1','small2'],big:['big1','big2'],beast:['beast1','beast2'],boar:['boar'],undead:['undead1','undead2'],bone:['bone'],stone:['stone'],crystal:['stone'],metal:['metal'],metalbug:['metal'],insect:['insect'],slime:['slime']};
  function loadAudio(){if(sLoaded||location.protocol=='file:')return;sLoaded=true;
    const names=['hit_crit'];for(const k of['flesh','hard','metal','bone','slime','shell','spirit'])for(let i=1;i<=3;i++)names.push('hit_'+k+i);
    for(const a of Object.values(DIEK))for(const n of a)names.push('die_'+n);
    for(const n of new Set(names))fetch(AUD+'sfx/'+n+'.wav').then(r=>{if(!r.ok)throw 0;return r.arrayBuffer()}).then(b=>new Promise((ok,no)=>A.decodeAudioData(b,ok,no))).then(buf=>{SB[n]=buf}).catch(()=>{});
    /* one music player, first started inside this tap so that phones let it play again on later region changes */
    const el=new Audio();el.loop=true;el.preload='auto';
    try{const src=A.createMediaElementSource(el),g=A.createGain();g.gain.value=0;src.connect(g);g.connect(musBus);MUS.el=el;MUS.g=g}catch(e){return}
    /* a track that will not load hands the music back to the synthesised themes */
    el.addEventListener('error',()=>{if(el.getAttribute('src')){MUS.ok=false;MUS.name=null;el.pause()}});
    MUS.ok=true;bgmPick(want,true)}
  /* region name (as shown in the corner tag) -> music track */
  function areaTrack(z){let n='';try{n=zoneOf(P.x,P.y)||''}catch(e){}
    if(/바람항/.test(n))return'harbor';if(/잿불/.test(n))return'ember';if(z=='village')return'town';if(/잿빛 바다/.test(n))return'sea';
    if(z=='dark'||/던전 [12]층|탑 \d+층/.test(n))return'dungeon';if(z=='volcano'||/화염의 섬|분화구/.test(n))return'volcano';
    if(/거미 숲|가시덤불|지하던전 입구/.test(n))return'forest';if(/늑대|달의 제단/.test(n))return'wolf';if(/오크/.test(n))return'orc';
    if(/사막|오아시스/.test(n))return'desert';if(/골렘|용광로|거인/.test(n))return'giant';return'field'}
  /* a region change fades the old track out (0.7 s), swaps the file and fades the new one in */
  function bgmPick(z,first){if(!MUS.ok||!A)return;const t=BGM[areaTrack(z)];if(!t||t==MUS.name)return;MUS.name=t;
    const el=MUS.el,g=MUS.g.gain,ct=A.currentTime,swap=()=>{if(MUS.name!==t)return;el.src=AUD+'bgm/'+t+'.mp3';g.cancelScheduledValues(A.currentTime);g.setValueAtTime(0,A.currentTime);g.linearRampToValueAtTime(1,A.currentTime+1.5);musRun(true)};
    clearTimeout(MUS.tm);if(first||!el.getAttribute('src')){swap();return}
    g.cancelScheduledValues(ct);g.setValueAtTime(g.value,ct);g.linearRampToValueAtTime(0,ct+.7);MUS.tm=setTimeout(swap,750)}
  function musRun(on){const el=MUS.el;if(!el||!MUS.ok||!el.getAttribute('src'))return;if(on&&pref.bgm&&!halted){const p=el.play();p&&p.catch&&p.catch(()=>{})}else el.pause()}
  function smp(n,{rate=1,v=1,d=0}={}){const b=SB[n];if(!b)return false;const s=A.createBufferSource(),g=A.createGain();s.buffer=b;s.playbackRate.value=rate;g.gain.value=v;s.connect(g);g.connect(outBus||sfxBus);s.start(now()+d);return true}
  const pick=(k,n)=>k+(1+Math.floor(Math.random()*n));
  /* a hit: one body-type sample (random variant and pitch), a crit layer on top, and a small weapon colour for arrows and spells */
  function sHit(o){const vo=VO[o.type],kind=vo?vo[0]:o.slime?'slime':'small',hk=HITK[kind]||'flesh',n=pick('hit_'+hk,3);if(!SB[n])return false;
    const t=now();if(t-hitT>.06){hitT=t;hitN=0}if(++hitN>3)return true;/* arrow rain: at most 3 hit samples in any 60 ms */
    smp(n,{rate:rnd(.93,1.07)*(o.big?.86:1),v:o.big?1:.9});if(o.crit)smp('hit_crit',{rate:rnd(.97,1.03),v:.85});
    if(o.w=='bow')noise(.03,{ft:'bandpass',f:5200,q:5,v:.07,t:t+.01});else if(o.w=='staff')tone(1320*rnd(.95,1.05),.18,{type:'triangle',to:2640,v:.035,wet:.6});
    if(vo&&vo[2])noise(.18,{ft:'highpass',f:4500,v:.08,a:.02});return true}
  /* a death: the cry and the body crashing to the ground are one sample; spirits keep their synthesised fade-out */
  function sDie(o){const vo=VO[o.type],kind=vo?vo[0]:o.slime?'slime':o.big?'big':'small',L=DIEK[kind];if(!L)return false;
    const n='die_'+L[Math.floor(Math.random()*L.length)];if(!SB[n])return false;
    const t=now();if(t-dieT>.18){dieT=t;dieN=0}if(++dieN>3)return true;
    smp(n,{rate:rnd(.95,1.04)*(o.big?.9:1),v:o.big?1:.85});if(vo&&vo[2]){noise(.7,{ft:'highpass',f:3600,v:.1,a:.06,t:t+.05,wet:.4});crackle(t+.05,8,.6,.1)}return true}
  {const h0=FX.hit,d0=FX.die;FX.hit=(o={})=>{if(!sHit(o))h0(o)};FX.die=(o={})=>{if(!sDie(o))d0(o)}}
