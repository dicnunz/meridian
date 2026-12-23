// Nine colour warp. The narrow return borders are re-laid on each side
// so there are no half flowers at the mitres. One stem runs the wrong
// way in the upper border and a knot at the foot has a different dye.
export function carpet(p){
 const {place,end,path,disk,line,rect,add,draw,random}=p
 const dark='1f2428',jasper='8f3327',rust='ba5432',cedar='45766c',peacock='243d49',
    straw='d8a15c',ecru='f5d3a2',garnet='692b29',petal='d8824f'
 function define(key,fn){
   add('<defs><g id="'+key+'">')
   fn()
   add('</g></defs>')
 }
 const copy=(name,x,y,a=0,s=1,t=s)=>{
   place(x,y,a,s,t)
   add('<use xmlns:xlink="http://www.w3.org/1999/xlink" xlink:href="#'+name+'"/>')
   end()
 }
 function rose(n,turn,c){
    for(let j=0;j<n;j++){
      place(0,0,360*j/n+turn)
      path('M-4 1L-7 -9L-4 -10L-5 -18L0 -22L5 -18L4 -10L7 -9L4 1Z',c,dark,1.57)
      line('M-3 -15L0 -11L3 -15M0 -11V0',garnet,1.56)
      end()
    }
    disk(0,0,8,cedar,dark,1.86)
    disk(0,0,4,ecru,dark,1.46)
 }
 function weave(){
    define('corolla',()=>rose(8,0,straw))
    define('rose',()=>rose(6,0,petal))
    define('plant',()=>{
      path('M0 1Q-11 -31 3 -40L5 -33L15 -44L11 -35L19 -38L17 -30L26 -30L21 -24C15 -6 4 -9 0 1Z',cedar,dark,2.1)
      line('M0 0Q0 -22 16 -31M3 -15L16 -22M5 -20V-30',straw,1.79)
    })
    define('pair',()=>{
       for(let k of [-1,1]){
          copy('plant',0,0,24*k,-.55*k,.7)
          copy('plant',0,4,84*k,.48*k,.68)
       }
       disk(0,0,7,ecru,dark,2)
       disk(0,0,2,garnet)
    })
    define('sprig',()=>{
       path('M0 3L-14 -1L-18 -17L-29 -26L-16 -26L-19 -43L-7 -34L0 -55L7 -34L19 -43L16 -26L29 -26L18 -17L14 -1Z',jasper,dark,2)
       path('M0 -6L-13 -22L-7 -20L0 -34L7 -20L13 -22Z',petal,ecru,2)
       for(let s of [-1,1]){
          copy('plant',s*6,0,s*27,.69*s,.58)
          line('M0 0L'+s*10+' -10',ecru,1.9)
       }
       copy('corolla',0,-8,0,.5)
    })
    // Alternating hooked palmettes and interlocking fish-scale leaves.
    define('lattice',()=>{
       line('M-64 0L0 -50L64 0L0 50Z',garnet,8)
       line('M-64 0L0 -50L64 0L0 50Z',straw,2)
       for(let s of [-1,1]){
         copy('plant',-47*s,10*s,42+90*(1-s),.68,.751)
         copy('plant',-47*s,-10*s,-42+90*(s+1),.68,.751)
         copy('pair',0,31*s,90*(1-s),.526)
         disk(34*s,0,5,garnet,ecru,1.4)
       }
       copy('corolla',0,0,22.5,.795)
       copy('rose',-64,0,0,.681)
       copy('rose',-64,-49,30,.43)
    })
    define('scale',()=>{
       path('M-16 0L-8 -7L0 -5L8 -7L16 0L8 7L0 5L-8 7Z',peacock,garnet,1.8)
       path('M-10 0L0 -3L10 0L0 3Z',ecru)
       disk(0,0,2.79,jasper,dark,1)
    })
    define('repeat',()=>{
       line('M-52 0L-29 17L-10 5M52 0L29 -17L10 -5',cedar,7.8)
       line('M-52 0L-29 17L-10 5M52 0L29 -17L10 -5',straw,2.7)
       for(let s of [-1,1]){
         copy('sprig',s*27,-s*8,90*(s+1),.37)
         copy('plant',s*28,8*s,73+90*(1-s),.38,.66)
         disk(s*22,0,3.5,petal,ecru,1.35)
       }
       copy('corolla',0,0,22.5,.949)
       copy('rose',-52,0,0,.675)
    })
    define('hook',()=>{
       for(let s of [-1,1]){
         place(0,0,0,s,1)
         path('M32 0L32 21L26 22L26 27L19 27L21 33L16 33L8 45L0 51L0 0Z',garnet,ecru,1.85)
         path('M0 4L24 4V18H17V13H22M6 8L13 14V25L6 32',null,petal,1.77)
         end()
       }
       copy('rose',0,16,0,.73)
    })
 }
 function centre(){
   for(let s of [-1,1]){
     // Stepped vine tips and finials at either end of the long axis.
     place(0,0,0,s,1)
     path('M123 -43H227L251 -17H286L293 -26L321 -14L339 0L321 14L293 26L286 17H251L227 43H123Z',peacock,garnet,7.5)
     line('M227 -39L251 -14H288L293 -21L318 -11L335 0L318 11L293 21L288 14H251L227 39',ecru,3)
     copy('sprig',250,0,90,1.02)
     copy('rose',303,0,20,.617)
     end()
   }
   place(0,0,0,1.232,.927)
   const wreath='M0 -236L59 -182L101 -191L124 -138L168 -132L169 -88L201 -63L188 -32L217 0L188 32L201 63L169 88L168 132L124 138L101 191L59 182L0 236L-59 182L-101 191L-124 138L-168 132L-169 88L-201 63L-188 32L-217 0L-188 -32L-201 -63L-169 -88L-168 -132L-124 -138L-101 -191L-59 -182Z'
   path(wreath,peacock,garnet,18)
   line(wreath,straw,8)
   line(wreath,dark,2)
   for(let i=0;i<16;i++){
      const theta=i*22.5
      const r=i%4===0?208:i%2===0?191:186
      place(0,0,theta)
      copy('sprig',0,-r+66,0,i%2===0?1.024:.821)
      for(let s of [-1,1])copy('plant',s*13,-124,33*s,.635*s,.673)
      disk(0,-r+6,3.1,ecru)
      end()
   }
   for(const [s,c,k] of [[.653,cedar,ecru],[.56,garnet,dark],[.394,jasper,straw]]){
      place(0,0,0,s)
      path(wreath,c,k,5/s)
      end()
   }
   for(let j=0;j<12;j++){
     place(0,0,30*j)
     copy('hook',0,64,0,.889,.85)
     end()
   }
   disk(0,0,63,peacock,ecru,3)
   for(let j=0;j<8;j++){
     place(0,0,45*j)
     copy('rose',0,-44,0,.714)
     end()
   }
   copy('corolla',0,0,22.5,1.4)
   end()
 }
 draw('loom',dark,(w,h)=>{
   weave()
   let i=0
   for(let [n,c] of [[6,jasper],[10,petal],[12,garnet],[14,ecru],[16,straw],[30,petal],[33,dark],[35,jasper],[37,ecru],[40,peacock],[88,jasper],[91,straw],[94,dark],[99,petal],[101,garnet],[105,straw],[121,jasper],[125,dark],[127,ecru],[130,garnet],[133,jasper]]){
     rect(n,n,w-2*n,h-2*n,c)
   }

   for(const [x,y,a,n] of [[0,0,0,w],[w,0,90,h],[w,h,180,w],[0,h,270,h]]){
     place(x,y,a)
     for(const z of [23,113]){
       const N=Math.floor((n-2*z)/32)
       for(i=0;i<N;i++)copy('scale',z+(i+.5)*(n-2*z)/N,z,0,(n-2*z)/(32*N),1)
     }
     let c=Math.round((n-128)/104)
     for(i=0;i<c;i++){
       const d=(n-128)/c
       copy('repeat',64+(i+.5)*d,64,0,d/104,a===0&&i===4?-1:1)
     }
     disk(64,64,23,garnet,straw,2)
     copy('corolla',64,64,45,.976)
     end()
   }
   place(w/2,h/2)
   for(let i=-3;i<=3;i++)for(let j=-2;j<=2;j++){
     copy('lattice',i*118,j*105,0,118/128,1.05)
   }
   for(let s of [-1,1])for(let t of [-1,1]){
      place(0,0,0,s,t)
      path('M427 282H174L213 249V220H257L257 191H312V158H342V113L378 110L427 37Z',peacock,straw,4)
      for(let u=0;u<2;u++){
        copy('plant',392,240-u*81,-58,.953,1.151)
        copy('sprig',388,224-u*79,-55,.762)
        copy('pair',339-u*74,244,-109,.856)
      }
      copy('rose',400,256,0,1.22)
      copy('corolla',339,192,0,.851)
      end()
   }
   centre()
   end()
 })
}
