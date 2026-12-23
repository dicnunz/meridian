// The side of the high street selects two address slots, one per
// half of a split green. These are the endpoints of the walk in
// eighths of a metre. curve() supplies the same tangent for soles,
// tree clearances and benches.
export const orchardPaint = `
vec4 greenLane(ivec2 base,float u,float v,float edge,float depth,float drift,float turn,bool cut,bool south){
 int slot=(south?11:9)+(cut&&u>=turn?1:0);
 vec3 ink=addressLine(base,slot);
 if(ink.x<1.)return vec4(.0);
 vec2 mouths=ink.xy*16.+vec2(floor(ink.z/16.),mod(ink.z,16.))-2048.;
 float key=mod(dot(mouths,vec2(13.,7.)),71.);
 float t=clamp((v-34.)/(depth-68.),.0,1.);
 float envelope=4.*t*(1.-t);
 float hand=mod(key,2.)*2.-1.;
 float swing=(mod(key,7.)-3.)*1.217;
 float bow=hand*(1.806+.053*key)+swing*(2.*t-1.);
 vec2 gates=mouths*.125;
 float centre=mix(gates.x,gates.y,t*t*(3.-2.*t))+envelope*envelope*bow;
 float slope=drift/depth+(6.*(gates.y-gates.x)*t*(1.-t)+8.*envelope*(1.-2.*t)*bow+2.*swing*envelope*envelope)/(depth-68.);
 return vec4((u-centre)*inversesqrt(1.+slope*slope),edge,key+1.,v);
}
vec3 greenGround(vec3 c,vec4 site,vec2 p,float grain,float d,sampler2D sod){
  float key=site.z-1.;
  float gap=abs(site.x);
  float edge=site.y;
  if(edge<3.18||(gap>3.37&&edge<29.))return c;
  float y=fract(key*.413);
  float wet=storm*.91;
  float cover=noise(p*.0923);
  float tilt=sin(p.x*.214+p.y*.213+key);
  float fine=1.-smoothstep(68.,251.,d);
  float chip=noise(p*1.203)-.5;
  float parcel=smoothstep(29.,45.,edge+.536*chip+2.751*cover);
  if(parcel>.001){
    float weathering=noise(p*.332)*.34+noise(p*.059)*.76;
    vec3 fern=mix(vec3(.232,.324,.135),vec3(.471,.495,.263),.383*y+.681*cover);
    float dry=weathering*(.199+.317*smoothstep(4.,15.,gap));
    fern=mix(fern,vec3(.516,.447,.224),dry);
    float swath=smoothstep(2.048,4.913,gap+chip+.435*cover);
    fern*=.811+.146*swath+.294*weathering;
    float grass=.348;
    if(fine>.001)grass=groundTex(sod,p,3.121).g;
    fern*=mix(1.,.638+1.091*grass,fine)*(.976+.114*chip+.031*tilt+.391*grain);
    fern=mix(fern,fern*vec3(1.26,.973,.806),autumn(p)*.648);
    c=mix(c,fern*lawnFibre,parcel*.964);
  }
  if(gap>3.37)return c;
  float width=.831+.0126*mod(key,17.)+.326*(1.-smoothstep(3.22,7.,edge));
  float earth=.058*sin(site.w*.519+key)+.153*chip+.157*grain;
  float border=gap-width;
  vec3 grit=vec3(.392,.347,.287);
  if(fine>.001)grit=groundTex(gravel_road,p,1.911).rgb;
  float stone=grit.r-.475;
  float cut=border+earth+stone*.328;
  float nearBand=1.-smoothstep(9.,31.,d);
  float clod=0.;
  float crack=0.;
  vec3 loose=vec3(.0);
  if(nearBand>.0){
     vec4 shell=groundTex(gravel_road,p,4.263);
     float stoneFace=shell.r-.475;
     float rug=shell.a-.378;
     clod=(stoneFace+.413*rug)*nearBand;
     float tyre=abs(abs(site.x-.041)-.618);
     float track=smoothstep(.14,.82,.359+cover*.482+chip*1.09);
     crack=(1.-smoothstep(.037,.171,tyre+.246*rug))*track*nearBand;
     cut+=(.314*stoneFace+.618*rug+.071*chip)*nearBand;
     loose=clamp(grit-vec3(.475,.346,.249),vec3(-.202),vec3(.318));
  }
  float trace=abs(gap-.379)-.31;
  float foot=1.-smoothstep(-.081,.42,trace+chip*.212);
  vec3 clay=mix(vec3(.517,.432,.332),vec3(.469,.417,.344),y);
  vec3 stoneBed=clay*(1.+.239*grain+.17*chip+.151*(cover-.5));
  float clear=smoothstep(3.18,4.46,edge);
  stoneBed=mix(stoneBed,grit*vec3(1.126,1.27,1.364),fine*.792);
  stoneBed*=1.+.075*foot+.054*chip-.126*wet;
  float worn=1.-smoothstep(.04,1.41,cut);
  c=mix(c,c*vec3(1.061,.906,.83)*(.941+grain*.552),clear*worn*.754);
  float shoulder=smoothstep(-.523,.173,cut);
  stoneBed*=1.-shoulder*(.119+.123*cover)-wet*.052*foot;
  if(wet>.04&&d<56.){
    float smoothEarth=wet*smoothstep(.11,.532,crack+.737*cover-chip*.438);
    float glint=smoothstep(-.161,.082,-clod-stone*1.62);
    float puddle=smoothEarth*glint*(1.-smoothstep(.581,.981,gap));
    stoneBed*=1.-.137*puddle;
    vec3 V=normalize(vPos);
    float forward=pow(1.-max(.0,-V.y),5.);
    stoneBed+=puddle*(.186+.813*day)*vec3(.183,.216,.264)*(.371+forward);
  }
  float aa=min(.261,.013+d*.00158);
  float rut=1.-smoothstep(.018+aa,.235+aa,abs(cut-.017));
  float channel=smoothstep(-.67,.36,border+.482*chip);
  stoneBed=mix(stoneBed,stoneBed*vec3(1.028,1.036,1.052),cover);
  stoneBed*=1.+(1.37+.694*channel)*clod-.121*crack;
  stoneBed+=nearBand*loose*(1.241+.712*channel);
  stoneBed*=1.-.195*rut;
  vec3 track=mix(c,stoneBed,clear*(1.-smoothstep(-aa-.021,aa+.023,cut)));
  track=curledLeaves(track,p,d,(.612*cover+.322)*(.486+.537*autumn(p)),cut-.087);
  return track;
}
`
