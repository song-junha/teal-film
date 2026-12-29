// Colour engine: every look is a pure colour-to-colour function, so it is baked into a 33-step cube and looked up.
// g is the group: 0 situations, 1 anime, 2 film and camera, 3 seasons. Saved settings store the position in this list: add new looks at the end. mix rows: red, orange, yellow, green, aqua, blue, purple, magenta, each [hue, saturation, luminance]
const LOOKS=[
  {"name": "맑은 낮", "g": 0, "ex": 0.05, "co": -5, "hi": -15, "sh": 10, "wh": 5, "bl": 0, "vi": -5, "sa": -5, "te": 6, "ti": -2, "mix": [[0, 0, 0], [0, 0, 5], [-10, -15, 0], [15, -35, -10], [-35, -40, 20], [-85, -60, 35], [0, -30, 0], [0, 0, 0]], "split": [180, 5, 45, 8], "curve": [[0, 8], [64, 62], [128, 130], [192, 194], [255, 245]], "glow": 0, "grain": 0},
  {"name": "노을", "g": 0, "ex": -0.15, "co": 5, "hi": -35, "sh": 15, "wh": 0, "bl": 0, "vi": 5, "sa": -8, "te": 5, "ti": 0, "mix": [[5, -5, 0], [-5, 5, 5], [-20, -15, 0], [10, -40, -15], [-25, -25, 10], [-70, -40, 15], [-10, -25, 0], [0, 0, 0]], "split": [195, 10, 40, 12], "curve": [[0, 8], [64, 60], [128, 128], [192, 193], [255, 244]], "glow": 0, "grain": 0},
  {"name": "눈·흐린 날", "g": 0, "ex": 0.05, "co": 0, "hi": -20, "sh": 8, "wh": 5, "bl": 0, "vi": 0, "sa": -5, "te": -1, "ti": -1, "mix": [[0, 0, 0], [0, 0, 5], [0, -22, 5], [10, -35, -10], [-15, -18, 6], [-45, -22, 8], [0, -30, 0], [0, 0, 0]], "split": [215, 8, 45, 3], "curve": [[0, 8], [64, 62], [128, 130], [192, 195], [255, 250]], "glow": 0, "grain": 0},
  {"name": "블루아워·야경", "g": 0, "ex": 0, "co": 0, "hi": -45, "sh": 20, "wh": -5, "bl": -5, "vi": 5, "sa": -5, "te": 0, "ti": 0, "mix": [[0, 0, 0], [-8, 5, 5], [-25, -10, 0], [0, -50, -10], [-20, -20, 0], [-55, -25, 5], [-20, -30, 0], [0, -25, 0]], "split": [200, 10, 40, 8], "curve": [[0, 8], [64, 62], [128, 129], [192, 194], [255, 246]], "glow": 0, "grain": 0},
  {"name": "음식·실내", "g": 0, "ex": 0.15, "co": 5, "hi": -20, "sh": 15, "wh": 5, "bl": -3, "vi": 8, "sa": 0, "te": -10, "ti": 2, "mix": [[0, 3, 5], [0, -5, 8], [-12, -20, 5], [0, -20, 0], [0, 0, 0], [-20, -30, 0], [0, 0, 0], [0, 0, 0]], "split": [0, 0, 45, 4], "curve": [[0, 4], [64, 62], [128, 132], [192, 198], [255, 250]], "glow": 0, "grain": 0},
  {"name": "신카이풍 하늘", "g": 1, "ex": 0.12, "co": 8, "hi": -22, "sh": 42, "wh": 8, "bl": 2, "vi": 30, "sa": 4, "te": -4, "ti": 5, "mix": [[0, 5, 5], [0, 0, 8], [16, 8, 18], [18, 28, 18], [24, 22, -4], [4, 18, -26], [-6, 8, 0], [0, 6, 4]], "split": [290, 14, 20, 5], "curve": [[0, 8], [64, 67], [128, 138], [192, 204], [255, 253]], "glow": 45, "grain": 0},
  {"name": "신카이풍 황혼", "g": 1, "ex": 0, "co": 6, "hi": -36, "sh": 40, "wh": 4, "bl": 0, "vi": 20, "sa": 4, "te": 6, "ti": 15, "mix": [[8, 10, 3], [-6, 24, 6], [-28, 16, 4], [14, -15, -8], [50, -15, 0], [40, -28, 0], [14, 4, 0], [10, 12, 0]], "split": [305, 28, 46, 46], "curve": [[0, 12], [64, 66], [128, 132], [192, 199], [255, 251]], "glow": 60, "grain": 0},
  {"name": "지브리풍", "g": 1, "ex": 0.12, "co": -14, "hi": -28, "sh": 36, "wh": -8, "bl": 10, "vi": 16, "sa": 0, "te": -5, "ti": -1, "mix": [[6, -4, 6], [4, 4, 8], [16, 8, 8], [14, 14, 12], [4, -12, 12], [-20, -30, 20], [-10, -20, 8], [0, -10, 5]], "split": [140, 7, 88, 14], "curve": [[0, 14], [64, 73], [128, 139], [192, 199], [255, 248]], "glow": 22, "grain": 0},
  {"name": "후지 클래식 크롬풍", "g": 2, "ex": 0, "co": 12, "hi": -10, "sh": -6, "wh": 0, "bl": -6, "vi": -12, "sa": -14, "te": 1, "ti": -1, "mix": [[5, -10, -5], [-3, -8, 0], [-8, -25, 0], [-14, -34, -10], [-10, -18, -6], [-20, -18, -12], [-10, -25, -5], [0, -15, 0]], "split": [215, 5, 85, 5], "curve": [[0, 6], [64, 57], [128, 127], [192, 196], [255, 249]], "glow": 0, "grain": 15},
  {"name": "후지 클래식 네거풍", "g": 2, "ex": 0.02, "co": 14, "hi": -8, "sh": 4, "wh": 0, "bl": 0, "vi": 2, "sa": -4, "te": 2, "ti": 0, "mix": [[-4, 8, -4], [-8, 2, 0], [-14, -10, 0], [14, -24, -12], [-6, -18, -4], [-34, -22, -4], [-10, -25, 0], [0, 5, 0]], "split": [190, 16, 10, 14], "curve": [[0, 14], [64, 61], [128, 129], [192, 199], [255, 249]], "glow": 0, "grain": 24},
  {"name": "코닥 포트라풍", "g": 2, "ex": 0.12, "co": -6, "hi": -22, "sh": 16, "wh": -4, "bl": 4, "vi": 4, "sa": -4, "te": 6, "ti": 2, "mix": [[6, 0, 4], [2, -2, 10], [-12, -8, 6], [-18, -28, 4], [10, -25, 8], [-12, -30, 16], [0, -25, 5], [0, -10, 5]], "split": [200, 5, 75, 13], "curve": [[0, 12], [64, 68], [128, 134], [192, 196], [255, 248]], "glow": 8, "grain": 18},
  {"name": "캐논풍", "g": 2, "ex": 0.08, "co": 6, "hi": -14, "sh": 10, "wh": 2, "bl": 0, "vi": 8, "sa": 2, "te": 4, "ti": 4, "mix": [[-4, 8, 0], [-5, -4, 10], [-8, -6, 4], [4, -8, 0], [0, -4, 0], [-4, -2, 2], [0, 0, 0], [0, 0, 0]], "split": [320, 3, 60, 7], "curve": [[0, 4], [64, 62], [128, 131], [192, 198], [255, 253]], "glow": 0, "grain": 0},
  {"name": "옛날 디카풍", "g": 2, "ex": 0.12, "co": 14, "hi": 10, "sh": -6, "wh": 10, "bl": -8, "vi": 10, "sa": 4, "te": -5, "ti": 4, "mix": [[0, 12, 0], [0, 4, 4], [6, 2, 4], [6, 4, 0], [4, 6, 2], [6, 8, -2], [0, 0, 0], [0, 8, 0]], "split": [275, 9, 300, 4], "curve": [[0, 3], [64, 57], [128, 132], [192, 205], [255, 255]], "glow": 25, "grain": 28},
  {"name": "라이카풍 컬러", "g": 2, "ex": -0.02, "co": 18, "hi": -14, "sh": -8, "wh": 4, "bl": -10, "vi": 4, "sa": -6, "te": 2, "ti": 1, "mix": [[2, 12, -6], [-2, 4, 2], [-8, -12, 0], [-8, -26, -14], [-6, -22, -8], [-8, -16, -14], [0, -20, -5], [0, 0, 0]], "split": [250, 5, 75, 6], "curve": [[0, 3], [64, 54], [128, 129], [192, 199], [255, 252]], "glow": 0, "grain": 8},
  {"name": "라이카풍 흑백", "g": 2, "ex": 0, "co": 24, "hi": -8, "sh": -4, "wh": 8, "bl": -10, "vi": 0, "sa": -100, "te": 0, "ti": 0, "mix": [[0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0]], "split": [0, 0, 0, 0], "curve": [[0, 4], [64, 52], [128, 130], [192, 202], [255, 253]], "glow": 0, "grain": 22},
  {"name": "일회용 카메라풍", "g": 2, "ex": 0.1, "co": 4, "hi": -6, "sh": 6, "wh": 4, "bl": 8, "vi": 4, "sa": -4, "te": 5, "ti": -2, "mix": [[4, 8, 0], [-4, 8, 4], [-10, 6, 4], [16, -14, -8], [-10, -18, 0], [-26, -26, 0], [0, 0, 0], [0, 0, 0]], "split": [165, 20, 65, 18], "curve": [[0, 20], [64, 68], [128, 131], [192, 196], [255, 245]], "glow": 12, "grain": 38},
  {"name": "벚꽃", "g": 3, "ex": 0.22, "co": -12, "hi": -30, "sh": 24, "wh": 4, "bl": 8, "vi": 10, "sa": -2, "te": -3, "ti": 8, "mix": [[-6, 8, 14], [-4, -4, 10], [0, -20, 6], [10, -25, 8], [-6, -10, 12], [-16, -18, 20], [16, 6, 12], [6, 14, 14]], "split": [300, 6, 350, 9], "curve": [[0, 14], [64, 72], [128, 138], [192, 202], [255, 252]], "glow": 28, "grain": 0},
  {"name": "신록", "g": 3, "ex": 0.14, "co": 2, "hi": -24, "sh": 22, "wh": 4, "bl": 2, "vi": 14, "sa": 0, "te": 2, "ti": -3, "mix": [[0, 0, 0], [0, 0, 6], [10, 10, 8], [20, 12, 14], [0, -8, 8], [-14, -12, 12], [0, 0, 0], [0, 0, 0]], "split": [150, 4, 90, 8], "curve": [[0, 8], [64, 67], [128, 134], [192, 199], [255, 251]], "glow": 12, "grain": 0},
  {"name": "여름 하늘", "g": 3, "ex": 0.08, "co": 6, "hi": -45, "sh": 40, "wh": 6, "bl": 0, "vi": 18, "sa": 2, "te": -4, "ti": 0, "mix": [[0, 0, 0], [0, 0, 8], [4, -8, 6], [6, 10, 8], [-8, 18, 0], [-32, 22, -8], [0, 0, 0], [0, 0, 0]], "split": [240, 6, 80, 3], "curve": [[0, 6], [64, 66], [128, 135], [192, 201], [255, 253]], "glow": 15, "grain": 0},
  {"name": "단풍", "g": 3, "ex": -0.06, "co": 8, "hi": -26, "sh": 14, "wh": 0, "bl": -4, "vi": 14, "sa": 2, "te": 5, "ti": 3, "mix": [[-2, 14, 2], [-12, 18, 4], [-24, 14, 2], [-16, -30, -12], [-10, -25, -5], [-14, -25, -5], [0, 0, 0], [0, 0, 0]], "split": [230, 7, 62, 10], "curve": [[0, 6], [64, 60], [128, 128], [192, 196], [255, 249]], "glow": 0, "grain": 0},
  {"name": "차가운 눈", "g": 3, "ex": -0.2, "co": -12, "hi": -15, "sh": 22, "wh": 0, "bl": 5, "vi": 0, "sa": -10, "te": -16, "ti": -4, "mix": [[0, -5, 0], [0, -10, 0], [0, -35, 0], [15, -45, -10], [-5, -8, 0], [-14, -10, 0], [-20, -30, 0], [0, 0, 0]], "split": [245, 14, 230, 6], "curve": [[0, 10], [64, 64], [128, 131], [192, 194], [255, 247]], "glow": 0, "grain": 0}
];
const HUES=[0,30,60,120,180,240,275,315,360],N=33;
const toLin=v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4,toS=v=>v<=.0031308?v*12.92:1.055*v**(1/2.4)-.055,cl=(v,a=0,b=1)=>v<a?a:v>b?b:v;
const fw=t=>t>.008856?Math.cbrt(t):7.787*t+16/116,bk=t=>t>.206893?t**3:(t-16/116)/7.787;
function lab([r,g,b]){r=toLin(r);g=toLin(g);b=toLin(b);const y=.212671*r+.71516*g+.072169*b,X=fw((.412453*r+.35758*g+.180423*b)/.950456),Y=fw(y),Z=fw((.019334*r+.119193*g+.950227*b)/1.088754);return[y>.008856?116*Y-16:903.3*y,500*(X-Y),200*(Y-Z)]}
function rgb([L,a,b]){const f=L>8?(L+16)/116:7.787*L/903.3+16/116,x=bk(f+a/500)*.950456,y=L>8?f**3:L/903.3,z=bk(f-b/200)*1.088754;return[3.240479*x-1.53715*y-.498535*z,-.969256*x+1.875991*y+.041556*z,.055648*x-.204043*y+1.057311*z].map(v=>cl(toS(Math.max(0,v))))}
function hsv([r,g,b]){const M=Math.max(r,g,b),d=M-Math.min(r,g,b);let h=0;if(d)h=M===r?60*(g-b)/d:M===g?120+60*(b-r)/d:240+60*(r-g)/d;return[(h+360)%360,M?d/M:0,M]}
function unhsv(h,s,v){const f=k=>{const t=(k+h/60)%6;return v-v*s*Math.max(0,Math.min(t,4-t,1))};return[f(5),f(3),f(1)]}
function spline(p){ // monotone cubic through the curve points
  const n=p.length,h=[],m=[],d=[];for(let i=0;i<n-1;i++){h[i]=p[i+1][0]-p[i][0];m[i]=(p[i+1][1]-p[i][1])/h[i]}
  const end=(h0,h1,a,b)=>{let e=((2*h0+h1)*a-h0*b)/(h0+h1);if(e*a<=0)return 0;if(a*b<=0&&Math.abs(e)>3*Math.abs(a))e=3*a;return e};
  d[0]=end(h[0],h[1],m[0],m[1]);d[n-1]=end(h[n-2],h[n-3],m[n-2],m[n-3]);
  for(let i=1;i<n-1;i++){const a=2*h[i]+h[i-1],b=h[i]+2*h[i-1];d[i]=m[i-1]*m[i]<=0?0:(a+b)/(a/m[i-1]+b/m[i])}
  return x=>{let i=0;while(i<n-2&&x>p[i+1][0])i++;const t=(x-p[i][0])/h[i],u=1-t;return(1+2*t)*u*u*p[i][1]+t*u*u*h[i]*d[i]+t*t*(3-2*t)*p[i+1][1]-t*t*u*h[i]*d[i+1]}}
