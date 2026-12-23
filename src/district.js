import { enterCourt } from './downtown/promenade.js'
import { enterGreen } from './mill/meadows.js'
import { apron } from './mill/plots.js'
import { hamlet, registerMill } from './mill/plan.js'
import { crests, shadowHeight } from './downtown/capitals.js'
import { suburbs, filePlan } from './counties/form.js'
import { greens } from './commons.js'
import { blocksOf, urban } from './land.js'
import { parcels, streetByte } from './parcels.js'

// One sampler covers both housing and central districts. Use the red
// channel at the tile centre for the urban mask. The first 64 sites
// are homes. The remaining cells correspond to a 13 by 13 city grid.
export function surveyBlocks() {
  const homes = parcels()
  const table = new Uint8Array(1024 * 1024 * 4)
  for (let j = -32; j < 32; j++)
    for (let i = -32; i < 32; i++) {
      const at = (i + 32) * 16 + (j + 32) * 16 * 1024
      const house = (i + 32) * 8 + (j + 32) * 8 * 512
      const town = urban(i, j)
      const store = (slot) => 4 * (at + (slot & 15) + (slot >> 4) * 1024)
      if (town) {
        for (let slot = 0; slot < 256; slot++) table[store(slot)] = 255
        filePlan(suburbs(i, j), table, store)
        enterCourt(table, store(245), i, j)
      } else {
        const v = hamlet(i, j)
        if (v) {
          registerMill(v, table, store)
          apron(v, table, store)
          enterGreen(v, table, store)
        }
      }
      for (let slot = 0; slot < 64; slot++) {
        const k = 4 * (house + (slot & 7) + (slot >> 3) * 512)
        const offset = store(slot)
        table[offset] = streetByte(k >> 2, slot)
        if (!homes[k + 3]) continue
        table[offset + 1] = homes[k + 1]
        table[offset + 2] = homes[k + 2]
        table[offset + 3] = homes[k + 3]
      }
      if (town && j > -32)
        for (const { u, v, seed, kind, build } of greens(i, j)) {
          const offset = store(64 + u + 6 + 13 * (v + 6))
          if (build) {
            // A three-value frontage code describes the two sides,
            // leaving the private house plans off the district texture.
            table[offset + 1] = build.count === 2 ? 3 : build.first === 1 ? 1 : 2
            table[offset + 2] = (build.floors - 2) * 32 + build.style + 8 * Math.floor(seed * 4)
            table[offset + 3] = 255
            continue
          }
          table[offset + 1] = Math.round(seed * 255)
          table[offset + 3] = 250 + kind
        }
      if (town && j > -32) {
        const fields = blocksOf(i, j)
        const landmarks = crests(fields, i, j)
        for (const block of fields) {
          const { w, d, u, v } = block
          const h = shadowHeight(block, landmarks.get(block))
          const slot = 64 + u + 6 + 13 * (v + 6),
            offset = store(slot)
          table[offset + 1] = Math.round(w * 8)
          table[offset + 2] = Math.round(d * 7)
          table[offset + 3] = Math.round(h)
        }
      }
    }
  return table
}
export const district = `
vec3 buildingAt(vec2 p,vec2 r,out vec2 local){
  vec2 district=floor((p-vec2(laneShift(p.y),.0))/vec2(X,Z)+.5);
  float iz=floor(r.y/56.+.5);
  float centre=district.y*Z+56.*iz;
  float dx=p.x-district.x*X-laneShift(centre);
  float ix=floor(dx/64.+.5);
  local=vec2(dx-64.*ix,p.y-centre);
  if(abs(ix)>6.||abs(iz)>6.||district.y>=32.||district.y< -31.)return vec3(.0);
  float slot=64.+(ix+6.)+(iz+6.)*13.;
  vec2 texel=(district+32.)*16.+vec2(mod(slot,16.),floor(slot/16.));
  return siteAt((texel+.5)/1024.).gba*vec3(31.875,36.42857143,255.);
}
// Cross streets have their own gutters, bay marks and corner ramps. The
// through route stays tangent to the shift of each strip of terrain.
vec3 sideRoads(vec3 c,vec3 stone,vec3 tar,vec2 r,vec2 p,vec2 blocks,float d,float road,float grain){
  float dist=min(blocks.x,blocks.y);
  if(dist>8.44)return c;
  float along=min(max(blocks.x,blocks.y),road);
  float a=clamp(.00165*d,.018,.23);
  float edge=dist-4.721;
  float fade=1.-smoothstep(68.,194.,d);
  float zebra=1.-smoothstep(.923,1.073,abs(along-6.183));
  float lines=(1.-smoothstep(.161,.183+a,abs(fract(dist+.5)-.5)))*zebra;
  float path=1.-smoothstep(4.782,4.919,dist);
  float stop=(1.-smoothstep(.089,.136+a,abs(along-8.02)))*smoothstep(.016,.426,dist);
  float bay=1.-smoothstep(.028,.045+a,abs(dist-2.311));
  float bars=1.-smoothstep(.032,.049+a,abs(mod(along+3.442-18.58,6.884)-3.442));
  float marks=max(bay,bars*step(2.291,dist)*step(dist,4.24))*smoothstep(10.33,12.11,along)*step(blocks.y,blocks.x);
  float dash=step(.299,fract(along*.273))*(1.-smoothstep(.031,.061+a,dist))*step(9.5,along);
  vec3 ivory=vec3(.884,.833,.706)*(.913+.38*grain);
  vec3 surface=tar*(1.-.114*exp(-17.*abs(dist-3.1))-.137*storm);
  #ifndef ECONOMY
    if(d<95.){
      float wear=noise(p*1.27);
      float strip=abs(dist-1.711);
      float tracks=exp(-9.*abs(strip-.862));
      surface*=.99+.067*wear-.146*tracks;
      ivory*=.864+.199*wear;
    }
  #endif
  float stoneLip=1.-smoothstep(.13,.165+a,abs(edge));
  float drain=1.-smoothstep(.11,.182+a,abs(edge+.331));
  surface*=1.-.188*drain;
  float marking=max(.77*max(lines,stop),max(.584*marks,.53*dash));
  surface=mix(surface,ivory,marking*fade);
  vec3 paint=mix(stone,surface,path);
  paint=mix(paint,stone*1.214,stoneLip);
  paint*=1.-.31*exp(-24.*abs(edge+.189))-.19*exp(-22.*abs(edge-.179));
  float ramp=1.-smoothstep(.839,1.056,abs(along-6.183));
  float pads=ramp*(1.-smoothstep(.37,.392+a,abs(edge-.68)));
  paint=mix(paint,vec3(.762,.531,.177)*(.91+grain+.111*step(.42,fract(p.x*13.1))),pads*fade);
  return mix(c,paint,smoothstep(4.43,5.02,road)*(1.-smoothstep(8.03,8.41,dist)));
}
float boxMargin(vec2 delta){return max(delta.x,delta.y);}
vec3 parkGround(vec3 grass,vec3 lot,vec2 offset,float d,float grain,vec3 stone){
  vec2 q=abs(offset);
  float type=floor(lot.z+.5)-250.;
  if(type>4.5){
    float bank=round(lot.x*8.);
    float seed=round(lot.y*7.);
    float activeRow=float(bank==3.||(bank==1.&&offset.y>.0)||(bank==2.&&offset.y<.0));
    float aa=clamp(d*.0013,.018,.423);
    vec3 stonework=mix(vec3(.262,.239,.226),stone,.558+.178*sin(seed));
    vec2 path=offset*.618;
    path.x+=.5*mod(floor(path.y),2.);
    vec2 seam=abs(fract(path)-.5);
    float split=smoothstep(.465-aa,.49+aa,max(seam.x,seam.y));
    stonework*=.898+.419*grain+.073*noise(offset*2.733)-.273*split;
    float rear=1.-smoothstep(1.31-aa,1.51+aa,q.y);
    float entry=activeRow*smoothstep(10.,13.044,q.y);
    float walk=max(rear,entry);
    float plot=1.-smoothstep(18.6,22.6,q.x);
    float apron=plot*activeRow*smoothstep(1.,4.12,q.y)*(1.-smoothstep(14.,17.7,q.y));
    float fade=1.-smoothstep(18.597,21.111,q.y);
    vec3 lane=mix(grass,vec3(.154,.257,.083)*(.829+grain),.639*plot*fade);
    vec3 deck=mix(lane,stonework,walk*plot*fade);
    return deck*(1.-.442*apron);
  }
  float noiseValue=noise(offset*1.76);
  float rim=1.-smoothstep(.0,.81,boxMargin(q-vec2(18.8,17.2)));
  vec3 trail=mix(stone,vec3(.592,.461,.318)+.151*grain,.62);
  float cut=sin(offset.y*1.33);
  vec3 lawn=vec3(.216,.333,.139)*(.914+.065*cut+.236*noiseValue+grain);
  vec3 c=mix(grass,lawn,rim);
  float walk=1.-smoothstep(1.217,1.442,min(q.x,q.y));
  vec2 edge=q-vec2(15.5,12.3);
  float loop=abs(length(max(edge,.0))+min(boxMargin(edge),.0)-3.12);
  if(type==3.){
    float border=boxMargin(q-vec2(17.5,8.623));
    float line=abs(boxMargin(q-vec2(11.885,5.485)));
    if(q.x<11.885)line=min(line,abs(q.y-4.115));
    if(q.y<4.115)line=min(line,abs(q.x-6.4));
    if(q.x<6.4)line=min(line,q.y);
    float width=clamp(.00165*d,.041,.303);
    float chalk=1.-smoothstep(width*.39,width*1.247,line);
    float inside=step(boxMargin(q-vec2(11.91,5.5)),.0);
    vec3 paint=mix(vec3(.082,.32,.244),mix(vec3(.11,.321,.47),vec3(.59,.265,.168),step(24.1,lot.x)),inside);
    paint*=.91+.073*noiseValue+.336*grain;
    paint=mix(paint,vec3(.961,.932,.871),chalk*(1.-smoothstep(64.,391.,d)));
    float fade=.93+.07*smoothstep(.0,.316,q.x);
    c=mix(c,paint*fade,1.-smoothstep(.0,.09,border));
    walk=(1.-smoothstep(.86,1.026,loop))*(1.-step(19.,q.x));
  }else if(type==4.){
    vec2 bed=abs(mod(q+vec2(2.6265,3.713),vec2(5.253,7.426))-vec2(2.6265,3.713));
    float plot=1.-smoothstep(.0,.14,boxMargin(bed-vec2(1.993,2.914)));
    plot*=step(3.1,q.x)*step(q.x,12.95)*step(q.y,10.73);
    c=mix(c,vec3(.523,.376,.243)*(.91+.25*noiseValue+grain),1.-smoothstep(.0,.21,boxMargin(q-vec2(14.,11.91))));
    c=mix(c,vec3(.227,.322,.134)*(.96+.231*sin(q.x*6.)+grain),plot);
    walk*=step(11.94,q.y)+step(14.26,q.x);
    walk=max(walk,1.-smoothstep(1.243,1.297,q.x));
  }else{
    walk=max(walk,1.-smoothstep(1.,1.29,loop));
    if(type==2.){
      walk=max(walk,1.-smoothstep(5.98,6.22,length(q)));
      trail*=.974+.052*step(.5,fract(length(q)));
    }
    if(type==1.)walk*=.791;
  }
  c=mix(c,trail,clamp(walk,.0,1.)*(1.-smoothstep(19.,22.,boxMargin(q))));
  return c;
}
vec3 courtyard(vec3 c,vec3 stone,vec2 p,vec2 r,float d,float road,float grain){
  if(road<18.3)return c;
  vec2 offset;
  vec3 lot=buildingAt(p,r,offset);
  if(lot.z<.5)return c;
  if(lot.z>249.)return parkGround(c,lot,offset,d,grain,stone);
  vec2 delta=abs(offset)-lot.xy*.5;
  float gap=boxMargin(delta);
  if(gap< -3.)return c;
  float n=noise(p*.29);
  float far=smoothstep(13.,196.,d);
  float front=step(.0,delta.y);
  float flare=(1.-smoothstep(1.596,5.131,delta.y));
  float entrance=1.-smoothstep(2.21+3.26*flare,2.43+3.26*flare,abs(offset.x));
  float edge=1.-smoothstep(1.06,1.437,gap);
  float bed=1.-smoothstep(.684,1.01,abs(delta.y-2.617));
  bed*=smoothstep(5.61,6.61,abs(offset.x))*(1.-smoothstep(-1.92,.0,delta.x));
  float paving=max(entrance*front,edge);
  float walk=smoothstep(.019,.341,abs(fract(offset.x*.483)-.5));
  vec3 limestone=stone*(.971+.092*walk);
  float seam=exp(-12.161*abs(abs(offset.x)-2.01));
  limestone*=1.-.237*seam;
  vec3 lawn=vec3(.263,.345,.128)*(.84+.27*n+.631*grain+.053*sin(1.467*offset.x));
  c=mix(c,lawn,(1.-smoothstep(19.74,21.47,abs(offset.y)))*(1.-smoothstep(22.,24.,abs(offset.x)))*.78);
  c=mix(c,limestone,paving);
  c=mix(c,vec3(.182,.224,.089)*(.832+.28*n+.621*grain),bed);
  float base=.48*(1.-smoothstep(.0,2.6,gap));
  float corner=.16*(1.-smoothstep(.0,7.6,gap));
  c*=1.-(base+corner)*(.64+.36*far);
   #ifdef ECONOMY
  // AO near the foundations remains when the true near-field shadow
  // volume moves on. The projected tower shadow extends up the lawn.
  if(d>61.&&day>.02){
    vec2 light=sun.xz/max(.326,sun.y);
    float a=dot(light,light);
    float projection=clamp(-dot(offset,light)/max(a,.017),.0,lot.z-4.);
    vec2 q=abs(offset+light*projection)-.476*lot.xy;
    float shadowStrength=1.-smoothstep(-.12,1.49+projection*.069,max(q.x,q.y));
    c*=1.-.362*shadowStrength*smoothstep(61.,112.,d)*day*(1.-.67*storm);
  }
  #endif
  return c;
}
`
