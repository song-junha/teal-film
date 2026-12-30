// Drawn look: melts the texture of a photo into flat, brush-like areas with soft shading steps and thin outlines.
// The drawing is worked out once on a small copy and kept as a rule per spot (new = a x brightness + b),
// so the same drawing can be laid over the full-size photo strip by strip while its edges stay sharp.
function boxMean(src,w,h,r){const W=w+1,s=new Float64Array(W*(h+1)),o=new Float32Array(w*h);for(let y=0;y<h;y++){let t=0;for(let x=0;x<w;x++){t+=src[y*w+x];s[(y+1)*W+x+1]=s[y*W+x+1]+t}}
  for(let y=0;y<h;y++){const a=Math.max(0,y-r)*W,b=Math.min(h,y+r+1)*W,n=(b-a)/W;for(let x=0;x<w;x++){const c=Math.max(0,x-r),d=Math.min(w,x+r+1);o[y*w+x]=(s[b+d]-s[a+d]-s[b+c]+s[a+c])/(n*(d-c))}}return o}
const ease=(a,b,x)=>{const t=cl((x-a)/(b-a));return t*t*(3-2*t)};
const mapOf=(n,f)=>{const o=new Float32Array(n);for(let i=0;i<n;i++)o[i]=f(i);return o},bright=P=>mapOf(P[0].length,i=>.299*P[0][i]+.587*P[1][i]+.114*P[2][i]);
// Each spot takes the colour of the calmest areas around it: textures become flat patches, edges stay.
function brush(P,w,h,r){const n=w*h,Y=bright(P),m=P.map(c=>boxMean(c,w,h,r)),mY=boxMean(Y,w,h,r),mQ=boxMean(mapOf(n,i=>Y[i]*Y[i]),w,h,r),calm=mapOf(n,i=>{const v=mQ[i]-mY[i]*mY[i]+6;return 1e4/(v*v*v*v)});
  const sum=new Float32Array(n),out=P.map(()=>new Float32Array(n)),k=Math.round(r*.72);
  for(const[dx,dy]of[[0,0],[r,0],[-r,0],[0,r],[0,-r],[k,k],[-k,k],[k,-k],[-k,-k]])for(let y=0,i=0;y<h;y++){const row=Math.min(h-1,Math.max(0,y+dy))*w;for(let x=0;x<w;x++,i++){const j=row+Math.min(w-1,Math.max(0,x+dx)),q=calm[j];sum[i]+=q;out[0][i]+=q*m[0][j];out[1][i]+=q*m[1][j];out[2][i]+=q*m[2][j]}}
  for(const o of out)for(let i=0;i<n;i++)o[i]/=sum[i];return out}
// Two ways to draw. 'fine': walls and roads become clean, even surfaces with crisp edges, shadows turn violet-blue and lit sides warm,
// and strong details (letters, wires, window frames) stay (detailed film backgrounds).
// 'paint': a background painted in thick, clear colour: no outlines, cool shade and warm light in soft steps, the streaks of a brush, leaves in dabs; only people get a thin ink line.
const drawStyle=look=>LOOKS[look].draw??(/신카이/.test(LOOKS[look].name)?'fine':'paint');
// A channel at half size, and back.
function half(c,w,h){const W=w>>1,H=h>>1,o=new Float32Array(W*H);for(let y=0;y<H;y++)for(let x=0,i=2*y*w;x<W;x++,i+=2)o[y*W+x]=(c[i]+c[i+1]+c[i+w]+c[i+w+1])/4;return o}
function twice(c,W,H,w,h){const o=new Float32Array(w*h);for(let y=0;y<h;y++){const fy=Math.min(H-1,Math.max(0,y/2-.25)),y0=fy|0,y1=Math.min(H-1,y0+1),ty=fy-y0;
    for(let x=0;x<w;x++){const fx=Math.min(W-1,Math.max(0,x/2-.25)),x0=fx|0,x1=Math.min(W-1,x0+1),tx=fx-x0;o[y*w+x]=(c[y0*W+x0]*(1-tx)+c[y0*W+x1]*tx)*(1-ty)+(c[y1*W+x0]*(1-tx)+c[y1*W+x1]*tx)*ty}}return o}
