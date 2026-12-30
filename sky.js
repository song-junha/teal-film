// Painted sky: finds the sky of a photo, deepens it into a clean gradient and paints heaped summer clouds behind everything else.
// Clouds that are already in the photo are kept and repainted; an empty or grey sky gets new ones.
const SKIES={ // colours before the look is applied: top, middle and horizon of the sky; cloud from deep shade to light
  day:{sky:[[48,112,208],[92,166,236],[200,232,247]],cloud:[[128,154,210],[176,198,238],[226,237,251],[253,253,249]],haze:[206,232,246]},
  dusk:{sky:[[58,66,140],[168,120,170],[255,196,140]],cloud:[[104,88,150],[186,124,160],[250,182,146],[255,234,196]],haze:[255,204,156]},
  night:{sky:[[5,9,32],[14,28,74],[48,70,126]],cloud:[[14,20,48],[30,42,84],[64,82,134],[140,160,204]],haze:[56,80,136]}};
// Gentler colours for the painted style: a lighter sky and clouds with less shade.
const softSky=C=>({sky:C.sky.map(c=>c.map(v=>v+(255-v)*.16)),cloud:C.cloud.map(c=>c.map((v,j)=>v+(C.cloud[3][j]-v)*.3)),haze:C.haze});
const ramp=(stops,t)=>{t=cl(t)*(stops.length-1);const i=Math.min(stops.length-2,t|0),f=t-i;return[0,1,2].map(j=>stops[i][j]+(stops[i+1][j]-stops[i][j])*f)};
function noise(seed){const P=new Float32Array(65536);let r=seed*7919%2147483646+1;for(let i=0;i<P.length;i++)P[i]=(r=r*16807%2147483647)/2147483647;const at=(x,y)=>P[((y&255)<<8)|(x&255)];
  const one=(x,y)=>{const a=Math.floor(x),b=Math.floor(y),u=ease(0,1,x-a),v=ease(0,1,y-b);return(at(a,b)*(1-u)+at(a+1,b)*u)*(1-v)+(at(a,b+1)*(1-u)+at(a+1,b+1)*u)*v};
  return(x,y,n=4)=>{let s=0,k=.5;for(let i=0;i<n;i++){s+=one(x,y)*k;x=x*2.03+17;y=y*2.03+31;k/=2}return s/(1-Math.pow(.5,n))}}

