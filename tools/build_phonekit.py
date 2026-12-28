#!/usr/bin/env python3
"""집 Wi-Fi 휴대폰 시험 묶음 (server/lan). python3 tools/build_phonekit.py 윈도우용-node.zip 나올파일.zip
설치 없이 압축을 풀고 start-test.bat을 두 번 누르면 켜진다. 정식 게임과 Firebase에는 닿지 않는다."""
import io,subprocess,sys,tarfile,zipfile,os
node,out=sys.argv[1:3];T='sonmat-phone-test/';SKIP=('docs/','qa/','tools/','test/','android/','firebase/','.github/','.claude/')
BAT='''@echo off
chcp 65001 >nul
cd /d "%~dp0"
if not exist "node\\node.exe" goto zip
"node\\node.exe" --no-warnings "game\\server\\lan\\lan.js" --dir "%~dp0result" --open
pause
exit /b
:zip
echo 압축을 먼저 풀어 주세요. 압축 파일을 마우스 오른쪽 단추로 누르고 "압축 풀기"를 고르면 됩니다.
pause
'''
READ='''손맛 온라인 휴대폰 시험 (집 Wi-Fi)

1. 이 압축 파일을 마우스 오른쪽 단추로 눌러 "압축 풀기"를 합니다.
2. 풀린 폴더의 start-test.bat을 두 번 누릅니다.
   - "Windows의 PC 보호"가 나오면 "추가 정보", "실행"을 누릅니다.
   - 방화벽이 물으면 "개인 네트워크"에 체크하고 "허용"을 누릅니다.
3. 컴퓨터에 나온 화면의 주소를 휴대폰 크롬에서 엽니다. 휴대폰은 컴퓨터와 같은 Wi-Fi여야 합니다.
4. 캐릭터를 고르고 비밀번호를 넣어 시작합니다. 파티는 휴대폰 두 대로 합니다.
5. 해 본 것을 컴퓨터 화면의 표에서 통과, 실패로 고릅니다. FPS, 메모리, 끊김은 저절로 적힙니다.
6. "결과 파일 받기"를 눌러 받은 파일을 대화에 올려 주세요.

시험용 캐릭터만 씁니다. 정식 게임의 캐릭터와 서버에는 닿지 않습니다. 검은 창을 닫으면 끝납니다.
'''
t=tarfile.open(fileobj=io.BytesIO(subprocess.check_output(['git','archive','--format=tar','HEAD'])));n=0
with zipfile.ZipFile(out,'w') as z:
    def put(name,data,store=False):z.writestr(T+name,data,zipfile.ZIP_STORED if store else zipfile.ZIP_DEFLATED)
    put('start-test.bat',BAT.replace('\n','\r\n').encode());put('읽어주세요.txt',('\ufeff'+READ.replace('\n','\r\n')).encode())
    for m in t:
        if m.isfile() and not m.name.startswith(SKIP) and not m.name.endswith(('.md','.test.js')):put('game/'+m.name,t.extractfile(m).read(),m.name.endswith(('.webp','.mp3','.png','.jpg','.woff2','.ogg')));n+=1
    for d,_,F in os.walk('server/node_modules/ws'):
        for f in F:put('game/'+os.path.join(d,f).replace(os.sep,'/'),open(os.path.join(d,f),'rb').read())
    with zipfile.ZipFile(node) as q:
        for i in q.namelist():
            if i.endswith('/node.exe') or i.count('/')==1 and i.endswith('/LICENSE'):put('node/'+i.split('/')[-1],q.read(i))
print(n,'파일',round(os.path.getsize(out)/1e6),'MB')