// A rule per spot (new = a x brightness + b) that turns the brightness Y into each channel of P: where Y has an edge, the result has one too.
// eps: how much contrast counts as an edge; spread: how far each rule is shared with its neighbours.
function follow(P,Y,w,h,r,eps,spread=1){const n=w*h,mY=boxMean(Y,w,h,r),vY=boxMean(mapOf(n,i=>Y[i]*Y[i]),w,h,r),A=[],B=[];
  for(const p of P){const mP=boxMean(p,w,h,r),mC=boxMean(mapOf(n,i=>p[i]*Y[i]),w,h,r),a=mapOf(n,i=>(mC[i]-mY[i]*mP[i])/(vY[i]-mY[i]*mY[i]+eps));A.push(boxMean(a,w,h,spread));B.push(boxMean(mapOf(n,i=>mP[i]-a[i]*mY[i]),w,h,spread))}
  return[A,B]}
// Wipes away what has little contrast (the grain of walls, roads and skin) and leaves edges alone.
function clean(P,w,h,r,eps){const Y=bright(P),[A,B]=follow(P,Y,w,h,r,eps,r);return P.map((p,j)=>mapOf(w*h,i=>A[j][i]*Y[i]+B[j][i]))}
// White snow, and the blue shade that can be reached from it without leaving snow: blue alone could be water or a wall.
function spread(sn,sh,W,H){const n=W*H,o=new Float32Array(n),q=[];for(let i=0;i<n;i++)if(sn[i]>.5){o[i]=1;q.push(i)}
  while(q.length){const i=q.pop(),x=i%W;for(const j of[i-W,i+W,x?i-1:-1,x<W-1?i+1:-1])if(j>=0&&j<n&&!o[j]&&(sn[j]>.3||sh[j]>.3)){o[j]=1;q.push(j)}}
  for(let i=0;i<n;i++)o[i]*=Math.max(sn[i],sh[i]);return o}
// Three things are painted in their own way; each is found by its colour, at half size, as a map from 0 to 1 (null when the picture has none):
// skin (a face keeps its eyes and mouth and gets soft, even shading), snow (keeps its bumps; its shade turns blue, not grey) and leaves (gathered into clumps when painted; a blurred green background is smooth and is left alone).
function parts(P,W,H,R,sky){const n=W*H,Y=bright(P),v1=boxMean(Y,W,H,R(2)),v2=boxMean(mapOf(W*H,i=>Y[i]*Y[i]),W,H,R(2)),sk=new Float32Array(n),sn=new Float32Array(n),sh=new Float32Array(n),vg=new Float32Array(n);
  for(let i=0;i<n;i++){const r=P[0][i],g=P[1][i],b=P[2][i],M=Math.max(r,g,b,1),s=1-Math.min(r,g,b)/M,y=.299*r+.587*g+.114*b,cb=128-.168736*r-.331264*g+.5*b,cr=128+.5*r-.418688*g-.081312*b;
    sk[i]=y>50?cl((1.15-((cb-104)/24)**2-((cr-151)/19)**2)/.5)*cl((s-.08)/.08)*cl((.62-s)/.12):0;vg[i]=cl((g-Math.max(r,b)+2)/10)*cl((s-.1)/.1)*ease(3,9,Math.sqrt(Math.max(0,v2[i]-v1[i]*v1[i])));
    const open=sky?1-sky.region[Math.min(sky.h-1,(i/W|0)/H*sky.h|0)*sky.w+Math.min(sky.w-1,i%W/W*sky.w|0)]:1;sn[i]=cl((.24-s)/.1)*cl((y-115)/45)*cl((b-r+18)/10)*open;sh[i]=b>=g&&g>=r-2?cl((.52-s)/.12)*cl((y-100)/40)*open:0} // snow is white, but not warm white (a lit wall, paper under a lamp); its shade is blue
  // a face is skin with holes in it (eyes, mouth, glasses): the holes are filled, so that they are painted as part of the face
  const mean=m=>m.reduce((a,v)=>a+v,0)/n,some=(m,least)=>mean(m)>least?boxMean(m,W,H,R(1)):null,near=boxMean(sk,W,H,R(13)),wide=boxMean(mapOf(n,i=>ease(.12,.3,near[i])),W,H,R(13)),snow=boxMean(spread(sn,sh,W,H),W,H,R(5)),leaf=boxMean(vg,W,H,R(4));
  // White walls and paper are not snow. It counts only when it covers a fair part of the bottom of the picture, where the ground is, and is smooth there: house fronts are full of windows.
  const rows=Math.round(H*.3);let low=0,rough=0;for(let i=n-W*rows;i<n;i++){const f=ease(.3,.6,snow[i]);low+=f;rough+=f*Math.sqrt(Math.max(0,v2[i]-v1[i]*v1[i]))}const sure=ease(.15,.35,low/(W*rows))*(1-ease(15.5,19.5,rough/(low+1e-6)));
  return{skin:some(mapOf(n,i=>ease(.62,.9,wide[i])*ease(.1,.3,near[i])),.004),snow:some(mapOf(n,i=>ease(.3,.6,snow[i])*sure),.02),leaf:some(mapOf(n,i=>ease(.3,.6,leaf[i])),.02)}}
