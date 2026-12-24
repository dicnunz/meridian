'use strict'
const {createCanvas,GlobalFonts,Path2D,ImageData}=require('@napi-rs/canvas')
const {spawn}=require('node:child_process'), {once}=require('node:events')
const fs=require('node:fs')
for(const s of ['m400','m510','m600','Marcellus']){
 if(!GlobalFonts.registerFromPath('./type/'+s+'.ttf',s))throw Error(s)
}
const {sin,cos,PI,pow,sqrt,exp,max,min,abs}=Math
let seed=240653
function random(){seed=(seed*1664525+1013904223)>>>0;return seed/4294967296}
const clamp=x=>min(1,max(0,x)), lin=(a,b,t)=>a+(b-a)*t
const ss=x=>clamp(x)**2*(3-2*clamp(x))
const ease=(a,b,x)=>ss((x-a)/(b-a))
const path=(...p)=>new Path2D(p.join(''))
const tall=process.env.PORTRAIT==='1'
const W=tall?1080:1920,H=tall?1350:1080,ww=W/2
const plate=createCanvas(W,H), pg=plate.getContext('2d')
const final=createCanvas(W,H),g=final.getContext('2d')
const only=process.env.FRAMES?process.env.FRAMES.split(',').map(Number):null
const kind=process.env.TYPE||'Marcellus'
function grad(stops,brane){for(const [n,c] of stops)brane.addColorStop(n,c);return brane}
function linG(stops,...p){return grad(stops,g.createLinearGradient(...p))}
function halo(x,y,rx,ry,c,a=1,mid){
 if(rx<=0||ry<=0||a<=0)return
 g.save()
 g.globalAlpha*=clamp(a)
 g.translate(x,y);g.scale(rx,ry)
 const k=g.createRadialGradient(0,0,0,0,0,1)
 k.addColorStop(0,c)
 if(mid)k.addColorStop(mid[0],mid[1])
 k.addColorStop(1,c.slice(0,7)+'00')
 g.fillStyle=k;g.fillRect(-1,-1,2,2)
 g.restore()
}
function centerText(text,font,x,y,spacing=0,paint='#fff',opacity=1,line=0){
 if(opacity<=0)return
 g.save();g.font=font;g.textAlign='left';g.textBaseline='alphabetic'
 g.fillStyle=paint;g.globalAlpha*=clamp(opacity)
 const glyphs=Array.from(text),adv=glyphs.map(ch=>g.measureText(ch).width)
 if(!spacing){g.textAlign='center';g.fillText(text,x,y)}
 else{
  const w=adv.reduce((a,b)=>a+b,0)+spacing*(glyphs.length-1)
  let left=x-w/2
  for(let i=0;i<glyphs.length;i++){
   const ch=glyphs[i]
   if(line>0){g.lineWidth=line;g.strokeStyle=paint;g.strokeText(ch,left,y)}
   g.fillText(ch,left,y)
   left+=spacing+adv[i]
  }
 }
 g.restore()
}
const lights=Array.from({length:905},(_,i)=>({
 x:(random()-.5)*2080, y:(random()-.5)*(tall?1580:1200), rad:.29+pow(random(),5)*1.83,
 light:pow(random(),2.47)*.55+.04,tint:random(), p:random()*6.28, grey:random()
}))
const filmGrain=createCanvas(256,256)
const grainG=filmGrain.getContext('2d')
const px=grainG.createImageData(256,256)
for(let i=0;i<px.data.length;i+=4){
 const n=(random()+random())*127
 px.data[i]=px.data[i+1]=px.data[i+2]=n;px.data[i+3]=255
}
grainG.putImageData(px,0,0)
const pattern=g.createPattern(filmGrain,'repeat')
function sky(f,reveal,flare){
 const time=(f-590)/30
 g.fillStyle='#05090f';g.fillRect(0,0,W,H)
 halo(ww,452,1260,883,'#0e2437',.94)
 halo(839+16*time,424,942,619,'#0e4053',.41*(1-reveal))
 halo(1118-17*time,346,604,507,'#384c60',.35*(1-reveal))
 halo(ww,968,1211,800,'#20537c',.32*reveal)
 halo(415,678,699,725,'#113853',.15)
 halo(1531,351,512,558,'#072235',.19)
 g.save()
 g.translate(ww,H*.477)
 for(let j=0;j<lights.length;j++){
   const k=lights[j]
   const pull=1+(time-1.34)*.003*k.rad
   let x=k.x*pull-1.35*time, y=k.y*pull-.13*k.rad*time
   let radius=k.rad
   const color=k.tint<.12?'#ffdeac':k.tint<.5?'#9bdcff':'#fefefa'
   let a=k.light*(.72+.28*sin(k.p+time*(.41+k.grey)))*(.25+.74*reveal+.33*flare)
   if(radius>1.45){
    if(k.grey>.73){halo(x,y,3*radius,3*radius,color,.20*a);halo(x,y,radius*6,.83,color,.13*a)}
    radius*=.66
   }
   g.globalAlpha=clamp(a)
   g.fillStyle=color
   g.beginPath();g.arc(x,y,radius,0,PI*2);g.fill()
 }
 g.restore()
 if(reveal>0){
  g.save();g.globalAlpha=reveal
  const edgeY=(tall?1162:942)-13*ease(661,751,f)
  const at=ww+105-151*ease(643,765,f)
  const w=1.25+.18*cos(time)
  const shine=.54+.46*flare
  halo(at,edgeY,1517,397,'#7c94a9',.32,[.48,'#395b7141'])
  halo(at,edgeY+23,799,239,'#bf8a59',.31,[.39,'#a47b5365'])
  halo(at,edgeY+5,415,107,'#ffca88',.47*shine,[.56,'#cc945f47'])
  halo(at,edgeY+4,158,62,'#ffde94',.87*shine,[.29,'#ffc98270'])
  halo(at,edgeY+1,616,13,'#ffcf97',.48*shine,[.5,'#ffbd634b'])
  halo(at,edgeY-4,279,37,'#ffedcd',.46*shine,[.42,'#ffbf7756'])
  function rim(d){
    g.beginPath();g.moveTo(-48,edgeY+178+d)
    g.quadraticCurveTo(ww,edgeY-178+d,W+48,edgeY+178+d)
  }
  for (const [blur,alpha,col] of [[31,.055,'#71baff'],[16,.122,'#6997bf'],[7,.30,'#9ed2fa'],[3,.43,'#ccdae1']]){
   rim(0);g.lineWidth=blur*w;g.globalAlpha=reveal*alpha
   g.strokeStyle=col;g.stroke()
  }
  g.globalAlpha=reveal
  rim(0)
  g.strokeStyle=linG([[0,'#95bcde00'],[.16,'#97c1e376'],[.37,'#c9e9ffd8'],[.48,'#fff0bf'],[.528,'#fffdda'],[.607,'#ffc28f'],[.8,'#88badb82'],[1,'#91afcc00']],0,0,W,0)
  g.lineWidth=2;g.stroke()
  rim(1);g.lineTo(W+48,1160);g.lineTo(-48,1160);g.closePath()
  g.fillStyle=linG([[0,'#334359'],[.074,'#192535'],[.27,'#080f19'],[.8,'#040608']],0,edgeY-3,0,H);g.fill()
  halo(at,edgeY+1,123,21,'#fff6c6',.75*shine,[.35,'#ffcb7044'])
  halo(at,edgeY+1,32,12,'#ffe9a5',shine)
  g.restore()
 }
}
const feather=path('M4 26C-6 39 21 24 33 15Q43 7 35 9M9 20Q22 20 31 8')
function seal(x,y,size,f,a){
 if(a<=0)return
 const pulse=exp(-(((f-682)/9)**2))
 g.save()
 g.translate(x-size/2,y-size/2);g.scale(size/40,size/40);g.globalAlpha*=clamp(a)
 const folio=linG([[0,'#bb8a49'],[.21,'#ffd38a'],[.406,'#fff2c5'],[.583,'#ffc977'],[.761,'#c09050'],[.91,'#ffdeb1'],[1,'#f5c280']],4,2,30,38)
 g.lineCap='round';g.lineJoin='round';g.strokeStyle=folio;g.lineWidth=.96
 g.beginPath();g.arc(20,20,16,0,2*PI);g.stroke()
 g.beginPath();g.ellipse(20,20,9,16,(35.6+1.4*ease(674,747,f))*PI/180,0,2*PI);g.stroke()
 g.lineWidth=1.02;g.stroke(feather)
 g.fillStyle='#ffe5a0';g.beginPath();g.arc(34,14,2.12,0,PI*2);g.fill()
 halo(34,14,7.3,7.3,'#ffd58c',.27+.39*pulse)
 halo(34,14,15,.45,'#ffe19e',.18+.66*pulse)
 g.restore()
}
function docshape(w,h,fraction){
 const r=min(34,w*.084),l=-w*.5,t=-h*.5,b=h*.5,e=w*.5
 const a=max(.01,min(w*.307,h*.283)*fraction)
 const edge=max(0,min(a*.104,r*.45))
 const m=new Path2D()
 m.moveTo(l+r,t);m.lineTo(e-a-edge,t);m.quadraticCurveTo(e-a,t,e-a+edge,t+edge)
 m.lineTo(e-edge,t+a-edge);m.quadraticCurveTo(e,t+a,e,t+a+edge)
 m.lineTo(e,b-r);m.quadraticCurveTo(e,b,e-r,b);m.lineTo(l+r,b);m.quadraticCurveTo(l,b,l,b-r)
 m.lineTo(l,t+r);m.quadraticCurveTo(l,t,l+r,t);m.closePath()
 const tab=new Path2D()
 tab.moveTo(e-a-edge,t)
 tab.quadraticCurveTo(e-a,t,e-a,t+edge*1.12)
 tab.lineTo(e-a,t+a-r*.88)
 tab.quadraticCurveTo(e-a,t+a,e-a+r*.88,t+a)
 tab.lineTo(e-edge,t+a)
 tab.quadraticCurveTo(e,t+a,e,t+a+edge)
 tab.quadraticCurveTo(e,t+a,e-edge,t+a-edge)
 tab.lineTo(e-a+edge,t+edge)
 tab.quadraticCurveTo(e-a,t,e-a-edge,t)
 tab.closePath()
 return {r,l,t,b,e,a,tab,m}
}
function drawDoc(f,q){
 const p=ease(571,604,f),hP=ease(574,604,f),fold=ease(574,596,f)
 const tuck=ease(658,677,f)
 const scale=(1+.023*exp(-((f-603)**2)/17))*(1-.783*tuck)
 const R=lin(0,-.02*sin(p*PI),.64)+.076*tuck
 let w=lin(W+12,tall?469:401,p)*scale, h=lin(H+18,tall?574:469,hP)*scale
 let y=lin(H/2,tall?464:381,hP)-1.9*sin((f-599)/17)*p-81*tuck
 const {l,t,b,e,r,a,tab,m}=docshape(w,h,fold)
 g.save()
 g.globalAlpha=q;g.translate(ww,y);g.rotate(R)
 if(p>.01){
   g.save()
   g.shadowBlur=67;g.shadowColor='#000d';g.shadowOffsetY=33;g.fillStyle='#0a101c';g.fill(m)
   g.restore()
   g.translate(0,2.1)
   g.strokeStyle='#3f5b6f';g.lineWidth=4
   g.stroke(m);g.translate(0,-2.1)
 }
 g.save();g.clip(m)
 // Keep the whales at their original proportions while the portrait aperture closes.
 const fit=(w/W+h/H+sqrt((w/W-h/H)**2+.00068))/2
 const u=fit*1.0002
 const cx=(tall?0:59)*ease(579,602,f)
 g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high'
 g.drawImage(plate,(-ww+cx)*u,-H*u/2,W*u,H*u)
 const sheen=linG([[0,'#d5eeff25'],[.236,'#acc2ed09'],[.46,'#769abf00'],[.85,'#00163011'],[1,'#00112657']],l,t,e,b)
 g.globalAlpha*=p
 g.fillStyle=sheen;g.fillRect(l,t,w,h)
 const glint=ease(590,638,f)
 if(glint>0&&glint<1){
    let n=(glint*1.75-.45)*w+l
    g.fillStyle=linG([[0,'#f5fcff00'],[.45,'#e5f9ff13'],[.56,'#ffecdb0b'],[1,'#fff0dc00']],n-w*.41,0,n+w*.4,h*.25);g.fillRect(l,t,w,h)
 }
 g.strokeStyle='#011221b8';g.lineWidth=14;g.stroke(m)
 g.strokeStyle='#d2efff5e';g.lineWidth=10;g.stroke(m)
 if(fold>.01){
  g.save();g.fillStyle='#122234';g.shadowColor='#000d';g.shadowBlur=20*fold;g.shadowOffsetY=12*fold;g.shadowOffsetX=-7*fold;g.fill(tab);g.restore()
  g.fillStyle=linG([[0,'#91a8b7'],[.07,'#bed3e2'],[.23,'#fff8de'],[.51,'#f4e8c8'],[.74,'#dbcaaa'],[.92,'#a1846c'],[1,'#586778']],e-a,t+a,e-a*.216,t+a*.216)
  g.fill(tab);g.strokeStyle='#fff0ce9c';g.lineWidth=1.7;g.stroke(tab)
 }
 g.restore()
 g.globalAlpha=q*p
 g.lineWidth=3.3
 g.strokeStyle=linG([[0,'#fff9e0'],[.27,'#fff5db'],[.48,'#adc6dd'],[.7,'#84abc2'],[.928,'#f2e0c9'],[1,'#fffffd']],l,t,e,b)
 g.stroke(m)
 g.restore()
}
function card(f){
 const duration=ease(664,743,f)
 const appears=ease(666,681,f)
 const texts=ease(670,684,f)
 const under=ease(675,690,f)
 const isFile=1-ease(658,675,f)
 const op=ease(594,604,f)*(1-ease(654,667,f))
 const pulse=exp(-(((f-678)/9)**2))
 if(f<572){g.drawImage(plate,0,0);return}
 sky(f,appears,pulse)
 if(f<=675){
   halo(ww,tall?494:412,584,486,'#1a7b91',.33*ease(585,601,f)*isFile)
   halo(ww,303,386,319,'#686050',.29*ease(585,601,f)*isFile)
   drawDoc(f,isFile)
   const dy=40*(1-ease(583,604,f))-27*ease(654,669,f)
   centerText('Meridian.html','92px m510',ww,(tall?905:737)+dy,0,'#fffdf5',op)
   const by=(tall?1010:837)+dy+24*(1-ease(590,608,f))
   centerText('9,425 km²   ·   125 MB','59px m510',ww,by,.65,'#ffdc9e',op*ease(596,608,f))
 }
 const sig=ease(663,682,f)
 if(appears>0){
  halo(ww,tall?404:314,335,274,'#edac6a',.071*appears+.21*pulse)
  seal(ww,(tall?405:304)-8*duration,(tall?228:197)+3*duration+12*(1-sig),f,sig)
  const baseline=(tall?718:602)-6*duration+23*(1-texts)
  const foil=linG([[0,'#fffce8'],[.66,'#fffdf2'],[1,'#fbeed7']],0,baseline-136,0,baseline)
  centerText('MERIDIAN',(tall?'138px ':'178px ')+kind,ww,baseline,(tall?20:47)+(tall?5:11)*duration,foil,texts)
  centerText('THE GLASS QUARTER',(tall?44:52)+'px m510',ww,(tall?840:722)-10*duration+14*(1-under),(tall?10:15.8)+1.2*duration,'#ffdb99',under)
 }
 g.save();g.globalAlpha=.026;g.globalCompositeOperation='soft-light';g.fillStyle=pattern;g.fillRect(0,0,W,H);g.restore()
}
async function render(){
 const src=process.env.REEL||'../meridian2/qa/opal/23.mp4'
 const trim=(process.env.REEL?'trim=start_frame=0:end_frame=136':'trim=start_frame=5:end_frame=141')+','
 const input=spawn('ffmpeg',['-hide_banner','-nostdin','-v','error','-threads','3','-i',src,'-vf',trim+'scale=iw:ih:in_color_matrix=bt709:out_range=full,format=rgba','-f','rawvideo','-'],{stdio:['ignore','pipe','inherit']})
 const proc=once(input,'exit')
 const n=W*H*4, data=new Uint8ClampedArray(n)
 const decoded=new ImageData(data,W,H)
 let offset=0,f=544
 async function submit(){
   if(only&&!only.includes(f))return
   card(f)
   const raw=final.data()
   if(!process.stdout.write(raw))await once(process.stdout,'drain')
 }
 for await(const part of input.stdout){
   let i=0
   while(i<part.length){
    let m=min(n-offset,part.length-i)
    data.set(part.subarray(i,i+m),offset)
    i+=m;offset+=m
    if(offset===n){
      if(!only||only.includes(f)){
       decoded.data.set(data);pg.putImageData(decoded,0,0)
       await submit()
      }
      offset=0;f++
    }
   }
 }
 const code=(await proc)[0]
 if(code||f!==680)throw Error('Bad input '+[code,f])
 for(;f<750;f++)await submit()
}
render().catch(e=>{console.error(e);process.exitCode=1})
