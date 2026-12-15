import { paddock } from './club/paddock.js'
import { badges } from './club/courses.js'
import { director } from './club/director.js'
import { souvenir } from './lithograph.js'
import { wrap, clamp } from '../land.js'
import { infrastructure } from './rightOfWay.js'
import { pose } from './tape.js'
import { crossings } from './crossings.js'
import { tripAtlas } from './tripAtlas.js'
import { picture, lookAt } from './plates.js'
import { journal } from './journal.js'
import { roadCue } from './cue.js'
import { wayfinder, contactDirection, odometer, plateFor } from './wayfinder.js'
import { touring } from './touring.js'
import { exitId, townAfter, compass } from './guideposts.js'
import { trafficSide } from './surface.js'
import { roam } from './itinerary.js'
import {
  packPlan,
  estimate,
  lengthText,
  drivingTime,
  exitAt,
  kmText,
  startLabel,
  arrival,
  planTrip,
  playerOnRoad,
  nearExit,
  crossRoute,
  typeOfSpan,
} from './drives.js'

const $ = (id) => document.getElementById(id)
const { floor, round, min, max } = Math
const serial = (n) => String(n + 1).padStart(2, '0')
const flag = (el, b) => el.setAttribute('aria-pressed', String(!!b))
const tiny = '  ·  '
const arrow =
  '<svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true"><path d="M1 8h14M9 2l6 6-6 6"/></svg>'
const reverse = '<svg viewBox="0 0 22 20" aria-hidden="true"><path d="M2 6h18l-4-4m4 12H2l4 4"/></svg>'
const shield = (r) => '<span class="rbRoad" style="background:' + r.codeColour + '">' + r.code + '</span>'
const measured = (net, plan) => lengthText(plan.distance) + tiny + '≈ ' + drivingTime(estimate(plan, net))
export function milepost(q) {
  if (!q) return ''
  return plateFor(q).code + ' · ' + contactDirection(q) + ' · ' + odometer(q)
}

