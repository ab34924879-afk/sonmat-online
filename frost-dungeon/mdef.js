/* 서리 던전 monsters (b315): nine human-sized kinds, our own designs, built from the shared rigs.
   Each floor has its own people, palette and outline, so nothing here reads as another pale-blue frost body:
   1층 얼음 동굴 · 눈굴 부족 (brown hide, bone and rust-red paint): 약탈자 with a harpoon, antlered 주술사, bear-headed 광전사
   2층 수정 광맥 (amethyst, warm bronze, rusted iron): crystal-eaten miner, clockwork automaton, the old mine's overseer
   3층 얼음 왕좌 · 여왕의 궁정 (steel, navy and gold, wine red, black): royal guard, veiled priestess, hooded executioner
   Deeper floors are taller, more armoured and carry more glow. */
{const BR=(p,m,a,b,rt,rb)=>{const A=new TH.Vector3(...a),B=new TH.Vector3(...b),d=B.clone().sub(A),L=d.length();const o=tube(p,m,rt,rb,L,(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,6);o.quaternion.setFromUnitVectors(new TH.Vector3(0,1,0),d.normalize());return o};
  const HANG=(p,m,n,r,y,rad,len,zc=0,sp=.25)=>{for(let k=0;k<n;k++){const a=k*6.283/n+.3,c=cone(p,m,r,len*(.7+.5*((k*7)%5)/4),Math.cos(a)*rad,y,Math.sin(a)*rad*.8+zc,5);c.rotation.x=Math.PI+Math.sin(a)*sp;c.rotation.z=Math.cos(a)*sp}};
  const XT=(p,m,n,y,rad,sx,sy,zc=0,tilt=.5)=>{for(let k=0;k<n;k++){const a=k/n*6.283,c=mesh(OCT(),m,p,Math.cos(a)*rad,y,Math.sin(a)*rad*.8+zc);c.scale.set(sx,sy*(.75+.5*((k*5)%3)/2),sx);c.rotation.z=Math.cos(a)*tilt;c.rotation.x=Math.sin(a)*tilt}};
  /* a fur mantle: two rings of hanging tufts round the shoulders */
  const MANTLE=(H,m,m2,y=.5,r=.21)=>{HANG(H.torso,m,14,.04,y,r,.17,.0,.5);HANG(H.torso,m2||m,10,.035,y+.05,r*.8,.12,.0,.4);ell(H.torso,m,r*1.05,.07,r*.8,0,y+.03,0)};
  const TASSEL=(p,m,bead,n,x0,dx,y,z,len)=>{for(let k=0;k<n;k++){const x=x0+k*dx;tube(p,m,.004,.004,len,x,y-len/2,z,4);ell(p,bead,.012,.016,.012,x,y-len-.01,z)}};
  const BONE=MM(0xe8dcc0,'bone',{roughness:.5}),BONED=MM(0xc8b894,'bone',{roughness:.6});
  /* a bearded axe: straight top edge, a long hooked beard below, a wedge-shaped poll behind */
  const BAXE=(hd,len,sz,bm,hm,key)=>{const g=piv(hd,0,-.02,.01);g.rotation.x=1.3;g.scale.setScalar(1.2);tube(g,hm,.02,.024,len,0,len*.35,0,8);const sh=new TH.Shape();
    const u=sz/.2;sh.moveTo(0,.035*u);sh.lineTo(.07*u,.03*u);sh.quadraticCurveTo(.12*u,.05*u,.17*u,.085*u);sh.quadraticCurveTo(.2*u,-.03*u,.165*u,-.17*u);sh.quadraticCurveTo(.1*u,-.12*u,.075*u,-.03*u);sh.quadraticCurveTo(.05*u,-.015*u,0,-.02*u);sh.lineTo(0,.035*u);
    const b=mesh(geo('fcbax'+key,()=>{const q=new TH.ExtrudeGeometry(sh,{depth:.014,bevelEnabled:true,bevelThickness:.006,bevelSize:.006,bevelSegments:1});q.translate(0,0,-.007);return q}),bm,g,.015,len*.78,0);b.rotation.y=Math.PI/2;
    rbox(g,bm,.035,.07,.045,0,len*.8,0);const pl=cone(g,bm,.022,.06,0,len*.8,-.05,4);pl.rotation.x=-Math.PI/2;return g};

  /* ---- 1층 · 눈굴 부족 ---- */
  /* 눈굴 약탈자: a lean cave hunter under a wolf-skull hood and fur mantle, bone mask streaked with rust-red paint, a barbed bone-and-ice harpoon */
  MDEF.fcraid=()=>hum({sk:C(0x9a7458,'hide',{roughness:.7}),am:C(0x5a4030,'leather'),lm:C(0x4a3628,'leather'),fm:C(0x6a5440,'fur'),hm:C(0x8a6a50,'hide'),bw:1.02,lr:1,hunch:.22,leg:1.02,gait:1.1,atk:'stab',
    head:(p)=>{const s=C(0x9a7458,'hide'),fur=C(0x5a4a3a,'fur'),pt=MM(0x8a2c1c,null,{roughness:.6});ell(p,s,.1,.115,.11,0,.12,0);
      /* bone mask: a split plate over the face with two red stripes and dark slits */
      const mk=ell(p,BONED,.08,.088,.045,0,.12,.085);mk.rotation.x=-.08;for(const x of[-1,1]){ell(p,MM(0x0c0806),.026,.01,.01,x*.038,.14,.13);ell(p,GL(0xffb040,1.6),.008,.005,.004,x*.038,.14,.136);rbox(p,pt,.012,.09,.006,x*.03,.1,.13).rotation.z=x*.12}
      rbox(p,pt,.07,.012,.006,0,.07,.132);for(let t=0;t<5;t++)rbox(p,BONED,.008,.016,.006,(t-2)*.014,.045,.128);
      /* wolf-skull hood: the skull sits on top with its fangs over the brow, the pelt falls down the back */
      ell(p,BONED,.07,.048,.095,0,.235,.0);ell(p,BONED,.04,.03,.075,0,.225,.09);for(const x of[-1,1]){ell(p,MM(0x0c0806),.018,.014,.01,x*.04,.245,.1);const f=cone(p,BONE,.011,.06,x*.03,.19,.17,5);f.rotation.x=Math.PI-.2;const e=cone(p,fur,.03,.09,x*.07,.29,-.02,5);e.rotation.z=-x*.4}
      const pel=ell(p,C(0x4e4032,'fur'),.13,.14,.13,0,.17,-.05);pel.scale.z=.12;HANG(p,fur,9,.028,.12,.1,.2,-.06,.35)},
    dress:H=>{const lt=C(0x5a4030,'leather'),dk=C(0x3a2a20,'leather'),fur=C(0x6e5e4a,'fur'),fur2=C(0x4e3e2e,'fur'),pt=MM(0x8a2c1c,null,{roughness:.6});
      chestM(H,lt,1.04);for(let k=0;k<4;k++)rbox(H.torso,dk,.31,.018,.2,0,.2+k*.06,.0).rotation.x=.02;rbox(H.torso,pt,.02,.2,.01,-.06,.3,.15).rotation.z=.4;
      MANTLE(H,fur,fur2,.5,.2);belt(H,0x2a1c14);loin(H,0x4a3628,'leather');
      for(let k=0;k<6;k++){const t=cone(H.hips,fur2,.04,.2,(k-2.5)*.055,-.16,.12,5);t.rotation.x=Math.PI}
      for(const s of[H.elL,H.elR])for(let k=0;k<3;k++)torus(s,dk,.05,.01,0,-.06-k*.05,0).rotation.x=Math.PI/2;
      for(const s of[H.knL,H.knR]){for(let k=0;k<3;k++)torus(s,C(0x6a5a48,'rag'),.062,.012,0,-.1-k*.07,0).rotation.x=Math.PI/2;ell(s,fur,.07,.06,.07,0,-.34,.01)}
      /* trophies on the belt: a bone knife and a string of teeth */
      const kn=cone(H.hips,BONE,.018,.18,-.15,-.1,.06,5);kn.rotation.z=.25;for(let k=0;k<6;k++){const t=cone(H.hips,BONE,.008,.03,.06+k*.02,-.06-Math.sin(k/5*Math.PI)*.03,.13,4);t.rotation.x=Math.PI}
      /* harpoon: ash shaft bound in hide, a long bone head with back-barbs and an ice shard at the point */
      H.wpn=spear(H.handR,1.5,C(0x6a5038,'leather'),BONE);const w=H.wpn;for(let k=0;k<3;k++)rbox(w,dk,.04,.03,.04,0,.6+k*.1,0);
      for(let k=0;k<3;k++)for(const x of[-1,1]){const b=cone(w,BONE,.01,.08,x*.025,1.06+k*.07,0,4);b.rotation.z=x*2.5}
      const ic=mesh(OCT(),MM(0xd8ecf2,null,{roughness:.15,metalness:.1}),w,0,1.34,0);ic.scale.set(.03,.11,.03);
      const sh=piv(H.elL,0,-.12,.06);sh.rotation.y=Math.PI/2;const disc=tube(sh,C(0x6a5040,'hide'),.14,.14,.025,0,0,0,14);disc.rotation.x=Math.PI/2;torus(sh,C(0x4a3424,'leather'),.14,.012,0,0,0);
      for(let k=0;k<3;k++)rbox(sh,pt,.02,.18,.004,(k-1)*.05,0,.016);ell(sh,BONE,.03,.03,.02,0,0,.02);H.shd=sh;H.fitNW=1}});

  /* 눈굴 주술사: a stooped elder in a long fringed teal robe with ochre bands, a crown of elk antlers hung with charms,
     strings of beads and claws, and a staff of twisted root holding a caged violet crystal */
  MDEF.fcsham=()=>hum({sk:C(0x8a6a54,'hide',{roughness:.8}),am:C(0x2e4a48,'cloth'),lm:C(0x2a3e3c,'cloth'),fm:C(0x4a3628,'leather'),hm:C(0x8a6a54,'hide'),bw:.98,hunch:.38,leg:.96,gait:.8,sway:1.4,atk:'cast',hs:1.12,
    head:(p)=>{const s=C(0x8a6a54,'hide'),ant=C(0x6a5440,null,{roughness:.6}),hood=C(0x2e4a48,'rag');ell(p,s,.1,.11,.105,0,.11,0);ell(p,s,.07,.05,.07,0,.05,.04);
      for(const x of[-1,1]){ell(p,MM(0x140c08),.02,.012,.01,x*.036,.125,.095);ell(p,MM(0x6a5a3a,null,{roughness:.3}),.008,.007,.005,x*.036,.125,.1);rbox(p,MM(0xd8c890),.008,.05,.004,x*.04,.08,.1)}
      /* a grey beard braided with beads */
      for(let k=0;k<5;k++){const c=cone(p,C(0x9a948a,'fur'),.022,.18-Math.abs(k-2)*.03,(k-2)*.025,-.05,.08,5);c.rotation.x=Math.PI-.2}ell(p,MM(0xc08a3a),.014,.014,.014,0,-.13,.1);
      const hd=mesh(HSPH(),hood,p,0,.13,-.04);hd.scale.set(.125,.15,.12);hd.rotation.x=-.35;
      /* elk antlers */
      for(const x of[-1,1]){const a0=[x*.07,.22,-.02],a1=[x*.2,.36,-.06],a2=[x*.3,.52,-.04],a3=[x*.36,.66,-.1];BR(p,ant,a0,a1,.018,.024);BR(p,ant,a1,a2,.013,.018);BR(p,ant,a2,a3,.008,.013);
        BR(p,ant,a1,[x*.15,.52,.06],.007,.011);BR(p,ant,a2,[x*.24,.66,.04],.006,.01);BR(p,ant,a2,[x*.42,.56,.0],.006,.01);BR(p,ant,a1,[x*.32,.38,.06],.006,.01);
        for(let k=0;k<3;k++){const y=.34+k*.1;tube(p,C(0x6a5440,'leather'),.003,.003,.08,x*(.17+k*.05),y-.04,-.04,4);ell(p,k%2?BONE:MM(0x7a5a9a,null,{roughness:.3}),.014,.02,.012,x*(.17+k*.05),y-.09,-.04)}}},
    dress:H=>{const rb=C(0x2e4a48,'rag'),rb2=C(0x24383a,'cloth'),och=C(0xc08a3a,'cloth'),fur=C(0x8a7a64,'fur');
      chestM(H,rb2,1.08);const sk=tube(H.hips,rb,.17,.33,.86,0,-.43,0,18,true);sk.scale.z=.82;
      for(let k=0;k<3;k++){const b=tube(H.hips,och,.19+k*.045,.2+k*.045,.03,0,-.18-k*.22,0,18,true);b.scale.z=.82}
      for(let k=0;k<16;k++){const a=k/16*6.283,c=cone(H.hips,rb2,.022,.14,Math.cos(a)*.31,-.9,Math.sin(a)*.26,4);c.rotation.x=Math.PI}
      MANTLE(H,fur,C(0x6a5a48,'fur'),.48,.18);
      /* necklaces: teeth, beads and a bone disc on the chest */
      for(let r=0;r<2;r++)for(let k=0;k<9;k++){const a=(k/8-.5)*2.2,x=Math.sin(a)*(.14+r*.03),y=.42-r*.05-Math.cos(a)*.02,z=.13+Math.cos(a)*.03;if(r)ell(H.torso,k%2?MM(0x5a7a6a,null,{roughness:.35}):MM(0xc08a3a),.014,.014,.014,x,y,z);else{const t=cone(H.torso,BONE,.008,.04,x,y,z,4);t.rotation.x=Math.PI}}
      ell(H.torso,BONE,.05,.05,.012,0,.3,.165);ell(H.torso,MM(0x8a3a2a,null,{roughness:.5}),.016,.016,.008,0,.3,.177);
      for(const s of[H.elL,H.elR]){const sl=cone(s,rb,.09,.24,0,-.16,0,10);sl.rotation.x=0;sl.material=rb}
      TASSEL(H.hips,C(0x4a3628,'leather'),MM(0xc08a3a),5,-.1,.05,-.02,.17,.14);
      /* staff of twisted root: a cage of three roots round a violet crystal, feathers hanging below */
      H.wpn=staff(H.handR,1.55,C(0x4a3a2a,'leather'),0x9a70c0,'claw');H.orb=H_ORB;H_ORB.material=MM(0x6a4a8a,null,{roughness:.2,emissive:0x5a2a9a,emissiveIntensity:.45});const w=H.wpn;const cr=mesh(OCT(),MM(0xb898d0,null,{roughness:.15,metalness:.1,emissive:0x4a2080,emissiveIntensity:.35,transparent:true,opacity:.92}),w,0,1.2,0);cr.scale.set(.05,.11,.05);
      for(let k=0;k<3;k++){const f=rbox(w,C(k%2?0x2a2a30:0xe8e0d0,'rag'),.022,.12,.004,Math.cos(k*2.1)*.05,.95,Math.sin(k*2.1)*.05);f.rotation.z=Math.cos(k*2.1)*.3}
      const bag=ell(H.hips,C(0x6a4a30,'leather'),.06,.07,.04,.17,-.12,.06);bag.rotation.z=.2;H.fitNW=1}});

  /* 곰가죽 광전사: a huge warrior inside a whole bear hide, the bear's head worn as a helm with its jaw over his face,
     a bare chest painted with black war-marks, bone-plated bracers, and two heavy bearded axes */
  MDEF.fcbers=()=>hum({sk:C(0x8e664c,'hide',{roughness:.7}),am:C(0x8e664c,'hide',{roughness:.7}),lm:C(0x3a2a20,'fur'),fm:C(0x2a1e16,'fur'),hm:C(0x86604a,'hide'),bw:1.3,lr:1.1,ua:1.1,fa:1.05,tr:1.1,arm:1.06,hunch:.18,belly:1.04,leg:.98,atk:'chop',two:1,gait:.9,sway:1.6,hs:1.05,
    head:(p)=>{const s=C(0x8e664c,'hide'),bf=C(0x3e2c20,'fur'),bm=C(0x2a1c14,'fur');ell(p,s,.105,.115,.11,0,.1,0);ell(p,s,.08,.05,.08,0,.04,.04);
      for(let k=0;k<5;k++){const c=cone(p,C(0x5a3a26,'fur'),.025,.12,(k-2)*.03,-.02,.09,5);c.rotation.x=Math.PI-.3}
      for(const x of[-1,1]){ell(p,MM(0x100a06),.02,.012,.01,x*.04,.12,.1);ell(p,MM(0x6a4a2a,null,{roughness:.25}),.009,.007,.005,x*.04,.12,.106);rbox(p,MM(0x1a1210),.015,.06,.006,x*.04,.1,.108)}
      /* the bear's head: brow and ears above, the upper jaw and fangs over the warrior's own face */
      const bh=ell(p,bf,.165,.13,.17,0,.2,.0);ell(p,bf,.15,.12,.08,0,.11,-.08);ell(p,bf,.09,.06,.12,0,.2,.15);ell(p,MM(0x0c0806,null,{roughness:.3}),.03,.022,.02,0,.21,.26);
      for(const x of[-1,1]){ell(p,bf,.04,.045,.025,x*.12,.3,-.02);ell(p,MM(0x6a4430,'fur'),.02,.025,.01,x*.12,.3,0);ell(p,MM(0x1a0e08,null,{roughness:.2}),.012,.008,.006,x*.07,.25,.13);
        for(let t=0;t<2;t++){const f=cone(p,BONE,.012,.055,x*(.04+t*.03),.155,.2-t*.03,5);f.rotation.x=Math.PI-.1}}
      HANG(p,bf,10,.035,.12,.13,.22,-.08,.3)},
    dress:H=>{const bf=C(0x3e2c20,'fur'),bf2=C(0x2a1c14,'fur'),lt=C(0x3a2a1e,'leather'),pt=MM(0x1a1210,null,{roughness:.7});
      /* bare chest with war-marks; the hide hangs from the head down the back as a cloak */
      for(let k=0;k<3;k++){const m=rbox(H.torso,pt,.13,.014,.006,0,.4-k*.06,.155);m.rotation.z=(k%2?.25:-.25)}for(const x of[-1,1]){rbox(H.torso,pt,.012,.14,.006,x*.08,.22,.15).rotation.z=x*.3}
      const cl=rbox(H.torso,bf,.46,.86,.03,0,.18,-.18);cl.rotation.x=.1;HANG(H.torso,bf,12,.05,.55,.24,.2,-.02,.45);for(const x of[-1,1]){const pw=ell(H.torso,bf,.07,.05,.09,x*.2,.52,.1);for(let t=0;t<3;t++){const c=cone(H.torso,BONE,.008,.05,x*.2+(t-1)*.02,.48,.18,4);c.rotation.x=Math.PI/2+.4}}
      /* a leather harness crossed over the chest, iron rings at the crossing */
      for(const x of[-1,1]){const st=rbox(H.torso,lt,.045,.62,.016,0,.3,.155);st.rotation.z=x*.62;const sb=rbox(H.torso,lt,.045,.62,.016,0,.3,-.15);sb.rotation.z=x*.62}torus(H.torso,C(0x6a6a6a,null,{metalness:.6,roughness:.45}),.028,.008,0,.3,.165);
      belt(H,0x2a1c14);for(let k=0;k<3;k++)torus(H.hips,C(0x5a5a5a,null,{metalness:.6,roughness:.5}),.04,.008,(k-1)*.05,.04,.17).rotation.y=Math.PI/2;
      ell(H.hips,bf2,.2,.13,.15,0,-.05,0);for(let k=0;k<8;k++){const a=k/8*6.283,c=cone(H.hips,bf2,.05,.24,Math.cos(a)*.17,-.2,Math.sin(a)*.13,5);c.rotation.x=Math.PI+Math.sin(a)*.2;c.rotation.z=Math.cos(a)*.2}
      for(const s of[H.elL,H.elR]){const br=tube(s,lt,.06,.055,.16,0,-.14,0,10);for(let k=0;k<3;k++)rbox(s,BONED,.02,.14,.012,Math.cos(k*2.1)*.055,-.14,Math.sin(k*2.1)*.055).rotation.y=k*2.1}
      for(const s of[H.knL,H.knR]){ell(s,bf,.08,.12,.08,0,-.26,0);for(let k=0;k<3;k++)torus(s,lt,.07,.01,0,-.08-k*.05,0).rotation.x=Math.PI/2}
      /* a necklace of bear claws */
      for(let k=0;k<7;k++){const a=(k/6-.5)*2,c=cone(H.torso,BONE,.012,.06,Math.sin(a)*.16,.46-Math.cos(a)*.03,.13+Math.cos(a)*.03,4);c.rotation.x=Math.PI-.3}
      const ax=(hd)=>{const w=BAXE(hd,.82,.2,MT2(0x9a9690,{roughness:.45}),C(0x3a2a1e,'leather'),'b');rbox(w,lt,.05,.06,.05,0,.1,0);for(let k=0;k<3;k++){const c=cone(w,BONE,.008,.04,0,.5+k*.05,-.03,4);c.rotation.x=-1.4}return w};
      H.wpn=ax(H.handR);ax(H.handL);H.fitNW=1}});

  /* ---- 2층 · 수정 광맥 ---- */
  /* 수정에 먹힌 광부: a dead miner the vein has grown through. Grey-green flesh, a torn ochre coat and a dented helmet with a dead lamp;
     magenta crystals burst from the back and shoulder, and the left forearm has become one jagged crystal claw */
  MDEF.fcminer=()=>{const cm=MM(0xb070c8,null,{roughness:.14,metalness:.1,emissive:0x5a1a7a,emissiveIntensity:.4,transparent:true,opacity:.93,envMapIntensity:1.2}),cm2=MM(0xd0a0e0,null,{roughness:.12,emissive:0x6a2a8a,emissiveIntensity:.45});
    return hum({sk:C(0x7a8470,'hide',{roughness:.85}),am:C(0x6e5a3a,'cloth'),lm:C(0x4e4232,'cloth'),fm:C(0x2e241a,'leather'),hm:C(0x7a8470,'hide'),bw:1.08,hunch:.42,gait:.6,sway:2,leg:.96,atk:'chop',claws:C(0x2a2a1a),
    head:(p)=>{const s=C(0x7a8470,'hide',{roughness:.85}),hm=MT2(0x7a6a4a,{roughness:.6});ell(p,s,.1,.115,.11,0,.11,0);ell(p,s,.075,.05,.075,0,.045,.035);
      for(const x of[-1,1]){ell(p,MM(0x140c0c),.026,.02,.012,x*.04,.12,.095);ell(p,MM(0xc8c0a0,null,{roughness:.3}),.01,.01,.006,x*.04,.12,.103)}ell(p,MM(0x2a1410),.04,.012,.01,0,.05,.1);
      /* dented helmet with a brim and a cracked lamp */
      const h=mesh(HSPH(),hm,p,0,.15,0);h.scale.set(.125,.12,.13);torus(p,hm,.13,.012,0,.15,0).rotation.x=Math.PI/2;tube(p,hm,.025,.03,.04,0,.2,.12,10).rotation.x=Math.PI/2;ell(p,MM(0x4a4436,null,{roughness:.2}),.02,.02,.01,0,.2,.145);
      const c1=mesh(OCT(),cm,p,.07,.25,-.04);c1.scale.set(.025,.09,.025);c1.rotation.z=-.6;const c2=mesh(OCT(),cm2,p,-.05,.24,-.06);c2.scale.set(.018,.06,.018);c2.rotation.z=.5},
    dress:H=>{const ct=C(0x7a5a2a,'rag'),ct2=C(0x5e4422,'cloth'),lt=C(0x3a2a1a,'leather');
      chestM(H,ct,1.1);ell(H.torso,ct2,.16,.15,.14,0,.13,.01);for(let k=0;k<5;k++){const t=rbox(H.hips,ct,.07,.3+k%2*.08,.01,(k-2)*.06,-.18,.12);t.rotation.z=(k-2)*.08}for(let k=0;k<4;k++){const t=rbox(H.hips,ct,.08,.28,.01,(k-1.5)*.07,-.18,-.12);t.rotation.x=-.08}
      belt(H,0x2a1c10);ell(H.hips,C(0x5a4a30,'leather'),.05,.05,.03,.12,-.02,.14);for(let k=0;k<2;k++)tube(H.torso,lt,.012,.012,.6,(k?1:-1)*.08,.3,.0,5).rotation.z=(k?-1:1)*.35;
      /* crystal outgrowth: a cluster on the back, one through the right shoulder, shards along the spine */
      XT(H.torso,cm,7,.44,.07,.05,.22,-.16,.55);XT(H.torso,cm2,4,.3,.05,.035,.14,-.15,.7);
      for(let k=0;k<5;k++){const c=mesh(OCT(),k%2?cm2:cm,H.torso,0,.18+k*.07,-.13);c.scale.set(.025,.07+k%2*.03,.025);c.rotation.x=-.7}
      XT(H.shR,cm,4,.08,.04,.035,.15,0,.45);
      /* the left forearm: wrapped in crystal from the elbow down, ending in three great shards */
      for(const c of H.elL.children)if(c.isMesh)c.visible=false;for(const c of H.handL.children)if(c.isMesh)c.visible=false;
      {const a=mesh(OCT(),cm,H.elL,0,-.14,.0);a.scale.set(.07,.17,.07);for(let k=0;k<3;k++){const c=mesh(OCT(),k==1?cm2:cm,H.handL,(k-1)*.04,-.1,.02);c.scale.set(.03,.15-Math.abs(k-1)*.03,.03);c.rotation.z=(k-1)*.35;c.rotation.x=.2}
        for(let k=0;k<4;k++){const c=mesh(OCT(),cm2,H.elL,Math.cos(k*1.6)*.06,-.06-k*.04,Math.sin(k*1.6)*.06);c.scale.set(.016,.05,.016);c.rotation.z=Math.cos(k*1.6)*1.2}}
      for(const s of[H.knL,H.knR])for(let k=0;k<2;k++)torus(s,C(0x5a5040,'rag'),.06,.012,0,-.12-k*.12,0).rotation.x=Math.PI/2;
      /* pickaxe: rusted iron head on a split handle */
      {const g=piv(H.handR,0,-.02,.01);g.rotation.x=1.3;g.scale.setScalar(1.2);tube(g,C(0x5a4028,'leather'),.02,.024,.82,0,.3,0,8);const hd=MT2(0x6a5a4a,{roughness:.7});
        const pk=cone(g,hd,.03,.3,.14,.7,0,6);pk.rotation.z=-Math.PI/2-.25;const pk2=cone(g,hd,.03,.2,-.1,.7,0,6);pk2.rotation.z=Math.PI/2+.2;rbox(g,hd,.06,.07,.06,0,.7,0);H.wpn=g}
      H.fitNW=1}})};

  /* 서리 장인 자동인형: a clockwork worker the old crown's artificers built to cut ice, still marching its rounds.
     Riveted bronze barrel body, a glass-domed head with one amber eye, brass pipes venting rime, a great gear turning on its back,
     a drill-hammer for a right hand and a three-fingered clamp for the left */
  MDEF.fcauto=()=>{const br=MT2(0xc0803a,{roughness:.38}),br2=MT2(0x8a5a2a,{roughness:.45}),cu=MT2(0xd89a60,{roughness:.3}),dk=MT2(0x3a2c22,{roughness:.6}),amb=GL(0xffa830,1.3),rv=MT2(0xe8c080,{roughness:.3});
    return hum({sk:br,am:br2,lm:br2,fm:dk,hm:br,bm:br,bw:1.18,lr:1.15,ua:1.05,fa:1.1,tr:1.1,leg:.94,hunch:.05,gait:.75,sway:.6,atk:'chop',hs:1,
    head:(p)=>{tube(p,br2,.075,.085,.06,0,.03,0,14);const dm=mesh(HSPH(),MM(0xb8e0e0,null,{roughness:.05,metalness:.2,transparent:true,opacity:.45,envMapIntensity:1.6}),p,0,.1,0);dm.scale.set(.1,.13,.1);
      torus(p,cu,.1,.014,0,.1,0).rotation.x=Math.PI/2;ell(p,dk,.06,.06,.06,0,.12,0);ell(p,amb,.03,.03,.02,0,.13,.055);torus(p,cu,.034,.007,0,.13,.06);
      for(const x of[-1,1]){tube(p,br,.012,.012,.08,x*.09,.2,0,8);ell(p,cu,.018,.018,.018,x*.09,.25,0)}for(let k=0;k<6;k++){const a=k/6*6.283;ell(p,rv,.008,.008,.008,Math.cos(a)*.08,.06,Math.sin(a)*.08)}},
    dress:H=>{/* barrel torso with riveted hoops and a furnace grille glowing amber */
      for(const c of H.torso.children)if(c.isMesh)c.visible=false;const tb=tube(H.torso,br,.2,.17,.46,0,.27,0,18);tb.scale.z=.82;ell(H.torso,br,.2,.08,.165,0,.5,0);ell(H.torso,br2,.17,.06,.14,0,.04,0);
      for(let k=0;k<4;k++){const r=torus(H.torso,cu,.2-k*.008,.012,0,.08+k*.13,0);r.rotation.x=Math.PI/2;r.scale.y=.82;for(let q=0;q<10;q++){const a=q/10*6.283;ell(H.torso,rv,.009,.009,.009,Math.cos(a)*(.2-k*.008),.08+k*.13,Math.sin(a)*(.2-k*.008)*.82)}}
      rbox(H.torso,dk,.18,.12,.02,0,.24,.16);for(let k=0;k<4;k++)rbox(H.torso,amb,.14,.012,.01,0,.2+k*.026,.172);rbox(H.torso,cu,.2,.015,.02,0,.31,.165);rbox(H.torso,cu,.2,.015,.02,0,.17,.165);
      /* pipes over the shoulders venting rime, a gauge on the chest */
      for(const x of[-1,1]){const pp=tube(H.torso,cu,.018,.018,.34,x*.11,.48,-.1,8);pp.rotation.x=.5;tube(H.torso,cu,.024,.02,.08,x*.11,.62,-.18,8);}
      tube(H.torso,cu,.05,.05,.02,-.11,.4,.15,16).rotation.x=Math.PI/2;ell(H.torso,MM(0xf0e8d0),.04,.04,.006,-.11,.4,.162);rbox(H.torso,MM(0x8a1a10),.004,.035,.003,-.11,.41,.166).rotation.z=.6;
      /* the gear on the back */
      {const g=piv(H.torso,0,.32,-.17);const r=tube(g,br2,.14,.14,.03,0,0,0,24);r.rotation.x=Math.PI/2;for(let k=0;k<12;k++){const a=k/12*6.283,t=rbox(g,br2,.035,.04,.03,Math.cos(a)*.155,Math.sin(a)*.155,0);t.rotation.z=a}tube(g,cu,.04,.04,.05,0,0,0,12).rotation.x=Math.PI/2;for(let k=0;k<4;k++){const s=rbox(g,br,.24,.025,.02,0,0,.01);s.rotation.z=k*Math.PI/4}}
      /* joints: ball joints with collars; shoulder plates */
      for(const s of[H.shL,H.shR]){ell(s,br,.09,.085,.09,0,.0,0);const pl=mesh(HSPH(),br2,s,0,.04,0);pl.scale.set(.12,.09,.11);for(let k=0;k<3;k++)ell(s,rv,.01,.01,.01,(k-1)*.05,.1,.06)}
      for(const s of[H.elL,H.elR,H.knL,H.knR]){ell(s,cu,.05,.05,.05,0,0,0);torus(s,dk,.05,.01,0,-.04,0).rotation.x=Math.PI/2}
      for(const s of[H.thL,H.thR]){const pl=tube(s,br,.08,.07,.22,0,-.2,0,12);pl.scale.z=.9}for(const s of[H.knL,H.knR]){tube(s,br,.065,.075,.26,0,-.2,0,12);for(let k=0;k<4;k++)ell(s,rv,.009,.009,.009,Math.cos(k*1.57)*.07,-.1,Math.sin(k*1.57)*.07)}
      for(const f of[H.ftL,H.ftR]){rbox(f,dk,.11,.05,.18,0,-.01,.03);rbox(f,br,.12,.02,.19,0,.02,.03)}
      /* right hand: a drill-hammer; left: a three-fingered clamp */
      for(const c of H.handR.children)if(c.isMesh)c.visible=false;{const g=piv(H.handR,0,-.05,0);tube(g,br2,.05,.06,.1,0,0,0,12);const d=cone(g,MT2(0xa8a8a8,{roughness:.3}),.06,.22,0,-.16,0,10);d.rotation.x=Math.PI;
        for(let k=0;k<4;k++){const r=torus(g,MT2(0x8a8a8a),.045-k*.009,.006,0,-.08-k*.035,0);r.rotation.x=Math.PI/2}rbox(g,br,.16,.09,.09,0,.04,0);H.wpn=g}
      for(const c of H.handL.children)if(c.isMesh)c.visible=false;{tube(H.handL,br2,.04,.045,.06,0,0,0,10);for(let k=0;k<3;k++){const a=k/3*6.283,f=piv(H.handL,Math.cos(a)*.035,-.03,Math.sin(a)*.035);const c=tube(f,cu,.012,.01,.09,0,-.045,0,6);f.rotation.x=Math.sin(a)*.35;f.rotation.z=-Math.cos(a)*.35;const t=cone(f,dk,.012,.035,0,-.1,0,5);t.rotation.x=Math.PI}}
      H.fitNW=1}})};

  /* 광맥 감독관: the overseer of the old crystal mine, still at his post. A big man in a coat of rusted iron lamellae over leather,
     a fur-lined hood and a riveted iron face-mask with two narrow slits, amethyst grown through his left shoulder and up his back,
     a lantern and a ring of tally-sticks at the belt, and a long-hafted mining sledge in both hands */
  MDEF.fcward=()=>{const ir=MM(0x6e5a4a,'stone',{metalness:.55,roughness:.55,envMapIntensity:.8}),ir2=MM(0x4a3e36,'stone',{metalness:.5,roughness:.6}),lt=C(0x3a2a1e,'leather'),fur=C(0x5a4a3a,'fur'),
      cm=MM(0xa868c0,null,{roughness:.14,metalness:.1,emissive:0x4a1a6a,emissiveIntensity:.35,transparent:true,opacity:.93,envMapIntensity:1.2});
    return hum({sk:C(0x8a6a54,'hide'),am:C(0x4a3a2c,'leather'),lm:C(0x3a3028,'cloth'),fm:C(0x241a12,'leather'),hm:C(0x4a3a2c,'leather'),bw:1.3,lr:1.14,ua:1.1,tr:1.1,arm:1.04,hunch:.12,belly:1.1,leg:1,atk:'chop',two:1,gait:.8,sway:1.2,hs:1.06,
    head:(p)=>{/* fur-lined hood over an iron mask */const hd=mesh(HSPH(),C(0x3a2e24,'leather'),p,0,.11,-.02);hd.scale.set(.14,.18,.15);torus(p,fur,.12,.03,0,.1,.03).rotation.x=Math.PI/2-.3;
      const mk=ell(p,ir,.09,.105,.06,0,.11,.06);for(const x of[-1,1]){rbox(p,MM(0x050403),.035,.008,.01,x*.035,.14,.115);ell(p,MM(0x8a7a5a,null,{roughness:.3}),.006,.004,.003,x*.035,.14,.118)}
      for(let k=0;k<5;k++)rbox(p,MM(0x050403),.006,.03,.01,(k-2)*.016,.07,.115);for(const[x,y]of[[-.06,.18],[.06,.18],[-.07,.06],[.07,.06],[0,.2]])ell(p,ir2,.008,.008,.006,x,y,.1);
      const cr=mesh(OCT(),cm,p,-.09,.22,-.06);cr.scale.set(.02,.07,.02);cr.rotation.z=.5},
    dress:H=>{/* lamellar coat: rows of small iron plates, each row overlapping the one below */
      chestM(H,lt,1.3);for(let r=0;r<5;r++)for(let k=0;k<9;k++){const a=(k/8-.5)*2.4,y=.48-r*.08,rad=.2+r*.008,pl=rbox(H.torso,r%2?ir:ir2,.05,.075,.01,Math.sin(a)*rad,y,Math.cos(a)*rad*.78+.01);pl.rotation.y=a;pl.rotation.x=-.12}
      for(let r=0;r<3;r++)for(let k=0;k<10;k++){const a=k/10*6.283,pl=rbox(H.hips,r%2?ir:ir2,.06,.09,.01,Math.sin(a)*(.19+r*.02),-.06-r*.08,Math.cos(a)*(.16+r*.02));pl.rotation.y=a;pl.rotation.x=.1}
      tube(H.hips,lt,.19,.18,.07,0,.04,0,16).scale.z=.82;rbox(H.hips,ir2,.07,.06,.03,0,.04,.16);
      for(const s of[H.shL,H.shR]){for(let k=0;k<3;k++){const d=mesh(HSPH(),k%2?ir2:ir,s,0,.05-k*.045,0);d.scale.set(.115-k*.008,.075,.105-k*.008)}ell(s,fur,.1,.04,.09,0,.1,0)}
      for(const s of[H.elL,H.elR]){tube(s,ir2,.058,.05,.17,0,-.14,0,10);for(let k=0;k<2;k++)torus(s,lt,.058,.009,0,-.08-k*.08,0).rotation.x=Math.PI/2}
      for(const s of[H.knL,H.knR]){tube(s,lt,.066,.06,.28,0,-.2,0,10);ell(s,ir,.055,.05,.05,0,-.03,.04)}
      /* amethyst grown through the left shoulder and up the back */
      for(let k=0;k<5;k++){const c=mesh(OCT(),cm,H.shL,(k-2)*.03,.12+k%2*.03,-.03+(k%3)*.02);c.scale.set(.025,.1+k%3*.04,.025);c.rotation.z=(k-2)*.3}
      for(let k=0;k<4;k++){const c=mesh(OCT(),cm,H.torso,.08+k*.02,.3+k*.06,-.16);c.scale.set(.02,.07+k%2*.03,.02);c.rotation.x=-.6;c.rotation.z=-.3}
      /* lantern and tally-sticks on the belt */
      {const ln=piv(H.hips,.17,-.02,.08);tube(ln,ir2,.03,.03,.008,0,0,0,8);rbox(ln,MM(0xf0c070,null,{emissive:0xc07020,emissiveIntensity:.8,transparent:true,opacity:.85}),.04,.05,.04,0,-.035,0);tube(ln,ir2,.032,.032,.008,0,-.065,0,8);for(const x of[-1,1])rbox(ln,ir2,.004,.06,.004,x*.022,-.035,.022)}
      for(let k=0;k<5;k++){const t=tube(H.hips,C(0xa8885a,null,{roughness:.6}),.005,.005,.08,-.14+k*.012,-.06,.12,4);t.rotation.z=.1*(k-2)}
      /* the sledge: a long ash haft, iron bands, a heavy square head with worn faces */
      {const g=piv(H.handR,0,-.02,.01);g.rotation.x=1.3;g.scale.setScalar(1.2);tube(g,C(0x5a4630,'leather'),.022,.026,1.1,0,.3,0,8);for(let k=0;k<3;k++)torus(g,ir2,.026,.007,0,.66+k*.06,0).rotation.x=Math.PI/2;
        const hd=rbox(g,ir,.12,.14,.12,0,.86,0);rbox(g,ir2,.13,.02,.13,0,.93,0);rbox(g,ir2,.13,.02,.13,0,.79,0);for(const x of[-1,1])ell(g,MM(0x8a7a6a,null,{metalness:.6,roughness:.4}),.055,.055,.012,0,.86,x*.062).rotation.x=0;H.wpn=g}
      H.fitNW=1}})};

  /* ---- 3층 · 여왕의 궁정 ---- */
  /* 여왕의 근위병: a tall royal guard in polished steel plate over a deep navy tabard edged in gold, a crimson horsehair plume,
     a tower shield bearing the queen's six-pointed star, and a long halberd */
  MDEF.fcguard=()=>{const st=MM(0xb8bcc4,null,{metalness:.6,roughness:.3,envMapIntensity:1}),st2=MM(0x80868e,null,{metalness:.6,roughness:.35,envMapIntensity:1}),gd=MT2(0xe8b848,{roughness:.25}),nv=C(0x1a2448,'cloth'),cr=C(0xa01c28,'cloth',{roughness:.8});
    return hum({sk:st2,am:st,lm:st,fm:st2,hm:st2,bw:1.22,lr:1.1,leg:1.08,arm:1.04,hunch:0,atk:'stab',gait:.85,hs:1.05,
    head:(p)=>{/* tall close helm: a long face plate with a T-slit, cheek guards, a gold crown-band and a crimson crest of hair */
      const h=tube(p,st,.11,.115,.24,0,.13,0,16);ell(p,st,.11,.07,.115,0,.25,0);const fp=rbox(p,st,.15,.2,.04,0,.12,.1);fp.rotation.x=-.05;
      rbox(p,MM(0x05070c),.12,.016,.03,0,.16,.12);rbox(p,MM(0x05070c),.018,.08,.03,0,.11,.12);
      for(const x of[-1,1]){const c=rbox(p,st2,.02,.16,.1,x*.11,.1,.04);c.rotation.y=x*.2}torus(p,gd,.115,.013,0,.21,0).rotation.x=Math.PI/2;for(let k=0;k<5;k++)cone(p,gd,.014,.04,(k-2)*.045,.23,.1-Math.abs(k-2)*.012,4);
      for(let k=0;k<9;k++){const c=cone(p,cr,.03,.2,0,.34-k*.006,.08-k*.04,5);c.rotation.x=-.7-k*.18}const tl=cone(p,cr,.04,.32,0,.2,-.24,6);tl.rotation.x=-2.7},
    dress:H=>{chestM(H,st,1.26);const bp=ell(H.torso,st,.2,.17,.1,0,.36,.06);for(let k=0;k<3;k++){const r=torus(H.torso,gd,.2-k*.01,.008,0,.25+k*.09,.02);r.rotation.x=Math.PI/2;r.scale.y=.6}
      /* tabard with a gold star */const tb=rbox(H.torso,nv,.22,.7,.012,0,-.02,.16);tb.rotation.x=-.05;rbox(H.torso,gd,.23,.012,.014,0,-.36,.16);for(const x of[-1,1])rbox(H.torso,gd,.012,.7,.014,x*.11,-.02,.162);
      for(let k=0;k<6;k++){const a=k/6*6.283,s=rbox(H.torso,gd,.012,.07,.006,Math.sin(a)*.03,.3+Math.cos(a)*.03,.175);s.rotation.z=-a}ell(H.torso,gd,.016,.016,.008,0,.3,.178);
      const bk=rbox(H.torso,nv,.22,.7,.012,0,-.02,-.16);bk.rotation.x=.05;const cp=rbox(H.torso,cr,.36,.85,.016,0,.08,-.19);cp.rotation.x=.12;
      /* layered pauldrons, gauntlets, faulds, greaves */
      for(const s of[H.shL,H.shR])for(let k=0;k<3;k++){const d=mesh(HSPH(),k%2?st2:st,s,0,.05-k*.045,0);d.scale.set(.12-k*.008,.08,.11-k*.008);if(!k)torus(s,gd,.115,.008,0,.03,0).rotation.x=Math.PI/2}
      for(const s of[H.elL,H.elR]){tube(s,st,.058,.05,.18,0,-.15,0,12);torus(s,gd,.056,.007,0,-.06,0).rotation.x=Math.PI/2}
      for(let k=0;k<3;k++){const o=tube(H.hips,k%2?st2:st,.17+k*.014,.18+k*.014,.07,0,-.02-k*.06,0,18,true);o.scale.z=.82}
      for(const s of[H.knL,H.knR]){tube(s,st,.07,.06,.3,0,-.2,0,12);ell(s,st,.06,.05,.06,0,-.03,.04);for(let k=0;k<3;k++)ell(s,gd,.008,.008,.008,0,-.1-k*.08,.07)}for(const f of[H.ftL,H.ftR])ell(f,st2,.06,.045,.12,0,0,.035);
      /* tower shield on the left arm */
      {const sh=piv(H.elL,.05,-.15,.06);sh.rotation.y=Math.PI/2;const bd=rbox(sh,nv,.34,.56,.03,0,0,0);rbox(sh,st,.37,.035,.04,0,.28,0);rbox(sh,st,.37,.035,.04,0,-.28,0);for(const x of[-1,1])rbox(sh,st,.035,.6,.04,x*.17,0,0);
        for(let k=0;k<6;k++){const a=k/6*6.283,s=cone(sh,gd,.03,.14,Math.sin(a)*.07,Math.cos(a)*.07,.025,4);s.rotation.z=-a;s.scale.z=.3}ell(sh,gd,.04,.04,.02,0,0,.03);H.shd=sh}
      /* halberd: a long ash haft wrapped in navy, an axe blade, a back hook and a spear point */
      {const w=spear(H.handR,1.8,C(0x3a2a1e,'leather'),st,1);for(let k=0;k<4;k++)rbox(w,nv,.04,.04,.04,0,.2+k*.14,0);torus(w,gd,.022,.006,0,1.1,0).rotation.x=Math.PI/2;const tf=rbox(w,cr,.06,.14,.004,.05,1.1,0);tf.rotation.z=-.3;H.wpn=w}
      H.fitNW=1}})};

  /* 서리 사제: a priestess of the ice court in long wine-red robes edged with gold, a white veil falling from a tall white headdress,
     a cord of prayer beads, a censer of smouldering blue embers on a chain and a hymn book at her hip */
  MDEF.fcpriest=()=>{const wn=C(0x5a1424,'cloth',{roughness:.78}),wn2=C(0x3e0e1a,'cloth',{roughness:.82}),gd=MT2(0xd8a848,{roughness:.3}),wh=C(0xe6e0d6,'cloth',{roughness:.85}),vl=MM(0xeee8e0,'cloth',{transparent:true,opacity:.82,roughness:.9,side:TH.DoubleSide}),sk=C(0xd8c0b0,null,{roughness:.55});
    return hum({sk,am:wn,lm:wn2,fm:C(0x2a1410,'leather'),hm:sk,bw:.94,lr:.95,leg:1.04,hunch:.04,gait:.6,sway:.8,atk:'cast',hs:1.06,
    head:(p)=>{ell(p,sk,.092,.11,.1,0,.11,0);ell(p,sk,.065,.045,.065,0,.045,.035);for(const x of[-1,1]){ell(p,MM(0x2a2030),.014,.008,.006,x*.035,.125,.093);rbox(p,MM(0x5a4030),.03,.006,.004,x*.035,.142,.093).rotation.z=-x*.1}
      ell(p,MM(0xa86a6a,null,{roughness:.5}),.022,.007,.006,0,.06,.096);
      /* the headdress: a tall white cap with a gold band and a pale stone at the brow; the veil hangs from it down the back and sides */
      const cap=tube(p,wh,.085,.1,.2,0,.27,-.01,16);cap.rotation.x=-.12;ell(p,wh,.085,.04,.08,0,.37,-.02);torus(p,gd,.1,.012,0,.19,-.005).rotation.x=Math.PI/2-.12;ell(p,MM(0xa8d0e0,null,{roughness:.15,metalness:.2}),.016,.02,.01,0,.2,.1);
      for(let k=0;k<4;k++)rbox(p,gd,.006,.16,.006,Math.sin((k-1.5)*.5)*.09,.28,Math.cos((k-1.5)*.5)*.09-.01).rotation.x=-.12;
      {const vb=rbox(p,vl,.21,.4,.006,0,-.02,-.1);vb.rotation.x=.12;for(const x of[-1,1]){const vs=rbox(p,vl,.005,.36,.14,x*.105,-.01,-.03);vs.rotation.z=-x*.1}}},
    dress:H=>{chestM(H,wn,1);const sk=tube(H.hips,wn,.17,.32,.9,0,-.45,0,20,true);sk.scale.z=.82;const sk2=tube(H.hips,wn2,.18,.3,.5,0,-.62,-.02,20,true);sk2.scale.z=.8;
      for(let k=0;k<2;k++){const t=tube(H.hips,gd,.172+k*.143,.176+k*.143,.02,0,-.02-k*.86,0,22,true);t.scale.z=.83}
      const pn=rbox(H.hips,C(0x7a1c30,'cloth'),.13,.8,.012,0,-.44,.2);pn.rotation.x=-.2;for(let k=0;k<5;k++){const s2=rbox(H.hips,gd,.05,.006,.004,0,-.14-k*.14,.205-k*.028);s2.rotation.x=-.2}
      for(const x of[-1,1]){const st=rbox(H.torso,wh,.045,.72,.01,x*.075,.1,.15);st.rotation.x=-.06;st.rotation.z=x*.05;for(let k=0;k<3;k++)rbox(H.torso,gd,.03,.006,.004,x*.075,.32-k*.2,.158)}
      /* wide sleeves */for(const s of[H.elL,H.elR]){const sl=tube(s,wn,.05,.11,.26,0,-.16,0,12,true);torus(s,gd,.108,.008,0,-.29,0).rotation.x=Math.PI/2}
      /* prayer beads */for(let k=0;k<14;k++){const a=(k/13-.5)*2.4;ell(H.torso,k%4?MM(0x2a1a14,null,{roughness:.4}):gd,.011,.011,.011,Math.sin(a)*.14,.45-(1-Math.cos(a))*.16,.13+Math.cos(a)*.03)}
      /* censer on a chain in the left hand, a few blue embers inside */
      {const g=piv(H.handL,0,-.02,0);for(let k=0;k<5;k++)torus(g,gd,.011,.003,0,-.02-k*.028,0).rotation.y=k*1.57;const c=piv(g,0,-.19,0);ell(c,gd,.045,.035,.045,0,0,0);cone(c,gd,.045,.06,0,.06,0,8);
        for(let k=0;k<6;k++){const a=k/6*6.283;rbox(c,gd,.005,.05,.005,Math.cos(a)*.04,.035,Math.sin(a)*.04)}ell(c,GL(0x60c8ff,1.1),.028,.015,.028,0,.025,0)}
      {const b=rbox(H.hips,C(0x2a1410,'leather'),.09,.12,.035,.19,-.06,.05);b.rotation.y=.4;rbox(H.hips,MM(0xeae2d0),.085,.11,.03,.196,-.06,.052).rotation.y=.4}
      H.orb=ell(H.handR,MM(0xa8d8ec,null,{roughness:.1,metalness:.1,emissive:0x2a6a8a,emissiveIntensity:.4}),.04,.04,.04,0,-.07,.03)}})};

  /* 빙결 처형자: the queen's headsman. A hulking man in a black leather cowl that falls over his shoulders, two eye-holes in it,
     grey scarred arms, a heavy leather apron, chains wound round his forearms with broken manacles hanging off them,
     a ring of keys at his belt and a broad executioner's axe on a long haft */
  MDEF.fcexec=()=>{const fl=C(0x7a6e66,'hide',{roughness:.72}),hd=C(0x1a1618,'leather',{roughness:.6}),ap=C(0x3a2a22,'leather',{roughness:.72}),ch=MM(0x5a5a60,null,{metalness:.6,roughness:.45}),ir=MM(0x3e3e44,null,{metalness:.55,roughness:.55});
    return hum({sk:fl,am:fl,lm:C(0x2a2224,'leather'),fm:hd,hm:fl,bw:1.38,lr:1.16,ua:1.12,fa:1.06,tr:1.12,arm:1.06,belly:1.12,hunch:.22,leg:.98,atk:'chop',two:1,gait:.7,sway:1.6,hs:1.04,
    head:(p)=>{/* the cowl: a hood shaped close over the skull, its cape falling over the shoulders */
      ell(p,hd,.115,.13,.12,0,.12,0);const tp=ell(p,hd,.1,.05,.11,0,.2,-.02);tp.rotation.x=-.2;
      for(const x of[-1,1]){ell(p,MM(0x030303),.026,.015,.01,x*.042,.14,.108);ell(p,MM(0x9a8a7a,null,{roughness:.4}),.008,.006,.004,x*.042,.14,.113)}
      for(let k=0;k<4;k++)rbox(p,MM(0x4a3a30),.05,.005,.005,0,.07+k*.045,-.118);ell(p,fl,.06,.032,.05,0,-.005,.07);
      const cp=tube(p,hd,.13,.24,.12,0,-.04,0,18,true);cp.scale.z=.9},
    dress:H=>{ell(H.torso,fl,.23,.18,.16,0,.34,0);for(const x of[-1,1])ell(H.torso,fl,.1,.065,.05,x*.1,.42,.12);ell(H.torso,fl,.2,.17,.16,0,.12,.02);
      for(let k=0;k<4;k++){const sc=rbox(H.torso,MM(0x5a4440,null,{roughness:.8}),.07,.006,.004,-.08+k*.05,.22+k*.06,.165);sc.rotation.z=.5+k*.25}
      const apr=rbox(H.hips,ap,.3,.66,.014,0,-.24,.15);apr.rotation.x=-.06;for(let k=0;k<4;k++)ell(H.hips,MM(0x241008,null,{roughness:.9}),.03+k%2*.02,.035,.004,(k-1.5)*.06,-.16-k*.1,.16-k*.006);
      for(const x of[-1,1])rbox(H.torso,ap,.035,.4,.012,x*.08,.36,.16).rotation.z=x*.15;
      tube(H.hips,C(0x221a16,'leather'),.18,.17,.09,0,.06,0,16).scale.z=.82;rbox(H.hips,ir,.08,.07,.03,0,.06,.15);
      {const kr=piv(H.hips,-.16,.0,.09);torus(kr,ir,.04,.006,0,0,0);for(let k=0;k<5;k++){const kk=piv(kr,Math.cos(k*.5-1)*.04,-.03+Math.sin(k*.5-1)*.04,0);kk.rotation.z=k*.15-.3;tube(kk,MT2(0x9a7a48),.004,.004,.07,0,-.035,0,4);rbox(kk,MT2(0x9a7a48),.02,.012,.004,0,-.07,0)}}
      for(const[el,hd2]of[[H.elL,H.handL],[H.elR,H.handR]]){for(let k=0;k<6;k++){const r=torus(el,ch,.062,.011,0,-.04-k*.035,0);r.rotation.x=Math.PI/2+(k%2?.25:-.25);r.rotation.y=k*.5}
        torus(hd2,ir,.055,.016,0,.02,0).rotation.x=Math.PI/2;let pv=piv(hd2,.05,.0,0);for(let k=0;k<4;k++){const l=torus(pv,ch,.02,.006,0,-.02,0);l.rotation.y=k%2?Math.PI/2:0;pv=piv(pv,0,-.032,0)}const mc=torus(pv,ir,.032,.011,0,-.03,0);mc.rotation.x=Math.PI/2}
      for(const s of[H.knL,H.knR]){tube(s,C(0x221a16,'leather'),.072,.066,.24,0,-.22,0,12);for(let k=0;k<2;k++)torus(s,ir,.072,.008,0,-.12-k*.09,0).rotation.x=Math.PI/2}
      /* the axe: a broad, nearly square blade with a curved edge, a bright worn edge, a long iron-banded haft */
      {const g=piv(H.handR,0,-.02,.01);g.rotation.x=1.3;g.scale.setScalar(1.25);tube(g,C(0x2a1e16,'leather'),.024,.028,1.25,0,.35,0,8);for(let k=0;k<4;k++)torus(g,ir,.028,.007,0,-.15+k*.12,0).rotation.x=Math.PI/2;
        const sh=new TH.Shape();sh.moveTo(0,-.1);sh.lineTo(.2,-.2);sh.quadraticCurveTo(.3,-.02,.22,.2);sh.lineTo(0,.12);sh.lineTo(0,-.1);
        const b=mesh(geo('fcexax2',()=>{const q=new TH.ExtrudeGeometry(sh,{depth:.02,bevelEnabled:true,bevelThickness:.006,bevelSize:.008,bevelSegments:1});q.translate(0,0,-.01);return q}),MM(0x6a6a72,null,{metalness:.6,roughness:.4}),g,.015,.86,0);b.rotation.y=Math.PI/2;
        const sh2=new TH.Shape();sh2.moveTo(.2,-.2);sh2.quadraticCurveTo(.3,-.02,.22,.2);sh2.lineTo(.2,.18);sh2.quadraticCurveTo(.27,-.02,.185,-.18);sh2.lineTo(.2,-.2);
        const e=mesh(geo('fcexed',()=>{const q=new TH.ExtrudeGeometry(sh2,{depth:.024,bevelEnabled:false});q.translate(0,0,-.012);return q}),MM(0xc8ccd0,null,{metalness:.7,roughness:.25}),g,.015,.86,0);e.rotation.y=Math.PI/2;
        rbox(g,ir,.05,.26,.05,0,.86,0);H.wpn=g}
      H.fitNW=1}})};
}
