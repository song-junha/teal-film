// Light and weather laid over a picture: beams and haze from the sun, a lens flare, glints on small bright spots, and falling snow.
// Like the drawing and the sky, all of it is worked out on the small copy of a photo and can be laid over any part of the photo at any size.
// Positions are in units of the longer side of the picture, so the picture spans 0..fx by 0..fy with the larger of the two equal to 1.

// px: the photo at up to 1200 px (ImageData), sky: from skyModel(), or null
function lightModel(px,sky){const{width:w,height:h,data:d}=px,n=w*h,u=Math.max(w,h),Y=mapOf(n,i=>.299*d[i*4]+.587*d[i*4+1]+.114*d[i*4+2]),found=[];
  // Glints: spots much brighter than what lies around them on every side (a lamp, the sun on chrome or on water). Looked for at two sizes.
  for(const r of[Math.max(2,Math.round(u/260)),Math.max(5,Math.round(u/90))]){const m=boxMean(Y,w,h,Math.max(1,r>>1)),a=2*r,b=Math.round(1.5*r);
    for(let y=a;y<h-a;y++)for(let x=a,i=y*w+a;x<w-a;x++,i++){const v=m[i];if(v<222||v<m[i-1]||v<m[i+1]||v<m[i-w]||v<m[i+w])continue;
      const o=Math.max(m[i-a],m[i+a],m[i-a*w],m[i+a*w],m[i-b-b*w],m[i+b-b*w],m[i-b+b*w],m[i+b+b*w]);if(v-o>42)found.push({x:x/u,y:y/u,s:Math.min(1,(v-o-30)/70),r:r/u})}}
  found.sort((a,b)=>b.s-a.s);const glints=[];for(const g of found){if(glints.length>=14)break;if(glints.every(q=>Math.hypot(q.x-g.x,q.y-g.y)>.045))glints.push(g)}
  // The sun: a blown-out, roundish patch in or just under the sky.
  let sun=null,day=null,dusk=null;if(sky){const{w:gw,h:gh,lum}=sky,seen=new Uint8Array(gw*gh),low=Math.min(gh,Math.round((sky.bottom+.1)*gh));let best=0;
    for(let i=0;i<gw*low;i++)if(lum[i]>=250&&!seen[i]){const q=[i];seen[i]=1;let a=0,sx=0,sy=0,x0=gw,x1=0,y0=gh,y1=0;
      while(q.length){const j=q.pop(),x=j%gw,y=j/gw|0;a++;sx+=x;sy+=y;x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);for(const t of[j-gw,j+gw,x?j-1:-1,x<gw-1?j+1:-1])if(t>=0&&t<gw*low&&lum[t]>=250&&!seen[t]){seen[t]=1;q.push(t)}}
      const bw=x1-x0+1,bh=y1-y0+1;if(!(a>best&&a>gw*gh*.0006&&a<gw*gh*.12&&bw<bh*2.2&&bh<bw*2.2&&a>bw*bh*.5&&sy/a<sky.bottom*gh))continue;
      // what lies around it must be sky or glare: a white collar, a lit wall or a patch of snow is none of these
      const cx=sx/a,cy=sy/a,rr=Math.sqrt(a/Math.PI),R2=Math.ceil(rr*2.2);let ring=0,blue=0,glare=0;for(let y=Math.max(0,Math.floor(cy-R2));y<=Math.min(gh-1,cy+R2);y++)for(let x=Math.max(0,Math.floor(cx-R2));x<=Math.min(gw-1,cx+R2);x++){const q=Math.hypot(x-cx,y-cy);if(q>rr*1.15&&q<=R2){ring++;if(sky.region[y*gw+x])blue++;else if(lum[y*gw+x]>=215)glare++}}
      if(ring&&blue>=ring*.35&&blue+glare>=ring*.75){best=a;sun={x:(sx/a+.5)/gw*w/u,y:(sy/a+.5)/gh*h/u,r:Math.sqrt(a/Math.PI)/Math.max(gw,gh),real:true}}}
    // A sun that is not in the photo is put where the sky is open, as near as can be to the side the clouds are lit from:
    // by day just above the picture, or at the top of the sky when something covers the top edge; in the evening low, on the skyline.
    const side=sky.plan.light[0]>0?1:-1,k=Math.max(2,Math.round(gw*.03)),first=[],last=[];for(let x=0;x<gw;x++){let a=0;while(a<gh&&!sky.region[a*gw+x])a++;let b=a;while(b<gh&&sky.region[b*gw+x])b++;first.push(a);last.push(b)}
    let dayScore=1e9,duskScore=-1e9;for(let x=k;x<gw-k;x++){let a=0,b=gh;for(let j=x-k;j<=x+k;j++){a=Math.max(a,first[j]);b=Math.min(b,last[j])}if(b-a<gh*.08)continue; // open over the whole width of a sun
      const off=Math.abs(x/gw-.5-.43*side),s1=a/gh*1.5+off,s2=b/gh-.6*Math.abs(x/gw-.5-.33*side);
      if(a<gh*.25&&s1<dayScore){dayScore=s1;day={x:(x+.5)/gw*w/u,y:a<2?-.05:(a+.05*gh)/gh*h/u,r:.02}}
      if(s2>duskScore){duskScore=s2;dusk={x:(x+.5)/gw*w/u,y:Math.max(.02,(b-.05*gh)/gh*h/u),r:.012}}}}
  return{fx:w/u,fy:h/u,sky,sun,day,dusk,glints,rays:new Map(),seed:sky?sky.plan.seed:1}}
