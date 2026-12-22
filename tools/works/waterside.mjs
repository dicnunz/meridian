// A civic waterside conservation panel, then the smaller fired-enamel
// signs made by the same shop. Draw in each press bed including bleed.
export function waterside(p){
 const {draw,place,end,title,path,line,disk,rect,random,add,pick}=p
 const white='f9eacd',pearl='f1d694',clay='ba4032',salmon='d76539',amber='ffc459'
 const petrol='11474e',ink='132d37',blue='196577',sky='75b7b3',foam='d2dfc7'
 const sans='Nimbus Sans Narrow'
 draw('shore',petrol,(w,h)=>{
   rect(15,15,738,738,null,pearl,7,11)
   rect(28,28,712,712,null,white,2,6)
   disk(384,351,286,white)
   disk(384,351,276,petrol)
   disk(384,351,269,amber)
   for(let j=0;j<36;j++){
     place(384,351,j*10)
     path('M-7 -269 H7 L0 -97 Z',pearl)
     end()
   }
   disk(384,351,169,salmon)
   for(let j=0;j<10;j++){
     const x=155+random()*435,y=131+random()*237
     place(x,y,0,.4+random()*.6)
     path('M-76 4Q-63 -3 -47 -3Q-22 -27 -8 -10Q18 -21 29 -5Q47 -5 69 4Z',white)
     end()
   }
   path('M108 314L142 309L183 272L195 276L233 254L311 329L357 302L469 328L554 258L589 281L635 243L675 319L646 400H99Z',blue)
   path('M148 324L234 257L252 275L222 272L204 291L193 285Z M527 281L555 260L582 281L560 269L555 275Z',foam)
   path('M69 358L159 308L262 359L326 327L380 357L486 299L543 343L634 296L700 325V417H66Z',ink)
   for(let i=0;i<58;i++){
      const x=82+i*10.3,y=375-19*Math.sin(i*.31)
      place(x,y,0,.36+random()*.5,.23+random()*.511)
      path('M0 -127L-18 -67L-10 -68L-25 -37L-16 -38L-28 -10L0 0L28 -10L16 -38L25 -37L10 -68L18 -67Z',ink)
      end()
   }
   rect(53,361,662,221,blue)
   for(let j=0;j<120;j++){
     const mid=128+random()*514,y=362+random()*174
     line('M'+(mid-5-random()*42)+' '+y+'H'+(mid+11+random()*35),pick([ink,sky,foam,petrol]),random()*5+.8)
   }
   // The lower tail is behind the leading wave.
   place(397,355,-24)
   path('M-145 17Q-208 18 -256 -36Q-244 1 -248 21L-273 78Q-201 75 -139 45Z',salmon,ink,6)
   path('M-69 -31Q-25 -86 -2 -107Q45 -93 62 -53ZM15 64L-56 107Q-75 92 -61 62Z',clay,ink,6)
   for(let i=0;i<8;i++)line('M'+(-57+i*13)+' -44L'+(-4+i*6)+' '+(-99+4*i),amber,2)
   for(let i=0;i<10;i++)line('M-151 '+(23+i*1.8)+'L'+(-227-Math.abs(4-i)*5)+' '+(-22+i*10.3),pearl,2.1)
   const fish='M-173 13 C-121 -23 39 -129 188 -32 L214 -7 L194 1 L211 7 Q190 57 81 74 C-51 98 -89 43 -176 48Z'
   path(fish,pearl,ink,7)
   add('<defs><clipPath id="trout"><path d="'+fish+'"/></clipPath></defs><g clip-path="url(#trout)">')
   path('M-181 36Q-127 13 -87 -5Q79 -111 231 -8L220 -111H-185Z',ink)
   path('M-179 43Q-43 25 150 7L75 22Q-3 19 -146 46Z',salmon)
   for(let row=0;row<15;row++)for(let i=0;i<22;i++){
      const x=-163+i*13+row%2*6.5,y=row*9-55-x*.109
      place(x,y,-5)
      line('M6 -6Q-6 0 6 6',y< -31?amber:y<7?clay:'bd7834',1.35)
      end()
   }
   for(let j=0;j<97;j++){
     const x=-134+random()*260
     disk(x,-8+random()*48-x*.153,random()*2.91+.9,random()<.33?clay:ink)
   }
   path('M98 -56C67 11 96 52 146 53L226 38V-113Z',salmon,ink,4)
   end()
   path('M108 -41Q77 -12 119 26Q134 33 176 32Q87 56 85 0Z',white,ink,4)
   path('M205 -6Q183 13 150 5Q180 28 196 5Z',ink)
   disk(156,-19,16,white,ink,3)
   disk(159,-19,9,ink)
   disk(162,-23,3,white)
   path('M76 29Q24 47 -23 63Q10 86 74 51Z',clay,ink,4)
   for(let i=0;i<6;i++)line('M71 '+(32+i*3)+'L'+(-13+3*i)+' '+(63+i*2),amber,1.78)
   end()
   for(let x of [132,592]){
     place(x,475,0,x<200?1:-1,1)
     path('M-69 29Q64 69 36 -42 Q27 -89 -6 -36Q4 -147 67 -61 Q74 -39 61 -8Q109 -37 68 -83Q89 -87 111 -65Q178 -28 198 57H-65Z',foam)
     path('M-72 27Q27 47 81 -14Q80 -44 66 -53Q149 -26 166 76H-68Z',sky)
     for(let i=0;i<38;i++)disk(20+random()*108,-51-random()*82,1+random()**2*7,white)
     end()
   }
   path('M48 486Q151 472 229 508Q310 538 451 489Q540 462 717 491V596H48Z',petrol)
   for(let j=0;j<7;j++){
     const y=478+j*9
     line('M53 '+y+'q50 -19 152 11 t226 -2 t281 -8',j%2?blue:foam,j%2?3:4.5)
   }
   rect(43,574,682,148,petrol)
   title(384,617,60,'KEEP THE SHORE CLEAN',white,sans,'bold',2)
   line('M78 640H688',pearl,3)
   title(384,685,29,'THE LAKE IS OUR RESERVOIR',pearl,sans,'bold',5.7)
   title(384,724,16,'HAVEN    •    MUNICIPAL WATER BOARD    •    No. 41',white,sans,'bold',3)
   for(let [x,y] of [[82,83],[686,83]]){
     disk(x,y,27,null,pearl,2)
     path('M'+x+' '+(y-21)+'l7 14 16 3-12 11 3 16-14-7-14 7 3-16-12-11 16-3Z',pearl)
   }
 })
 function border(w,h,c,pad=15){
   rect(pad,pad,w-2*pad,h-2*pad,null,c,7,16)
 }
 draw('intake',petrol,(w,h)=>{
   border(w,h,white)
   title(332,152,106,'Haven Intake',white,sans,'bold',1)
   path('M625 103H741L704 67H750L807 120L750 173H704L741 136H625Z',white)
 })
 draw('lane',ink,(w,h)=>{
   border(w,h,white)
   title(432,131,94,'Pump House Lane',white,sans,'bold',2)
 })
 draw('speed',white,(w,h)=>{
   border(w,h,ink)
   title(208,91,56,'MAXIMUM',ink,sans,'bold',4)
   title(208,353,325,'15',ink,sans,'bold',3)
   title(208,400,31,'km/h',ink,sans)
 })
 draw('caution',amber,(w,h)=>{
   border(w,h,ink)
   title(216,98,72,'CAUTION',ink,sans,'bold',2)
   line('M45 125H387',ink,8)
   title(216,204,57,'DELIVERY',ink,sans,'bold',4)
   title(216,280,57,'VEHICLES',ink,sans,'bold',4)
 })
 draw('van',white,(w,h)=>{
   border(w,h,clay)
   rect(29,28,374,86,clay)
   title(216,93,61,'LOADING',white,sans,'bold',4)
   title(216,207,78,'BAY  1',ink,sans,'bold',7)
   title(216,274,43,'KEEP CLEAR',ink,sans,'bold',3)
 })
 draw('current',pearl,(w,h)=>{
   border(w,h,ink)
   path('M212 41L125 189H291Z',amber,ink,9)
   path('M220 83L183 137H209L200 175L241 121H217Z',ink)
   title(208,255,61,'DANGER',clay,sans,'bold',4)
   title(208,299,34,'HIGH VOLTAGE',ink,sans,'bold',3)
 })
}
