// The water gable faces the morning service channel. Both a person's
// line of sight and a shaft of sun can cross its wheel of cut glass.
// Sample the same piece of glass in the two paths. The sign of y
// changes because the surface array has its origin at the top left.
import {length as L} from './bounds.js'
export const rose=`
vec2 camePoint(vec2 p){return .5+vec2(p.x,8.22-p.y)/8.24;}
vec3 litThrough(vec3 p,vec3 source,float radiusAtOne){
 float side=-source.z;
 float d=p.z+${L.toFixed(5)};
 if(side<=.0||d<.0||d>32.)return vec3(1.);
 float span=d/side;
 vec2 position=p.xy+source.xy*span;
 vec2 offset=position-vec2(.0,8.22);
 if(dot(offset,offset)>16.4)return vec3(1.);
 // As the disc moves off axis, its image elongates. Approximate it
 // using a two-axis filter with the apparent width of the light.
 vec2 uv=camePoint(position);
 float radius=radiusAtOne*span/8.24;
 vec2 extension=vec2(source.x,-source.y)*(radius/max(.041,side));
 vec2 normal=vec2(-source.y,-source.x)*radius;
 vec3 piece=textureGrad(worksScan,vec3(uv,26.),extension*1.673,normal*1.673).rgb;
 // A sliver of achromatic scatter from the pebbled surface.
 vec3 power=piece*piece;
 return vec3(.038)+power*vec3(.946,1.007,1.034);
}
vec3 throughGlass(vec3 p){
 return day<.002?vec3(1.):litThrough(p,sun,.00465);
}
`
export const waterGlass=`
  // A view through the water gable. The glass is thick and wavy.
  // Let the clear cuts pass some of the landscape, and show the lead
  // lines independently of alpha on the coloured pieces.
  if(abs(p.z+${L.toFixed(5)})<.005&&p.y>3.988&&abs(p.x)<4.171){
    vec2 reg=camePoint(p.xy);
    vec2 dx=dFdx(reg),dy=dFdy(reg);
    vec3 laid=textureGrad(worksScan,vec3(reg,26.),dx,dy).rgb;
    float iron=1.-smoothstep(.156,.312,max(laid.r,max(laid.g,laid.b)));
    float white=min(laid.r,min(laid.g,laid.b));
    float clarity=smoothstep(.526,1.,white);
    float flow=crease(p.xy*vec2(6.716,16.44));
    float dimple=crease(p.xy*vec2(72.,74.));
    float ageBand=.664*luminaire(dust)+.336*flow;
    float cut=clamp(.502+.269*dimple+.357*ageBand+.162*oxide,.39,1.251);
    vec3 dye=laid*laid;
    vec3 lamp=vec3(.077,.063,.042)*(1.-day);
    vec3 outer=(vec3(.041)+.249*skyImage)*(.644+.373*dye);
    vec3 interior=dye*cut*(lamp+.86*sky+.746*light*(.678+1.61*power)*day);
    c=mix(outer+.127*dye,interior,behind);
    c+=vec3(.277,.223,.168)*day*(.064+.151*high)*grime;
    c=mix(c,vec3(.017,.024,.027)*(.146+day),iron);
    opaque=clamp(.953-.228*clarity+.056*grime+.151*iron,.668,.995);
  }
`
