import * as T from 'three'
import {parcelLight} from './charts.js'
// The three daylight and electric banks are non-overlapping square
// charts. Image row zero is at the origin in the numerical solver.
export async function decodeBanks(url,sheet,parts,u) {
 const result=parts?parcelLight(parts,sheet.size,sheet.density):sheet
 if(['rows','faces','area'].some(k=>result[k]!==sheet[k]))throw Error('Waterworks lighting is out of date')
 const im=async k=>{
   const source=new Image()
   source.src=url('irradiance'+k+'.webp')
   await source.decode()
   if(source.width!==sheet.size||source.height!==sheet.rows)throw Error('Incorrect lighting grid')
   const tex=new T.Texture(source)
   tex.minFilter=tex.magFilter=T.LinearFilter
   tex.wrapS=tex.wrapT=T.ClampToEdgeWrapping
   tex.generateMipmaps=false
   tex.flipY=false
   tex.needsUpdate=true
   return tex
 }
 const banks=await Promise.all([0,1,2].map(im))
 u.foundryBounce.value=banks[0];u.foundryGas.value=banks[1];u.foundryLamp.value=banks[2]
 u.worksState.value.y=sheet.size/sheet.rows
 return banks
}
