#!/usr/bin/env python3
"""B-359 자동 입력 기록을 켜는 두 단계. 운영자(구야 님)가 직접 승인한 뒤에만 쓴다. 빌드 번호(version.txt 등)는 따로 올린다.

  python3 tools/pace_turn_on.py notice 2027-01-05     안내 글을 올리는 날. 시행일은 30일 뒤로 계산한다
  python3 tools/pace_turn_on.py on                    시행일에: 처리방침, 다시 동의 화면, 기록 켜기를 한 번에
  뒤에 --root 폴더: 그 폴더에 적용 (시험용 사본).  --today 날짜: 오늘을 바꿔 시험

시행일 전이거나 안내 글이 없으면 on은 아무것도 바꾸지 않고 멈춘다. 바꿀 글이 하나라도 안 맞으면 파일을 쓰지 않는다.
필수 동의를 기준으로 쓴 글이다. 선택 동의로 정하면 쓰지 않는다."""
import argparse, datetime as D, pathlib, re, sys
a = argparse.ArgumentParser(); a.add_argument('step', choices=['notice', 'on']); a.add_argument('date', nargs='?')
a.add_argument('--root', default=str(pathlib.Path(__file__).resolve().parent.parent)); a.add_argument('--today')
o = a.parse_args(); R = pathlib.Path(o.root); F = {}
ko = lambda d: f'{d.year}년 {d.month}월 {d.day}일'
today = D.date.fromisoformat(o.today) if o.today else (D.datetime.now(D.timezone.utc) + D.timedelta(hours=9)).date()

def sub(f, old, new):
    t = F.get(f) or (R / f).read_text(encoding='utf-8')
    if t.count(old) != 1: sys.exit(f'멈춤: {f}에서 "{old[:50]}"이(가) {t.count(old)}번 나옴 (1번이어야 함). 아무것도 바꾸지 않았습니다')
    F[f] = t.replace(old, new)

