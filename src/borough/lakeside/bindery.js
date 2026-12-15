import { CanvasTexture, RedFormat, BufferGeometry, Float32BufferAttribute, Vector3, Vector4 } from 'three'
import { mesh, uni, shader, U } from '../../render.js'
import { library, news } from '../../bell/market/library.js'
import { pageWidth } from './acting.js'
import { plateShader } from './plates.js'

// The actual bookshop extracts and newspaper articles fit a single
// red channel. Each jacket uses the matching artwork from Mariner Books.
export function typeset() {
  const c = document.createElement('canvas')
  const w = 320,
    h = 448
  c.width = w * 4
  c.height = h * 3
  const g = c.getContext('2d')
  g.fillStyle = '#fbfbfb'
  g.fillRect(0, 0, c.width, c.height)
  const articles = [...library, ...news.slice(0, 4)]
  for (let i = 0; i < articles.length; i++) {
    const v = articles[i],
      arc = i >= 8
    g.save()
    g.translate((i % 4) * w, Math.floor(i / 4) * h)
    const edge = 30
    const width = w - 2 * edge
    g.fillStyle = '#202020'
    const show = (text, y, font, w = width) => {
      g.textAlign = 'center'
      g.font = font
      g.fillText(text, 160, y, w)
    }
    show(
      arc ? 'T H E   D A I L Y   A R C' : 'M A R I N E R    •    B E L L W E T H E R',
      29,
      'bold 9px Arial',
    )
    g.fillRect(edge, 40, width, 1.4)
    show(v.title, 75, arc ? 'bold 30px serif' : 'bold 26px serif')
    show(v.author, 94, 'italic 14px serif')
    show(v.sub, 113, arc ? 'italic 12px serif' : '11px serif')
    g.fillRect(143, 127, 34, 1)
    let lines,
      size = 14
    function wrap() {
      lines = []
      g.font = size + 'px serif'
      for (let a of v.paragraphs) {
        for (let row of a.split('\n')) {
          let line = ''
          for (let u of row.split(' ')) {
            const next = line ? line + ' ' + u : u
            if (g.measureText(next).width > width && line) {
              lines.push(line)
              line = u
            } else line = next
          }
          lines.push(line)
        }
        lines.push('')
      }
    }
    do {
      wrap()
      if (lines.length * size * 1.17 < 274 || size < 9) break
      size -= 0.2
    } while (true)
    let y = 151
    g.textAlign = v.verse ? 'center' : 'left'
    for (let line of lines) {
      if (line) g.fillText(line, v.verse ? w * 0.5 : edge, y, width)
      y += size * (line ? 1.17 : 0.539)
    }
    g.fillRect(edge, 415, width, 1)
    show('—   ' + (i * 3 + 5) + '   —', 433, '11px serif')
    g.restore()
  }
  return c
}

const pages = `
  attribute float folio;
  varying vec2 ink;
  varying float printID;
  uniform vec4 binder;
  void main(){
    vec3 q=position;
    float tick=clock*3.725+binder.x;
    if(binder.w>.5){
       // Fluctuation at the two free corners of the evening paper.
       float outer=smoothstep(.53,1.,abs(q.x));
       q.z+=outer*smoothstep(.36,.73,abs(q.y+.157))*(.023*sin(tick*.611+q.x*2.13)+.023*q.y*sin(tick+q.y*1.42));
    }
    printID=folio;
    ink=uv;
    vec3 d=mat3(modelMatrix)*q;
    float a=(modelMatrix[3].x-eye.x)/R;
    vec2 xy=mat2(cos(a),sin(a),-sin(a),cos(a))*d.xy;
    vPos=bend(modelMatrix[3].xyz)+vec3(xy,d.z);
    gl_Position=projectionMatrix*viewMatrix*vec4(vPos,1.);
    if(casting){gl_Position=vec4(shadowLoc(vPos),1.);depth=1.;return;}
    depth=gl_Position.w+1.;
    placeDepth();
  }`
