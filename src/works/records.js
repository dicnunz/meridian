// On the night desk the working drawings are a measured longitudinal
// section of the room next door. The roster and journal on the board
// are printed from separate plates, down to the initials of the staff.
import {workCoat} from './twill.js'
import {shade} from './fitter.js'
import {changing} from './changing.js'
import {overhaul} from './overhaul.js'
import {drillLamp} from './addresses.js'
import {heating} from './heating.js'
import {telephone} from './receiver.js'
import {circulator} from './circulator.js'
import {venetian} from './blinds.js'
import {wallPrints} from './paperGoods.js'
import {floorCloth} from './tapestry.js'
import {M,tone,colour} from './material.js'
import {PI,TAU,X,Y,Z,plus,add,blend,mul,pseudo,radial} from './casting.js'
import {labelUV} from './folio.js'
import {stamp,legend} from './legend.js'
import {gauge,panel} from './indicators.js'
import {nut,tube,flange,valve} from './fittings.js'
const both=[-1,1]
const wood=colour(M.timber,0x7f492d)
const beige=colour(M.paint,0x968977)
const trim=colour(M.green,0x24403e)
const umber=colour(M.cork,0x6e4733)
const black=colour(M.iron,0x303335)
const paper=colour(M.paper,0xe9dab9)
const oatmeal=colour(M.cream,0xd1cbbd)
const white=colour(M.cream,0xf1eddb)
const ink=colour(M.enamel,0x1c2632)
const slate=colour(M.coal,0x3d474c)
const mint=colour(M.cladding,0x768579)
const primrose=colour(M.warn,0xc3923d)
const shelf=colour(M.paint,0x2d524d)
const copper=colour(M.copper,0xb17749)
const bronzePin=colour(M.copper,0x93522e)
function porcelain(g,p,mat,angle){
 g.yaw(p,angle,()=>{
   g.lathe([0,0,0],Y,[[0,0],[0,.036],[.008,.043],[.073,.045],[.082,.048],[.088,.048,trim],[.088,.044,trim],
     [.085,.041],[.023,.039],[.022,0,colour(M.enamel,0x321a0e)]],mat,18)
   const path=[]
   for(let i=0;i<=12;i++){
     const a=1.761*(i/6-1)
     path.push([.043+.027*Math.cos(a),.046+.025*Math.sin(a),0])
   }
   g.sweep(path,.0049,mat,7)
 })
}
function records(g,w,h,rng,unit=.29){
 let x=-w/2+.019
 const covers=[0x70653e,0x916342,0x603026,0x2c4d4b,0x2a3645,0x2b372f,0x75514a]
 for(let j=0;j<33;j++){
   const a=.036+.051*rng()
   if(x+a>w*.5-.008)break
   const z=.135-.037*rng(),b=Math.min(h-.02,unit*(.767+.236*rng()))
   const k=colour(M.paint,covers[Math.floor(rng()*covers.length)])
   g.box(x+a*.5,b*.5,z-.101,a,b,.202,k,32)
   if(a>.047&&j===6&&b>.227&&k.colour===0x2c4d4b){
     g.plane([x+a*.5,b*.488,z+.001],[a*.88,0,0],[0,b*.956,0],
       colour(M.letterpress,0xf2f1ed),labelUV('filing'))
     x+=a+.003
     continue
   }
   g.box(x+a*.5,b*.713,z+.001,a*.887,.068,.003,paper,2)
   g.box(x+a*.5,b*.783,z+.003,a*.653,.012,.003,ink,2)
   if(rng()>.39){
     for(let s of both)g.box(x+a*.5,b*.172+s*.013,z+.002,a,.008,.004,M.brass,2)
   }
   x+=a+.003
 }
}
function files(g){
 const rng=pseudo(1102)
 // Freestanding case on the west side of the office.
 g.yaw([-16.737,.003,23.411],PI*.5,()=>{
   const w=1.676
   g.box(0,1.153,-.212,w,2.306,.036,wood)
   for(let s of both){
     g.box(s*(w+.032)*.5,1.158,0,.058,2.316,.471,wood)
     g.box(s*(w+.032)*.5,1.169,.232,.068,2.331,.039,beige)
   }
   g.bevel(0,2.324,0,w+.219,.086,.563,.012,wood)
   g.box(0,.079,0,w+.143,.157,.506,wood,32)
   for(let i=0;i<7;i++){
     const y=.162+i*.354
     g.box(0,y,.007,w,.031,.429,M.timber,12)
     g.box(0,y,.226,w,.034,.017,beige,12)
     if(i===6)break
     const u=rng()*.49-.238
     g.box(u,y+.18,0,.032,.332,.438,wood,48)
     for(let s of both){
       const l=s<0?-w/2:u+.023,r=s>0?w/2:u-.023
       g.place([(l+r)/2,y+.016,.077],()=>{
          if((i!==2||s>0)&&(i!==5||s<0)&&(i!==0||s<0))records(g,r-l,.341,rng)
          else if(i===0){
             for(let j=0;j<5;j++)g.box(0,.024+j*.047,0,r-l-.05,.043,.247,
               j%2?paper:colour(M.paper,0xcdb592))
          }else{
            for(let t of both){
               const c=(r-l)*.233*t
               g.box(c,.107,-.031,(r-l)*.41,.214,.289,slate)
               g.box(c,.196,-.03,(r-l)*.42,.032,.302,umber)
               g.box(c,.132,.118,.131,.048,.009,M.brass,2)
               g.box(c,.132,.122,.116,.031,.004,paper,2)
            }
          }
       })
     }
   }
 })
}
function board(g){
 // The drawing straddles a projecting pier. Two steel returns pick
 // up the flat wall behind the frame at the other end.
 for(let h of [1.682,2.641]){
   g.box(-11.437,h,19.516,.666,.071,.058,trim)
   g.box(-11.657,h,18.089,.226,.089,.087,trim)
   g.box(-11.159,h,19.516,.088,.153,.171,M.iron)
 }
 g.yaw([-11.752,2.172,18.833],-PI*.5,()=>{
   const w=1.96,h=1.239
   g.box(0,0,.037,w,h,.076,umber)
   for(let s of both){
     g.bevel(0,s*(h/2+.027),.055,w+.126,.074,.126,.008,wood)
     g.bevel(s*(w/2+.03),0,.056,.066,h-.022,.126,.008,wood,48)
   }
   stamp(g,[0,0,.076],X.map(n=>n*1.916),Y.map(n=>n*1.209),'plan')
   for(let i of both)for(let j of both){
     g.rod([i*.942,j*.588,.076],[i*.942,j*.588,.084],.007,M.brass,9,true)
   }
 })
 g.yaw([-15.448,1.674,17.785],0,()=>{
   const w=2.191,h=1.132
   g.box(0,0,.037,w,h,.076,umber)
   for(let s of both){
     g.bevel(0,s*h*.5,.061,w+.051,.041,.066,.006,enamelBlue)
     g.box(s*w*.5,0,.06,.049,h,.072,trim,48)
   }
   function notice(x,y,z,theta,wide,key){
     g.roll([x,y,z],theta,()=>{
        const high=wide*legend[key][3]/legend[key][2]
        stamp(g,[0,0,0],mul(X,wide),mul(Y,high),key)
        for(let s of both)g.rod([s*(wide/2-.024),high/2-.021,-.006],
         [s*(wide/2-.024),high/2-.021,.011],.009,s<0?M.warn:M.flywheel,7,true)
     })
   }
   notice(-.529,-.014,.078,-.014,.86,'schedule')
   notice(.307,.094,.08,.025,.713,'service')
   notice(.802,-.267,.082,-.161,.387,'seal')
   for(let s of both){
      g.box(s*.967,0,-.024,.073,h+.167,.057,enamelBlue)
   }
 })
 g.yaw([-11.117,2.319,23.814],-PI*.5,
   ()=>panel(g,[0,0,0],'phone',.721,M.iron))
}
const enamelBlue=colour(M.paint,0x2c3c42)
function paperRoll(g,pos,axis,length,r,shade=paper){
 const end=plus(pos,axis,length)
 g.rod(pos,end,r,shade,11,true)
 for(let [o,n] of [[pos,mul(axis,-1)],[end,axis]]){
   g.rod(o,plus(o,n,.002),.77*r,umber,11,true)
   g.ring(plus(o,n,.0021),n,r*.81,.005,.002,beige,9)
 }
 for(let u of [.219,.781])g.rod(plus(pos,axis,u*length-.009),
      plus(pos,axis,u*length+.009),r+.0018,M.copper,10,true)
}
// A lined writing surface under the watchkeeper's drawing. Its chart
// follows the desk rather than the irregular triangles of its carcass.
function pad(g){
 const hide=colour(M.cork,0x504438),bronzebar=colour(M.brass,0x93713e)
 const jade=colour(M.enamel,0x323931)
 const h=.804
 g.place([-13.792,h,23.866],()=>{
   g.accuracy(5.5,()=>{
     g.bevel(0,-.00608,0,1.956,.01216,.876,.0025,hide,32)
   })
   for(let k=0;k<2;k++){
     const x=.95-.006*k,z=.411-.006*k,t=k?.001:.0025
     for(let s of both){
       g.box(s*x,.00019,0,t,.00044,z*2+t,bronzebar,47)
       g.box(0,.00019,s*z,x*2-t,.00044,t,bronzebar,47)
     }
   }
   for(let x of both)for(let z of both){
     const p=[.937*x,.00028,.397*z]
     g.ring(p,Y,.0048,.0011,.00024,M.brass,10)
   }
 })
 // A cast counterweight, thumb switch and strain relief. The cloth
 // covered flex falls off the back of the desk toward the skirting.
 g.place([-13.102,h,24],()=>{
   g.lathe([0,0,0],Y,[[0,.097],[.004,.1],[.009,.102,M.brass],[.013,.102],
     [.021,.097],[.027,.08],[.032,.031],[.036,.028,black],[.036,0,black]],jade,26)
   g.ring([0,.018,0],Y,.099,.002,.003,bronzebar,28)
   g.lathe([.048,.023,-.023],Y,[[0,.014],[.01,.015],[.013,.011],
    [.014,.007,black],[.024,.006,black],[.024,0,black]],M.brass,10)
   g.rod([.002,.01,.079],[.002,.01,.122],.008,M.rubber,9,true,.005)
   tube(g,[[.002,.01,.12],[.018,.005,.189],[-.004,.005,.247],[-.082,.005,.314],
     [-.096,.005,.443],[-.108,.004,.513],[-.119,-.102,.518],[-.09,-.217,.539],
     [-.024,-.328,.553],[.094,-.364,.574],[.237,-.347,.595],[.298,-.241,.612],
     [.31,-.099,.641],[.318,-.01,.641],[.318,.011,.686]],.0049,M.rubber,.031,7,4)
   g.bevel(.318,.011,.733,.095,.144,.049,.006,M.cream)
   g.rod([.318,.011,.663],[.318,.011,.72],.028,jade,10,true)
   for(let side of both)g.rod([.318,.011+.058*side,.706],[.318,.011+.058*side,.713],.004,M.brass,8,true)
 })
 // A glass inkwell, its brass cap and a couple of drafting nibs.
 g.yaw([-13.197,h,23.625],-.153,()=>{
    g.bevel(0,.009,0,.345,.018,.113,.006,wood,32)
    g.box(-.008,.018,0,.308,.003,.093,trim,32)
    for(let s of both)g.box(0,.021,s*.049,.333,.011,.007,wood)
    g.lathe([-.118,.02,0],Y,[[0,.032],[.009,.034],[.037,.033],
      [.046,.023],[.057,.021],[.059,.025,M.brass],[.068,.025,M.brass],
      [.073,.021,bronzebar],[.073,.0,M.brass]],ink,10)
    for(let side of both){
      const p=[-.037,.025,.018*side]
      g.yaw(p,side*.077,()=>{
        g.lathe([0,0,0],X,[[0,.005],[.011,.0058],[.013,.005,M.brass],
           [.112,.005],[.118,.006],[.135,.004,M.zinc],[.144,.0004,M.steel]],side===1?primrose:ink,8)
      })
    }
 })
}
function recordOffice(g){
 files(g)
 board(g)
 heating(g)
 // Flat file under the window and enamel tea things.
 g.yaw([-16.837,.003,19.858],PI*.5,()=>{
   const w=1.864
   g.box(0,.453,0,w,.778,.665,enamelBlue)
   g.box(0,.074,0,w-.111,.144,.57,trim)
   g.bevel(0,.846,0,w+.104,.062,.716,.006,wood)
   for(let i=0;i<4;i++){
     const y=.184+.177*i
     g.bevel(0,y,.346,w-.055,.162,.068,.011,mint)
     for(let s of both){
       const u=.51*s
       tube(g,[[u-.071,y,.374],[u-.071,y,.426],[u+.071,y,.426],[u+.071,y,.374]],.01,M.bronze,.019,7,3)
     }
     g.box(0,y,.383,.164,.061,.015,M.brass,2)
     g.box(0,y,.392,.151,.046,.004,beige,2)
   }
   porcelain(g,[.014,.877,.111],oatmeal,.41)
   porcelain(g,[.219,.877,.096],trim,-.87)
   g.lathe([-.088,.877,-.184],Y,[[0,.062],[.193,.062],[.201,.054,M.brass],[.202,0,M.brass]],enamelBlue,16)
   g.ring([-.088,1.019,-.184],Y,.063,.003,.021,M.brass,16)
   // The connector is on the side opposite the spout. Leave a
   // little slack beside the kettle before the cord meets the wall.
   tube(g,[[.6843,.8996,-.0133],[.767,.894,-.031],[.811,.889,-.092],[.762,.887,-.174],
     [.566,.887,-.215],[.373,.89,-.276],[.205,.907,-.347],[.162,.977,-.378],
     [.147,1.028,-.388],[.137,1.028,-.425]],.0054,M.rubber,.031,8,4)
   g.bevel(.137,1.031,-.476,.117,.137,.08,.006,beige)
   g.lathe([.137,1.028,-.437],Z,[[0,.034],[.017,.035],[.024,.031],[.031,.013],[.039,.008],[.039,0]],black,12)
   for(let t of both)g.rod([.137,1.028+t*.052,-.439],[.137,1.028+t*.052,-.433],.0037,bronzePin,8,true)
 })
 // Open space at the desk for writing, with a drawing weighted at the
 // back and a scratched enamel mug.
 pad(g)
 g.yaw([-13.798,.8055,23.877],PI,()=>{
   const rng=pseudo(7132)
   g.accuracy(6.43,()=>g.yaw([-.022,.0,.094],.044,()=>{
     g.box(0,.0,0,.746,.003,.516,M.rail,32)
     stamp(g,[0,.002,0],[.74,0,0],[0,0,-.467],'plan')
   }))
   paperRoll(g,[-.195,.031,-.239],X,.716,.03)
   paperRoll(g,[-.067,.026,-.31],X,.711,.025)
   porcelain(g,[.747,.001,-.198],white,-1.07)
   g.yaw([.155,.008,.183],.384,()=>{
     g.rod([-.091,0,0],[.073,0,0],.0062,primrose,6,true)
     g.rod([.073,0,0],[.087,0,0],.0062,wood,6,false,.001)
     g.rod([-.097,0,0],[-.074,0,0],.0067,M.bronze,7,true)
   })
   for(let i=0;i<3;i++){
     const r=.021+.003*rng()
     g.rod([-.344+.021*i,.003,-.11],[ -.344+.021*i,.007,-.11],r*.32,M.copper,10,true)
   }
 })
}
function bench(g){
 shade(g,drillLamp)
 g.yaw([-16.698,.3535,-18.341],82*PI/180,()=>{
   for(let i of both)g.box(.302*i,.014,0,.146,.028,.478,M.timber)
 })
 g.yaw([-16.552,0,-8.452],PI*.5,()=>{
  const w=3.416
  for(let i of [-1,0,1]){
   const x=1.543*i
   for(let t of both){
    g.box(x,.403,.399*t,.082,.806,.092,trim,48)
    g.box(x,.039,.397*t,.138,.078,.147,black)
    g.box(x,.776,.399*t,.129,.086,.114,M.zinc)
   }
   g.box(x,.747,0,.112,.117,.886,M.iron)
   g.box(x,.136,0,.073,.084,.821,M.iron)
  }
  for(let s of both){
    g.box(0,.784,s*.413,w-.071,.057,.104,M.iron)
    g.box(0,.154,s*.404,w-.136,.077,.069,trim)
  }
  g.bevel(0,.837,0,w,.06,1.065,.007,wood)
  g.box(0,.651,-.375,w-.296,.036,.097,M.green)
  g.box(0,.933,-.489,w-.019,.133,.038,black)
 })
}
export function archiveRoom(g){
 floorCloth(g)
 wallPrints(g)
 venetian(g)
 circulator(g)
 telephone(g)
 workCoat(g)
 g.batch('watchOffice',{sampling:.945},()=>recordOffice(g))
 g.batch('changing',{sampling:1.184},()=>changing(g))
 g.batch('restore',{sampling:2.328},()=>overhaul(g))
 g.batch('drill',{sampling:.781},()=>bench(g))
}