// Where the sun is for a kind of sky (day, dusk); null when there is none to show.
const sunOf=(m,kind)=>kind==='night'||!m.sky?null:m.sun||(kind==='dusk'?m.dusk:m.day);
// Beams: the open sky smeared away from the sun, so that light spills over roofs and between trees; in streaks, and fainter with distance.
function raysOf(m,kind){if(m.rays.has(kind))return m.rays.get(kind);const s=sunOf(m,kind);let R=null;
  if(s){const g=m.sky,w=g.w,h=g.h,L=Math.max(w,h),M=boxMean(Float32Array.from(g.region),w,h,1),sx=s.x*L,sy=s.y*L,K=36,o=new Float32Array(w*h);
    for(let y=0,i=0;y<h;y++)for(let x=0;x<w;x++,i++){const dx=sx-x,dy=sy-y,D=Math.hypot(dx,dy)+1e-6,t=Math.min(1,.8*L/D)/K;let a=0,ws=0,wt=1;
      for(let k=1;k<=K;k++){a+=M[Math.max(0,Math.min(h-1,Math.round(y+dy*t*k)))*w+Math.max(0,Math.min(w-1,Math.round(x+dx*t*k)))]*wt;ws+=wt;wt*=.955}
      o[i]=(a/ws)**1.5*(.55+.45*ease(.3,.7,paperAt(dx/D*7+40+m.seed,dy/D*7+40)))/(1+(D/L/.5)**2)}
    R={w,h,v:boxMean(o,w,h,1)}}
  m.rays.set(kind,R);return R}
