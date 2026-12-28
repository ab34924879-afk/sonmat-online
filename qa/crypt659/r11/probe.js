const qaCV=qa("cv")
qa(`for(const k of ['drawPlayer','drawMob','drawObj','drawTrail','drawLabel']){const f=eval(k);const wrap=function(...a){const t=performance.now();try{return f(...a)}finally{timers[k]=(timers[k]||0)+performance.now()-t}};eval(k+'=wrap')}`)
const C=CanvasRenderingContext2D.prototype
for(const key of ['fillRect','drawImage','fill','stroke','strokeText','fillText','clearRect']){
 const raw=C[key]
 C[key]=function(...a){if(!window.timers||this.canvas!==qaCV)return raw.apply(this,a)
 const t=performance.now();const result=raw.apply(this,a),dt=performance.now()-t
 if(dt>(timers.long||0)){timers.long=dt;timers.op=key;timers.arg=key==='drawImage'?[a[0].width,a[0].height]:null;timers.phase=Object.keys(timers).filter(k=>['setup','ground','objects','actors','dark','effects'].includes(k)).pop()||'init'}
 return result}
}