function grade(c,p,curve,tw){
  const e=2**(p.ex+tw.light);let L=lab(c.map(v=>cl(toS(toLin(v)*e)))),l=L[0]/100;const g=(m,s)=>Math.exp(-(((l0-m)/s)**2)),l1=l+p.co/100*.175*Math.sin(2*Math.PI*(l-.5)),l0=l1;
  l=l1+p.hi/100*.22*g(.75,.17)+p.sh/100*.22*g(.27,.15)+p.wh/100*.12*cl((l1-.6)/.4)**2+p.bl/100*.1*cl((.35-l1)/.35)**2;
  let a=L[1]+p.ti*.22,b=L[2]+(p.te+tw.warm)*.28;const k=(1+p.sa/100)*(1+p.vi/100*(1-cl(Math.hypot(a,b)/80)));
  c=rgb([cl(l)*100,a*k,b*k]);
  let[h,s,v]=hsv(c),i=0;while(i<7&&h>=HUES[i+1])i++;const t=(h-HUES[i])/(HUES[i+1]-HUES[i]),A=p.mix[i],B=p.mix[(i+1)%8],q=j=>A[j]*(1-t)+B[j]*t;
  const sky=(i===5?1-t:i===4?t:0)*tw.sky,Y=lab(c)[0];
  L=lab(unhsv((h+(q(0)-sky)*.3+360)%360,cl(s*(1+q(1)/100)),v));L[0]=cl(Y*(1+q(2)/100*.45*cl(s*2)),0,100);
  l=L[0]/100;const[sH,sS,hH,hS]=p.split,R=Math.PI/180,x=(1-l)**2*sS*.45,y=l*l*hS*.45;
  L[1]+=x*Math.cos(sH*R)+y*Math.cos(hH*R);L[2]+=x*Math.sin(sH*R)+y*Math.sin(hH*R);
  return rgb(L).map(v=>cl(curve(v*255)/255))}
