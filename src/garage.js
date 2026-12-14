import * as T from 'three'
import { chassis, accelerate } from './powertrain.js'
import { makeAuto, autoColours } from './vehicles.js'
const $ = (id) => document.getElementById(id)
export const models = [
  'Saloon',
  'Pickup',
  'Touring wagon',
  'Hatchback',
  'SUV',
  'Coupé',
  'Town car',
  'Fastback',
]
const paints = [
  'Canyon red',
  'Alabaster',
  'Glacier',
  'Harbour blue',
  'Black pine',
  'Limestone',
  'Honey gold',
  'Midnight blue',
  'Graphite',
  'Smoked silver',
  'Cypress',
  'Obsidian',
  'Platinum',
  'Burgundy',
  'Copper',
  'Pearl white',
]

// The studio draws only in response to changes. It uses the road models at
// their highest detail level, lit by a ring of large studio lights.
function studio(canvas) {
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
    preserveDrawingBuffer: true,
  })
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(19, 2, 0.1, 100)
  const colour = new T.Vector3()
  const shader = {
    side: T.DoubleSide,
    uniforms: { paint: { value: colour } },
    vertexShader: `
    attribute vec4 tint;
    varying vec4 vc;
    varying vec3 p,n;
    varying vec2 st;
    void main(){
      st=uv;
      vc=tint;
      p=position;
      n=normal;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`,
    fragmentShader: `
    uniform vec3 paint;
    varying vec4 vc;
    varying vec3 p,n;
    varying vec2 st;
    float softbox(vec3 q,vec3 at,float width,float height,float blur){
      vec3 unit=normalize(at);
      if(dot(unit,q)<=.02)return 0.;
      vec3 u=normalize(cross(unit,vec3(.0,1.,.0)));
      vec3 v=cross(unit,u);
      vec2 pos=abs(vec2(dot(q,u),dot(q,v))/max(.02,dot(unit,q)));
      vec2 panel=1.-smoothstep(vec2(width,height)-blur,vec2(width,height)+blur,pos);
      return panel.x*panel.y;
    }
    void main(){
      float id=floor(vc.a+.5);
      vec3 view=normalize(p-cameraPosition);
      vec3 norm=normalize(n);
      if(dot(view,norm)>.0)norm*=-1.;
      vec3 r=reflect(view,norm);
      float edge=pow(1.-clamp(-dot(norm,view),.0,1.),4.);
      vec3 key=normalize(vec3(-.52,.86,.49));
      vec3 warm=vec3(1.,.908,.773),cool=vec3(.753,.891,1.);
      float ao=smoothstep(.0,.65,p.y);
      vec3 c=vc.rgb;
      bool metal=id==53.||(id==55.&&c.r>.33);
      bool glass=id==51.;
      if(id==49.||id==50.)c*=paint;
      vec3 illumination=vec3(.65+.238*norm.y)+.50*warm*max(0.,dot(norm,key))+.28*cool*max(.0,-norm.x);
      c*=illumination;
      float blur=glass?.034:metal?.12:.06;
      float alpha=1.;
      if(id==50.||glass||metal){
        vec3 sky=mix(vec3(.072,.101,.129),vec3(.62,.699,.784),smoothstep(-.1,.89,r.y));
        sky+=.12*smoothstep(.24,.7,-r.y);
        sky+=warm*softbox(r,vec3(-1.,.62,.24),.91,.39,blur)*1.61;
        sky+=cool*softbox(r,vec3(.98,.54,.46),.83,.22,blur)*1.16;
        sky+=cool*softbox(r,vec3(.04,.172,-1.),1.35,.12,blur)*1.46;
        sky+=warm*softbox(r,vec3(-.26,.65,1.),.58,.29,blur)*.86;
        if(glass){alpha=.84;c*=vec3(.31,.43,.54);}
        float sheen=glass?.31+.4*edge:metal?.61+.27*edge:.12+.64*edge;
        c=mix(c,sky,sheen);
      }
      if(id==54.)c+=.26*cool;
      if(id==52.)c+=vec3(.21,.026,.018);
      if(id==56.){
        vec2 bd=smoothstep(.02,.07,min(st,1.-st));
        c=mix(vec3(.095,.118,.132),vec3(.71,.719,.659),bd.x*bd.y);
        if(abs(st.y-.5)<.228&&abs(st.x-.5)<.33&&fract(8.*st.x)>.32)c*=.28;
      }
      c*=.51+.49*ao;
      c*=1.-.12*smoothstep(.68,1.07,abs(norm.x))*(1.-ao);
      c=min(c,vec3(.767)+.265*(1.-exp(-3.72*max(c-.767,vec3(.0)))));
      gl_FragColor=vec4(c,alpha);
    }`,
  }
  const paint = new T.ShaderMaterial(shader)
  const glass = new T.ShaderMaterial({ ...shader, transparent: true, depthWrite: false })
  const shadow = new T.Mesh(
    new T.PlaneGeometry(6, 9),
    new T.ShaderMaterial({
      vertexShader: `varying vec2 pt;void main(){pt=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `
      varying vec2 pt;
      void main(){
        vec2 edge=abs(pt);
        float radius=length(max(vec2(.0),edge-vec2(.74,1.75)));
        float shade=.94-.21*smoothstep(.0,.384,radius)-.32*smoothstep(.0,.79,radius)-.41*smoothstep(.05,1.97,radius);
        gl_FragColor=vec4(.007,.016,.024,shade);
      }`,
      transparent: true,
      depthWrite: false,
    }),
  )
  shadow.rotation.x = -Math.PI / 2
  shadow.position.y = -0.018
  shadow.renderOrder = -1
  scene.add(shadow)
  let active = -1,
    body,
    panes
  return (model, index, yaw, pitch) => {
    if (active !== model) {
      if (body) {
        scene.remove(body, panes)
        body.geometry.dispose()
        panes.geometry.dispose()
      }
      const auto = makeAuto(model, 2)
      active = model
      body = new T.Mesh(auto.body, paint)
      panes = new T.Mesh(auto.windows, glass)
      scene.add(body, panes)
    }
    const c = autoColours[index]
    colour.set((c >> 16) / 255, ((c >> 8) & 255) / 255, (c & 255) / 255)
    const target = 0.713
    const d = 9.15
    camera.position.set(
      Math.sin(yaw) * d * Math.cos(pitch),
      d * Math.sin(pitch) + target,
      Math.cos(yaw) * d * Math.cos(pitch),
    )
    camera.lookAt(0, target, 0)
    renderer.render(scene, camera)
  }
}

export function garage(p, drive) {
  const model = $('model'),
    paint = $('paint'),
    canvas = $('turntable')
  const menu = $('menu')
  for (const [i, label] of models.entries()) model.add(new Option(label, i))
  const chips = paints.map((name, i) => {
    paint.add(new Option(name, i))
    const button = document.createElement('button')
    button.setAttribute('aria-label', name)
    button.title = name
    button.style.setProperty('--chip', '#' + autoColours[i].toString(16).padStart(6, '0'))
    button.onclick = () => {
      paint.selectedIndex = i
      refresh()
    }
    $('colours').append(button)
    return button
  })
  let render,
    yaw,
    pitch,
    frame = 0,
    drag = null
  function draw() {
    if (frame) return
    frame = requestAnimationFrame(() => {
      frame = 0
      if (!menu.open || $('garage').hidden) return
      if (!render) {
        try {
          render = studio(canvas)
        } catch {
          // The selector also works when the browser cannot allocate a
          // second graphics context, for instance on older tablets.
          render = () => {}
          $('rotateHint').textContent = 'Preview unavailable'
        }
      }
      render(model.selectedIndex, paint.selectedIndex, yaw, pitch)
    })
  }
  function rotate(x, y) {
    yaw += x
    pitch = Math.min(0.722, Math.max(0.058, pitch + y))
    draw()
  }
  function refresh() {
    // Specs come from the same integrator as a level, dry road.
    const car = { v: 0, model: model.selectedIndex }
    let elapsed = 0
    while (car.v * 3.6 < 100 && elapsed < 12) {
      car.v = accelerate(car, 1, true, false, 0, 1 / 120)
      elapsed += 1 / 120
    }
    $('launchTime').textContent = elapsed.toFixed(1) + ' s'
    $('topSpeed').textContent = Math.round(chassis[car.model][0] * 3.6) + ' km/h'
    $('fleetNumber').textContent = '0' + (model.selectedIndex + 1) + '  /  08'
    for (const [i, chip] of chips.entries())
      chip.setAttribute('aria-pressed', String(i === paint.selectedIndex))
    draw()
  }
  canvas.onpointerdown = (e) => {
    if (drag) return
    canvas.setPointerCapture(e.pointerId)
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY }
  }
  canvas.onpointermove = (e) => {
    if (e.pointerId !== drag?.id) return
    const scale = 4.97 / Math.max(240, canvas.clientWidth)
    rotate((drag.x - e.clientX) * scale, (e.clientY - drag.y) * scale * 0.44)
    drag.x = e.clientX
    drag.y = e.clientY
  }
  canvas.onlostpointercapture = () => (drag = null)
  canvas.onkeydown = (e) => {
    const x = (e.key === 'ArrowLeft') - (e.key === 'ArrowRight')
    const y = (e.key === 'ArrowUp') - (e.key === 'ArrowDown')
    if (x || y) {
      e.preventDefault()
      rotate(x * 0.18, y * 0.06)
    }
  }
  $('garage').addEventListener('rotate', (e) => rotate(e.detail * 0.39, 0))
  model.onchange = paint.onchange = refresh
  $('chooseCar').onclick = () => {
    p.model = model.selectedIndex
    p.paint = paint.selectedIndex
    menu.close()
    drive(models[p.model] + ' · ' + paints[p.paint])
  }
  return () => {
    yaw = 1.005
    pitch = 0.239
    model.selectedIndex = p.model
    paint.selectedIndex = p.paint
    refresh()
    model.focus({ preventScroll: true })
  }
}
