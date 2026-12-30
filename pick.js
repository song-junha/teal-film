// Picks a look that suits a photo: first by when and in how much light it was taken, then by its colours.
// Everything happens on the device. Situations, seasons and film looks can be picked; the anime looks are left to the person.
const LOOK=name=>LOOKS.findIndex(l=>l.name===name);
// px: the whole photo squeezed to a small ImageData, facts: from photoFacts()
function suggest(px,{month,sun,light,flash}){const{width:w,height:h,data:d}=px,n=w*h,top=Math.round(h*.45),c={sky:0,warmSky:0,greySky:0,white:0,snow:0,dark:0,bright:0,green:0,leaf:0,pink:0,warm:0,skin:0,colour:0};
  let glow=0,mid=0; // glow: how much brighter the upper part is than the lower; mid: how many pixels lie in the middle of the frame
  for(let y=0,i=0;y<h;y++)for(let x=0;x<w;x++,i+=4){const[H,s,v]=hsv([d[i]/255,d[i+1]/255,d[i+2]/255]),up=y<top;glow+=up?v/top/w:-v/(h-top)/w;c.colour+=s;
    if(up&&H>185&&H<255&&s>.22&&v>.3)c.sky++;if(up&&(H<52||H>325)&&s>.28&&v>.45)c.warmSky++;if(up&&s<.16&&v>.4)c.greySky++;
    if(s<.15&&v>.72){c.white++;if(!up)c.snow++}if(v<.22)c.dark++;if(v>.8)c.bright++;if(H>65&&H<165&&s>.2&&v>.15)c.green++;if((H<48||H>350)&&s>.45&&v>.3)c.leaf++;if((H>310||H<8)&&s>.07&&s<.45&&v>.65)c.pink++;if((H<50||H>340)&&s>.25&&v>.25)c.warm++;
    if(x>w*.2&&x<w*.8&&y>h*.15&&y<h*.85){mid++;if(H>6&&H<40&&s>.15&&s<.6&&v>.4)c.skin++}}
  for(const k in c)c[k]/=/sky/i.test(k)?top*w:k==='snow'?n-top*w:k==='skin'?mid:n;
  const at=(...m)=>month===null||m.includes(month),known=sun!==null,up=known&&sun>2,down=known&&sun<-1,dim=light!==null?light<7.5:c.dark>.45,pick=(name,why)=>({look:LOOK(name),why});
  if(flash)return pick('옛날 디카풍','플래시');
  if(known&&sun<9&&sun>-7&&c.warmSky>.2&&c.warmSky>c.sky)return pick('노을','노을');
  if(down)return dim&&c.warm>.45&&c.dark<.3&&c.sky<.1?pick('음식·실내','실내'):pick('블루아워·야경','밤'); // after sunset
  if(dim)return up||c.warm>.4&&c.sky<.1?pick('음식·실내','실내'):pick('블루아워·야경','어두운 장면');
  if(!known&&c.warmSky>.2&&c.warmSky>c.sky&&glow>.2)return pick('노을','노을');
  if((c.white>.35&&c.sky<.5||c.snow>.45)&&at(11,12,1,2,3))return c.sky>.15?pick('차가운 눈','파란 하늘 아래 눈'):pick('눈·흐린 날','눈'); // white ground counts even under a wide blue sky
  if(month!==null&&c.pink>.14&&at(3,4,5))return pick('벚꽃','벚꽃');
  if(month!==null&&c.leaf>.22&&at(10,11,12))return pick('단풍','단풍');
  if(month!==null&&c.green>.4&&at(4,5,6))return pick('신록','신록');
  // From here on the film looks come in. Nothing in a photo says which film it wants, so these go by the kind of light and colour each one flatters.
  if(c.skin>.3)return pick('코닥 포트라풍','피부 톤이 많은 사진');
  if(light!==null&&light<10.5&&c.sky<.1)return pick('캐논풍','밝은 실내·그늘');
  if(c.sky>.22)return month===7||month===8?pick('여름 하늘','여름 하늘'):pick('맑은 낮','맑은 하늘');
  if(light===null&&c.warm>.4&&c.greySky<.4)return pick('음식·실내','실내');
  if(c.colour<.08)return pick('라이카풍 흑백','색이 거의 없는 장면');
  if(c.greySky>.45||c.white>.3)return c.colour<.2&&c.green<.15?pick('후지 클래식 크롬풍','흐린 도시'):pick('눈·흐린 날','흐린 하늘');
  if(c.dark<.04&&c.bright>.25&&c.colour<.3)return pick('코닥 포트라풍','부드러운 빛');
  if(c.dark>.1&&c.bright>.2)return c.colour<.3?pick('라이카풍 컬러','짙은 그림자'):pick('후지 클래식 네거풍','강한 햇빛'); // bright and dark side by side: hard light
  if(c.warm>.3)return pick('일회용 카메라풍','따뜻한 스냅');
  return pick('맑은 낮','낮')}