function bake(look,tw){const o=new Float32Array(N*N*N*3),p=LOOKS[look],cv=spline(p.curve),k=tw.amount/100;let i=0;
  for(let b=0;b<N;b++)for(let g=0;g<N;g++)for(let r=0;r<N;r++){const c=[r/(N-1),g/(N-1),b/(N-1)],q=grade(c,p,cv,tw);for(let j=0;j<3;j++)o[i++]=255*(c[j]+(q[j]-c[j])*k)}return o}
function paint(d,T,from=0,to=d.length){const f=(N-1)/255,n2=N*N;let seed=from+1;
  for(let i=from;i<to;i+=4){const x=d[i]*f,y=d[i+1]*f,z=d[i+2]*f,r=Math.min(N-2,x|0),g=Math.min(N-2,y|0),b=Math.min(N-2,z|0),u=x-r,v=y-g,w=z-b,o=(b*n2+g*N+r)*3,G=N*3,Z=n2*3;
    seed=seed*1664525+1013904223|0;const n=(seed>>>16)/65536; // tiny dither keeps skies free of bands
    const c0=(1-u)*(1-v),c1=u*(1-v),c2=(1-u)*v,c3=u*v;
    for(let j=0;j<3;j++){const q=o+j;d[i+j]=Math.floor((c0*T[q]+c1*T[q+3]+c2*T[q+G]+c3*T[q+G+3])*(1-w)+(c0*T[q+Z]+c1*T[q+Z+3]+c2*T[q+Z+G]+c3*T[q+Z+G+3])*w+n)}}}
