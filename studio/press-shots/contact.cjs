const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),sharp=require('sharp')
const {temp,src,manifest,brand,num}=require('./presentation.cjs')
sharp.cache(false)
sharp.concurrency(1)
const esc=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
const svg=(w,h,body)=>Buffer.from('<svg width="'+w+'" height="'+h+'" viewBox="0 0 '+w+' '+h+'" xmlns="http://www.w3.org/2000/svg">'+body+'</svg>')
async function contact(folder,entries,output,options={}){
 const n=entries.length,cols=options.cols||(n%4===0?4:3),w=options.w||(cols>=4?896:1024),h=w*9/16
 const pad=options.pad||80, gap=options.gap||32,caption=122,top=214,end=68
 const width=2*pad+(w+gap)*cols-gap,height=top+(h+caption)*Math.ceil(entries.length/cols)+end
 const stamp=brand.replace('<svg ','<svg width="659" height="79" ')
 const color='#080b0c',pale='#fff6e5',gold='#e3c795',items=[{left:pad,top:67,input:Buffer.from(stamp)}]
 let cap='<path d="M '+(pad+711)+' 81 v 51" stroke="#e3c795" stroke-opacity="0.41" stroke-width="2"/>'
 cap+='<text fill="'+gold+'" font-family="Liberation Sans" font-size="32" letter-spacing="6" x="'+(pad+763)+'" y="118">SCREENSHOTS</text>'
 cap+='<text fill="'+pale+'" font-family="Liberation Sans" font-size="30" letter-spacing="4" x="'+(width-pad)+'" y="117" text-anchor="end">'+n+' IMAGES    /    '+(options.preview?'FIRST LOOK':'4K UHD')+'</text>'
 items.push({left:0,top:0,input:svg(width,top,cap)})
 for(const [i,im] of entries.entries()){
  const left=pad+i%cols*(w+gap),y=top+(h+caption)*Math.floor(i/cols)
  const file=path.join(folder,im.name)
  const p=fs.existsSync(file)?file:path.join(temp,im.image)
  const pix=await sharp(p).resize(w,h,{fit:'fill'}).removeAlpha().raw().toBuffer()
  items.push({left,top:y,input:pix,raw:{width:w,height:h,channels:3}})
  const one='<text x="1" y="59" fill="'+gold+'" font-family="Liberation Sans" font-size="29" letter-spacing="1.5">'+num(i)+'</text>'+
    '<text x="68" y="61" fill="'+pale+'" font-family="Liberation Serif" font-size="45">'+esc(im.title)+'</text>'
  items.push({left,top:y+h,input:svg(w,caption,one)})
 }
 const meta=await sharp({create:{width,height,channels:3,background:color}}).composite(items).withIccProfile('srgb').jpeg({quality:93,chromaSubsampling:'4:4:4',progressive:true,optimiseCoding:true,optimiseScans:true}).toFile(output)
 console.log('contact sheet',width,height,meta.size)
}
module.exports={contact}
if(require.main===module){
 let preview=['I/palette','D/taillights','N/slant','A/court','F/harvestlight','J/petrel','A/green','F/family','K/inlet','A/buoy','I/bureau','A/dawn','N/castle']
 let list=manifest('selection').map((it,i)=>({...it,image:preview[i]+'.jpg'}))
 list.splice(5,1)
 contact(temp+'/checks',list,temp+'/checks/first-look.jpg',{preview:true})
}
