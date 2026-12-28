/* 손맛 온라인 · 그림 미리 풀기 (UNPACK). A packed picture (webp) is unpacked away from the screen's own thread and handed over as an ImageBitmap.
   im.decode() was not enough: Chrome keeps that unpacked copy for the page, not for the canvas, so the first drawImage of a big sheet unpacked it once more in the
   middle of a frame (measured: 15-90 ms a sheet). An ImageBitmap is already unpacked, and drawn on the game's canvas its pixels are the same to the last bit.
   UNPACK(src): a promise of the bitmap. It fails (file:// page, old browser, network) where the caller goes on with the plain picture as before.
   ?unpack=0 turns it off, to compare. */
(function(){'use strict';
const on=!/[?&]unpack=0\b/.test(location.search)&&!!window.fetch&&!!window.createImageBitmap&&location.protocol!=='file:';
window.UNPACK=src=>on?fetch(src).then(r=>{if(!r.ok)throw new Error(r.status);return r.blob()}).then(b=>createImageBitmap(b)):Promise.reject(new Error('off'));
UNPACK.on=on;
})();
