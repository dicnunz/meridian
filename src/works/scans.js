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
export async function plateImage(url,level=0){
  const im=new Image()
  im.src=url('plates.webp')
  await im.decode()
  if(im.width!==4096||im.height!==4096)throw Error('Incorrect printing sheet dimensions')
  let source=im
  if(level){
    source=document.createElement('canvas')
    source.width=source.height=4096>>level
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
