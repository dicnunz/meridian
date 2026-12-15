import { models } from '../../garage.js'
import { clock, number, difference, badges, names, penalties, badgeInk } from './courses.js'
import { targets } from './records.js'
import { picture } from '../plates.js'
import { lengthText } from '../drives.js'
import { award } from './award.js'
const $ = (id) => document.getElementById(id)
const text = (id, s) => ($(id).textContent = s)
export function paddock({ club, p, menu, net, say, redraw, resume }) {
  const paper = $('rbPodium')
  const classes = $('rbModel')
  const archive = club.registerBook
  const card = $('rbBest')
  const medals = $('rbRallyDetails')
  const replay = $('rbFollow')
  const start = $('rbTimeTrial')
  const retry = $('mcTry'),
    next = $('mcNext')
  const print = $('mcPrint'),
    seal = $('mcPrize')
  const latest = () => archive.read(club.current, club.car)
  let previous = null
  function actions(racing) {
    for (let id of ['rbActionsInfo', 'rbCoach', 'rbHand', 'rbCruise']) $(id).hidden = racing
    medals.hidden = start.hidden = $('rbChoose').hidden = !racing
    replay.hidden = card.hidden = !racing
    if (!racing) return
    classes.selectedIndex = club.car
    const course = club.current
    const pb = latest()
    const times = targets(course, club.car)
    for (let q of medals.children) {
      const n = Number(q.dataset.class)
      q.lastElementChild.textContent = clock(times[n], 0)
      q.classList.toggle('mcEarned', pb?.medal === n)
    }
    card.hidden = !pb
    if (pb) {
      card.firstElementChild.textContent = 'Best'
      card.lastElementChild.textContent = clock(pb.time)
    }
    replay.hidden = !pb?.path
    replay.setAttribute('aria-pressed', String(!!club.ghost))
    start.firstElementChild.textContent = p.trial?.course === course ? 'Restart' : 'Start trial'
  }
  for (let [i, name] of models.entries()) classes.add(new Option(name, String(i)))
  classes.onchange = () => {
    club.car = classes.selectedIndex
    actions(true)
  }
  replay.onclick = () => {
    club.ghost = !club.ghost
    if (p.trial) p.trial.showGhost = club.ghost
    actions(true)
  }
  start.onclick = () => club.start()
  card.onclick = () => {
    const item = latest()
    if (!item) return
    render({ course: club.current, status: 'done', entry: item, model: club.car, ...item, archive: true })
  }
  function close() {
    if (paper.hidden) return
    paper.hidden = true
    for (let el of paper.parentElement.children) if (el !== paper) el.inert = false
    previous = null
  }
  $('mcBack').onclick = () => {
    close()
    resume()
    start.focus({ preventScroll: true })
  }
  retry.onclick = () => {
    close()
    club.start()
  }
  next.onclick = () => {
    if (club.selected === club.stages.length - 1 || !previous.entry) {
      $('mcBack').click()
      return
    }
    close()
    club.selected++
    resume()
    start.focus({ preventScroll: true })
  }
  document.addEventListener(
    'keydown',
    (e) => {
      if (!menu.open || paper.hidden || paper.parentElement.hidden || e.metaKey || e.ctrlKey || e.altKey)
        return
      if (e.code === 'Backspace' || e.code === 'Escape') {
        e.preventDefault()
        e.stopPropagation()
        if (e.repeat) return
        if (e.code === 'Escape') $('mcBack').click()
        else retry.click()
      }
    },
    true,
  )

  function table(r) {
    const data = r.entry?.splits || r.splits
    const old = r.old
    const table = $('mcTable')
    const rows = [
      '<thead><tr><th>Gate</th><th>km/h</th><th>Time</th><th>' +
        (old ? 'Δ best' : 'Split') +
        '</th></tr></thead><tbody>',
    ]
    for (let [i, s] of data.entries()) {
      const g = r.course.gates[i]
      const title = g.lane === 3 ? 'Exit ' + g.code : names[g.lane]
      const prior = old?.splits[i]?.time
      const last = i > 0 ? data[i - 1].time : 0
      const change = Number.isFinite(prior) ? s.time - prior : null
      const tint = change == null ? '' : change <= 0 ? 'mcAhead' : 'mcBehind'
      rows.push(
        '<tr><td><small>' +
          number(i) +
          '</small> ' +
          title +
          (s.hit ? '' : ' <b>+3</b>') +
          '</td><td>' +
          Math.round(s.speed * 3.6) +
          '</td><td>' +
          clock(s.time) +
          '</td><td class="' +
          tint +
          '">' +
          (change == null ? (s.time - last).toFixed(2) : difference(change)) +
          '</td></tr>',
      )
    }
    table.innerHTML = data.length
      ? '<table>' + rows.join('') + '</tbody></table>'
      : '<p>No gates reached yet.</p>'
    table.scrollTop = 0
  }
  function render(r) {
    previous = r
    paper.hidden = false
    for (let el of paper.parentElement.children) if (el !== paper) el.inert = true
    const c = r.course
    const e = r.entry
    const pace = archive.read(c, r.model)
    const prize = e ? badges[e.medal] : 'Off course'
    const best = pace ? clock(pace.time) : '—'
    picture($('mcImage'), c.index, 'rally')
    text('mcStage', 'Trial ' + number(c.index) + ' / ' + club.stages.length)
    seal.className = e?.medal ? 'mcMedal' : ''
    seal.style.setProperty('--medal', badgeInk[e?.medal ?? 0])
    seal.textContent = prize
    text('mcTitle', c.name)
    text('mcVenue', models[r.model] + '  ·  ' + lengthText(c.plan.distance) + '  ·  ' + c.sub)
    text('mcElapsed', clock(r.time))
    text('mcRaw', clock(r.elapsed))
    text('mcFault', '+' + penalties * r.errors + ' s')
    text('mcHigh', best)
    let label = r.archive
      ? 'Personal best'
      : !e
        ? r.title
        : r.improved
          ? r.old
            ? 'New best  ·  ' + difference(r.time - r.old.time) + ' s'
            : 'First finish'
          : difference(r.time - pace.time) + ' s from best'
    if (e && r.saved === false) label += '  ·  Session only'
    text('mcCaption', label)
    print.hidden = !e
    print.disabled = false
    print.textContent = 'Save card'
    table(r)
    next.lastElementChild.hidden = !e || c.index === club.stages.length - 1
    next.firstElementChild.textContent = next.lastElementChild.hidden ? 'All trials' : 'Next trial'
    text('mcTry', r.archive ? 'Drive' : 'Retry')
    retry.focus({ preventScroll: true })
  }
  print.onclick = async () => {
    const item = previous
    if (!item?.entry || print.disabled) return
    print.disabled = true
    print.textContent = 'Printing…'
    try {
      const blob = await award(item, models[item.model])
      if (!blob) throw new Error('Could not make the timer card')
      const elem = document.createElement('a')
      elem.href = URL.createObjectURL(blob)
      elem.download = 'Meridian - ' + item.course.name + ' - ' + clock(item.time).replace(':', 'm') + '.png'
      document.body.append(elem)
      elem.click()
      elem.remove()
      setTimeout(() => URL.revokeObjectURL(elem.href), 60000)
      print.textContent = 'Save card'
    } catch {
      print.textContent = 'Try again'
    } finally {
      print.disabled = false
    }
  }
  return { close, render, actions }
}
