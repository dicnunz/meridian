const fs = require('node:fs')
const sharp = require('sharp')
const path=require('node:path')
const tmp='qa/works/tmp/press-shots'
const [f,start=0,num=16,width=355,cols=4,fit]=process.argv.slice(2)
const root = f.startsWith('/')?f:tmp+'/'+f
const files = f.endsWith('.txt')?fs.readFileSync(root,'utf8').trim().split('\n'):fs.readdirSync(root).filter(x=>/\.(png|jpg|webp)$/.test(x)).map(x=>path.resolve(root,x)).sort((a,b)=>fs.statSync(a).mtimeMs-fs.statSync(b).mtimeMs)
const selection=files.slice(+start,+start+(+num)),n=selection.length
if(!n){ console.log('none');process.exit() }
const w=+width,h=Math.round(w*9/16),c=+cols
const out=tmp+'/checks/sheet.jpg'
const s=[]
async function book(){
 for(const [i,file] of selection.entries()){
  const left=i%c*(w+4),top=Math.floor(i/c)*(h+23)
  let raw=sharp(file)
  const label=path.basename(file).split('.')[0].replace('plant-','').slice(-36).replaceAll('&','&amp;')
  if(fit&&fit.length){
   const z=await raw.metadata(),[x,y]=fit.split(',').map(Number)
   raw=raw.extract({left:Math.round((z.width-w)*x),top:Math.round((z.height-h)*y),width:w,height:h})
  }
  const input=await raw.resize(w,h,{fit:'inside',withoutEnlargement:true}).png().toBuffer()
  s.push({input,left,top})
  s.push({input:Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="'+w+'" height="20"><text x="5" y="15" fill="#e1dfcc" font-family="DejaVu Sans" font-size="13">'+String(i+Number(start)).padStart(2,'0')+'   '+label+'</text></svg>'),left,top:top+h})
 }
 await sharp({create:{width:c*(w+4),height:Math.ceil(n/c)*(h+23),channels:3,background:'#141514'}}).composite(s).jpeg({quality:91,chromaSubsampling:'4:4:4'}).toFile(out)
 console.log('total:',files.length, 'show',start,n)
}
book()
