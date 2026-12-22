import * as T from 'three'

// Each tile must own its entire mip chain. Slicing before mip generation
// prevents colour and tangent bleed between dissimilar adjacent materials.
export const scanSheets = ['foundry', 'toolmark', 'burnish']
export async function scanArray(url, level = 0) {
  const size = 960 >> Math.min(2,level)
  const n = size * size
  const bytes = new Uint8Array(n * 4 * 24)
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  const context = canvas.getContext('2d', {alpha: false,willReadFrequently: true})
  const read = async (index) => {
    const im = new Image()
    im.src = url(scanSheets[index]+'.webp')
    await im.decode()
    return im
  }
  const rough = await read(2)
  for (let kind=0;kind<2;kind++) {
    const source=await read(kind)
    if (source.naturalWidth !== 3840 || source.naturalHeight !== 2880 ||
        rough.naturalWidth !== 960 || rough.naturalHeight !== 960)
      throw Error('Incorrect surface sheet dimensions')
    for (let i=0;i<12;i++){
      context.drawImage(source,(i%4)*960,(i>>2)*960,960,960,0,0,size,size)
      const start = (12*kind+i)*n*4
      const destination=bytes.subarray(start,start+4*n)
      destination.set(context.getImageData(0,0,size,size).data)
      if (!kind) {
        context.drawImage(rough,(i%2)*480,((i>>1)%2)*480,480,480,0,0,size,size)
        const r=context.getImageData(0,0,size,size).data
        const channel=i>>2
        for (let j=0;j<n*4;j+=4) destination[j+3]=r[j+channel]
      }
    }
    source.removeAttribute('src')
  }
  rough.removeAttribute('src')
  canvas.width=canvas.height=1
  const texture=new T.DataArrayTexture(bytes,size,size,24)
  texture.wrapS=texture.wrapT=T.RepeatWrapping
  texture.magFilter=T.LinearFilter
  texture.minFilter=T.LinearMipmapLinearFilter
  texture.generateMipmaps=true
  texture.anisotropy=level===0?8:4
  texture.needsUpdate=true
  return texture
}

// Type, numerals and fine engineering drawings share the same paper
// and enamel sheet. Coordinates are retained in master pixels even
// when this is downsampled for a low-memory device.
export async function plateImage(url,level=0,key='plates',size=4096,height=size){
  const im=new Image()
  im.src=url(key+'.webp')
  await im.decode()
  if(im.width!==size||im.height!==height)throw Error('Incorrect printing sheet dimensions')
  let source=im
  if(level){
    source=document.createElement('canvas')
    source.width=size>>level
    source.height=height>>level
    const context=source.getContext('2d',{alpha:false})
    context.imageSmoothingQuality='high'
    context.drawImage(im,0,0,source.width,source.height)
    im.removeAttribute('src')
  }
  const texture=new T.Texture(source)
  texture.anisotropy=level===2?4:8
  texture.minFilter=T.LinearMipmapLinearFilter
  texture.magFilter=T.LinearFilter
  texture.generateMipmaps=true
  texture.needsUpdate=true
  return texture
}

// The paint and the surface response have independent mip chains.
// Ambient occlusion goes with the paint, while gloss and conductivity
// travel with the tangent normal. A page samples only two textures.
export async function apparatus(url,level=0){
 const work=document.createElement('canvas'),context=work.getContext('2d',{alpha:false,willReadFrequently:true})
 const load=async (path,w)=>{
    const im=new Image()
    im.src=url(path+'.webp')
    await im.decode()
    if(im.width!==8*w||im.height!==4*w)throw Error('Invalid '+path+' material bank')
    return im
 }
 const arm=await load('salvage',224)
 async function transfer(code,w,normal=false){
   const im=await load(code,w)
   const size=w>>level
   work.width=work.height=size
   const n=size*size*4
   const dst=new Uint8Array(n*32)
   function read(image,tile){
     const r=image.width/8
     context.drawImage(image,tile%8*r,(tile>>3)*r,r,r,0,0,size,size)
     return context.getImageData(0,0,size,size).data
   }
   for(let j=0;j<32;j++){
     const q=read(im,j),a=read(arm,j)
     if(normal){
       for(let i=0;i<n;i+=4){q[i+2]=a[i+1];q[i+3]=a[i+2]}
     }else for(let i=0;i<n;i+=4)q[i+3]=a[i]
     dst.set(q,j*n)
   }
   im.removeAttribute('src')
   const tex=new T.DataArrayTexture(dst,size,size,32)
   tex.wrapS=tex.wrapT=T.RepeatWrapping
   tex.magFilter=T.LinearFilter
   tex.minFilter=T.LinearMipmapLinearFilter
   tex.anisotropy=level===0?6:3
   tex.generateMipmaps=true
   tex.needsUpdate=true
   return tex
 }
 const paint=await transfer('rigging',480)
 const skin=await transfer('rubbed',352,true)
 work.width=work.height=1
 arm.removeAttribute('src')
 return {kitSkin:{value:skin},kitPaint:{value:paint}}
}