// Round patches of colour that a lens throws across the picture, on the line from the sun through the middle: [how far along, size, colour, strength].
const GHOSTS=[[.42,.016,[190,255,210],.16],[.68,.034,[255,200,150],.09],[.95,.011,[170,210,255],.2],[1.3,.052,[255,170,200],.07],[1.62,.024,[180,255,235],.12],[1.95,.075,[200,190,255],.05]];
// d: RGBA of cols x rows pixels from (left, top) of the W x H picture (W and H need not be whole numbers).
// m: from lightModel(), amount: 0..100, kind: day, dusk or night (at night there is no sun, only glints).
function applyLight(d,W,H,left,top,cols,rows,m,amount,kind){if(!amount||!m)return;const k=amount/100,u=Math.max(W,H),s=sunOf(m,kind),R=s&&raysOf(m,kind),C=kind==='dusk'?[1,.75,.47]:[1,.96,.85];
  const add=(i,c,a)=>{d[i]+=(255-d[i])*c[0]*a;d[i+1]+=(255-d[i+1])*c[1]*a;d[i+2]+=(255-d[i+2])*c[2]*a}; // light is added the way light adds: it brightens, never past white
  if(s){const sx=s.x*u-left,sy=s.y*u-top,core=(.045+s.r*1.5)*u,reach=(3.2*core)**2,{w,h,v}=R,turn=m.seed*.7;
    for(let y=0,i=0;y<rows;y++){const gy=Math.max(0,Math.min(h-1,(top+y+.5)*h/H-.5)),y0=gy|0,y1=Math.min(h-1,y0+1),ty=gy-y0,dy=y-sy;
      for(let x=0;x<cols;x++,i+=4){const gx=Math.max(0,Math.min(w-1,(left+x+.5)*w/W-.5)),x0=gx|0,x1=Math.min(w-1,x0+1),tx=gx-x0,dx=x-sx,D2=dx*dx+dy*dy;
        let a=((v[y0*w+x0]*(1-tx)+v[y0*w+x1]*tx)*(1-ty)+(v[y1*w+x0]*(1-tx)+v[y1*w+x1]*tx)*ty)*.75;
        if(D2<reach){const q=Math.exp(-D2/(core*core));a+=q*1.1+q**.3*.5*Math.abs(Math.cos(3*Math.atan2(dy,dx)+turn))**60} // the glare of the sun itself, with six thin points
        if(a>.004)add(i,C,Math.min(1,a*k))}}
    const cx=m.fx/2*u-left,cy=m.fy/2*u-top;for(const[t,size,c,strength]of GHOSTS){const X=sx+(cx-sx)*t,Y=sy+(cy-sy)*t,r=size*u,x0=Math.max(0,Math.floor(X-r)),x1=Math.min(cols-1,Math.ceil(X+r)),y0=Math.max(0,Math.floor(Y-r)),y1=Math.min(rows-1,Math.ceil(Y+r)),col=c.map(z=>z/255);
      for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){const q=Math.hypot(x-X,y-Y)/r;if(q<1)add((y*cols+x)*4,col,strength*k*ease(1,.86,q)*(.5+.5*q*q))}}}
  for(const g of m.glints){const X=g.x*u-left,Y=g.y*u-top,L=(.012+.026*g.s)*u,th=Math.max(.6,L*.045),x0=Math.max(0,Math.floor(X-L)),x1=Math.min(cols-1,Math.ceil(X+L)),y0=Math.max(0,Math.floor(Y-L)),y1=Math.min(rows-1,Math.ceil(Y+L)),near=th*3.2,c=[1,.99,.94];
    for(let y=y0;y<=y1;y++){const ay=Math.abs(y-Y);for(let x=x0;x<=x1;x++){const ax=Math.abs(x-X);if(ax>near&&ay>near)continue;
        const v=Math.max((1-ax/L)**2*Math.exp(-((ay/th)**2)),(1-ay/L)**2*Math.exp(-((ax/th)**2)))+.9*Math.exp(-(ax*ax+ay*ay)/(th*th*5));if(v>.01)add((y*cols+x)*4,c,Math.min(1,v*g.s*k*1.5))}}}}

