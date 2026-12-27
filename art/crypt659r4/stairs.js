// Local trial only. No replacement of STAIRS.UP, USTAIR or DPORT.
(function(){
'use strict';
const original=window.STAIRS;
if(!original||new URLSearchParams(location.search).get('stoneSteps')==='0')return;
// Painted at 3x by qa/crypt659/stairs1/painter.js. Request decoding at load.
// Retain the legacy drawing until BOTH the stair and its foreground are ready.
const images={},ready=new Set(),G=original.UP.G;
for(const id of [31,32,'rail']){
 const im=images[id]=new Image();
 im.decoding='async';
 im.onload=()=>{
   if(im.naturalWidth!==576||im.naturalHeight!==636)return;
   ready.add(id);
   if(im.decode)im.decode().catch(()=>{});
 };
 im.src='art/crypt659r4/'+id+'.png?v=1'
}
const has=id=>ready.has(id)&&(id!==32||ready.has('rail'));
function blit(ctx,id,X,Y){ctx.drawImage(images[id],X-96,Y-159,192,212)}
window.STAIRS={...original,
 draw(ctx,o,th,X,Y,t,lights,opt){
   if(th!==1||opt?.plain||!has(o)||(o!==31&&o!==32))return original.draw(...arguments);
   blit(ctx,o,X,Y);return o===32?Y+16*G-138:Y-30
 },
 rail(ctx,th,X,Y,t){if(th!==1||!has(32))return original.rail(...arguments);blit(ctx,'rail',X,Y)},
 warm(o,th){if(th!==1)return original.warm(...arguments)}
};
})();
