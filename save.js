// Saving at full size. A phone browser refuses very large canvases, so the picture goes through in strips
// and is written as JPEG here; the original's date, place and camera data are put back into the new file.

// ---- Photo data (Exif) ----
// Finds the Exif block of a JPEG or HEIC file; returns a view that starts at its TIFF header, or null.
function findExif(u){
  const v=new DataView(u.buffer,u.byteOffset,u.byteLength),tiff=o=>o+8<=u.length&&((u[o]===0x49&&u[o+1]===0x49&&u[o+2]===42)||(u[o]===0x4d&&u[o+1]===0x4d&&u[o+3]===42));
  const mark=o=>u[o]===0x45&&u[o+1]===0x78&&u[o+2]===0x69&&u[o+3]===0x66&&!u[o+4]&&!u[o+5]&&tiff(o+6);
  if(u[0]===0xff&&u[1]===0xd8){
    for(let o=2;o+4<u.length&&u[o]===0xff&&u[o+1]!==0xda;){const n=v.getUint16(o+2);if(u[o+1]===0xe1&&mark(o+4))return u.subarray(o+10,o+2+n);o+=2+n}
    return null}
  for(let o=u.indexOf(0x45);o>=0;o=u.indexOf(0x45,o+1))if(mark(o))return u.subarray(o+6);
  return null}
const SIZE=[0,1,1,2,4,8,1,1,2,4,8,4,8];
function readIfd(t,v,le,at){const m=new Map();if(!at||at+2>t.length)return m;const n=v.getUint16(at,le);
  for(let i=0;i<n;i++){const o=at+2+i*12;if(o+12>t.length)break;const type=v.getUint16(o+2,le),count=v.getUint32(o+4,le),len=(SIZE[type]||0)*count;
    if(!len||len>8192)continue;const p=len>4?v.getUint32(o+8,le):o+8;if(p+len<=t.length)m.set(v.getUint16(o,le),{type,count,bytes:t.slice(p,p+len)})}
  return m}
// Copies the tags into a fresh Exif block for the upright w x h picture. Left out: the old thumbnail and the maker's private notes.
function rebuildExif(t,w,h){
  const v=new DataView(t.buffer,t.byteOffset,t.byteLength),le=t[0]===0x49,num=e=>{const d=new DataView(e.bytes.buffer);return e.type===3?d.getUint16(0,le):d.getUint32(0,le)};
  const main=readIfd(t,v,le,v.getUint32(4,le)),exif=main.has(0x8769)?readIfd(t,v,le,num(main.get(0x8769))):new Map(),gps=main.has(0x8825)?readIfd(t,v,le,num(main.get(0x8825))):new Map();
  const put=(m,tag,type,value)=>{const b=new Uint8Array(type===3?2:4),d=new DataView(b.buffer);type===3?d.setUint16(0,value,le):d.setUint32(0,value,le);m.set(tag,{type,count:1,bytes:b})};
  for(const k of[0x100,0x101,0x111,0x117,0x14a,0x201,0x202,0x2bc,0x8769,0x8825,0xea1c])main.delete(k);
  for(const k of[0x927c,0xa005,0xea1c])exif.delete(k);
  put(main,0x112,3,1);put(exif,0xa001,3,1);put(exif,0xa002,4,w);put(exif,0xa003,4,h);
  const size=m=>6+m.size*12+[...m.values()].reduce((s,e)=>s+(e.bytes.length>4?e.bytes.length+(e.bytes.length&1):0),0);
  put(main,0x8769,4,0);if(gps.size)put(main,0x8825,4,0);
  const at1=8+size(main),at2=at1+size(exif);put(main,0x8769,4,at1);if(gps.size)put(main,0x8825,4,at2);
  const out=new Uint8Array(at2+(gps.size?size(gps):0)),d=new DataView(out.buffer);
  out[0]=out[1]=le?0x49:0x4d;d.setUint16(2,42,le);d.setUint32(4,8,le);
  const write=(m,at)=>{const tags=[...m.keys()].sort((a,b)=>a-b);let o=at+2,p=at+6+tags.length*12;d.setUint16(at,tags.length,le);
    for(const k of tags){const e=m.get(k);d.setUint16(o,k,le);d.setUint16(o+2,e.type,le);d.setUint32(o+4,e.count,le);
      if(e.bytes.length>4){d.setUint32(o+8,p,le);out.set(e.bytes,p);p+=e.bytes.length+(e.bytes.length&1)}else out.set(e.bytes,o+8);o+=12}};
  write(main,8);write(exif,at1);if(gps.size)write(gps,at2);
  return out.length<65000?out:null}
