// Local trial only. No replacement of STAIRS.UP, USTAIR or DPORT.
(function(){
'use strict';
const original=window.STAIRS;
if(!original||new URLSearchParams(location.search).get('stoneSteps')==='0')return;
// Painted at 3x by qa/crypt659/r5/painter.js. Request decoding at load.
// Retain the legacy drawing until BOTH the stair and its foreground are ready.
const images={},ready=new Set(),G=original.UP.G;
for(const id of [31,32,'rail','left','right']){
 const im=images[id]=new Image();
 im.decoding='async';
 im.onload=()=>{
   if(im.naturalWidth!==576||im.naturalHeight!==636)return;
   ready.add(id);
   if(im.decode)im.decode().catch(()=>{});
 };
 im.src='art/crypt659r5/'+id+'.webp?v=2'
}
const has=id=>ready.has(id)&&(id!==32||ready.has('rail'));
function blit(ctx,id,X,Y){ctx.drawImage(images[id],X-96,Y-159,192,212)}
window.STAIRS={...original,
 downLayers(list,X,Y,depth){
   if(!has(31)||!ready.has('left')||!ready.has('right'))return false;
   for(const [id,d] of [[31,-4],['left',-1.78],['right',.12]])
     list.push({k:9,d:depth+d,f:c=>blit(c,id,X,Y)});
   return true
 },
 draw(ctx,o,th,X,Y,t,lights,opt){
   if(th!==1||opt?.plain||o!==32||!has(32))return original.draw(...arguments);
   blit(ctx,o,X,Y);return o===32?Y+16*G-138:Y-30
 },
 rail(ctx,th,X,Y,t){if(th!==1||!has(32))return original.rail(...arguments);blit(ctx,'rail',X,Y)},
 warm(o,th){if(th!==1)return original.warm(...arguments)}
};
})();
