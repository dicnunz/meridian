import { townSeed, hash, smooth } from '../land.js'
// The pedestrian route starts at the back of the last metalled
// street. Smaller towns have allotments and terraces to north and
// south, while the wider towns have a sixth rank of shops as well.
// Keep the rounded corners clear of the turning roads and the first
// houses on the ring.
const { abs, max, min, floor, sin, sqrt } = Math
const boroughs = new Map()
export function perimeter(i, j) {
  const key = (i & 63) + j * 64
  let v = boroughs.get(key)
  if (!v) {
    const wide = townSeed(i, j)() >= 0.75
    const brick = floor(hash(key, 201, 442) * 256)
    const radius = 17 + floor(hash(key, 73, 633) * 9)
    v = { wide, west: wide ? 416 : 352, brick, radius }
    boroughs.set(key, v)
  }
  return v
}
export function enterCourt(table, k, i, j) {
  const { wide, brick, radius } = perimeter(i, j)
  table[k + 1] = wide ? 1 : 0
  table[k + 2] = brick
  table[k + 3] = radius
}
// Use the sheared street chart and the fillets at each junction to
// decide wheel grip and shoe sound, even beyond the streamed tiles.
export function pavingEdge(user, x, z) {
  const { west, brick, radius } = user
  const u = x - west + radius,
    v = z - 364 + radius
  const a = max(0, u),
    b = max(0, v)
  const phase = sin((x + z) * 0.0621 + brick * 0.116)
  const loop = sqrt(a * a + b * b) + min(0, max(u, v)) - radius + 5.25 + 0.619 * phase
  // Open a lane off the footpath along the middle of each block seam.
  const laneX = abs((x % 64) - 32)
  const laneZ = abs((z % 56) - 28)
  const branch = max(min(max(laneX, 314.21 - z), max(laneZ, 358.21 - x)) - 2.483, loop)
  const side = abs(loop) - 3.079
  const fillet = loop > 0.64 ? 0 : 0.412 * (1 - smooth(0, 1.21, abs(side - branch)))
  return min(side, branch) - fillet - 0.137
}
export function civicTread(i, j, x, z, road) {
  const belt = max(x - 352, z - 308)
  if (belt < 8.016) {
    const kerb = min(abs((x % 64) - 32), abs((z % 56) - 28))
    if (kerb < 4.81) return 'road'
    if (road < 22.61 || kerb < 8.287) return 'tile'
    return
  }
  if (x > 416 || z > 364) return
  const ward = perimeter(i, j)
  if (x > ward.west) return
  if (pavingEdge(ward, x, z) < 0 || road < 21.77) return 'tile'
}

