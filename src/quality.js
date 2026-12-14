// The first draw may pay for shader translation, texture uploads and
// changes of scene. Only a run of slow frames should change graphics
// tier. Never count a skipped idle frame as a fast draw.
export function adaptation() {
  let level = 0,
    still = 0.7,
    bad = 0,
    good = 0,
    hold = 0,
    probe = 0,
    underLoad = false
  let heavy = 0,
    overrun = 0,
    normal = 0,
    interval = 2400,
    resting = true
  return (dt, moving, pixels, held = false) => {
    const levels = [1, 0.82, 0.68, 0.54, 0.44, Math.min(0.4, Math.sqrt(110000 / Math.max(1, pixels)))]
    const prior = resting
    still = moving ? 0 : still + Math.min(0.12, dt)
    resting = still > 0.64
    if (!held) {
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
      else if (!held && normal > 6 && dt < 0.023) level = 0
      bad = good = 0
      return { scale: 1, resting, slow: underLoad, interval }
    }
    if (!held) {
      if (heavy >= 2) {
        level = underLoad ? 5 : Math.min(5, Math.max(3, level + 1))
        hold = 4
        bad = good = 0
      } else if (hold > 0) hold--
      else {
        bad = dt > 0.039 ? bad + 1 : 0
        good = dt < 0.0208 ? good + 1 : 0
        if (bad >= 4 && level < 5) {
          level = Math.min(5, level + (dt > 0.067 ? 2 : 1))
          bad = 0
          hold = 5
        }
        if (good >= (level === 3 ? 110 : level > 3 ? 38 : 52) && level > 0) {
          level--
          good = 0
          hold = 9
        }
      }
    }
    return { scale: levels[level], resting, slow: underLoad, interval }
  }
}
