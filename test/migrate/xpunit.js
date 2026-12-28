// 저장본의 경험치는 빌드 696부터 '예전 성장표 단위의 소수'로 적힌다 (index.html GROW.save). 게임 서버가 쓰는 표의 정수로 바꾼다.
// 서버의 표가 예전 것이면 반올림만, 새 것이면 게임이 읽을 때(GROW.load)와 같은 값이 된다. 셈할 수 없는 값은 그대로 돌려주어 옮기는 도구가 격리하게 한다
const { xpNeed } = require('./prod/functions/check'), SAVED_TOP = 39; // 40부터는 게임도 숫자를 바꾸지 않는다
module.exports = (XPN, lv, xp) => {
  if (!Number.isInteger(lv) || lv < 1 || !Number.isFinite(xp) || xp < 0 || lv > SAVED_TOP || xp >= xpNeed(lv)) return xp;
  return Math.min(XPN[lv] - 1, Math.round(xp * (XPN[lv] / xpNeed(lv))));
};
