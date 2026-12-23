/* 시험 페이지를 한 폴더로 모은다. node gameserver/page/build.js <출력 폴더> <파일 목록.txt> <대표 그림.jpg> */
'use strict';
const fs=require('fs'),path=require('path'),G=path.join(__dirname,'..'),ROOT=path.join(G,'..'),[O,LIST,HERO]=process.argv.slice(2);
const put=(f,s)=>{f=path.join(O,f);fs.mkdirSync(path.dirname(f),{recursive:true});fs.writeFileSync(f,s)},rd=f=>fs.readFileSync(f);
put('game.html',require('../mk.js')().replace('<script src="mock.js"></script>','<script src="chars.js"></script><script src="mock.js"></script>'));
for(const f of['core.js','chars.js','mock.js','region.json'])put(f,rd(path.join(G,f)));for(const f of['index.html','page.js'])put(f,rd(path.join(__dirname,f)));
put('stat.js','/* functions/duelstat.js 그대로 */\nwindow.MMOSTAT=(()=>{const module={exports:{}};\n'+rd(ROOT+'/functions/duelstat.js')+'\nreturn module.exports})();\n');
for(const f of rd(LIST).toString().split('\n').filter(Boolean))put(f,rd(path.join(ROOT,f)));if(HERO)put('hero.jpg',rd(HERO));console.log('파일',fs.readdirSync(O,{recursive:true}).length);
