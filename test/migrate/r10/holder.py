# 시험용: 저장소를 연 채로, 다른 프로그램이 이 프로그램을 들여다볼 수 있는지를 쉬지 않고 바꾼다. 검수가 말한 "목록은 읽었는데 하나하나는 못 읽는" 순간을 진짜 커널에서 만든다
# 쓰기: python3 holder.py flip 파일.db 사용자번호 | python3 holder.py dead 빈폴더
import ctypes,os,sqlite3,sys,time
C=ctypes.CDLL(None,use_errno=True)
if sys.argv[1]=='flip':
    u=int(sys.argv[3]);os.setgroups([]);os.setresgid(u,u,u);os.setresuid(u,u,u)
    d=sqlite3.connect(sys.argv[2]);d.execute('SELECT count(*) FROM chars').fetchone();print(1,flush=True)
    while True:
        for _ in range(200):C.prctl(4,1,0,0,0);C.prctl(4,0,0,0,0)
        time.sleep(0)
else:  # 주인이 사라진 FUSE 폴더를 하나 쥐고 있는다: 그 파일의 상태를 물으면 권한 문제가 아닌 진짜 읽기 오류가 난다
    f=os.open('/dev/fuse',os.O_RDWR);m=sys.argv[2].encode()
    if C.mount(b'x',m,b'fuse',0,b'fd=%d,rootmode=40000,user_id=0,group_id=0'%f):raise OSError(ctypes.get_errno(),'mount')
    k=os.open(m,os.O_PATH);os.close(f)
    try:os.stat('/proc/self/fd/%d'%k);print('읽힘',flush=True)
    except OSError as e:print(e.errno,flush=True)
    time.sleep(600)
