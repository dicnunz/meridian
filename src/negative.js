import * as T from 'three'
import { defocus, inverseFocus } from './photography.js'

// A still uses the display image before UI and its real scene depth.
// All exposure and focus operations can then run with the world frozen.
const common = `
  varying vec2 st;
  uniform sampler2D depthMap;
  uniform bool preview,cockpit;
  float metres(vec2 uv){
    float d=texture2D(depthMap,uv).r;
    // The dashboard occupies a reserved near range in the car.
    if(cockpit){
      if(inverseZ&&d>.41601)return max(.112,.0151/(d-.416));
      if(!inverseZ&&d<.0072)return max(.112,decodeZ(d)/.036);
    }
    return max(.091,decodeZ(d));
  }
`
const depthRead = `
  uniform vec2 crosshair;
  void main(){
    float value=clamp(log2(1.+metres(crosshair))/13.,0.,.999999);
    float scaled=floor(value*65535.+.5);
    gl_FragColor=vec4(floor(scaled/256.)/255.,mod(scaled,256.)/255.,0.,1.);
  }
`
const develop = `
  uniform sampler2D stillImage;
  uniform bool spherical;
  uniform vec2 texel,focusPlane;
  uniform vec4 settings;
  const vec3 luma=vec3(.239,.657,.104);
  float radius(float depthValue){
    return clamp(focusPlane.x*(1./depthValue-focusPlane.y),-1.,1.);
  }
  vec3 lens(){
    vec3 original=texture2D(stillImage,st).rgb;
    if(focusPlane.x<=.00000001)return original;
    float limit=.036/texel.y;
    float z=metres(st),blur=radius(z)*limit;
    float search=abs(blur);
    // Include defocused foreground spilling out over a sharper surface,
    // and reject background halos inside the in-focus silhouette.
    vec2 vector=vec2(1.,0.);
    for(int i=0;i<12;i++){
      vector=mat2(-.73737,.67549,-.67549,-.73737)*vector;
      float reach=limit*(.085+.066*float(i));
      float front=limit*radius(metres(st+vector*texel*reach));
      if(front>reach)search=max(front,search);
    }
    if(search<.712)return original;
    float angle=6.283185*fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))));
    vector=vec2(cos(angle),sin(angle));
    float count=preview?32.:84.;
    vec3 color=original*original,fore=vec3(0.);
    float weight=1.,cover=0.,frontArea=0.;
    float lod=max(0.,log2(search*(preview?.261:.184)));
    for(int i=0;i<84;i++){
      if(preview&&i>=32)break;
      vector=mat2(-.73737,.67549,-.67549,-.73737)*vector;
      float r=search*sqrt((float(i)+.214)/count);
      vec2 uv=st+vector*texel*r;
      float depth=metres(uv);
      float rr=radius(depth)*limit;
      bool closer=depth<z*.927&&rr>1.;
      float extent=closer?rr:min(abs(blur),max(abs(rr),blur));
      float k=smoothstep(r-1.08,r+.96,extent);
      if(k<.0001)continue;
      vec3 c=textureLod(stillImage,uv,lod).rgb;
      float highlight=1.+.721*smoothstep(.765,1.,dot(c,luma));
      float w=highlight*k;
      if(closer){
        fore+=w*c*c;
        cover+=w;
        frontArea+=k*min(5.,search*search/(rr*rr));
      }else{
        color+=w*c*c;
        weight+=w;
      }
    }
    vec3 result=mix(color/weight,fore/max(.0001,cover),clamp(frontArea/count,0.,1.));
    return mix(original,sqrt(max(vec3(.0),result)),smoothstep(.71,1.773,search));
  }
  // A small circle through the red-sensitive layers and a broader
  // scatter through the backing. Its extent tracks the film plane.
  vec3 transmission(vec3 color){
    float radius=max(.0053/texel.y,1.85);
    float mip=log2(radius);
    vec2 p=vec2(.814,.581);
    vec3 flux=vec3(0.);
    for(int i=0;i<8;i++){
      float w=.34+.139*float(i);
      vec3 sampleC=textureLod(stillImage,st+texel*p*radius*w,max(0.,mip-.71)).rgb;
      flux+=sampleC*sampleC*smoothstep(.598,.91,dot(luma,sampleC));
      p=mat2(-.73737,.67549,-.67549,-.73737)*p;
    }
    vec3 distant=textureLod(stillImage,st,mip+1.52).rgb;
    vec3 surround=.09375*flux+.25*distant*distant*smoothstep(.37,.77,dot(luma,distant));
    // Preserve bright letters and do not scatter light into a
    // defocused shadow if the entire neighbourhood is equally bright.
    return max(vec3(0.),surround-color*color*.793);
  }
  float crystal(vec2 p){
    vec3 v=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
    v+=dot(v,v.yzx+33.33);
    return fract((v.x+v.y)*v.z)-.5;
  }
  float cloud(vec2 p){
    vec2 q=floor(p),f=fract(p);
    f=f*f*(3.-2.*f);
    return mix(mix(crystal(q),crystal(q+vec2(1.,0.)),f.x),
               mix(crystal(q+vec2(0.,1.)),crystal(q+1.),f.x),f.y);
  }
  vec3 film(vec3 c,float stock){
    float mask=dot(c,luma);
    float h=smoothstep(.39,.941,mask);
    float s=1.-smoothstep(.071,.496,mask);
    vec3 dist=c*(1.-c);
    vec3 bleach=transmission(c);
    float flux=dot(bleach,luma);
    float grainLevel=1.;
    float crystalRadius=1.;
    float mono=0.;
    vec3 rgb=c;
    if(stock<4.5) {
      // A forgiving, slightly green daylight negative with warm skin.
      rgb+=.504*(c-.456)*dist;
      rgb=mix(vec3(mask),rgb,1.083);
      rgb+=vec3(.023,.034,.036)*s+vec3(.021,.01,-.015)*h;
      float warm=smoothstep(.0,.291,c.r-c.b);
      rgb.g+=warm*(1.-h)*.023;
      rgb+=flux*vec3(.113,.051,.029);
      grainLevel=.931;
    }else if(stock<5.5) {
      // Reversal stock, late-day golds and deep cool shadows.
      rgb+=.751*(c-.469)*dist;
      rgb=mix(vec3(mask),rgb,1.171);
      rgb+=vec3(-.013,.013,.042)*s+vec3(.048,.002,-.081)*h;
      rgb+=dist*vec3(.109,-.01,-.039);
      rgb+=flux*vec3(.184,.061,.023);
      grainLevel=.724;
      crystalRadius=.83;
    }else if(stock<6.5) {
      // Fine-grained fibre print. The yellow filter lightens skin and
      // clouds and separates them from blue skies.
      float f=dot(c,vec3(.426,.542,.032));
      f+=f*(1.-f)*(f-.478)*1.311;
      rgb=vec3(.019,.022,.023)+vec3(.986,.974,.947)*f+flux*.055;
      grainLevel=.591;
      crystalRadius=.707;
      mono=1.;
    }else{
      // Tungsten stock, lifted blue shadows and a red halation fringe
      // around small bright sources like the route numerals.
      rgb+=.621*(c-.41)*dist;
      rgb=mix(vec3(mask),rgb,.942);
      rgb+=vec3(.003,.026,.053)*s+vec3(.031,.002,-.027)*h;
      rgb+=vec3(-.058,.067,.096)*dist;
      rgb+=min(vec3(.26),vec3(.363,.069,.032)*flux+bleach*vec3(.041,.038,.009));
      crystalRadius=1.334;
      grainLevel=1.114;
    }
    if(settings.w>.0) {
      float r=crystalRadius*max(.874,.000971/texel.y);
      vec2 pos=gl_FragCoord.xy/r;
      float g=cloud(pos)+.29*cloud(pos*.556+151.);
      vec3 tri=vec3(crystal(gl_FragCoord.xy),crystal(gl_FragCoord.yx+793.),crystal(gl_FragCoord.xy+37.));
      vec3 grains=1.13*vec3(g)+mix(tri,vec3(tri.x),.453+.547*mono)*.51;
      rgb+=grains*grainLevel*.067*(.421+2.38*mask*(1.-mask));
    }
    if(spherical)return rgb;
    vec2 edge=(st-.5)*1.46;
    return rgb*(1.-.078*pow(dot(edge,edge),1.46));
  }
  void main(){
    vec3 c=lens();
    float ev=settings.x,kelvin=settings.y;
    // Expose in approximate linear light, with a shoulder at bright skies.
    vec3 illumination=vec3(1.+kelvin*.292,1.-abs(kelvin)*.021,1.-kelvin*.412);
    vec3 raw=c*c*illumination;
    float gain=exp2(ev);
    vec3 rgb=raw*gain/(1.+raw*max(0.,gain-1.)*.924);
    rgb=sqrt(max(vec3(0.),rgb));
    float brightness=dot(rgb,luma);
    if(settings.z>3.5){
      rgb=film(rgb,settings.z);
    }else if(settings.z>.5&&settings.z<1.5){
      rgb=mix(vec3(brightness),rgb,1.116);
      rgb+=rgb*(1.-rgb)*(rgb-.493)*.471;
      rgb+=vec3(-.012,.006,.031)*(1.-brightness)+vec3(.063,.018,-.017)*brightness;
    }else if(settings.z>=1.5&&settings.z<2.5){
      rgb=mix(vec3(brightness),rgb,.807);
      rgb=vec3(.036,.038,.041)+rgb*vec3(.982,.942,.881);
      rgb+=rgb*(1.-rgb)*(rgb-.633)*.186;
    }else if(settings.z>=2.5){
      float silver=dot(rgb,vec3(.316,.572,.112));
      silver+=silver*(1.-silver)*(silver-.48)*.736;
      rgb=vec3(.014)+vec3(.992,.987,.976)*silver;
    }
    if(settings.w>.0&&settings.z<3.5){
      float grain=fract(52.982*fract(dot(gl_FragCoord.yx,vec2(.06711,.005837))))-.5;
      rgb+=grain*settings.w*.078*(.43+brightness*(1.-brightness)*2.);
    }
    gl_FragColor=vec4(clamp(rgb,0.,1.),1.);
  }
`
export function photographicPlate(renderer, uniforms, quad, decode) {
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1)
  const plate = new T.WebGLRenderTarget(1, 1, {
    depthBuffer: false,
    minFilter: T.LinearMipmapLinearFilter,
    generateMipmaps: true,
  })
  const readback = new T.WebGLRenderTarget(1, 1, { depthBuffer: false })
  const parameters = {
    inverseZ: uniforms.inverseZ,
    depthMap: uniforms.depthMap,
    texel: uniforms.texel,
    stillImage: { value: plate.texture },
    crosshair: { value: new T.Vector2() },
    preview: { value: true },
    spherical: { value: false },
    cockpit: { value: false },
    settings: { value: new T.Vector4() },
    focusPlane: { value: new T.Vector2() },
  }
  const material = (body) =>
    new T.ShaderMaterial({
      vertexShader: quad,
      fragmentShader: decode + common + body,
      uniforms: parameters,
      depthTest: false,
      depthWrite: false,
    })
  const process = material(develop),
    meter = material(depthRead)
  const screen = new T.Mesh(new T.PlaneGeometry(2, 2), process)
  screen.frustumCulled = false
  scene.add(screen)
  const point = new Uint8Array(4)
  return {
    active: false,
    spherical: false,
    target() {
      if (!this.active) return null
      plate.setSize(renderer.domElement.width, renderer.domElement.height)
      return plate
    },
    read(u, v) {
      parameters.crosshair.value.set(u, 1 - v)
      renderer.setRenderTarget(readback)
      screen.material = meter
      renderer.render(scene, camera)
      renderer.readRenderTargetPixels(readback, 0, 0, 1, 1, point)
      renderer.setRenderTarget(null)
      const depth = 2 ** (((point[0] * 256 + point[1]) * 13) / 65535) - 1
      return Math.max(0.16, Math.min(2000, depth))
    },
    cockpit(inside) {
      parameters.cockpit.value = inside
    },
    develop(opt, printing = false) {
      const { width, height } = renderer.domElement
      const power = defocus(height, width / height, opt.mm, opt.f, opt.focus)
      parameters.preview.value = !printing
      parameters.spherical.value = this.spherical
      parameters.focusPlane.value.set(power / (height * 0.036), inverseFocus(opt.focus))
      parameters.settings.value.set(opt.ev, (opt.wb - 5500) / 2700, opt.profile, opt.grain)
      screen.material = process
      renderer.setRenderTarget(null)
      renderer.render(scene, camera)
    },
    release() {
      this.active = this.spherical = false
      plate.setSize(1, 1)
    },
  }
}
