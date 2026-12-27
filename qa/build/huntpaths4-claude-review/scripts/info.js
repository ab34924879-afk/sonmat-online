(()=>window.__qa(`(()=>{const o={ver:window.SONMAT_BUILD};const px=P.x,py=P.y;setLayer(2);const L=mobs.filter(m=>m.lay==2&&!m.pk&&towF(m.hx,m.hy)==2&&!m.huntPath&&!m.t.boss);
const near=(x,y,t,r)=>L.filter(m=>m.type==t&&Math.hypot(m.hx-x,m.hy-y)<r).map(m=>[+m.hx.toFixed(1),+m.hy.toFixed(1),+Math.hypot(m.hx-x,m.hy-y).toFixed(1)]);
o.sg=near(622.5,606.5,'sgolem',15);o.ig=near(627.5,417.5,'igolem',15);o.others=[[622.5,606.5],[627.5,417.5]].map(([x,y])=>L.filter(m=>Math.hypot(m.hx-x,m.hy-y)<15).reduce((a,m)=>(a[m.type]=(a[m.type]||0)+1,a),{}));
o.boss=[GF.x,GF.y,Math.hypot(GF.x-627.5,GF.y-417.5)];
const bfs=(tx,ty)=>{const s=id(630,638),q=[],d=new Map();let st=null;for(let r=0;r<6&&!st;r++)for(let a=-r;a<=r&&!st;a++)for(let b=-r;b<=r;b++)if(free(T2D.x+a+.5,T2D.y+b+.5,.3,false)){st=[T2D.x+a,T2D.y+b];break}
 q.push(st);d.set(st.join(),0);const pr=new Map();for(let h=0;h<q.length;h++){const[i,j]=q[h];if(Math.hypot(i+.5-tx,j+.5-ty)<2){let k=[i,j].join(),p=[];while(k){p.push(k.split(',').map(Number));k=pr.get(k)}return{len:d.get([i,j].join()),path:p}}for(const[a,b]of[[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]){const n=[i+a,j+b],k=n.join();if(d.has(k)||!free(n[0]+.5,n[1]+.5,.3,false)||(a&&b&&(!free(i+a+.5,j+.5,.3,false)||!free(i+.5,j+b+.5,.3,false))))continue;d.set(k,d.get([i,j].join())+Math.hypot(a,b));pr.set(k,[i,j].join());q.push(n)}}return null};
for(const[k,x,y]of[['sg',622.5,606.5],['ig',627.5,417.5]]){const r=bfs(x,y);o['path_'+k]=r&&{walk:Math.round(r.len),straight:Math.round(Math.hypot(T2D.x-x,T2D.y-y)),aggroOnWay:L.filter(m=>r.path.some(p=>Math.hypot(p[0]-m.hx,p[1]-m.hy)<(m.t.aggro||5))).length}}
setLayer(0);P.x=px;P.y=py;
o.hi=Object.entries(MT).filter(([k,t])=>t.lv>=37&&!t.boss&&!t.guard).map(([k,t])=>[k,t.name,t.lv,t.hp,t.def,t.gold,mobs.filter(m=>m.type==k).length]);
o.bosses=Object.entries(MT).filter(([k,t])=>t.boss).map(([k,t])=>[k,t.name,t.lv,t.hp,mobs.filter(m=>m.type==k).length]);
o.shop=Object.entries(ITEMS).filter(([k,i])=>shopCanBuy(k,'smith')||shopCanBuy(k,'weapon')||shopCanBuy(k,'armor')||shopCanBuy(k,'acc')).map(([k,i])=>[k,i.price]).sort((a,b)=>b[1]-a[1]).slice(0,14);
o.mx=typeof MAXLV!='undefined'&&MAXLV;return o})()`))()
