import {F,Shed,add,mul,at,plus,soft,norm,sides,X,Y,Z,white,ivory,steel,teak,honey,nickel,
        deep,navy,red,leaf,lead,black,gold,brass,cos,sin,TAU,list,tone,PI,min,max} from './draw.js'
import {anchors} from '../../../src/valley/keel/pattern.js'
import {boxes,crateAt} from '../../../src/valley/keel/pontoons.js'
import {pseudo} from '../../../src/works/casting.js'
import {horn,coil} from './fittings.js'
const indigo=0x335266,teal=0x1c474a,pine=0x866850,tar=0x3f352d,straw=0xc5a578,rope=0xb5976f
const tide=0x526143,down=mul(Y,-1),stain=0x604d40
function wharf(B){
 B.box(0,.683,-28.75,5.296,.502,58.5,tar,F.wood)
 for(const k of sides){
   B.box(k*14.335,.697,-34,23.33,.496,3.519,tar,F.wood)
   B.box(k*2.667,.655,-28.72,.036,.341,58.446,stain,F.wood)
   for(let q of sides)
     B.box(k*14.336,.674,-34+q*1.766,23.318,.329,.042,stain,F.oak)
 }
 const random=pseudo(1906211)
 function plank(n,start,end,origin,u,v,length,m){
    const sep=(end-start)/n
    for(let i=0;i<n;i++){
      const a=start+sep*i+.0039,b=start+sep*(i+1)-.0038
      const c=tone(pine,.874+.234*random()-.124*(i%19===0))
      const y=1.042-(i&&i+1<n?random()*.004:0)
      const x=length/2-random()*.007
      const point=(s,along,h)=>add(plus(plus(origin,v,s),u,along),[0,y+h,0])
      const rows=[[a,-.098],[a,-.007],[a+.006,0],[b-.006,0],[b,-.007],[b,-.098]]
      const pair=rows.map(([s,h])=>[point(s,-x,h),point(s,x,h)])
      // Signed longitudinal offsets avoid any UV seam across the
      // stepped board ends. End grain darkens where the tide wets it.
      const j=m===F.oak?1:-1
      for(let h=0;h<5;h++){
        const [p,q]=pair[h],[r,s]=pair[h+1]
        const mid=h===2,cut=h===1||h===3
        const paint=mid?c:cut?tone(c,1.121):tone(c,.571)
        if(mid){
          // Give the occlusion field its own support as the planks
          // pass posts, stanchions and the bows of the two skiffs.
          const steps=j>0?10:7
          B.patch(steps,1,(u,v)=>point(v?b-.006:a+.006,(u*2-1)*x,0),paint,m)
        }else if(j>0)B.quad(p,r,s,q,paint,m)
        else B.quad(p,q,s,r,paint,m)
      }
      for(const a of [0,1]){
        B.quad(pair[0][a],pair[1][a],pair[4][a],pair[5][a],tone(c,.739),F.aged)
        B.quad(pair[1][a],pair[2][a],pair[3][a],pair[4][a],tone(c,.934),F.aged)
      }
    }
 }
 plank(263,-58,.5,[0,0,0],X,Z,5.37,F.oak)
 for(let s of sides)plank(103,s<0?-26:2.691,s<0?-2.691:26,[0,0,-34],Z,X,3.58,F.wood)
 for(let k of sides){
   for(let q of sides){
     const x=k*14.34,z=-34+q*1.764
     B.box(x,.883,z,23.323,.136,.076,tar,F.wood)
     B.box(x,.91,z+.042*q,23.322,.054,.016,stain,F.iron)
   }
   for(let [a,b] of [[-.417,32.192],[35.812,57.98]]){
     const p=-(a+b)/2,x=k*2.688
     B.box(x,.894,p,.089,.134,b-a,tar,F.wood)
     B.box(x+.047*k,.901,p,.017,.045,b-a,lead,F.iron)
   }
 }
 B.box(0,.843,-58.019,5.399,.2,.049,black,F.tyre)
 B.box(0,.784,-58.047,5.399,.057,.018,brass,F.bronze)
}
function pile(B,x,s,high,lamp,wrap=true){
 const p=[x,0,-s]
 B.turn(p,Y,[[-1.188,.195],[.101,.194],[.29,.195,tide,F.aged],
   [.519,.187,tar,F.aged],[high-.082,.166,stain,F.aged],
   [high-.063,.189,lead,F.iron],[high,.19,lead,F.iron],[high+.029,.159,steel,F.lead],
   [high+.043,0,lead,F.iron]],tar,F.aged,13)
 B.detail(1,()=>{
   for(let y of [high-.095,.482]){
     B.rod(at(p,y-.031),at(p,y+.032),.194,lead,F.lead,14,.193,false)
   }
   if(wrap)for(let i=0;i<4;i++){
     const a=at(p,high-.282+i*.029)
     B.rope(list(20,t=>add(a,[.18*cos(t*TAU),.011*(t-.5),.18*sin(t*TAU)])),.0156,rope,F.cord,6,Y)
   }
   for(let j=0;j<6;j++){
     const t=TAU*j/6
     const d=[cos(t),0,sin(t)]
     const a=plus(at(p,high-.029),d,.185)
     B.rod(a,plus(a,d,.013),.014,brass,F.bronze,7,.012)
   }
 })
 if(!lamp)return
 const c=at(p,4.302)
 B.turn(c,Y,[[-2.729,.112],[-2.594,.119],[-2.568,.068,brass,F.bronze],
   [-.513,.053],[-.492,.085],[-.374,.096],[-.267,.177],[-.233,.171],
   [-.22,.144,brass,F.bronze],[-.156,.156,ivory,F.glow],[.131,.133,ivory,F.glow],
   [.192,.252],[.221,.254],[.273,.231],[.354,.066],[.406,.043,brass,F.bronze],
   [.43,0,brass,F.bronze]],teal,F.green,14)
 B.detail(1,()=>{
   for(let j=0;j<8;j++){
     const t=j*PI*.25
     B.rod(add(c,[.184*cos(t),-.225,.184*sin(t)]),add(c,[.154*cos(t),.209,.154*sin(t)]),.012,teal,F.green,7,.009,false)
   }
   B.turn(c,Y,[[-.041,.177],[-.028,.177]],brass,F.bronze,18)
 })
}
// Pneumatic fenders hang from storage loops and can be replaced
// without undoing either of the two lines leading to the launch.
function pads(B){
 for(let i=0;i<2;i++){
   const s=i?48.412:45.28,x=-2.896
   const q=[x,0,-s]
   B.turn(q,Y,[[.237,.057],[.299,.126],[.384,.162,ivory,F.tyre],[.757,.162,ivory,F.tyre],
     [.839,.13,indigo,F.ink],[.923,.046],[.958,.028],[.959,.003]],navy,F.tyre,18)
   B.detail(1,()=>{
     for(let j=0;j<10;j++){
       const a=TAU*j/10
       const p=add(q,[.159*cos(a),.362,.159*sin(a)])
       B.rod(p,at(p,.413),.0058,0xcdceb8,F.tyre,6,.0058,false)
     }
     B.turn(q,Y,[[.702,.164],[.717,.164]],red,F.ink,20)
   })
   for(let j=0;j<2;j++){
     const end=add(q,[.397,1.081,.173*(j-.5)])
     B.rod(at(end,-.05),end,.026,steel,F.lead,9)
     B.rope([at(q,.917),at(q,.978),add(q,[.037,1.02,0]),add(q,[.151,1.067,.063*(j-.5)]),end],.011,tar,F.cord)
   }
   horn(B,[anchors[0],1.046,-anchors[i+2]],.391,.053,F.lead,nickel)
 }
}

