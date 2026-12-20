import {guards} from './brush.js'
// Coat and markings are in rest space. The hair direction deforms
// with the neck, tail and limbs instead of swimming over the coat.
import * as T from 'three'
import {meshBytes} from '../archive.js'
import {clamp,smooth,mix,rng} from '../land.js'
import {Figure} from '../figure.js'
import {ears,limbs,legs,brush} from './points.js'

const {abs,round,max,floor,min,sin,cos,PI,atan2,hypot,sqrt}=Math
const sides=[-1,1]
const cream=0xeadac3,ebony=0x201922,tan=0xb9824f
const lining=0x3b2021,blush=0xa35f5a,pearl=0xf2e6c8,brass=0xbc893c
let atlas
function skin(B,shape){
   if(!atlas){
       atlas=[]
       const bytes=meshBytes(houndData)
       let cursor=0
       for(let i=0;i<3;i++){
         const [n,m]=new Uint16Array(bytes.buffer,cursor,2)
         const positions=new Int16Array(bytes.buffer,cursor+4,n*3)
         const index=new Uint16Array(bytes.buffer,cursor+4+n*6,m*3)
         atlas.push({positions,index})
         cursor+=4+(n+m)*6
       }
       if(cursor!==bytes.byteLength)throw Error('Incomplete canine rest skin')
   }
   const {positions,index}=atlas[B.level]
   for(let i=0;i<positions.length;i+=3){
      const x=positions[i]/32000,y=positions[i+1]/32000,z=positions[i+2]/32000
      const neck=smooth(.48,.638,y)*smooth(.136,.349,z)
      const leg=1-smooth(.235,.32,y)
      const shapeScale=[.939,.871,.919][shape]
      const tuck=[.019,.041,.024][shape]*(1-smooth(-.226,-.161,z)*smooth(-.068,-.142,z)*.2)
      const inset=smooth(.19,.311,y)*(1-smooth(.41,.559,y))
      const extra=shape===1?.018*(1-smooth(.045,.194,abs(z+.09))):0
      const w=mix(mix(shapeScale,.9,leg),1,neck)
      const h=y+(tuck+extra)*inset*(1-.57*smooth(.03,.19,z))
      B.vertex(x*w,h,z,tan,1)
   }
   for(let i=0;i<index.length;i++)B.index.push(index[i])
}
function paws(B,s,k){
   const joint=legs+4*k
   const [x,y,z]=limbs[k][3]
   const fine=B.level===2
   const f=k<2
   const depth=f?.048:.044
   B.joint=joint+3
   B.shell([
      [.002,.013,depth*.41,z+.022,x,.59],
      [.006,.028,depth*.91,z+.019,x,.77],
      [.018,.031,depth,z+.018,x,.857],
      [.031,.03,.042,z+.015,x],
      [.044,.025,.034,z+.006,x],
      [.052,.019,.025,z,x],
      [.063,.011,.016,z-.003,x]
   ],cream,4,[5,9,14][B.level])
   if(!B.level)return
   for(let t=-1.5;t<=1.5;t++){
      const w=x+.0133*t
      const front=z+(f?.055:.052)-t*t*.0041
      B.ellipse(w,.017,front,.0092,.0148,.021,cream,4,fine?9:5,fine?5:3)
      if(fine){
         B.ellipse(w,.012,front+.019,.0034,.0044,.008,0x3a2c29,14,7,4)
         B.ellipse(w,.005,front,.0081,.0033,.011,ebony,14,7,4)
      }
   }
   if(fine){
      B.ellipse(x,.0038,z+.009,.02,.0038,.021,ebony,14,10,4)
      if(f){
         B.joint=joint+2
         B.ellipse(x-s*.015,.091,.206,.0056,.0087,.0074,cream,4,8,5)
      }
   }
}
function collar(B,shape){
    const n=[9,18,30][B.level]
    B.joint=2
    B.rest(0,.578,.28,.216)
    const tint=0x28606f
    B.shell([[-.018,.091,.119],[-.016,.104,.131],[.014,.102,.124],[.017,.091,.116]],tint,11,n)
    if(B.level){
        for(let h of [-.013,.011]){
           const x=.104-h*.075,z=.129-h*.208
           B.shell([[h-.00186,x,z],[h,x+.0018,z+.0014],[h+.002,x,z]],brass,13,n)
        }
        for(let k=0;k<6;k++){
           const a=k*PI/3
           B.ellipse(.103*sin(a),0,.129*cos(a),.004,.004,.004,brass,9,7,4)
        }
    }
    B.rest()
    B.joint=13
    B.ellipse(0,.538,.408,.0074,.011,.0023,brass,9,n,6)
    B.ellipse(0,.514,.411,.018,.018,.0023,brass,9,n,8)
    if(B.level){
       B.ellipse(0,.514,.413,.0142,.0142,.0014,0x2e3941,14,n,8)
       B.ellipse(0,.512,.415,.0053,.004,.0008,brass,9,8,5)
       for(let i=-1.5;i<2;i++)B.ellipse(i*.004,.516+(2.25-i*i)*.0018,.415,.00145,.00184,.0008,brass,9,6,4)
    }
}
function earsAt(B,s,shape) {
   B.joint=s<0?6:7
   const n=[6,10,17][B.level]
   if(shape===0){
       // Drop ears fold over a rounded leading edge and turn in at the tip.
       const rows=[
          [.592,.002,.008,.399,s*.095],
          [.601,.006,.024,.397,s*.096],
          [.625,.013,.043,.397,s*.103],
          [.658,.015,.056,.392,s*.104],
          [.689,.014,.059,.393,s*.098],
          [.722,.017,.056,.395,s*.09],
          [.743,.022,.051,.394,s*.071],
          [.752,.012,.041,.394,s*.06],
          [.756,.006,.009,.396,s*.055]
       ]
       B.shell(rows,tan,2,n,(x,y,z,a)=>[x+s*.006*sin(a*3+y*21)*smooth(.71,.606,y),y,z+.007*(1-abs(cos(a)))])
   }else{
       const tip=shape===1
       const rows=tip?[
         [.686,.017,.022,.376,s*.057],
         [.719,.038,.034,.381,s*.068],
         [.746,.037,.027,.383,s*.075],
         [.781,.029,.021,.392,s*.083],
         [.807,.019,.02,.41,s*.086],
         [.812,.007,.011,.413,s*.087]
       ]:[
         [.686,.021,.031,.366,s*.057],
         [.721,.037,.033,.371,s*.069],
         [.756,.038,.026,.369,s*.079],
         [.797,.03,.021,.362,s*.085],
         [.839,.021,.014,.36,s*.092],
         [.859,.012,.01,.356,s*.096],
         [.877,.002,.003,.352,s*.099]
       ]
       B.shell(rows,tan,2,n,(x,y,z,a,j,c,v)=>[x,y,z+(c>0?.86*rows[j][2]*v*v:0)])
       if(tip){
          B.shell([
            [.773,.005,.005,.442,s*.104],[.782,.016,.011,.44,s*.099],
            [.794,.027,.014,.426,s*.089],[.809,.021,.013,.418,s*.086],[.813,.011,.006,.414,s*.086]
          ],tan,2,n)
       }else if(B.level){
          B.shell([
             [.738,.013,.005,.404,s*.076],
             [.76,.024,.007,.394,s*.083],
             [.8,.019,.004,.383,s*.083],
             [.83,.011,.003,.376,s*.091],
             [.852,.002,.001,.367,s*.096]
          ],0x744e46,10,n)
       }
   }
}
function feather(B,shape) {
   const points=brush.map(p=>new T.Vector3(...p))
   const curve=new T.CatmullRomCurve3(points)
   const n=[7,10,16][B.level]
   const count=[10,15,30][B.level]
   const p=new T.Vector3(),t=new T.Vector3(),up=new T.Vector3()
   const base=B.nodes.length
   for(let j=0;j<=count;j++){
       const h=j/count
       const k=h*5,id=min(4,floor(k))
       B.joint=8+id
       curve.getPoint(h,p)
       curve.getTangent(h,t)
       up.set(0,-t.z,t.y)
       const plume=sin(PI*h)
       const d=[.045,.038,.033][shape]
       const radius=(.032*(1-h)+plume*d*.599+.0011)*(1-.38*smooth(.91,1,h))
       for(let i=0;i<n;i++){
          const angle=i*PI*2/n
          const w=radius*sin(angle)
          const v=radius*cos(angle)-plume*d*(1-cos(angle))*.544
          B.vertex(w,p.y+v*up.y,p.z+v*up.z,tan,3)
          if(!j)continue
          const cur=base+j*n+i,next=base+j*n+(i+1)%n
          B.index.push(cur-n,next-n,cur,cur,next-n,next)
       }
   }
}

