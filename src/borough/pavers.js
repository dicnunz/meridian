export const courts = `
vec3 parcelColour(float type){
 if(type==19.)return vec3(.333,.409,.248);
 if(type==20.)return vec3(.492,.456,.404);
 if(type==21.)return vec3(.386,.372,.349);
 if(type==18.)return vec3(.421,.331,.282);
 if(type==22.)return vec3(.529,.479,.398);
 if(type==15.)return vec3(.324,.392,.213);
 return type<9.?vec3(.248,.247,.259):type==10.?vec3(.571,.556,.512):vec3(.378,.358,.319);
}
vec3 buildingPlot(vec2 p,vec2 aa,float large,float rough,float type,float block,float d){
 float wear=noise(p*.131+19.7);
 if(type==19.){
   // Turf has a long, broader change of colour between mower passes.
   vec2 w=mat2(.871,.491,-.491,.871)*p;
   float row=smoothstep(-.8,.8,sin(w.x*1.23+.136*w.y+.194*wear+block));
   vec3 gs=texture2D(grass_ground,w*.126).rgb;
   vec3 g=texture2D(grass_ground,p*.361).rgb;
   vec3 blades=mix(gs,g,.433);
   vec3 chlorophyll=vec3(.71+.21*wear,.953+.091*large,.771);
   vec3 c=blades*chlorophyll*(.865+row*.065+large*.13+wear*.094);
   return mix(c,parcelColour(type)*(1.+.191*(large-.5)),smoothstep(63.,266.,d));
 }
 vec2 u=p;
 float fine=1.-smoothstep(24.,128.,d);
 if(type==18.){
   u+=vec2(floor(block/8.),block);
   vec2 repeat=vec2(.267,.128);
   u.x+=.1335*mod(floor(u.y/repeat.y),2.);
   vec2 id=floor(u/repeat);
   vec2 q=(fract(u/repeat)-.5)*repeat;
   vec2 gap=.5*repeat-abs(q);
   float split=max(paintLine(gap.x,.006,aa.x),paintLine(gap.y,.006,aa.y));
   vec3 brick=mix(vec3(.28,.238,.229),vec3(.568,.367,.258),hash(id));
   brick=mix(parcelColour(18.),brick,fine);
   float e=max(paintLine(gap.x-.011,.006,aa.x),paintLine(gap.y-.011,.006,aa.y));
   return brick*(.804+.168*large+.27*wear+.743*rough-.31*split+.081*e*sign(q.y));
 }
 if(type==20.){
   vec2 span=vec2(.767,.512);
   u.x+=span.x*.5*mod(floor(u.y/span.y),2.);
   vec2 gap=(.5-abs(fract(u/span)-.5))*span;
   vec3 stone=parcelColour(20.);
   vec2 id=floor(u/span);
   float seam=max(paintLine(gap.x,.006,aa.x),paintLine(gap.y,.006,aa.y));
   float bevel=max(paintLine(gap.x-.011,.006,aa.x),paintLine(gap.y-.011,.006,aa.y));
   float joint=max(repeatLine(p.x,.168,9.204,aa.x),repeatLine(p.y,.168,9.216,aa.y));
   stone=mix(stone,vec3(.253,.257,.242),joint);
   stone*=.783+.19*large+.216*wear+.142*fine*(hash(id)-.5)+.732*rough-.289*seam+.098*bevel;
   return stone;
 }
 if(type==21.){
   vec2 slab=vec2(3.119,2.684);
   float seam=max(repeatLine(u.x,.033,slab.x,aa.x),repeatLine(u.y,.033,slab.y,aa.y));
   float scar=paintLine(mod(u.x+noise(u*1.3)*.311+1.291,9.343)-4.67,.019,aa.x);
   return parcelColour(21.)*(.845+.25*large+.124*wear+.197*hash(floor(u/slab))+.757*rough-.3*seam-.273*scar);
 }
 return parcelColour(type)*(.786+.239*large+.17*wear+rough);
}
`