// What a photo's data says about where, when and in how much light it was taken. date and place: is it there at all; flash: did it fire.
function photoFacts(t){const none={date:false,place:false,month:null,sun:null,light:null,flash:false};if(!t)return none;
  const v=new DataView(t.buffer,t.byteOffset,t.byteLength),le=t[0]===0x49,main=readIfd(t,v,le,v.getUint32(4,le)),sub=k=>{const e=main.get(k);return e?readIfd(t,v,le,new DataView(e.bytes.buffer).getUint32(0,le)):new Map()};
  const e=sub(0x8769),g=sub(0x8825),text=x=>x?String.fromCharCode(...x.bytes).replace(/\0.*$/s,''):'',rat=(x,i=0)=>{if(!x||x.bytes.length<i*8+8)return NaN;const d=new DataView(x.bytes.buffer);return d.getUint32(i*8,le)/d.getUint32(i*8+4,le)};
  const m=/^(\d{4}):(\d\d):(\d\d) (\d\d):(\d\d):(\d\d)/.exec(text(e.get(0x9003))),date=!!m&&+m[1]>0,place=g.has(2)&&g.has(4),fl=e.get(0x9209),flash=!!fl&&fl.type===3&&!!(new DataView(fl.bytes.buffer).getUint16(0,le)&1);if(!date)return{...none,place,flash};
  const zone=/^([+-])(\d\d):(\d\d)/.exec(text(e.get(0x9011))),offset=zone?(zone[1]==='-'?-1:1)*(+zone[2]+zone[3]/60):-new Date(+m[1],m[2]-1,+m[3],+m[4]).getTimezoneOffset()/60;
  const deg=(k,ref,neg)=>(rat(g.get(k))+rat(g.get(k),1)/60+rat(g.get(k),2)/3600)*(text(g.get(ref))===neg?-1:1);let lat=place?deg(2,1,'S'):NaN,lon=place?deg(4,3,'W'):NaN;if(!(Math.abs(lat)<=90&&Math.abs(lon)<=180)){lat=36;lon=offset*15-3} // no place: about right for the time zone
  const iso=e.get(0x8827),f=rat(e.get(0x829d)),sec=rat(e.get(0x829a)),speed=iso&&iso.type===3?new DataView(iso.bytes.buffer).getUint16(0,le):NaN,light=Math.log2(f*f/sec*100/speed);
  return{date,place,flash,month:+m[2],sun:sunHeight(Date.UTC(m[1],m[2]-1,m[3],m[4],m[5],m[6])-offset*36e5,lat,lon),light:Number.isFinite(light)?light:null}}
// Height of the sun above the horizon in degrees (good to about half a degree).
function sunHeight(ms,lat,lon){const R=Math.PI/180,d=(ms-946728e6)/864e5,g=(357.529+.98560028*d)*R,L=(280.459+.98564736*d+1.915*Math.sin(g)+.02*Math.sin(2*g))*R,tilt=23.439*R,ra=Math.atan2(Math.cos(tilt)*Math.sin(L),Math.cos(L)),dec=Math.asin(Math.sin(tilt)*Math.sin(L)),hour=(280.46062+360.98564737*d+lon)*R-ra;
  return Math.asin(Math.sin(lat*R)*Math.sin(dec)+Math.cos(lat*R)*Math.cos(dec)*Math.cos(hour))/R}

