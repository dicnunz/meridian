// Box tops use the existing colour attribute to carry plan dimensions
// and a fixed palette seed. This keeps the building draw count unchanged
// and the courses aligned when a simpler tower replaces a near model.
export function roofing(w, d, key, style) {
  const u = Math.round(w * 6),
    v = Math.round(d * 6)
  return [(u << 16) | (v << 8) | (key & 255), style]
}

export const roofingMaterial = `
vec3 roofCover(vec3 data,vec2 uv,float m){
  vec3 word=floor(data*255.+.5);
  vec2 plan=word.xy/6.;
  vec2 q=(uv-.5*plan)*vec2(1.,-1.);
  vec2 size=plan*.5;
  float index=word.z;
  float k=fract(index*.6173);
  float d=length(vPos);
  float aa=clamp(.00079*d,.006,1.17);
  float far=1.-smoothstep(.18,1.214,aa);
  float near=1.-smoothstep(59.,235.,d);
  vec2 rim=size-abs(q);
  float edge=min(rim.x,rim.y);
  float joint=1.-smoothstep(.029,.083+aa,edge);
  float weather=1.-smoothstep(.0,.671+1.53*aa,edge);
  vec2 seam=abs(fract(uv*.714+.5)-.5);
  float cracks=1.-smoothstep(.007,.026+aa,min(seam.x,seam.y));
  float spot=noise(uv*.373+vec2(index,3.));
  vec3 hot=mix(vec3(.392,.418,.423),vec3(.709,.672,.561),k);
  hot*=.946+.146*spot+.063*(hash(floor(uv*.714))-.5)*near;
  hot*=1.-.24*weather-.218*cracks*near;
  if(m==239.){
    // The terrace is also the roof of the elevator lobby. Preserve a
    // clear strip leading from the lift and the full central walkway.
    vec3 stone=mix(vec3(.609,.544,.438),vec3(.771,.742,.647),k);
    vec2 border=abs(q)-size*vec2(.776,.728);
    float band=max(border.x,border.y);
    float ribbon=(1.-smoothstep(.082,.116+aa,abs(band)));
    float path=1.-smoothstep(1.603,1.859+aa,abs(q.y));
    float cover=(1.-smoothstep(-.17,.084+aa,band))*(1.-path);
    vec3 inside=mix(stone,vec3(.501,.407,.303),cover*.528);
    hot=inside*(.972+.086*spot-.24*cracks*near-.23*weather);
    hot*=1.-ribbon*.324*far+.034*path*far;
    // Keep the same pergola spacing, light maple battens and four
    // corner gardens when the detailed furnishings are out of range.
    vec2 deck=abs(q)-vec2(0.,size.y*.581);
    vec2 rest=abs(deck)-vec2(size.x*.489,1.87);
    float roof=1.-smoothstep(-.09-aa,.07+aa,max(rest.x,rest.y));
    vec2 boxes=abs(abs(q)-size*.775)-size*.076;
    float plant=1.-smoothstep(-.14-aa,.617+aa,max(boxes.x,boxes.y));
    float slats=1.-smoothstep(.53-aa,.61+aa,abs(fract(q.x/.297)-.5)*2.);
    float shadow=1.-smoothstep(-.53,.584+aa,max(rest.x,rest.y));
    hot*=1.-.373*shadow;
    vec3 wood=mix(vec3(.546,.328,.194),vec3(.792,.597,.432),k);
    float garnish=smoothstep(.642,.717,noise(uv*2.391+index));
    vec3 garden=mix(vec3(.112,.228,.096),vec3(.323,.457,.187),spot);
    garden+=vec3(.32,.173,.019)*garnish*far;
    hot=mix(hot,wood,roof*(.502+.437*slats));
    hot=mix(hot,garden,plant);
    if(near>.001)hot=surface(hot,uv,61.);
    return hot;
  }
  if(m==238.||m==240.){
    // Ventilation banks. Two long channels under a raised edge enclose
    // the fans. The fan grille disappears before it becomes subpixel.
    vec2 count=m==240.?vec2(1.):vec2(2.,3.);
    vec2 tile=plan/count;
    vec2 cell=fract(uv/tile)-.5;
    vec2 hub=cell*tile;
    float fan=min(tile.x,tile.y)*.376;
    float radius=length(hub);
    hot=mix(vec3(.366,.391,.407),vec3(.621,.621,.576),k);
    hot*=.92+.089*spot;
    hot*=1.-.397*smoothstep(.435,.529,max(abs(cell.x),abs(cell.y)))*far;
    float vent=1.-smoothstep(fan-aa,fan+aa,radius);
    vec3 dark=vec3(.127,.156,.179);
    if(near>.01&&vent>.001){
       float bar=1.-smoothstep(.007,.034+aa,abs(fract(hub.x*5.)-.5)*.2);
       float theta=atan(hub.y,hub.x+.00001)+.751*radius;
       float disk=1.-smoothstep(.09,.123+aa,radius);
       float blade=smoothstep(-.41,.47,sin(theta*8.+clock*10.63));
       dark+=(.114*bar+.068*blade+.144*disk)*near;
    }
    hot=mix(hot,dark,vent);
    hot*=1.-.398*weather;
    return hot;
  }
  float cap=1.-smoothstep(.196,.297+aa,edge);
  hot=mix(hot,vec3(.242,.287,.294),cap*.867);
  hot*=1.-.42*joint;
  if(d<124.){
    hot=surface(hot,uv,60.);
  }
  if(m==237.){
     vec2 signAxis=mix(vec2(-1.),vec2(1.),step(vec2(.5),mod(floor(index*vec2(1.,.5)),2.)));
     vec2 tower=plan*vec2(.12,.08)*signAxis;
     vec2 room=q-tower;
     vec2 span=plan*vec2(.21,.285);
     vec2 dr=abs(room)-span;
     float edge=max(dr.x,dr.y);
     float shade=(1.-smoothstep(-.15,1.86+aa,edge));
     vec2 fall=3.77*sun.xz/max(.297,sun.y);
     float t=clamp(-dot(room,fall)/max(.1,dot(fall,fall)),.0,1.);
     dr=abs(room+fall*t)-span;
     float projected=1.-smoothstep(.0,.41+aa,max(dr.x,dr.y));
     hot*=1.-.524*max(.526*shade,projected*day*smoothstep(61.,111.,d));
     if(d>791.){
       float hood=1.-smoothstep(-.413-aa,.38+aa,edge);
       hot=mix(hot,vec3(.291,.341,.362),hood*smoothstep(791.,2020.,d));
     }
  }
  if(m==236.||mod(floor(index*.25),2.)>.5){
     float side=mod(index,2.)>.5?-1.:1.;
     vec2 q0=q-vec2((m==237.?.286:.19)*side*plan.x,.0);
     vec2 extent=plan*vec2(m==237.?.112:.184,.348);
     vec2 dr=abs(q0)-extent;
     float outer=max(dr.x,dr.y);
     float frame=1.-smoothstep(-.1-aa,.11+aa,outer);
     vec2 strip=fract((q0+extent)/extent*vec2(1.,4.));
     float grid=max(abs(strip.x-.5),abs(strip.y-.5));
     float bars=smoothstep(.43,.494,grid);
     vec3 solar=mix(vec3(.112,.182,.213),vec3(.169,.237,.278),k);
     solar*=.796+.316*strip.y*far;
     vec3 panel=mix(solar,vec3(.561,.577,.554),bars*far);
     float line=1.-smoothstep(.0,.169+aa,abs(outer));
     hot=mix(hot,panel,frame);
     hot+=line*.093;
  }
  return hot;
}
`
