"use strict"
const scenes = [
  {
    "t": 0,
    "place": "First light"
  },
  {
    "t": 5,
    "place": "Haven Ridge"
  },
  {
    "t": 10,
    "place": "Aurora Mill"
  },
  {
    "t": 15,
    "place": "High steel"
  },
  {
    "t": 20,
    "place": "Marigold Ring"
  },
  {
    "t": 25,
    "place": "Bellwether"
  },
  {
    "t": 30,
    "place": "Hollis 150"
  },
  {
    "t": 35,
    "place": "Palm Court"
  },
  {
    "t": 40,
    "place": "One Bell"
  },
  {
    "t": 45,
    "place": "The switch room"
  },
  {
    "t": 50,
    "place": "Glass Market"
  },
  {
    "t": 55,
    "place": "The lily pool"
  },
  {
    "t": 60,
    "place": "Kite"
  },
  {
    "t": 65,
    "place": "Dawn House"
  },
  {
    "t": 70,
    "place": "Peach Oaks"
  },
  {
    "t": 75,
    "place": "The midway"
  },
  {
    "t": 80,
    "place": "Flying Mares"
  },
  {
    "t": 85,
    "place": "Violet Comet"
  },
  {
    "t": 90,
    "place": "Sun Wheel"
  },
  {
    "t": 95,
    "place": "Basin Window"
  },
  {
    "t": 100,
    "place": "Victory Lawn"
  },
  {
    "t": 105,
    "place": "A sea of moons"
  },
  {
    "t": 110,
    "place": "The crossing"
  },
  {
    "t": 115,
    "place": "Mother and calf"
  },
  {
    "t": 120,
    "place": "After hours"
  }
]

const $ = id => document.getElementById(id)
const video = $('film')
const cover = $('curtain')
const strip = $('strip')
const back = $('back')
const more = $('more')
const slowMotion = matchMedia('(prefers-reduced-motion: reduce)')
const normalSource = $('download').href
const smallSource = $('small').href
let actualSource = normalSource
let current = -1
let requested = false
let pending = false
let lastPosition = 0
let localMovie = null
let localRetry = false
let playRequest = 0

function report(text, retry = false) {
  $('message').textContent = text
  $('notice').hidden = !text
  $('retry').hidden = !retry
}
function unveil() {
  cover.hidden = true
  video.controls = true
}
function play(time) {
  requested = true
  unveil()
  if (typeof time === 'number') {
    lastPosition = time
    video.currentTime = time
  }
  if (pending) return
  const id = ++playRequest
  const playback = video.play()
  if (playback) playback.catch(err => {
    if (pending || id !== playRequest || err.name === 'AbortError') return
    if (video.error) return recover()
    report('Press Play on the video to continue.',true)
  })
}
function replace(source, url, position) {
  playRequest++
  actualSource = source
  video.pause()
  video.src = url
  video.load()
  lastPosition = position
  if (requested) play(position)
}
// A browser can reject progressive playback if a server omits Range support.
// Retry the MP4 as a local blob, then fall back to the smaller complete film.
async function recover() {
  if (pending) return
  if (localRetry) {
    if (actualSource === normalSource) {
      localRetry = false
      report('Trying the smaller MP4…')
      replace(smallSource,smallSource,lastPosition)
    } else {
      unveil()
      report('Playback failed. Try the smaller download or open the MP4 directly.',true)
    }
    return
  }
  pending = true
  localRetry = true
  report('Loading a local copy for playback…')
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(),60000)
  try {
    const response = await fetch(actualSource,{signal:controller.signal,cache:'reload'})
    if (!response.ok || response.redirected) throw Error('Video unavailable')
    const bytes = await response.arrayBuffer()
    if (bytes.byteLength !== (actualSource === normalSource ? 23860513 : 11178062)
        || String.fromCharCode(...new Uint8Array(bytes,4,4)) !== 'ftyp') throw Error('Incomplete video')
    if (localMovie) URL.revokeObjectURL(localMovie)
    localMovie = URL.createObjectURL(new Blob([bytes], {type:'video/mp4'}))
    pending = false
    report('')
    replace(actualSource,localMovie,lastPosition)
  } catch {
    pending = false
    recover()
  } finally {
    clearTimeout(timer)
  }
}
function arrows() {
  back.disabled = strip.scrollLeft < 3
  more.disabled = strip.scrollWidth - strip.clientWidth - strip.scrollLeft < 3
}
function shiftStrip(amount) {
  strip.scrollBy({left:amount,behavior:slowMotion.matches ? 'auto' : 'smooth'})
}
function updateChapter() {
  if (!video.error && video.readyState >= 1) lastPosition = video.currentTime
  const index = Math.max(0, scenes.findLastIndex ? scenes.findLastIndex(s => s.t <= lastPosition)
    : scenes.filter(s => s.t <= lastPosition).length - 1)
  if (index === current) return
  if (current >= 0) buttons[current].removeAttribute('aria-current')
  current = index
  $('counter').textContent = String(current+1).padStart(2,'0')+' / '+scenes.length
  const item = buttons[current]
  item.setAttribute('aria-current','true')
  if (!strip.contains(document.activeElement) && !strip.matches(':hover')) {
    const x = item.getBoundingClientRect()
    const view = strip.getBoundingClientRect()
    if (x.right > view.right+1 || x.left < view.left-1) {
      shiftStrip(x.left-view.left-4)
    }
  }
}
function timestamp(s) {
  return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')
}
const buttons = scenes.map(({t,place},i) => {
  const li = document.createElement('li')
  const button = document.createElement('button')
  button.type = 'button'
  button.setAttribute('aria-label','Play '+place+' at '+timestamp(t))
  const thumb = document.createElement('span')
  thumb.className = 'thumb'
  const image = document.createElement('img')
  image.src = 'thumbs/scene-'+String(i+1).padStart(2,'0')+'.jpg'
  image.alt = ''
  image.loading = i < 5 ? 'eager' : 'lazy'
  image.width = 384
  image.height = 216
  const time = document.createElement('time')
  time.dateTime = 'PT'+t+'S'
  time.textContent = timestamp(t)
  thumb.append(image,time)
  const label = document.createElement('span')
  label.className = 'place'
  label.textContent = place
  button.append(thumb,label)
  button.onclick = () => {
    play(t)
    if (video.getBoundingClientRect().top < -10) video.scrollIntoView({block:'start',behavior:slowMotion.matches?'auto':'smooth'})
  }
  li.append(button)
  strip.append(li)
  return button
})
back.onclick = () => shiftStrip(-strip.clientWidth*.91)
more.onclick = () => shiftStrip(strip.clientWidth*.91)
strip.addEventListener('scroll',arrows,{passive:true})
window.addEventListener('resize',arrows)
$('chapters').hidden = false
updateChapter()
arrows()
cover.onclick = () => {
  video.focus({preventScroll:true})
  play()
}
$('retry').onclick = () => {
  report('')
  if (!video.error) return play()
  localRetry = false
  requested = true
  replace(normalSource,normalSource,lastPosition)
}
video.addEventListener('error',recover)
video.addEventListener('timeupdate', updateChapter)
video.addEventListener('play',() => {requested = true; unveil()})
video.addEventListener('playing',() => report(''))
video.addEventListener('ended',() => {requested = false})
if (!video.error && video.paused) {
  cover.hidden = false
  video.controls = false
} else if (video.error) {
  recover()
}
