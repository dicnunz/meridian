// Courses measured on the vertically flipped factory brick scan,
// normalised to the 960 px array. Each row has five complete units,
// including one that straddles the repeat. Some are 40% longer than
// their neighbours so address each unit from its own mortar centres.
export const beds=[-2.5,57.2,115.8,174.8,232.1,294.3,353.8,413.7,473.2,535.7,598.5,655.8,716.7,776.6,837.7,895.7,957.5]
export const heads=[
 [11,189.8,368.1,615.5,794.6],
 [101.7,278.6,528.9,706.5,884.2],
 [10.9,190.5,363.3,617.5,793.3],
 [100.1,275.3,530.1,708.1,882.9],
 [4.9,185.2,364.3,599.7,783.2],
 [91.4,269.8,510.8,689.5,869.9],
 [5,183.1,362.1,604.5,783.3],
 [94.2,270.6,513.2,694.6,873],
 [4.5,183.1,362.4,606,784.2],
 [95.2,276.1,516,697.3,875.5],
 [5,183.1,358.1,606.8,785.3],
 [97.9,274.5,521.7,698.8,879.2],
 [10.5,185.7,363.2,609.1,790.7],
 [95.1,272.3,521.7,697.9,876.4],
 [11.7,188.2,365.3,609.8,791.6],
 [100.7,276,526,703.5,879.2]
]
// Mean crest per bed. Retain the local pits and bumps but keep the
// two sides of a new joint flush to within the variation of one kiln.
const crest=[160,132,136,98,103,82,69,125,149,154,147,135,159,157,158,155]
const vec=a=>'vec4('+a.map(n=>n.toFixed(2)).join(',')+')'
export const laidBrick=`
#if !defined(POLISHED) && !defined(STORES) && !defined(SIDING)
const vec4 head[16]=vec4[16](${heads.map(a=>vec(a.slice(0,4))).join(',\n')});
const vec4 bed[16]=vec4[16](${heads.map((a,i)=>vec([beds[i],beds[i+1],a[4],crest[i]])).join(',\n')});
struct Brick {
 vec2 joint;
 vec2 signUv;
 float charge;
 float heat;
 float scale;
 float bias;
 float pitch;
};
Brick layCourse(vec3 p,vec3 N,inout vec2 uv,inout vec2 dx,inout vec2 dy,inout vec3 view){
 vec2 m=uv*1.54;
 float salt=abs(N.x)>.704?sign(p.x)*10.752:sign(p.z)*7.419;
 // A common bond ties each sixth course through the wall. The headers
 // show their short ends and are offset a quarter length from the row
 // under them. Low curvature and drift run through the mortar as well.
 vec2 q=m*vec2(4.1666667,12.5);
 float settle=crease(m*vec2(.761,1.38)+salt);
 q.y+=.034+.082*(settle-.5);
 float row=floor(q.y);
 float header=1.-step(.5,mod(row+2.,6.));
 q.x+=.5*mod(row,2.)+.25*header+.069*(grit(vec2(row,salt))-.5)+.043*(settle-.5);
 q.x*=1.+header;
 vec2 id=floor(q)+vec2(salt,32.714);
 float charge=grit(id+vec2(14.377,13.956));
 float heat=grit(id+vec2(51.72,-2.15));
 float sampleIndex=grit(id-vec2(8.63,28.47))*80.;
 int unit=int(sampleIndex),i=unit/5,j=unit-i*5;
 vec4 a=head[i],b=bed[i];
 float first=j==4?b.z:a[min(j,3)];
 float last=j==4?a.x+960.:j==3?b.z:a[min(j+1,3)];
 vec2 centre=vec2(first+last,b.x+b.y)/1920.;
 vec2 width=vec2(last-first,b.y-b.x)/960.;
 vec2 local=fract(q)-.5;
 vec2 size=vec2(.24-.12*header,.08);
 vec2 turn=vec2(fract(sampleIndex)>.5?1.:-1.,1.);
 vec2 stretch=width*1.54/size*turn;
 vec2 edge=(.5-abs(local))*size;
 float footprint=max(length(dx),length(dy))*1.54;
 float rim=min(edge.x,edge.y);
 // At a cut, a ray can see into the neighbouring brick. Feather
 // displacement to zero at the bed centre where the scan changes.
 float parallax=smoothstep(.00037,.00813,rim);
 uv=centre+local*width*turn;
 view.xy*=stretch*(.537*parallax);
 dx*=stretch;
 dy*=stretch;
 return Brick(edge,turn,charge,heat,header,(139.-b.w)/255.,footprint);
}
void firingMarks(Brick unit,vec2 uv0,vec2 slope,float height,float grain,float stain,
     inout vec3 base,inout float rough,inout float ao){
 float sight=1.-smoothstep(.021,.083,unit.pitch);
 float fierce=smoothstep(.713,.995,unit.heat);
 float soft=smoothstep(.0,.172,unit.heat);
 float kiln=(.155*(unit.charge-.548)-.064*unit.scale)*sight;
 vec3 colour=vec3(1.+kiln)*mix(vec3(.926,.997,1.063),vec3(1.037,.922,.841),soft);
 colour*=mix(vec3(1.),vec3(.689,.754,.847),fierce);
 float parts=smoothstep(.068,.972,unit.charge);
 float close=1.-smoothstep(.0034,.0171,unit.pitch);
 vec2 m=uv0*1.54;
 float fleck=crease(m*vec2(182.41,164.61))*close+.5*(1.-close);
 float chip=(.518-grain)*.836+.969*(fleck-.5)+.344*(stain-.5);
 float gap=min(unit.joint.x,unit.joint.y);
 float groove=1.-smoothstep(.0021,.0111,gap);
 float valley=1.-smoothstep(.106,.441,height);
 float chalk=lim(.56+.394*grain+.297*stain-.301*height);
 float binder=.0043+.0032*chip+.0011*valley;
 float join=(1.-smoothstep(binder-.0035,binder+.0034,gap))*(.241+.759*close);
 vec3 mortar=mix(vec3(.237,.209,.171),vec3(.462,.411,.369),chalk);
 mortar*=.773+.167*height+.196*chip;
 base*=mix(vec3(.931,.934,.924),colour,sight)*(.911+.201*(fleck-.5));
 base=mix(base,mortar,join*(.649+.207*groove));
 base*=1.-.163*valley*groove;
 float burn=(.47-parts)*.071+.05*min(length(slope),.6);
 rough=clamp(mix(rough+burn,.832+.142*chip,join),.58,.985);
 ao*=1.-sight*groove*(.055+.134*valley);
}
#endif
`
