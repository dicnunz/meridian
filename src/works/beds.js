// The east wall is a working propagation line. The lifting crane
// passes over the baskets and a continuous aisle serves the engines.
// Each suspension records the pier holding it as well as the vessel.
export const hoops=[
 // pier, arm height, x, height at soil, z, radius, planting
 [-18,7.942,9.184,5.154,-19.354,.374,'ladder'],
 [-18,6.721,8.586,3.733,-16.739,.481,'fan'],
 [-10.8,7.964,8.86,5.818,-11.776,.362,'butterfly'],
 [-3.6,7.181,8.638,4.087,-2.457,.426,'pearl'],
 [3.6,6.777,9.158,4.973,2.037,.394,'ladder'],
 [10.8,8.156,8.891,5.432,9.207,.419,'butterfly'],
 [10.8,6.813,8.382,3.846,12.053,.527,'pearl'],
 [18,7.381,9.112,4.616,16.087,.448,'fan']
]
export const troughs=[
 // x,z,length,soil height,depth
 [10.269,-21.781,3.817,2.294,.669],
 [10.142,-13.302,2.107,2.326,.832],
 [10.311,1.042,2.158,2.272,.572],
 [10.147,7.114,4.317,2.344,.823],
 [10.199,13.441,2.35,2.318,.746],
 [10.308,22.074,2.991,2.274,.592]
]
export const earthenware=[
 // x,z,maximum radius,height,type
 [9.427,-22.548,.436,.594,'fern'],
 [8.717,-22.89,.258,.359,'shell'],
 [9.16,-16.121,.517,.702,'shell'],
 [9.384,-17.012,.286,.517,'ladder'],
 [9.652,.778,.447,.591,'fern'],
 [8.961,1.353,.349,.438,'pearl'],
 [9.306,1.986,.264,.33,'shell'],
 [9.68,13.343,.331,.48,'pearl'],
 [9.121,16.902,.403,.637,'shell'],
 [8.76,17.633,.335,.441,'fern'],
 [9.652,23.626,.292,.474,'ladder']
]
export function tubEdge(x,y,z,r){
 if(x<8.04-r||y>2.986)return false
 for(const p of earthenware){
   if((x-p[0])**2+(z-p[1])**2<(p[2]+r)**2)return true
 }
 return false
}