// Brush strokes: streaks that follow the shapes in the picture (along a roof, around a trunk) and run level where there is no shape to follow.
// xx, yy, xy: how strongly and which way brightness changes around each spot. Returns about -.5 to .5 per spot.
function strokes(xx,yy,xy,w,h,u){const n=w*h,W=w>>1,H=h>>1,N=W*H,len=Math.max(3,Math.round(5*u)),o=new Float32Array(N),k=1/(1.6*u),dx=new Float32Array(N),dy=new Float32Array(N);
  for(let y=0,j=0;y<H;y++)for(let x=0;x<W;x++,j++){const i=2*y*w+2*x,a=xx[i]-yy[i],b=2*xy[i],m=Math.hypot(a,b),t=cl((m/(xx[i]+yy[i]+40)-.25)/.35),c=-a/(m+1e-6)*t+.94*(1-t),s=-b/(m+1e-6)*t-.34*(1-t),ang=Math.atan2(s,c)/2;dx[j]=Math.cos(ang);dy[j]=Math.sin(ang)} // the direction along an edge, as a doubled angle so that opposite ways agree
  for(let y=0,j=0;y<H;y++)for(let x=0;x<W;x++,j++){let t=0;for(let q=-len;q<=len;q++)t+=paperAt((x+dx[j]*q)*k+7.3,(y+dy[j]*q)*k+2.9);o[j]=(t/(2*len+1)-.5)*2.4}
  return twice(o,W,H,w,h)}