// ---- Where is the sky? ----
// Grows down from the top edge over pixels that fit the colour of the sky at their height, then keeps clouds that touch it.
function findSky(px){const W=px.width,H=px.height,k=Math.min(1,360/Math.max(W,H)),w=Math.max(8,Math.round(W*k)),h=Math.max(8,Math.round(H*k)),n=w*h,c=[0,1,2].map(()=>new Float32Array(n)),cnt=new Float32Array(n);
  for(let y=0,i=0;y<H;y++)for(let x=0;x<W;x++,i+=4){const j=Math.min(h-1,y*k|0)*w+Math.min(w-1,x*k|0);c[0][j]+=px.data[i];c[1][j]+=px.data[i+1];c[2][j]+=px.data[i+2];cnt[j]++}
  for(const a of c)for(let i=0;i<n;i++)a[i]/=cnt[i];// fine texture tells walls and leaves from clouds
  const G=mapOf(W*H,i=>.299*px.data[i*4]+.587*px.data[i*4+1]+.114*px.data[i*4+2]),B=boxMean(G,W,H,1),raw=new Float32Array(n);for(let y=0,i=0;y<H;y++)for(let x=0;x<W;x++,i++)raw[Math.min(h-1,y*k|0)*w+Math.min(w-1,x*k|0)]+=Math.abs(G[i]-B[i]);const rough=boxMean(mapOf(n,i=>raw[i]/cnt[i]),w,h,2);
  const Y=bright(c),m=boxMean(Y,w,h,1),v=boxMean(mapOf(n,i=>(Y[i]-m[i])**2),w,h,2);
  const like=i=>{const r=c[0][i],g=c[1][i],b=c[2][i],M=Math.max(r,g,b),s=M?1-Math.min(r,g,b)/M:0;return v[i]<40&&M>70&&(b>=r+12&&b>=g+8&&M>95||s<.16&&M>140||r>b&&M>150&&g>b*.6&&rough[i]<1.3&&v[i]<12)};
  const grow=(ok,jump=999)=>{const seen=new Uint8Array(n),q=[];for(let x=0;x<w;x++)for(let y=0;y<2;y++){const i=y*w+x;if(ok(i,y)&&!seen[i]){seen[i]=1;q.push(i)}}
    while(q.length){const i=q.pop(),x=i%w,y=i/w|0;for(const[a,b]of[[x-1,y],[x+1,y],[x,y-1],[x,y+1]])if(a>=0&&a<w&&b>=0&&b<h){const j=b*w+a;if(!seen[j]&&ok(j,b)&&Math.abs(Y[i]-Y[j])<jump){seen[j]=1;q.push(j)}}}return seen};
  const first=[];for(let i=0;i<w*Math.max(2,h*.04|0);i++)if(like(i))first.push(i);if(first.length<w*.12)return null;
  const mid=a=>{const t=first.map(i=>a[i]).sort((x,y)=>x-y);return t[t.length>>1]},base=c.map(mid);let fit=()=>base;const far=(i,y)=>{const f=fit(y);return Math.hypot(c[0][i]-f[0],c[1][i]-f[1],c[2][i]-f[2])};
  let R=grow((i,y)=>like(i)&&far(i,y)<46);
  for(let pass=0;pass<2;pass++){const co=c.map(a=>{let s=[0,0,0,0,0],t=[0,0,0];for(let i=0;i<n;i++)if(R[i]){const y=(i/w|0)/h,z=a[i];let p=1;for(let j=0;j<5;j++){s[j]+=p;if(j<3)t[j]+=p*z;p*=y}}
      s[2]+=1e-3*s[0];s[4]+=1e-3*s[0];const M=[[s[0],s[1],s[2],t[0]],[s[1],s[2],s[3],t[1]],[s[2],s[3],s[4],t[2]]];for(let i=0;i<3;i++)for(let j=0;j<3;j++)if(i!==j){const f=M[j][i]/M[i][i];for(let l=i;l<4;l++)M[j][l]-=f*M[i][l]}return M.map((r,i)=>r[3]/r[i])});
    let deep=0;for(let i=0;i<n;i++)if(R[i])deep=Math.max(deep,(i/w|0)/h);fit=(y=>co.map(p=>{const t=Math.min(y/h,deep+.03);return p[0]+p[1]*t+p[2]*t*t}));fit.co=co;fit.deep=deep;R=grow((i,y)=>v[i]<90&&far(i,y)<34)}
  const blue=R.reduce((s,r)=>s+r,0),white=(i,y)=>{const f=fit(y),M=Math.max(c[0][i],c[1][i],c[2][i]),s=1-Math.min(c[0][i],c[1][i],c[2][i])/M,fm=Math.max(...f),fs=1-Math.min(...f)/fm;return rough[i]<2.6&&v[i]<160&&s<fs-.06&&Y[i]>.299*f[0]+.587*f[1]+.114*f[2]-34&&c[2][i]>=c[0][i]-14};
  const withClouds=grow((i,y)=>R[i]||white(i,y),48);
  // A white heap that reaches well below the lowest blue stands on the ground: snow-covered trees, a wall. Clouds end where the sky ends.
  {const lab=new Int32Array(n),low=[0];for(let i=0;i<n;i++)if(withClouds[i]&&!R[i]&&!lab[i]){const k=low.length,q=[i];let m=0;lab[i]=k;while(q.length){const j=q.pop(),x=j%w,y=j/w|0;if(y>m)m=y;for(const[a,b]of[[x-1,y],[x+1,y],[x,y-1],[x,y+1]])if(a>=0&&a<w&&b>=0&&b<h){const t=b*w+a;if(withClouds[t]&&!R[t]&&!lab[t]){lab[t]=k;q.push(t)}}}low.push(m/h)}
    for(let i=0;i<n;i++)if(lab[i]&&low[lab[i]]>fit.deep+.05)withClouds[i]=0}
  // Snow or water can match the sky: nothing below the lowest point where the sky meets something else counts as sky.
  // A blue sky may be a small part of the top edge. A grey or warm one is easy to mix up with a wall or a blurred background, so it must fill most of that edge.
  let edge=0;for(let x=0;x<w;x++)edge+=withClouds[x+w]?1:0;if(edge<w*(base[2]>=base[0]+12&&base[2]>=base[1]+8?.25:.7))return null;const ends=[];for(let x=0;x<w;x++){let y=0,last=0,gap=0;for(;y<h&&gap<h*.03;y++)if(withClouds[y*w+x]){last=y;gap=0}else gap++;if(last>h*.05&&last<h*.94)ends.push(last/h)}
  ends.sort((a,b)=>a-b);const limit=ends.length>w*.12?ends[ends.length*.92|0]+.015:.55;let bottom=0;withClouds.forEach((r,i)=>{if((i/w|0)/h>limit)withClouds[i]=0;else if(r)bottom=Math.max(bottom,(i/w|0)/h)});const area=withClouds.reduce((s,r)=>s+r,0);if(area<n*.04)return null;
  return{w,h,region:withClouds,clouds:1-blue/area,bottom,deep:fit.deep,fit:t=>fit(t*h)}}

