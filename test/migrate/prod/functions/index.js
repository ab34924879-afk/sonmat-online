/* 손맛 온라인 · 서버 검사 (Cloud Functions 2세대)
   saves/{uid}가 바뀔 때마다 이전 기록과 비교해 말이 안 되는 레벨·금화 증가를 찾는다.
   - MODE 'flag'   : flags 컬렉션에 기록만 남긴다 (GM 도구 '의심 기록'에서 보임). 처음엔 이걸로 시작.
   - MODE 'revert' : 기록도 남기고, 그 저장을 직전 기록으로 되돌린다. 게임은 '다른 기기의 기록'으로 알고 되돌린 기록을 불러온다.
   GM 도구로 고친 기록(gm: true, GM만 쓸 수 있음)과 이 함수가 되돌린 기록은 검사하지 않는다. */
const { onDocumentWrittenWithAuthContext } = require('firebase-functions/v2/firestore');
const { defineString } = require('firebase-functions/params');
const { initializeApp } = require('firebase-admin/app');
const { getFirestore, FieldValue } = require('firebase-admin/firestore');
const { checkSave, shouldRevert } = require('./check');

initializeApp();
const MODE = defineString('SAVE_CHECK_MODE', { default: 'flag' });
// Firestore 데이터베이스와 같은 지역이어야 한다 (Firebase 콘솔 > Firestore > 데이터베이스 위치)
const REGION = process.env.SAVE_CHECK_REGION || 'asia-northeast3';

exports.checkSave = onDocumentWrittenWithAuthContext({ document: 'saves/{uid}', region: REGION, retry: false }, async event => {
  const before = event.data.before, after = event.data.after;
  if (!after || !after.exists) return;
  const a = after.data() || {};
  // 이 함수가 되돌린 기록(rv)과 GM 도구가 고친 기록(gm)은 검사하지 않는다.
  // gm 필드는 보안 규칙상 GM 계정만 쓸 수 있고, 플레이어가 다음에 저장하면 사라진다.
  if (a.rv || a.gm === true) return;
  if (event.authType === 'system' || event.authType === 'service_account') return;

  const b = before && before.exists ? before.data() || {} : null;
  const mins = b ? (after.updateTime.toMillis() - before.updateTime.toMillis()) / 60000 : 0;
  const hits = checkSave(b && b.data, a.data, mins);
  if (!hits.length) return;

  const db = getFirestore(), uid = event.params.uid;
  const revert = MODE.value() === 'revert' && b && shouldRevert(hits);
  let reverted = false;
  if (revert) {
    try {
      // 그 사이에 또 저장됐으면 건드리지 않는다 (다음 저장 때 다시 검사됨)
      await db.doc(`saves/${uid}`).set(
        { data: b.data, id: b.id || a.id, t: Date.now(), rv: true },
        { lastUpdateTime: after.updateTime }
      );
      reverted = true;
    } catch (e) { console.warn('revert skipped', uid, e.message); }
  }
  await db.collection('flags').add({
    uid, id: String(a.id || ''), t: Date.now(), mins: Math.round(mins * 10) / 10,
    hits, mode: MODE.value(), reverted,
    // 되돌린 기록은 GM이 '복구'로 다시 살릴 수 있게 보관 (문서 크기 한도 안일 때만)
    raw: reverted && typeof a.data === 'string' && a.data.length < 700000 ? a.data : null
  });
});
