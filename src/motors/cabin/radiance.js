// Reflect the actual vents, grille, seams and pressed upper fascia
// through the raked glass. Rasterise its top face at a 3.625 mm pitch
// in the existing geometry worker. RG records the two horizontal normal
// components. B is the display reflectance, A the compressed surface
// height. Transparent texels mark rays that miss this part of the dash.
export const width = 512,
  height = 192
const { max, min, ceil, floor, round, abs } = Math
const texels = 1 / 0.003625
const left = -0.538,
  front = -1.198
const deckBottom = -0.486,
  depth = 0.409
export function shapeReturn(g) {
  const pixels = new Uint8Array(width * height * 4)
  const [from, to] = g.userData.binnacle
  const { position: pos, tint: colour, normal } = g.attributes
  const v = pos.array,
    c = colour.array,
    n = normal.array,
    index = g.index.array

  for (let i = 0; i < index.length; i += 3) {
    const ia = index[i]
    if (ia < from || ia >= to) continue
    const ib = index[i + 1],
      ic = index[i + 2]
    const a = 3 * ia,
      b = 3 * ib,
      d = 3 * ic
    if (max(v[a + 1], v[b + 1], v[d + 1]) <= deckBottom) continue
    const X = (v[a] - left) * texels - 0.5,
      Y = (v[a + 2] - front) * texels - 0.5
    const B = (v[b] - left) * texels - 0.5,
      C = (v[b + 2] - front) * texels - 0.5
    const D = (v[d] - left) * texels - 0.5,
      E = (v[d + 2] - front) * texels - 0.5
    const ix = max(0, ceil(min(X, B, D))),
      end = min(width - 1, floor(max(X, B, D)))
    const iy = max(0, ceil(min(Y, C, E))),
      bottom = min(height - 1, floor(max(Y, C, E)))
    if (ix > end || iy > bottom) continue
    const bx = B - X,
      by = C - Y,
      cx = D - X,
      cy = E - Y
    const den = bx * cy - by * cx
    if (abs(den) < 1e-8) continue
    const h = 1 / den
    const k = 4 * ia
    const diffuse = round(0.243 * c[k] + 0.649 * c[k + 1] + 0.108 * c[k + 2])
    for (let y = iy; y <= bottom; y++) {
      const q = y - Y
      let slot = (y * width + ix) * 4
      for (let x = ix; x <= end; x++, slot += 4) {
        const p = x - X
        const r = (p * cy - q * cx) * h,
          t = (q * bx - p * by) * h,
          s = 1 - r - t
        if (min(s, r, t) < -0.000001) continue
        const z = v[a + 1] * s + v[b + 1] * r + v[d + 1] * t
        const level = min(255, round((z - deckBottom) * (255 / depth)))
        if (level <= pixels[slot + 3]) continue
        // Two-sided upholstery is viewed from above here. Always
        // orient the micro-normal toward the approaching ray.
        const sign = s * n[a + 1] + r * n[b + 1] + t * n[d + 1] < 0 ? -1 : 1
        pixels[slot] = 128 + sign * round(n[a] * s + n[b] * r + n[d] * t)
        pixels[slot + 1] = 128 + sign * round(n[a + 2] * s + n[b + 2] * r + n[d + 2] * t)
        pixels[slot + 2] = diffuse
        pixels[slot + 3] = level
      }
    }
  }
  return pixels
}

// Treat the curved laminate as a reflector with two surfaces 5.6 mm
// apart. Intersect one local ray with the instrument deck, correct its
// range for the recorded height, then light the hit under the ACTUAL
// shadow of the pillars, wheel, blade carrier and driver. Only the deck
// is in this return. The hand and gauge needles are not mirrored here.
export const reflectedDeck = `
 uniform sampler2D panelLight,cabinOccluders;
 uniform mat4 cabinProjection;
 uniform vec3 panelSeat;
 varying vec3 screenNormal;
 vec2 boardUV(vec3 p){
   return (p.xz-vec2(${left},${front}))*vec2(${(texels / width).toFixed(9)},${(texels / height).toFixed(9)});
 }
 float sunOnDeck(vec3 p){
    if(day<.004||storm>.989)return 0.;
    vec3 sampleAt=(cabinProjection*vec4(p,1.)).xyz*.5+.5;
    vec2 st=sampleAt.xy;
    if(min(min(st.x,st.y),min(1.-st.x,1.-st.y))<.001)return 0.;
    float reference=sampleAt.z-.00091;
    float a=step(reference,texture2D(cabinOccluders,st+vec2(.00174,.00071)).x);
    a+=step(reference,texture2D(cabinOccluders,st+vec2(-.00099,.00171)).x);
    a+=step(reference,texture2D(cabinOccluders,st+vec2(-.00071,-.00178)).x);
    return (1.-storm*.93)*day*a*.3333333;
 }
 vec4 returnOfDeck(vec3 ray){
    vec3 normal=normalize(screenNormal);
    vec3 point=pilotFrame*(vPos-panelSeat);
    vec3 reflected=reflect(ray,normal);
    float incidence=min(1.,abs(dot(ray,normal)));
    if(reflected.y>-.176||point.y<-.456)return vec4(0.);
    vec3 stepTo=reflected/reflected.y;
    vec3 hit=point+stepTo*(-.296-point.y);
    float level=textureLod(panelLight,boardUV(hit),2.13).a;
    float y=${deckBottom}+${depth}*level;
    hit=point+stepTo*(mix(-.287,y,smoothstep(.083,.41,level))-point.y);
    vec2 uv=boardUV(hit);
    float margin=min(min(uv.x,uv.y),min(1.-uv.x,1.-uv.y));
    if(margin<=0.)return vec4(0.);
    vec4 surface=textureLod(panelLight,uv,1.13);
    if(surface.a<.043)return vec4(0.);
    float range=${deckBottom}+${depth}*surface.a;
    float approach=smoothstep(.0,.045,point.y-range);
    // A weaker, second image appears through the inner surface.
    vec2 walk=boardUV(hit+.00961*ray)-uv;
    if(!fast)surface.rgb=mix(surface.rgb,textureLod(panelLight,uv+walk,1.63).rgb,.317);
    vec2 g=(surface.xy-128./255.)*(255./127.);
    vec3 top=normalize(vec3(g.x,sqrt(max(.006,1.-dot(g,g))),g.y));
    vec3 source=pilotFrame*sun;
    vec3 worldHit=panelSeat+(vec3(hit.x,range,hit.z)*pilotFrame);
    float lit=sunOnDeck(worldHit);
    float cosine=max(.0,dot(source,top));
    float gloss=pow(clamp(dot(reflect(reflected,top),source),.0,1.),23.);
    float turned=1.-incidence;
    float fresnel=.069+.573*turned*turned*turned*turned;
    float scale=smoothstep(.043,.378,surface.a)*smoothstep(.0,.024,margin)*approach;
    float ink=surface.b;
    vec3 colour=vec3(.963,1.,1.07)*ink*(.083+day*(.566-.219*storm));
    vec3 sunlight=mix(vec3(1.,.947,.872),vec3(1.33,.863,.574),gold);
    colour+=sunlight*lit*(ink*(1.521*cosine+.141)+gloss*.403);
    return vec4(colour,fresnel*scale);
 }
`
