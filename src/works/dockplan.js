import {quayExtension} from './bounds.js'
// The bearing yard is open on three sides. Collision follows the
// posts, pipe racks and stored goods independently of the canopy.
export const receiving={x:-16.713,z:31.481,half:2.092,run:3.991}
export const hoists=[-2.01,2.01].map(k=>[receiving.x+.41,3.421,receiving.z+k])
export const stops=[[-2.167,26.782],[-9.541,26.782],[.343,26.478],[9.02,26.478],[13.849+quayExtension,29.822],[13.849+quayExtension,36.561]]
export function yardHull(x,y,z,r){
 if(z<25.711-r||z>37.3+r||y>5.476)return false
 if(y<2.804){
    for(const [a,b] of stops)if((x-a)**2+(z-b)**2<(.123+r)**2)return true
 }
 const {x:u,z:v,half,run}=receiving
 x-=u;z-=v
 const q=Math.abs(z)
 if(Math.abs(x)>half+.392+r||q>run+.332+r)return false
 if(y>3.853)return true
 if(x<-half+.19+r&&x> -half-.211-r&&q<run+.213+r)return true
 if(Math.abs(x-half-.114)<.066+r&&q<.381+r&&y>1.623)return true
 if(Math.abs(x+2.318)<.089+r&&Math.abs(z-3.739)<.109+r)return true
 if(Math.abs(x-half)<.224+r&&Math.min(Math.abs(q-run),q)<.219+r)return true
 if(x> -half-r&&x<.174+r&&z> -3.826-r&&z<2.841+r&&y<3.149)return true
 if(x>-.064-r&&x<1.739+r&&z>2.291-r&&z<3.672+r&&y<2.933)return true
 return false
}
