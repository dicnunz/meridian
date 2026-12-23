import { keys, p, playerInput, touch, look } from '../motion.js'
import { controlDefaults, controls, releaseView } from '../controls.js'
import { analog, clearSticks, radial } from '../controller.js'
import { audio, toggle, holdAudio, snapSwitch } from '../sound.js'
import { pointScope } from '../scope.js'
import { facing } from './passages.js'
import { otherSide } from './keel/lookout.js'
import { lower } from './stride.js'
import { canHike, faceTrail } from '../hiking.js'
import { turnTime } from '../works/admission.js'
import { gamepadFeedback } from './padFeedback.js'
const feedback = gamepadFeedback(turnTime)
let reducedMotion

export const settings = { scale: 'auto', hour: 16.11, cycle: 3, weather: 0, fov: 63, lamp: false }
const $ = (id) => document.getElementById(id)
const keysInPlay = new Set([
  'KeyW',
  'KeyA',
  'KeyS',
  'KeyD',
  'Space',
  'ShiftLeft',
  'ShiftRight',
  'ControlLeft',
  'ControlRight',
  'ArrowLeft',
  'ArrowRight',
  'ArrowUp',
  'ArrowDown',
])
const handle = { drag: null, stick: null, press: null }
const isTest = new URLSearchParams(location.search).has('still')
let entered = false,
  pad = false,
  mobile = false,
  wasLocked = false,
  unavailable = false
let pausedAt = -Infinity,
  door = '',
  showing = 0,
  hint = ''
let game, menu, thumb, use, jump