function face(B,s) {
   const close=B.level===2,n=[6,10,17][B.level]
   B.joint=3
   B.rest(s*.044,.7068,.4684,0,s*.53,-s*.044)
   B.ellipse(0,-.0007,.0008,.0151,.0086,.00388,0x211611,5,n)
   const eye=close?16:B.level?9:6
   const rows=close?10:B.level?6:3
   const pecan=0x532b17,deep=0x20120e
   function lid(t){
       const arch=sin(t*PI)
       const y=.00031-.00048*cos(t*PI)
       return {x:s*(t-.5)*.0256,depth:.00047+.00459*arch,top:y+.00637*arch,bottom:y-.00604*arch}
   }
   for(let j=0;j<=eye;j++){
       const {x,depth,top,bottom}=lid(j/eye)
       for(let i=0;i<=rows;i++){
           const y=mix(bottom,top,i/rows)
           const z=depth+.00157*(1.-(i/rows*2-1)**2)
           const r=hypot(x+.00168*s,y)
           const q=B.vertex(x,y,z,r<.0046?0x140f0f:r<.00761?pecan:deep,6,1.-.273*i/rows)
           if(i&&j){
             const l=q-rows-1
             if(s>0)B.index.push(l-1,q-1,l,l,q-1,q)
             else B.index.push(l-1,l,q-1,l,q,q-1)
           }
       }
   }
   if(B.level){
      B.ellipse(-s*.0032,.00261,.00641,.00192,.000781,.00037,0xf5f4e8,8,6,3)
      B.ellipse(s*.0022,.00211,.00637,.00074,.00067,.00038,0x9f8869,8,5,3)
   }
   if(close) {
      for(let sign of [-1,1]){
         let prev
         for(let i=0;i<=12;i++){
            const {x,depth,top,bottom}=lid(i/12)
            const u=[x,sign>0?top:bottom,depth-.00026]
            if(i>0)B.beam(prev,u,sign>0?.00105:.000811,.00098,0x1f160e,5,5)
            prev=u
         }
      }
      for(let j=0;j<6;j++){
         const {x,depth,top}=lid(.614+j*.049)
         B.beam([x,top,depth],[x+s*.00181,top+.00174,depth+.00272],.00017,.00018,ebony,5,3)
      }
   }
   B.rest()
}
function flews(B,shape){
   const n=[6,11,19][B.level]
   const full=shape===0
   const low=full?0:.005
   B.joint=3
   B.rest(0,0,0,PI/2)
   for(let s of sides){
      const sections=[
        [.43,.009,.011,-.643,.035*s],
        [.45,.012,.017,-.641,.041*s],
        [.477,.017,.018,-.64,.039*s],
        [.506,.019,.019,-.639,.031*s],
        [.534,.022,.022,-.64,.023*s],
        [.559,.023,.026,-.64,.019*s],
        [.572,.019,.023,-.641,.016*s],
        [.581,.015,.019,-.641,.011*s],
        [.587,.011,.014,-.641,.009*s],
        [.591,.002,.006,-.643,.006*s],
      ]
      const base=B.nodes.length
       B.shell(sections,tan,21,n,(x,y,z,a,j)=>[x,y,z-.0024*abs(cos(a))-.0045*abs(sin(a))-low])
       for(let i=base;i<B.nodes.length;i++)B.tint[i*4]=.5+.5*cos(PI*2*(i-base)/n)
   }
   B.rest()
}
function mouth(B,shape) {
    const close=B.level===2
    const n=[6,10,18][B.level]
    B.joint=3
    B.shell([
       [.644,.001,.003,.58],
       [.649,.011,.009,.587],
       [.658,.023,.015,.587],
       [.67,.027,.017,.585],
       [.677,.0263,.018,.584],
       [.684,.022,.015,.58],
       [.688,.013,.011,.579],
       [.689,.001,.001,.579]
    ],0x251e1e,12,n)
    for(let s of sides){
       B.rest(s*.013,.668,.598,-.04,s*.244,s*.31)
       B.ellipse(0,0,0,.0076,.00468,.0029,0x0b0909,14,n,6)
       if(close)B.beam([.003*s,-.003,0],[.012*s,-.0032,-.004],.00124,.00127,0x100d0e,14)
       B.rest()
    }
    B.beam([0,.655,.6005],[0,.683,.596],.00081,.00101,ebony,14)
    // The back of each cheek remains attached to the skull when
    // the jaw drops. The gums are anchored to the jaw instead.
    B.ellipse(0,.619,.469,.039,.024,.049,lining,19,n)
    B.ellipse(0,.635,.525,.036,.0068,.044,ebony,19,n)
    flews(B,shape)
    for(let s of sides){
       B.rest(.035*s,.633,.514,-.041,-s*.114,.0)
       B.ellipse(0,0,0,.004,.0067,.042,0x261e1a,19,n,5)
       B.rest()
       if(B.level>0){
         B.shell([
           [.612,.00036,.00042,.551,s*.0238],
           [.616,.00246,.00267,.554,s*.0242],
           [.623,.00414,.0041,.555,s*.0262],
           [.633,.00468,.0067,.556,s*.025]
         ],0x9b7758,16,n)
         if(close)for(let k=0;k<4;k++){
            const x=s*(.003+k*.0056),z=.567-k*.0011
            B.ellipse(x,.628,z-.002,.0034,.0032,.0036,0xae9572,16,7,4)
            B.ellipse(s*(.0282+.0016*k),.627,.539-.0091*k,.0023,.003,.004,0x7c6045,16,7,4)
         }
       }
       // Split whisker pads.
       if(close)for(let k=0;k<7;k++){
          const x=s*(.0395-.0024*k),y=.644+(k%2)*.009,z=.519+.0076*k
          B.beam([x,y,z],[x+s*(.039+.006*cos(4.46*k)),y-.009+.008*sin(5.3*k),z+.016+.0041*k],
             .00016,.0002,0xad8967,17,3)
       }
    }
    B.joint=4
    B.shell([
       [.581,.007,.014,.504],
       [.586,.022,.049,.504],
       [.592,.03,.064,.501],
       [.603,.035,.071,.494],
       [.613,.032,.075,.488],
       [.621,.031,.076,.475],
       [.631,.026,.039,.46]
    ],tan,18,n)
    B.ellipse(0,.611,.519,.035,.0098,.052,0x231618,19,n)
    B.ellipse(0,.616,.522,.029,.008,.043,0x713a32,20,n)
    if(close)for(let s of sides)for(let i=0;i<3;i++)
        B.ellipse(s*(.0223+.0007*i),.617,.535-.009*i,.0021,.0032,.004,0xcfab8a,16,7,4)
    B.joint=5
    // Swept tongue. A shallow central groove catches the light.
    B.rest(0,.63,.49,PI*.5)
    B.shell([
      [.007,.016,.008],[.031,.025,.009],[.065,.023,.007],[.078,.022,.0068,.001],
      [.092,.023,.0062,.002],[.105,.022,.0057,.005],[.115,.019,.005,.016],[.124,.011,.004,.023],[.126,.001,.002,.024]
    ],0xbb5e5c,15,n,(x,y,z,a,j)=>
        [x,y,z+.0023*Math.exp(-x*x*15724)*smooth(0,3,j)])
    B.rest()
}
function attachment(x,y,z,kind,id) {
   // Every triangle in the continuous hide may span two hinges.
   if(kind===3){
       let k=id-8
       let u=clamp((z-brush[k][2])/(brush[k+1][2]-brush[k][2]))
       if(k===0&&u<.5)return [8,1,.5-u,0,0]
       if(u<.5)return [id,id-1,.5-u,0,0]
       return [id,min(id+1,12),u-.5,0,0]
   }
   if(kind===11||kind===13)return [id,0,.191,0,0]
   if(kind===18){
       const follow=1-smooth(.408,.49,z)
       return [4,3,follow,0,0]
   }
   if(kind!==1)return [id,0,0,0,0]
   const front=z>0
   const k=(front?0:2)+(x>0?1:0)
   const j=legs+k*4
   const [hip,knee,ankle,paw]=limbs[k]
   if(y<ankle[1]-.022)return [j+2,j+3,1-smooth(.032,.079,y),0,0]
   if(y<knee[1]-.056)return [j+1,j+2,1-smooth(ankle[1]-.022,ankle[1]+.036,y),0,0]
   const width=smooth(.023,.082,abs(x))
   const drift=abs(z-(front?.2:-.228))
   const far=1-smooth(.08,.147,drift)
   const loose=1-smooth(.291,.494,y)
   const grip=width*far*(1-smooth(.419,.554,y))
   let share=mix(grip,1,loose*far)
   const origin=front?.246:.233
   share*=smooth(.014+.009*smooth(origin,.301,y),.034+.037*smooth(origin-.031,.344,y),abs(x))
   share*=smooth(.062,.129,abs(z))
   if(share>.001&&abs(z)>.052){
      const lower=1-smooth(knee[1]-.056,knee[1]+.047,y)
      if(lower<.0001) {
         const fade=front?smooth(.394,.608,y+.353*(z-.227))*smooth(.081,.221,z):smooth(-.018,-.204,z)
         return [j,0,(1-share)*(1-fade),front?2:1,(1-share)*fade]
      }
      return [j,front?0:1,1-share,j+1,share*lower]
   }
   if(!front)return [0,1,smooth(-.018,-.204,z),0,0]
   const chest=smooth(.394,.608,y+.353*(z-.227))*smooth(.081,.221,z)
   const snout=smooth(.285,.404,z+.51*(y-.643))*smooth(.53,.646,y)
   return [2,0,(1-chest)*(1-snout),3,snout]
}
function bind(B) {
    const g=B.finish()
    const skin=new Float32Array(B.nodes.length*4)
    const index=g.attributes.joint
    const v=g.attributes.position
    for(let i=0;i<B.nodes.length;i++){
       const data=attachment(v.getX(i),v.getY(i),v.getZ(i),B.tint[i*4+3],B.nodes[i])
       index.setX(i,data[0])
       for(let j=0;j<4;j++)skin[4*i+j]=data[j+1]
    }
    g.setAttribute('secondary',new T.BufferAttribute(skin,4))
    return g
}
export function houndModel(shape=0,level=2) {
    const B=new Figure(level)
    skin(B,shape)
    for(let i=0;i<4;i++)paws(B,i%2?1:-1,i)
    collar(B,shape)
    feather(B,shape)
    for(let s of sides) {
       earsAt(B,s,shape)
       face(B,s)
    }
    mouth(B,shape)
    const g=bind(B)
    return level===2?guards(g,shape):g
}