// ---- JPEG writer (baseline, 4:2:0) ----
const ZIGZAG=[0,1,8,16,9,2,3,10,17,24,32,25,18,11,4,5,12,19,26,33,40,48,41,34,27,20,13,6,7,14,21,28,35,42,49,56,57,50,43,36,29,22,15,23,30,37,44,51,58,59,52,45,38,31,39,46,53,60,61,54,47,55,62,63];
const QUANT=[[16,11,10,16,24,40,51,61,12,12,14,19,26,58,60,55,14,13,16,24,40,57,69,56,14,17,22,29,51,87,80,62,18,22,37,56,68,109,103,77,24,35,55,64,81,104,113,92,49,64,78,87,103,121,120,101,72,92,95,98,112,100,103,99],
  [17,18,24,47,99,99,99,99,18,21,26,66,99,99,99,99,24,26,56,99,99,99,99,99,47,66,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99,99]];
const hex=s=>s.match(/../g).map(x=>parseInt(x,16));
const HUFF=[ // [class and id, codes per length, values]
  [0x00,[0,1,5,1,1,1,1,1,1,0,0,0,0,0,0,0],[0,1,2,3,4,5,6,7,8,9,10,11]],
  [0x10,[0,2,1,3,3,2,4,3,5,5,4,4,0,0,1,125],hex('01020300041105122131410613516107227114328191a1082342b1c11552d1f02433627282090a161718191a25262728292a3435363738393a434445464748494a535455565758595a636465666768696a737475767778797a838485868788898a92939495969798999aa2a3a4a5a6a7a8a9aab2b3b4b5b6b7b8b9bac2c3c4c5c6c7c8c9cad2d3d4d5d6d7d8d9dae1e2e3e4e5e6e7e8e9eaf1f2f3f4f5f6f7f8f9fa')],
  [0x01,[0,3,1,1,1,1,1,1,1,1,1,0,0,0,0,0],[0,1,2,3,4,5,6,7,8,9,10,11]],
  [0x11,[0,2,1,2,4,4,3,4,7,5,4,4,0,1,2,119],hex('0001020311040521310612415107617113223281081442 91a1b1c109233352f0156272d10a162434e125f11718191a262728292a35363738393a434445464748494a535455565758595a636465666768696a737475767778797a82838485868788898a92939495969798999aa2a3a4a5a6a7a8a9aab2b3b4b5b6b7b8b9bac2c3c4c5c6c7c8c9cad2d3d4d5d6d7d8d9dae2e3e4e5e6e7e8e9eaf2f3f4f5f6f7f8f9fa'.replace(' ',''))]];