// ---- Clouds ----
// A cloud is a heap of balls, small ones sitting on big ones. The nearest ball at each spot gives a surface that light can fall on.
// round: fewer, larger bumps on top only, for the big soft clouds of hand-painted skies.
function heap(rand,cx,base,width,height,lean,round){const out=[],add=(x,y,r,z,l)=>{out.push([x,y,r,z]);if(l===(round?1:2))return;const n=round?5:l?6:9;
    for(let i=0;i<n;i++){const a=-Math.PI*(round?.08+.84*(i+rand())/n:-.12+1.24*(i+rand())/n),q=r*(round?.48+.2*rand():l?.3+.2*rand():.4+.22*rand()),d=r*(round?.62:l?.8:.74)+q*.12;add(x+Math.cos(a)*d,y+Math.sin(a)*d*.95,q,z+r*(.05+.3*rand()),l+1)}};
  let y=base,wob=1;while(true){const t=(base-y)/height,half=width/2*((1-t)**.7*.88+.12)*wob,r=Math.max(width*(round?.13:.085),Math.min(half*(round?.72:.62),height*(round?.42:.26)))*(.85+.3*rand());if(y-r*1.35<base-height&&t>0)break;
    const n=Math.max(1,Math.round(half*(round?1.4:1.7)/r));for(let i=0;i<n;i++){const u=n===1?0:i/(n-1)*2-1;add(cx+u*Math.max(0,half-r)+lean*t*width+(rand()-.5)*r*.5,y+(rand()-.5)*r*(round?.2:.5)+Math.abs(u)*r*(round?.1:.35),r*(1-.22*Math.abs(u)),-Math.abs(u)*r*.7-t*r*.4,0)}
    y-=r*.72;wob=.78+.44*rand()}
  return out}
