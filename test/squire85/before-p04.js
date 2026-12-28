/* P0-4(서버 290인데 화면은 300)를 고치기 전 게임에서 다시 일으킨다: 고치기 전 폴더의 시험(test/jobsrv/mastery.js)에 지금의 P0-4 장면만 넣어 고치기 전 게임, 고치기 전 숙련 함수로 돌린다
   쓰기: GAME=<고치기 전 폴더> ADMIN=<firebase-admin이 깔린 node_modules> node before-p04.js   (가상 서버를 먼저 켠다. 실패가 나와야 재현된 것) */
const fs = require('fs'), path = require('path'), Module = require('module'), old = path.resolve(process.env.GAME), here = path.join(__dirname, '../jobsrv/mastery.js');
const now = fs.readFileSync(here, 'utf8'), i = now.indexOf(" 'P0-4 "), scene = now.slice(i, now.indexOf('\n', i));
let s = fs.readFileSync(old + '/test/jobsrv/mastery.js', 'utf8');
const swap = (a, b) => { if (!s.includes(a)) throw Error('고치기 전 시험에 없음: ' + a); s = s.replace(a, () => b); };
swap("'127.0.0.1:8080'", "'127.0.0.1:'+(process.env.FSP||8080)"); swap("'../../functions/masterycall'", JSON.stringify(old + '/functions/masterycall'));
swap('require.main===module', 'true'); swap('const S={', 'const S={\n' + scene + '\n');
process.argv = [process.argv[0], here, scene.match(/'(P0-4 [^']+)'/)[1]];
const m = new Module(here, null); m.filename = here; m.paths = Module._nodeModulePaths(path.dirname(here)); m._compile(s, here);
