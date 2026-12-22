// Salt stain and recent water contact are at the same height on every
// material in the bank. A broad mineral tint varies by parent rock.
export const surfWear=`
varying vec4 tides;
float bankWear(inout vec3 c,vec3 normal){
  if(tides.z<.5)return .0;
  float bed=tides.x;
  vec2 chart=vPos.xz+eye.xz;
  float grade=noise(chart*1.341);
  float n=noise(chart*6.87+vec2(bed*4.841,bed*.511));
  float edge=bed+(grade-.5)*.108+(n-.5)*.037;
  float tide=.053+.024*sin(clock*1.551+.073*chart.x);
  float wet=1.-smoothstep(tide-.03,tide+.331,edge);
  float algae=(1.-smoothstep(.206,.745,edge))*smoothstep(.391,.717,grade+.359*(n-.5));
  float stain=smoothstep(.016,.068,edge)*(1.-smoothstep(.118,.237,edge));
  float strip=1.-smoothstep(.0,.021,abs(edge-.248));
  vec3 pigment=mix(vec3(.942,.958,1.027),vec3(1.039,.921,.756),tides.w);
  if(tides.z>1.5)pigment=vec3(1.164,1.091,1.06);
  c*=pigment;
  c=mix(c,c*vec3(.544,.801,.356),algae*.791);
  c*=1.+.329*strip-.318*stain;
  c*=mix(vec3(1.),vec3(.491,.539,.577),wet);
  c*=.733+.31*smoothstep(.119,.644,tides.y);
  float rim=pow(1.-max(.0,dot(normal,normalize(-vPos))),3.);
  float lobe=pow(max(.0,dot(normal,normalize(sun-normalize(vPos)))),38.);
  return (.192*rim+.37*lobe)*wet*day;
}
`