const print =
  plateShader +
  `
  uniform sampler2D letterpress,readCopy;
  uniform vec4 binder;
  varying vec2 ink;
  varying float printID;
  vec3 inkAt(vec2 p,vec4 r){
     vec2 q=(r.xy+3.+vec2(p.x,1.-p.y)*(r.zw-6.))/vec2(4096.,2048.);
     return texture(letterpress,vec2(q.x,1.-q.y)).rgb;
  }
  void main(){
     float number=floor(printID+.5);
     vec3 paper=vec3(.949,.883,.731);
     vec3 c=paper;
     float tile=binder.x;
     float fold=1.;
     vec2 p=ink;
     vec4 art=vec4(3072.+256.*mod(tile,4.),640.+384.*floor(tile*.25),256.,384.);
     if(number==1.){
        c=inkAt(p,art);
        c*=1.-.28*exp(-116.*abs(p.x-.045));
        fold=.794+.221*smoothstep(.0,.031,p.x);
     }else if(number==2.){
        c=mix(vec3(.061,.136,.168),inkAt(vec2(.16,.05)+p*.042,art),.316);
        vec2 corner=abs(p-.5);
        float inset=max(corner.x-.443,(corner.y-.467)*1.51);
        vec2 oval=(p-vec2(.5,.686))*vec2(1.,1.551);
        float line=min(abs(inset),min(abs(length(oval)-.132),abs(length(oval-vec2(-.053,.012))-.084)));
        c=mix(c,vec3(.823,.536,.164),1.-smoothstep(.002,.004+min(.019,fwidth(line)),line));
        vec2 a=abs(p-vec2(.5,.174));
        float dash=max(a.x-.178,a.y-.004);
        c=mix(c,vec3(.838,.638,.312),1.-smoothstep(.0,.006,dash));
     }else if(number==3.||number==10.){
        if(number==10.)tile=8.+mod(tile+1.,4.);
        float leaf=mod(tile,4.);
        float row=floor(tile*.25);
        vec2 q=(vec2(leaf,row)*vec2(320.,448.)+3.+vec2(p.x,1.-p.y)*vec2(314.,442.))/vec2(1280.,1344.);
        float shade=texture(readCopy,vec2(q.x,1.-q.y)).r;
        c=mix(vec3(.071,.049,.028),paper,smoothstep(.184,.985,shade));
        fold=.68+.32*smoothstep(.0,.24,min(p.x,1.-p.x)*.991);
     }else if(number==4.){
       vec2 q=(p-vec2(.141,.16))/vec2(.718,.717);
       vec3 cover=inkAt(q,art);
       if(min(q.x,q.y)>.0&&max(q.x,q.y)<1.)c*=.207+.814*vec3(dot(cover,vec3(.299,.587,.114)));
       fold=1.-.496*smoothstep(.729,1.,p.x);
     }else if(number==5.){
       c=vec3(.172,.11,.068)*(.742+.27*abs(sin(21.*p.x)));
       if(p.y>.8&&p.y<.832)c*=3.72;
     }else if(number==6.){
       float f=sin(92.*p.y);
       c=paper*(.87+.13*f);
     }else if(number==7.){
       c=inkAt(p,vec4(3072.,0.,512.,640.));
     }else if(number==8.){
       c=localPrint(p,int(mod(binder.y,8.)));
     }else if(number==9.)c=vec3(.697,.115,.051);
     c*=fold;
     vec3 N=normalize(cross(dFdx(vPos),dFdy(vPos)));
     float up=clamp(N.y,-.4,1.);
     float lum=.372+.169*up+.464*day;
     vec3 light=c*vec3(1.,.934,.842)*lum+c*vec3(1.09,.83,.42)*(.121+.214*(1.-day));
     finish(atmos(light,vPos),1.);
  }`
