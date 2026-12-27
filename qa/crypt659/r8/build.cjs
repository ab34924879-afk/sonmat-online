// Build a separate QA entry from the pinned R7 page. Never write index.html.
const fs=require('node:fs'),assert=require('node:assert/strict')
let html=fs.readFileSync('crypt-r7-stairs-r2.html','utf8')
for(const [from,to] of [['art/crypt659r7/crypt.js?v=65907','art/crypt659r8/crypt.js?v=65908'],['art/crypt659/slate.webp?v=65902','art/crypt659r8/stone.webp?v=65908']]){
  assert.equal(html.split(from).length,2)
  html=html.replace(from,to)
}
fs.writeFileSync('crypt-r8-stairs-r2.html',html)
