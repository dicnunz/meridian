import {width, length, bayLength as pitch, shoreline} from './bounds.js'
import {annex, stair} from './walkways.js'
import {ventX,ventY,ventR} from './crank.js'

// Project a complete draw (or a complete index range) onto the near
// face of the bricks. Leave the entire rectangle of each opening clear,
// including the stone in the corners around the fanlights. A view of a
// single pane through two doors must keep everything along that ray.
const {abs,sin,cos}=Math
const R=15000
const portal=(x,w,b,t)=>[x-w*.5,x+w*.5,b,t]
const side=west=>{
 const rows=[]
 for(let i=-3;i<=3;i++){
    rows.push(portal(i*pitch,west?4.56:5.08,west?5.47:1.944,10.54))
    if(west&&abs(i)===2)rows.push(portal(i*pitch,2.246,4.148,6.954))
    if(west&&(i===0||abs(i)===3))rows.push(portal(i*pitch,3.19,0,3.29))
    if(!west&&i===-1)rows.push(portal(i*pitch,3.41,0,3.94))
 }
 return rows
}
const west=side(true),east=side(false)
const apron=[portal(4.73,3.87,0,3.35),portal(0,8.03,3.761,13)]
for(let s of [-1,1])apron.push(portal(ventX*s,2*ventR,ventY-ventR,ventY+ventR))
const street=[portal(4.73,6.512,0,4.728)]
// Curvature can open a subpixel seam at a T junction between two
// differently sized faces. Include the horizontal seams in the clear set.
apron.push(portal(0,2*width,3.342,3.769))
street.push(portal(0,2*width,4.72,4.736))
const shop=[[-21.6,2.26],[-16.086,3.546],[-10.372,3.03],[-5.061,3.498],
   [0,2.259],[4.961,3.674],[10.602,3.632],[15.577,2.212],[21.563,4.013]]
   .map(([c,w])=>portal(c,w,c===0||c===-21.6?0:1.214,3.322))
const cx=(annex.west+annex.east)*.5
const north=[portal(cx+1.994,1.127,1.214,3.322),portal(annex.door,2.049,0,3.01),portal(cx-2.162,1.253,1.214,3.322)]
north.push(portal(0,60,1.207,1.221),portal(0,60,3.315,3.329))
const south=[portal(cx-1.373,2.269,1.214,3.322),portal(cx+1.158,1.784,1.214,3.322)]
south.push(portal(0,60,1.207,1.221),portal(0,60,3.315,3.329))
const slab=[[annex.south-annex.slot,annex.south+annex.slot,annex.insideCut,stair.top]]
for(const z of [annex.insideCut,stair.top])slab.push(portal(0,60,z-.01,z+.01))
const faces=[
 ['x',-width,.318,-length,length,0,11.32,west],
 ['x',width,.318,-length,length,0,11.32,east],
 ['z',-length,.318,-width,width,0,11.32,apron],
 ['z',length,.318,-width,width,0,11.32,street],
 ['x',annex.west,.218,-annex.end+.218,annex.end-.218,0,3.924,shop],
 ['z',-annex.end,.218,annex.west,annex.east,0,3.924,north],
 ['z',annex.end,.218,annex.west,annex.east,0,3.924,south],
 ['y',4.092,.168,annex.west-.306,annex.east+.017,-annex.end-.287,annex.end+.287,slab]
]

// Local coordinates are exact in the flat reflection. For the primary
// camera rotate to the tangent of the face before projecting. Over these
// bounds the change of y in the bend is below .154 m and scale in x
// remains in [.997,1.001]. Shorten both ends of each solid rectangle.
const near=(a,e,x,y)=>e+(a-e)*(a<e?y:x)
const far=(a,e,x,y)=>e+(a-e)*(a>e?y:x)
export function wallView(flat=false){
 const tests=faces.map(([axis,centre,half,l,r,b,t,opens])=>{
   const east=axis==='x',floor=axis==='y'
   const pad=east?.033:.093
   const tolerance=floor?.044:.054
   let sign,plane,distance,u,v
   function set(x,y,z){
     const value=east?x:floor?y:z
     sign=value>=centre?1:-1
     plane=centre+sign*half
     const angle=flat?0:(east?x-plane:x)/R
     const radius=R-shoreline.y-y
     const horiz=flat?(east?x-plane:x):radius*sin(angle)
     const vertical=y+radius*(1-cos(angle))
     distance=sign*(east?horiz:floor?vertical-plane:z-plane)
     u=east?z:horiz
     v=floor?z:vertical
   }
   function covers(a,h){
     if(distance<.125)return false
     const span=sign>0?plane-h[axis]:a[axis]-plane
     if(span<(floor?.174:.05))return false
     const back=sign>0?plane-a[axis]:h[axis]-plane
     const loss=floor?.156:.023
     const padY=floor&&!flat?.021:.001
     const f=(distance-padY)/(distance+1.001*back+loss)
     const g=(distance+padY)/(distance+.997*span-loss)
     const lu=east?a.z:a.x-.119,hu=east?h.z:h.x+.119
     const x=near(lu,u,f,g)-pad
     if(x<=l)return false
     const y=far(hu,u,f,g)+pad
     if(y>=r)return false
     const lv=floor?a.z:a.y-.02,hv=floor?h.z:h.y+(flat?.02:.17)
     const z=near(lv,v,f,g)-tolerance
     if(z<=b)return false
     const w=far(hv,v,f,g)+tolerance
     if(w>=t)return false
     for(let i=0;i<opens.length;i++){
        const d=opens[i]
        if(y>=d[0]&&x<=d[1]&&w>=d[2]&&z<=d[3])return false
     }
     return true
   }
   return {set,covers}
 })
 let ex=1e10,ey=1e10,ez=1e10,active=false
 function at(x,y,z){
    if(ex===x&&ey===y&&ez===z)return active?hidden:null
    ex=x;ey=y;ez=z
    active=abs(x)<56&&abs(y)<35&&abs(z)<65
    if(!active)return null
    for(let i=0;i<tests.length;i++)tests[i].set(x,y,z)
    return hidden
 }
 function hidden(box){
    const a=box.min,h=box.max
    if(a.x< -39||h.x>39||a.y< -9||h.y>26)return false
    for(let i=0;i<tests.length;i++)if(tests[i].covers(a,h))return true
    return false
 }
 return at
}
