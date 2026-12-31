# 시험용: 열린 파일 목록과 잠금 목록이 진짜 커널에서 서로 어긋나는 프로그램들
# 쓰기: python3 holder.py headless 파일.db | hop 파일.db | churn 파일
import ctypes,fcntl,os,signal,sqlite3,sys,threading,time
how,f=sys.argv[1:3]
if how=='headless':
    # 첫 스레드만 끝나고 다른 스레드가 저장소를 계속 쓴다. 커널은 이 프로그램의 열린 파일 목록을 보여 주지 않지만, 잠금은 그대로 남는다
    def work():
        d=sqlite3.connect(f);d.execute('SELECT count(*) FROM chars').fetchone();time.sleep(.3);print(1,flush=True);time.sleep(600);d.close()
    threading.Thread(target=work).start();ctypes.CDLL(None).pthread_exit(None)
elif how=='hop':
    # 저장소를 쥔 채로 쉬지 않고 새 프로그램으로 옮겨 다닌다. 새것이 잠금을 잡은 다음에 앞의 것이 꺼지므로, 언제나 누군가 쥐고 있다
    # 꺼진 것을 거두는 프로그램을 하나 둔다. 없으면 꺼진 프로그램이 컴퓨터에 쌓인다
    ctypes.CDLL(None).prctl(36,1,0,0,0);signal.signal(signal.SIGCHLD,signal.SIG_IGN);up,dn=os.pipe()
    if os.fork():
        os.close(dn);os.read(up,1);print(1,flush=True)
        while True:time.sleep(600)
    os.close(up);k=os.open(f,os.O_RDWR);w=dn
    while True:
        fcntl.lockf(k,fcntl.LOCK_SH,1,1073741826);os.write(w,b'x');os.close(w);time.sleep(.001);r,w=os.pipe()
        if os.fork():
            os.close(w);os.read(r,1);os._exit(0)
        os.close(r)
else:
    # 번호를 물려받은 상관없는 파일을 쉬지 않고 열고, 잠그고, 닫는다
    print(1,flush=True)
    while True:
        k=os.open(f,os.O_RDWR);fcntl.lockf(k,fcntl.LOCK_SH,1,1073741826);time.sleep(.0002);os.close(k);time.sleep(.0002)