export function paused() {
  return !entered || menu?.open || unavailable
}
function press(code, time) {
  if (keys.has(code)) return
  keys.add(code)
  playerInput.press(code, time)
}
export function resetInputs() {
  feedback.quiet()
  releaseView()
  playerInput.clear()
  keys.clear()
  touch.x = touch.y = 0
  clearSticks()
  handle.drag = handle.stick = handle.press = null
  if (thumb) thumb.hidden = true
}
function soundState() {
  const b = $('sound')
  b.setAttribute('aria-pressed', String(audio.on))
  $('mix').textContent = audio.on ? 'On' : 'Off'
}
function mix() {
  try {
    toggle()
    if (paused()) holdAudio(true)
  } catch {
    $('sound').hidden = true
  }
  soundState()
}
function pointer() {
  if (mobile || pad || paused() || document.pointerLockElement || !game.requestPointerLock) return
  // Drag-to-look stays available in embeds without pointer lock.
  try {
    game.requestPointerLock()?.catch(() => {})
  } catch {}
}
function layout(touchscreen, controller = false) {
  mobile = !!touchscreen
  pad = controller
  if (!pad) feedback.quiet()
  $('field').classList.toggle('coarse', mobile)
  $('mobile').hidden = !mobile
  $('key').textContent = pad ? 'X' : 'E'
  $('key').classList.toggle('pad', pad)
}
export function play(event) {
  if (entered) return
  entered = true
  const finger =
    event?.pointerType === 'touch' || (!event?.pointerType && matchMedia('(pointer: coarse)').matches)
  layout(!isTest && !pad && finger, pad)
  $('field').hidden = false
  if (!isTest) {
    pointer()
    if (!audio.on) mix()
  }
}
function pause() {
  if (!entered || menu.open || unavailable) return
  pausedAt = performance.now()
  resetInputs()
  holdAudio(true)
  $('field').hidden = true
  if (document.pointerLockElement) document.exitPointerLock()
  menu.showModal()
  $('resume').focus({ preventScroll: true })
}
function resume() {
  if (!menu.open || unavailable) return
  menu.close()
  resetInputs()
  holdAudio(false)
  $('field').hidden = false
  if (!isTest) pointer()
}
function changeView() {
  if (p.scope) return pointScope(p, (p.scope.index + 1) % 3, settings.fov)
  if (canHike(p)) return lower(p, p.hiker ?? faceTrail(p))
  if(p.slip)return
  if(p.mode==='boat'&&p.boat){
    otherSide(p,matchMedia('(prefers-reduced-motion: reduce)').matches)
    return
  }
  if (p.mode === 'tractor') {
    const back = Math.cos(p.yaw - p.heading) < -0.2
    p.yaw = p.heading + (back ? 0 : Math.PI)
    p.pitch = back ? -0.184 : -0.218
    return
  }
  if (p.mode !== 'drive' || p.cruise?.passenger) return
  p.driveCam = p.driveCam === 3 ? 0 : 3
  p.yaw = p.heading
  p.pitch = p.driveCam ? -0.148 : -0.089
  p.rig = null
}
export function act() {
  if (paused()) return
  const action = facing(settings)
  if (!action) return
  const was = p.mode
  action.use()
  if (p.mode !== was) {
    resetInputs()
    door = ''
    if (p.mode !== 'walk') settings.lamp = false
    if (!mobile && p.mode === 'drive') {
      door = 'Get out'
      showing = -Infinity
    }
  }
  nearby()
}
function torch() {
  if (p.mode !== 'walk' || p.pod || p.lift) return
  settings.lamp = !settings.lamp
  snapSwitch(settings.lamp,true)
}
let iconMode
export function nearby() {
  if (paused()) return
  const action = facing(settings)
  const name = action?.label || ''
  if (name !== door) {
    door = name
    showing = p.now + 2.4
  }
  const show = name && (!action.subtle || mobile || p.now < showing)
  // Keep the prompt out of sight during the reach. Its action and
  // accessible name stay in step with the seat and the input device.
  if (use.hidden !== (!show || !!p.carStep || !!p.slip)) use.hidden = !show || !!p.carStep || !!p.slip
  if (hint !== (show ? name : '')) {
    hint = show ? name : ''
    $('verb').textContent = hint
  }
  if (mobile && iconMode !== p.mode) {
    iconMode = p.mode
    const brake = ['drive', 'bike', 'boat'].includes(p.mode)
    jump.setAttribute('aria-label', brake ? 'Brake' : 'Jump')
    $('glyph').setAttribute('d', brake ? 'M4 7H20 M4 12H20 M4 17H20' : 'M12 21V4 M5 11L12 4L19 11')
  }
}
function keyboard(event) {
  if (
    !entered ||
    event.isComposing ||
    event.metaKey ||
    (event.ctrlKey && event.code !== 'ControlLeft' && event.code !== 'ControlRight') ||
    event.altKey
  )
    return
  const code = event.code
  if (code === 'Escape') {
    event.preventDefault()
    if (event.repeat) return
    if (!menu.open) pause()
    else if (performance.now() - pausedAt > 120) resume()
    return
  }
  if (menu.open) {
    if (code === 'ArrowDown' || code === 'ArrowUp') {
      event.preventDefault()
      ;(document.activeElement === $('resume') && !$('sound').hidden ? $('sound') : $('resume')).focus()
    }
    return
  }
  if (paused()) return
  if (keysInPlay.has(code)) {
    event.preventDefault()
    if (!event.repeat) {
      if (pad || mobile) layout(false)
      press(code, event.timeStamp)
    }
    return
  }
  if (event.repeat) return
  if (p.plane && code === 'KeyQ') {
    press(code, event.timeStamp)
    return
  }
  if (code === 'KeyE') act()
  if (code === 'KeyF') torch()
  if (code === 'KeyC') changeView()
}
function analogue(e) {
  if (!handle.stick || handle.stick.id !== e.pointerId) return
  const dx = e.clientX - handle.stick.x,
    dy = e.clientY - handle.stick.y
  const mag = Math.hypot(dx, dy)
  const distance = Math.max(54, mag)
  const [x, y] = radial(dx / distance, dy / distance, 0.094, 1.21)
  playerInput.point(x, y, e.timeStamp)
  thumb.firstElementChild.style.transform =
    'translate(' + (dx / distance) * 34 + 'px,' + (dy / distance) * 34 + 'px)'
  if (mag > 72 && p.mode === 'walk') press('ShiftLeft', e.timeStamp)
  else if (keys.has('ShiftLeft')) playerInput.lift('ShiftLeft', e.timeStamp)
}
function down(e) {
  if (paused() || e.button !== 0 || document.pointerLockElement) return
  const tap = e.pointerType !== 'mouse'
  if (mobile !== tap || pad) layout(tap)
  const id = e.pointerId,
    x = e.clientX,
    y = e.clientY
  if (tap && x < innerWidth * 0.444 && !handle.stick) {
    handle.stick = { id, x, y }
    thumb.hidden = false
    thumb.style.left = x + 'px'
    thumb.style.top = y + 'px'
    analogue(e)
  } else if (!handle.drag) handle.drag = { id, x, y, travel: 0, tap }
  else return
  game.setPointerCapture(id)
}
function aim(e) {
  if (paused()) return
  if (e.pointerId === handle.stick?.id) return analogue(e)
  if (document.pointerLockElement === game) {
    if (pad || mobile) layout(false)
    if (Math.abs(e.movementX) < 2400 && Math.abs(e.movementY) < 2400)
      look((e.movementX * controls.look) / 100, (e.movementY * controls.look) / 100)
    return
  }
  const d = handle.drag
  if (e.pointerId !== d?.id) return
  const dx = e.clientX - d.x,
    dy = e.clientY - d.y
  d.x = e.clientX
  d.y = e.clientY
  d.travel += Math.abs(dx) + Math.abs(dy)
  const gain = d.tap ? Math.min(2.7, 980 / Math.min(innerWidth, innerHeight)) : 1
  look(dx * gain, dy * gain)
}
function up(e) {
  if (handle.stick?.id === e.pointerId) {
    handle.stick = null
    thumb.hidden = true
    playerInput.point(0, 0, e.timeStamp)
    playerInput.lift('ShiftLeft', e.timeStamp)
  }
  if (handle.drag?.id === e.pointerId) {
    const d = handle.drag
    handle.drag = null
    if (!d.tap && d.travel < 5 && e.type === 'pointerup') pointer()
  }
  if (handle.press === e.pointerId) {
    handle.press = null
    playerInput.lift('Space', e.timeStamp)
  }
}
export function input() {
  reducedMotion = matchMedia('(prefers-reduced-motion: reduce)')
  game = $('game')
  thumb = $('thumb')
  menu = $('pause')
  use = $('use')
  jump = $('leap')
  Object.assign(
    controls,
    controlDefaults(!isTest && reducedMotion.matches),
  )
  game.setAttribute('aria-label', 'Meridian')
  game.setAttribute('tabindex', '-1')
  $('resume').addEventListener('click', resume)
  $('sound').addEventListener('click', mix)
  $('rest').addEventListener('click', pause)
  menu.addEventListener('cancel', (e) => {
    e.preventDefault()
    if (performance.now() - pausedAt > 120) resume()
  })
  use.addEventListener('click', act)
  jump.addEventListener('pointerdown', (e) => {
    if (!paused() && handle.press == null) {
      handle.press = e.pointerId
      jump.setPointerCapture(e.pointerId)
      press('Space', e.timeStamp)
    }
  })
  addEventListener('keydown', keyboard)
  addEventListener('keyup', (e) => playerInput.lift(e.code, e.timeStamp))
  addEventListener('blur', resetInputs)
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && !isTest) pause()
  })
  game.addEventListener('contextmenu', (e) => e.preventDefault())
  game.addEventListener('pointerdown', down)
  game.addEventListener('pointermove', aim)
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    game.addEventListener(type, up)
    jump.addEventListener(type, up)
  }
  document.addEventListener('pointerlockchange', () => {
    const locked = document.pointerLockElement === game
    if (wasLocked && !locked && !paused()) pause()
    if (locked && paused()) document.exitPointerLock()
    wasLocked = locked
  })
  game.addEventListener('webglcontextlost', (e) => {
    e.preventDefault()
    pause()
    unavailable = true
    $('relink').hidden = false
  })
  game.addEventListener('webglcontextrestored', () => {
    unavailable = false
    $('relink').hidden = true
  })
}
let buttons = 0,
  holdJump = false
