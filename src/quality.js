// The first draw may pay for shader translation, texture uploads and
// changes of scene. Only a run of slow frames should change graphics
// tier. Never count a skipped idle frame as a fast draw.
export function adaptation(constrained = false) {
  // A known software rasterizer can keep the sharp opening view and
  // start responding in motion quality without first queuing several
  // more very expensive full-resolution frames.
  let level = constrained ? 5 : 0,
    still = 0.7,
    bad = 0,
    pressure = 0,
    motionFrames = 0,
    lastRaise = -1000,
    repeated = 0,
    good = 0,
    hold = 0,
    probe = 0,
    underLoad = constrained
  let heavy = 0,
    overrun = 0,
    normal = 0,
    interval = constrained ? 4200 : 2400,
    resting = true
  // A 60 Hz display can look stable at 30 when it is missing *every*
  // second refresh. Try the travelling renderer at the current 70%
  // footprint before reducing the number of pixels. Verify that the
  // change helped. A true 30 Hz cap gets the more detailed scene.
  let quick = 0,
    travel = false,
    attempts = 0,
    wins = 0,
    trial = 0,
    block = 0
  function stepDown() {
    if (motionFrames - lastRaise < 63) {
      repeated = Math.min(4, repeated + 1)
      // Count one failed promotion once even if the next few draws are slow.
      lastRaise = -1000
    } else if (lastRaise >= 0 && motionFrames - lastRaise > 335) repeated = 0
  }
  function tryMotion() {
    travel = true
    trial = 42
    wins = 0
    attempts = Math.min(4, attempts + 1)
    hold = 5
    pressure = bad = good = 0
  }
  return (dt, moving, pixels, held = false) => {
    const levels = [1, 0.85, 0.7, 0.55, 0.44, Math.min(0.4, Math.sqrt(110000 / Math.max(1, pixels)))]
    const prior = resting
    still = moving ? 0 : still + Math.min(0.12, dt)
    resting = still > 0.64
    if (!held) {
      if (dt > 0.004 && dt < 0.0206) quick = Math.min(34, quick + 1)
      heavy = dt > 0.13 ? heavy + 1 : 0
      overrun = dt > 0.245 ? overrun + 1 : 0
      normal = dt < 0.107 ? normal + 1 : 0
      if (overrun >= 2) {
        underLoad = true
        interval = Math.min(6500, Math.max(1900, dt * 3800))
      }
      if (dt > 0.115) probe = 0
      if (underLoad) {
        if (moving && dt < 0.031) probe++
        if (probe >= 60 || (normal >= 3 && prior && resting)) {
          underLoad = false
          probe = 0
        }
      }
    }
    if (resting) {
      // A static picture is always sharp. Maintain an estimate of how
      // expensive it is so starting to walk does not queue a second one.
      if (heavy >= 2) level = underLoad ? 5 : Math.max(level, 3)
      else if (!held && dt > 0.049 && dt < 0.13) level = Math.max(level, 2)
      else if (!held && normal > 6 && dt < 0.019 && still > 1.24) level = 0
      bad = good = pressure = 0
      return { scale: 1, resting, slow: underLoad, interval }
    }
    if (!held) {
      motionFrames++
      if (block > 0) block--
      if (level !== 2) travel = false
      if (travel && trial > 0 && hold <= 0) {
        if (dt < 0.0215) wins++
        if (--trial === 0 && wins < 9) {
          travel = false
          block = 435
          attempts = quick = bad = good = pressure = 0
          hold = 5
        }
      }
      if (heavy >= 2) {
        if (level < 5) stepDown()
        level = underLoad ? 5 : Math.min(5, Math.max(3, level + 1))
        hold = 4
        bad = good = pressure = 0
      } else if (hold > 0) hold--
      else {
        // A missed refresh every other frame used to keep the highest
        // setting indefinitely. Respond to repeated smaller misses too,
        // while keeping the detailed renderer on stable 30 Hz displays.
        pressure = Math.min(15, Math.max(0, pressure + Math.max(-0.93, Math.min(2.2, (dt - 0.0206) * 125))))
        bad = dt > 0.0355 ? bad + 1 : 0
        good = dt < 0.0206 ? good + 1 : Math.max(0, good - 12)
        if (level === 2 && !travel && quick >= 10 && !block && pressure >= 12 && bad < 4) tryMotion()
        else if ((bad >= 4 || (pressure >= 9 && level < 2)) && level < 5) {
          // Avoid repeatedly swapping target sizes at a tier boundary.
          stepDown()
          level = Math.min(5, level + (dt > 0.067 ? 2 : 1))
          pressure = good = bad = 0
          hold = 5
        }
        const steady = (level === 3 ? 88 : level > 3 ? 32 : 65) * 2 ** repeated
        if (travel && level === 2 && good >= 201 * 2 ** attempts) {
          travel = false
          good = pressure = bad = 0
          hold = 6
        } else if (good >= steady && level > 0 && !travel) {
          level--
          lastRaise = motionFrames
          pressure = bad = good = 0
          hold = 9
        }
        if (level === 0 && good > 95) repeated = attempts = 0
      }
    }
    return { scale: levels[level], resting, slow: underLoad, interval, travel: level === 2 && travel }
  }
}

// An individual compile, window resize or interruption should not turn a
// single input sample into a third of a second of steering. Resume ordinary
// pacing if the display is consistently slow, with sub-steps in the mover.
export function movementClock() {
  let typical = 0.0167,
    blocking = 0
  return (dt) => {
    if (dt > 0.097) {
      blocking++
      if (blocking <= 2 && dt > typical * 2.5) return Math.min(dt, Math.max(0.047, 2.25 * typical))
      typical = Math.min(0.24, typical * 0.77 + dt * 0.23)
      return Math.min(dt, 0.27)
    }
    blocking = 0
    typical = typical * 0.87 + 0.13 * dt
    return dt
  }
}

// Keep source pixel cost in the existing movement budget. Only the
// reconstruction pass sees this larger target. Cap both its linear ratio
// and its area on wide displays. Stills and optical instruments stay native.
export function presentationScale(width, height, resolution, travel = false) {
  if (resolution >= 0.6 && !travel) return resolution
  const cap = Math.sqrt(1560000 / Math.max(1, width * height))
  return Math.max(resolution, Math.min(1, resolution * 2, cap))
}

// On a severely overloaded renderer the detailed stop can take longer
// than the pause to read a sign. Give the street a single sharper sample
// from the warm movement programs before paying to switch pipelines.
// Only a fresh bout of low-resolution movement can arm this delay.
export function restPreview() {
  let armed = false,
    until = 0
  return (t, pixels, budget, moving, eligible) => {
    if (!eligible || !budget.slow) {
      armed = false
      until = 0
    } else if (moving) {
      armed = budget.scale < 0.6
      until = 0
    } else if (budget.resting && armed) {
      if (!until) until = t + 4200
      if (t < until) return Math.min(0.7, Math.sqrt(455000 / Math.max(1, pixels)))
      armed = false
    }
    return 0
  }
}