function jpegWriter(w,h,quality,exif){
  const parts=[],scale=quality<50?5000/quality:200-2*quality,tables=QUANT.map(q=>q.map(x=>Math.min(255,Math.max(1,Math.floor((x*scale+50)/100)))));
  const AAN=[1,1.387039845,1.306562965,1.175875602,1,.785694958,.5411961,.275899379],div=tables.map(q=>Float32Array.from(q,(x,i)=>1/(x*AAN[i>>3]*AAN[i&7]*8)));
  const codes=HUFF.map(([,counts,values])=>{const t=new Uint32Array(256);let c=0,k=0;for(let l=1;l<=16;l++){for(let i=0;i<counts[l-1];i++)t[values[k++]]=c++<<5|l;c<<=1}return t}); // code<<5 | length
  const seg=(m,b)=>[0xff,m,(b.length+2)>>8,(b.length+2)&255,...b],head=[0xff,0xd8];
  if(exif)head.push(...seg(0xe1,[0x45,0x78,0x69,0x66,0,0,...exif]));else head.push(...seg(0xe0,[0x4a,0x46,0x49,0x46,0,1,1,0,0,1,0,1,0,0]));
  tables.forEach((q,i)=>head.push(...seg(0xdb,[i,...ZIGZAG.map(z=>q[z])])));
  head.push(...seg(0xc0,[8,h>>8,h&255,w>>8,w&255,3,1,0x22,0,2,0x11,1,3,0x11,1]));
  for(const[id,counts,values]of HUFF)head.push(...seg(0xc4,[id,...counts,...values]));
  head.push(...seg(0xda,[3,1,0,2,0x11,3,0x11,0,63,0]));parts.push(Uint8Array.from(head));
  let out=new Uint8Array(1<<20),n=0,acc=0,bits=0;const last=[0,0,0],B=new Float32Array(64),Z=new Int32Array(64);
  const put=(c,l)=>{acc=acc<<l|c;bits+=l;while(bits>=8){bits-=8;const x=acc>>>bits&255;out[n++]=x;if(x===255)out[n++]=0}acc&=(1<<bits)-1};
  const code=(t,s)=>{const x=t[s];put(x>>>5,x&31)};
  function dct(o,s){ // one line of eight, AAN
    const a=B[o],b=B[o+s],c=B[o+2*s],d=B[o+3*s],e=B[o+4*s],f=B[o+5*s],g=B[o+6*s],i=B[o+7*s],t0=a+i,t7=a-i,t1=b+g,t6=b-g,t2=c+f,t5=c-f,t3=d+e,t4=d-e;
    const p=t0+t3,q=t0-t3,r=t1+t2,z1=(t1-t2+q)*.707106781;B[o]=p+r;B[o+4*s]=p-r;B[o+2*s]=q+z1;B[o+6*s]=q-z1;
    const u=t4+t5,x=t6+t7,z5=(u-x)*.382683433,z2=.5411961*u+z5,z4=1.306562965*x+z5,z3=(t5+t6)*.707106781,y=t7+z3,z=t7-z3;B[o+5*s]=z+z2;B[o+3*s]=z-z2;B[o+s]=y+z4;B[o+7*s]=y-z4}
  function block(P,at,stride,comp){
    for(let y=0,k=0;y<8;y++,at+=stride)for(let x=0;x<8;x++)B[k++]=P[at+x];
    for(let i=0;i<64;i+=8)dct(i,1);for(let i=0;i<8;i++)dct(i,8);
    const D=div[comp?1:0],dc=codes[comp?2:0],ac=codes[comp?3:1];let end=0;
    for(let k=0;k<64;k++){const z=ZIGZAG[k],q=B[z]*D[z],r=q<0?q-.5|0:q+.5|0;Z[k]=r;if(r)end=k}
    const diff=Z[0]-last[comp];last[comp]=Z[0];let s=32-Math.clz32(Math.abs(diff));code(dc,s);if(s)put((diff<0?diff-1:diff)&(1<<s)-1,s);
    let run=0;for(let k=1;k<=end;k++){let q=Z[k];if(!q){run++;continue}while(run>15){code(ac,0xf0);run-=16}
      if(q>1023)q=1023;else if(q<-1023)q=-1023;s=32-Math.clz32(Math.abs(q));code(ac,run<<4|s);put((q<0?q-1:q)&(1<<s)-1,s);run=0}
    if(end<63)code(ac,0)}
  const W=w+15&~15,CW=W>>1;let Y=null,U=null,V=null;
  return{
    // d: RGBA of `rows` full lines; every call but the last must hold a multiple of 16 lines
    add(d,rows){const R=rows+15&~15;if(!Y||Y.length<W*R){Y=new Float32Array(W*R);U=new Float32Array(CW*(R>>1));V=new Float32Array(CW*(R>>1))}else{U.fill(0);V.fill(0)}
      for(let y=0;y<R;y++){const line=Math.min(y,rows-1)*w*4,to=y*W,ct=(y>>1)*CW;for(let x=0;x<W;x++){const i=line+(x<w?x:w-1)*4,r=d[i],g=d[i+1],b=d[i+2],c=ct+(x>>1);
        Y[to+x]=.299*r+.587*g+.114*b-128;U[c]+=(-.168735892*r-.331264108*g+.5*b)*.25;V[c]+=(.5*r-.418687589*g-.081312411*b)*.25}}
      for(let y=0;y<R;y+=16)for(let x=0;x<W;x+=16){if(n+4096>out.length){parts.push(out.slice(0,n));n=0}
        const o=y*W+x,c=(y>>1)*CW+(x>>1);block(Y,o,W,0);block(Y,o+8,W,0);block(Y,o+8*W,W,0);block(Y,o+8*W+8,W,0);block(U,c,CW,1);block(V,c,CW,2)}},
    end(){if(bits)put((1<<8-bits)-1,8-bits);out[n++]=0xff;out[n++]=0xd9;parts.push(out.slice(0,n));return parts}}}

