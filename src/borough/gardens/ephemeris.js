// JPL Solar System Dynamics, Planetary Physical Parameters.
// Mean radius km, sidereal day d (sign indicates retrograde motion),
// sidereal year y, equatorial gravity m/s². Model tilt and polar axis
// are approximate. The garden's radii and drive are display scales.
export const spheres = [
  [
    'Mercury',
    2439.4,
    58.6462,
    0.2408467,
    3.7,
    0.034,
    0.999,
    1.16,
    'The smallest planet turns three times for every two trips around the Sun. On its surface, noon to noon takes two Mercury years.',
  ],
  [
    'Venus',
    6051.8,
    -243.018,
    0.61519726,
    8.87,
    177.36,
    1,
    1.32,
    'The Sun would rise in the west here. A single rotation relative to the stars takes longer than a Venus year. Switch to radar to look beneath the clouds.',
  ],
  [
    'Earth',
    6371.0084,
    0.99726968,
    1.0000174,
    9.8,
    23.44,
    0.99665,
    1.39,
    'Follow the curve of night over the oceans. The blue rim is sunlight scattered by air, a thin layer holding most of the life we know.',
  ],
  [
    'Mars',
    3389.5,
    1.02595676,
    1.8808476,
    3.71,
    25.19,
    0.994,
    1.25,
    'Look for the long dark gash near the equator. Valles Marineris stretches roughly 4,000 kilometres across the western hemisphere.',
  ],
  [
    'Jupiter',
    69911,
    0.41354,
    11.862615,
    24.79,
    3.13,
    0.9351,
    1.753,
    'The belts flow in opposite directions. South of the equator a giant, long-lived storm turns counterclockwise in the upper clouds.',
  ],
  [
    'Saturn',
    58232,
    0.44401,
    29.447498,
    10.44,
    26.73,
    0.902,
    1.083,
    'Watch the shadow stripes cross the planet. The dark Cassini Division separates the bright B ring from the outer A ring.',
  ],
  [
    'Uranus',
    25362,
    -0.71833,
    84.016846,
    8.87,
    97.77,
    0.977,
    1.576,
    'The spin axis lies almost in the orbital plane. During a polar summer the Sun stays above the horizon for decades.',
  ],
  [
    'Neptune',
    24622,
    0.67125,
    164.79132,
    11.15,
    28.32,
    0.983,
    1.529,
    'Neptune radiates more energy than it receives from the Sun. The deep blue here is enhanced to reveal wisps in the clouds.',
  ],
].map(([name, radius, day, year, gravity, tilt, scale, model, desc], index) => ({
  name,
  radius,
  day,
  year,
  gravity,
  tilt,
  scale,
  model,
  desc,
  index,
  diameter: Math.round(2 * radius).toLocaleString('en-US') + ' km',
  axis: (tilt * Math.PI) / 180,
  spin: 1 / (28.7 + 48 * Math.log10(1 + Math.abs(day))),
  code: ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII'][index],
}))
export function planetYear(planet) {
  const value = planet.year
  return value < 1
    ? (value * 365.25).toFixed(1) + ' days'
    : value < 1.01
      ? '1 year'
      : +value.toFixed(2) + ' years'
}
export function planetDay(planet) {
  const value = Math.abs(planet.day)
  return value > 10 ? +value.toFixed(2) + ' days' : (value * 24).toFixed(2) + ' h'
}
export function planetPlates(ctx) {
  const { sheet, type, rect, poly, circle, outline } = ctx
  const light = '#f4d590',
    cream = '#f4edd8',
    steel = '#c6beaa'
  for (let i = 0; i < 8; i++) {
    const d = spheres[i]
    sheet(i, '#112331', () => {
      outline(9, 9, 494, 238, 6, light, 3)
      outline(15, 15, 482, 226, 4, '#ae8946', 1.5)
      for (let x of [27, 485]) for (let y of [28, 228]) circle(x, y, 3, light)
      type('SOLAR WALK     /     ' + d.code, 256, 49, 16, light, 'Arial', 600, 412, 3)
      type(d.name, 256, 111, 58, cream, 'Georgia,serif', 400, 420, 1)
      rect(38, 129, 436, 2, '#796438')
      for (let [j, desc] of [
        [0, ['MEAN DIAMETER', d.diameter]],
        [1, ['SIDEREAL YEAR', planetYear(d)]],
      ]) {
        const x = 147 + j * 218
        type(desc[0], x, 165, 15, steel, 'Arial', 500, 199, 1)
        type(desc[1], x, 207, 26, cream, 'Georgia,serif', 600, 199)
      }
      poly(
        [
          [256, 143],
          [257, 222],
        ],
        light,
        1.5,
      )
    })
  }
}
export const solarMath = `
uniform sampler2D heliograph,annulus;
// The equator crosses the middle of each field. Give the mip
// selector the continuous gradient at the international date line.
vec3 globeMap(float id,vec2 q,float level){
  vec2 grid=vec2(1./3.,.25);
  vec2 at=vec2(mod(id,3.),3.-floor(id/3.));
  vec2 padding=exp2(max(.0,level))*vec2(.00051,.00104);
  vec2 q0=clamp(vec2(fract(q.x),q.y),padding,1.-padding);
  return textureLod(heliograph,(at+q0)*grid,level).rgb;
}
vec4 rings(float r,float level){
  float t=(r-1.062)/1.37;
  if(t<.0||t>1.)return vec4(.0);
  vec4 p=textureLod(annulus,vec2(t,.517),max(.0,level+.85));
  return vec4(max(vec3(.041),p.rgb),p.a);
}
vec2 longitude(vec3 n,float t){
  return vec2(.5+atan(n.x,n.z)*.1591549431-t,.5+asin(clamp(n.y,-1.,1.))*.3183098862);
}
float safeMip(vec2 q){
  vec2 gx=abs(dFdx(q)),gy=abs(dFdy(q));
  vec2 grad=max(min(gx,1.-gx),min(gy,1.-gy));
  float u=max(grad.x,grad.y*.5);
  return clamp(log2(max(1.,u*786.)),.0,5.7);
}
`
