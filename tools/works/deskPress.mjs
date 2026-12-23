// Ink in six separations. These prints belong to this lake. A ticket
// for the late boat matches both the poster and the departure pier.
export function deskPress(p){
 const {place,end,path,disk,line,rect,draw,title,random,add,pick}=p
 const ivory='f9e3af',dark='102236',cold='214261',teal='528585',mint='a4c4a7',
   brick='ad3823',orange='dd622e',ochre='f4b34d',ink='303334',cream='eddfbd',brown='76442d'
 const roman='Nimbus Roman',narrow='Nimbus Sans Narrow',ital='URW Bookman',mono='Nimbus Mono PS'
 const i='font-style="italic"'
 const l=(x,y,size,msg,c,font=narrow,b='bold',tr=0,att)=>title(x,y,size,msg,c,font,b,tr,att)
 const bird=(x,y,r,s)=>{
    place(x,y,r,s)
    path('M-21 -5Q-10 -9 0 0Q12 -10 21 -7Q11 -7 0 6Q-7 -3 -21 -5Z',ivory)
    end()
 }
 const steam=(x,y,w,a)=>{
   place(x,y,a,w)
   path('M0 0C-28 -5 -21 -19 -37 -18Q-48 -17 -58 -31Q-74 -36 -92 -49L-88 -60Q-75 -63 -66 -57Q-35 -56 -25 -34Q-10 -32 1 -17Q11 -10 0 0',mint)
   path('M0 -3Q-10 -22 -27 -22Q-40 -36 -65 -46Q-42 -43 -27 -34Q-12 -33 -4 -19Q14 -15 0 -3',ivory)
   end()
 }
 draw('moon',ivory,()=>{
   rect(13,13,438,630,dark)
   // The illuminated ring is visible over the reservoir at night.
   rect(13,83,438,226,cold)
   path('M13 130Q162 195 451 88V303H13',teal)
   path('M51 13Q234 191 451 23V131Q220 223 13 88V13',cold)
   path('M13 45Q206 254 451 89V113Q216 276 13 87Z',dark)
   line('M13 92Q195 270 451 124',mint,2)
   for(let k=0;k<129;k++){
     let x=random()*405+30
     const y=105+71*Math.sin(x*.0062)+random()*16
     disk(x,y,random()*1.5+.67,pick([ochre,ivory,mint]))
   }
   disk(309,195,74,ochre)
   disk(309,195,67,ivory)
   path('M13 211L66 204L102 209L132 194L218 220L274 213L315 233L372 199L401 194L451 209V305H13',cold)
   path('M13 228L92 255L175 228L246 265L451 216V322H13',dark)
   rect(13,283,438,216,teal)
   path('M13 285L451 297V311L307 311L194 321L54 305L13 314',mint)
   for(let j=0;j<82;j++){
      const x=126+252*random(),y=285+188*random()
      const l=7+66*random()
      path('M'+x+' '+y+'l'+l+' -2l-'+l*.833+' 5Z',x>=294?pick([ochre,ivory]):pick([mint,cold]))
   }
   // Wire stays, sidelights, the deckhouse and its plume against the
   // winter sun. Hull edge and cabin lights share a vanishing point.
   steam(149,258,1.38,-5)
   path('M141 312L137 243L166 242L172 311',dark)
   path('M138 258L167 257L168 270L138 271',orange)
   line('M221 337V166M240 211L221 171L139 330M220 183L384 298M217 208L79 339',dark,2.6)
   path('M219 169Q198 153 183 180L184 193Q197 168 219 183Z',brick)
   disk(221,164,5,ochre)
   path('M60 387L82 337L106 335L104 315L155 301L157 277L231 259L265 268L267 308L303 316L303 376Z',dark)
   path('M148 276L228 253L269 263L271 269L228 261L157 283',ivory)
   path('M108 319L232 287L289 298L294 306L225 299L108 327Z',mint)
   for(let j=0;j<6;j++){
     rect(163+10*j,282-j*2.6,6.8,11,ochre)
     rect(232+5*j,265+j*1.2,3.8,11,ivory)
   }
   for(let j=0;j<12;j++){
     let x=104+13.4*j
     rect(x,337-2.92*j,7+j*.261,14,pick([ochre,ivory,orange]))
   }
   line('M228 289V264M230 255V167',dark,1.6)
   // Foreshortening down the port bow.
   path('M31 377Q235 362 394 275Q378 311 372 372Q356 418 334 429Q222 447 82 422Z',dark)
   path('M81 414Q253 438 373 377L347 426L315 442L122 434Z',brick)
   path('M392 277L372 371L350 404L360 338Z',orange)
   line('M33 378Q241 360 394 275',ivory,5)
   line('M70 389Q272 366 383 311',teal,3)
   line('M37 375V358Q184 347 382 266V277M361 274V291M334 284V308M306 297V318M277 305V331M95 352V370M141 341V359',dark,2.8)
   for(let j=0;j<12;j++)disk(102+20*j,402-61*(j/12)**2,2.7+.22*j,ochre)
   place(316,338,-23)
   l(0,0,12,'KESTREL',ivory,narrow,'bold',2.3)
   end()
   path('M13 411Q85 438 138 430L213 441Q292 447 318 419L347 414L324 405L352 405L346 387L377 395L388 372L402 386L433 367L430 384L451 387V515H13',ivory)
   path('M13 429L66 437L53 431L158 449L102 436L268 462L396 404L380 428L451 400V519H13',cold)
   path('M13 451L89 445L79 460L198 468L298 472L437 431L396 456L451 448V521H13',dark)
   for(let b of [[373,142,-14,.85],[408,122,23,.507],[392,180,14,.48],[270,223,-11,.453]])bird(...b)
   l(232,54,24,'HAVEN LAKE SERVICE',ivory,narrow,'bold',4.18)
   l(232,85,17,'Last crossing from Foundry Quay',ivory,ital,'normal',.42,i)
   l(232,512,26,'THE NIGHT',ochre,narrow,'bold',7)
   l(232,589,85,'PACKET',ivory,narrow,'bold',6.2)
   line('M51 602H413',brick,4)
   l(232,628,16.3,'HAVEN PIER  •  EVERY NIGHT AT 11',ivory,narrow,'bold',2.28)
 })
 draw('rotary',cream,()=>{
   rect(15,15,434,626,null,ink,2)
   rect(21,21,422,614,null,ink,1)
   l(232,66,30.2,'BALL BEARINGS',ink,roman,'bold',2.2)
   l(232,90,13,'FITTING AND EXAMINATION',brown,narrow,'bold',2.21)
   line('M42 99H422',ink,1.7)
   let graphite='686e68',metal='b0b1a0'
   const facet=(o,r)=>{
     disk(0,o,r,metal,ink,1.37)
     for(let j=-1;j<=1;j+=.184){
        const q=r*.93*Math.sqrt(Math.max(0,1-j*j))
        line('M'+(-q)+' '+(o+j*r*.93)+'h'+(2*q),graphite,.63)
     }
     disk(-r*.27,o-r*.36,r*.326,cream)
     line('M'+(-.87*r)+' '+(o+.213*r)+'q'+(.98*r)+' '+(r*1.18)+' '+(r*1.71)+' '+(-.23*r),ink,.9)
   }
   place(176,270)
   for(const [r,d] of [[144,metal],[141,graphite],[134,metal],[120,metal],[117,ink],[110,cream],[81,cream],[76,metal],[71,graphite],[68,metal],[54,cream],[51,graphite],[49,cream]])disk(0,0,r,d,ink,1.16)
   disk(0,0,96,null,'b88b51',10.22)
   for(let j=0;j<17;j++){
      place(0,0,360*j/17)
      facet(-96,15)
      place(0,0,180/17)
      disk(0,-96,4,cream,ink,.81)
      disk(0,-96,2,graphite)
      end()
      end()
   }
   line('M-149 0H150M0 -155V153',brown,.84,'stroke-dasharray="14 4 2 4"')
   line('M-49 19H49M-49 11V29M49 11V29',ink)
   l(0,13,12,'Ø 90',ink,mono)
   end()
   place(385,270)
   for(let s of [-1,1]){
     place(0,0,0,1,s)
     path('M-31 -145H31V-117L23 -112H11Q0 -122 -11 -112H-25L-31 -116Z',metal,ink,1.6)
     path('M-31 -49H31V-78H19L10 -82Q0 -73 -10 -82H-17L-31 -77Z',metal,ink,1.6)
     for(let j=0;j<9;j++){
       line('M'+(-29+j*5)+' -141l16 16',ink,.813)
       line('M'+(-29+j*5)+' -73l16 16',ink,.813)
     }
     rect(-28,-109,6,23,graphite,ink,1.43)
     rect(22,-109,6,23,graphite,ink,1.43)
     facet(-97,18)
     end()
   }
   line('M0 -154V151M-47 0H47',brown,.817,'stroke-dasharray="11 4 2 4"')
   end()
   l(173,442,12.5,'FIG. 1     FRONT ELEVATION',ink,narrow,'bold',.67)
   l(381,442,12.5,'FIG. 2    SECTION',ink,narrow,'bold',.54)
   line('M40 458H425',ink,1.23)
   const copy=[
      'Clean housing and dry thoroughly before assembly.',
      'Apply pressure to the ring with the interference fit.',
      'Never transmit the fitting load through the balls.',
      'Protect both races against grit, scale and filings.',
      'Lubricate sparingly. Check rotation by hand.'
   ]
   copy.forEach((s,j)=>l(232,482+j*21.61,14.51,s,ink,roman,'normal',.23))
   line('M40 587H425',brown,2)
   l(232,614,13.4,'HAVEN WORKS     •     MAINTENANCE SHEETS      No. 08',brown,narrow,'bold',.81)
 })
 draw('permit','e5bb76',()=>{
   rect(10,9,300,158,null,brown,1.5,6)
   rect(17,15,224,142,null,brown,1.77,3)
   l(129,39,17,'HAVEN LAKE',dark,roman,'bold',3.5)
   l(129,57,10.5,'PASSENGER SERVICE',dark,narrow,'bold',2.06)
   line('M24 62H233',brown)
   l(129,87,24,'FOUNDRY QUAY',dark,narrow,'bold',1.71)
   l(129,101,10,'TO',brown,roman)
   l(129,125,23,'HAVEN PIER',dark,narrow,'bold',1.37)
   l(129,148,16,'Nº  031764',brick,mono)
   line('M248 5V171',brown,1.54,'stroke-dasharray="3 3"')
   place(282,88,90)
   l(0,0,18,'11 P.M.    15¢',dark,mono)
   l(0,17,11,'ONE  WAY    •    DECK',dark,narrow,'bold',1)
   end()
   place(45,131,-32)
   disk(0,0,16,null,ink,2)
   l(0,5,13,'R4',ink,mono)
   end()
 })
 draw('picture','f1dfb9',()=>{
   rect(11,10,282,128,mint)
   disk(81,45,21,ivory)
   path('M11 22Q142 82 293 21V36Q159 88 11 35Z',teal)
   path('M11 61L47 82L104 56L128 78L193 60L243 80L293 67V118H11',teal)
   path('M11 74L45 95L107 77L182 103L231 95L293 85V121H11',cold)
   rect(11,99,282,38,ivory)
   for(let j=0;j<63;j++){
     const x=12+random()*211
     line('M'+x+' '+(101+random()*33)+'h'+(15+random()*45),pick([teal,mint,cold]),.9)
   }
   for(let j=0;j<6;j++){
      let x=36+38*j
      path('M'+x+' 122v-9a16 13 0 0 1 32 0v9h6V94h-38Z',brown,ink)
   }
   path('M11 116L31 109L78 134L176 130L225 118L293 91V138H11',dark)
   for(let j=0;j<19;j++){
     let x=j%2?16+24*random():250+37*random()
     const y=102+random()*17
     path('M'+x+' '+y+'l-5 0l5 -'+(21+random()*49)+'L'+(x+5)+' '+y+'Z',dark)
   }
   l(152,155,10.4,'WITH LOVE FROM THE RIDGE',brown,narrow,'bold',2.33)
 })
 draw('notes',cream,()=>{
    for(let j=0;j<7;j++){
      line('M4 '+(35+20*j)+'H299','82a3a4',1.03)
    }
    line('M31 3V173','b18b6c',1.62)
    place(150,80,-2.71)
    for(let [j,x] of ['Ruth,','Keep the kettle on.','Last boat gets in','just after eleven.','       — Vern'].entries()){
       l(j===0?-72:j===4?42:13,-48+20*j,19,x,cold,ital,'normal',-.31,i)
    }
    end()
 })
}