// Paints the clouds for a sky; w and h in pixels. Returns premultiplied colour and cover.
// opt.soft: smooth shading, opt.stars: a night sky, opt.own: the photo has its own clouds, so none are added
function paintClouds(plan,w,h,u,colors,opt){const n=w*h,Z=new Float32Array(n),NX=new Float32Array(n),NY=new Float32Array(n),NZ=new Float32Array(n),A=new Float32Array(n),R=f=>Math.max(1,Math.round(u*f)),nz=noise(plan.seed+5),dx=new Float32Array(n),dy=new Float32Array(n);
  const edge=opt.soft?.012:.026,wave=opt.soft?16:34;for(let y=0,i=0;y<h;y++)for(let x=0;x<w;x++,i++){const a=x/u*wave,b=y/u*wave;dx[i]=(nz(a,b,5)-.5)*edge*u;dy[i]=(nz(a+90,b+40,5)-.5)*edge*u} // uneven, hand-drawn edges
  const out=new Float32Array(n*4),[lx,ly,lz]=plan.light;
  if(opt.stars){let s=plan.seed*9301+7;const rnd=()=>(s=s*16807%2147483647)/2147483647,q=u/1200,fade=y=>1-ease(plan.floor*.5,plan.floor*1.05,y/u); // stars go in first, so clouds cover them; they thin out towards the skyline
    // the Milky Way: a band across the sky with a faint glow and many more stars
    const turn=.35+.5*rnd(),bx=Math.cos(turn),by=Math.sin(turn),mx=w/u*(.3+.4*rnd()),my=plan.floor*.4,milky=(x,y)=>{const t=((x/u-mx)*by-(y/u-my)*bx)/.085;return Math.exp(-t*t)*(.45+.55*nz(x/u*7,y/u*7,4))};
    for(let y=0,i=0;y<h;y++){const f=fade(y);for(let x=0;x<w;x++,i+=4){const b=milky(x,y)*f;out[i]+=34*b;out[i+1]+=40*b;out[i+2]+=66*b}}
    for(let k=Math.round(n/260);k>0;k--){const x=rnd()*w,y=rnd()*h,big=rnd()<.05;if(rnd()>.3+.7*milky(x,y))continue; // small ones are large enough to be seen on a phone; a few big ones have four points
      const r=(big?1.5+1.3*rnd():.55+.55*rnd())*q,v=(big?150+105*rnd():50+190*rnd()**2.2)*fade(y),c=rnd(),tint=c<.2?[1,.86,.7]:c<.55?[.82,.9,1]:[1,1,1],reach=Math.ceil(big?r*3.2:r+1);
      for(let Y=Math.max(0,Math.floor(y-reach));Y<=Math.min(h-1,y+reach);Y++)for(let X=Math.max(0,Math.floor(x-reach));X<=Math.min(w-1,x+reach);X++){const dx=Math.abs(X+.5-x),dy=Math.abs(Y+.5-y),a=cl(r+.5-Math.hypot(dx,dy))+(big?.5*Math.max(cl(1-dx/(r*3.2))**2*cl(1.2-dy),cl(1-dy/(r*3.2))**2*cl(1.2-dx)):0);
        if(a>0){const j=(Y*w+X)*4;out[j]+=v*a*tint[0];out[j+1]+=v*a*tint[1];out[j+2]+=v*a*tint[2]}}}}
  for(const cloud of opt.own?[]:plan.clouds){Z.fill(-1e9);A.fill(0);const soft=Math.max(1,u/800);
    for(const[X,Y,q,D]of cloud.balls){const cx=X*u,cy=Y*u,r=q*u,z0=D*u,p=r+.015*u+2,x0=Math.max(0,cx-p|0),x1=Math.min(w-1,cx+p|0),y0=Math.max(0,cy-p|0),y1=Math.min(h-1,cy+p|0);
      for(let y=y0;y<=y1;y++)for(let x=x0,i=y*w+x0;x<=x1;x++,i++){const a=x+dx[i]-cx,b=y+dy[i]-cy,d=r*r-a*a-b*b;if(d<=0)continue;const s=Math.sqrt(d),z=z0+s,e=Math.min(1,(r-Math.sqrt(a*a+b*b))/soft);if(e>A[i])A[i]=e;if(z>Z[i]){Z[i]=z;NX[i]=a/r;NY[i]=b/r;NZ[i]=s/r}}}
    // light falls on three scales: the whole heap, its lobes and the single puffs
    const base=cloud.base*u,tall=cloud.height*u,depth=-.03*u,F=mapOf(n,i=>A[i]?Z[i]:depth),blur=(M,f)=>boxMean(boxMean(M,w,h,R(f)),w,h,R(f)),big=blur(F,cloud.height*.075),mid=blur(F,cloud.height*.022);
    const lit=(M,i,x,y,g)=>{const a=(M[x<w-1?i+1:i]-M[x?i-1:i])*g,b=(M[y<h-1?i+w:i]-M[y?i-w:i])*g,l=1/Math.sqrt(a*a+b*b+1);return(-a*lx-b*ly+lz)*l},K=new Float32Array(n);
    for(let y=0,i=0;y<h;y++)for(let x=0;x<w;x++,i++)if(A[i])K[i]=.4*lit(big,i,x,y,1.5)+.34*lit(mid,i,x,y,.8)+.26*(NX[i]*lx+NY[i]*ly+NZ[i]*lz)+Math.max(-.2,Math.min(.1,(F[i]-mid[i])/(.05*u)));
    const S=boxMean(K,w,h,R(.0018)),cover=boxMean(A,w,h,R(.0018));
    for(let y=0,i=0;y<h;y++)for(let x=0;x<w;x++,i++){if(!A[i])continue;const up=cl((base-y)/tall),t=S[i]/Math.max(.25,cover[i])+up*.24-.1+(nz(x/u*60,y/u*60,3)-.5)*.16-(opt.soft?.3*(1-up)**3:0); // soft clouds are darker along their flat base
      const q=opt.soft?.45*ease(-.12,.36,t)+.55*ease(.3,.88,t):.28*ease(-.02,.12,t)+.3*ease(.26,.38,t)+.2*ease(.48,.58,t)+.22*ease(.7,.86,t),c=ramp(colors.cloud,q),haze=cl((1-up)**2.2*.75*cloud.far+.1*cloud.far),a=A[i]*(opt.soft&&!cloud.low?ease(0,.06,up+(nz(x/u*9,7,3)-.5)*.05):ease(0,.24,up+(nz(x/u*12,y/u*34,4)-.5)*.3))*cloud.alpha,b=1-a,j=i*4;
      for(let k=0;k<3;k++)out[j+k]=out[j+k]*b+(c[k]+(colors.haze[k]-c[k])*haze)*a;out[j+3]=out[j+3]*b+a}}
  // thin high streaks
  if(!opt.own&&!opt.soft)for(let y=0,i=0;y<h;y++)for(let x=0;x<w;x++,i++){const X=x/u,Y=y/u,s=nz((X*1.6+Y*2.4)*2.2+plan.seed,(Y-X*.22)*22,5),a=ease(.56,.84,s)*.4*ease(0,.05,Y)*(1-ease(plan.floor*.3,plan.floor*.7,Y))*(1-out[i*4+3]),j=i*4,c=colors.cloud[2];if(a>0){for(let k=0;k<3;k++)out[j+k]+=c[k]*a;out[j+3]+=a}}
  return Uint8ClampedArray.from(out,(v,i)=>i%4===3?v*255:v)}
