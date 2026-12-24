const fs = require('node:fs'), path = require('node:path'), sharp = require('sharp')
const temp='qa/works/tmp/press-shots'
const src='studio/press-shots'
const file=p=>fs.readFileSync(p,'utf8')
const brand=file('src/valley/wordmark.svg')
const M=brand.match(/<path d="([^"]+)"/)[1]
const icon='data:image/svg+xml;base64,'+Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" viewBox="-11 -24 150 150"><rect x="-11" y="-24" width="150" height="150" rx="26" fill="#112426"/><path d="'+M+'" fill="#fff1d2" stroke="#fff1d2" stroke-width="3"/></svg>').toString('base64')
const jpeg=data=>'data:image/jpeg;base64,'+data.toString('base64')
const num=i=>('0'+(i+1)).slice(-2)
const manifest=name=>file(src+'/'+name+'.txt').trim().split('\n').map((v,i)=>{
 const [image,title,place,alt,suggest]=v.split('|')
 const name='Meridian_'+num(i)+'_'+(suggest||title.normalize('NFD').replace(/[\u0300-\u036f’']/g,'').replace(/[^A-Za-z0-9]+/g,'_').replace(/_$/,''))+'.jpg'
 if(!place||!title||!alt||!image)throw Error('Incomplete press manifest at '+i)
 return {image,title,place,alt,name}
})
async function gallery(root,shots,width=3840,embedded=false,caption=''){
 const out=[]
 const height=9/16*width,qual=width===3840?'4K':width===1920?'HD':'image'
 for(let {alt,name,place,title,image} of shots){
  const finalPic=path.join(root,name)
  const sourcePic=path.join(temp,image)
  const picture=embedded&&fs.existsSync(sourcePic)?sourcePic:finalPic
  const data=await sharp(picture).resize(480).jpeg({quality:85,mozjpeg:true,chromaSubsampling:'4:4:4'}).toBuffer()
  const thumb=jpeg(data)
  if(embedded){
   const small=await sharp(picture).resize(width).withIccProfile('srgb').jpeg({quality:93,mozjpeg:true,progressive:true,chromaSubsampling:'4:4:4'}).toBuffer()
   out.push({alt,title,place,name:name.replace('.jpg','_'+height+'p.jpg'),src:jpeg(small),thumb})
  }else out.push({alt,title,place,name,src:encodeURI(name),thumb})
 }
 const textOnly=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
 const fallback=out.map(({title,place,alt,src,thumb})=>'<figure><img alt="'+textOnly(alt)+'" src="'+(embedded?thumb:src)+'"><figcaption>'+textOnly(title)+'<small>'+textOnly(place)+'</small></figcaption></figure>').join('')
 let text=file(src+'/gallery.html').replace('__LOGO__',()=>brand).replace('__ICON__',icon).replace('__BACKUP__',()=>fallback)
 .replaceAll('__QUALITY__',qual).replaceAll('__DIMENSIONS__',width+' × '+height).replace('__SHOTS__',()=>JSON.stringify(out).replace(/</g,'\\u003c'))
 const outfile=path.join(root,caption||(embedded?'Meridian-Gallery.html':'index.html'))
 fs.writeFileSync(outfile,text);console.log('wrote',outfile,fs.statSync(outfile).size)
 return outfile
}
module.exports={temp,src,file,brand,num,manifest,gallery,jpeg,icon}
if(require.main===module){
 const check=[['A/intake','The Engine Hall','Haven Water & Power'],['B/portlight','Mooring Lines','Haven Pier'],['A/court','Palm Court','Bellwether Central'],['A/dawn','The City Wakes','Bellwether'],['A/green','The Lakeside Line','Market Street'],['B/float','Out over the Lake','Haven Air Dock'],['A/gate','The Farm Road','Haven Ridge'],['A/hart','In the Clearing','Alder Trail'],['A/rain','Rain at the Waterfront','Port Aurora'],['A/citrine','Citrine Market','Lantern Islands'],['B/desk','The Blueprint','Haven Water & Power'],['A/lake','Last Light','Glasswater']].map(([image,title,place],i)=>({image:image+'.jpg',title,place,alt:title+' in '+place,name:'Meridian_'+num(i)+'.jpg'}))
 gallery(temp+'/checks',check,928,true,'layout.html')
}
