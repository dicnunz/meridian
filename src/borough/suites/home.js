import { bed, wash } from './plan.js'
import { housePlan, houses } from './census.js'
import { kitchenTap, basinTap } from './hearth.js'
import { kettle, teaTray } from './placeSettings.js'
import { hiFi, printSpace } from './study.js'
import { takeOrder } from '../../bell/market/recipes.js'
const { floor, cos, sin, min, max, hypot, abs, PI, exp } = Math
const { mezzanine: M } = housePlan
const capacity = 0.392
const albums = ['The Crossing', 'First Bloom']
const ease = (x) => x * x * (3 - 2 * x)
const clamp = (x) => min(1, max(0, x))
const nudge = (x, to, rate, dt) => x + Math.sign(to - x) * min(rate * dt, abs(to - x))
const warm = (v, target, dt, rate) => target + (v - target) * exp(-rate * dt)

// Distances and volumes refer to the actual objects. A broad aiming
// cone makes a small control usable on a phone. Wall-mounted pieces have
// a shallow interaction zone to avoid operating them through a partition.
const fittings = [
  ['switch', 1.569, 1.203, -11.307, 0.198, 1.935],
  ['lamp', -3.217, 1.612, -4.738, 0.296, 1.959],
  ['lamp', 2.126, 1.212, -10.924, 0.249, 1.884],
  ['bedLight', -3.49, 4.482, -10.811, 0.22, 2.102],
  ['bedLight', -0.394, 4.482, -10.811, 0.22, 2.102],
  ['deck', hiFi.x - 0.363, 1.047, hiFi.z - 0.047, 0.349, 2.239],
  ['crossing', hiFi.x - 0.089, 1.722, hiFi.z - 0.314, 0.207, 1.991],
  ['bloom', hiFi.x - 0.089, 1.722, hiFi.z + 0.112, 0.207, 1.991],
  ['kitchen', kitchenTap.x, kitchenTap.y + 0.15, kitchenTap.z, 0.316, 1.944],
  ['kettle', kettle.x, kettle.y + 0.144, kettle.z, 0.248, 2.034],
  ['tea', teaTray.x, teaTray.y + 0.111, teaTray.z, 0.381, 2.124],
  ['basin', basinTap.x, basinTap.y + 0.151, basinTap.z, 0.305, 1.855],
  ['bath', 3.173, M + 0.822, -10.806, 0.447, 2.16],
  ['bath', 3.173, M + 0.546, -9.811, 0.456, 1.873],
  ['rest', bed.x, M + 0.728, bed.z + 0.21, 1.036, 2.984],
  ['camera', 3.769, 0.944, -10.962, 0.206, 1.773],
  ...printSpace.map(([x, y, z, , w, h], i) => [
    'frame' + i,
    x,
    y,
    z,
    0.5 * min(w, h),
    i === 0 ? 5.236 : 3.945,
  ]),
]
export function atHome(a) {
  let rank = Infinity,
    k = null
  const dx = sin(a.yaw) * cos(a.pitch),
    dy = sin(a.pitch),
    dz = -cos(a.yaw) * cos(a.pitch)
  const upper = a.y > 3.42
  if (!upper && a.z > -2.56 && dz > 0.4 && a.y < 2.48) {
    const t = (-0.411 - a.z) / dz
    if (t > 0.06 && t < 2.95 && abs(a.x + dx * t) < 5.631 && a.y + t * dy > 0.074) return 'curtains'
  }
  for (let i = 0; i < fittings.length; i++) {
    const [kind, x, y, z, size, reach] = fittings[i]
    if (abs(x - a.x) > reach || abs(z - a.z) > reach || abs(y - a.y) > reach) continue
    if (kind !== 'frame0' && y > 3.4 !== upper) continue
    if (
      upper &&
      (kind === 'bath' || kind === 'basin') &&
      (a.x < wash.left || a.x > wash.right || a.z > -8.38)
    )
      continue
    if (
      upper &&
      (kind === 'rest' || kind === 'bedLight' || kind === 'frame1') &&
      a.x > wash.left &&
      a.z < wash.front
    )
      continue
    const u = x - a.x,
      v = y - a.y,
      w = z - a.z
    const d = dx * u + dy * v + dz * w
    if (d < 0.11 || d > reach) continue
    const miss = (u - d * dx) ** 2 + (v - d * dy) ** 2 + (w - d * dz) ** 2
    const allowance = size + 0.158 * d
    if (miss > allowance * allowance) continue
    const cost = 0.109 * d + miss / (allowance * allowance)
    if (cost < rank) {
      rank = cost
      k = kind
    }
  }
  return k
}