// Decides where clouds go. Detailed skies: one tall heap where the sky is widest, a low bank along the skyline, a few small ones.
// Round (hand-painted) skies: one wide heap and soft clouds with flat bases scattered over the sky, smaller towards the skyline.
function planClouds(s,W,H,seed,round){const u=Math.max(W,H),fx=W/u,fy=H/u;let r=seed*48271%2147483646+1;const rand=()=>(r=r*48271%2147483647)/2147483647,deep=[];
  for(let x=0;x<s.w;x++){let y=0,last=0,gap=0;for(;y<s.h&&gap<s.h*.05;y++)if(s.region[y*s.w+x]){last=y;gap=0}else gap++;deep.push(last/s.h*fy)}
  const sorted=[...deep].sort((a,b)=>a-b),floor=sorted[sorted.length*.8|0],open=x=>deep[Math.max(0,Math.min(s.w-1,Math.round(x/fx*(s.w-1))))];let bestX=fx*.35,best=-1;
  for(let t=.12;t<=.88;t+=.04){let m=0;for(let d=-.14;d<=.14;d+=.02)m+=open(fx*(t+d));m*=1-.35*Math.abs(Math.abs(t-.5)-.18);if(m>best){best=m;bestX=fx*t}}
  let left=0,right=0,nl=0,nr=0;for(let i=0;i<s.lum.length;i++)if(s.region[i]){if(i%s.w<s.w/2){left+=s.lum[i];nl++}else{right+=s.lum[i];nr++}}const side=(nl?left/nl:0)>(nr?right/nr:0)+2?-1:nl&&nr&&right/nr>left/nl+2?1:bestX>fx/2?-1:1;
  const v=[side*.62,-.68,.39],clouds=[],size=Math.min(1,floor/.42),put=(x,base,w,h,far,alpha,lean=0,low=true)=>clouds.push({balls:heap(rand,x,base,w,h,lean,round),base,height:h,far,alpha,low});
  if(round){for(const[tx,ty]of[[.62,.8],[.12,.7],[.9,.56]]){const k=1.15-.75*ty;put(fx*tx+(rand()-.5)*.06,floor*ty,(.2+.06*rand())*k*size,(.07+.02*rand())*k*size,.75,.96,0,false)} // far and small
    put(bestX,floor*1.03,Math.min(.66,fx*.8)*Math.max(.6,size),floor*(.5+.08*rand()),.4,1); // the big one, wider than tall
    for(const[tx,ty]of[[.2,.36],[.84,.26],[.5,.12]]){const k=1.15-.75*ty;put(fx*tx+(rand()-.5)*.08,floor*ty,(.22+.08*rand())*k*size,(.09+.03*rand())*k*size,.3,.97,0,false)}} // near and larger
  else{for(let x=-.05;x<fx+.1;x+=.13+.06*rand())put(x,floor*(1+.05*rand()),(.24+.14*rand())*size,(.1+.09*rand())*size,1,.96); // far bank
    put(bestX,floor*1.04,Math.min(.56,fx*.66)*Math.max(.6,size),floor*(.74+.1*rand()),.5,1,-side*.06); // the tall one
    put(bestX+side*fx*.42,floor*1.03,.3*size,floor*(.34+.12*rand()),.7,1);
    for(let i=0;i<2;i++){const y=floor*(.2+.24*i+.08*rand());put(fx*(i?.78:.2)+(rand()-.5)*.2,y,(.16+.08*rand())*size,.05*size,.35,.95)}}
  return{seed,clouds,light:v,floor}}