function ring(B,x,s,h){
 const origin=[x,h,-s]
 const pt=(t,r)=>plus(plus(origin,Y,r*sin(t)),Z,r*cos(t))
 // Quartered cork life ring with four linen bands, a braided line and
 // the two angle brackets. Stand it up on the landward side of the cap.
 for(let i=0;i<8;i++){
    const arc=i%2?.226:PI/2-.226,a=PI*.5*Math.floor(i*.5)+(i%2?PI/2-.226:0)
    B.patch(i%2?4:14,11,(u,v)=>{
       const r=i%2?.0648:.062
       return plus(pt(a+u*arc,.277+r*cos(TAU*v)),X,r*sin(TAU*v))
    },i%2?white:0xcf391f,F.shell)
 }
 const cord=list(63,t=>pt(TAU*t-.113,.341+.041*Math.abs(sin(2*TAU*t))))
 B.rope(cord,.011,straw,F.cord,7,X)
 for(let k of sides){
   const p=add(origin,[.089,-.181,k*.245])
   B.bar(p,plus(p,X,-.167),.041,.037,Y,teal,F.green)
   B.bar(p,add(p,[.071,.184,-k*.197]),.062,.036,X,teal,F.green)
   B.screw(add(p,[-.085,0,0]),.017,mul(X,-1))
 }
}
function store(B,s){
 const x=crateAt(s)
 const p=[x,1.417,-s]
 const c=s===6?0x597063:0x896443
 B.box(...p,.798,.732,.813,tone(c,.566),F.oak)
 B.box(x,1.811,-s,.861,.056,.862,tone(c,1.125),F.oak)
 B.detail(1,()=>{
   for(let i=-3;i<=3;i++){
     const w=tone(c,1+.062*sin(i*7.046+s))
     B.box(x+.117*i,1.855,-s,.112,.039,.871,tone(w,1.114),F.wood)
     for(let k of sides){
       B.box(x+.113*i,1.413,-s+k*.411,.11,.699,.023,w,F.aged)
       B.box(x+k*.402,1.413,-s+.117*i,.024,.699,.113,w,F.aged)
     }
   }
   for(const a of sides){
     for(const h of [1.103,1.753]){
       B.box(x+.426*a,h,-s,.026,.109,.897,tone(c,1.094),F.wood)
       B.box(x,h,-s+.441*a,.862,.104,.032,c,F.oak)
     }
     const q=x+a*.431
     B.bar([q,1.146,-s-a*.321],[q,1.689,-s+a*.324],.019,.103,X,c,F.wood)
     for(const k of sides){
       B.box(x+.298*a,1.442,-s+.448*k,.053,.779,.022,lead,F.lead)
       B.box(x+.298*a,1.844,-s+.447*k,.048,.051,.028,nickel,F.lead)
       for(const h of [1.11,1.396,1.719])B.screw([x+.298*a,h,-s+k*.459],.012,mul(Z,k))
     }
     B.box(x+.298*a,1.877,-s,.047,.012,.893,lead,F.lead)
     B.box(x,1.481,-s+.426*a,.41,.183,.011,0xb9aa89,F.aged)
     B.plate([x,1.481,-s+.433*a],mul(X,.397*a),mul(Y,.177),F.serial)
   }
 })
}
export function pier(){
 const B=new Shed()
 wharf(B)
 pads(B)
 for(let k of sides){
   for(let j=0;j<12;j++){
     const s=2+j*5
     if(Math.abs(s-34)<3.8)continue
     pile(B,k*2.46,s,1.598,j%3===0&&k===1,k===-1||j%4===3)
   }
   for(let j=1;j<=5;j++)
     for(let a of sides)pile(B,k*j*5.09,34+1.56*a,1.385,false,false)
 }
 for(let s of boxes)store(B,s)
 for(const [x,s,h] of [[2.211,17,1.631],[2.216,47,1.624]])ring(B,x,s,h)
 B.detail(2,()=>{
    coil(B,[-2.211,1.046,-39.768],.339,.0216,rope,-1)
    coil(B,[crateAt(16)-.088,1.875,-16],.294,.0216,straw)
    coil(B,[11.34,1.046,-32.675],.371,.0231,rope)
 })
 const g=B.made()
 const a=g.attributes.tint.array
 for(let i=3;i<a.length;i+=4)a[i]+=F.pier
 return g
}
