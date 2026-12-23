import {make,mode,band,finish,stream,clip,one} from './samples.js'

// A brass leaf is pressed against a latching spring, then the plunger
// reaches the stop and the hand takes the weight of the barrel.
export function contact(on,lamp){
 const r=stream((on?34122:5931)+(lamp?11:34))
 const x=make(lamp?.521:.237)
 function seat(at,w,k){
   const cabinet=lamp?1:.798
   for(const [f,p,v] of [
     [266,.023,.198],[491,.014,.172],[927,.006,.242],[1931,.011,.137],
     [2974,.006,.113],[4317,.022,.078],[6747,.012,.039]
   ])mode(x,at,f*k*cabinet,p,w*v,.017)
   band(x,at,.037,r,2195,.882,.76*w,.0032)
   band(x,at+.002,.041,r,4878,1.346,.416*w,.0049)
   band(x,at+.0006,.06,r,167,.971,1.18*w,.0186)
 }
 const a=on?.0131:.0041,b=a+(on?.0334:.0217)
 seat(.0002,.316,.912)
 seat(a,.927,on?1:.81)
 seat(a+.0027,.441,1.018)
 seat(b,on?.457:.793,.746)
 seat(b+.0077,.173,.754)
 if(lamp){
   // Creases in a leather gauntlet and the index finger settling back.
   band(x,.001,.131,r,1372,.74,.106,.044)
   band(x,.047,.211,r,589,1.216,.119,.081)
   band(x,.103,.194,r,3427,1.278,.029,.066)
   for(let i=0;i<34;i++){
     const u=.5+.5*r()
     band(x,.046+.216*u,.026,r,967+533*r(),3.99,(1-u)*.112,.0057)
   }
   mode(x,b+.007,792,.023,.019,.117)
 }
 return finish(x,lamp?.027:.034,.548)
}
export function switches(ctx,to){
 const cache=[]
 let k=0
 return (t,on,lamp=false)=>{
    const i=(on?1:0)+(lamp?2:0)
    const b=cache[i]??=clip(ctx,contact(on,lamp))
    one(ctx,to,b,t,lamp?.386:.312,lamp?.243:.061,1+.031*Math.sin(++k*132.17))
 }
}
