// The transfer goes all the way around a real toroidal shell. The
// bottom legend is inverted here so both lines read from the aisle.
export function safety(p){
 const {draw,place,end,rect,disk,line,path,title,random,pick}=p
 const ink='192324',signal='d85021',silver='eae5d0',linen='cfc9ac'
 const sans='Nimbus Sans Narrow',mono='Liberation Mono'
 draw('lifesaving',signal,(w,h)=>{
   for(let i=0;i<204;i++){
      const u=random()*w,v=random()*h
      place(u,v,random()*47-27)
      line('M0 0 Q14 2 '+(11+random()*39)+' -1',pick(['e55729','d44920','d25128']),.54+random()*.81)
      end()
   }
   for(let x of [256,768,1280,1792]){
      rect(x-51,0,102,h,'ad401f')
      rect(x-47,0,94,h,linen)
      for(let s of [-1,1]){
         const y=x+s*43
         line('M'+y+' 0 V448','b3a58a',2)
         line('M'+(y-s*2)+' 0 V448','f1ead1',1)
         line('M'+(y-s*5)+' 0 V448','ecdfc8',1.5,'stroke-dasharray="4 3"')
      }
      rect(x-32,0,64,h,silver)
      for(let j=10;j<h-6;j+=18){
         for(let k=-1;k<=1;k++){
            line('M'+(x+k*19-7)+' '+j+'l7 -6 7 6 -7 6Z','d8d5c7',1.17)
         }
      }
   }
   for(let x of [512,1536]){
     place(x,224,x===512?0:180)
     title(0,22,x===512?76:65,x===512?'MERIDIAN':'HAVEN RIDGE',ink,sans,'bold',x===512?6.5:2.6)
     // Fine unprinted bridges in the stencil. The ink weathers between
     // the two moulded lips rather than across the reflective tape.
     rect(-191,-6,382,1.48,signal)
     for(let i=0;i<217;i++){
       const a=random()*373-186,b=random()*62-31
       line('M'+a+' '+b+' l'+(random()*3.4)+' '+(random()-1),signal,.366+random()*.99)
     }
     end()
   }
   place(1030,225,-90)
   disk(0,0,59,null,ink,3)
   disk(0,0,54,null,ink,1.3)
   disk(0,0,41,null,ink,3.4)
   for(let a=0;a<360;a+=15){
      place(0,0,a)
      line('M0 -44v-7',ink,3)
      end()
   }
   path('M-28 10 L0 -33 28 10 0 -2 Z',ink)
   line('M-32 12q8 7 16 0t16 0t16 0t16 0M-23 22q8 6 16 0t16 0t16 0',ink,3)
   title(0,86,21,'LAKE  SERVICE',ink,sans,'bold',.91)
   end()
   place(1029,80,0)
   rect(-128,-27,256,54,linen,ink,2,3)
   title(0,-3,16,'H. R.  WATER  AUTHORITY',ink,sans,'bold',1.7)
   title(0,16,14,'CELLULAR FOAM     2.7 KG',ink,mono,'bold',.43)
   end()
   place(107,221,90)
   title(0,-11,28,'TYPE   76',ink,sans,'bold',1.43)
   line('M-58 -1H58',ink,2)
   title(0,22,20,'750  MM',ink,mono,'bold',1.31)
   title(0,44,16,'FOAM  14',ink,mono,'bold',1.07)
   end()
   for(const x of [511,1532]){
     place(x,394,180)
     title(0,0,36,'H. R.   /   FOUNDRY  QUAY',ink,sans,'bold',1)
     title(0,21,17,'INSPECT  LINE  BEFORE  STOWAGE',ink,sans,'bold',1.77)
     end()
   }
   place(1933,225,90)
   rect(-58,-27,116,54,null,ink,1.94,4)
   title(0,-5,18,'SEALED',ink,sans,'bold',2.8)
   title(0,16,16,'W–07 / 12',ink,mono,'normal',.39)
   end()
 })
}