function openVolume(newspaper) {
  // Local X joins the two hands. The reader faces +Z. One object
  // carries the two signatures, page block, cloth binding and ribbon.
  const pos = [],
    uv = [],
    folio = [],
    index = []
  function sheet(id, cols, rows, fn, mirror = false) {
    for (let j = 0; j <= rows; j++)
      for (let i = 0; i <= cols; i++) {
        const u = i / cols,
          v = j / rows
        const k = folio.length
        pos.push(...fn(u, v))
        uv.push(mirror ? 1 - u : u, v)
        folio.push(id)
        if (i && j) index.push(k - 1, k, k - cols - 1, k - 1, k - cols - 1, k - cols - 2)
      }
  }
  const { sin, cos, PI } = Math
  for (let s of [-1, 1]) {
    if (newspaper) {
      for (let i = 0; i < 3; i++)
        sheet(
          i === 1 ? 0 : i === 2 ? (s === 1 ? 7 : 8) : s === 1 ? 3 : 10,
          17,
          7,
          (u, v) => [
            s * u * (1.196 - 0.017 * i),
            (v - 0.5) * 1.688 + 0.018 * sin(2.3 * u) * s + 0.014 * i,
            0.269 -
              0.279 * u +
              0.071 * sin(3.14159 * u) +
              0.037 * sin(v * PI) +
              0.086 * u * v * s +
              0.014 * i,
          ],
          i === 2 ? s < 0 : s > 0,
        )
    } else {
      const inner = (u, v) => [
        s * u * 1.055,
        1.594 * (v - 0.5),
        0.263 - 0.338 * u - 0.061 * sin(u * PI) + 0.011 * sin(v * PI),
      ]
      const outer = (u, v) => [s * u * 1.055, 1.594 * (v - 0.5), 0.379 - 0.341 * u]
      sheet(s < 0 ? 3 : 4, 15, 5, inner, s > 0)
      sheet(s > 0 ? 1 : 2, 9, 1, outer, s < 0)
      for (let v of [0, 1]) {
        sheet(6, 15, 1, (u, t) => {
          const a = inner(u, v),
            b = outer(u, v)
          return [a[0], a[1], a[2] + t * (b[2] - a[2])]
        })
      }
      sheet(6, 5, 1, (u, t) => [s * 1.055, 1.594 * (u - 0.5), -0.073 + t * 0.114])
    }
  }
  if (!newspaper) {
    sheet(5, 13, 1, (u, t) => [0.086 * cos(PI * u), 1.598 * (t - 0.5), 0.36 + 0.083 * sin(PI * u)])
    sheet(9, 1, 4, (u, t) => [-0.424 + 0.079 * u - 0.013 * sin(t * 3.1), -0.927 + t * 0.25, 0.038])
  }
  const g = new BufferGeometry()
  g.setAttribute('position', new Float32BufferAttribute(pos, 3))
  g.setAttribute('uv', new Float32BufferAttribute(uv, 2))
  g.setAttribute('folio', new Float32BufferAttribute(folio, 1))
  g.setIndex(index)
  return g
}
const paperSize = new Vector3()
export function readingRack() {
  const atlas = new CanvasTexture(typeset())
  atlas.format = RedFormat
  atlas.anisotropy = 2
  uni('readCopy', atlas)
  // Only a single car is close enough to resolve the type. Keep a
  // pair of matching copies for cars carrying two people with books.
  const bind = new Vector4()
  uni('binder', bind)
  const stock = [openVolume(false), openVolume(true)]
  const mat = shader(pages, print, { mask: 'void main(){gl_FragColor=vec4(1.);}' })
  const pile = []
  let n = 0
  function offer(ob, d) {
    const fold = Number(d.task === 'fold')
    const sheet = ob.userData.paper
    if (!pile[n]) {
      const obj = mesh(stock[fold], mat, 1)
      obj.layers.enable(1)
      obj.matrixAutoUpdate = false
      obj.userData.kind = 'book'
      obj.userData.rigidRadius = 0.418
      obj.userData.key = bind.clone()
      obj.onBeforeRender = (r, s, c, g, m) => {
        U.binder.value = obj.userData.key
        m.uniformsNeedUpdate = true
      }
      pile.push(obj)
    }
    const book = pile[n++]
    book.geometry = stock[fold]
    book.userData.key.set(fold ? 8 + (d.car % 4) : d.car % 8, (d.car * 3 + 4) % 8, d.face, fold)
    book.visible = true
    const w = pageWidth(fold)
    book.matrix.compose(ob.position, ob.quaternion, ob.scale).multiply(sheet).scale(paperSize.setScalar(w))
    book.matrixWorldNeedsUpdate = true
    book.position.setFromMatrixPosition(book.matrix)
  }
  return {
    offer,
    reset() {
      while (n > 0) pile[--n].visible = false
    },
  }
}
