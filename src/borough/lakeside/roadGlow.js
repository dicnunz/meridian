// One near-field source is enough here. Over the full timetable the
// closest pair of car centres are more than 209 m apart. Project in the
// local tangent frame, including in the section paved by the station.
export const tramPools = `
uniform vec4 capstan,wicket;
vec3 streetcarPool(vec3 c,vec2 p,vec3 view,float wet) {
  if(wicket.z<.001)return c;
  vec2 delta=p-capstan.xy;
  float d2=dot(delta,delta);
  if(d2>1764.)return c;
  float z=dot(delta,capstan.zw);
  float x=delta.x*capstan.w-delta.y*capstan.z;
  float w=abs(x),h=abs(z);
  if(w>12.||z< -14.)return c;
  float lamp=(.115+.885*(1.-day+.394*storm))*wicket.z;
  vec3 pale=vec3(.991,.755,.412);
  vec3 ruby=vec3(.936,.093,.023);
  if(h<11.&&w<6.4) {
    // A broad occlusion term under the body, a darker rectangle under
    // each truck and the four much smaller contact strips on the rail.
    float edge=max(w-1.016,h-5.981+.31*w);
    float t=abs(h-3.213);
    float carriage=1.-smoothstep(-.52,.984,edge);
    float truck=1.-smoothstep(-.29,.458,max(w-1.067,t-1.236));
    vec2 axle=vec2((w-.731)*8.1,(t-.813)*3.7);
    float foot=max(.0,1.-dot(axle,axle));
    c*=1.-wicket.z*(.423*carriage+.217*truck+.271*foot);
    // The pools closest to the steps follow the opening leaves.
    float porch=abs(h-4.296);
    float door=(1.-smoothstep(.21,1.483,porch))*(1.-smoothstep(.22,1.74,abs(x+1.89)));
    float glass=(1.-smoothstep(.0,1.282,abs(w-1.951)))*(1.-smoothstep(4.95,6.68,h));
    float bar=1.-smoothstep(.021,.19,abs(fract(z*.942)-.5));
    c+=pale*lamp*(glass*(.031-.007*bar)+wicket.x*door*(.166+.031*wet));
  }
  if(z>6.26) {
    float s=z-6.44;
    float angle=w/(1.053+.267*s);
    float throwLight=1.-smoothstep(.24,1.18,angle);
    float beam=throwLight*smoothstep(.0,2.914,s)*(1.-smoothstep(.62,34.,s))/(1.+.105*s);
    c+=pale*lamp*.243*beam;
    if(wet>.0&&s>.0&&angle<1.667){
      vec3 toward=normalize(vec3(-delta.x,1.11,-delta.y)+vec3(capstan.z*6.572,0.,capstan.w*6.572));
      vec3 incident=view*vec3(-1.,1.,-1.);
      float h=pow(max(.0,dot(incident,toward)),73.);
      c+=pale*lamp*wet*h*(.067+.307*throwLight)/(1.+.113*s);
    }
  }else if(z< -6.29&&w<4.21) {
    vec2 r=vec2(w-.431,z+6.912);
    float fade=smoothstep(6.281,6.874,h)*(1.-smoothstep(1.,5.,length(r)));
    float pair=exp(-1.18*r.x*r.x);
    c+=ruby*lamp*(.06+.176*wicket.y)*fade*(.39+.613*pair)*(.621+.486*wet)/(1.+.486*r.y*r.y);
  }
  return c;
}
`
