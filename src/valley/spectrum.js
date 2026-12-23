// Approximate dispersion of water in the visible range. For a sphere
// at stationary deviation, cos² i = (n²-1)/(m²-1), where m is the
// number of straight paths inside the droplet. Return angular distance
// from the antisolar ray, in degrees, after one or two reflections.
import * as T from 'three'
const {acos,asin,sin,sqrt,exp,max,min,PI}=Math
export function deviation(nm,order){
  const q=1e6/(nm*nm)
  const index=1.324055+.003073*q+.000015*q*q
  const m=order+1
  const incidence=acos(sqrt((index*index-1)/(m*m-1)))
  const refraction=asin(sin(incidence)/index)
  const angle=(order-1)*PI+2*incidence-2*m*refraction
  return Math.abs(angle)*180/PI
}
const gauss=x=>exp(-x*x)
const width=768
// The solar disk and variation of droplet radius soften the caustic.
// Integrate 81 wavelength bins through overlapping colour responses.
// More light falls inside the primary and OUTSIDE the secondary.
export function spectrum(){
  const colors=new Float32Array(4*width),sums=[0,0,0]
  for(let nm=380;nm<=780;nm+=5){
    const weights=[gauss((nm-611)/49)+.069*gauss((nm-417)/32),
             gauss((nm-542)/43),gauss((nm-451)/40)]
    for(let k=0;k<3;k++)sums[k]+=weights[k]
    for(let m=1;m<=2;m++){
      const arc=deviation(nm,m)
      for(let j=0;j<width;j++){
        const theta=30+32*(j+.5)/width
        const d=m===1?arc-theta:theta-arc
        const main=gauss(d/(m===1?.361:.53))
        const tail=d>0?(1-exp(-d*4.41))*exp(-.823*d):0
        const rings=m===1?.115*gauss((d-1.127)/.231)+.063*gauss((d-1.857)/.261):0
        const flux=(main+.437*tail+rings)*(m===1?1:.323)
        for(let k=0;k<3;k++)colors[4*j+k]+=flux*weights[k]
      }
    }
  }
  const result=new Uint8Array(width*4)
  for(let j=0;j<width;j++){
      const a=30+32*(j+.5)/width
      for(let k=0;k<3;k++)result[4*j+k]=Math.round(255*min(1,1.19*colors[4*j+k]/sums[k]))
      result[4*j+3]=Math.round(255*max(0,min(1,(a-42.2)*.85,(51.517-a)*.59)))
  }
  return result
}
export function sprayTexture(){
  const tex=new T.DataTexture(spectrum(),width,1)
  tex.name='Scattering from falling water'
  tex.minFilter=tex.magFilter=T.LinearFilter
  tex.needsUpdate=true
  return tex
}

export const bow=`
uniform sampler2D waterArc;
uniform vec4 rainAir;
vec4 backscatter(vec3 ray,vec3 airFrame,vec3 d,float range){
  if(rainAir.z<.002||range<172.||eye.y>1580.)return vec4(.0);
  float cosine=-dot(ray,sun);
  if(cosine>.87||cosine<.466)return vec4(.0);
  float u=(degrees(acos(cosine))-30.)/32.;
  vec4 rayleigh=textureLod(waterArc,vec2(u,.5),.0);
  // The arc is a scattering angle. Each patch of colour obeys both
  // scene depth and the rain field along that particular sight line.
  float haze=0.;
  for(int j=0;j<4;j++){
    float t=float(j)*249.+295.;
    vec3 q=airFrame+d*t;
    float column=(1.-smoothstep(784.,1370.,R-length(q.xy)))*smoothstep(t-122.,t+191.,range);
    vec3 sheet=parcel(q*.00051+vec3(.09,.13,clock*.0011));
    haze+=column*(.122+.207*smoothstep(.216,.813,sheet.g+.44*(sheet.b-.5)));
  }
  float flux=rainAir.z*haze;
  float band=rayleigh.a*.101*flux;
  return vec4(rayleigh.rgb*flux*vec3(.192,.155,.161)+vec3(.071,.105,.168)*band,band);
}
`
