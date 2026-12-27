import csv,hashlib,subprocess,re,json,numpy as np
from pathlib import Path as P
from scipy.io import wavfile
from scipy import signal as s
def measure(x,f):
 b=subprocess.run(['ffmpeg','-nostdin','-hide_banner','-threads','1','-filter_threads','1','-f','f32le','-ar',str(f),'-i','pipe:0','-af','adelay=500:all=1,apad=pad_dur=0.5,ebur128=peak=true','-f','null','-'],input=x.astype('<f4').tobytes(),capture_output=True,check=True).stderr.decode().split('Summary:')[-1]
 return [float(re.search(r'I:\s+([-\d.]+)',b)[1]),float(re.search(r'Peak:\s+([-\d.]+)',b)[1])]
def analyse(p):
 f,x=wavfile.read(p);x=x.astype(float)/32768
 if x.ndim>1:x=x.mean(axis=1)
 ix=np.flatnonzero(abs(x)>max(abs(x))*.08)
 return [f,len(x),int(ix[0]),int(ix[-1]),*measure(x,f),*measure(s.sosfilt(s.butter(2,300,'high',fs=f,output='sos'),x),f)[:1]]
