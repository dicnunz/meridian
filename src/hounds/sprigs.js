import {rng} from '../land.js'

const {sin,cos,PI}=Math
const tau=2*PI

// Tiny meshes in units of plant height. Each ribbon is shaded from the stem
// to the translucent edge, so a blade remains readable from either side.
export function sprig(flower=false) {
  const pos=[],ink=[],index=[]
  function point(x,y,z,r,g,b,part=0){
    const i=pos.length/3
    pos.push(x,y,z)
    ink.push(r,g,b,part)
    return i
  }
  function face(a,b,c){index.push(a,b,c)}
  function panel(a,b,c,d){face(a,b,c);face(c,b,d)}
  function blade(angle,distance,len,bend,width,tint,h=0,leaf=false) {
    const c=cos(angle),s=sin(angle)
    const x=distance*c,z=distance*s
    function p(t,side,luma){
      const arc=bend*t*(.34+.66*t)
      const lift=h+len*t-.075*bend*t*t
      const k=luma*tint
      return point(x+c*arc-s*side,lift,z+s*arc+c*side,k*(1+t*.115),k,k*(1-.147*t))
    }
    const half=width*.5
    const a=p(0,leaf?0:-half,.55)
    const b=leaf?a:p(0,half,.61)
    const l=p(.598,-half*(leaf?1.46:.747),.99)
    const r=p(.598,half*(leaf?1.46:.747),1.14)
    const tip=p(1,.125*half,1.25)
    if(leaf)face(a,l,r)
    else panel(a,b,l,r)
    face(l,r,tip)
  }
  if(!flower){
    const rand=rng(2085)
    for(let i=0;i<5;i++){
      const outer=i>=3
      const len=(outer?.619:.887)+.287*rand()
      blade(i*2.39996+.397*rand(),.072+rand()*(outer?.791:.477),
        len,.173+(outer?.61:.289)*rand(),.078+.073*rand(),.763+.316*rand(),-.076)
    }
    // Two bowed sprays carry the finer strands between silhouette leaves.
    // Ink.xy is UV on these faces. The two sheets sample different sprays.
    for(let sheet=0;sheet<2;sheet++){
      const angle=sheet*1.479
      const c=cos(angle),s=sin(angle)
      let prev
      for(const t of [0,.55,1]){
        const side=1.27+.07*t,y=1.296*t-.179,z=.295*t*t-.096
        const l=point(-side*c+z*s,y,side*s+z*c,0,t,sheet,4)
        const r=point(side*c+z*s,y,-side*s+z*c,1,t,sheet,4)
        if(prev)panel(prev[0],prev[1],l,r)
        prev=[l,r]
      }
    }
  }else {
    // A ridged stem, four small lanceolate leaves and a cupped flower head.
    const top=1.05
    let last=null
    for(let i=0;i<=4;i++){
      const s=sin(tau*i/4),c=cos(tau*i/4)
      const a=point(c*.015,-.079,s*.015,.38,.59,.254,1)
      const b=point(c*.011,top,s*.011,.668,.743,.285,1)
      if(last)panel(last[0],last[1],a,b)
      last=[a,b]
    }
    for(let i=0;i<4;i++)blade(i*2.399,0,.24,.244,.128,.882,.2+i*.132,true)
    for(let i=0;i<11;i++){
      const a=i*tau/11,c=cos(a),s=sin(a)
      const lift=sin(i*2.714)*.035
      function petal(r,y,w,k){
        return point(r*c-w*s,top+y,r*s+w*c,k,k,k,2)
      }
      const root=petal(.02,0,0,.723)
      const l=petal(.118,.022+lift*.56,-.032,.946)
      const m=petal(.122,.009+lift*.53,0,.847)
      const r=petal(.115,.027+lift*.54,.032,.971)
      const a1=petal(.166,.051+lift,-.023,.998)
      const b1=petal(.168,.05+lift,.024,.996)
      const end=petal(.179,.049+lift,0,.974)
      face(root,l,m);face(root,m,r)
      face(l,a1,m);face(m,a1,end)
      face(r,m,b1);face(m,end,b1)
    }
    const crown=point(0,top+.062,0,1,.866,.232,3)
    let prev
    for(let i=0;i<=10;i++) {
      const a=i*tau/10
      const p=point(.066*sin(a),top+.012,.066*cos(a),.928,.563,.073,3)
      if(i)face(crown,p,prev)
      prev=p
    }
  }
  return {position:new Float32Array(pos),ink:new Float32Array(ink),index}
}
