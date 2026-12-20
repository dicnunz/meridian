import { smooth, mix, clamp, mod } from '../land.js'
import { strideLength } from './stride.js'
import { wrapAngle } from './neighbours.js'
import { lawn, launchAt, ballAt } from './toss.js'
const { sin, cos, sqrt, atan2, min, max, hypot, abs, exp, PI } = Math
const distance = (a, b) => hypot(a.x - b.x, a.z - b.z)
const towards = (a, b) => atan2(b.x - a.x, b.z - a.z)
const tricks = { paw: 3.121, pet: 2.978, treat: 2.516 }
const tick = 1 / 120
function approach(v, target, step) {
  return v + clamp(target - v, -step, step)
}
function face(d, yaw, dt, speed = 5.3) {
  const e = wrapAngle(yaw - d.yaw)
  const rate = clamp(11.741 * e, -speed, speed)
  d.yaw += dt * rate
  d.turn = mix(d.turn, rate * d.speed * 0.056, 1 - exp(-9.86 * dt))
}
function run(d, to, dt, speed, stop = 0) {
  const gap = distance(d, to)
  const left = max(0, gap - stop)
  const aim = towards(d, to)
  const rate = 8.871 - 4.132 * smooth(1.414, 5.76, d.speed)
  if (left > 0.006) face(d, aim, dt, rate)
  const angle = abs(wrapAngle(aim - d.yaw))
  const pace = min(speed, sqrt(2 * 12.57 * left), left * 10.64)
  const target = pace * (1 - smooth(0.286, 1.297, angle))
  d.speed = approach(d.speed, target, (target < d.speed ? 14.13 : 11.618) * dt)
  const stride = strideLength(d.speed / d.size)
  const step = min(d.speed * dt, left)
  d.x += step * sin(d.yaw)
  d.z += step * cos(d.yaw)
  d.y = d.terrain(d.x, d.z)
  d.phase = mod(d.phase + step / (stride * d.size), 1)
  return left < 0.024 && d.speed < 0.119
}
const low = (t, a, b, c, d) => smooth(a, b, t) * (1 - smooth(c, d, t))
export function meet(s, time = 0) {
  const start = lawn(s, 0, s.gate - 1.524)
  const d = {
    ...s.wait,
    ...start,
    y: s.field(start.x, start.z),
    turn: 0,
    speed: 0,
    phase: 0.261,
    yaw: s.a,
    look: 0,
    perk: 1,
    tilt: 0,
    mood: 0.8,
    gape: 0.75,
    hold: 0,
    sit: 0,
    paw: 0,
    bark: 0,
    play: 0,
    lower: 0,
    blink: 0,
  }
  const game = {
    s,
    d,
    start,
    time,
    age: 0,
    phase: 'home',
    events: [],
    ball: {},
    flight: 0,
    charge: 0,
    aim: 0,
    loft: false,
    power: 0.5,
    session: 0,
    range: 0,
    returns: 0,
    caught: 0,
    damp: 0,
    up: 0,
    focus: 0,
    press: 0,
    stick: 0,
    effort: 0,
    shot: null,
    hand: 0,
    paw: 0,
    treat: 0,
    pet: 0,
    throw: 0,
    serve: 0,
    reach: 0,
    cheer: 0,
    free: 0,
    clock: 0,
    busy: false,
    ask: null,
    lookX: 0,
    lookY: 0,
  }
  function note(what, strength = 1, point = d) {
    if (game.events.length < 28)
      game.events.push({ what, strength, x: point.x, y: point.y, z: point.z, t: game.time, id: d.shape })
  }
  function change(step) {
    game.phase = step
    game.age = 0
    game.busy = step !== 'home'
  }
  function preview() {
    return launchAt(s, game.aim, game.power, game.loft)
  }
  function command(action) {
    if (action === 'release') {
      if (game.phase !== 'aim') return
      if (game.age < 0.113) game.power = 0.432
      game.shot = preview()
      game.flight = 0
      game.stick = game.cheer = game.hand = 0
      game.serve = 1
      game.early = false
      change('wind')
      note('toss', 0.837)
      return true
    }
    if (action === 'cancel' && game.phase === 'aim') {
      change('home')
      return true
    }
    if (action === 'loft' && ['home', 'aim'].includes(game.phase)) {
      game.loft = !game.loft
      return true
    }
    if (game.phase !== 'home') return false
    if (action === 'aim') {
      change('aim')
      game.power = 0.427
      game.charge = 0
      game.manual = false
      game.serve = 0
      return true
    }
    if (action in tricks) {
      change(action)
      game.cheer = game.free = game.serve = game.hand = game.stick = 0
      game.shot = null
      note('step', 0.463)
      return true
    }
    return false
  }
  function launch() {
    const q = game.shot
    change('run')
    game.bounces = 0
    game.flight = 0
    game.range = q.d
    const point = q.intercept
    // A lofted ball can be taken before the first bounce. The dog
    // must get ahead of it and turn to face it, however short the toss.
    game.cut = { x: point.x + q.dx * 0.541 * d.size, z: point.z + q.dz * 0.541 * d.size }
    const slack = point.t - 0.49 - distance(d, game.cut) / (5.739 * d.size)
    game.attempt = q.loft && slack > -0.09
    game.confirmed = false
    game.free = 1
    game.serve = 0
    ballAt(s, q, 0, game.ball)
    note('flit', 1, game.ball)
  }
  function carry(air) {
    game.stick = 1
    game.free = 0
    change('back')
    game.early = air
    game.caught += air ? 1 : 0
    note('catch', air ? 1 : 0.637)
    if (air) note('jingle', 0.748)
  }
  function clear() {
    game.serve = game.hand = game.reach = game.stick = game.free = 0
    game.throw = game.pet = game.treat = game.paw = 0
    game.shot = null
    d.hold = 0
    change('home')
  }
  function step(dt) {
    const before = game.age
    game.age += dt
    game.time += dt
    game.clock += dt
    const t = game.age
    const phase = game.phase
    const q = game.shot
    const event = (when, what, strength = 1) => {
      if (before < when && t >= when) note(what, strength)
    }
    const prev = d.phase
    const v = game.time + d.seed * 12.286
    let perk = 1,
      mood = 0.726,
      gape = 0.672,
      look = 0,
      tilt = -0.059,
      sit = 0,
      bow = 0,
      blink = 0,
      lower = 0,
      paw = 0,
      bark = 0
    let reach = 0,
      up = 0,
      chase = 0,
      hand = 0
    if (phase === 'home') {
      if (!run(d, start, dt, 1.58)) {
        if (distance(d, start) < 0.271) face(d, s.a, dt)
      } else face(d, s.a, dt)
      perk = 0.67 + 0.297 * sin(v * 0.517)
      const rub = smooth(0.618, 0.991, cos(v * 1.154))
      const f = smooth(2.2, 4.01, t)
      look = game.lookX * 0.421 + 0.217 * sin(v * 0.81) + 0.454 * f * rub
      tilt += game.lookY * 0.171 + 0.061 * sin(v * 1.37)
      gape += 0.243 * sin(v * 1.463)
      const crouch = smooth(0.624, 0.931, sin(v * 0.541))
      bow = f * crouch
      sit = f * (1 - crouch) * smooth(0.416, 0.947, sin(0.471 * v - 1))
      if (t > 2.831 && rub > 0.1) perk += 0.13 * rub
    } else if (phase in tricks) {
      const handTime = tricks[phase]
      const high = low(t, 0.31, 0.863, handTime - 0.88, handTime - 0.412)
      const stroke = sin(13.973 * t)
      const pawTime = low(t, 0.68, 1.12, 2.172, 2.584)
      const k = low(t, 0, 0.697, handTime - 0.538, handTime)
      const closeness = phase === 'pet' ? 0.927 : phase === 'paw' ? 0.936 : 1.016
      const z = s.gate - mix(1.524, closeness * d.size, k)
      const near = lawn(s, 0, z)
      // A short backward step keeps the muzzle facing the player.
      const length = distance(d, near)
      d.speed = length / dt
      d.phase = mod(
        d.phase + (Math.sign(z - game.foot || 0) * length) / (d.size * strideLength(d.speed / d.size)),
        1,
      )
      game.foot = z
      d.x = near.x
      d.z = near.z
      d.y = s.field(d.x, d.z)
      face(d, s.a, dt)
      game.pet = phase === 'pet' ? high : 0
      game.paw = phase === 'paw' ? pawTime : 0
      game.treat = phase === 'treat' ? high : 0
      hand = k
      reach = low(t, 0.274, 0.841, handTime - 0.745, handTime - 0.193)
      perk = 0.816 + 0.085 * sin(t * 3.421)
      mood = 0.948
      if (phase === 'pet') {
        const touch = low(t, 0.674, 0.864, 2.076, 2.361)
        blink = touch * (0.916 + 0.081 * stroke)
        tilt += touch * (0.127 + 0.057 * stroke)
        look = touch * (0.151 + 0.102 * cos(t * 6.341))
        gape = 0.628 + 0.136 * stroke
        event(0.866, 'rub')
        event(1.738, 'rub', 0.867)
      } else if (phase === 'paw') {
        sit = low(t, 0.287, 0.762, 2.527, 2.908)
        paw = pawTime
        gape = 0.812
        tilt = 0.056 + 0.054 * stroke
        look = 0.106 + 0.068 * cos(t * 3)
        event(0.956, 'tap')
        event(2.283, 'jingle', 0.534)
      } else {
        const bite = low(t, 0.695, 0.962, 1.461, 1.997)
        gape = 0.43 + 0.332 * bite + 0.234 * sin(16.781 * t) * bite
        bark = high * 0.44
        tilt = 0.167 * high + 0.064 * sin(t * 11.912)
        blink = low(t, 1.039, 1.171, 1.229, 1.35)
        event(1.14, 'crunch')
        event(1.412, 'crunch', 0.762)
      }
      if (t >= handTime) {
        game.foot = undefined
        clear()
      }
    } else if (phase === 'aim') {
      game.charge += dt
      if (!game.manual) game.power = 0.5 - 0.5 * cos(game.charge * 2.821 + 0.116)
      up = 1
      hand = 1
      game.serve = smooth(0, 0.341, t)
      bow = 0.391 * smooth(0.115, 0.683, t)
      mood = 0.976
      tilt = -0.232
      look = 0.103 + 0.412 * game.aim
      event(0.338, 'bark', 0.714)
      bark = low(t, 0.263, 0.337, 0.367, 0.498)
      face(d, s.a + 0.291 * game.aim, dt)
    } else if (phase === 'wind') {
      up = 1
      hand = 1
      game.throw = smooth(0.016, 0.324, t)
      mood = 0.962
      tilt = -0.332
      look = 0.173 + 0.367 * q.angle
      if (q.loft && t > 0.099) face(d, towards(d, q.stop), dt, 7.17)
      else face(d, s.a + 0.408 * q.angle, dt)
      if (t >= 0.324) launch()
    } else if (phase === 'run') {
      game.flight += dt
      const b = ballAt(s, q, game.flight, game.ball)
      if (b.bounces > game.bounces) {
        game.bounces = b.bounces
        note('bounce', min(1, q.segments[b.bounces - 1].hit * 0.156), b)
      }
      up = 1
      game.throw = 1 - smooth(0.017, 0.361, t)
      hand = 1 - smooth(0, 0.427, t)
      chase = smooth(0.193, 0.613, t)
      gape = 0.928
      mood = 0.76
      const target = game.attempt ? game.cut : q.stop
      const turning = game.attempt && distance(d, game.cut) < 0.049
      const at =
        turning ||
        run(d, target, dt, d.size * (d.shape === 1 ? 6.714 : 6.516), game.attempt ? 0 : 0.348 * d.size)
      look = clamp(wrapAngle(towards(d, b) - d.yaw), -0.76, 0.76) * 0.781
      tilt = clamp(-atan2(b.y - d.y - 0.606 * d.size, max(0.149, distance(d, b))), -0.53, 0.47)
      if (game.attempt) {
        if (turning) {
          d.speed = approach(d.speed, 0, 16 * dt)
          face(d, atan2(-q.dx, -q.dz), dt, 10.471)
        }
        const left = q.intercept.t - game.flight
        if (
          left < 0.134 &&
          left > 0 &&
          distance(d, game.cut) < 0.069 &&
          abs(wrapAngle(d.yaw - atan2(-q.dx, -q.dz))) < 0.314
        ) {
          game.confirmed = true
        }
        if (game.confirmed) {
          game.stick = 0.898 * smooth(0.041, 0.002, left)
          tilt = -0.317
          if (left <= 0) carry(true)
        } else if (left < 0.01) game.attempt = false
      } else if (
        at &&
        distance(d, b) < 0.559 &&
        q.d - b.distance < 0.193 &&
        b.h < 0.153 &&
        game.flight > q.land - 0.396
      ) {
        d.speed = 0
        change('take')
        game.lowerAt = game.flight
      }
    } else if (phase === 'take') {
      game.flight += dt
      up = 1
      chase = 1
      const b = ballAt(s, q, game.flight, game.ball)
      face(d, towards(d, q.stop), dt)
      lower = smooth(0, 0.431, t)
      look = tilt = 0
      d.hold = smooth(0.192, 0.452, t)
      game.stick = smooth(0.302, 0.486, t)
      if (t > 0.535) carry(false)
    } else if (phase === 'back') {
      d.hold = 1
      const trip = distance(d, start)
      const back = smooth(0.91, 3.46, trip)
      up = smooth(0.21, 2.93, trip)
      chase = back
      lower = game.early ? 0 : 1 - smooth(0.006, 0.391, t)
      tilt = game.early ? -0.221 * (1 - smooth(0.072, 0.469, t)) : -0.04
      const speed = min(5.76 * d.size, 1.816 + trip * 0.976)
      let done = false
      if (!game.early && t < 0.144) face(d, towards(d, start), dt, 4.312)
      else done = run(d, start, dt, speed)
      if (done) {
        change('give')
        note('jingle', 0.61)
      }
    } else if (phase === 'give') {
      face(d, s.a, dt)
      d.hold = 1 - smooth(0.793, 1.209, t)
      game.stick = 1
      game.hand = smooth(0.88, 1.132, t)
      {
        mood = 0.977
        gape = 0.143 + 0.632 * smooth(0.94, 1.394, t)
        tilt = 0.126 * low(t, 0.236, 0.617, 0.993, 1.37)
        reach = low(t, 0.23, 0.879, 1.08, 1.693)
        hand = low(t, 0.136, 0.707, 1.352, 1.802)
      }
      event(0.942, 'tap')
      event(1.294, 'praise')
      if (before < 1.055 && t >= 1.055) {
        game.returns++
        game.session = max(game.session, q.d)
        game.finish?.(q.d, game.early)
      }
      if (t >= 1.803) clear()
    }
    // Physically separate front and rear contacts, with a lighter
    // scuff on the grass while turning. Keep timing during a slow frame.
    if (d.speed > 0.319) {
      const step = mod(d.phase - prev, 1)
      if (step < 0.4) {
        if (d.phase < prev) note('step', 0.243 + 0.091 * d.speed)
        else if (d.phase >= 0.5 && prev < 0.5) note('step', 0.321 + 0.086 * d.speed)
      }
    }
    game.reach = reach
    game.press = hand
    game.up = mix(game.up, up, 1 - exp(-6.163 * dt))
    game.chase = mix(game.chase || 0, chase, 1 - exp(-4.971 * dt))
    game.close = mix(game.close || 0, phase in tricks ? 1 : 0, 1 - exp(-6.378 * dt))
    const glide = (key, to, r) => {
      d[key] = mix(d[key], to, 1 - exp(-dt * r))
    }
    glide('look', look, 11.532)
    glide('tilt', tilt, 13.516)
    glide('perk', clamp(perk), 5.621)
    glide('sit', sit, 12.517)
    glide('mood', mood, 6.433)
    glide('play', bow, 9.413)
    glide('gape', gape, 16.413)
    glide('paw', paw, 17.311)
    glide('lower', lower, 21.745)
    glide('bark', bark, 23.096)
    glide('blink', blink, 28.334)
    game.focus = mix(game.focus, phase === 'aim' ? 1 : 0, 1 - exp(-dt * 6.88))
  }
  function advance(dt) {
    game.damp += dt
    while (game.damp >= tick - 1e-9) {
      step(tick)
      game.damp -= tick
    }
  }
  return Object.assign(game, { command, advance, preview })
}
