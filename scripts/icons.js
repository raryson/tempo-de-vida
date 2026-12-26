import { deflateSync } from 'node:zlib';
import { writeFileSync } from 'node:fs';
function crc32(buf) {
  let c = 0xffffffff;
  for (const b of buf) { c ^= b; for (let k=0;k<8;k++) c = (c >>> 1) ^ (0xedb88320 & -(c & 1)); }
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type, data) {
  const t=Buffer.from(type), n=Buffer.alloc(4), crc=Buffer.alloc(4);
  n.writeUInt32BE(data.length); crc.writeUInt32BE(crc32(Buffer.concat([t,data])));
  return Buffer.concat([n,t,data,crc]);
}
function distance(x,y,ax,ay,bx,by) {
  const dx=bx-ax, dy=by-ay, t=Math.max(0,Math.min(1,((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy)));
  return Math.hypot(x-ax-t*dx,y-ay-t*dy);
}
for (const size of [192,512]) {
  const raw=Buffer.alloc((size*4+1)*size);
  for(let y=0;y<size;y++) for(let x=0;x<size;x++) {
    const u=x/size*192, v=y/size*192;
    const lit=Math.abs(Math.hypot(u-96,v-96)-57)<6 || distance(u,v,96,60,96,98)<6 || distance(u,v,96,98,121,113)<6;
    const p=y*(size*4+1)+1+x*4;
    raw.set(lit ? [200,242,128,255] : [21,62,53,255],p);
  }
  const hdr=Buffer.alloc(13); hdr.writeUInt32BE(size,0); hdr.writeUInt32BE(size,4); hdr[8]=8; hdr[9]=6;
  writeFileSync('public/icon-'+size+'.png',Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',hdr),chunk('IDAT',deflateSync(raw)),chunk('IEND',Buffer.alloc(0))]));
}