export function driverBook({ p, settings, menu, relief, show, say, walk, move, depart, atlas }) {
  const net = infrastructure()
  const ledger = journal(net, (text, site) => {
    if (site) {
      lastBridge = site.id
      spanIndex = site.id
    }
    say(text)
  })
  const finder = wayfinder(net)
  const scenic = touring(net)
  const club = director({ net, p, settings, ledger, depart, menu, finder, show, say })
  const cue = roadCue({ net, p, say, finder, show, ledger, walk, club })
  const tabs = [...document.querySelectorAll('[data-rb-tab]')]
  const cover = $('rbCover'),
    page = $('roadBook'),
    list = $('rbChoices')
  const results = paddock({
    club,
    p,
    menu,
    net,
    say,
    redraw: () => populate(true),
    resume: () => showTab('rally'),
  })
  const press = souvenir($('rbProof'), net)
  $('rbPrint').onclick = () => press.show(crossings[spanIndex], ledger.archive[spanIndex])
  const from = $('rbFrom'),
    to = $('rbTo')
  const stopList = net.interchanges.slice().sort((a, b) => a.name.localeCompare(b.name))
  const map = tripAtlas({ canvas: $('rbSheet'), net, p, relief, choose, ledger })
  let base = null,
    mode = 'drives',
    which = 0,
    spanIndex = 0,
    lastBridge = null,
    side = 1
  let faceMap = false,
    plan,
    kit,
    pickingStart = false,
    source = null,
    dest = null
  function save() {
    ledger.save()
  }
  addEventListener('pagehide', save)
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) save()
  })

  function current() {
    if (base && source === -1) {
      const c = p.cruise
      // The figure in the planner is the distance still to drive,
      // starting at the actual axle and respecting the next exit.
      if (c?.motorway && c.plan.to === dest && !c.finished) {
        const legs = c.plan.legs.slice(c.index).map((g) => ({ ...g, at: 0 }))
        const first = legs[0]
        first.start += c.t * first.dir
        first.length -= c.t
        first.enter = false
        first.v = base.v * first.dir
        let distance = 0
        for (let g of legs) {
          g.at = distance
          distance += g.length
        }
        return { from: null, to: dest, distance, legs, elapsed: 0 }
      }
    }
    return planTrip(net, source, dest, base)
  }
  function routeOptions() {
    const previousSource = source,
      previous = dest
    from.replaceChildren()
    to.replaceChildren()
    if (base) from.add(new Option('Here', -1))
    for (let t of stopList) {
      const r = net.roads[t.r]
      const text = t.name + ' · ' + r.course.code + ' / ' + exitAt(net, t).number
      from.add(new Option(text, t.i))
      to.add(new Option(text, t.i))
    }
    from.value = previousSource
    to.value = previous
  }
  function controls() {
    from.value = source
    to.value = dest
    $('rbSwap').disabled = source === -1
    flag($('rbA'), pickingStart)
    flag($('rbB'), !pickingStart)
    const exiting = source === -1 && !base?.r.closed && !base?.r.link.to
    for (let q of to.options) {
      q.disabled = exiting && Number(q.value) !== base.r.link.node.i
    }
    $('rbB').disabled = exiting
    $('rbInstruction').textContent = exiting
      ? 'Leaving the motorway'
      : pickingStart
        ? 'Pick a starting point'
        : 'Pick a destination'
  }
  function setTown(k, isStart, keep = false) {
    if (k === -1 && !base) return
    const exit = source === -1 && !base.r.closed && !base.r.link.to
    if (exit && !isStart && k !== base.r.link.node.i) {
      $('rbInstruction').textContent = 'Choose a new starting point first'
      return
    }
    if (k === -1) isStart = true
    if (isStart) {
      if (k === dest) dest = source >= 0 ? source : net.interchanges.find((t) => t.i !== k).i
      source = k
    } else {
      if (source === k) source = dest
      dest = k
    }
    if (source === -1 && !base.r.closed && !base.r.link.to) dest = base.r.link.node.i
    pickingStart = false
    populate(keep)
  }
  function choose(item) {
    if (item.kind === 'span') {
      spanIndex = item.t.c.id
      if (mode !== 'spans') showTab('spans')
      else {
        faceMap = false
        populate()
      }
      return
    }
    if (item.kind === 'change') {
      map.open(item.t.node.x, item.t.node.z, 0.267)
      $('rbInstruction').textContent = item.t.name
      return
    }
    if (mode !== 'plan') {
      source = base ? -1 : nearExit(net, p.x, p.z, wrap)
      dest = item.t.k >= 0 ? item.t.k : dest
      if (source === dest) source = net.interchanges.find((t) => t.i !== dest).i
      if (source === -1 && !base.r.closed && !base.r.link.to) dest = base.r.link.node.i
      showTab('plan')
      return
    }
    setTown(item.t.k, pickingStart, true)
  }
  $('rbA').onclick = () => {
    pickingStart = true
    controls()
  }
  $('rbB').onclick = () => {
    pickingStart = false
    controls()
  }
  $('rbFull').onclick = () => {
    menu.close()
    atlas()
  }
  $('rbSwap').onclick = () => {
    if (source >= 0) {
      ;[source, dest] = [dest, source]
      populate()
    }
  }
  from.onchange = () => setTown(+from.value, true)
  to.onchange = () => setTown(+to.value, false)
  $('rbFit').onclick = () => map.frame('route')
  $('rbWhole').onclick = () => map.frame('all')
  $('rbZoomIn').onclick = () => map.zoom(1.87)
  $('rbZoomOut').onclick = () => map.zoom(1 / 1.87)
  $('rbDriven').onchange = (e) => map.coverage(e.target.checked)
  $('rbView').onclick = () => {
    faceMap = !faceMap
    flip()
  }
  $('rbReverse').onclick = () => {
    side = -side
    populate()
  }
  $('rbSky').onclick = () => {
    const point = lookAt(crossings[spanIndex])
    menu.close()
    move(point)
    p.zoom = clamp(Math.tan((settings.fov * Math.PI) / 360) / Math.tan((point.fov * Math.PI) / 360), 1, 4)
    say(point.name + ' · Fly freely or open the road book for a crossing')
  }

  function listing(entries) {
    list.replaceChildren()
    const scenicList = mode === 'drives'
    const race = mode === 'rally'
    for (let [i, d] of entries.entries()) {
      const q = document.createElement('button')
      const number = serial(i)
      const winner = race && club.registerBook.best(d)
      const note = race
        ? winner
          ? badges[winner.medal]
          : lengthText(d.plan.distance)
        : scenicList
          ? lengthText(d.plan.distance)
          : net.roads[d.route].course.code + tiny + d.span + ' m'
      const checked = !race && !scenicList && ledger.archive[i]
      if (winner) q.dataset.medal = winner.medal
      const title = scenicList ? d.title : d.name
      q.innerHTML =
        '<canvas aria-hidden="true" width="176" height="100"></canvas><span><small><b>' +
        number +
        '</b>' +
        note +
        (checked ? '<span class="rbSeen" aria-label="Crossed">✓</span>' : '') +
        '</small><strong>' +
        title +
        '</strong></span>'
      q.title = title + ' · ' + note + (checked ? ' · Crossed' : '')
      picture(q.firstElementChild, scenicList ? d.photo : i, race ? 'rally' : scenicList)
      q.onclick = () => {
        if (race) club.selected = i
        else if (scenicList) which = i
        else if (i !== spanIndex) {
          spanIndex = i
          side = 1
        }
        faceMap = false
        populate()
      }
      list.append(q)
    }
  }
  function selected(index) {
    for (let [i, b] of [...list.children].entries()) flag(b, i === index)
    const el = list.children[index]
    bringIntoView(el)
  }
  if (typeof ResizeObserver === 'function')
    new ResizeObserver(() => {
      if (menu.open && !page.hidden && !list.hidden)
        bringIntoView(list.querySelector('[aria-pressed="true"]'))
    }).observe(list)
  function bringIntoView(el) {
    if (!el) return
    const r = el.getBoundingClientRect(),
      a = list.getBoundingClientRect()
    if (r.left < a.left - 1) list.scrollLeft -= a.left - r.left
    else if (r.right > a.right + 1) list.scrollLeft += r.right - a.right
    if (r.top < a.top - 1) list.scrollTop -= a.top - r.top
    else if (r.bottom > a.bottom + 1) list.scrollTop += r.bottom - a.bottom
  }
  function flip(keep = false) {
    const charted = mode === 'plan' || faceMap
    $('rbInset').hidden = !charted
    $('rbCaption').hidden = charted
    $('rbFrameLabel').hidden = mode === 'plan'
    $('rbPhotoLabel').hidden = charted
    $('rbView').lastElementChild.textContent = charted ? 'Photo' : 'Route map'
    if (!charted) return
    if (mode !== 'plan') $('rbInstruction').textContent = ''
    map.view(kit, keep ? false : 'route')
  }
  function instructions() {
    const list = $('rbItinerary')
    list.replaceChildren()
    const road = (r, label, info) => {
      const q = document.createElement('div')
      q.className = 'rbPortion'
      q.innerHTML = shield(r) + '<div><strong>' + label + '</strong><p>' + info + '</p></div>'
      list.append(q)
      return q.lastElementChild
    }
    for (let d of kit.itinerary) {
      const info = lengthText(d.length) + ' ' + d.direction.toLowerCase() + ' · Exit ' + d.label
      const row = road(d.course, d.course.name, info + '<br>' + d.until)
      for (let m of kit.spans)
        if (m.index === d.index) {
          const b = document.createElement('button')
          b.innerHTML =
            '<svg viewBox="0 0 14 14" aria-hidden="true"><path d="M7 1 13 7 7 13 1 7Z"/></svg>' + m.c.name
          b.onclick = () => {
            spanIndex = m.c.id
            side = m.dir
            showTab('spans')
          }
          row.append(b)
        }
    }
    if (!kit.itinerary.length) {
      const l = net.lanes[plan.legs[0].id].link
      road(l.from.road.course, 'Exit ' + exitId(l), lengthText(plan.distance) + ' to ' + l.node.name)
    }
    list.scrollLeft = list.scrollTop = 0
    $('rbSummary').textContent =
      ledger.entries +
      ' / ' +
      net.interchanges.length +
      ' districts · ' +
      kmText(ledger.distance) +
      ' traveled'
  }
  function preview() {
    if (mode === 'rally') {
      const item = club.current
      selected(item.index)
      picture(cover, item.index, 'rally')
      $('rbPhotoLabel').textContent = 'Trial ' + serial(item.index)
      $('rbKicker').textContent = item.sub
      $('rbName').textContent = item.name
      $('rbText').textContent = item.caption
    } else if (mode === 'drives') {
      const item = scenic[which]
      selected(which)
      picture(cover, item.photo, true)
      $('rbPhotoLabel').textContent = 'Drive ' + serial(which)
      $('rbKicker').textContent = startLabel(net, plan) + '  →  ' + arrival(net, plan)
      $('rbName').textContent = item.title
      $('rbText').textContent = item.caption
    } else if (mode === 'spans') {
      const c = crossings[spanIndex],
        r = net.roads[c.route],
        entry = ledger.archive[c.id]
      selected(c.id)
      picture(cover, c.id)
      const forward = compass(r, c.s, side)
      $('rbPhotoLabel').textContent = 'Bridge ' + serial(c.id)
      $('rbKicker').textContent = r.course.name + tiny + typeOfSpan(c)
      $('rbName').textContent = c.name
      $('rbText').textContent =
        'Cross the ' +
        c.span +
        ' m main span heading ' +
        forward.toLowerCase() +
        ', then follow ' +
        r.course.code +
        ' to ' +
        arrival(net, plan) +
        '.'
      $('rbReverse').innerHTML = reverse + forward
      $('rbReverse').setAttribute('aria-label', 'Reverse the crossing. Now heading ' + forward)
      $('rbPrint').disabled = !entry
      $('rbPrint').textContent = entry ? 'Make a print' : 'Print locked'
      $('rbEntry').textContent = entry
        ? entry.visits +
          ' crossing' +
          (entry.visits === 1 ? '' : 's') +
          ' · ' +
          (entry.mode === 'Cruise' ? 'Auto drive' : entry.mode)
        : 'Cross the main span to earn a print.'
    }
    $('rbMiles').textContent =
      mode === 'rally'
        ? lengthText(plan.distance) + tiny + club.current.gates.length + ' gates'
        : measured(net, plan)
    $('rbStrip').innerHTML = kit.roads.map((n) => shield(net.roads[n].course)).join(arrow)
  }
  function actions() {
    const time = drivingTime(estimate(plan, net))
    const bridge = kit.spans.length
    const sourceName =
      mode === 'plan'
        ? lengthText(plan.distance) + ' · ≈ ' + time
        : bridge
          ? bridge + (bridge === 1 ? ' bridge' : ' bridges')
          : 'Via ' + kit.itinerary[0].until
    const target =
      mode === 'plan'
        ? bridge
          ? bridge + ' bridge' + (bridge === 1 ? '' : 's')
          : ''
        : mode === 'spans'
          ? net.roads[crossings[spanIndex].route].course.code + ' · ' + crossings[spanIndex].span + ' m'
          : kit.itinerary.length > 1
            ? kit.itinerary.length - 1 + ' change' + (kit.itinerary.length === 2 ? '' : 's')
            : 'No transfers'
    $('rbActionsInfo').innerHTML = '<b>' + sourceName + '</b>' + target
  }
  function populate(keep = false) {
    const planner = mode === 'plan'
    if (planner) {
      controls()
      plan = current()
      if (!plan) {
        dest = source === -1 ? base.r.link?.node?.i : net.interchanges.find((d) => d.i !== source).i
        plan = current()
        controls()
      }
    } else if (mode === 'spans') plan = crossRoute(net, crossings[spanIndex], side)
    else if (mode === 'rally') plan = club.current.plan
    else plan = scenic[which].plan
    kit = packPlan(net, plan)
    kit.here = planner && source === -1
    $('rbReverse').hidden = $('rbExplorer').hidden = mode !== 'spans'
    $('rbAbout').hidden = planner
    if (planner) instructions()
    else preview()
    results.actions(mode === 'rally')
    if (mode !== 'rally') actions()
    flip(keep)
  }
  function go(how) {
    const same = mode === 'plan' && source === -1
    if (!plan?.legs.length) return
    const label = arrival(net, plan)
    const current = same && p.mode === 'drive' && p.cruise?.motorway && p.cruise.plan.to === plan.to
    const continuing =
      current && ((how === true && !p.cruise.passenger) || (how === 'coach' && p.cruise.passenger))
    if (!continuing) {
      ledger.reset()
      depart(plan, how, same)
      finder.remember(plan)
    }
    menu.close()
    say(
      how === 'coach'
        ? 'Coach to ' + label + ' · C change seat · X walk · R skip ahead'
        : how
          ? 'Auto drive to ' + label + ' · Steer to take over'
          : 'Driving to ' +
            label +
            (p.directSteer ? ' · R for auto drive' : ' · A D for lanes · Hold right to exit'),
    )
  }
  for (let [id, how] of [
    ['rbCoach', 'coach'],
    ['rbCruise', true],
    ['rbHand', false],
  ])
    $(id).onclick = () => go(how)

  function showTab(value, keep = false) {
    mode = value
    faceMap = false
    page.dataset.panel = value
    for (let el of tabs) flag(el, value === el.dataset.rbTab)
    const planner = value === 'plan'
    $('rbPlanner').hidden = !planner
    list.hidden = planner
    if (planner) {
      routeOptions()
    } else listing(value === 'rally' ? club.stages : value === 'drives' ? scenic : crossings)
    populate(keep)
  }
  for (let t of tabs) t.onclick = () => showTab(t.dataset.rbTab)

  function open(options = {}) {
    if (!$('rbProof').hidden) press.close()
    results.close()
    const opts = options || {}
    if (opts.index != null) club.selected = opts.index
    club.car = p.model
    base = playerOnRoad(p)
    ledger.save()
    $('rbCount').textContent = ledger.count + ' / ' + crossings.length
    $('rbCovered').innerHTML =
      '<b>' + (ledger.coverage / 1000).toFixed(1) + '</b> / ' + round(ledger.total / 1000) + ' km explored'
    const goal = base ? p.highwayGoal : null
    const local = nearExit(net, p.x, p.z, wrap)
    if (base && !base.r.closed && !base.r.link.to) {
      source = -1
      dest = base.r.link.node.i
    } else if (base) {
      source = -1
      const route = base.r.closed ? base.r : base.r.link.to.road
      const dir = base.r.closed ? trafficSide(base) : base.r.link.to.side
      const s = base.r.closed ? base.s : base.r.link.to.s
      dest = goal ?? townAfter(route, s, dir, 911).k.i
    } else {
      if (source == null || source < 0) source = local
      if (dest == null || source === dest) dest = source === 11 ? 12 : 11
    }
    if (opts.span != null) {
      spanIndex = opts.span
      side = opts.dir || 1
    }
    if (opts.portal != null && !(base && !base.r.closed && !base.r.link.to)) {
      if (source === opts.portal) dest = 11 === source ? 12 : 11
      else dest = opts.portal
    }
    if (opts.drive != null) which = opts.drive
    pickingStart = false
    showTab(
      opts.panel ||
        (opts.span != null
          ? 'spans'
          : opts.portal != null || goal != null
            ? 'plan'
            : p.trial
              ? 'rally'
              : 'drives'),
    )
    if (opts.result) results.render(opts.result)
  }
  function fast(q) {
    const snap = q.roadway
    const r = net.lanes[snap.r]
    const plan = roam({ r, s: snap.s, v: r.closed ? Math.sign(snap.v) * 10.13 : 0 })
    plan.slot = 2
    plan.rolling = r.closed
    ledger.reset()
    depart(plan, true, false)
    finder.remember(plan)
    menu.close()
    say('Cruising · Steer to take over')
  }
  function draw(q) {
    const live = finder.read(p, q)
    cue.draw(live)
    return live
  }
  function travel(dt) {
    ledger.advance(p, settings, dt)
    if (p.trial) club.finish()
  }
  return {
    open,
    fast,
    draw,
    travel,
    ledger,
    finder,
    cue,
    map,
    club,
    get plan() {
      return plan
    },
  }
}