const seedOf=px=>1+(px.data[4001]*31+px.data[90001%px.data.length]*7+px.width)%97; // a number that stays the same for a photo: its clouds and snowflakes come out the same every time
// px: ImageData of the photo at up to 1200 px. Returns null when there is no sky worth painting.
// facts: from photoFacts(); a dim photo taken in daytime is indoors.
function skyModel(px,facts){if(facts&&facts.light!==null&&facts.light<7&&facts.sun>2)return null;const s=findSky(px);if(!s)return null;const n=s.w*s.h,k=Math.max(1,Math.round(s.w/70)),R=Float32Array.from(s.region);s.lum=new Float32Array(n);
  for(let i=0;i<n;i++){const x=Math.min(px.width-1,Math.round((i%s.w+.5)/s.w*px.width)),y=Math.min(px.height-1,Math.round(((i/s.w|0)+.5)/s.h*px.height)),j=(y*px.width+x)*4;s.lum[i]=.299*px.data[j]+.587*px.data[j+1]+.114*px.data[j+2]}
  const near=boxMean(R,s.w,s.h,k),inner=boxMean(R,s.w,s.h,1);s.gate=mapOf(n,i=>cl(near[i]*4));s.inner=mapOf(n,i=>ease(.55,.95,inner[i]));
  const L=[];for(let i=0;i<n;i++)if(s.region[i])L.push(s.lum[i]);L.sort((a,b)=>a-b);s.low=L[L.length*.1|0];s.high=Math.max(s.low+40,L[L.length*.97|0]);s.own=s.clouds>.14&&s.clouds<.8;s.grey=(f=>1-Math.min(...f)/Math.max(...f)<.17)(s.fit(s.deep*.4));
  {const f=s.fit(s.deep*.5);s.warm=f[0]>f[2]+12}{const seed=seedOf(px);s.plan=planClouds(s,px.width,px.height,seed,false);s.round=planClouds(s,px.width,px.height,seed,true)}s.layers=new Map();s.lw=px.width;s.lh=px.height;return s} // the clouds are painted once, at the size the sky was found at
// time: 1 day, 2 dusk, 3 night; 0 goes by the look and by whether the photo already has a sunset sky.
const skyKind=(look,s,time)=>['','day','dusk','night'][time]||(s&&s.warm||/황혼/.test(LOOKS[look].name)?'dusk':'day');
// Day for night: darker and bluer; the brightest spots stay, as lamps.
function dark(d,i,k){const r=d[i],g=d[i+1],b=d[i+2],l=(.299*r+.587*g+.114*b)/255,t=255*(l*l*.6+.025),lamp=ease(.86,1,l)*.85,m=1-lamp;
  d[i]+=(t*.6*m+r*lamp-r)*k;d[i+1]+=(t*.82*m+g*lamp-g)*k;d[i+2]+=((t*1.3+8)*m+b*lamp-b)*k}