// ---- Lit windows at night ----
// A window in a daytime photo is a small dark patch on something lighter, and there are several alike near each other (a house front).
// Such patches are found on the small copy of the photo; most of them are lit, in warm light or in white.
// It is a guess: a dark sign or a doorway among windows is lit too, and windows that mirror the sky are missed.
function lampModel(px,sky){const{width:w,height:h,data:d}=px,n=w*h,u=Math.max(w,h),q=u/1200,R=r=>Math.max(1,Math.round(r*q)),Y=mapOf(n,i=>.299*d[i*4]+.587*d[i*4+1]+.114*d[i*4+2]),near=boxMean(Y,w,h,R(1)),far=boxMean(boxMean(Y,w,h,R(24)),w,h,R(24));
  const dark=mapOf(n,i=>{const j=i*4,g=d[j+1];return far[i]-near[i]>18&&far[i]>75&&!(g>d[j]+6&&g>d[j+2]+6)&&!(sky&&sky.region[Math.min(sky.h-1,(i/w|0)/h*sky.h|0)*sky.w+Math.min(sky.w-1,i%w/w*sky.w|0)])?1:0}); // darker than what is around it, on something light; not leaves, not the sky
  // house fronts are made of straight lines that run one way; leaves, twigs and rock run every way
  const gx=mapOf(n,i=>i%w&&i%w<w-1?Y[i+1]-Y[i-1]:0),gy=mapOf(n,i=>i>=w&&i<n-w?Y[i+w]-Y[i-w]:0),xx=boxMean(mapOf(n,i=>gx[i]*gx[i]),w,h,R(5)),yy=boxMean(mapOf(n,i=>gy[i]*gy[i]),w,h,R(5)),xy=boxMean(mapOf(n,i=>gx[i]*gy[i]),w,h,R(5)),straight=boxMean(mapOf(n,i=>Math.hypot(xx[i]-yy[i],2*xy[i])/(xx[i]+yy[i]+60)),w,h,R(6));
  const solid=boxMean(dark,w,h,R(2)),lab=new Int32Array(n),found=[];let seed=sky?sky.plan.seed*131+7:977;const rnd=()=>(seed=seed*16807%2147483647)/2147483647; // thin lines (wires, twigs, railings) are not solid enough to count
  for(let i=0;i<n;i++)if(dark[i]&&solid[i]>.55&&!lab[i]){const k=found.length+1,st=[i],all=[];lab[i]=k;let x0=w,x1=0,y0=h,y1=0,sr=0,sg=0,sb=0;
    while(st.length){const j=st.pop(),x=j%w,y=j/w|0;all.push(j);sr+=d[j*4];sg+=d[j*4+1];sb+=d[j*4+2];if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;for(const t of[j-w,j+w,x?j-1:-1,x<w-1?j+1:-1])if(t>=0&&t<n&&dark[t]&&solid[t]>.55&&!lab[t]){lab[t]=k;st.push(t)}}
    // a pane may have a light spot in it (a reflection, a curtain): each row is taken from its first dark point to its last
    const bw=x1-x0+1,bh=y1-y0+1,lo=new Int32Array(bh).fill(w),hi=new Int32Array(bh).fill(-1);for(const j of all){const x=j%w,y=(j/w|0)-y0;if(x<lo[y])lo[y]=x;if(x>hi[y])hi[y]=x}let a=0;for(let y=0;y<bh;y++)a+=hi[y]-lo[y]+1;
    const cx=(x0+x1)>>1,cy=(y0+y1)>>1,edge=(straight[cy*w+x0]+straight[cy*w+x1]+straight[y0*w+cx]+straight[y1*w+cx])/4,M=Math.max(sr,sg,sb,1),vivid=1-Math.min(sr,sg,sb)/M>.5&&!(sb>=sg&&sb>=sr); // glass is dark and grey or blue, not a strong red or yellow
    found.push({a,x:cx,y:cy,y0,bw,bh,lo,hi,ok:a>=40*q*q&&a<=6000*q*q&&bw<bh*3.2&&bh<bw*3.2&&a>bw*bh*.62&&cy<h*.88&&edge>.46&&!vivid,lit:false})} // the size and the squarish, filled shape of a window, among straight lines; nothing at the very bottom, where people and cars are
  const good=sky?found.filter(f=>f.ok):[];for(const f of good){let col=0,row=0;let twin=false;for(const g of good)if(g!==f&&Math.hypot(g.x-f.x,g.y-f.y)<.36*u&&g.a>f.a*.45&&g.a<f.a*2.2){const dx=Math.abs(g.x-f.x)/f.bw,dy=Math.abs(g.y-f.y)/f.bh;if(dx<.45)col++;if(dy<.45)row++;if((dx<.3||dy<.3)&&Math.abs(g.bw-f.bw)<f.bw*.25&&Math.abs(g.bh-f.bh)<f.bh*.25)twin=true}f.lit=(col>=2||row>=2||col&&row||twin)&&rnd()<.75; // windows stand above or beside others of their size, or have a twin in line with them; without any sky in the picture it is not a view of houses
    f.c=rnd()<.78?[255,206+30*rnd(),120+40*rnd()]:[236,240,255];f.v=.7+.3*rnd()}
  const A=new Float32Array(n),C=[0,1,2].map(()=>new Float32Array(n));let count=0;
  for(const f of found)if(f.lit){count++;for(let y=0;y<f.bh;y++)for(let x=f.lo[y],i=(f.y0+y)*w+x;x<=f.hi[y];x++,i++){const v=f.v*(1.04-.16*y/f.bh)*(.86+.14*paperAt(x/(7*q)+f.x,(f.y0+y)/(7*q)));A[i]=Math.min(1,v);for(let c=0;c<3;c++)C[c][i]=f.c[c]*Math.min(1,v)}} // brighter towards the top, and not quite even: a room, not a sticker
  const layer=new Uint8ClampedArray(n*4),sa=boxMean(A,w,h,R(1)),sc=C.map(c=>boxMean(c,w,h,R(1))),halo=count?boxMean(boxMean(A,w,h,R(8)),w,h,R(8)):A;
  for(let i=0;i<n;i++){const g=Math.min(.5,halo[i]*.9)*(1-sa[i]);layer[i*4]=sc[0][i]+255*g;layer[i*4+1]=sc[1][i]+196*g;layer[i*4+2]=sc[2][i]+120*g;layer[i*4+3]=(sa[i]+g)*255} // soft at the edges, with a warm glow on the wall around
  // Street lamps: a small solid thing that stands in the sky on a thin pole or arm. A lamp that is seen in front of a house is not found.
  const posts=[];if(sky){const{w:gw,h:gh,region}=sky,N=gw*gh,t=Math.max(2,Math.round(gw*.011)),lim=Math.min(gh,Math.round((sky.bottom+.02)*gh)),full=mapOf(N,i=>i>=gw*lim||!region[i]?1:0);
    // what is too narrow for a square of 2t+1 to fit in is thin (poles, arms, wires); the rest is thick (houses, and the heads of lamps)
    const worn=boxMean(full,gw,gh,t),core=mapOf(N,i=>worn[i]>.999?1:0),grown=boxMean(core,gw,gh,t),thick=mapOf(N,i=>grown[i]>0&&full[i]?1:0),seen=new Uint8Array(N);
    for(let i=0;i<gw*lim;i++)if(thick[i]&&!seen[i]){const st=[i],all=[];seen[i]=1;let x0=gw,x1=0,y0=gh,y1=0,sx=0,sy=0;
      while(st.length){const j=st.pop(),x=j%gw,y=j/gw|0;all.push(j);sx+=x;sy+=y;if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;for(const o of[j-gw,j+gw,x?j-1:-1,x<gw-1?j+1:-1])if(o>=0&&o<N&&thick[o]&&!seen[o]){seen[o]=1;st.push(o)}}
      const a=all.length,bw=x1-x0+1,bh=y1-y0+1;if(y1>=lim-1||!x0||!y0||x1>=gw-1||a<5||a>N*.006||bw>bh*4||bh>bw*4||a<bw*bh*.5)continue; // not the ground, not cut off by the frame, small and compact
      let arm=0;for(const j of all)for(const o of[j-gw,j+gw,j-1,j+1])if(o>=0&&o<N&&full[o]&&!thick[o])arm++;if(arm>=2)posts.push({x:(sx/a+.5)/gw*w/u,y:(sy/a+.5+bh*.2)/gh*h/u,a})} // it hangs on something thin; the light is a little below the middle of the head
    posts.sort((p,q)=>q.a-p.a);for(let i=posts.length-1;i>0;i--)if(posts.slice(0,i).some(p=>Math.hypot(p.x-posts[i].x,p.y-posts[i].y)<.14))posts.splice(i,1);posts.length=Math.min(posts.length,5)} // one light to a lamp: an ornament on the same pole is not a second one
  return{w,h,layer,count,posts}}
