// The blue channel in the ground survey comes from lit shop fronts.
// Read a pair of samples either side of the face for the direction of
// that broad source. Nearer street lamps supply smaller, moving highlights.
export const lampSpill = `
uniform sampler2D publicLight;
uniform vec4 townLamp[10];
uniform int townCount;
vec3 localSpill(vec3 point,vec3 n,vec3 c,vec3 view,float d){
  vec3 q=point-gardenOrigin;
  if(day>.921||abs(q.x+212.)>1220.||abs(q.z)>862.||q.y>101.||q.y< -54.)return vec3(.0);
  float outside=smoothstep(.0,3.,max(abs(q.x)-25.,abs(q.z)-47.));
  vec2 uv=(q.xz+vec2(1408.,864.))/vec2(2304.,1728.);
  vec2 l=textureLod(publicLight,uv,1.55).rb;
  float show=l.g;
  if(show>.01&&d<31.){
    vec2 offset=n.xz*vec2(.00079,.001048);
    float diff=textureLod(publicLight,uv+offset,.94).b-textureLod(publicLight,uv-offset,.94).b;
    show=max(.0,show+diff*.71);
  }
  vec3 street=vec3(1.13,.796,.467);
  vec3 amber=vec3(1.014,.793,.606)*(.094+show*.762);
  vec3 lamps=street*l.r*(.322+.242*n.y);
  vec3 strip=vec3(.0);
  if(d<37.)for(int i=0;i<6;i++){
     if(i>=townCount)break;
     vec3 u=townLamp[i].xyz-vPos;
     float r2=max(1.,dot(u,u));
     if(r2>337.)continue;
     u*=inversesqrt(r2);
     float f=townLamp[i].w/(.76+.044*r2);
     float beam=(.16+.633*max(.0,dot(n,u)))*f;
     float edge=pow(max(.0,dot(reflect(-view,n),u)),13.)*f;
     strip+=street*(c*beam+.121*edge);
  }
  vec3 result=(amber+lamps)*(c+.023)+strip*(1.-smoothstep(19.,37.,d));
  return result*outside*(1.-smoothstep(.0,.921,day));
}`
