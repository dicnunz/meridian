import {fieldKit} from '../../../src/valley/people/fieldKit.js'
import {writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
// In the unfolded bind pose, the palms face inwards. Solve the short
// visibility of each limb independently from the jacket and the other
// moving limbs. Only the glove touches the lever during a grip.
const gear=fieldKit(null)
const {position:p,normal:n,piece:id}=gear.attributes
const a=new Float32Array(3*p.count)
const b=new Float32Array(3*p.count)
const c=new Uint32Array(p.count)
const mapping=new Map([
  [0,[0,0]],[1,[0,0]],
  [3,[1,0]],[5,[1,-.867]],
  [6,[2,0]],[8,[2,-.867]],
  [9,[3,0]],[11,[3,-.562]],
  [12,[4,0]],[14,[4,-.562]],
  [27,[5,0]],
])
for(let i=0;i<p.count;i++){
    const [x,y]=mapping.get(id.getX(i))
    const j=3*i
    a[j]=x+p.getX(i)
    a[j+1]=y+p.getY(i)
    a[j+2]=p.getZ(i)
    b[j]=n.getX(i);b[j+1]=n.getY(i);b[j+2]=n.getZ(i)
    assert(Number.isFinite(a[j]+a[j+1]+a[j+2]))
    assert(Math.abs(Math.hypot(b[j],b[j+1],b[j+2])-1)<.0001)
}
const rows=[Uint32Array.of(p.count,gear.index.count/3),a,b,c,Uint32Array.from(gear.index.array)]
writeFileSync(process.argv[2],Buffer.concat(rows.map(u=>Buffer.from(u.buffer))))