export const promenadePaint = `
vec3 curledLeaves(vec3 lawn,vec2 p,float d,float verge,float along){
   #ifndef ECONOMY
   if(d<28.&&along> -1.857&&along<1.27){
      vec2 wind=(p+vec2(p.y,-p.x)*.536)*4.524;
      vec2 cell=floor(wind);
      float pick=hash(cell);
      float dust=.173+.81*exp(-2.01*abs(along+.221));
      float clutter=.18+smoothstep(.239,.68,verge+.213*noise(.63*p))*.754;
      if(pick<dust*clutter){
         float husk=hash(cell+vec2(6.,71.));
         vec2 axis=vec2(cos(husk*31.),sin(husk*31.));
         vec2 delta=fract(wind)-.5;
         vec2 plane=vec2(dot(delta,axis),dot(delta,vec2(-axis.y,axis.x)));
         float vein=1.-smoothstep(.004,.031,abs(plane.y));
         float face=length(plane*vec2(.81,1.74))-.137*(.77+husk);
         face+=.026*sin(37.*plane.x);
         float soft=clamp(.0049*d,.011,.119);
         float leaf=1.-smoothstep(-soft,soft,face);
         vec3 tone=mix(vec3(.199,.141,.067),vec3(.782,.434,.076),husk);
         float dissolve=1.-smoothstep(10.,28.,d);
         lawn*=1.-dissolve*.291*(1.-smoothstep(-.024,.09,face));
         lawn=mix(lawn,tone*(.781+.24*vein+plane.y*2.471),leaf*dissolve);
      }
   }
   #endif
   return lawn;
}
vec3 esplanade(vec3 ground,vec2 district,vec2 r,vec2 p,float d,float road,float grain,vec4 way,sampler2D meadow){
   vec2 a=abs(r);
   float margin=max(a.x-352.,a.y-308.);
   if(margin<7.216||a.x>422.||a.y>370.||road<6.4)return ground;
   float protect=way.w>0.?min(abs(way.x)-4.35,way.y-way.w):500.;
   if(protect<2.63)return ground;
   vec3 record=crescentData(district,245.);
   if(record.b<1.)return ground;
   vec2 extent=vec2(record.r<.5?352.:416.,364.);
   float radius=record.b;
   vec2 q=a-extent+radius;
   float edge=length(max(q,0.))+min(0.,max(q.x,q.y))-radius;
   if(edge>4.163)return ground;
   float gate=smoothstep(7.216,8.178,margin)*smoothstep(2.63,3.12,protect)*smoothstep(6.4,13.131,road);
   gate*=1.-smoothstep(-1.51,3.88,edge);
   float phase=sin((a.x+a.y)*.0621+record.g*.116);
   float route=edge+5.25+.619*phase;
   vec2 gap=abs(mod(a,vec2(64.,56.))-vec2(32.,28.));
   vec2 leads=max(gap,vec2(314.21,358.21)-a.yx);
   float link=max(min(leads.x,leads.y)-2.483,route);
   float side=abs(route)-3.079;
   // Fillets widen the route where a pair of paths meet.
   float along=min(side,link)-.412*(1.-smoothstep(.0,1.21,abs(side-link)))*step(route,.64);
   float soft=clamp(.00064*d,.023,.81);
   float walk=1.-smoothstep(-soft,soft,along-.137);
   float seed=record.g/255.;
   float grade=hash(floor(p*.211));
   float verge=noise(p*.319);
   float colour=noise(p*.061);
   float traffic=1.-smoothstep(9.72,22.71,road);
   float fleck=grain*.71+.081*(verge-.481);
   vec3 white=vec3(.577,.555,.517)*(.883+grade*.118+fleck);
   vec3 turf=mix(vec3(.181,.282,.124),vec3(.32,.377,.154),colour);
   turf*=.972+.437*grain+.047*sin((p.x+.381*p.y)*2.28);
   float shine=1.-smoothstep(42.,113.,d);
   if(shine>.001){
      vec3 sod=groundTex(meadow,p,2.839).rgb;
      turf=mix(turf,sod*vec3(.791,.972,.861)+turf*.164,.813*shine)*lawnFibre;
   }
   vec3 lawn=mix(turf,white,traffic);
   lawn=courtyard(lawn,white,p,r,d,road,grain);
   vec3 sandstone=mix(vec3(.562,.476,.351),vec3(.619,.588,.531),seed);
   vec3 paving=mix(sandstone,vec3(.476,.303,.214),smoothstep(.39,.79,seed)*step(link,side));
   paving*=.91+.46*fleck+.14*colour;
   if(shine>.001&&along<.78){
      vec2 local=vec2(p.x-p.y*.517,p.y+p.x*.517);
      float deep=step(link,side)*step(.51,seed);
      local*=mix(vec2(1.34,2.25),vec2(3.71,7.42),deep);
      local.x+=.5*mod(floor(local.y),2.);
      float piece=hash(floor(local));
      vec2 gap2=abs(fract(local)-.5);
      vec2 edges=(.5-gap2)*mix(vec2(.697,.392),vec2(.227,.118),deep);
      float cut=min(edges.x,edges.y);
      float aa=clamp(.00051*d,.003,.048);
      float joint=1.-smoothstep(.002,.006+aa,cut);
      float arris=smoothstep(.002,.009,cut)*(1.-smoothstep(.009,.017+aa,cut));
      float light=1.-smoothstep(8.41,37.33,d*(.567+deep*.624));
      float pebble=groundTex(gravel_road,p,2.611).r;
      float lime=.607+.669*pebble+.203*piece;
      float relief=lime+light*(.092*arris-.314*joint);
      paving*=mix(1.,relief,shine);
      paving*=1.-shine*(.121+.249*verge)*exp(-14.*abs(along+.14));
   }
   float course=1.-smoothstep(.094,.147+soft,abs(along));
   float seal=1.-smoothstep(.011,.039+soft,abs(along+.598));
   #ifndef ECONOMY
   if(d<56.&&abs(along)<1.791){
      // Cobble edging and a slot drain run just inside the kerb. Dark
      // litter collects at the low edge and leaves fade back into it.
      float small=1.-smoothstep(18.,56.,d);
      float station=a.x-a.y;
      float clocking=station*.974;
      float interval=abs(fract(clocking)-.5);
      float wear=groundTex(gravel_road,p,1.122).r;
      float score=1.-smoothstep(.013,.037,interval);
      float split=1.-smoothstep(.017,.049,abs(along+.492));
      float lime=1.-smoothstep(.006,.041,abs(along+.824));
      float grit=.741+wear*.489+.173*hash(floor(p*2.127));
      white*=mix(1.,grit-.352*score,small);
      float cobble=smoothstep(-.579,-.526,along);
      float gap=1.-smoothstep(.021,.057,abs(fract(clocking*6.144)-.5));
      float joint=.912-.313*gap+.21*hash(vec2(floor(clocking*6.144)));
      paving*=1.-small*(.164*lime+.252*split+cobble*(1.-grit*joint*.862));
      float channel=1.-smoothstep(.062,.095,abs(along+.601));
      float slats=1.-smoothstep(.221,.362,abs(fract(station*14.61)-.5));
      float metal=1.-smoothstep(4.133,4.219,abs(mod(station,13.34)-6.67));
      float fade=1.-smoothstep(8.213,23.77,d);
      vec3 iron=vec3(.164,.155,.136)*(.38+wear+slats);
      paving=mix(paving,iron,metal*channel*fade);
      seal*=1.-channel*fade*metal;
      float damp=smoothstep(.324,.613,verge*.78+.611*wear+grain*.166);
      vec3 bed=mix(vec3(.291,.243,.136),vec3(.164,.256,.074),damp);
      lawn=mix(lawn,bed*grit,.728*small*smoothstep(.34,.71,damp)*(1.-smoothstep(.098,.942,along)));
   }
   #endif
   paving=mix(paving,white*1.159,course);
   paving*=1.-.303*seal*shine-.17*rainAir.y;
   float bed=1.-smoothstep(.14,1.96,abs(along-.184));
   lawn*=1.-bed*(.313+.234*verge);
   lawn=mix(lawn,paving,walk);
   lawn=curledLeaves(lawn,p,d,verge,along);
   return mix(ground,lawn,gate);
}
`
