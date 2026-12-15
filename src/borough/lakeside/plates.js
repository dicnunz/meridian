// Plate measurements in pixels, from the upper left of the press sheet.
// Shared between the browser material, the sign shop and the ticket desk.
const grid = (n, x, y, w, h, across) =>
  Array.from({ length: n }, (_, j) => [x + (j % across) * w, y + Math.floor(j / across) * h, w, h])
export const faceplates = [
  ...grid(8, 0, 0, 768, 160, 2),
  ...grid(8, 0, 640, 640, 96, 2),
  ...grid(4, 1536, 0, 256, 256, 2),
  [1536, 512, 512, 128],
  [1280, 640, 768, 384],
  ...grid(4, 0, 1024, 384, 576, 4),
  [1536, 1024, 512, 576],
  [0, 1600, 448, 448],
  ...grid(4, 448, 1600, 224, 224, 2),
  ...grid(8, 896, 1600, 144, 88, 8),
  ...grid(10, 897, 1688, 115, 128, 10),
  ...grid(4, 896, 1816, 288, 112, 4),
  ...grid(4, 896, 1928, 288, 120, 4),
]
export const localPrint = [23, 58, 24, 59, 22, 60, 61, 25]
export const loopDots = [
  [663, 192],
  [592, 114],
  [430, 114],
  [233, 114],
  [104, 192],
  [207, 272],
  [407, 272],
  [577, 272],
]
function vector(p) {
  return 'vec' + p.length + '(' + p.map((x) => x.toFixed(1)).join(',') + ')'
}
export const plateShader = `
uniform sampler2D linePlates;
uniform sampler2D lithos;
const vec4 panels[${faceplates.length}]=vec4[](${faceplates.map(vector).join(',')});
const vec2 stops[8]=vec2[](${loopDots.map(vector).join(',')});
vec3 signPaint(vec2 uv,int id){
   vec4 rect=panels[id];
   vec2 p=rect.xy+vec2(2.41)+clamp(vec2(uv.x,1.-uv.y),0.,1.)*(rect.zw-vec2(4.82));
   return texture2D(linePlates,vec2(p.x,2048.-p.y)/2048.).rgb;
}
const int editions[8]=int[](${localPrint.join(',')});
vec3 localPrint(vec2 uv,int i){
    int k=editions[i];
    if(k<${faceplates.length})return signPaint(uv,k);
    vec2 p=(vec2(float(k-${faceplates.length})*384.,0.)+2.41+
       clamp(uv,0.,1.)*vec2(379.18,571.18))/vec2(1536.,576.);
    return texture2D(lithos,p).rgb;
}
vec3 moquette(vec2 uv){
   vec2 start=vec2(.0,.0),span=vec2(448./2048.);
   return textureGrad(linePlates,start+span*fract(uv),span*dFdx(uv),span*dFdy(uv)).rgb;
}
`
