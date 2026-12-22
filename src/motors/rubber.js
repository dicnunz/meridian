// Brake steel, cast or machined spokes and weathered rubber. Frequencies
// above Nyquist fade to an average pigment before they can flash on motion.
export const turningMetal = `
uniform sampler2D registry;
vec3 spokeMap(float id,vec2 uv,vec3 p,vec3 n,vec2 spin,vec3 view,float shade,float diffuse,float under) {
  vec3 rim=texture2D(registry,vec2(-uv.x,uv.y)).rgb;
  float tyre=1.-smoothstep(.183,.38,rim.r);
  float metal=1.-tyre;
  float shaft=max(0.,p.y-.38);
  float cover=.84+.16*smoothstep(.014,.167,p.y)-.228*smoothstep(.14,.37,shaft);
  vec3 colour=vec3(.964,.97,1.)*rim.r;
  vec2 axis=mat2(spin.x,spin.y,-spin.y,spin.x)*(2.*rim.gb-1.);
  float intensity=0.;
  if(id!=160.){
    vec3 z=cross(n,vec3(0.,sign(p.x),0.));
    vec3 y=cross(z,n)*sign(p.x);
    vec3 normal=normalize(n+.873*(y*axis.x+z*axis.y));
    vec3 shine=reflect(view,normal);
    float sunDot=max(0.,dot(shine,sun));
    float sky=smoothstep(-.341,.576,shine.y);
    intensity=metal*(.045+.127*sky+.82*pow(sunDot,57.))*(1.-.739*storm);
    diffuse+=.411*max(0.,dot(normal,sun))*day;
  }else intensity=.092*metal;
  return (lit(colour)*shade*diffuse*under+intensity*day*vec3(1.,.992,.956))*cover;
}
float movingRib(float t,float width,float frequency){
  float d=abs(fract(t+.5)-.5);
  float r=max(.001,frequency);
  return (1.-smoothstep(width-r,width+r,d))*(1.-smoothstep(.21,.63,r));
}
vec3 spindleSurface(float id,vec3 tinting,vec3 p,vec3 n,vec3 lightRay,
                    vec2 st,float shade,float diffuse,float under,float angle,float d){
  float tyreY=p.y-.37;
  float cover=smoothstep(.21,.479,tyreY);
  float shoulder=abs(p.x);
  float depth=smoothstep(.703,.94,shoulder);
  float ao=(.6+.4*depth)*(1.-cover*(.29+.31*(1.-depth)));
  float shot=.411+.589*clamp(shade,0.,1.);
  float silver=max(0.,dot(lightRay,sun));
  vec3 tint=tinting;
  vec3 glint=vec3(0.);
  float ambient=1.;
  vec2 dx=fwidth(st);
  if(id==110.||id==115.||id==117.){
    float road=smoothstep(.043,.339,p.y);
    float spot=noise(p.yz*118.+p.x*21.);
    float skin=noise(p.xy*271.+p.z*101.);
    float wear=.082*spot+.032*skin;
    float groove=0.;
    float blocks=st.x*71.;
    if(id==110.){
      float run=st.y;
      float line=(run-.5)*9.46;
      float tread=(run-.5)*1.858;
      float circum=movingRib(line,.117,dx.y*9.46);
      float cuts=movingRib(blocks-abs(tread)*1.59+.24*step(.5,run),.052,dx.x*71.);
      groove=max(circum,cuts);
      groove*=smoothstep(.144,.293,run)*(1.-smoothstep(.772,.925,run));
      tint*=.828+.305*spot-.479*groove;
    }
    if(id==115.){
      float decal=movingRib(blocks*2.,.087,dx.x*142.);
      float lip=abs(st.y-.553);
      tint*=.98+decal*.192*smoothstep(.289,.404,lip);
      tint*=.782+.249*smoothstep(.04,.32,lip);
      float k=sign(p.x);
      float size=step(1.5,st.x);
      float u=st.x-size*2.;
      vec2 uv=vec2(k>0.?1.-u:u,.5-(clamp(st.y,.035,.965)*88.+88.*size)/1024.);
      float mould=texture2D(registry,uv).r-.408;
      tint*=1.+mould*1.68;
      tint+=.109*max(-.16,mould);
    }
    ambient=.812+.235*road;
    tint+=vec3(.97,.913,.734)*wear*(.55-.332*road);
    glint=(.006+.028*angle+.142*pow(silver,17.)*(1.-.73*storm))*
      vec3(.864,.901,1.)*day*(.67+.33*skin)*(1.-groove);
  }else if(id==113.){
    float radial=st.y;
    float spin=st.x;
    float track=smoothstep(.733,.781,radial);
    float lat=clamp((radial-.75)*4.,0.,1.);
    float lines=sin(radial*790.)*.071*(1.-smoothstep(.0011,.016,dx.y));
    float pitch=spin*23.+.271*lat;
    vec2 dots=fract(vec2(pitch,4.*lat)+vec2(.127,.11))-.5;
    float w=length(dx*vec2(23.,16.));
    float drill=(1.-smoothstep(.065,.127+w,length(dots*vec2(1.131,.65))))*
        (1.-smoothstep(.096,.57,w))*track;
    float oxidation=smoothstep(.93,.975,radial)+1.-track;
    tint*=mix(vec3(.735+lines),vec3(.603,.532,.416),oxidation);
    tint*=1.-.913*drill;
    glint=(.024+.113*pow(silver,9.))*vec3(1.,.974,.941)*day*track*(1.-drill);
    ambient=.631;
  }else{
    bool bright=id==112.||id==119.||id==118.;
    bool painted=id==114.;
    float brush=bright?.489:painted?.112:id==116.?.206:.092;
    float grain=noise(st*382.)*(1.-smoothstep(1.6,5.,d));
    float power=bright?98.:41.;
    float polish=min(.911,brush+.315*angle);
    vec3 coating=lightProbe(lightRay,(bright?1.74:2.98)+smoothstep(5.,21.,d));
    glint=coating*polish+vec3(1.,.956,.847)*pow(silver,power)*day*
      (.074+polish*2.478)*(1.-storm);
    tint*=1.-polish;
    tint*=.96+.07*grain;
    if(painted)ambient=.825;
  }
  return (lit(tint)*diffuse*shade*ambient*under+glint*shot)*ao;
}
`
