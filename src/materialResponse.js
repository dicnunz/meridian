// Per-face surface information for the close architecture. Measurements
// are in metres and survive it being streamed in smaller view batches.
export const finishVertex = `
attribute vec4 facet;
attribute vec3 roundNormal;
varying vec4 profileData;
varying vec3 arcNormal;
void readProfile(){
  arcNormal=mat3(modelMatrix)*roundNormal;
  profileData=vec4(facet.xy*(1./1024.),facet.z*(1./4096.),facet.w);
}
`
export const surfaceLighting = `
varying vec4 profileData;
varying vec3 arcNormal;
uniform float finishWeight;
vec3 normaliseSafe(vec3 a){
  return a*inversesqrt(max(1.e-22,dot(a,a)));
}
// A compact microfacet lobe. Geometry and Fresnel are evaluated in
// incident space so a panel catches a long glint at a grazing angle.
float sheenTerm(vec3 n,vec3 v,vec3 l,float roughness){
  vec3 h=normaliseSafe(l+v);
  float nl=max(.0,dot(n,l)),nv=max(.01,dot(n,v)),nh=max(.0,dot(n,h));
  float a=roughness*roughness;
  float alpha=a*a;
  float base=nh*nh*(alpha-1.)+1.;
  float k=max(.024,a*.56);
  float facing=max(.0,dot(v,h));
  float fresnel=.037+.963*pow(1.-min(1.,facing),5.);
  float visibility=nl/(mix(nl,1.,k)*mix(nv,1.,k));
  return min(1.29,.117*alpha*fresnel*visibility/max(.0000001,base*base));
}
bool responds(float m){
  return (m>=300.&&m<386.)||m<5.||m==8.||m==9.||m==10.||m==11.||m==13.||m==14.||m==15.||m==18.||
    (m>=50.&&m<=65.)||m==69.||m==76.||m==79.||m==82.||
    (m>=236.&&m<=240.)||m==86.||m==90.||m==91.;
}
vec3 architecturalLight(vec3 pigment,vec2 uv,float material,float sunlight,float shade,float indirectBlend){
  vec3 original=lit(pigment)*shade;
  if(finishWeight<.001 || profileData.w<.5 || !responds(material))return original;
  float far=length(vPos);
  if(far>611.)return original;
  vec3 dx=dFdx(vPos),dy=dFdy(vPos),view=-vPos/max(.0001,far);
  vec3 face=normaliseSafe(cross(dx,dy));
  if(dot(face,view)<0.)face=-face;
  vec3 normal=face;
  if(dot(arcNormal,arcNormal)>.03){
    vec3 curved=normaliseSafe(arcNormal);
    normal=dot(curved,view)<-.04?-curved:curved;
  }
  float form=floor(profileData.w+.5);
  vec2 size=profileData.xy;
  float paint=material==.0||material==14.?1.:.0;
  bool metallic=material==9.||material==65.||material==79.||material==15.;
  bool timber=material==1.||material==3.||material==4.||(material>=50.&&material<54.);
  bool satin=(material>=316.&&material<=319.)||material==300.||material==57.||material==54.||material==55.||material==56.;
  float rough=metallic?.356:timber?(material==51.?.438:.586):satin?.53:.732;
  if(material==384.||material==385.)rough=.268;
  if(paint>.5)rough=mix(.448,.79,smoothstep(.13,1.52,min(size.x,size.y)));
  float grain=.5;
  float wear=0.;
  vec3 albedo=pigment;
  float close=1.-smoothstep(37.,87.,far);
  if(form>=2.){
    // Remove most of the fixed face brightness of the distant model.
    float fixedTone=clamp(profileData.z,.44,1.33);
    albedo/=mix(1.,fixedTone,form==3.?.62:.857);
  }
  // The travelling view shares the diffuse, roughness and specular model.
  // Its subpixel details have already been filtered down to a fraction of a
  // pixel. Omit the three tangent-space derivatives and two atlas reads.
  #ifndef ECONOMY
  if(close>.0 && size.x>.001 && size.y>.001){
    vec2 a=dFdx(uv),b=dFdy(uv);
    float signUV=sign(a.x*b.y-a.y*b.x);
    vec3 u=normaliseSafe((dx*b.y-dy*a.y)*signUV);
    vec3 v=normaliseSafe((dy*a.x-dx*b.x)*signUV);
    vec2 footprint=abs(a)+abs(b);
    if(form>6.){
      float turn=(clamp(uv.x/size.x,.0,1.)-.5)*6.283185/(form-4.);
      normal=normaliseSafe(face+u*tan(turn)*close);
    }else if(form==2.||form==3.){
      float r=clamp(.019*min(size.x,size.y)+.0017,.0006,.019);
      vec2 roll=max(vec2(r),footprint*.684);
      vec2 edge=min(uv,size-uv);
      vec2 band=(1.-smoothstep(vec2(.0),roll,max(vec2(.0),edge)))*min(vec2(1.),r*1.62/roll);
      band*=step(vec2(.00001),edge)*step(footprint,size*.25);
      if(form==3.)band.x=0.;
      vec2 curve=sign(uv-size*.5)*band;
      normal=normaliseSafe(face+.958*close*(curve.x*u+curve.y*v));
      wear=max(band.x,band.y)*close;
      rough=mix(rough,.324,wear);
    }
    if(paint>.0||metallic||material==4.||material==8.){
      // Read photographic relief and base colour in the same tangent
      // frame. Wide panels use plaster, narrow painted rails use metal.
      bool sheet=metallic||(paint>.5&&min(size.x,size.y)<.32);
      vec2 cell=material==4.?vec2(1.,1.):sheet?vec2(2.,0.):material==8.?vec2(2.,0.):vec2(0.,1.);
      float scale=sheet?.851:material==8.?1.751:1.239;
      vec2 q=uv/scale+vec2(.061,.732);
      vec2 tile=(cell+fract(q)*.95+.025)*.25;
      vec3 raw=textureGrad(mill,tile,.2375*a/scale,.2375*b/scale).rgb;
      vec2 waves=textureGrad(relief,tile,.2375*a/scale,.2375*b/scale).xy*2.-1.;
      grain=dot(raw,vec3(.28,.63,.09));
      float surface=sheet?.259:material==4.?.358:.591;
      albedo*=1.+surface*close*(grain-.5);
      float weight=sheet?.347:.536;
      normal=normaliseSafe(normal+weight*close*(u*waves.x+v*waves.y));
      rough=clamp(rough+.581*(.49-grain)*close,.244,.911);
      albedo=mix(albedo,vec3(.63,.596,.538),wear*grain*.146);
    }
  }
  #endif
  float key=day*(1.-.82*storm);
  float visibility=clamp(1.-(1.-sunlight)/max(.042,.494*(.6+.4*day)*(1.-storm*.76)),.0,1.);
  float nl=max(.0,dot(normal,sun));
  float upward=.5+.5*normal.y;
  vec3 sky=vec3(.303,.377,.489)+vec3(.241,.283,.329)*upward;
  // A little warm return from pavement and soil under overhangs.
  sky+=vec3(.145,.102,.046)*(1.-upward);
  sky+=vec3(.032,.012,-.007)*gold;
  vec3 warmth=vec3(1.11,1.012,.931)+vec3(.138,.012,-.188)*gold;
  vec3 sunlightColour=warmth*warmth*nl*visibility*1.427;
  vec3 shape=sqrt(sky*sky+sunlightColour);
  vec3 overcast=vec3(.836+.159*normal.y);
  vec3 radiance=mix(overcast,shape,key);
  float geometry=clamp(shade/max(.18,sunlight),.12,1.236);
  vec3 base=lit(albedo);
  vec3 diffuse=base*radiance*geometry;
  if(indirectBlend>.0){
    vec3 local=chamberLight(albedo,base,sunlightColour,normal,view,material);
    diffuse=mix(diffuse,local,indirectBlend);
  }
  vec3 outLight=diffuse;
  if(close>.0){
    float rim=1.-min(1.,abs(dot(normal,view)));
    float reflectivity=(metallic?.182:.021)+(1.-rough)*.51*pow(rim,4.);
    float specular=sheenTerm(normal,view,sun,rough);
    vec3 shine=warmth*specular*key*visibility;
    vec3 ray=reflect(-view,normal);
    vec3 environment=mix(vec3(.149,.125,.109),vec3(.51,.632,.758),smoothstep(-.41,.53,ray.y));
    #ifndef ECONOMY
    if(metallic && far<32. && rough<.62){
      vec3 probe=lightProbe(ray,rough*5.51);
      environment=mix(environment,probe,.68*(1.-smoothstep(15.,32.,far)));
    }
    #endif
    shine+=environment*reflectivity*(.28+.72*day)*(1.-.612*indirectBlend);
    if(material==384.||material==385.){
      float rimGloss=pow(1.-clamp(dot(normal,view),.0,1.),3.);
      vec3 window=vec3(.784,.937,1.17)*smoothstep(-.4,.51,ray.y)*day;
      float hotspot=pow(clamp(dot(ray,normalize(vec3(.38,.81,-.44))),.0,1.),21.);
      shine+=window*(.106+.42*rimGloss)+vec3(.89,.573,.254)*hotspot;
    }
    if(satin)shine+=albedo*(.159*pow(rim,3.)*(.38+.62*day));
    outLight=sqrt(diffuse*diffuse+shine*shine*close*geometry);
  }
  return mix(original,outLight,finishWeight*(1.-smoothstep(194.,610.,far)));
}
`
