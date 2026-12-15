import { pitches } from './fair.js'
import { card } from './postcard.js'
import { freeChoice, tableNames, album, prizes, product, picked } from './supper.js'
import { issue, prepareGuide, picnicPlan, release } from './picnic.js'
const $ = (id) => document.getElementById(id)
const pad = (t) => String(t).padStart(2, '0')
export function invitations({ p, game, go, pin, say }) {
  const menu = $('menu'),
    leaf = $('recipeList')
  let index = 0,
    captured = false
  const canvas = $('tableCard')
  const current = () => p.cafeSeat?.lunch
  const listed = () => (index < 0 ? album().last : album().entries[index])
  const live = () => current()?.note.i === index
  const status = (s) => ($('printStatus').textContent = s)
  function paint(to = canvas, saving = false) {
    const record = listed()
    const shot = captured && live() ? game : null
    card(to, index, record, shot, saving)
    if (saving) return
    const d = prizes[index] || freeChoice
    to.setAttribute(
      'aria-label',
      d.title +
        ' · ' +
        (shot
          ? 'Picture from the table'
          : (d.n || record?.list.map((x) => x.model)).map(product).join(', ')),
    )
    $('tableLegend').textContent = record ? tableNames[record.square] : 'Invitation ' + pad(index + 1)
    $('cardPhoto').textContent = captured ? 'Illustration' : 'Use my view'
    $('cardPhoto').hidden = !live()
  }
  function titles() {
    leaf.replaceChildren()
    const earned = album().entries
    for (let item of prizes)
      leaf.add(
        new Option(pad(item.i + 1) + '  ' + item.title + (earned[item.i] ? '  ✓' : ''), String(item.i)),
      )
    if (album().last?.i === -1) leaf.add(new Option('Your own selection', '-1'))
    $('tableCount').textContent = album().count + ' / ' + prizes.length
    leaf.value = String(index)
  }
  function refresh(i) {
    if (i === -1 && album().last?.i !== -1) i = 0
    index = i
    captured = false
    const meal = live()
    const note = listed()
    const d = prizes[i] || freeChoice
    const guide = prepareGuide(p, i)
    leaf.value = String(index)
    $('tableNote').textContent = '“' + d.note + '”'
    $('tableHost').textContent =
      d.host + (prizes[i] ? '  /  ' + pitches.find((row) => row[4] === d.host)[0] : '  /  market society')
    const done = note && meal
    const wanted = note && i === -1 ? note.list.map((x) => x.model) : d.n
    const supplied = done || i === -1 ? note.list : p.picnic?.list || []
    const list = $('leafIcons')
    list.replaceChildren()
    for (let key of wanted) {
      const entry = document.createElement('span')
      entry.textContent = product(key)
      if (supplied.some((s) => s.model === key)) {
        entry.className = 'packed'
        entry.setAttribute('aria-label', entry.textContent + ' packed')
      }
      list.append(entry)
    }
    const travel = $('basketGo')
    const incompatible = guide && !guide.compatible
    let help
    if (done) {
      help =
        (current().fresh ? 'New card. ' : '') +
        'Table ' +
        (note.table + 1) +
        ' at ' +
        tableNames[note.square] +
        '. Save the illustration or print your view from this seat.'
    } else if (!guide) {
      help = 'Your last arrangement. Use the arrows to choose one of the twelve market invitations.'
    } else if (incompatible) {
      help =
        'Your basket holds ' +
        picked(p.picnic.list).toLowerCase() +
        '. Use those for your own picnic, or empty the basket to follow this list.'
    } else if (!guide.n.length) {
      help = 'Your basket is ready. Sit on an empty terrace chair to set the table and collect this print.'
    } else {
      const prefix = note ? 'Collected at ' + tableNames[note.square] + '. ' : ''
      help =
        prefix +
        'Face a tray and use ' +
        (matchMedia('(pointer:coarse)').matches ? 'Pack' : 'X') +
        '. Take all three to an empty chair on a café terrace.'
    }
    $('tableTask').textContent = help
    const disabled = done || !guide?.next || incompatible
    travel.hidden = !!disabled
    $('basketPin').hidden = !!disabled
    $('basketBack').hidden = !done
    if (!disabled) {
      travel.textContent = guide.n.length ? 'Visit ' + guide.next.name : 'Go to a free chair'
      const select = (direct) => {
        issue(p, i)
        menu.close()
        if (direct) go(guide.next)
        else pin(guide.next)
        say(
          (direct ? '' : 'Pinned · ') +
            guide.next.name +
            ' · ' +
            (guide.n.length ? 'Look at ' + product(guide.next.product).toLowerCase() : 'Sit to serve'),
        )
      }
      travel.onclick = () => select(true)
      $('basketPin').onclick = () => select(false)
    }
    $('basketEmpty').hidden = !p.picnic?.list?.length && !Number.isInteger(p.picnicGoal)
    $('viewLast').hidden = !album().last || i === album().last.i
    status('')
    paint()
  }
  $('cardPhoto').onclick = () => {
    captured = !captured
    paint()
  }
  $('cardSave').onclick = () => {
    const title = prizes[index]?.title || 'My picnic'
    const a = document.createElement('a')
    status('Preparing print…')
    try {
      const to = document.createElement('canvas')
      paint(to, true)
      a.download = 'Meridian - ' + title + (captured ? ' - photograph' : '') + '.jpg'
      to.toBlob(
        (blob) => {
          if (!blob) {
            status('Could not prepare the print.')
            return
          }
          const url = URL.createObjectURL(blob)
          a.href = url
          a.click()
          status('Print ready · 2700 × 1848')
          setTimeout(() => URL.revokeObjectURL(url), 60000)
        },
        'image/jpeg',
        0.974,
      )
    } catch {
      status('Could not prepare the print.')
    }
  }
  const turn = (k) => {
    const n = leaf.options.length
    refresh(Number(leaf.options[(leaf.selectedIndex + k + n) % n].value))
  }
  $('previousMenu').onclick = () => turn(-1)
  $('nextMenu').onclick = () => turn(1)
  $('basketEmpty').onclick = () => {
    release(p)
    refresh(index)
    status('Basket emptied.')
  }
  $('viewLast').onclick = () => {
    if (album().last) refresh(album().last.i)
  }
  leaf.onchange = () => refresh(Number(leaf.value))
  window.addEventListener('keydown', (e) => {
    if (!menu.open || $('tableBook').hidden || e.metaKey || e.ctrlKey || e.altKey || e.repeat) return
    if (e.code === 'Digit4') {
      e.preventDefault()
      e.stopImmediatePropagation()
      menu.close()
      return
    }
    if (e.target.tagName === 'SELECT') return
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault()
      turn(e.key === 'ArrowLeft' ? -1 : 1)
    }
  })
  return function show(meal) {
    if (!meal) meal = current()
    if (meal) meal.opened = true
    titles()
    const suggested = prizes.find((d) => !album().entries[d.i])?.i ?? 0
    refresh(meal?.note.i ?? picnicPlan(p)?.type?.i ?? suggested)
  }
}
