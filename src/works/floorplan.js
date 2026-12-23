// Room drawings in metres. The final arguments are yaw and optional
// rotation about the transverse and longitudinal axes, in degrees.
// Individual hand tools rest at the height of the actual worktop or tray.
import {pot} from './tea.js'
import {trunnion} from './ventPlan.js'
import {stock} from './stock.js'
const locations=[]
export const deskSeat=Object.freeze([-13.78,.0148,22.672,12])
export const madeToFit=[]
export const kit=locations
export function furnish(name,cells){
 locations.push([name,cells])
 for(let [key,x,y,z,yaw=0,pitch=0,roll=0,tint,solid=true] of cells){
    if(solid===false)continue
    const [w,h,d]=stock[key].extent
    if(Math.max(w,h,d)<.42&&key!=='boots')continue
    const angle=yaw*Math.PI/180
    const depth=.5*(d*Math.cos(pitch*Math.PI/180)+h*Math.abs(Math.sin(pitch*Math.PI/180)))
    if(key==='chair'&&x===deskSeat[0]&&z===deskSeat[2]){
      // Sleeve cuffs reach past the seat, mostly behind the chair.
      const k=Math.sin(angle),t=Math.cos(angle)
      madeToFit.push([x-.267*k,z-.267*t,h+y+.057,t,k,.429,.146,y+.184])
    }
    madeToFit.push([x,z,h+y,Math.cos(angle),Math.sin(angle),w*.5,depth,y])
 }
}
// Equipment around the third engine was disconnected for repair before
// the end of the shift. There is an uninterrupted through-lane beside it.
furnish('block',[
 ['trolley',7.129,.002,5.835,-54],
 ['stillson',7.04,.904,5.667,33,90],
 ['gloves',7.388,.905,6.126,-27],
 ['oiler',6.773,.904,5.534,-26],
 ['jerry',7.272,.201,5.992,-54],
 ['welder',8.628,.002,6.716,-116],
 ['pail',8.064,.003,7.483,21],
])
furnish('repairs',[
 ['vice',8.193,.8317,10.076,-90,0,0,null,false],
 ['hammer',8.721,.917,9.573,12,90],
 ['spanner',8.501,.917,9.451,7,90],
 ['toolbox',8.553,.917,8.819,-83],
 ['tin',8.913,.917,8.677,-118],
 ['stool',7.675,.002,9.309,-12],
 ['drawers',8.667,.002,11.851,-78],
 ['broom',9.653,.005,11.865,-74,10],
 ['ringKey',8.537,.917,10.696,-17],
 ['chest',8.635,.178,9.176,-90],
])
furnish('backWall',[
 ['shelf',9.601,.002,20.243,-90],
 ['tin',9.613,.926,20.46,-87],
 ['chest',9.591,.434,20.248,-90],
 ['oiler',9.448,1.416,20.464,-76],
 ['fuses',9.829,1.689,17.953,-90],
 ['boots',8.628,.003,19.968,-112],
 ['dolly',8.233,.003,22.267,119],
 ['drum',-2.479,.004,23.816,-36],
 ['drum',-1.789,.004,23.532,-18,0,0,0xd2d2c9],
])
furnish('transfer',[
 ['compressor',8.617,.003,-2.11,-13],
 ['unit',7.859,.002,-3.66,-44],
 ['hose',10.185,.993,-8.9,-90],
 ['pail',9.162,.003,-9.348,118,0,0,0x958481],
 ['drum',9.416,.004,-10.876,80],
 ['shelf',9.587,.002,-20.368,-90,0,0,0x8fa4a5],
 ['pail',9.716,.004,-19.327,-66],
 ['tin',9.701,.926,-20.554,-93],
 ['tin',9.626,.926,-20.714,-84],
 ['toolbox',9.472,1.416,-20.357,-90],
])
furnish('watch',[
 ['desk',-13.792,.004,23.852,180],
 ['taskLight',-13.116,.84,23.99,48],
 ['book',-14.434,.8044,23.581,174],
 ['chair',...deskSeat,0,0,0x78553e],
 ['handset',-11.217,1.518,23.796,-90],
 ['kettle',...pot],
 ['chair',-15.187,.004,23.547,226,0,0,0x46594e],
 ['book',-16.883,.881,20.343,-81,0,0,0x95989d],
 ['boots',-12.16,.004,18.268,-26],
])
furnish('worksBench',[
 ['pillar',-16.566,.868,-9.446,86],
 ['stool',-15.406,.004,-8.839,83],
 ['chest',-16.484,.004,-9.175,90],
 ['drawers',-16.564,.004,-6.177,90],
 ['tin',-16.809,.868,-8.743,73],
 ['oiler',-16.769,.868,-8.369,77],
 ['stillson',-16.39,.868,-8.668,-27,90],
 ['toolbox',-16.612,.868,-7.069,89,0,0,0x91c1cd],
 ['gloves',-16.483,.868,-7.562,71],
 ['pail',-16.49,.004,-10.715,84],
 ['drum',-12.212,.004,-18.171,44,0,0,0x85714f],
 ['drum',-12.294,.004,-17.407,41,0,0,0xa68876],
 ['boots',-16.832,.004,-2.086,67,0,0,0x729298],
])
furnish('stock',[
 ['chest',-16.698,.004,-18.341,82],
 ['chest',-16.698,.3827,-18.341,82,0,0,0xa7bac3],
 ['broom',-16.997,.004,-19.566,86,9],
 ['shelf',-16.831,.004,-16.709,90],
 ['toolbox',-16.866,.437,-16.652,-97,0,0,0xdca572],
 ['chest',-16.817,.93,-16.701,90,0,0,0xe5ab82],
 ['tin',-16.639,1.416,-16.896,6],
 ['tin',-16.588,1.416,-16.672,41],
 ['dolly',-15.828,.004,-13.361,102,0,0,0xa09e59],
 ['hose',-17.272,1.428,-13.844,90],
 ['trolley',-12.491,.004,-2.963,90,0,0,0xbc8e7c],
 ['chest',-12.434,.205,-2.841,90],
 ['hammer',-12.454,.909,-3.176,61,90],
 ['gloves',-12.53,.909,-2.724,-67],
])
export const fixtures=[
 [-12.427,-11.147,7.061,7.712],[-12.208,-11.147,7.826,8.426],
 [-11.892,-11.114,17.781,19.832],
 [-17.228,-16.433,18.862,20.854],
 [-17.276,-16.93,20.954,22.323],
 [-17.16,-16.298,22.454,24.331],
 [-17.367,-16.919,-5.302,-3.523],
 [-17.399,-16.986,-3.253,-1.497],
 [-17.103,-16.019,-10.176,-6.738],
 [-12.071,-11.206,-16.971,-11.431],
 [-12.212,-11.286,-5.806,-4.574],
 [-11.989,-11.269,-4.512,-2.882],
 [-12.08,-11.206,-9.888,-5.92]
]
export function kitObstacle(x,y,z,r){
 if(x< -10.43&&y<3.88){
   // Sweep of the oscillating guard. Reserve its front as well as
   // its base so the player's shoulder cannot go through the cage.
   if(Math.hypot(x-trunnion[0],z-trunnion[2])<.335+r)return true
   for(let i=0;i<fixtures.length;i++){
     const a=fixtures[i]
     if(x>a[0]-r&&x<a[1]+r&&z>a[2]-r&&z<a[3]+r)return true
   }
 }
 for(let i=0;i<madeToFit.length;i++){
   const v=madeToFit[i],a=x-v[0],b=z-v[1]
   if(Math.abs(a)>1.37+r||Math.abs(b)>1.37+r||y-1.76>v[2]||y+.19<v[7])continue
   const u=Math.max(0,Math.abs(a*v[3]-b*v[4])-v[5])
   const w=Math.max(0,Math.abs(a*v[4]+b*v[3])-v[6])
   if(u*u+w*w<=r*r)return true
 }
 return false
}