// d: RGBA of `rows` lines that start at line `top` of the W x H picture, o: the same lines as they were in the photo;
// with left and cols, only `cols` columns from column `left`. W and H need not be whole numbers.
// s: from skyModel(), or null (then only night darkens the picture); kind: day, dusk or night; soft: the painted style
function applySky(d,o,W,H,top,rows,s,amount,kind,soft,left=0,cols=W){const night=kind==='night';if(!amount||!s&&!night)return;const k=amount/100,C=soft?softSky(SKIES[kind]):SKIES[kind],u=Math.max(W,H);let layer=null,lw=1,lh=1,cut=1,floor=1;
  if(s){const key=kind+(soft?' soft':'');lw=s.lw;lh=s.lh;cut=Math.min(lh,Math.ceil((s.bottom+.07)*lh));floor=s.plan.floor*u/H;
    if(!s.own||night){if(!s.layers.has(key)){s.layers.clear();s.layers.set(key,paintClouds(soft?s.round:s.plan,lw,cut,Math.max(lw,lh),C,{soft,stars:night,own:s.own}))}layer=s.layers.get(key)}}
  const pick=(M,w,h,x,y,n,j)=>{const a=Math.max(0,Math.min(w-1,x)),b=Math.max(0,Math.min(h-1,y)),x0=a|0,y0=b|0,x1=Math.min(w-1,x0+1),y1=Math.min(h-1,y0+1),t=a-x0,v=b-y0;return(M[(y0*w+x0)*n+j]*(1-t)+M[(y0*w+x1)*n+j]*t)*(1-v)+(M[(y1*w+x0)*n+j]*(1-t)+M[(y1*w+x1)*n+j]*t)*v};
  for(let y=0,i=0;y<rows;y++){const yy=(top+y+.5)/H,inSky=s&&yy<=s.bottom+.06;let f,sky,gy,ly,fM,fs;
    if(inSky){f=s.fit(yy);sky=ramp(C.sky,(yy/floor)**.9);gy=yy*s.h-.5;ly=yy*lh-.5;fM=Math.max(...f);fs=1-Math.min(...f)/fM}else if(!night){i+=cols*4;continue}
    for(let x=0;x<cols;x++,i+=4){let a=0,c;
      if(inSky){const xx=(left+x+.5)/W,gx=xx*s.w-.5,g=pick(s.gate,s.w,s.h,gx,gy,1,0);
        if(g>0){const r=o[i],e=o[i+1],b=o[i+2],far=Math.hypot(r-f[0],e-f[1],b-f[2]),inn=pick(s.inner,s.w,s.h,gx,gy,1,0),M=Math.max(r,e,b),sat=M?1-Math.min(r,e,b)/M:0;
          a=Math.max(g*(1-ease(26,62,far)),s.clouds>.05?inn*(1-ease(70,150,M<fM-20?far:0)):0);
          if(a>0){const lx=xx*lw-.5,L=j=>layer?pick(layer,lw,cut,lx,ly,4,j):0;
            if(s.own){const w=cl((fs-sat)/Math.max(.08,fs*.62))*ease(8,40,far),t=cl((.299*d[i]+.587*d[i+1]+.114*d[i+2]-s.low)/(s.high-s.low)),z=ramp(C.cloud,.08+.92*ease(.1,.97,t));c=[0,1,2].map(j=>sky[j]+(z[j]-sky[j])*w+L(j)*(1-w))} // the photo's own clouds, repainted
            else{const p=L(3)/255;c=[0,1,2].map(j=>sky[j]*(1-p)+L(j))}}}}
      if(night&&a<1)dark(d,i,k*(1-a));
      if(a>0){const m=a*k;d[i]+=(c[0]-d[i])*m;d[i+1]+=(c[1]-d[i+1])*m;d[i+2]+=(c[2]-d[i+2])*m}}}}
