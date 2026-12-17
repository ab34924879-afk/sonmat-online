#!/usr/bin/env python3
"""Apply the recorded-sound patch to index.html (anchor-based, safe to run on any build that still has the SND block).
usage: python3 apply_sound_patch.py path/to/index.html [path/to/sw.js]"""
import sys,os
here=os.path.dirname(os.path.abspath(__file__))
p=sys.argv[1];s=open(p,encoding='utf-8').read()
if 'recorded sound (CC0 files in audio/' in s: sys.exit('already applied')
block=open(os.path.join(here,'sound-block.js'),encoding='utf-8').read()
R=[
 ("  function play(n,o){if(!A||!pref.sfx||A.state!='running')return;", block+"  function play(n,o){if(!A||!pref.sfx||A.state!='running')return;"),
 ("nextT=A.currentTime+.1;timer=setInterval(sched,90)}", "nextT=A.currentTime+.1;timer=setInterval(sched,90);loadAudio()}"),
 ("function sched(){if(!A||A.state!='running')return;", "function sched(){if(!A||A.state!='running'||MUS.ok)return;"),
 ("function setZone(z){want=z}", "function setZone(z){want=z;bgmPick(z)}"),
 ("function setBgm(on){pref.bgm=on;save();if(musBus)musBus.gain.setTargetAtTime(on?.5:0,A.currentTime,.2)}",
  "function setBgm(on){pref.bgm=on;save();if(musBus)musBus.gain.setTargetAtTime(on?.5:0,A.currentTime,.2);musRun(on)}"),
 ("function halt(){halted=true;", "function halt(){halted=true;try{musRun(false)}catch(e){}"),
 ("function pause(){try{if(A&&A.state=='running')A.suspend()}catch(e){}}", "function pause(){try{musRun(false);if(A&&A.state=='running')A.suspend()}catch(e){}}"),
 ("function wake(){try{if(A&&!halted&&A.state!='running'&&A.state!='closed')A.resume()}catch(e){}}", "function wake(){try{if(A&&!halted&&A.state!='running'&&A.state!='closed')A.resume();musRun(true)}catch(e){}}"),
]
for a,b in R:
    n=s.count(a)
    if n!=1: sys.exit(f'anchor found {n} times, not patched: {a[:70]}')
    s=s.replace(a,b)
open(p,'w',encoding='utf-8').write(s);print('index.html patched')
if len(sys.argv)>2:
    q=sys.argv[2];w=open(q,encoding='utf-8').read()
    a="e.respondWith(net.then(res=>{if(res.ok&&(res.type==='basic'||res.type==='cors')){"
    if "res.status!==206" in w: print('sw.js already ok')
    elif w.count(a)==1:
        w=w.replace(a,"e.respondWith(net.then(res=>{if(res.ok&&res.status!==206&&!r.headers.has('range')&&(res.type==='basic'||res.type==='cors')){")
        open(q,'w',encoding='utf-8').write(w);print('sw.js patched (music streams are not put in the offline cache)')
    else: print('sw.js anchor not found; skip')