export function pollPad(now = performance.now()) {
  let g
  try {
    const all = navigator.getGamepads?.()
    if (all)
      for (const item of all)
        if (item?.connected && item.mapping === 'standard') {
          g = item
          break
        }
  } catch {}
  if (!g || document.hidden || !document.hasFocus()) {
    feedback.quiet()
    if (buttons || analog.active || pad) {
      clearSticks()
      buttons = 0
      if (pad) layout(matchMedia('(pointer: coarse)').matches)
    }
    return
  }
  const before = buttons
  buttons = 0
  for (let i = 0; i < g.buttons.length; i++) if (g.buttons[i].pressed) buttons |= 1 << i
  const hit = (i) => !!(buttons & ~before & (1 << i))
  const held = (i) => !!(buttons & (1 << i))
  const [x, y] = radial(g.axes[0], g.axes[1])
  const [u, v] = radial(g.axes[2], g.axes[3], 0.134, 1.696)
  const thrust = (g.buttons[7]?.value || 0) - (g.buttons[6]?.value || 0)
  const triggered = buttons || x || y || u || v || Math.abs(thrust) > 0.025
  if (triggered && !pad) layout(false, true)
  if (!entered) {
    if (hit(0) || hit(9)) {
      holdJump = true
      $('enter').click()
    }
    return
  }
  if (menu.open) {
    if (hit(12) || hit(13)) {
      const next = document.activeElement === $('resume') && !$('sound').hidden ? $('sound') : $('resume')
      next.focus()
    }
    if (hit(1) || hit(9)) resume()
    if (hit(0)) {
      holdJump = true
      document.activeElement?.click()
    }
    return
  }
  if (paused()) return
  if (hit(9)) return pause()
  if (hit(2)) act()
  if (hit(3)) changeView()
  if (hit(13)) torch()
  if (!held(0)) holdJump = false
  const drive = ['drive', 'boat', 'bike'].includes(p.mode)
  if (pad && !reducedMotion.matches && !isTest) feedback.press(g, p, now)
  else feedback.quiet()
  Object.assign(analog, {
    active: !!triggered,
    moveX: x,
    moveY: drive && Math.abs(thrust) > 0.025 ? -thrust : y,
    turn: u,
    tilt: v,
    climb: p.mode === 'fly' || p.plane || p.aerostat || p.dive || p.pod ? thrust : 0,
    jump: held(0) && !holdJump,
    boost: held(4),
  })
}