// Puts the lit windows and street lamps on a darkened picture; d as in applyLight, amount: 0..100.
function applyLamps(d,W,H,left,top,cols,rows,m,amount){if(!amount||!m||!m.count&&!m.posts.length)return;const k=amount/100,{w,h,layer:L}=m,u=Math.max(W,H);
  if(m.count)
  for(let y=0,i=0;y<rows;y++){const gy=Math.max(0,Math.min(h-1,(top+y+.5)*h/H-.5)),y0=gy|0,y1=Math.min(h-1,y0+1),ty=gy-y0;
    for(let x=0;x<cols;x++,i+=4){const gx=Math.max(0,Math.min(w-1,(left+x+.5)*w/W-.5)),x0=gx|0,x1=Math.min(w-1,x0+1),tx=gx-x0,a=(y0*w+x0)*4,b=(y0*w+x1)*4,c=(y1*w+x0)*4,e=(y1*w+x1)*4,wa=(1-tx)*(1-ty),wb=tx*(1-ty),wc=(1-tx)*ty,we=tx*ty,al=(L[a+3]*wa+L[b+3]*wb+L[c+3]*wc+L[e+3]*we)/255;if(al<.004)continue;
      for(let j=0;j<3;j++)d[i+j]+=(L[a+j]*wa+L[b+j]*wb+L[c+j]*wc+L[e+j]*we-d[i+j]*al)*k}}
  for(const p of m.posts){const X=p.x*u-left,Y=p.y*u-top,R=.04*u,F=R*1.7,th=Math.max(.7,F*.03),x0=Math.max(0,Math.floor(X-F)),x1=Math.min(cols-1,Math.ceil(X+F)),y0=Math.max(0,Math.floor(Y-F)),y1=Math.min(rows-1,Math.ceil(Y+F)); // a bright point, a soft ring of light around it and four thin rays
    for(let y=y0;y<=y1;y++){const ay=Math.abs(y-Y);for(let x=x0;x<=x1;x++){const ax=Math.abs(x-X),q=(ax*ax+ay*ay)/(R*R),v=Math.min(1,(.5*Math.exp(-q*2.2)+Math.exp(-q*40)+.8*Math.max(ax<F?(1-ax/F)**2*Math.exp(-((ay/th)**2)):0,ay<F?(1-ay/F)**2*Math.exp(-((ax/th)**2)):0))*k);
        if(v>.004){const i=(y*cols+x)*4;d[i]+=(255-d[i])*v;d[i+1]+=(255-d[i+1])*.93*v;d[i+2]+=(255-d[i+2])*.74*v}}}}}

