import parselmouth as pm,numpy as np,sys,subprocess,glob,os
from parselmouth.praat import call
def rd(p):return np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',p,'-ac','1','-ar','44100','-f','f32le','-'],capture_output=True).stdout,'<f4').astype(float)
def an(x):
    x=x[:int(44100*1.2)]
    if len(x)<3000:x=np.pad(x,2000)
    s=pm.Sound(x,44100)
    try:p=s.to_pitch_ac(time_step=.005,pitch_floor=90,pitch_ceiling=900,voicing_threshold=.35).selected_array['frequency'];v=p[p>0]
    except Exception:v=np.array([])
    f=s.to_formant_burg(time_step=.01,max_number_of_formants=5,maximum_formant=6000);T=f.ts();e=[];I=[np.sqrt(np.mean(x[max(0,int((t-.012)*44100)):int((t+.012)*44100)]**2)) for t in T]
    for t,i in zip(T,I):
        if i>.35*max(I):e.append([f.get_value_at_time(k,t) for k in(1,2,3,4)])
    e=np.nanmedian(np.array(e),0) if e else [0]*4
    # tract length from F3,F4 of a uniform tube: F_k=(2k-1)c/4L
    L=np.nanmean([5*35000/4/e[2],7*35000/4/e[3]]) if e[2] and e[3] else 0
    return len(v)/max(1,len(x)/44100/.005),np.median(v) if len(v) else 0,L,e
if __name__=='__main__':
    for p in sys.argv[1:]:
        x=rd(p);vv,f0,L,e=an(x);print(f"{os.path.relpath(p)[-44:]:44} {len(x)/44100:5.2f}s 유성{vv:4.2f} f0 {f0:4.0f} 성도 {L:4.1f}cm")
