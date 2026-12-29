// Drawn look: melts the texture of a photo into flat, brush-like areas with soft shading steps and thin outlines.
// The drawing is worked out once on a small copy and kept as a rule per spot (new = a x brightness + b),
// so the same drawing can be laid over the full-size photo strip by strip while its edges stay sharp.
function boxMean(src,w,h,r){const W=w+1,s=new Float64Array(W*(h+1)),o=new Float32Array(w*h);for(let y=0;y<h;y++){let t=0;for(let x=0;x<w;x++){t+=src[y*w+x];s[(y+1)*W+x+1]=s[y*W+x+1]+t}}
  for(let y=0;y<h;y++){const a=Math.max(0,y-r)*W,b=Math.min(h,y+r+1)*W,n=(b-a)/W;for(let x=0;x<w;x++){const c=Math.max(0,x-r),d=Math.min(w,x+r+1);o[y*w+x]=(s[b+d]-s[a+d]-s[b+c]+s[a+c])/(n*(d-c))}}return o}
const mapOf=(n,f)=>{const o=new Float32Array(n);for(let i=0;i<n;i++)o[i]=f(i);return o},bright=P=>mapOf(P[0].length,i=>.299*P[0][i]+.587*P[1][i]+.114*P[2][i]);
// Each spot takes the colour of the calmest areas around it: textures become flat patches, edges stay.
function brush(P,w,h,r){const n=w*h,Y=bright(P),m=P.map(c=>boxMean(c,w,h,r)),mY=boxMean(Y,w,h,r),mQ=boxMean(mapOf(n,i=>Y[i]*Y[i]),w,h,r),calm=mapOf(n,i=>{const v=mQ[i]-mY[i]*mY[i]+6;return 1e4/(v*v*v*v)});
  const sum=new Float32Array(n),out=P.map(()=>new Float32Array(n)),k=Math.round(r*.72);
  for(const[dx,dy]of[[0,0],[r,0],[-r,0],[0,r],[0,-r],[k,k],[-k,k],[k,-k],[-k,-k]])for(let y=0,i=0;y<h;y++){const row=Math.min(h-1,Math.max(0,y+dy))*w;for(let x=0;x<w;x++,i++){const j=row+Math.min(w-1,Math.max(0,x+dx)),q=calm[j];sum[i]+=q;out[0][i]+=q*m[0][j];out[1][i]+=q*m[1][j];out[2][i]+=q*m[2][j]}}
  for(const o of out)for(let i=0;i<n;i++)o[i]/=sum[i];return out}
function drawing(px){const{width:w,height:h,data:d}=px,n=w*h,u=Math.max(w,h)/1200,R=r=>Math.max(1,Math.round(r*u));let P=[0,1,2].map(j=>mapOf(n,i=>d[i*4+j]));const Y=bright(P);
  // where lines run one way (poles, letters, roofs) detail is kept; where they run every way (leaves, gravel) it is painted over
  const gx=mapOf(n,i=>i%w&&i%w<w-1?Y[i+1]-Y[i-1]:0),gy=mapOf(n,i=>i>=w&&i<n-w?Y[i+w]-Y[i-w]:0),xx=boxMean(mapOf(n,i=>gx[i]*gx[i]),w,h,R(3)),yy=boxMean(mapOf(n,i=>gy[i]*gy[i]),w,h,R(3)),xy=boxMean(mapOf(n,i=>gx[i]*gy[i]),w,h,R(3));
  const keep=boxMean(mapOf(n,i=>{const t=cl((Math.hypot(xx[i]-yy[i],2*xy[i])/(xx[i]+yy[i]+40)-.3)/.4);return t*t*(3-2*t)}),w,h,1);
  for(const r of[4,3,3,2])P=brush(P,w,h,R(r));
  const Z=bright(P),near=boxMean(Z,w,h,1),far=boxMean(boxMean(Z,w,h,R(3)),w,h,R(2)),line=mapOf(n,i=>cl((far[i]-near[i]-3)/24)); // outlines: darker than their surroundings
  const mY=boxMean(Y,w,h,2),vY=boxMean(mapOf(n,i=>Y[i]*Y[i]),w,h,2),A=[],B=[];
  for(const p of P){const mP=boxMean(p,w,h,2),mC=boxMean(mapOf(n,i=>p[i]*Y[i]),w,h,2),a=mapOf(n,i=>(mC[i]-mY[i]*mP[i])/(vY[i]-mY[i]*mY[i]+60));A.push(boxMean(a,w,h,1));B.push(boxMean(mapOf(n,i=>mP[i]-a[i]*mY[i]),w,h,1))}
  return{w,h,A,B,line,keep}}
const STEPS=Float32Array.from({length:256},(_,v)=>{const t=v/255*7,i=Math.floor(t),s=cl((t-i-.3)/.4);return(i+s*s*(3-2*s))/7*255}); // soft shading steps
// d: RGBA of `rows` lines that start at line `top` of the W x H picture
function applyDrawing(d,W,H,top,rows,m,amount){if(!amount)return;const k=Math.min(1,amount/100),{w,h,A:[A0,A1,A2],B:[B0,B1,B2],line,keep}=m,X0=new Int32Array(W),X1=new Int32Array(W),TX=new Float32Array(W);
  for(let x=0;x<W;x++){const p=Math.max(0,Math.min(w-1,(x+.5)*w/W-.5));X0[x]=p|0;X1[x]=Math.min(w-1,X0[x]+1);TX[x]=p-X0[x]}
  let a,b,c,e,wa,wb,wc,we;const q=M=>M[a]*wa+M[b]*wb+M[c]*wc+M[e]*we;
  for(let y=0,i=0;y<rows;y++){const p=Math.max(0,Math.min(h-1,(top+y+.5)*h/H-.5)),y0=p|0,ty=p-y0,r0=y0*w,r1=Math.min(h-1,y0+1)*w;
    for(let x=0;x<W;x++,i+=4){const t=TX[x];a=r0+X0[x];b=r0+X1[x];c=r1+X0[x];e=r1+X1[x];wa=(1-t)*(1-ty);wb=t*(1-ty);wc=(1-t)*ty;we=t*ty;
      const l=.299*d[i]+.587*d[i+1]+.114*d[i+2];let r=q(A0)*l+q(B0),g=q(A1)*l+q(B1),u=q(A2)*l+q(B2);
      const v=Math.abs(l-(.299*r+.587*g+.114*u))-16;if(v>0){const s=v/(v+12)*q(keep);r+=(d[i]-r)*s;g+=(d[i+1]-g)*s;u+=(d[i+2]-u)*s}
      const z=.299*r+.587*g+.114*u,f=(z+(STEPS[z<0?0:z>255?255:z|0]-z)*.5+4)/(z+4)*(1-.6*q(line)),n=z*f; // shading steps, outlines, and a little more colour
      d[i]+=(n+(r*f-n)*1.14-d[i])*k;d[i+1]+=(n+(g*f-n)*1.14-d[i+1])*k;d[i+2]+=(n+(u*f-n)*1.14-d[i+2])*k}}}
