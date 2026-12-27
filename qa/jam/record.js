/* 실제 게임의 이동을 녹화한다. 몬스터와 캐릭터의 자리와 상태, 지형만 적는다.
   node record.js 폴더 r22,two,0,1,ogre,5 ...   (RANGE=s|e12)  -> 폴더/작업이름.json.gz */
const fs=require('fs'),path=require('path'),zlib=require('zlib'),Module=require('module');const dir=path.resolve(process.argv[2]);fs.mkdirSync(dir,{recursive:true});
const f=path.join(__dirname,'run-scenarios.js');let s=fs.readFileSync(f,'utf8');const put=(a,b)=>{if(s.split(a).length!==2)throw Error('자리를 못 찾음: '+a);s=s.replace(a,()=>b)};
put("for(const m of all){const a=m.ak||0;","if(fr++%3===2){const n=x=>Math.round(x*1000)/1000;F.push([n(p.x),n(p.y),...all.map(m=>m.dead?0:[n(m.x),n(m.y),{chase:1,return:2}[m.st]||0,m.ak>0?1:0,m.act?1:0,m.jz>0?1:0,m.hs>0?1:0,m._sp?m._sp.h:0,m._sp?n(m._sp.px):0,m._sp?n(m._sp.py):0])])}for(const m of all){const a=m.ak||0;");
put("const seen=new Map();","const F=[];let fr=0;const seen=new Map();");
put("몬스터별:nat","녹화:{g:(()=>{const a=[],S=.125,X=Math.round(q.x/S)-272,Y=Math.round(q.y/S)-272;for(let j=0;j<545;j++){let t='';for(let i=0;i<545;i+=4){let v=0;for(let k=0;k<4;k++)v=v*2+(i+k<545&&free((X+i+k)*S,(Y+j)*S)?1:0);t+=v.toString(16)}a.push(t)}return{X,Y,S,a}})(),몬스터:all.map(m=>[m.type,m.hx,m.hy]),틀:F},몬스터별:nat");
put("fs.appendFileSync(out,JSON.stringify({j,...r,","if(r.녹화){const{녹화,...z}=r;fs.writeFileSync("+JSON.stringify(dir+'/')+"+(process.env.RANGE||'e12')+'_'+j.replace(/[,+]/g,'_')+'.json.gz',require('zlib').gzipSync(JSON.stringify({작업:j,사거리:process.env.RANGE||'e12',통로:PS,간격초:.1,...녹화,통과판정:z.통과판정,몬스터별:z.몬스터별})));r=z}fs.appendFileSync(out,JSON.stringify({j,...r,");
process.argv.splice(2,1,path.join(dir,'_runs.jsonl'));const m=new Module(f,null);m.filename=f;m.paths=Module._nodeModulePaths(__dirname);m._compile(s,f);