// ---- The finished picture, at any size ----
// The saved file and the zoomed view on screen are both made here, so what is seen zoomed in is what gets saved.
const STRIP=256;
// engine.js draws its glow and grain over a whole canvas. These two run such an effect once for the whole picture, note what it draws,
// and repeat that for one part of it, so engine.js can change without touching this file.
function recordEffect(effect,canvas,w,h,amount){const r={canvas,calls:[],save(){},restore(){},drawImage(...a){this.calls.push(a)}};effect(r,w,h,amount);return r}
function replayEffect(x,r,left,top,cols,rows){if(!r.calls.length)return;x.save();x.globalCompositeOperation=r.globalCompositeOperation;x.globalAlpha=r.globalAlpha;x.imageSmoothingQuality=r.imageSmoothingQuality;
  for(const[c,l,t,w,h]of r.calls)if(t<top+rows&&t+h>top&&l<left+cols&&l+w>left)x.drawImage(c,l-left,t-top,w,h);x.restore()}
// Works out what is laid over a photo: the colours, the drawing, the sky, the light and the picture that the glow comes from.
// px: the photo at up to 1200 px (ImageData). keep: what was worked out for this photo before; it is reused and added to.
function prepare(px,set,facts,keep={}){const{width:w,height:h}=px,style=drawStyle(set.look),P={set,style,T:bake(set.look,set),art:null,sky:null,kind:null,light:null,lamps:null,seed:seedOf(px),small:null};
  if(set.art||set.cloud||set.ray){if(!('sky'in keep))keep.sky=skyModel(px,facts);P.sky=keep.sky}
  if(set.cloud){P.kind=skyKind(set.look,P.sky,set.time);if(!P.sky&&P.kind!=='night')P.kind=null}
  if(set.art){if(keep.artStyle!==style){keep.art=drawing(px,P.sky,style);keep.artStyle=style}P.art=keep.art}
  if(set.ray){if(!('light'in keep))keep.light=lightModel(px,P.sky);P.light=keep.light}
  if(P.kind==='night'){if(!('lamps'in keep))keep.lamps=lampModel(px,P.sky);P.lamps=keep.lamps}
  if(set.glow){const key=JSON.stringify(set);if(keep.glowKey!==key){const g=new ImageData(new Uint8ClampedArray(px.data),w,h),c=document.createElement('canvas');lay(g.data,w,h,0,0,w,h,P);paint(g.data,P.T);
      c.width=w;c.height=h;c.getContext('2d').putImageData(g,0,0);keep.glow=c;keep.glowKey=key}P.small=keep.glow}
  return P}
// Lays the drawing, the painted sky (at night with lit windows), the light and the falling snow over one part of the W x H picture: cols x rows pixels from (left, top).
function lay(d,W,H,left,top,cols,rows,P){const was=P.kind&&new Uint8ClampedArray(d); // the sky is told apart by the colours the photo had before
  if(P.art)applyDrawing(d,W,H,top,rows,P.art,P.set.art,left,cols);if(P.kind)applySky(d,was,W,H,top,rows,P.sky,P.set.cloud,P.kind,P.style==='paint',left,cols);if(P.lamps)applyLamps(d,W,H,left,top,cols,rows,P.lamps,P.set.cloud);
  if(P.light)applyLight(d,W,H,left,top,cols,rows,P.light,P.set.ray,P.kind||skyKind(P.set.look,P.sky,0));if(P.set.snow)applySnow(d,W,H,left,top,cols,rows,P.set.snow,P.seed)}
