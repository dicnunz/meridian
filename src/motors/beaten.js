// The contact solver provides three material-space points per car.
// xy is the centre of the strike, zw the inward plastic displacement.
// Scrape length is independent of penetration, so that a shallow side
// swipe can leave a long line without collapsing the entire door.
const uniforms = `
#ifndef PLATOON
uniform vec4 crush0,crush1,crush2;
uniform vec3 scrapes;
`
// The stamping tool has a rounded rectangular profile. Both the skin
// and its supports share the same displacement, including the masks
// used by the glass and shadow passes. Differentiate the press and
// the upward fold so that a bent bonnet changes its reflection too.
export const creases =
  uniforms +
  `
void foldMetal(vec4 mark,float slide,vec3 rest,inout vec3 p,inout vec3 n){
  float amount=length(mark.zw);
  if(amount<.0001)return;
  vec3 dir=vec3(mark.z/amount,0.,mark.w/amount);
  vec3 across=vec3(-dir.z,0.,dir.x);
  vec3 rel=rest-vec3(mark.x,.511,mark.y);
  float dx=dot(rel,dir);
  float dz=dot(rel,across);
  float along=.377+2.41*amount;
  float width=.39+2.558*amount+.361*slide;
  float height=.498+1.41*amount;
  vec3 unit=vec3(1./along,1./height,1./width);
  vec3 d=vec3(max(0.,dx-.027),rel.y,dz)*unit;
  float m=1.-dot(d,d);
  if(m<=0.)return;
  vec3 grad=-2.*d*unit;
  float press=m*m*(1.45-.45*m);
  float dp=m*(2.9-1.35*m);
  // Two ridges where the upper sheet folds as the bumper travels
  // back. Keep the nearest corner of the valance close to the ground.
  float cap=clamp((rel.y+.044)*2.333,0.,1.);
  float gain=cap*cap*(3.-2.*cap);
  float dg=13.998*cap*(1.-cap);
  // Triangular ridges, rounded along the line of the fold. One travels
  // back along the bonnet seam, two smaller ones turn along the wing.
  mat3 hinge=mat3(1.,.219,-.468, -.297,1.,.157, .189,-.302,1.);
  vec3 bends=hinge*vec3(dx,rel.y,dz)-vec3(.295,.089,.043);
  vec3 miter=sqrt(bends*bends+vec3(.000118,.000043,.000096));
  vec3 gain3=vec3(3.47,5.361,3.366);
  vec3 edge=max(vec3(0.),1.-gain3*miter);
  vec3 slopes=vec3(.476,-.113,.132);
  float buckle=amount*(.028+dot(edge*edge*(2.-edge),slopes));
  vec3 db=-amount*((gain3*slopes*edge*(4.-3.*edge)*bends/miter)*hinge);
  vec3 dc=grad*dp;
  float layer=amount*(1.-.216*gain);
  vec3 da=dc*layer-vec3(0.,amount*.216*dg*press,0.);
  vec3 dh=dc*gain*buckle+press*(gain*db+vec3(0.,dg*buckle,0.));
  float weight=clamp(1.-.5*length(p-rest),.58,1.);
  p+=(dir*layer+vec3(.0,gain*buckle,.0))*press*weight;
  // Cofactors of the deformed tangent frame. This stays perpendicular
  // even at grazing incidence where a first-order solution falls short.
  vec3 x=dir*(1.+da.x)+vec3(.0,dh.x,.0);
  vec3 y=dir*da.y+vec3(.0,1.+dh.y,.0);
  vec3 z=dir*da.z+vec3(.0,dh.z,.0)+across;
  n=cross(y,z)*dot(n,dir)+cross(z,x)*n.y+cross(x,y)*dot(n,across);
}
#endif
`
// A broad patch of missing lacquer surrounds individual fine scratches.
// All of this lives in pre-deformation coordinates so the pattern moves
// with the metal and stays stable as the camera revolves.
export const paintLoss =
  uniforms +
  `
void abrasion(vec4 mark,float scrape,vec3 pos,float id,float px,
  inout vec3 c,inout vec3 emission,inout float alpha){
  float depth=length(mark.zw);
  if(depth<.0001)return;
  vec2 f=mark.zw/depth;
  vec2 r=pos.xz-mark.xy;
  float h=pos.y-.525;
  float s=dot(r,f);
  float a=f.x*r.y-f.y*r.x;
  float width=.17+1.877*depth+.633*scrape;
  float reach=.284+1.665*depth;
  vec3 local=vec3(s/reach,h/(.303+depth*1.09),a/width);
  float wall=dot(local,local);
  if(wall>=1.13)return;
  float mask=clamp(1.-wall,0.,1.);
  float lens=float(id==51.||id==124.||id==127.||id==159.);
  bool lamp=id==52.||id==54.||id==57.||(id>=126.&&id<=130.);
  if(lamp){
    float failure=smoothstep(.087,.119,depth)*(1.-smoothstep(.0,.021,
      sqrt(1.57*s*s+a*a)-(.116+1.838*depth)));
    emission*=1.-failure;
    c*=1.-.58*failure;
  }
  if(mask<=0.)return;
  vec2 uv=vec2(a-.301*s,h+.188*s);
  float warp=noise(uv*vec2(11.,23.));
  float grain=noise(uv*vec2(173.,309.));
  // Sliding contact scrapes narrow parallel lines. In a direct hit
  // the lacquer fractures into much shorter tears along the creases.
  float raked=uv.y+.046*uv.x+.011*warp+.021*uv.x*uv.y;
  vec2 paint=vec2(uv.x*(1.-.741*scrape),raked);
  float patchy=noise(vec2(17.6*paint.x,19.22*raked));
  float scratchY=raked+.029*uv.x*(patchy-.51)+.00118*grain;
  float stretch=.58+.42*(1.-scrape);
  float streak=noise(vec2(paint.x*17.6,scratchY*263.));
  float feather=noise(vec2(paint.x*41.,scratchY*471.));
  float cut=noise(vec2(paint.x*8.,scratchY*91.));
  float hair=noise(vec2(paint.x*9.+18.,(scratchY*1.142+uv.x*.017)*735.));
  float scar=.451*patchy+.259*grain+.29*feather;
  float rub=.386*streak+.337*cut+.277*scar;
  float stress=mask*clamp(.277+3.523*depth+.337*scrape,.0,1.);
  float micro=1.-smoothstep(.001,.018,px);
  float patchLoss=smoothstep(.756,.872,rub+.156*stress);
  float exposed=smoothstep(.758,.815,.489*cut+.364*scar+.147*streak+.114*stress);
  float bare=stress*max(.85*patchLoss,exposed*stretch);
  float trace=smoothstep(.731,.842,.56*hair+.31*streak+.13*grain+.089*stress);
  float loss=clamp(bare+.647*trace*stress*micro,.0,1.);
  if(id==56.)loss*=.178;
  if(id!=49.&&id!=50.&&id!=53.&&id!=157.&&id!=158.)loss*=.572;
  vec3 alloy=vec3(.468,.494,.503)*(.53+.947*streak+.338*feather);
  if(lens>.0){
     // A shattered laminate catches light along the broken edges.
     vec2 d=uv*31.+vec2(71.6,23.77);
     vec2 cell=floor(d), sub=fract(d);
     vec2 dist=vec2(3.);
     for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){
        vec2 k=vec2(float(i),float(j));
        vec2 seed=fract(vec2(1031.37,103.74)*dot(cell+k,vec2(.236157,.121755)));
        vec2 g=k+.146+.708*seed-sub;
        float v=dot(g,g);
        dist=vec2(min(v,dist.x),min(max(v,dist.x),dist.y));
     }
     float stressLine=1.-smoothstep(.011,.058+px*17.,dist.y-dist.x);
     stress*=smoothstep(.052,.256,depth);
     loss=max(.443*loss,stress*(.121+.981*stressLine));
     alpha+=loss*(1.-alpha);
  }
  c*=1.-.551*stress*smoothstep(.454,.725,.647*scar+.353*cut);
  c=mix(c,alloy,loss);
  c*=1.-stress*(.124+.126*grain);
  emission*=1.-clamp(.311*stress+.66*loss,.0,.95);
}
#endif
`
