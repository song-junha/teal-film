// Picks a look that suits a photo: first by when and in how much light it was taken, then by its colours.
// Everything happens on the device. Only situations and seasons are picked; anime and film are a matter of taste.
const LOOK=name=>LOOKS.findIndex(l=>l.name===name);
// px: the whole photo squeezed to a small ImageData, facts: from photoFacts()
function suggest(px,{month,sun,light}){const{width:w,height:h,data:d}=px,n=w*h,top=Math.round(h*.45),c={sky:0,warmSky:0,greySky:0,white:0,dark:0,green:0,leaf:0,pink:0,warm:0};let glow=0; // how much brighter the upper part is than the lower
  for(let y=0,i=0;y<h;y++)for(let x=0;x<w;x++,i+=4){const[H,s,v]=hsv([d[i]/255,d[i+1]/255,d[i+2]/255]),up=y<top;glow+=up?v/top/w:-v/(h-top)/w;
    if(up&&H>185&&H<255&&s>.22&&v>.3)c.sky++;if(up&&(H<52||H>325)&&s>.28&&v>.45)c.warmSky++;if(up&&s<.16&&v>.4)c.greySky++;
    if(s<.15&&v>.72)c.white++;if(v<.22)c.dark++;if(H>65&&H<165&&s>.2&&v>.15)c.green++;if((H<48||H>350)&&s>.45&&v>.3)c.leaf++;if((H>310||H<8)&&s>.07&&s<.45&&v>.65)c.pink++;if((H<50||H>340)&&s>.25&&v>.25)c.warm++}
  for(const k in c)c[k]/=/sky/i.test(k)?top*w:n;
  const at=(...m)=>month===null||m.includes(month),known=sun!==null,up=known&&sun>2,down=known&&sun<-1,dim=light!==null?light<7.5:c.dark>.45,pick=(name,why)=>({look:LOOK(name),why});
  if(known&&sun<9&&sun>-7&&c.warmSky>.2&&c.warmSky>c.sky)return pick('노을','노을');
  if(down)return dim&&c.warm>.45&&c.dark<.3&&c.sky<.1?pick('음식·실내','실내'):pick('블루아워·야경','밤'); // after sunset
  if(dim)return up||c.warm>.4&&c.sky<.1?pick('음식·실내','실내'):pick('블루아워·야경','어두운 장면');
  if(!known&&c.warmSky>.2&&c.warmSky>c.sky&&glow>.2)return pick('노을','노을');
  if(c.white>.35&&c.sky<.5&&at(11,12,1,2,3))return pick('눈·흐린 날','눈');
  if(month!==null&&c.pink>.14&&at(3,4,5))return pick('벚꽃','벚꽃');
  if(month!==null&&c.leaf>.22&&at(10,11,12))return pick('단풍','단풍');
  if(month!==null&&c.green>.4&&at(4,5,6))return pick('신록','신록');
  if(c.sky>.22)return month===7||month===8?pick('여름 하늘','여름 하늘'):pick('맑은 낮','맑은 하늘');
  if(light===null&&c.warm>.4&&c.greySky<.4)return pick('음식·실내','실내');
  if(c.greySky>.45||c.white>.3)return pick('눈·흐린 날','흐린 하늘');
  return pick('맑은 낮','낮')}
