import {initializeApp} from 'firebase/app';
import {getAuth,connectAuthEmulator,createUserWithEmailAndPassword,signOut} from 'firebase/auth';
import {getFirestore,connectFirestoreEmulator,doc,setDoc,getDoc,getDocs,collection,query,orderBy,limit} from 'firebase/firestore';
// 실행: functions/.env 에 SAVE_CHECK_MODE=flag 또는 revert 를 적고
// MODE=flag npx firebase emulators:exec --only firestore,auth,functions --project sonmat-online "node firebase/save-check.test.mjs"
const MODE=process.env.MODE;
const app=initializeApp({apiKey:'fake',projectId:'sonmat-online'});
const auth=getAuth(app);connectAuthEmulator(auth,'http://127.0.0.1:9099',{disableWarnings:true});
const db=getFirestore(app);connectFirestoreEmulator(db,'127.0.0.1',8080);
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const box=s=>JSON.stringify(Object.assign({},s,{v:2,slots:[s,null,null]}));
const ch=o=>Object.assign({nm:'리온',cls:'knight',lv:30,xp:1000,gold:50000},o);
let pass=0,fail=0;const ok=(n,c)=>{c?pass++:fail++;console.log(c?'ok  ':'FAIL',n)};
async function flagsFor(uid){await sleep(3500);const gm=await createUserWithEmailAndPassword(auth,'peaceofage@sonmat-online.game','sm#gmpass').catch(()=>null);
  const {signInWithEmailAndPassword}=await import('firebase/auth');await signInWithEmailAndPassword(auth,'peaceofage@sonmat-online.game','sm#gmpass');
  const q=await getDocs(query(collection(db,'flags'),orderBy('t','desc'),limit(50)));const r=q.docs.map(d=>d.data()).filter(f=>f.uid===uid);return r}
const u=(await createUserWithEmailAndPassword(auth,`alice${MODE}@sonmat-online.game`,'sm#pass1')).user;const id='alice'+MODE;
const ref=doc(db,'saves/'+u.uid);
await setDoc(ref,{data:box(ch()),id,t:Date.now()});await sleep(1500);
await setDoc(ref,{data:box(ch({xp:4000,gold:50500})),id,t:Date.now()});
let f=await flagsFor(u.uid);ok(MODE+': normal saves not flagged',f.length===0);
const {signInWithEmailAndPassword}=await import('firebase/auth');await signInWithEmailAndPassword(auth,id+'@sonmat-online.game','sm#pass1');
await setDoc(ref,{data:box(ch({lv:49,gold:99999999})),id,t:Date.now()});
f=await flagsFor(u.uid);ok(MODE+': cheat flagged',f.length===1&&f[0].hits[0].reasons.join()=='lv-over,lv-fast,gold-fast');
console.log(JSON.stringify(f[0]&&{hits:f[0].hits,reverted:f[0].reverted,mode:f[0].mode,raw:!!f[0].raw}));
const cur=JSON.parse((await getDoc(doc(db,'saves/'+u.uid))).data().data);
if(MODE=='revert'){ok('revert: save rolled back to lv30',cur.lv===30);ok('revert: raw kept for restore',!!f[0].raw);}
else ok('flag: save left as is',cur.lv===49);
// 지금 한도(39)만 넘은 레벨은 어느 모드에서도 되돌리지 않는다. 성장 씨앗은 꺼 두면 만들지 않는다
const u2=(await createUserWithEmailAndPassword(auth,`bob${MODE}@sonmat-online.game`,'sm#pass1')).user,ref2=doc(db,'saves/'+u2.uid);
await setDoc(ref2,{data:box(ch({lv:39})),id:'bob'+MODE,t:Date.now()});await sleep(1500);await setDoc(ref2,{data:box(ch({lv:40,xp:0})),id:'bob'+MODE,t:Date.now()});
f=await flagsFor(u2.uid);ok(MODE+': lv 40 only noted',f.length===1&&f[0].hits[0].reasons.join()=='lv-over'&&!f[0].reverted);
ok('no growth seed while off',!(await getDoc(doc(db,'growth/'+u2.uid))).exists());
// GM edit is not checked
await setDoc(doc(db,'saves/'+u.uid),{data:box(ch({lv:45,gold:1e8})),id,t:Date.now(),gm:true});
const n0=(await flagsFor(u.uid)).length;ok(MODE+': GM edit not flagged',n0===1);
console.log(`\n${pass} passed, ${fail} failed`);process.exit(fail?1:0);