// sky: from skyModel(), or null; no outlines are drawn on it
function drawing(px,sky,style='paint'){const{width:w,height:h,data:d}=px,n=w*h,u=Math.max(w,h)/1200,R=r=>Math.max(1,Math.round(r*u)),fine=style==='fine',full=[0,1,2].map(j=>mapOf(n,i=>d[i*4+j])),Y=bright(full);
  // where lines run one way (poles, letters, roofs) detail is kept; where they run every way (leaves, gravel) it is painted over
  const gx=mapOf(n,i=>i%w&&i%w<w-1?Y[i+1]-Y[i-1]:0),gy=mapOf(n,i=>i>=w&&i<n-w?Y[i+w]-Y[i-w]:0),xx=boxMean(mapOf(n,i=>gx[i]*gx[i]),w,h,R(3)),yy=boxMean(mapOf(n,i=>gy[i]*gy[i]),w,h,R(3)),xy=boxMean(mapOf(n,i=>gx[i]*gy[i]),w,h,R(3));
  const keep=boxMean(mapOf(n,i=>{const t=cl((Math.hypot(xx[i]-yy[i],2*xy[i])/(xx[i]+yy[i]+40)-.3)/.4);return t*t*(3-2*t)}),w,h,1);
  // The picture is simplified at half size: quicker, and the strokes come out large enough to be seen on a phone.
  const small=w>7&&h>7,W=small?w>>1:w,H=small?h>>1:h,N=W*H,P0=small?full.map(c=>half(c,w,h)):full,part=parts(P0,W,H,R,sky),blend=(P,Q,m,k=1)=>P.map((c,j)=>mapOf(N,i=>c[i]+(Q[j][i]-c[i])*m[i]*k));let P=P0;
  for(let i=0;i<2;i++)P=clean(P,W,H,R(3),fine?130:220); // first the grain goes, then a small brush turns soft edges into clear steps; a slightly larger one for the painted style
  for(const r of fine?[1,1]:[2,2])P=brush(P,W,H,R(r));
  if(part.leaf&&!fine)P=blend(P,brush(P,W,H,R(4)),part.leaf,.8); // leaves and grass: larger heaps
  if(part.skin){let S=P0;for(let i=0;i<2;i++)S=clean(S,W,H,R(4),260);P=blend(P,S,part.skin)} // skin: pores and small lines go, the shape of the face stays soft, and no brush runs over the eyes
  const up=m=>m&&(small?twice(m,W,H,w,h):m),skin=up(part.skin),snow=up(part.snow),leaf=up(part.leaf);if(small)P=P.map(c=>twice(c,W,H,w,h));
  const Z=bright(P);let line; // outlines: darker than their surroundings
  if(fine){const near=boxMean(Z,w,h,R(1)),far=boxMean(boxMean(Z,w,h,R(4)),w,h,R(2));line=mapOf(n,i=>cl((far[i]-near[i]-3)/24))}
  else if(skin){const far=boxMean(Z,w,h,R(3)),who=boxMean(skin,w,h,R(7));line=mapOf(n,i=>cl((far[i]-Z[i]-4)/10)*ease(.04,.3,who[i]))} // painted backgrounds have no outlines; only people are inked, with a thin line
  else line=new Float32Array(n);
  if(sky)for(let i=0;i<n;i++)line[i]*=1-sky.region[Math.min(sky.h-1,(i/w|0)/h*sky.h|0)*sky.w+Math.min(sky.w-1,i%w/w*sky.w|0)];
  const[A,B]=follow(P,Y,w,h,R(2),60);
  // snow: the soft bumps, between the size of a footprint and of a drift; they are put back larger than life, or snow would be one flat white
  let relief=null,stroke=null;if(snow){const a=boxMean(Y,w,h,R(fine?2:5)),b=boxMean(boxMean(Y,w,h,R(fine?10:14)),w,h,R(fine?10:14));relief=mapOf(n,i=>(a[i]-b[i])*snow[i])} // finer bumps for the detailed style, only the larger shapes when painted
  if(!fine){ // painted by hand: the ink line wanders and is pressed harder and lighter; washes are uneven and streaked by the brush; leaves get dabs of lighter and darker green
    const L=line,f=1/(46*u),g=1/(110*u),q=1/(14*u);stroke=strokes(xx,yy,xy,w,h,u);line=new Float32Array(n);
    for(let y=0,i=0;y<h;y++)for(let x=0;x<w;x++,i++){const X=Math.max(0,Math.min(w-1.001,x+(paperAt(x*f,y*f)-.5)*5*u)),T=Math.max(0,Math.min(h-1.001,y+(paperAt(x*f+91.3,y*f+47.7)-.5)*5*u)),x0=X|0,y0=T|0,tx=X-x0,ty=T-y0,j=y0*w+x0;
      line[i]=Math.min(1,((L[j]*(1-tx)+L[j+1]*tx)*(1-ty)+(L[j+w]*(1-tx)+L[j+w+1]*tx)*ty)*(.45+1.2*paperAt(x*f*.6+13.1,y*f*.6+29.9)));
      const lf=leaf?leaf[i]:0,dab=lf?cl((paperAt(x*q+40.5,y*q+17.3)-.5)*3.2+.5)-.5:0,calm=(1-(snow?snow[i]:0))*(1-.8*(skin?skin[i]:0))*cl((250-Z[i])/90),m=1+(paperAt(x*g+3.7,y*g+8.1)-.5)*.05*calm+lf*.22*dab;stroke[i]*=.13*calm;
      for(let c=0;c<3;c++){A[c][i]*=m;B[c][i]*=m}if(lf){B[0][i]+=lf*14*dab;B[2][i]-=lf*10*dab}}}
  return{w,h,A,B,line,keep,fine,skin,snow,relief,stroke}}
