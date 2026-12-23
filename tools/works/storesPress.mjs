// Inventory slips, overnight stock, and the shift's locker names.
// Coordinates are those of the master type bed before trimming.
const sets=[
 ['CAP BOLTS','HEX BOLTS','STOPS','STUDS','KEYS','SHOULDERS'],
 ['THRUST','SPACERS','WASHERS','SHIMS','SPLIT RINGS','BUSHES'],
 ['PIN BOLTS','RIVETS','DOWELS','TAPER PINS','CLEVIS','HINGE PINS'],
 ['M. SCREWS','COLLARS','SHIMS','GASKETS','COPPER','SPRINGS'],
 ['PACKING','SEALS','FELT','SLEEVES','ORIFICES','BALLS']
]
const details=[
 ['16 × 40','18 × 63','Ø 9','14 × 50','12 × 9','1¼ IN.'],
 ['3 IN.','17 • 24','Ø 32 × 58','0.25','11 / 16','L. 24'],
 ['M 18 × 45','L. 34','Ø 8','No. 6','⅜ IN.','1 IN.'],
 ['6 × 21','48 / 51','1.27','VELL.','Ø 32 × 58','L. 81'],
 ['FLAX','2½ IN.','SHEET','89 / 92','No. 4','Ø 27.5']
]
const lower=['FORGINGS','LEATHER','CASTINGS','GAUGES','TOOLS','GUNMETAL','CARDS','PATTERNS']
const people=['A. ROE','V. PIKE','R. AYRES','L. KWAN','I. DUNN',null,'G. KERR','H. VALE']
export function storesPress(p){
 const {draw,disk,place,line,rect,title,end,pick,random}=p
 const red='953a24',jade='285957',black='2e2b23',blue='123249',brown='604733',sand='d5c19c'
 const narrow='Nimbus Sans Narrow',mono='Nimbus Mono PS',roman='Nimbus Roman'
 const browns=['d9bb85','ecd395','decd9f','e8dab8','e2cb8f']
 for(let j=0;j<38;j++){
   if(j===7||j===28)continue
   const a=j%5,b=Math.floor(j/5),low=j>=30
   const tone=pick([jade,blue,black,brown])
   const key=low?lower[j-30]:sets[a][b]
   const detail=low?'TRAY  '+(j-29):details[a][b]
   const slot=low?'S':'ABCDE'[a]+(a+1)
   draw('tray'+j,pick(browns),()=>{
      const worn=j%7===5
      if(worn){
        rect(7,8,178,64,sand)
        for(let i=0;i<6;i++){
           const x=random()*112,y=random()*61
           line('M'+x+' '+y+'l'+(11+random()*42)+' '+random(),pick(browns),random()*4)
        }
      }
      place(96,39,(random()-.5)*6)
      const wide=key.length>8
      if(j%13===4){
        title(0,11,36,key,black,narrow,'bold',.17)
        end()
        return
      }
      line('M-84 7H84',worn?brown:red,2.35)
      if(j%9!==8)line('M-36 8V30',red,1.73)
      title(0,1,wide?25:31,key,tone,narrow,'bold',wide?.32:.79)
      title(-59,28,20,slot,low?black:red,mono,'bold',1)
      title(24,28,19,detail,worn?brown:tone,narrow,'bold',.81)
      end()
      if(j%11===6){
         place(153,47,-12)
         rect(-21,-11,42,22,null,red,2)
         title(0,5,12,'OUT',red,narrow,'bold',1)
         end()
      }
   })
 }
 for(const [j,name] of people.entries()){
    if(!name)continue
    draw('worker'+j,pick(browns),()=>{
      if(j%3===0)rect(8,8,176,56,null,black,1.42)
      place(96,35,(random()-.5)*2.39,1,1.344)
      title(0,9,name.length>=8?29:31,name,j%3===0?black:blue,j%2?narrow:roman,'bold',.48)
      end()
    })
 }
 const mail=[['ELBOWS','M-16','24'],['PACKING','J-37','6'],['INSERTS','A-02','12']]
 for(let [j,[item,code,qty]] of mail.entries()){
   draw('delivery'+j,pick(browns),()=>{
     rect(9,9,174,126,null,blue,2)
     rect(10,10,172,27,blue)
     title(96,30,17,'HAVEN   •   WORKS',sand,narrow,'bold',1)
     title(96,59,19,'FITTERS   STORES',black,mono,'bold',.56)
     line('M9 65H183 M9 109H183 M132 65V109',blue,1.43)
     title(71,97,24,item,blue,narrow,'bold',.35)
     title(156,97,25,qty,brown,narrow)
     title(58,129,16,'LOT   '+code,black,mono)
     if(j!==1){
       place(145,115,13)
       disk(0,0,18,null,red,2.47)
       title(0,4,13,'IN',red,narrow)
       end()
     }
   })
 }
 const slip=(name,colour,caption,row,sign)=>{
    draw(name,'f1dbac',()=>{
      rect(8,8,176,124,null,colour,2)
      title(96,29,16,caption,colour,narrow,'bold',1.02)
      line('M8 38H184 M12 64H180 M12 88H180 M12 112H180',colour,1)
      row.forEach((k,j)=>{
        title(96,56+24*j,14.3,k,black,mono,'bold',-.31)
      })
      title(96,127,14,sign,red,roman,'bold',.88,'font-style="italic"')
    })
 }
 slip('serviceCard',red,'MECHANICAL   SHOP',['PUMP 3    JOB 481','BORE      Ø 90.00','CAGE   17 × 27.5'],'RETAIN  FOR  TEST')
 slip('qualityCard',blue,'INSPECTION  •  BAY 2',['GREASE    R4  30g','END FLOAT   .010','CHECK   22 : 45'],'Night shift    V. Pike')
}
