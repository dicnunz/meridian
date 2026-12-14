// The body of each wall is in the ordinary town mesh. The same uniforms
// move both leaves of the closest door in the image and shadow passes.
export const doorSlide = `
uniform vec4 portal;
void slideDoor(inout vec3 world,inout vec4 colour){
  if(colour.a<92.||colour.a>95.)return;
  vec2 q=world.xz-portal.xy;
  if(abs(q.x)<.26&&abs(q.y)<.967)world.z+=sign(q.y)*portal.z;
  colour.w=colour.w==92.?51.:colour.w==93.?14.:colour.w==94.?5.:0.;
}
`
export const indoorLight = `
uniform vec4 focusHouse,homePlan,arcade,hallSpan,roofLine;
uniform float roofDepth;
float spill(vec3 p,float k){return 1./(1.+k*dot(p,p));}
void interiorLight(vec3 place,vec3 c,float m,inout float shade,inout vec3 emission){
  vec3 garden=place-roofLine.xyz;
  if(roofDepth>.0&&abs(garden.z)<roofDepth+.18&&abs(garden.x)<roofLine.w+.48&&garden.y>-.216&&garden.y<4.15){
    float pergola=abs(garden.z)-roofDepth*.581;
    float column=abs(garden.x)-roofLine.w*.497;
    float light=spill(vec3(column,garden.y-2.64,pergola),.371);
    float strip=spill(vec3(max(.0,column),garden.y-2.97,abs(pergola)-1.483),.633);
    float cool=spill(vec3(abs(garden.x)-roofLine.w,garden.y-.92,garden.z),.269);
    float base=length(max(vec2(abs(garden.x)-roofLine.w*.442,abs(pergola)-.297),vec2(.0)));
    float contact=1.-.36*(1.-smoothstep(.0,.414,base))*(1.-smoothstep(.0,.389,garden.y));
    shade*=contact;
    emission+=c*contact*(1.-.839*day)*(vec3(1.,.747,.497)*(.123+1.379*light+.873*strip)+vec3(.51,.77,.93)*cool);
    return;
  }
  vec3 hall=place-arcade.xyz;
  if(abs(hall.x)<hallSpan.x+.11&&abs(hall.z)<hallSpan.y&&hall.y>-.083&&hall.y<arcade.w+.09){
    vec2 space=hallSpan.xy-abs(hall.xz);
    float window=smoothstep(-5.,.0,-space.y);
    vec2 grid=vec2(abs(hall.x)-hallSpan.x*.453,mod(hall.z+2.49,4.98)-2.49);
    float spot=spill(vec3(grid,hall.y-arcade.w+.759),.451);
    float bar=spill(vec3(grid.y,abs(hall.x)-1.756,hall.y-arcade.w+.23),.478);
    float edge=min(space.x,min(.78+space.y,min(hall.y+.34,arcade.w-hall.y+.23)));
    float ao=.678+.322*smoothstep(.0,1.325,edge);
    if(hall.y<.371){
      vec2 offset=abs(hall.xz)-hallSpan.xy*vec2(.551,.546);
      vec2 footprint=vec2(2.076,.832);
      if(hallSpan.z==0.){
        offset.y=abs(hall.z)-hallSpan.y*.481;
        footprint=vec2(min(3.319,hallSpan.x*.281),.123);
      }else if(hallSpan.z==1.){
        footprint=hall.x*hallSpan.w>0.?vec2(.267*hallSpan.x,.624):vec2(1.33,1.471);
      }else if(hallSpan.z==2.){
        footprint=hallSpan.xy*vec2(.252,.241);
        offset.x-=hallSpan.x*.016;
      }
      float radius=length(max(abs(offset)-footprint,vec2(.0)));
      ao*=1.-.518*(1.-smoothstep(.0,.613,radius))*(1.-smoothstep(.027,.344,hall.y));
    }
    float light=.267+.511*spot+.467*bar+.192*window;
    shade=mix(.51+.247*window,shade,.52)*ao;
    vec3 tint=mix(vec3(1.,.768,.541),vec3(1.,.946,.856),.43*day);
    emission+=c*ao*(light*tint*(1.37-.621*day)+vec3(.42,.51,.686)*day*(.036+.316*window));
    if(m==91.)emission+=vec3(1.117,.894,.619);
    return;
  }
  vec3 u=place-focusHouse.xyz;
  if(abs(u.x)>4.327||abs(u.z)>5.347||u.y<-.034||u.y>3.299+homePlan.y*3.28){
    if(m==91.)emission+=vec3(1.,.717,.426)*.768;
    return;
  }
  vec3 p=vec3(u.z*focusHouse.w*homePlan.x,u.y,-u.x*focusHouse.w);
  float level=step(3.233,p.y)*homePlan.y;
  p.y-=level*3.28;
  float lamp=homePlan.z;
  float living=homePlan.w;
  float roof=3.08;
  float d=min(5.337-abs(p.x),4.343-abs(p.z));
  float edge=min(min(p.y+.083,roof+.034-p.y),d);
  float ao=.71+.29*smoothstep(-.16,.379,edge);
  float window=spill(vec3(abs(p.x)-3.36,p.y-1.73,abs(p.z)-4.37),.51);
  float west=spill(vec3(abs(p.x)-5.33,p.y-1.71,abs(p.z)-2.25),.56);
  vec3 glow=vec3(.82,.954,1.)*day*(.088+.32*window+.253*west);
  vec3 lamp1=level>.5?vec3(-1.953,2.55,2.601):vec3(living,2.56,.73);
  vec3 lamp2=level>.5?vec3(-2.797,2.58,-2.08):vec3((homePlan.y>.5?1.621:-sign(living)*2.32),2.55,-1.28);
  vec3 stand=level>.5?vec3(-4.47,1.238,-.857):vec3(4.989*sign(living),1.128,2.395);
  float light=1.18*spill(p-lamp1,.546)+.839*spill(p-lamp2,.66)+.91*spill(p-stand,2.89);
  if(level>.5)light+=.764*spill(p-vec3(1.571,2.58,2.06),.63);
  float brightness=(.284+1.13*light)*lamp*(1.168-.869*day);
  // Diffuse contact with the floor underneath each large item. Crossfade
  // at the skirt so that even low rendering scales retain depth cues.
  if(p.y<.267){
    float contact=1.;
    if(level<.5){
      vec2 sofa=max(abs(p.xz-vec2(living,2.38))-vec2(1.442,.509),vec2(.0));
      vec2 low=max(abs(p.xz-vec2(living,.761))-vec2(.823,.327),vec2(.0));
      vec2 table=homePlan.y>.5?vec2(1.664,-.116):vec2(living,-1.149);
      vec2 desk=max(abs(p.xz-table)-vec2(.699,.347),vec2(.0));
      float buffet=max(abs(p.z+3.837)-.373,.0);
      if(homePlan.y<.5)buffet=max(buffet,abs(p.x-living)-2.36);
      contact*=.46+.54*smoothstep(.0,.464,length(sofa));
      contact*=.672+.328*smoothstep(.0,.375,length(low));
      contact*=.601+.399*smoothstep(.0,.527,length(desk));
      contact*=.548+.452*smoothstep(.0,.39,buffet);
    }
    if(level>.5||homePlan.y<.5){
      vec2 bed=max(abs(p.xz-vec2(-3.741*sign(living)*(1.-2.*level),-2.19))-vec2(1.17,1.094),vec2(.0));
      contact*=.389+.611*smoothstep(.0,.516,length(bed));
      vec2 work=max(abs(p.xz-vec2(-3.133*sign(living)*(1.-2.*level),3.717))-vec2(.981,.392),vec2(.0));
      contact*=.65+.35*smoothstep(.0,.46,length(work));
    }
    ao*=mix(contact,1.,smoothstep(.069,.257,p.y));
  }
  shade=mix(.49+.12*window+.11*west,shade,.415)*ao;
  emission+=(glow+vec3(1.,.748,.439)*brightness)*c*ao;
  if(m==91.)emission+=vec3(1.214,.89,.517)*lamp;
}
`
