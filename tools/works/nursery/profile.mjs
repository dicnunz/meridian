import {S,D} from './read.mjs'
// Each measurement is a connected island, the junction with the stalk,
// and the tip in 266ths of the original sheet. The clip on the nettles
// removes the unneeded part of the twig shared by the UV island.
const nettles=[[2,48,41,6,35],[3,59,99,7,106],[4,49,169,5,164],[6,211,226,257,227]]
export const selection=[
 ['prayer',[[2,64,122,54,6],[0,188,116,171,5],[3,64,253,55,139],[1,183,246,167,138]]],
 ['flame',[[0,12,237,190,234],[1,183,146,4,166],[2,128,45,262,42],[3,243,254,224,111],[5,59,91,171,115],[4,9,20,120,45]]],
 ['russet',[[1,80,243,77,171],[2,136,167,127,107],[3,121,246,113,186],[4,151,86,146,20],[5,14,249,35,192],[6,35,85,56,27],[7,178,155,163,103]]],
 ['sumac',[[2,45,99,12,55],[3,51,63,82,104],[4,130,62,99,100],[7,151,7,138,53]]],
 ['vinca',[[2,85,257,161,221],[3,161,258,233,220],[4,39,185,66,116],[8,198,53,255,58],[9,146,194,198,189],[10,39,109,59,60],[11,201,80,152,85]]],
 ['nettle',nettles],['nettle',nettles,'dry_diff']
]
const {min,max,floor,ceil,hypot}=Math
export const cuts=32,sheetWidth=2048,sheetHeight=1536
export function outline(spec,d,tile){
 const [island,bx,by,tx,ty]=spec
 const L=hypot(ty-by,tx-bx)*S
 const u=(tx-bx)*S/L,v=(ty-by)*S/L,b=bx*S,c=by*S
 const face=d.groups[island]
 const big=tile<4
 const step=big?512:256,ox=big?tile*512:((tile-4)%8)*256,oy=big?0:512+floor((tile-4)/8)*256
 const atlas=step-18
 const positions=[]
 let left=10,right=-10,base=10,end=-10,sample=0
 const lo=tile>=28?-.021:-.105
 const reject=(x,y)=>(tile===13&&y>88*S)||((tile===29||tile===33)&&x<24*S&&y>107*S&&x+.868*y<124*S)
 for(let j=face.minY;j<=face.maxY;j++)for(let i=face.minX;i<=face.maxX;i++){
   if(d.labels[i+j*D]!==face.id||reject(i,j))continue
   const X=(-v*(i+.5-b)+u*(j+.5-c))/L,Y=(u*(i+.5-b)+v*(j+.5-c))/L
   if(Y<lo||Y>1.17||Math.abs(X)>.857)continue
   left=min(left,X);right=max(right,X);base=min(base,Y);end=max(end,Y)
   positions.push(X,Y);sample++
 }
 if(end-base<.72||sample<1100)throw Error('Missing blade '+tile+' '+sample)
 const padX=(right-left)*.016,padY=(end-base)*.0047
 left-=padX;right+=padX;base-=padY;end+=padY
 const rows=new Float32Array(4*(cuts+2))
 // Generate a tight strip swept up the midrib for the highest LOD,
 // with columns on both sides of the main vein. The narrowest row
 // retains enough width to close the seam with the supporting stem.
 for(let k=0;k<=cuts;k++){
    const Y=base+(end-base)*k/cuts,gap=(end-base)*(.653/cuts)+.43/L
    let a=1,bx=-1
    for(let j=0;j<positions.length;j+=2)if(Math.abs(positions[j+1]-Y)<gap){
       a=min(a,positions[j]);bx=max(bx,positions[j])
    }
    if(bx<a)throw Error('Empty strip at '+tile+' row '+k)
    const spine=(a+bx)*.5
    const pad=.816/L+.0032
    rows.set([max(left,a-pad),min(right,bx+pad),Y,spine],4*k)
 }
 rows.set([(ox+9.-atlas*left/(right-left))/sheetWidth,(oy+9.)/sheetHeight,atlas/(right-left)/sheetWidth,atlas/sheetHeight],4*(cuts+1))
 const scan=(i,j)=>{
   const X=left+(right-left)*(i+.5-9)/atlas,Y=base+(end-base)*(j+.5-9)/atlas
   const a=b-v*X*L+u*Y*L,e=c+u*X*L+v*Y*L
   const index=floor(a)+D*floor(e)
   const mask=!reject(a,e)&&Y>=lo&&a>=0&&e>=0&&a<D&&e<D&&d.labels[index]===face.id
   return {a:a-.5,e:e-.5,mask}
 }
 return {ox,oy,step,rows,scan,u,v}
}
