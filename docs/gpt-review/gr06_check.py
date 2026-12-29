#!/usr/bin/env python3
"""GR-06 이름 변경 확인. 저장소 안의 두 커밋만 비교하고 인터넷에 접속하지 않음
사용: python3 docs/gpt-review/gr06_check.py <기준 커밋> <검수할 커밋>"""
import subprocess, sys, re
A, B = sys.argv[1:3]
git = lambda *a: subprocess.run(['git', '-c', 'core.quotepath=off', *a], capture_output=True, check=True).stdout
show = lambda c, f: git('show', f'{c}:{f}').decode('utf-8', 'replace')
n = bad = 0
def T(name, ok, note=''):
    global n, bad
    n += 1; bad += not ok; print('OK  ' if ok else '실패', name, '|', note)
ch = [l.split('\t') for l in git('diff', '--name-status', A, B).decode().split('\n') if l]
files = [x[-1] for x in ch if not x[-1].startswith('docs/gpt-review/') and x[-1] != 'WORKLOG.md']
T('지우거나 이름을 바꾼 파일 없음', all(x[0] in 'AM' for x in ch), ', '.join(x[0] for x in ch if x[0] not in 'AM'))
SAFE = ('functions/', 'firebase/', 'android/', 'server/', '.github/', 'sw.js', 'firestore.rules', 'world/', 'shop/', 'fieldfx/', 'mob')
T('서버, 규칙, 앱, 서비스 워커, 지도, 상점, 전투 그림 파일은 그대로', not [f for f in files if f.startswith(SAFE)], ', '.join(f for f in files if f.startswith(SAFE)))
old = [(f, m.start()) for f in files if re.search(r'\.(html|js|css|webmanifest)$', f) for m in re.finditer(r'<title>[^<]*손맛 온라인|"(?:short_)?name"\s*:\s*"손맛', show(B, f))]
T('창 제목과 설치 이름에 옛 이름 없음', not [x for x in old if not x[0].startswith(('test/', 'qa/'))], str(old))
ids = lambda c: re.findall(r"localStorage\.(?:get|set|remove)Item\((['\"`][^'\"`]+)", show(c, 'index.html'))
T('index.html의 기기 저장 칸이 같음', ids(A) == ids(B), f'{len(ids(A))}곳')
fb = lambda c: sorted(re.findall(r'(?:projectId|authDomain|databaseURL|appId|storageBucket)\s*:\s*[^,}]+', show(c, 'index.html')))
T('index.html의 서버 연결 값이 같음', fb(A) == fb(B), f'{len(fb(A))}곳')
v = show(B, 'version.txt').strip(); html = show(B, 'index.html')
use = [f for f in files if re.search(r'\.(js|css)$', f) and re.search(re.escape(f) + r'\?v=', html)]
T('바뀐 js와 css는 새 번호로 부름', all(re.search(re.escape(f) + r'\?v=' + v + r'\b', html) for f in use), f'번호 {v}: ' + ', '.join(use))
d = git('diff', '-U0', A, B, '--', 'index.html').decode().split('\n')
print(f"참고 index.html에서 바뀐 줄: 더함 {sum(l.startswith('+') and not l.startswith('+++') for l in d)}, 뺌 {sum(l.startswith('-') and not l.startswith('---') for l in d)} (사람이 읽어 볼 것, 합격 수에 넣지 않음)")
T('등록상표 기호 없음', not any('®' in l for l in git('diff', '-U0', A, B, '--', *files).decode('utf-8', 'replace').split('\n') if l.startswith('+')))
print(f'{n - bad} / {n}'); sys.exit(bool(bad))
