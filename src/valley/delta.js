// Patches of bulrush, sedge, and shallow floating growth. Wave counts
// are integral around the cylinder so neither roots nor tidal mats change
// as you pass through the survey seam. The silt and reed shaders use the
// same series as the seed bank.
const waves=[
  [443,.0672,.181,1.807],[1217,-.1762,.165,1.982],[3283,.2416,.137,-.132],
  [8821,-.2112,.082,3.281],[-4588,.6862,.069,-1.913],[15343,1.5334,.046,.143]
]
const series=waves.map(([f,z,k,offset])=>[f/15000,z,k,offset])
const phase=(x,z,v)=>Math.sin(v[0]*x+v[1]*z+v[3])*v[2]
export function marsh(x,z){
 let k=.508
 for(let j=0;j<series.length;j++)k+=phase(x,z,series[j])
 return k
}
export const estuary=`
float marsh(vec2 p){
  return .508${series.map(([u,v,k,a])=>'+'+k+'*sin(dot(p,vec2('+u+','+v+'))+('+a+'))').join('')};
}
`