// Soft light: blurs a small copy of the bright parts and screens it back over the picture.
function bloom(x,w,h,amount){if(!amount)return;const k=240/Math.max(w,h),a=Math.max(1,Math.round(w*k)),b=Math.max(1,Math.round(h*k)),c=document.createElement('canvas');c.width=a;c.height=b;
  const q=c.getContext('2d',{willReadFrequently:true});q.imageSmoothingQuality='high';q.drawImage(x.canvas,0,0,a,b);const D=q.getImageData(0,0,a,b),d=D.data,R=5;
  let s=new Float32Array(a*b*3),t=new Float32Array(a*b*3);
  for(let i=0,j=0;i<d.length;i+=4,j+=3){const y=(.3*d[i]+.59*d[i+1]+.11*d[i+2])/255,m=cl((y-.58)/.34),f=m*m*(3-2*m);s[j]=d[i]*f;s[j+1]=d[i+1]*f;s[j+2]=d[i+2]*f}
  const pass=(n,len,at)=>{for(let o=0;o<n;o++)for(let z=0;z<3;z++){let v=0;for(let i=-R;i<=R;i++)v+=s[at(o,Math.min(len-1,Math.max(0,i)))+z];for(let i=0;i<len;i++){t[at(o,i)+z]=v/(2*R+1);v+=s[at(o,Math.min(len-1,i+R+1))+z]-s[at(o,Math.max(0,i-R))+z]}}[s,t]=[t,s]};
  for(let n=0;n<3;n++){pass(b,a,(o,i)=>(o*a+i)*3);pass(a,b,(o,i)=>(i*a+o)*3)}
  for(let i=0,j=0;i<d.length;i+=4,j+=3){d[i]=s[j];d[i+1]=s[j+1];d[i+2]=s[j+2]}
  q.putImageData(D,0,0);x.save();x.globalCompositeOperation='screen';x.globalAlpha=amount/100*.75;x.imageSmoothingQuality='high';x.drawImage(c,0,0,w,h);x.restore()}
// Film grain: one noise tile, scaled with the picture so preview and saved file match.
let tile=null;
function grain(x,w,h,amount){if(!amount)return;if(!tile){tile=document.createElement('canvas');tile.width=tile.height=512;const c=tile.getContext('2d'),D=c.createImageData(512,512);let r=7;const u=()=>(r=r*16807%2147483647)/2147483647;
    for(let i=0;i<D.data.length;i+=4){const v=128+(u()+u()+u()-1.5)*110;D.data[i]=D.data[i+1]=D.data[i+2]=v;D.data[i+3]=255}c.putImageData(D,0,0)}
  const k=Math.max(w,h)/1400,T=512*k;x.save();x.globalCompositeOperation='overlay';x.globalAlpha=amount/100*.7;x.imageSmoothingQuality='high';for(let y=0;y<h;y+=T)for(let z=0;z<w;z+=T)x.drawImage(tile,z,y,T,T);x.restore()}
