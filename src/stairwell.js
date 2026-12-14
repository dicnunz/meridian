// Short rows of windows open onto the landings of the brick stair
// towers. The planted lift shafts use their own exterior glazing.
const stone = 0xb9ab96,
  slate = 0x465157,
  iron = 0x394447,
  oxblood = 0x732d21
export function landings(B, face, s, depth, low, high, key) {
  const width = Math.min(depth * 0.419, 3.481)
  const outer = s * (face + 0.023)
  const count = Math.floor((high - 1.165) / 3.55)
  const first = Math.max(1, Math.ceil((low - 0.284) / 3.55))
  if (count <= first && high - low < 4.14) return
  const standing = (key & 128) !== 0
  const liner = standing ? 0xc2ab87 : 0x919790
  const frame = standing ? 0x292d32 : iron
  const line = standing ? slate : stone
  const start = low < 3.281 ? 3.26 : low
  const unit = standing ? width * 0.718 : width
  const base = standing ? 0.815 : 0.746
  for (let n = first; n <= count + 1; n++) {
    const sill = n * 3.55 + base
    const top = Math.min(high - 0.611, sill + (standing ? 2.133 : 1.854))
    if (top - sill < 1.046 || sill < start + 0.052) continue
    const r = key + n * 29 + s * 37
    // Coloured relief keeps a little reflected light under the lintel.
    const pigment = [0x64818c, 0x7d8a8f, 0x537383, 0x9a8d75, 0x718984][(r + 50) % 5]
    const z = unit * s * 0.5
    const type = n % 8 === 6 && key % 4 ? 172 : standing ? 170 : 171
    B.quad(
      [outer, sill, z],
      [outer, sill, -z],
      [outer, top, -z],
      [outer, top, z],
      pigment,
      type,
      1,
      1,
      0.906 + 0.082 * Math.sin(n * 0.54),
    )
    B.box(s * (face + 0.121), sill - 0.064, 0, 0.287, 0.137, unit + 0.384, line, 14)
    if (n > 7 && n % 4 !== 1) continue
    B.box(s * (face + 0.08), top + 0.09, 0, 0.177, 0.171, unit + 0.418, liner, 14)
    if (n < 6) {
      B.box(s * (face + 0.04), top - 0.031, 0, 0.123, 0.088, unit + 0.151, frame, 14)
      for (const c of [-1, 1])
        B.box(s * (face + 0.053), (sill + top) * 0.5, c * unit * 0.496, 0.113, top - sill, 0.109, frame, 14)
      if (type !== 172) B.box(s * (face + 0.091), (sill + top) * 0.5, 0, 0.131, top - sill, 0.076, iron, 14)
    }
  }
  const downpipe = key % 4 === 1 ? oxblood : slate
  const x = s * (face + 0.157),
    z = depth * 0.396 * (key & 1 ? 1 : -1),
    length = high - 0.661 - start
  if (length < 1) return
  B.tube(x, start, z, 0.083, length, downpipe, 14, 8)
  for (let y = start + 0.901; y < high - 0.973; y += 4.81)
    B.box(x - s * 0.061, y, z, 0.319, 0.106, 0.238, liner, 14)
  B.box(s * (face - 0.031), high - 0.542, 0, 0.382, 0.264, depth + 0.138, liner, 14)
  if (start > 4) B.box(s * (face + 0.082), start + 0.167, 0, 0.227, 0.264, depth + 0.106, liner, 14)
}

export const stairGlass = `
vec3 stairWindow(vec3 c,vec2 st,float m,inout vec3 glow){
  float d=length(vPos);
  vec2 border=.5-abs(st-.5);
  float aa=clamp(.00047*d,.002,.11);
  float edge=min(border.x-.027,border.y-.044);
  float open=smoothstep(-aa,.003+aa,edge);
  float seed=hash(floor(732.*c.gb));
  vec3 ray=normalize(vPos);
  vec3 glass;
  if(m==172.){
    float louvre=fract(17.*st.y);
    float shade=.339+.376*louvre+.074*smoothstep(.61,.887,louvre);
    glass=vec3(.318,.35,.358)*mix(shade,.419,smoothstep(24.,59.,d));
  }else{
    float center=1.-smoothstep(.009,.014+aa,abs(.5-st.x));
    float bar=1.-smoothstep(.013,.021+aa,abs(.677-st.y));
    float panes=m==170.?6.:4.;
    float line=abs(fract(.5+st.x*panes)-.5);
    float division=1.-smoothstep(.018,.036+aa,line);
    float transom=1.-smoothstep(.011,.018+aa,abs(.29-st.y));
    float frame=max(max(center,bar),max(division,transom));
    float ceiling=step(.82,st.y+.53*ray.y);
    float escape=1.-smoothstep(.211,.294,abs(st.y-.51+(.5-st.x)*(seed>.5?.63:-.63)+.19*ray.y));
    float bent=.873+.126*sin(7.512*st.x+seed);
    float shade=(.331+.49*smoothstep(-.29,.753,ray.y)-.073*escape+.163*ceiling)*bent;
    vec3 film=c*shade;
    #ifndef ECONOMY
    if(d<142.){
      vec3 n=normalize(cross(dFdx(vPos),dFdy(vPos)));
      vec3 spec=reflect(ray,n);
      float strength=smoothstep(.171,.402,spec.y);
      film=mix(film,.758*lightProbe(spec,1.33),.183+.29*strength);
      float gleam=smoothstep(.21,.87,max(0.,dot(sun,spec)));
      film+=pow(gleam,14.)*.481*day;
      float grit=noise(vec2(st.x*79.,st.y*4.));
      film*=.911+.181*grit;
    }
    #endif
    float shadow=1.-.427*exp(-47.*max(0.,edge));
    float clear=open*(1.-frame*(1.-smoothstep(56.,148.,d)));
    glass=film*shadow;
    vec3 lamp=mix(vec3(.97,.74,.48),vec3(.71,.839,.913),step(.763,seed));
    glow+=clear*(1.-day)*lamp*(.18+.37*seed+.192*ceiling-.114*escape);
    glass=mix(vec3(.073,.082,.089),glass,clear);
  }
  return mix(vec3(.127,.147,.154),glass,open);
}
`