guide = (R / 'guide/index.html').read_text(encoding='utf-8')
mark = re.search(r'data-pace="(\d{4}-\d\d-\d\d)"', guide)
if o.step == 'notice':
    if mark: sys.exit('멈춤: 안내 글이 이미 있습니다')
    if not o.date: sys.exit('안내를 올리는 날을 적어 주세요')
    up = D.date.fromisoformat(o.date); eff = up + D.timedelta(days=30)
    if up < today: sys.exit('멈춤: 올리는 날이 이미 지났습니다')
    sub('guide/index.html', '<section id="notice" class="notice">', f'''<section id="notice" class="notice" data-pace="{eff}">
  <h2>개인정보 처리방침이 {ko(eff)}부터 바뀌어요</h2>
  <p class="date">{ko(up)}</p>
  <p>손맛 온라인은 내 손으로 강해지는 게임이에요. 자동으로 눌러 주는 프로그램이 사냥터를 차지하지 않도록, 자동 입력이 의심될 때 그 사실을 기록하는 기능을 시작해요.</p>
  <ul>
    <li><b>무엇을 기록하나요?</b> 자동 입력이 의심된 날짜, 종류, 횟수만 기록해요. 의심된 적이 없으면 아무것도 남지 않아요.</li>
    <li><b>기록하지 않는 것은요?</b> 어떤 키를 눌렀는지, 어디를 눌렀는지, 대화와 비밀번호는 기록하지 않아요.</li>
    <li><b>바로 이용이 제한되나요?</b> 아니에요. 이 기록만으로 제한하지 않고, 운영자가 직접 확인해요.</li>
    <li><b>얼마나 보관하나요?</b> 의심된 날부터 14일이 지나면 다음에 게임이 저장될 때 지워요.</li>
    <li><b>무엇을 해야 하나요?</b> {ko(eff)}부터 처음 로그인할 때 바뀐 내용을 확인하고 다시 동의해 주세요. 동의하지 않으면 게임을 이용할 수 없고, 계정 삭제를 요청할 수 있어요.</li>
  </ul>
  <p>손이 불편해 보조 프로그램을 쓰시거나 궁금한 점이 있으면 <a href="mailto:sonmat.online.help@gmail.com">sonmat.online.help@gmail.com</a>으로 알려 주세요.</p>
</section>

<section class="notice">''')
else:
    if not mark: sys.exit('멈춤: 안내 글이 아직 없습니다. 30일 전에 알려야 합니다')
    eff = D.date.fromisoformat(mark[1])
    if today < eff: sys.exit(f'멈춤: 시행일은 {ko(eff)}입니다')
    P = 'policy/privacy.html'; I = 'index.html'; v = f'{eff}-r4'
    sub(P, '<p class="meta">시행일 2026년 12월 20일 · 문서 버전 2026-12-20 (2차)</p>', f'<p class="meta">시행일 {ko(eff)} · 문서 버전 {eff} (3차)</p>')
    sub(P, '\n</table></div>\n<h3>나. 브라우저 접속 정보 (계정과', '''
<tr><td>자동 입력 확인 기록</td><td>자동 입력이 의심된 날짜, 종류(같은 간격, 같은 자리 터치, 프로그램이 만든 입력), 횟수. 의심된 적이 없으면 기록하지 않음</td><td>게임 중 누르는 간격과 터치 위치를 이용자 기기에서 계산하고, 의심될 때 결과만 캐릭터 기록과 함께 저장</td></tr>
</table></div>
<p>자동 입력을 확인할 때 누른 키의 종류, 누른 위치, 하나하나의 누른 시각은 저장하거나 서버로 보내지 않습니다. 대화와 비밀번호를 입력하는 칸은 확인하지 않습니다.</p>
<h3>나. 브라우저 접속 정보 (계정과''')
    sub(P, '<li>이용자 문의 응대와 오류 확인</li>', '<li>허가되지 않은 자동 프로그램(매크로, 자동 사냥) 사용 확인. 이 기록만으로 이용을 제한하지 않으며, 운영자가 다른 기록과 함께 직접 확인합니다.</li>\n<li>이용자 문의 응대와 오류 확인</li>')
    sub(P, '<li>실시간 접속 정보: 접속을', '<li>자동 입력 확인 기록: 의심된 날부터 14일이 지나면 다음에 게임이 저장될 때 지웁니다. 그 뒤로 접속하지 않은 계정의 기록은 다시 접속하거나 계정을 삭제할 때까지 남습니다. 백업에 남은 사본은 7일 뒤 지워집니다.</li>\n<li>실시간 접속 정보: 접속을')
    sub(P, '1-가의 ‘게임 이용 기록’, ‘비밀번호 복구’ 항목, 아이디', '1-가의 ‘게임 이용 기록’, ‘비밀번호 복구’, ‘자동 입력 확인 기록’ 항목, 아이디')
    sub(P, '부칙: 이 문서는 2026년 12월 20일부터 시행합니다.', f'부칙: 이 문서는 {ko(eff)}부터 시행합니다.')
    sub(I, '캐릭터·게임 기록, 함께 플레이 정보(캐릭터 이름·위치·채팅), 접속 IP·브라우저 정보<br>', '캐릭터·게임 기록, 함께 플레이 정보(캐릭터 이름·위치·채팅), 접속 IP·브라우저 정보, 자동 입력 확인 기록(의심될 때만)<br>')
    sub(I, '함께 플레이, 부정 이용 방지<br>', '함께 플레이, 부정 이용 방지(자동 프로그램 확인 포함)<br>')
    sub(I, '계정 삭제를 요청할 때까지<br>', '계정 삭제를 요청할 때까지. 자동 입력 확인 기록은 14일이 지나면 다음 저장 때 삭제<br>')
    sub(I, '이 기기에서 처음 이용하시거나 약관이 바뀌었어요. 아래 내용을 확인하고 동의해 주세요.', '이 기기에서 처음 이용하시거나 개인정보 처리방침이 바뀌었어요. 자동 입력이 의심된 날짜, 종류, 횟수를 새로 기록해요. 동의하지 않을 수 있지만, 동의하지 않으면 게임을 이용할 수 없어요.')
    for f in (I, 'qa/start.js'): sub(f, "v='2026-12-28-r3'" if f == I else "v:'2026-12-28-r3'", f"v='{v}'" if f == I else f"v:'{v}'")
    sub('guard/pace.js', 'const LIVE=false,', 'const LIVE=true,')
    t = F[I]; n = (R / 'version.txt').read_text().strip()
    F[I] = re.sub(r'guard/pace\.js\?v=\d+', f'guard/pace.js?v={int(n) + 1}', t)
for f, t in F.items(): (R / f).write_text(t, encoding='utf-8')
print('바꿈:', ', '.join(F), '· 시행일', ko(eff))