// What glow and grain draw on a W x H picture, to be repeated on each part of it.
const effectsOf=(P,W,H)=>[P.set.glow&&recordEffect(bloom,P.small,W,H,P.set.glow),P.set.grain&&recordEffect(grain,null,W,H,P.set.grain)].filter(Boolean);
// Canvas x holds one part of the photo, cols x rows pixels from (left, top) of the W x H picture. This turns it into the finished picture.
function finish(x,W,H,left,top,cols,rows,P,effects){const D=x.getImageData(0,0,cols,rows);lay(D.data,W,H,left,top,cols,rows,P);paint(D.data,P.T);x.putImageData(D,0,0);for(const e of effects)replayEffect(x,e,left,top,cols,rows)}
// img: decoded original, px: the same picture at up to 1200 px, step(0..1): progress. Returns the JPEG as byte chunks.
async function renderFull(img,px,set,tiff,facts,step,keep){
  const w=img.naturalWidth,h=img.naturalHeight,P=prepare(px,set,facts,keep),effects=effectsOf(P,w,h),c=document.createElement('canvas');c.width=w;c.height=Math.min(STRIP,h);
  const x=c.getContext('2d',{willReadFrequently:true}),jpg=jpegWriter(w,h,95,tiff&&rebuildExif(tiff,w,h));
  for(let y=0;y<h;y+=STRIP){const rows=Math.min(STRIP,h-y);x.clearRect(0,0,w,STRIP);x.drawImage(img,0,y,w,rows,0,0,w,rows);finish(x,w,h,0,y,w,rows,P,effects);
    jpg.add(x.getImageData(0,0,w,rows).data,rows);step((y+rows)/h);await new Promise(r=>setTimeout(r))}
  c.width=c.height=0;return jpg.end()}

// ---- ZIP (stored, photos do not shrink) ----
const CRC=Uint32Array.from({length:256},(_,i)=>{for(let k=0;k<8;k++)i=i&1?i>>>1^0xedb88320:i>>>1;return i});
function zipWriter(){const parts=[],dir=[];let at=0;const now=new Date(),time=now.getHours()<<11|now.getMinutes()<<5|now.getSeconds()>>1,day=(now.getFullYear()-1980)<<9|now.getMonth()+1<<5|now.getDate();
  const record=(sig,fields)=>{const b=new Uint8Array(4+fields.reduce((s,f)=>s+f[0],0)),d=new DataView(b.buffer);d.setUint32(0,sig,true);let o=4;for(const[n,x]of fields){n===2?d.setUint16(o,x,true):d.setUint32(o,x,true);o+=n}return b};
  return{
    add(name,chunks){let crc=-1,size=0;for(const c of chunks){size+=c.length;for(let i=0;i<c.length;i++)crc=crc>>>8^CRC[(crc^c[i])&255]}crc=~crc>>>0;
      const id=new TextEncoder().encode(name),info=[[2,20],[2,0x800],[2,0],[2,time],[2,day],[4,crc],[4,size],[4,size],[2,id.length],[2,0]];
      parts.push(record(0x04034b50,info),id,new Blob(chunks));dir.push(record(0x02014b50,[[2,20],...info,[2,0],[2,0],[2,0],[4,0],[4,at]]),id);at+=30+id.length+size},
    end(){const size=dir.reduce((s,b)=>s+b.length,0),n=dir.length/2;return new Blob([...parts,...dir,record(0x06054b50,[[2,0],[2,0],[2,n],[2,n],[4,size],[4,at],[2,0]])],{type:'application/zip'})}}}
