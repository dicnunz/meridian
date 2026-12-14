import { clearCoat } from '../chrome.js'

// Probe the same street seen through a pane at two scales. A shallow
// ray meets the other side of this street before it reaches the farther
// panorama. Tall metal and glass walls pick up the shape of the next
// roof line, even if that building is behind the camera.
export const cityGlass = `
${clearCoat}
vec3 facingRow(vec3 place,vec3 ray,float d,float seed,float tilt){
   float y=ray.y,high=smoothstep(-.26,.73,y);
   vec3 colour=mix(vec3(.152,.174,.17),vec3(.641,.771,.843),high);
   float fleck=seed-.5;
   float daytime=day*(1.-.67*storm);
   if(d<362.){
      vec3 direction=normalize(ray+vec3(fleck,tilt-.5,.0)*.031);
      vec3 image=lightProbe(direction,2.418+.647*seed);
      float fade=1.-smoothstep(191.,362.,d);
      vec3 sky=mix(air(ray),image,.706);
      colour=mix(lit(colour),sky,fade);
      #ifndef ECONOMY
      if(d<158.&&y<.951){
        bool met=false;
        float distance=3.;
        float roof=.0;
        vec3 k;
        for(int i=0;i<10;i++){
           k=place+ray*distance;
           vec2 coord=(k.xz+vec2(1408.,864.))/vec2(2304.,1728.);
           float target=textureLod(publicLight,coord,1.).a*255.;
           if(k.y<target){roof=target;met=true;break;}
           distance=distance*1.377+1.317;
        }
        if(met){
           float u=(abs(ray.x)<abs(ray.z)?k.x:k.z)*.276;
           vec2 facet=vec2(u,k.y*.273);
           vec2 glass=.5-abs(fract(facet)-.5);
           float light=hash(floor(facet)+floor(roof*.07));
           vec3 wall=mix(vec3(.382,.321,.267),vec3(.538,.531,.489),noise(k.xz*.071));
           float panel=smoothstep(.052,.246,min(glass.x,glass.y));
           vec3 opposite=lit(mix(wall,vec3(.093,.143,.177)+.071*light,panel)*(.546+.348*high));
           opposite+=vec3(.881,.567,.246)*smoothstep(.739,.936,light)*(1.-day)*panel;
           float strength=(1.-smoothstep(91.,158.,d))*.487*smoothstep(.0,6.14,roof-k.y);
           colour=mix(colour,opposite,strength);
        }
      }
      #endif
   }else colour=lit(colour);
   float shine=pow(max(.0,dot(sun,ray)),157.);
   return max(vec3(.0),colour*(.941+.164*fleck)+.94*vec3(1.,.893,.731)*shine*daytime);
}
vec3 roomLight(vec3 place,vec2 p,vec2 key,vec2 scale,vec3 I,vec3 N,vec3 right,float d,float open,float business,float ledge,float shade) {
   vec2 windowId=floor(p)+key;
   vec2 q=fract(p);
   float choice=hash(windowId),tilt=hash(windowId+12.44);
   float r=hash(windowId+26.37);
   float dusk=1.-smoothstep(.07,.779,day);
   float occupied=mix(smoothstep(.541,.704,choice),.793+.191*choice,business);
   float awake=dusk*occupied;
   float facing=clamp(-dot(I,N),.001,1.);
   float fresnel=pow(1.-facing,4.);
   vec3 flare=reflect(I,N);
   vec3 glass=facingRow(place,flare,d,choice,tilt);
   float amber=.85*step(.24,r);
   vec3 light=mix(vec3(.576,.789,.924),vec3(1.,.661,.354),amber);
   vec3 inside=lit(vec3(.133,.137,.131)*(.91+.427*tilt));
   vec3 send=light*(.473+tilt*.337);
   if(d<276.){
      // Perspective on the back wall, ceiling, and side returns.
      vec2 slope=vec2(dot(I,right),I.y)/facing;
      vec3 v=vec3(slope*vec2(4.06,4.06)/scale,1.);
      v=mix(vec3(-1.),vec3(1.),step(0.,v))*max(abs(v),vec3(.0001));
      vec3 t=(step(.0,v)-vec3(q,.0))/v;
      float f=min(t.x,min(t.y,t.z));
      vec3 hit=vec3(q,0.)+f*v;
      float ceiling=step(t.y,t.x)*step(t.y,t.z)*step(.5,hit.y);
      float floorPlane=step(t.y,t.x)*step(t.y,t.z)*step(hit.y,.5);
      float sideWall=step(t.x,t.y)*step(t.x,t.z);
      float angle=1.-sideWall-floorPlane-ceiling;
      float fixture=ceiling*(1.-smoothstep(.036,.093,abs(hit.x-.53)))*(1.-smoothstep(.23,.311,abs(hit.z-.48)));
      float corner=min(1.-abs(hit.x-.5)*1.87,1.-abs(hit.y-.5)*1.89);
      float bounce=(.814-.412*hit.z+.114*hit.y+.331*ceiling-.156*floorPlane+.136*sideWall);
      vec3 finishTone=mix(vec3(.393,.311,.213),vec3(.492,.508,.466),tilt);
      float plane=hit.z>=.988?hit.x:hit.z;
      float dado=1.-smoothstep(.04,.073,hit.y);
      bounce*=1.-dado*.273;
      float fitting=angle*step(.391,hit.y)*step(hit.y,.84)*step(.184,plane)*step(plane,.834);
      vec2 furniture=q+.381*v.xy;
      float sill=(1.-smoothstep(.023,.051,abs(furniture.y-.227)))*step(.073,furniture.x)*step(furniture.x,.907)*step(.381,f);
      float stand=step(.356,furniture.x)*step(furniture.x,.724)*step(.241,furniture.y)*step(furniture.y,.466)*step(.381,f);
      float blinds=step(.601,tilt)*smoothstep(1.-r*.778,1.073-r*.778,q.y);
      float louvre=.73+.27*cos(q.y*191.);
      float fold=smoothstep(.289+.168*tilt,.317+.168*tilt,abs(q.x-.5))*step(.513,r);
      float cloth=max(blinds,fold)*(1.-.701*business);
      vec3 material=mix(finishTone,vec3(.179,.157,.121)+.054*choice,fitting);
      material*=1.-.811*max(stand,sill)*step(.231,r);
      material=mix(material*bounce,vec3(.467,.393,.271)*(.849+.151*cos(q.x*81.))*louvre,cloth);
      float focus=1.-smoothstep(129.,276.,d);
      inside=mix(inside,lit(material*.757),focus);
      send=mix(send,light*(material*1.793+vec3(.063+.91*fixture)),focus);
   }
   float reveal=clamp(.779+.227*open,.0,1.);
   vec3 room=inside*mix(.64,1.,shade)+send*awake;
   glass*=mix(vec3(.969,.984,.967),vec3(.653,.867,.947),ledge);
   vec3 tint=mix(room,glass,.403+.16*ledge+.351*fresnel-.212*awake);
   return tint*reveal;
}
`