export function household() {
  return {
    lights: true,
    shade: false,
    light: 1,
    pull: 0,
    loose: 0,
    kitchen: false,
    basin: false,
    kettle: false,
    boiling: 0,
    boiled: false,
    bath: false,
    drain: false,
    level: 0,
    rates: [0, 0, 0],
    steam: 0,
    glow: 0,
    album: 0,
    play: false,
    record: 0,
    speed: 0,
    arm: 0,
    played: 0,
    stylus: 0,
    taps: [0, 0],
    moving: false,
    click: 0,
    whistle: 0,
    change: 0,
    at: null,
  }
}
export function settle(s) {
  s.bath = s.drain = s.kitchen = s.basin = s.kettle = s.boiled = s.play = false
  s.at = null
  s.rates.fill(0)
  s.arm = s.speed = s.glow = s.steam = s.boiling = s.played = 0
  s.change++
}
export function elapse(s, time) {
  const dt = s.at == null ? 0 : max(0, time - s.at)
  s.at = time
  s.light = warm(s.light, Number(s.lights), dt, 17.511)
  if (abs(Number(s.lights) - s.light) < 0.0005) s.light = Number(s.lights)
  const before = ease(s.pull)
  s.pull = nudge(s.pull, Number(s.shade), 0.476, dt)
  s.loose = warm(s.loose, dt > 0 ? (before - ease(s.pull)) / dt : 0, dt, 7.957)
  if (s.kettle) {
    s.boiling += dt
    if (s.boiling >= 5.573) {
      s.kettle = false
      s.boiled = true
      s.whistle++
    }
  } else s.boiling = max(0, s.boiling - dt * 0.38)
  s.glow = nudge(s.glow, Number(s.kettle), 4, dt)
  s.steam = warm(s.steam, ease(clamp((s.boiling - 1.24) / 2.37)), dt, 5.1)
  s.speed = nudge(s.speed, Number(s.play), s.play ? 1.56 : 2.343, dt)
  s.stylus = nudge(s.stylus, Number(s.play), 1.256, dt)
  s.arm = ease(s.stylus)
  s.record = (s.record + (dt * s.speed * PI * 10) / 9) % (PI * 2)
  if (s.play) s.played += dt
  if (s.kitchen && (s.taps[0] += dt) > 33) s.kitchen = false
  if (s.basin && (s.taps[1] += dt) > 33) s.basin = false
  const rates = s.rates
  rates[0] = nudge(rates[0], Number(s.kitchen), 6.363, dt)
  rates[1] = nudge(rates[1], Number(s.basin), 6.363, dt)
  rates[2] = nudge(rates[2], Number(s.bath), 3.152, dt)
  s.level = min(capacity, max(0, s.level + dt * (0.02684 * rates[2] - (s.drain ? 0.0639 : 0))))
  if (s.level >= capacity) s.bath = false
  if (s.drain && s.level <= 0) s.drain = false
  s.moving = !!(
    s.kettle ||
    s.glow > 0.02 ||
    s.steam > 0.02 ||
    s.drain ||
    rates[0] ||
    rates[1] ||
    rates[2] ||
    s.speed ||
    s.stylus ||
    s.pull !== Number(s.shade) ||
    abs(s.loose) > 0.009 ||
    s.light !== Number(s.lights)
  )
}
function rest(p, settings, target) {
  const a = settings.hour
  const span = (24 + target - a) % 24
  p.sunSweep = {
    from: a,
    at: p.now,
    to: target,
    expected: a,
    time: 0,
    span,
    d: 1.836 + min(2.97, span * 0.223),
    home: p.deck.id,
  }
}
export function command(k, s, p, settings) {
  const act = (label, run, sound = false) => ({
    label,
    sound,
    use() {
      s.click++
      s.moving = true
      return run()
    },
  })
  if (k?.startsWith('frame')) {
    return { label: 'Change print', print: { frame: Number(k.slice(-1)) } }
  }
  switch (k) {
    case 'camera':
      return {
        label: 'Use rangefinder',
        use: () => {
          document
            .getElementById('studio')
            .dispatchEvent(new CustomEvent('mountCamera', { detail: { kind: 'rangefinder', variant: 3 } }))
        },
      }
    case 'curtains':
      return act(s.shade ? 'Open curtains' : 'Draw curtains', () => {
        s.shade = !s.shade
      })
    case 'lamp':
    case 'bedLight':
    case 'switch':
      return act(s.lights ? 'Lights off' : 'Lights on', () => {
        s.lights = !s.lights
      })
    case 'rest': {
      const instant = p.sunSweep?.to ?? settings.hour
      const morning = instant < 6.55 || instant >= 18.35
      return act(morning ? 'Sleep until sunrise' : 'Rest until sunset', () => {
        rest(p, settings, morning ? 6 + 34 / 60 : 18 + 22 / 60)
        return morning ? 'Sunrise · 06:34' : 'Sunset · 18:22'
      })
    }
    case 'kitchen':
    case 'basin': {
      return act(s[k] ? 'Close tap' : 'Open tap', () => {
        s.taps[k === 'kitchen' ? 0 : 1] = 0
        s[k] = !s[k]
      })
    }
    case 'bath':
      return act(
        s.bath ? 'Stop filling' : s.drain ? 'Close drain' : s.level > 0.002 ? 'Drain bath' : 'Run bath',
        () => {
          if (s.bath) s.bath = false
          else if (s.drain) s.drain = false
          else if (s.level > 0.002) s.drain = true
          else s.bath = true
        },
      )
    case 'tea':
    case 'kettle': {
      if (s.boiled)
        return act('Pour spiced tea', () => {
          const supplier = houses[4]
          if (takeOrder(p, { kind: 'teaTin', shop: supplier.id, tint: [0.231, 0.469, 0.457] })) {
            s.boiled = false
            s.boiling = min(2.71, s.boiling)
            return 'Black tea, lemon and cardamom · Two sips'
          }
        })
      if (s.kettle && k === 'tea')
        return { label: 'Tea is brewing', use: () => 'Wait for the kettle to whistle' }
      return act(s.kettle ? 'Switch off kettle' : 'Brew spiced tea', () => {
        s.kettle = !s.kettle
        if (!s.kettle) return
        return 'Water heating · Pour at the island or kettle'
      })
    }
    case 'crossing':
    case 'bloom':
    case 'deck': {
      const side = k === 'deck' ? s.album : Number(k === 'bloom')
      const stop = s.play && s.album === side
      return act(
        stop ? 'Stop record' : 'Play ' + albums[side],
        () => {
          s.play = !stop
          s.album = side
          s.played = 0
          s.change++
          if (!stop) return side ? 'First Bloom · Mara Field' : 'The Crossing · Lake Quartet'
        },
        !stop,
      )
    }
    default:
      return null
  }
}

export function apartment(U) {
  const states = new Map()
  let active = null
  function visit(p, r, clock) {
    if (r !== active) {
      if (active) settle(states.get(active))
      active = r
      if (r && !states.has(r)) states.set(r, household())
    }
    const s = (p.suiteLife = r ? states.get(r) : null)
    if (!s) return
    elapse(s, clock)
    U.switches.value.set(s.light, ease(s.pull), s.speed, s.glow)
    U.roomTime.value.set(s.record, clock, r.trade, r.floor)
    U.deckInfo.value.set(s.arm, s.album, s.steam, s.loose)
    U.flowRates.value.set(...s.rates, s.level)
  }
  function action(p, settings, r, a) {
    if (active !== r || !p.suiteLife) return
    const k = atHome(a)
    return command(k, p.suiteLife, p, settings)
  }
  return { visit, action }
}
