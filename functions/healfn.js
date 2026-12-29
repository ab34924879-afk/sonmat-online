/* 손맛 온라인 · 파티 회복 확인 함수의 배포 모양 (B-238). 내용은 healcall.js.
   운영자 승인 전이라 index.js에 넣지 않았다. 승인되면 index.js에 아래 한 줄을 넣는다:
     Object.assign(exports, require('./healfn'));
   함께 필요한 것: firebase/b238.database.rules.json, Firestore casts·pinv·parties의 exp 필드 TTL 정책.
   복구 이벤트의 재시도 간격은 기본이 10초부터라 15초 유효 시간에 한 번뿐이다. 적용할 때 Pub/Sub 구독의 최소 간격을 1초로 줄인다. */
'use strict';
const { onCall, HttpsError } = require('firebase-functions/v2/https');
const { onDocumentCreated } = require('firebase-functions/v2/firestore');
const { onSchedule } = require('firebase-functions/v2/scheduler');
const { initializeApp } = require('firebase-admin/app');
const { getFirestore } = require('firebase-admin/firestore');
const { getDatabaseWithUrl } = require('firebase-admin/database');
const { make } = require('./healcall');

/* 어느 프로젝트의 어느 저장소인지는 환경에서만 정한다. 다른 프로젝트 주소로 대신 붙지 않는다: 없거나 어긋나면 함수가 모든 요청을 거절한다.
   파일을 읽을 때가 아니라 부를 때 확인한다. 같은 묶음의 다른 함수(대련 등)까지 멈추지 않게 */
function dbUrl(env = process.env) {
  let prj = env.GCLOUD_PROJECT || ''; if (!prj) try { prj = JSON.parse(env.FIREBASE_CONFIG || '{}').projectId || ''; } catch (e) { }
  const url = env.HEAL_DB_URL || '', m = /^https:\/\/([a-z0-9-]+)-default-rtdb\.[a-z0-9-]+\.firebasedatabase\.app\/?$/.exec(url);
  if (!prj || !m || m[1] !== prj) throw new Error('HEAL_DB_URL does not belong to this project'); return url;
}
/* 함수와 Firestore는 서울, RTDB는 싱가포르. 늘 켜 두는 인스턴스는 0개 */
const BOX = { region: 'asia-northeast3', memory: '256MiB', cpu: 1, maxInstances: 3, minInstances: 0 };
let H = null; const heal = () => { if (H) return H; const url = dbUrl(), db = getDatabaseWithUrl(url);
  /* 회복함은 규칙이 적용되는 이름으로 쓴다: 비상 중단과 "같은 ID는 한 번만"을 데이터베이스가 쓰는 순간에 확인한다 */
  const box = getDatabaseWithUrl(url, initializeApp({ databaseAuthVariableOverride: { uid: 'heal-fn' } }, 'heal-box')); db.ref(); box.ref(); /* 두 연결을 함께 연다 */
  return H = make({ back: process.env.HEAL_BACK === '1', fs: getFirestore(), db, box, log: (k, v) => console.log(JSON.stringify({ heal: k, v })) }); };

/* 브라우저는 다른 주소의 함수를 부르기 전에 "불러도 되나"를 먼저 묻는다(OPTIONS). 그 답을 2시간 기억하게 해 회복마다 한 번 더 다녀오지 않게 한다. 로그인 확인은 그대로 본 요청마다 한다 */
const asked = f => Object.assign((q, r) => { if (q.method === 'OPTIONS') r.setHeader('Access-Control-Max-Age', '7200'); return f(q, r); }, f);
exports.heal = asked(onCall(Object.assign({ concurrency: 80, timeoutSeconds: 20, cors: true }, BOX), req => {
  const uid = req.auth && req.auth.uid; if (!uid) throw new HttpsError('unauthenticated', 'login'); let h; try { h = heal(); } catch (e) { console.error(JSON.stringify({ heal: 'env', v: e.message })); throw new HttpsError('failed-precondition', 'heal-env'); } return h.call(uid, req.data);
}));
exports.healRecover = onDocumentCreated(Object.assign({ document: 'casts/{id}', retry: true, concurrency: 80, timeoutSeconds: 30 }, BOX), e => heal().recover(e.params.id));
exports.healSweep = onSchedule(Object.assign({}, BOX, { schedule: 'every 5 minutes', maxInstances: 1 }), async () => { const n = await heal().sweep(); if (n.late || n.miss) console.log(JSON.stringify({ heal: 'sweep', v: n })); });
Object.defineProperty(exports, '_dbUrl', { value: dbUrl }); // 시험용. 열거되지 않아 배포 목록에 들어가지 않는다
