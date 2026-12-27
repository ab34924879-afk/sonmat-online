/* node flow24.test.js : 차례 규칙(Way24)과 통로 찾기(Map24)의 단위 시험 */
const assert=require('assert'),path=require('path'),{Way24,Map24,flow24}=require(path.join(__dirname,'../../world/flow24.js'));let n=0,bad=0;const T=(a,f)=>{try{f();n++;console.log('통과',a)}catch(e){bad++;console.log('실패',a,'|',e.message.split('\n')[0])}};
const M=(id,dir,s)=>({m:id,dir,s});
T('한쪽뿐이면 모두 지난다',()=>{const w=new Way24(),L=[M('a',1,1),M('b',1,3),M('c',1,4)];w.tick(0,L);assert.deepEqual(['a','b','c'].map(k=>w.of(k)),[1,1,1])});
T('마주 오면 한쪽만 지나고 반대쪽은 기다린다',()=>{const w=new Way24();w.tick(0,[M('a',1,1),M('z',-1,3)]);assert.equal(w.of('a'),1);assert.equal(w.of('z'),3)});
T('차례가 아닌데 안에 있으면 물러난다',()=>{const w=new Way24();w.tick(0,[M('a',1,.5),M('b',1,.2),M('z',-1,1.5)]);assert.equal(w.of('z'),2)});
for(const span of[30,60,120,300])T('한쪽이 '+span+'초 동안 계속 와도 반대쪽은 12초 안에 차례를 받는다',()=>{const w=new Way24();let A=[],k=0,got=null;for(let t=0;t<span+30;t+=.05){if(t<span&&t>=k*.8)A.push({m:'a'+k++,dir:1,s:4.9});if(t>=1&&!A.some(e=>e.m==='z')&&got==null)A.push({m:'z',dir:-1,s:4});w.tick(t,A);for(const e of A)if(w.of(e.m)===1){if(e.m==='z'&&got==null)got=t-1;e.s-=2.5*.05}A=A.filter(e=>e.s>-6)}assert.ok(got!=null&&got<12,'기다림 '+got)});
T('죽거나 사라진 몬스터는 다음 걸음에 자리가 없다',()=>{const w=new Way24();w.tick(0,[M('a',1,0),M('z',-1,3)]);assert.equal(w.of('z'),3);w.tick(.03,[M('z',-1,3)]);assert.equal(w.of('z'),1);assert.equal(w.of('a'),0);assert.equal(w.st.size,1)});
T('안에서 못 움직이면 반대쪽부터 지나게 바꾼다',()=>{const w=new Way24(),L=[M('a',1,1),M('z',-1,1.2)];w.tick(0,L);const r=w.r;w.tick(1,L,4);assert.equal(w.r,-r)});
T('길목 밖에서 멈춘 몬스터는 차례를 붙들지 못한다',()=>{const w=new Way24(),a=M('a',1,2.5),z=M('z',-1,3);w.tick(0,[a,z]);assert.equal(w.of('a'),1);a.idle=true;w.tick(5,[a,z]);assert.equal(w.of('z'),1)});
const grid=(W,f)=>{const m=new Map24(W);m.begin(0,0,0);f((x0,y0,x1,y1)=>{for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++)m.cell[y*W+x]=1});return m};
T('두 방을 잇는 좁은 길 하나',()=>{const m=grid(64,r=>{r(2,10,20,40);r(40,10,60,40);r(20,22,40,28)});const p=m.passes();assert.equal(p.length,1)});
T('막다른 골목은 통로가 아니다',()=>{const m=grid(64,r=>{r(2,10,30,40);r(30,22,45,26)});assert.equal(m.passes().length,0)});
T('세 방이 만나는 갈림길: 한가운데 하나로 묶는다',()=>{const m=grid(64,r=>{r(2,16,16,34);r(46,16,60,34);r(22,2,40,14);r(16,24,46,26);r(30,14,32,24)});const p=m.passes();assert.equal(p.length,1);assert.ok(Math.abs(p[0].k%64-31)<=3)});
T('같은 넓은 땅의 두 곳을 잇는 샛길도 찾는다',()=>{const m=grid(64,r=>{r(2,2,60,16);r(2,2,16,60);r(2,46,60,60);r(46,2,60,60);r(28,16,31,46)});assert.equal(m.passes().length,1)});
T('거리 지도: 곧은 길은 칸 수대로, 벽은 돌아서',()=>{const m=grid(32,r=>{r(1,1,30,30)});for(let y=1;y<25;y++)m.cell[y*32+15]=0;const F=m.field(new Int16Array(1024),5*32+5,0,0,0);assert.equal(F[5*32+13],40);assert.ok(F[5*32+17]>200)});
console.log(n+' 통과, '+bad+' 실패');process.exit(bad?1:0);
