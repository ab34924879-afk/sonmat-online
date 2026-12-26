/* 손맛 온라인 · 파티 회복 확인 함수의 배포 모양 (B-238). 내용은 healcall.js.
   운영자 승인 전이라 index.js에 넣지 않았다. 승인되면 index.js에 아래 한 줄을 넣는다:
     Object.assign(exports, require('./healfn'));
   함께 필요한 것: firebase/b238.database.rules.json, Firestore casts·pinv·parties의 exp 필드 TTL 정책.
   복구 이벤트의 재시도 간격은 기본이 10초부터라 15초 유효 시간에 한 번뿐이다. 적용할 때 Pub/Sub 구독의 최소 간격을 1초로 줄인다. */
'use strict';
const { onCall, HttpsError } = require('firebase-functions/v2/https');
const { onDocumentCreated } = require('firebase-functions/v2/firestore');
const { onSchedule } = require('firebase-functions/v2/scheduler');
const { getFirestore } = require('firebase-admin/firestore');
const { getDatabaseWithUrl } = require('firebase-admin/database');
const { make } = require('./healcall');

const URL = process.env.HEAL_DB_URL || process.env.DUEL_DB_URL || 'https://sonmat-online-default-rtdb.asia-southeast1.firebasedatabase.app';
/* 함수와 Firestore는 서울, RTDB는 싱가포르. 늘 켜 두는 인스턴스는 0개 */
const BOX = { region: 'asia-northeast3', memory: '256MiB', cpu: 1, maxInstances: 3, minInstances: 0 };
let H = null; const heal = () => H || (H = make({ fs: getFirestore(), db: getDatabaseWithUrl(URL), log: (k, v) => console.log(JSON.stringify({ heal: k, v })) }));

exports.heal = onCall(Object.assign({ concurrency: 80, timeoutSeconds: 20, cors: true }, BOX), req => {
  const uid = req.auth && req.auth.uid; if (!uid) throw new HttpsError('unauthenticated', 'login'); return heal().call(uid, req.data);
});
exports.healRecover = onDocumentCreated(Object.assign({ document: 'casts/{id}', retry: true, concurrency: 80, timeoutSeconds: 30 }, BOX), e => heal().recover(e.params.id));
exports.healSweep = onSchedule(Object.assign({}, BOX, { schedule: 'every 5 minutes', maxInstances: 1 }), async () => { const n = await heal().sweep(); if (n.late || n.miss) console.log(JSON.stringify({ heal: 'sweep', v: n })); });
