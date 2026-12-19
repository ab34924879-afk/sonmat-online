/* 초상화 굽기: node portrait/bake.js  →  portrait/img/<직업>_<성별>.webp
   portrait.js·wear.js(벡터 원본)를 고친 뒤 다시 돌리면 게임이 쓰는 그림이 새로 만들어진다. */
const {chromium}=require('playwright'),fs=require('fs'),path=require('path');
const dir=__dirname,out=path.join(dir,'img'),SCALE=1.5;
(async()=>{const b=await chromium.launch(),p=await b.newPage();
  await p.setContent('<!doctype html><body></body>');
  await p.addScriptTag({path:path.join(dir,'portrait.js')});await p.addScriptTag({path:path.join(dir,'wear.js')});
  for(const c of['squire','knight','elf','mage'])for(const g of['m','f']){
    const url=await p.evaluate(async([c,g,S])=>{const cv=await PORTRAIT.canvas(c,g,800*S);return cv.toDataURL('image/webp',.9)},[c,g,SCALE]);
    const buf=Buffer.from(url.split(',')[1],'base64');fs.writeFileSync(path.join(out,`${c}_${g}.webp`),buf);console.log(c,g,buf.length)}
  await b.close()})();