const stepsOf=n=>Float32Array.from({length:256},(_,v)=>{const t=v/255*n,i=Math.floor(t),s=cl((t-i-.3)/.4);return(i+s*s*(3-2*s))/n*255}),STEPS=stepsOf(7),FLAT=stepsOf(5); // soft shading steps; fewer for flat fills
const POOL=Float32Array.from({length:256},(_,v)=>{const t=v/255*5,s=cl((t-Math.floor(t)-.3)/.4);return 4*s*(1-s)}); // where one flat fill turns into the next: there the paint gathers
// The grain of watercolour paper: a tile of soft noise, read at any size.
let paper=null;
function paperAt(x,y){if(!paper){let s=11;paper=boxMean(mapOf(65536,()=>(s=s*16807%2147483647)/2147483647),256,256,1).map(v=>cl(.5+(v-.5)*3))}
  const a=Math.floor(x),b=Math.floor(y),t=x-a,v=y-b,x0=a&255,x1=a+1&255,y0=(b&255)<<8,y1=(b+1&255)<<8;return(paper[y0|x0]*(1-t)+paper[y0|x1]*t)*(1-v)+(paper[y1|x0]*(1-t)+paper[y1|x1]*t)*v}
// d: RGBA of `rows` lines that start at line `top` of the W x H picture; with left and cols, only `cols` columns from column `left`.
// W and H need not be whole numbers: a zoomed view is one part of a larger picture.
function applyDrawing(d,W,H,top,rows,m,amount,left=0,cols=W){if(!amount)return;const k=Math.min(1,amount/100),{w,h,A:[A0,A1,A2],B:[B0,B1,B2],line,keep,fine,skin,snow,relief,stroke}=m,ps=1100/Math.max(W,H),X0=new Int32Array(cols),X1=new Int32Array(cols),TX=new Float32Array(cols);
  for(let x=0;x<cols;x++){const p=Math.max(0,Math.min(w-1,(left+x+.5)*w/W-.5));X0[x]=p|0;X1[x]=Math.min(w-1,X0[x]+1);TX[x]=p-X0[x]}
  let a,b,c,e,wa,wb,wc,we;const q=M=>M[a]*wa+M[b]*wb+M[c]*wc+M[e]*we;
  for(let y=0,i=0;y<rows;y++){const p=Math.max(0,Math.min(h-1,(top+y+.5)*h/H-.5)),y0=p|0,ty=p-y0,r0=y0*w,r1=Math.min(h-1,y0+1)*w;
    for(let x=0;x<cols;x++,i+=4){const t=TX[x];a=r0+X0[x];b=r0+X1[x];c=r1+X0[x];e=r1+X1[x];wa=(1-t)*(1-ty);wb=t*(1-ty);wc=(1-t)*ty;we=t*ty;
      const l=.299*d[i]+.587*d[i+1]+.114*d[i+2],sk=skin?q(skin):0,sn=snow?q(snow):0,kp=q(keep),ln=q(line)*(1-(fine?.5:.6)*sk),bristle=stroke?q(stroke):0;let r=q(A0)*l+q(B0),g=q(A1)*l+q(B1),u=q(A2)*l+q(B2);
      if(sn){const o=q(relief)*(fine?1.7:1.2);r+=o;g+=o;u+=o} // the bumps of snow
      const dt=l-(.299*r+.587*g+.114*u),v=Math.abs(dt);
      if(fine){const s=(cl((v-8)/18)*(.45+.4*kp)*(1-sk)+cl((v-16)/26)*.92*sk)*dt;r+=s;g+=s;u+=s; // strong lines (letters, wires, window frames) come back most of the way, so they read but look painted; the grain of surfaces and loose clutter are gone. On a face only what is clearly darker or lighter comes back (eyes, brows, mouth), and that in full
        const z=.299*r+.587*g+.114*u,M=Math.max(r,g,u,1),grey=1-cl((M-Math.min(r,g,u))/M*2.2),sh=cl((140-z)/110)*(.3+.7*grey)*(1-.75*sk),li=cl((z-150)/90)**2*(1-sn)*(1-.5*sk);r=r*(1-.1*sh)+4*sh+14*li;g=g*(1-.05*sh)+6*sh+7*li;u=u*(1+.13*sh)+16*sh-9*li} // shadows turn violet-blue (grey ones most), lit sides warm
      else{const s=cl((v-14+6*sk)/22)*((.2+.6*kp)*(1-sk)+.92*sk);r+=(d[i]-r)*s;g+=(d[i+1]-g)*s;u+=(d[i+2]-u)*s; // strong lines come back most of the way
        const z=.299*r+.587*g+.114*u,sh=cl((135-z)/100)*(1-.8*sk)*(1-sn),li=cl((z-150)/90)**2*(1-sn)*(1-.5*sk),leafy=cl((g-Math.max(r,u))/30);r=r*(1-.09*sh)+9*li+10*leafy*li;g=g*(1-.02*sh)+4*li;u=u*(1+.1*sh)+10*sh-8*li+8*leafy*sh} // shade is cool and stays full of colour, light is warm; green turns yellow-green in the light and blue-green in the shade: thick paint, not a tinted sheet of paper
      if(sn){const z=.299*r+.587*g+.114*u,shade=cl((238-z)/85)*sn,sun=cl((z-230)/22)*sn;r+=3*sun-(fine?8:14)*shade;g-=(fine?3:5)*shade;u+=(fine?2:3)*shade-6*sun} // snow in the shade is blue, snow in the sun faintly warm
      const z=.299*r+.587*g+.114*u,zi=z<0?0:z>255?255:z|0;
      if(fine){const f=(z+(STEPS[zi]-z)*.3*(1-.6*sk)+4)/(z+4)*(1-.55*ln)*(1+.04*sk),n=z*f,st=1.3-Math.max(.4*sk,.3*sn);r=n+(r*f-n)*st;g=n+(g*f-n)*st;u=n+(u*f-n)*st} // gentle shading steps, darker edges, more colour; skin stays even and is not pushed towards orange, snow in the shade stays light
      else{const t=Math.max(0,Math.min(255,128+(z-128)*1.1+Math.max(0,95-z)*.16)),ti=t|0,f=(t+(FLAT[ti]-t)*.38*(1-.65*sk)+4)/(z+4)*(1+.045*(paperAt((left+x+.5)*ps,(top+y+.5)*ps)-.5)*cl((252-z)/110)*(1-.6*sk)*(1-.8*sn))*(1-.04*POOL[ti]*(1-sk))*(1+.03*sk)*(1+bristle),n=z*f,ink=ln*.75,st=1.42-Math.max(.36*sk,.32*sn);
        r=n+(r*f-n)*st;g=n+(g*f-n)*st;u=n+(u*f-n)*st;r+=(36+r*.14-r)*ink;g+=(26+g*.14-g)*ink;u+=(22+u*.14-u)*ink} // more contrast and colour, soft steps of shading; a little grain where there is paint; paint gathers faintly where one tone meets the next; the bristles of the brush leave streaks; people are outlined in ink that takes a little of the colour under it
      d[i]+=(r-d[i])*k;d[i+1]+=(g-d[i+1])*k;d[i+2]+=(u-d[i+2])*k}}}
