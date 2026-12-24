import {setHeightMap,ground,crop} from '../../src/land.js'
import {createRequire} from 'node:module'
const sharp=createRequire(import.meta.url)('sharp')
setHeightMap(await sharp('assets/height.png').ensureAlpha().raw().toBuffer())
export {ground,crop}
export const lens=(x,h,z)=>[x,h+ground(x,z),z]
