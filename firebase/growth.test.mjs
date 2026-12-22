import {initializeApp} from 'firebase/app';
import {getAuth,connectAuthEmulator,createUserWithEmailAndPassword} from 'firebase/auth';
import {getFirestore,connectFirestoreEmulator,doc,setDoc,getDoc} from 'firebase/firestore';
// HP 성장 씨앗: 첫 저장 때 서버 함수가 한 번만 만들고, 플레이어는 못 바꾼다
// npx firebase emulators:exec --only firestore,auth,functions --project sonmat-online "node firebase/growth.test.mjs"
const app=initializeApp({apiKey:'fake',projectId:'sonmat-online'}),auth=getAuth(app),db=getFirestore(app);
connectAuthEmulator(auth,'http://127.0.0.1:9099',{disableWarnings:true});connectFirestoreEmulator(db,'127.0.0.1',8080);
const sleep=ms=>new Promise(r=>setTimeout(r,ms));let pass=0,fail=0;const ok=(n,c)=>{c?pass++:fail++;console.log(c?'ok  ':'FAIL',n)};
const no=p=>p.then(()=>false,()=>true),raw=lv=>JSON.stringify({v:2,slots:[{nm:'새싹',cls:'squire',lv,xp:0,gold:0},null,null]});
const id='grow'+Date.now()%1e6,u=(await createUserWithEmailAndPassword(auth,id+'@sonmat-online.game','sm#pass1')).user;
const S=doc(db,'saves/'+u.uid),G=doc(db,'growth/'+u.uid),save=lv=>setDoc(S,{data:raw(lv),id,t:Date.now()});
const seed=async()=>{for(let i=0;i<24;i++){const d=await getDoc(G);if(d.exists())return d.data();await sleep(500)}return null};
ok('no seed before the first save',!(await getDoc(G)).exists());
ok('player cannot make the seed',await no(setDoc(G,{seed:'mine',t:1})));
await Promise.all([save(1),save(1)]);const a=await seed();ok('first save makes the seed',!!a&&/^[0-9a-f]{32}$/.test(a.seed));
await save(2);await save(3);await sleep(2500);const b=await seed();ok('later saves keep the same seed',!!a&&a.seed===b.seed&&a.t===b.t);
ok('player cannot change the seed',await no(setDoc(G,{seed:'mine',t:1})));
console.log(`\n${pass} passed, ${fail} failed`);process.exit(fail?1:0);
