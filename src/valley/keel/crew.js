import {grip,helmGear} from './steering.js'
import {Figure} from '../../figure.js'
import {portrait} from '../../face.js'

const {sin,cos,PI}=Math
const sailors=[
  [16,0xc9885a,0x452b22,0xede0bc,0x35445a,0xd75824,0x253447],
  [7,0x92513d,0x22181b,0x345c71,0xb7a58c,0xc89028,0x202e48],
  [29,0xe4a07b,0x6e3521,0x8c3030,0x333b42,0xef8327,0xecddca],
  [21,0x985336,0x281714,0x304952,0x353c43,0x26527a,0xc95b39],
  [35,0xbf7d4f,0x584438,0xdaa14b,0x474448,0x2f4761,0x4b5145]
]
// Loft perpendicular cuffs and seams on a series of inclined ellipses.
// Vertex stations follow the folds rather than cutting through a bend.
function cloth(f,colour,n,rings,material=85){
  const r=(i,a)=>{
    const [x,y,z,w,h,k=0]=rings[i]
    return [x+w*cos(a),y-h*k*sin(a),z+h*sin(a)]
  }
  const normal=(i,t)=>{
    const [x,y,z,w,h,k=0]=rings[i]
    const a=r(Math.max(i-1,0),t),b=r(Math.min(i+1,rings.length-1),t)
    const u=b[0]-a[0],v=b[1]-a[1],s=b[2]-a[2]
    const nx=h*cos(t)*(v+k*s),ny=-s*w*sin(t)-u*h*cos(t),nz=k*ny+w*sin(t)*(v+k*s)
    return [nx,ny,nz]
  }
  for(let j=0;j<n;j++){
    const a=j*2*PI/n,b=(j+1)*2*PI/n
    for(let i=1;i<rings.length;i++){
      f.quad(r(i-1,a),r(i-1,b),r(i,b),r(i,a),colour,material,1,1,
         i===1||i===rings.length-1?.83:1)
      f.soften(normal(i-1,a),normal(i-1,b),normal(i,b),normal(i,a))
    }
  }
}
export function helm(f,pattern){
  helmGear(f)
  const [id,skin,hair,shirt,trouser,bib,cap]=sailors[pattern]
  const n=f.near?15:f.detail?9:5
  const leather=0x393431
  for(const s of [-1,1]){
    const q=s*.104
    // One heel is half a boot length forward to take the tiller load.
    const x=.201*s,z=-4.784+q
    if(f.detail){
      cloth(f,leather,n,[
        [x,1.317,z+.048,.067,.135],[x,1.349,z+.052,.069,.141],[x,1.39,z+.072,.064,.121],
        [x,1.432,z+.018,.055,.072],[x,1.465,z,.05,.054]])
      cloth(f,0xbeb6a0,n,[[x,1.316,z+.048,.069,.14],[x,1.334,z+.052,.071,.143]])
    }
    cloth(f,trouser,n,[
      [x,1.39,z,.07,.081],[x,1.432,z,.086,.088],
      [x*.969,1.465,z+.01,.078,.076],[x*.95,1.51,z+.01,.083,.086],
      [x*.81,1.653,z+.047,.085,.091],[x*.76,1.71,z+.086,.081,.101],
      [x*.73,1.763,z+.092,.087,.1],[.123*s,1.839,z+.069,.09,.105],
      [.104*s,2.038,-4.721+q*.33,.098,.112],[.091*s,2.131,-4.745,.095,.119]])
  }
  cloth(f,trouser,n,[[0,2.013,-4.74,.143,.104],[0,2.094,-4.747,.191,.132],[0,2.168,-4.743,.176,.119]])
  cloth(f,shirt,n+3,[
    [0,2.071,-4.744,.205,.16],[0,2.111,-4.741,.216,.165],
    [0,2.144,-4.731,.2,.159],[0,2.184,-4.74,.202,.149],
    [0,2.239,-4.714,.193,.141],[0,2.37,-4.716,.206,.143],
    [0,2.552,-4.689,.225,.136],[0,2.612,-4.684,.212,.134],
    [0,2.671,-4.68,.131,.097],[0,2.691,-4.678,.061,.063]])
  cloth(f,skin,n,[[0,2.622,-4.682,.067,.075],[0,2.807,-4.644,.061,.071]])
  for(const s of [-1,1]){
    // Taut inflatable yoke, black webbing and slots of reflective tape.
    const at=(y,z,w,h)=>[.114*s,y,z,w,h]
    cloth(f,bib,n,[
      at(2.244,-4.58,.047,.062),at(2.284,-4.581,.079,.072),
      at(2.46,-4.57,.087,.069),at(2.574,-4.577,.089,.068),
      at(2.654,-4.619,.082,.126),at(2.697,-4.664,.066,.088),
      at(2.702,-4.691,.054,.014)])
    if(f.detail){
      f.beam([s*.144,2.254,-4.586],[s*.206,2.259,-4.688],.041,leather,85)
      f.beam([s*.206,2.259,-4.688],[s*.164,2.265,-4.828],.041,leather,85)
      f.beam([s*.143,2.677,-4.649],[s*.131,2.637,-4.796],.048,0x292427,85)
      f.beam([s*.131,2.637,-4.796],[s*.053,2.398,-4.865],.045,0x292427,85)
      f.beam([s*.053,2.398,-4.865],[s*.071,2.262,-4.873],.042,0x292427,85)
      f.box(0,2.265,-4.861,.32,.043,.026,0x312d28,85)
      f.box(s*.119,2.55,-4.509,.101,.053,.012,0xedead9,85)
    }
    grip(f,s,shirt,skin)
  }
  if(f.detail)for(let y of [2.264,2.334]){
    f.box(0,y,-4.538,.27,.032,.028,0x292324,85)
    f.box(0,y,-4.513,.052,.039,.019,0x614e3f,85)
  }
  // Last in the buffer because the head uses genuinely indexed topology.
  const head=new Figure(f.near?1:0)
  portrait(head,id,skin,hair,cap,id%2)
  const g=head.finish(),v=g.attributes
  const start=f.p.length/3
  for(let j=0;j<v.position.count;j++){
    const a=3*j,b=4*j,code=head.tint[b+3]
    f.p.push(head.pos[a],2.724+head.pos[a+1],-4.633+head.pos[a+2])
    f.c.push(head.tint[b],head.tint[b+1],head.tint[b+2],86)
    if(Math.round(code)===8)f.st.push((Math.abs(head.pos[a])-.032)/.017,(head.pos[a+1]-.1235)/.017)
    else f.st.push(2,2)
  }
  for(let k of head.index)f.i.push(start+k)
  return (ship)=>{
    const norm=ship.attributes.roundNormal
    for(let i=0;i<v.position.count;i++)
       norm.setXYZ(start+i,v.normal.getX(i),v.normal.getY(i),v.normal.getZ(i))
    g.dispose()
  }
}