// ---- Falling snow ----
// Flakes at three distances: many small sharp ones far away, fewer and softer ones nearer, a few large blurred ones close to the lens.
// The same flakes come back for the same photo (seed), so the preview, the zoomed view and the saved file agree. More snow shows more of the list.
const flakeLists=new Map();
function flakesOf(seed){if(!flakeLists.has(seed)){let r=seed*69621%2147483646+1;const rnd=()=>(r=r*16807%2147483647)/2147483647,list=[];
    for(let i=0;i<1300;i++){const t=rnd(),near=t>.97,mid=!near&&t>.76;list.push([rnd(),rnd(),near?.006+.008*rnd():mid?.0024+.0024*rnd():.0011+.0012*rnd(),near?.14+.14*rnd():mid?.34+.26*rnd():.5+.4*rnd(),near?1.5:mid?1.25:1,near?.8:mid?1.4:2.4])} // x, y, size, strength, stretch along the fall, how sharp the edge is
    flakeLists.clear();flakeLists.set(seed,list)}
  return flakeLists.get(seed)}
function applySnow(d,W,H,left,top,cols,rows,amount,seed){if(!amount)return;const u=Math.max(W,H),list=flakesOf(seed),count=Math.round(list.length*Math.min(1,amount/100)),sn=.24,cs=.97; // flakes fall a little slanted
  for(let j=0;j<count;j++){const[fx,fy,size,strength,stretch,sharp]=list[j],X=fx*u-left,Y=fy*u-top,r=Math.max(.7,size*u),R=r*stretch;if(X<-R||Y<-R||X>cols+R||Y>rows+R)continue;
    const x0=Math.max(0,Math.floor(X-R)),x1=Math.min(cols-1,Math.ceil(X+R)),y0=Math.max(0,Math.floor(Y-R)),y1=Math.min(rows-1,Math.ceil(Y+R));
    for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){const dx=x-X,dy=y-Y,a=(dx*cs-dy*sn)/r,b=(dx*sn+dy*cs)/R,q=a*a+b*b;if(q>=1)continue;
      const v=strength*Math.min(1,(1-q)*sharp),i=(y*cols+x)*4;d[i]+=(246-d[i])*v;d[i+1]+=(249-d[i+1])*v;d[i+2]+=(255-d[i+2])*v}}}
