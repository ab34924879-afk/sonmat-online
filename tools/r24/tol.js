// node tol.js 시험파일 : 하나가 실패해도 나머지를 끝까지 돌린다 (판정은 그대로)
const fs=require('fs'),Module=require('module');const p=process.argv[2];let s=fs.readFileSync(p,'utf8');
s=s.replace(/function test\([^)]*\)\s*\{[^\n]*?\}(?=\s|$)/m,"function test(n,f){try{f();passed++;console.log('PASS',n)}catch(e){console.log('FAIL',n,'|',String(e.message).split('\\n')[0])}}");
const m=new Module(p);m.filename=p;m.paths=Module._nodeModulePaths(require('path').dirname(p));m._compile(s,p);
