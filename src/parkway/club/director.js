import { courses } from './courses.js'
import { register } from './records.js'
import { issue } from './timing.js'
const $ = (id) => document.getElementById(id)
// Competition state is separate from driving directions. Returning to
// free travel restores the player's light and weather, while leaving
// the actual car where the run ended.
export function director({ net, p, settings, ledger, depart, menu, finder, show, say }) {
  const stages = courses(net)
  const registerBook = register()
  let saved = null,
    previous = null
  let selected = 0,
    car = p.model,
    trace = registerBook.swatch()
  function apply(preset) {
    Object.assign(settings, preset)
    $('weather').selectedIndex = settings.weather
    $('tod').value = settings.hour
    $('cycle').value = settings.cycle
  }
  function retire() {
    if (!p.trial) return
    p.trial = null
    p.assist = null
    if (saved) apply(saved)
    saved = null
    net.traffic?.reset()
  }
  function start(index = selected, model = car, ghost = trace) {
    retire()
    const course = stages[index]
    selected = index
    car = model
    p.model = model
    saved = { hour: settings.hour, weather: settings.weather, cycle: settings.cycle }
    ledger.reset()
    depart(course.plan, false, false)
    apply({ hour: course.hour, weather: course.weather, cycle: 0 })
    finder.remember(null)
    p.highwayGoal = null
    p.lastLook = p.now
    p.driveCam = 3
    p.rig = null
    p.pitch = -0.121
    p.v = 0
    p.trial = issue(course, p.model, p.paint, registerBook.ghost(course, model))
    p.trial.showGhost = ghost
    p.trial.retire = retire
    net.traffic?.reset()
    if (menu.open) menu.close()
    return p.trial
  }
  function finish() {
    const a = p.trial
    if (!a || (a.status !== 'done' && a.status !== 'out') || menu.open) return
    const record = registerBook.score(a)
    p.resultBell = record.entry ? (record.entry.medal === 3 ? 'gold' : 'in') : 'out'
    const key = a.course.index
    previous = {
      ...record,
      course: a.course,
      at: a.at,
      model: a.model,
      status: a.status,
      elapsed: a.elapsed,
      errors: a.errors,
      time: a.time,
      title: a.title,
      splits: a.splits,
    }
    p.v = 0
    p.braking = true
    retire()
    selected = key
    car = a.model
    show({ panel: 'rally', result: previous })
  }
  function restart() {
    if (!p.trial) return false
    start(p.trial.course.index, p.trial.model, p.trial.showGhost)
    return true
  }
  return {
    stages,
    registerBook,
    start,
    retire,
    restart,
    finish,
    get selected() {
      return selected
    },
    set selected(i) {
      selected = i
    },
    get current() {
      return stages[selected]
    },
    get car() {
      return car
    },
    set car(i) {
      car = i
    },
    get ghost() {
      return trace
    },
    set ghost(on) {
      trace = registerBook.swatch(on)
    },
    get previous() {
      return previous
    },
  }
}
