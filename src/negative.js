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
    if(settings.z>.5&&settings.z<1.5){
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
    if(settings.w>.0){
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
      parameters.focusPlane.value.set(power / (height * 0.036), inverseFocus(opt.focus))
      parameters.settings.value.set(opt.ev, (opt.wb - 5500) / 2700, opt.profile, opt.grain)
      screen.material = process
      renderer.setRenderTarget(null)
      renderer.render(scene, camera)
    },
    release() {
      this.active = false
      plate.setSize(1, 1)
    },
  }
}
