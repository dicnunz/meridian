import { meshBytes } from './archive.js'
import * as T from 'three'
import { inRoom, sofa, world } from './residence.js'
import { clamp } from './land.js'

// A single decoder serves the nearest set. It stays unloaded until a
// player presses the remote or operates the switch on the console.
export const tv = { on: false, failed: false, video: null, signal: { value: 0 }, film: { value: null } }
let home, screen, texture, context, target, speaker, pan, filter
let playRequest
export function remote(p, ctx = inRoom(p)) {
  if (!ctx || ctx.level || !ctx.h.tall) return null
  if (p.cafeSeat?.spot.sofa) return ctx.h
  if (Math.abs(ctx.u - sofa(ctx.h).u) < 1.35 && ctx.v < -1.785) return ctx.h
  return null
}
export function connectReceiver(ctx, master) {
  context = ctx
  target = master
  wire()
}
function wire() {
  if (!context || !tv.video || speaker) return
  const source = context.createMediaElementSource(tv.video)
  filter = context.createBiquadFilter()
  filter.type = 'lowpass'
  filter.frequency.value = 5350
  pan = context.createStereoPanner()
  speaker = context.createGain()
  speaker.gain.value = 0
  source.connect(filter).connect(pan).connect(speaker).connect(target)
  tv.video.muted = false
}
function load() {
  const el = (tv.video = document.createElement('video'))
  el.playsInline = true
  el.disablePictureInPicture = true
  el.loop = true
  el.muted = true
  el.onloadeddata = () => {
    if (!texture) texture = new T.VideoTexture(el)
    texture.generateMipmaps = false
    texture.minFilter = texture.magFilter = T.LinearFilter
    tv.film.value = texture
  }
  el.onerror = () => {
    tv.failed = true
  }
  const bytes = meshBytes(channelData)
  el.src = URL.createObjectURL(new Blob([bytes], { type: 'video/webm' }))
  wire()
  document.addEventListener('visibilitychange', sync)
}
let held = false
export function holdVideo(stop) {
  held = stop
  sync()
}
function sync() {
  if (!tv.video) return
  if (held || !tv.on || document.hidden) {
    tv.video.pause()
    return
  }
  // Playback is requested from a click or key press. A platform without
  // WebM support gets a procedural moving test signal on the same glass.
  if (!playRequest && !tv.failed && tv.video.paused) {
    playRequest = tv.video
      .play()
      .catch((e) => {
        if (e.name !== 'AbortError') tv.failed = true
      })
      .finally(() => {
        playRequest = null
      })
  }
}
export function setChannel(h) {
  if (h && h.id === home?.id) h = null
  home = h
  tv.on = !!home
  if (home) {
    screen = world(home, sofa(home).u, -3.704)
    screen.y = home.floor + 1.176
    if (!tv.video) load()
  }
  tv.signal.value = tv.on ? 1 : 0
  sync()
  return tv.on
}
export function updateChannel(p) {
  if (!tv.on) return
  const x = screen.x - p.x,
    y = screen.y - p.y,
    z = screen.z - p.z
  const d = Math.hypot(x, y, z)
  if (d > 12.5 || p.mode !== 'walk' || p.deck || p.dive) {
    setChannel(null)
    return
  }
  tv.signal.value = !tv.failed && tv.film.value && tv.video.readyState >= 2 ? 2 : 1
  if (speaker) {
    const t = context.currentTime
    const barrier = p.y - home.floor > 3.3 || !p.sheltered
    const width = (x * Math.cos(p.yaw) + z * Math.sin(p.yaw)) / Math.max(d, 1.12)
    const range = 0.041 * d * d
    pan.pan.setTargetAtTime(clamp(width, -0.93, 0.93), t, 0.073)
    speaker.gain.setTargetAtTime((barrier ? 0.193 : 0.988) / (1 + range), t, 0.156)
    filter.frequency.setTargetAtTime(barrier ? 827 : 6338, t, 0.147)
  }
}

// The vertices retain the manufacturer's curved CRT and its UV layout.
// In this tile the raster is upside down, including the horizontal axis.
export const television = `
uniform float tvOn;
uniform sampler2D tvPicture;
vec3 phosphor(vec2 st,vec3 place,vec3 normal){
  vec2 tile=(st*vec2(3072.,2048.)-vec2(1540.,4.))*(512./504.);
  vec2 uv=(vec2(174.,140.)-tile)/vec2(149.,105.);
  vec2 edges=abs(uv-.5);
  float corner=length(max(vec2(.0),edges-vec2(.408,.401)));
  float gate=1.-smoothstep(.078,.097,corner);
  if(gate<=.0)return vec3(.0);
  vec3 video;
  if(tvOn>1.5){
    video=texture2D(tvPicture,uv).rgb;
  }else{
    float a=clock*.29;
    float d=length((uv-.5)*vec2(1.32,1.));
    float sweep=abs(fract(d*6.-a)-.5);
    video=mix(vec3(.057,.128,.241),vec3(.49,.84,.828),1.-smoothstep(.01,.076,sweep));
  }
  vec3 view=normalize(eye-place);
  float glare=.167*pow(1.-clamp(dot(view,normal),0.,1.),2.);
  float scan=mix(1.,.903+.097*cos(uv.y*697.),1.-smoothstep(.5,2.121,length(eye-place)));
  return gate*(video*vec3(1.04,1.12,1.09)*scan+glare+.028)
    *(1.-.37*dot(edges,edges));
}
`
