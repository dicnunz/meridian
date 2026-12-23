// All pigments are recorded in sRGB for the draughtsman, then converted
// to linear energy in both the light solver and the surface program.
// A surface references one scan, a physical repeat length in metres,
// effective roughness and conductor fraction, and a height scale.
const samples=[]
function finish(layer, colour, repeat=1, rough=.73, metal=0, relief=.007){
 const id=samples.length
 const weight=Object.freeze({id,layer,colour,repeat,rough,metal,relief})
 samples.push(weight)
 return weight
}
export const M = {
 masonry: finish(0,0x97503a,1.54,.812,0,.016),
 spall: finish(0,0x924831,1.54,.76,0,.018),
 tile: finish(1,0x756652,2,.486,0,.0078),
 tileDark: finish(1,0x454d4b,2,.399,0,.0082),
 stone: finish(2,0xa89980,3.37,.798,0,.018),
 keystone: finish(6,0xb8a78b,1.812,.744,0,.005),
 lime: finish(3,0xb8ac91,2.34,.83,0,.013),
 green: finish(4,0x1b504d,1.18,.44,.225,.003),
 coal: finish(4,0x36383b,1.44,.48,.21,.0024),
 cream: finish(11,0xc0b497,1.54,.62,0,.007),
 bridge: finish(5,0x364f4d,2.153,.486,.334,.002),
 iron: finish(6,0x465052,1.8,.597,.462,.0034),
 foundry: finish(7,0x673e2e,.945,.74,.51,.0062),
 grate: finish(4,0x474747,1.45,.481,.578,.0015),
 flywheel: finish(10,0x88372a,2,.442,.36,.002),
 steel: finish(4,0xa3a9aa,2.83,.285,.932,.00083),
 brass: finish(7,0xc79950,.915,.319,.87,.0013),
 copper: finish(7,0x9a5540,1.116,.328,.77,.00145),
 bronze: finish(7,0x8c7141,1.12,.408,.69,.0015),
 ivory: finish(6,0xe1dacc,2,.39,.059,.0007),
 warn: finish(5,0xd68a28,1.4,.544,.193,.0019),
 timber: finish(8,0x76523b,1.37,.692,0,.0041),
 paint: finish(8,0x385b5b,1.26,.682,0,.004),
 soffit: finish(11,0x908575,2.7,.722,0,.009),
 floor: finish(9,0x816e59,4.5,.66,0,.005),
 pitch: finish(9,0x363837,2.25,.75,0,.002),
 chalk: finish(11,0xd9c9ab,1.84,.75,0,.0015),
 cork: finish(6,0x614739,1,.64,0,.003),
 rubber: finish(6,0x252626,1.28,.667,0,.001),
 soot: finish(4,0x131a1c,1.66,.617,.091,.001),
 alabaster: finish(6,0xe5e2d0,1,.411,0,.001),
 globe: finish(6,0xffda96,1,.213,.0,.0004),
 glass: finish(6,0xc3d4cb,3.4,.159,.02,.0003),
 mire: finish(3,0x5d5c47,2.14,.689,0,.0078),
 water: finish(9,0x0a2627,3.84,.152,.0,.011),
 teak: finish(8,0x835236,.92,.419,0,.0023),
 paper: finish(6,0xc3af8b,1.1,.89,0,.001),
 chart: finish(-1,0xffffff,1,.728,0,.001),
 lamp: finish(6,0xe58439,.38,.36,.0,.0006),
 cladding: finish(10,0x436362,1.58,.413,.314,.004),
 sea: finish(3,0x568684,2.16,.64,0,.0056),
 rail: finish(5,0x825728,1.24,.46,.447,.0029),
 tar: finish(6,0x1c1b18,2.13,.482,0,.001),
 zinc: finish(7,0x626668,1.97,.409,.667,.0024),
 verdigris: finish(3,0x41706b,1.87,.54,.34,.0042),
 enamel: finish(6,0x112528,1.65,.26,.028,.00042),
 rust: finish(7,0xa45927,.543,.737,.258,.0035),
 jet: finish(9,0x95afaa,.412,.103,0,.002),
 spray: finish(9,0xdbdedb,.412,.132,0,.002),
 faience: finish(-1,0xddd9d0,.1825,.224,0,.0),
 letterpress: finish(-1,0xb2a67b,.556,.71,0,.0),
 betula: finish(6,0xb5ad9c,.79,.744,0,.0038),
 canvas: finish(6,0xafa386,.317,.768,.0,.00217),
 drill: finish(6,0x486375,.317,.693,.0,.0016),
 porcelain: finish(-1,0xf5e7cd,1,.423,.021,.0009),
 enamelWay: finish(9,0xd2bf90,2.25,.662,0,.0012),
 bract: finish(-1,0xffd1a4,1,.351,0,.0001),
 potting: finish(6,0x554633,.924,.833,.0,.007),
 ringSkin: finish(-1,0xffffff,1,.477,.0,.00026),
 tuft: finish(-1,0xf1debf,1,.869,.0,.0),
 twill: finish(6,0x364f60,.219,.83,.0,.003),
 rack: finish(4,0x36504a,1,.539,.136,.001),
 braid: finish(6,0xbfaa7a,1,.667,.0,.0011),
 belting: finish(6,0x55301c,1,.45,.0,.0018),
}
export const surfaces=samples
export function colour(mat, pigment) {
 return {id:mat.id,repeat:mat.repeat,colour:pigment}
}
export function tone(mat,value) {
 const c=mat.colour
 const part=s=>Math.min(255,Math.max(0,Math.round(((c>>s)&255)*value)))
 return colour(mat,(part(16)<<16)|(part(8)<<8)|part(0))
}
export const pigmentsGL = () => {
 const values=samples.map(v=>'vec4('+[v.layer,v.rough,v.metal,v.relief].map(a=>a.toFixed(6)).join(',')+')')
 return 'const vec4 inks['+samples.length+']=vec4[]('+values.join(',')+');\n'
}
