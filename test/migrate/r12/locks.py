# 시험용: 여러 종류의 잠금을 진짜로 잡는다. 잡은 파일들의 번호를 적고 기다린다
import fcntl,os,signal,struct,sys,time
os.chdir(sys.argv[1]);ino=[];end=os.getpid
def mk(n):
    k=os.open('lk'+n,os.O_RDWR|os.O_CREAT);ino.append(str(os.fstat(k).st_ino));return k
def child(fn):
    if os.fork()==0:
        fn()
        while True:time.sleep(600)
    time.sleep(.2)
F=lambda t,s,l:struct.pack('hhqqi4x',t,0,s,l,0)
a=mk('posix');fcntl.lockf(a,fcntl.LOCK_EX,10,0)
# 하나를 기다리는 것을 또 기다린다. 커널이 화살표 앞을 더 들여쓴다
def w1():k=os.open('lkposix',os.O_RDWR);fcntl.lockf(k,fcntl.LOCK_SH,10,20);fcntl.lockf(k,fcntl.LOCK_EX,20,0)
def w2():k=os.open('lkposix',os.O_RDWR);fcntl.lockf(k,fcntl.LOCK_EX,20,0)
child(w1);child(w2)
b=mk('flock');fcntl.flock(b,fcntl.LOCK_EX);child(lambda:fcntl.flock(os.open('lkflock',os.O_RDWR),fcntl.LOCK_SH))
c=mk('ofd');fcntl.fcntl(c,37,F(fcntl.F_WRLCK,0,5));fcntl.fcntl(c,37,F(fcntl.F_RDLCK,9,0))
# 커널이 적는 숫자의 끝값: 한 바이트, 63비트 끝의 바로 앞, 63비트 끝에서 시작
g=mk('edge');fcntl.lockf(g,fcntl.LOCK_EX,1,80);fcntl.lockf(g,fcntl.LOCK_EX,2,2**63-5);fcntl.lockf(g,fcntl.LOCK_SH,0,2**63-1)
d=mk('lease');fcntl.fcntl(d,1024,fcntl.F_WRLCK)
# 빌린 것을 돌려 달라고 하는 중
signal.signal(signal.SIGIO,signal.SIG_IGN);e=mk('break');fcntl.fcntl(e,1024,fcntl.F_WRLCK);child(lambda:os.open('lkbreak',os.O_RDWR))
print(' '.join(ino),flush=True);time.sleep(600)
