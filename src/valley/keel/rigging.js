import {sloop,capstan} from '../../cays/rig.js'
import {models} from '../../cays/moorings.js'
import {Joiner} from '../../cays/joiner.js'
import {chrome,brass,navy,teak,black,rail} from '../../cays/shipwright.js'
import {lights} from './portlights.js'
import {helm} from './crew.js'
const {sin,cos,PI}=Math
const cream=0xf5ebca
const liveries=[
  [0x214b62,0xad3c23,0xf6edd3,0xe5d6b3],
  [0xe3d7c2,0x315770,0xf1e9da,0xc9d6d5],
  [0x862d23,0xb17c34,0xcd653a,0xe5aa7b],
  [0x235247,0x254c44,0xe8dcc2,0xead6b4],
  [0x254a68,0x953824,0xe3e2d2,0xb9c6c4]
]
const peak=15.618
const foot=rail(models[2],0,.981,0,.04)
export function loft(main,u,v){
  if(main){
    const run=5.192*(1-.977*v)+.443*sin(v*PI)
    const y=3.282+11.974*v+.081*u*(1-v)-.048*sin(PI*u)*(1-v)
    return [0,y,.817-run*u]
  }
  // The luff follows the stay right to the stem. The clew rises
  // clear of the companionway. A slight hollow takes in the leech.
  const l=foot[1]+.143
  const y=l+(15.254-l)*v
  const z=.946+(foot[2]-.946)*(peak-y)/(peak-foot[1])-.039
  const chord=(z-1.541+.518*v)-.249*sin(PI*v)
  return [0,y+(1-v)*u*.578+sin(PI*u)*.124*(1-v),z-u*chord]
}
function sail(f,main,colour){
  const n=[3,7,14,26][f.grade],m=[4,11,24,42][f.grade]
  const code=main?80:81
  for(let j=0;j<m;j++){
    const v=j/m,b=(j+1)/m
    for(let i=0;i<n;i++){
      const u=i/n,a=(i+1)/n
      f.quad(loft(main,u,v),loft(main,a,v),loft(main,a,b),loft(main,u,b),colour,code)
      const at=f.st.length-8
      f.st[at]=u;f.st[at+1]=v;f.st[at+2]=a;f.st[at+3]=v
      f.st[at+4]=a;f.st[at+5]=b;f.st[at+6]=u;f.st[at+7]=b
    }
  }
}
function spread(f,grade,pattern){
  const [hull,racing,full,front]=liveries[pattern]
  f.beam([0,3.14,.954],[0,3.221,-4.593],.154,chrome,82)
  sail(f,true,full)
  sail(f,false,front)
  if(!grade)return
  f.beam([0,3.154,.611],[0,2.104,.908],.037,navy,1)
  f.beam([0,3.091,-1.533],[0,1.819,.839],.062,chrome,87)
  for(const s of [-1,1]){
    f.beam([.724*s,1.528,-5.622],[.024*s,3.201,-4.291],.027,cream,83)
    f.beam([s*1.205,1.282,-1.755],loft(false,1,0),.027,cream,84)
    f.beam([s*.067,15.688,.946],[s*.126,1.812,.924],.019,racing,2)
  }
  if(!f.detail)return
  // Under-load mainsheet blocks, an adjustable vang and the roach sliders.
  for(const z of [-4.47,-4.306,-1.532,-.435,.631]){
    const y=3.139+(.951-z)*.01453
    f.box(0,y,z,.182,.186,.069,black,82)
    f.box(0,y+.112,z,.063,.101,.041,chrome,82)
  }
  for(let i=0;i<15;i++){
    const y=3.365+i*.821
    f.box(0,y,.814,.099,.037,.129,i%2?chrome:black,1)
  }
  f.beam([0,15.285,.806],[0,15.644,.923],.022,brass,1)
  f.beam(loft(false,0,1),[0,15.656,.931],.031,black,1)
  f.beam([0,15.605,.923],[0,16.202,.928],.028,chrome,1)
  f.beam([-.102,15.862,.945],[.214,15.862,.945],.023,brass,1)
  f.box(.193,15.916,.944,.068,.103,.053,0xffdda2,3)
  for(const s of [-1,1]){
    capstan(f,s*1.315,1.349,-2.073,.113)
    f.beam([s*1.204,1.313,-1.74],[s*1.345,1.483,-2.096],.021,chrome,1)
    f.box(s*.826,1.786,-5.635,.456,.086,.077,hull,50)
    f.beam([s*.755,1.255,-5.65],[s*.755,1.79,-5.628],.054,chrome,1)
    f.box(s*.715,1.548,-5.624,.096,.165,.091,black,2)
    f.box(s*.716,1.548,-5.629,.127,.071,.04,brass,1)
    if(!f.near)continue
    // Halyards coiled over the coachroof. Offset successive turns.
    let old
    for(let j=0;j<=78;j++){
      const a=j*.533
      const r=1.096-j*.0085
      const p=[s*(.612+.208*r*cos(a)),1.87+j*.00054,.383*.9*r*sin(a)+.093]
      if(old)f.beam(old,p,.021,s<0?0x52707b:cream,2)
      old=p
    }
  }
}
function ties(f){
  if(!f.mid)return
  for(let s of [-1,1]){
    const start=rail(models[2],s,-.923,.868,.041)
    const end=[s*.899,1.301,-6.873]
    const low=[(start[0]+end[0])*.5,1.157,-6.365]
    f.beam(start,low,.037,0xb39568,2)
    f.beam(low,end,.037,0xb39568,2)
  }
}
// Build each combination only on first use. The small pattern attribute
// is constant on a panel, changing the cut, sail marks and hull trim.
export function vessel(grade,pattern,raised=true){
  const f=new Joiner(grade)
  sloop(f,{...models[2],free:true,raised})
  if(raised)spread(f,grade,pattern)
  else ties(f)
  if(f.mid)for(const side of [-1,1])lights(f,side,pattern)
  const mark=liveries[pattern][0]
  for(let i=3;i<f.c.length;i+=4){
    const type=f.c[i]
    if(type===-50){
      f.c[i-3]*=(mark>>16)/255
      f.c[i-2]*=((mark>>8)&255)/255
      f.c[i-1]*=(mark&255)/255
    }else if(type===80||type===81||type===13)f.c[i]+=.075*pattern
  }
  const complete=raised&&f.mid?helm(f,pattern):null
  f.profiles=null
  const mesh=f.build()
  complete?.(mesh)
  return mesh
}
