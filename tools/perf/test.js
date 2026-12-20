import { installTrace } from './trace.js'
import { cadence, compare } from './cadence.js'
import { validateRoute } from './sections.js'

function expect(condition, label) {
  if (!condition) throw Error(label)
}
function close(a, b) {
  return Math.abs(a - b) < 1e-6
}

function mock() {
  let time = 0,
    callback = null,
    calls = 0,
    watched = false
  let tasks = []
  class GL {
    drawArrays() {
      calls++
      return 131
    }
    drawElements() {
      calls++
    }
    drawArraysInstanced() {
      calls++
    }
    drawElementsInstanced() {
      calls++
    }
    bufferData() {
      calls++
    }
    bufferSubData() {
      calls++
    }
    texImage2D() {
      calls++
    }
    linkProgram() {
      calls++
    }
    getParameter() {
      calls++
      return 331
    }
  }
  const listeners = new Map()
  const doc = {
    hidden: false,
    addEventListener: (k, h) => listeners.set(k, h),
    removeEventListener: (k, h) => {
      if (listeners.get(k) === h) listeners.delete(k)
    },
  }
  class Observer {
    static supportedEntryTypes = ['longtask']
    observe() {
      watched = true
    }
    takeRecords() {
      return tasks
    }
    disconnect() {
      watched = false
    }
  }
  const win = {
    WebGL2RenderingContext: GL,
    document: doc,
    PerformanceObserver: Observer,
    performance: { now: () => time },
    requestAnimationFrame: (fn) => {
      callback = fn
      return 1
    },
    cancelAnimationFrame: () => {
      callback = null
    },
  }
  win.top = win
  const originals = Object.getOwnPropertyDescriptors(GL.prototype)
  let device = new GL()
  function draw() {
    expect(device.drawArrays(4, 0, 12) === 131, 'intercept changed native return')
    device.drawElements(5, 8, 0, 0)
    device.drawArraysInstanced(6, 1, 9, 2)
    device.drawElementsInstanced(4, 18, 0, 0, 30)
    device.bufferData(1, 1024, 2)
    device.bufferData(1, new Uint32Array(30), 2, 3, 11)
    device.bufferSubData(1, 0, new Uint8Array(350), 50)
    device.texImage2D()
    device.linkProgram()
    expect(device.getParameter(1) === 331, 'query return changed')
  }
  function tick(dt) {
    time += dt
    callback(time)
  }
  function check() {
    expect(!callback && !watched && !listeners.size && !win.__meridianFrameTrace, 'observer not restored')
    for (let [name, d] of Object.entries(originals))
      expect(GL.prototype[name] === d.value, 'prototype altered after finish')
  }
  return {
    win,
    listeners,
    tick,
    draw,
    tasks,
    check,
    get calls() {
      return calls
    },
  }
}

export function verifyTrace() {
  let tested = 0
  for (let hz of [24, 30, 48, 50, 60, 72, 75, 90, 120, 144, 165, 240]) {
    for (let gl of [false, true]) {
      const w = mock()
      installTrace({ gl }, w.win)
      installTrace({ gl }, w.win)
      const tracker = w.win.__meridianFrameTrace
      w.tick(490)
      tracker.mark('path')
      w.tick(81)
      for (let i = 0; i < hz * 4; i++) {
        w.draw()
        w.tick(1000 / hz)
      }
      tracker.mark('')
      w.tick(300)
      tracker.mark('turn')
      w.tick(51)
      for (let j = 0; j < 100; j++) {
        w.draw()
        w.tick(j === 97 ? 121 : 16)
      }
      w.tasks.push({ startTime: 1400, duration: 70 })
      const raw = tracker.finish()
      const result = cadence(raw, { targetHz: hz })
      const path = result.sections.path
      expect(close(path.averageFps, hz) && close(path.slowOnePercentFps, hz), 'wrong rate ' + hz)
      expect(path.missedBudget === 0 && path.frames === hz * 4, 'section boundary')
      expect(
        result.sections.turn.over100 === 1 && close(result.sections.turn.slowOnePercentFps, 1000 / 121),
        'dropped slow interval',
      )
      expect(result.combined.frames === 100 + hz * 4, 'included screenshot gap')
      expect(raw.tasks.length === 1 && raw.tasks[0].ms === 70, 'lost long task')
      expect(w.calls === 10 * (100 + hz * 4), 'native calls changed')
      if (gl) {
        expect(path.webgl.activeFrames === hz * 4, 'empty draws')
        for (let [key, value] of Object.entries({
          draws: 4,
          triangles: 204,
          uploads: 4,
          bytes: 1368,
          links: 1,
          queries: 1,
        })) {
          expect(close(path.webgl[key].mean, value), key + ' count')
        }
      } else expect(path.webgl === undefined, 'inactive GL collected')
      w.check()
      tested++
    }
  }
  const w = mock()
  installTrace({ gl: true, capacity: 32 }, w.win)
  const capture = w.win.__meridianFrameTrace
  capture.mark('one')
  w.tick(1)
  for (let i = 0; i < 8; ++i) w.tick(16)
  w.win.document.hidden = true
  w.listeners.get('visibilitychange')()
  for (let i = 0; i < 3; i++) w.tick(1000)
  w.win.document.hidden = false
  w.listeners.get('visibilitychange')()
  w.listeners.get('webglcontextlost')()
  w.tick(270)
  for (let i = 0; i < 40; i++) w.tick(16)
  capture.mark('empty')
  const data = capture.finish(),
    report = cadence(data)
  w.check()
  expect(report.truncated && data.frames.length === 32, 'capture length')
  expect(
    report.excluded === 2 && report.contextLosses === 1 && report.visibilityEvents === 2,
    'visibility handling',
  )
  expect(
    report.sections.empty.frames === 0 && report.combined.frameMs.max === 16,
    'hidden intervals in stats',
  )
  const setup = { engine: 'test', route: '/', scenario: 'repeat' }
  const self = compare({ setup, summary: report }, { setup, summary: report })
  expect(self.comparable && self.report[0].changes.p95ms.delta === 0, 'bad comparison')
  expect(
    !compare({ setup }, { setup: { ...setup, route: '/other' } }).comparable,
    'matched incompatible runs',
  )
  const x = { name: 'run', ms: 2222, keys: ['Shift', 'w'] }
  for (const bad of [
    [],
    [x, x],
    [{ ...x, ms: -1 }],
    [{ ...x, keys: ['w', 'w'] }],
    [{ ...x, click: [2, 0] }],
  ]) {
    let error = false
    try {
      validateRoute(bad)
    } catch {
      error = true
    }
    expect(error, 'accepted invalid route')
  }
  return {
    replays: tested,
    invalidRoutesRejected: 5,
    overflow: report.truncated,
    hiddenIntervalsExcluded: report.excluded,
    methodsRestored: true,
  }
}

if (typeof process !== 'undefined' && process.argv[1]?.endsWith('/tools/perf/test.js')) {
  console.log(JSON.stringify(verifyTrace(), null, 2))
}
