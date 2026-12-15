import { roomsGuide } from '../suites/directory.js'
import { listing } from './tastes.js'
import { viewer } from './handle.js'
import { guilds } from '../trades.js'
import { annotation, byline, titleOf } from './ticket.js'
import { capacity } from './cabinet.js'
import { waypoint } from './directory.js'
import { demonstration } from './try.js'

const { max, min, ceil, round, exp } = Math
const $ = (id) => document.getElementById(id)
const showText = (id, label) => ($(id).textContent = label)
const pageNo = (v) => String(v).padStart(2, '0')
const long = (n) => (n >= 999.6 ? (n * 0.001).toFixed(n < 10000 ? 2 : 1) + ' km' : Math.round(n) + ' m')

function make(type, copy, className) {
  const node = document.createElement(type)
  if (copy) node.textContent = copy
  if (className) node.className = className
  return node
}
// The guide uses the emblems painted on the projecting shop signs.
function signPlate(source, index, canvas, accent) {
  const tile = 944 + index,
    n = 54
  canvas.width = canvas.height = n
  const c = canvas.getContext('2d', { willReadFrequently: true })
  c.drawImage(source, (tile % 16) * 256 + 69, (tile >> 4) * 64 + 5, n, n, 0, 0, n, n)
  const im = c.getImageData(0, 0, n, n)
  const a = im.data
  for (let i = 0; i < a.length; i += 4) {
    const v = a[i]
    a[i] = accent ? 154 : 32
    a[i + 1] = accent ? 64 : 62
    a[i + 2] = accent ? 37 : 55
    a[i + 3] = v
  }
  c.putImageData(im, 0, 0)
}
function gazetteer({ directory, drawer, p, U, pin, go }) {
  const choices = $('tradeMarks'),
    field = $('searchTrade'),
    list = $('nearShops')
  let page = 0,
    trade = -1,
    rows = []
  const perPage = 14
  function entry({ r, d }) {
    const row = make('div', null, 'merchant')
    const where = make('div')
    where.append(make('strong', r.name), make('span', r.address + '  ·  ' + guilds[r.trade]))
    const distance = make('small', long(d))
    const links = make('div')
    const mark = make('button', 'Pin'),
      walk = make('button', 'Visit', 'visitStore')
    mark.setAttribute('aria-label', 'Pin ' + r.name + ' at ' + r.address)
    walk.setAttribute('aria-label', 'Visit ' + r.name + ' at ' + r.address)
    mark.onclick = () => pin(waypoint(r))
    walk.onclick = () => go(waypoint(r))
    links.append(mark, walk)
    row.append(where, distance, links)
    return row
  }
  function items() {
    const count = ceil(rows.length / perPage)
    page = min(max(0, count - 1), max(0, page))
    const visible = rows.slice(page * perPage, (page + 1) * perPage)
    list.replaceChildren(...visible.map(entry))
    if (!rows.length) list.append(make('p', 'No shops found. Try a different street or trade.'))
    list.scrollTop = 0
    showText('guidePage', (count ? page + 1 : 0) + ' / ' + count)
    $('listPrev').disabled = page <= 0
    $('listNext').disabled = page + 1 >= count
    showText(
      'guideResults',
      rows.length +
        ' ' +
        (rows.length === 1 ? 'shop' : 'shops') +
        (trade !== -1 ? ' · ' + guilds[trade] : ''),
    )
  }
  function refresh() {
    for (let [i, b] of [...choices.children].entries())
      b.setAttribute('aria-pressed', trade === i ? 'true' : 'false')
    rows = directory.search(p, trade, field.value)
    page = 0
    items()
  }
  function reset() {
    trade = -1
    field.value = ''
    refresh()
  }
  field.oninput = refresh
  $('allTrades').onclick = reset
  $('listPrev').onclick = () => {
    page--
    items()
  }
  $('listNext').onclick = () => {
    page++
    items()
  }
  function open() {
    choices.replaceChildren()
    showText('caseStamps', drawer.complete ? 'All 12 stamps' : drawer.total + ' / 12 stamps')
    for (let [i, guild] of guilds.entries()) {
      const b = make('button'),
        c = make('canvas')
      const earned = !!(drawer.stamps & (1 << i))
      signPlate(U.shophands.value.image, i, c, earned)
      b.classList.toggle('stamped', earned)
      b.append(c, make('span', guild))
      b.setAttribute('aria-label', guild + (earned ? ' · Stamp collected' : ''))
      b.onclick = () => {
        trade = trade === i ? -1 : i
        field.value = ''
        refresh()
      }
      choices.append(b)
    }
    reset()
  }
  return open
}
export function findings({ p, U, settings, service, go, pin, say }) {
  const drawer = service.cabinet,
    directory = service.directory
  const hands = U.gardenHands.value.clone()
  const stage = viewer(hands, U)
  const menu = $('menu'),
    panel = $('found')
  const guide = gazetteer({ p, U, drawer, directory, pin, go })
  const rooms = roomsGuide({ service, p, pin, go, U, make, signPlate })
  const roomTab = $('browseRooms')
  const stageBody = $('turnRoom'),
    guideBody = $('townList')
  function book(open) {
    $('tradeList').hidden = open
    $('tastingBook').hidden = !open
    if (open) listing({ directory, p, pin, go, make })
    scrollReset()
  }
  $('tastingBack').onclick = () => book(false)
  $('tastingLink').onclick = () => book(true)
  const scrollReset = () => {
    menu.scrollTop = 0
  }
  const keep = $('caseKeep'),
    act = $('caseDo')
  const tabCase = $('browseCase'),
    tabGuide = $('browseShops'),
    back = $('foundBack')
  let mode = '',
    stock = null,
    shopPage = 0,
    index = 0,
    items = [],
    article = null,
    detail = null
  function inView() {
    return menu.open && !panel.hidden
  }
  function close() {
    if (inView()) return
    stage.close()
    stock = article = detail = null
    items = []
    mode = ''
  }
  menu.addEventListener('close', close)
  function status(text = '') {
    showText(
      'caseMessage',
      text ||
        (drawer.permanent
          ? mode === 'case'
            ? 'Saved on this device'
            : ''
          : 'Session only · Browser storage unavailable'),
    )
  }
  function sync() {
    const n = drawer.count
    tabCase.setAttribute('aria-pressed', String(mode === 'case'))
    tabGuide.setAttribute('aria-pressed', String(mode === 'guide'))
    tabCase.disabled = !n
    tabCase.title = n ? 'View your keepsakes' : 'Keep a piece from a Bellwether shop to start your cabinet'
    showText('foundCount', String(n))
    back.hidden = !(stock && mode !== 'store')
    back.textContent = stock?.loan ? 'Back to display' : 'Back to shop'
    roomTab.setAttribute('aria-pressed', String(mode === 'rooms'))
    $('guildRegister').hidden = mode !== 'rooms'
    stageBody.hidden = mode === 'guide' || mode === 'rooms'
    guideBody.hidden = mode !== 'guide'
    if (!article || mode === 'guide') return
    const held = drawer.find(article)
    const loan = mode === 'store' && stock?.loan && held < 0
    const picker = $('shelfPicker')
    const select = $('casePosition')
    picker.hidden = mode !== 'case'
    $('foundShelf').hidden = !picker.hidden
    if (!picker.hidden) {
      select.replaceChildren()
      drawer.shelf.forEach((item, i) => {
        const suffix = i === held ? 'Here' : item ? 'Swap with ' + titleOf(item) : 'Empty'
        const element = document.createElement('option')
        element.value = String(i)
        element.textContent = pageNo(i + 1) + '   ·   ' + suffix
        select.append(element)
      })
      select.value = String(held)
      showText('shelfName', 'Shelf ' + pageNo(held + 1) + ' · Move')
      select.onchange = () => {
        const target = Number(select.value)
        if (!drawer.swap(held, target)) return
        route('case', drawer.indices().indexOf(target))
        status('Displayed on shelf ' + pageNo(target + 1) + ' in all twelve Guild Rooms')
      }
    }
    keep.setAttribute('aria-pressed', String(held >= 0))
    keep.textContent = held >= 0 ? 'Remove from cabinet' : 'Keep in cabinet'
    if (held < 0 && n >= capacity) keep.textContent = 'Cabinet full'
    if (loan) keep.textContent = 'Visit shop'
    showText('foundPage', pageNo(index + 1) + ' / ' + pageNo(items.length))
    showText(
      'foundShelf',
      mode === 'case'
        ? 'My cabinet  ·  ' + pageNo(held + 1)
        : stock?.loan
          ? 'On loan · ' + stock.room
          : index < stock.bay
            ? 'Here on display'
            : 'Around the shop',
    )
    $('foundPrev').hidden = $('foundNext').hidden = items.length <= 1
  }
  function more(state) {
    stage.update(state)
    for (let k of ['tint', 'on', 'design']) if (k in state) article[k] = state[k]
    if (drawer.find(article) >= 0) drawer.keep(article)
  }
  function perform(msg) {
    menu.close()
    if (msg) say(msg)
  }
  function button(label, fn) {
    act.hidden = !label
    act.textContent = label || ''
    act.onclick = fn || null
  }
  function confirm(m) {
    if (drawer.find(article) >= 0) {
      drawer.keep(article)
      status(m)
      return true
    }
    if (mode === 'store' && stock?.loan) {
      status('On loan from ' + article.name + '. Visit the shop to collect a piece.')
      return false
    }
    if (drawer.count === capacity) {
      status('Remove a piece to make room in the cabinet.')
      return false
    }
    const number = drawer.total
    drawer.keep(article)
    if (drawer.total > number)
      status(
        (drawer.complete
          ? 'All twelve trades'
          : 'New stamp · ' + guilds[article.trade] + ' · ' + drawer.total + '/12') +
          (drawer.permanent ? '' : ' · Session only'),
      )
    else status(drawer.permanent ? m || 'Saved · Press 1 to reopen your cabinet' : 'Saved for this session')
    sync()
    return true
  }
  function update() {
    const row = items[index]
    const k = drawer.find(row)
    article = { ...row, ...(k < 0 ? null : drawer.shelf[k]) }
    sync()
    const title = titleOf(article)
    showText('foundTitle', title)
    showText('foundEdition', byline(article))
    showText('foundGuild', guilds[article.trade])
    showText('foundFrom', article.name)
    showText('foundAddress', article.address)
    showText('foundCopy', annotation(article))
    $('foundOrigin').onclick = () => pin(waypoint(article))
    signPlate(U.shophands.value.image, article.trade, $('makerSeal'), true)
    $('closer').setAttribute(
      'aria-label',
      title + '. Drag or use arrow keys to turn. Scroll to zoom. Space to flip.',
    )
    const options = $('caseOptions')
    options.replaceChildren()
    options.hidden = true
    button(null)
    const copy = $('foundCopy')
    copy.className = ''
    copy.removeAttribute('tabindex')
    copy.scrollTop = 0
    $('proof').scrollTop = 0
    status()
    hands.copy(U.gardenHands.value)
    stage.display(article)
    detail = demonstration({
      article,
      p,
      U,
      settings,
      status,
      more,
      button,
      perform,
      tastes() {
        route('guide')
        book(true)
      },
      stage,
      confirm,
      options,
      copy,
      hands,
    })
    if (!detail && mode === 'case') button('Visit shop', () => go(waypoint(article)))
    scrollReset()
  }
  function route(to, focus = 0) {
    mode = to
    if (mode === 'case' && !drawer.count) mode = 'guide'
    if (mode === 'store' && !stock) mode = 'guide'
    article = detail = null
    sync()
    if (mode === 'rooms') {
      stage.close()
      rooms.open()
      scrollReset()
      return
    }
    if (mode === 'guide') {
      stage.close()
      guide()
      book(false)
      return
    }
    items = mode === 'case' ? drawer.owned() : stock.collection
    index = min(items.length - 1, max(0, focus))
    if (mode === 'store') shopPage = index
    update()
  }
  function change(step) {
    if (mode === 'guide' || mode === 'rooms' || !items.length) return
    index = (index + items.length + step) % items.length
    if (mode === 'store') shopPage = index
    update()
  }
  keep.onclick = () => {
    if (!article) return
    if (mode === 'store' && stock?.loan && drawer.find(article) < 0) return go(waypoint(article))
    if (drawer.find(article) >= 0) {
      drawer.release(article)
      if (mode === 'case') {
        route('case', index)
        if (mode === 'case') status('Removed · Stamp kept')
      } else {
        sync()
        status('Removed · Stamp kept')
      }
    } else confirm()
  }
  back.onclick = () => route('store', shopPage)
  tabCase.onclick = () =>
    route('case', article ? drawer.owned().findIndex((v) => v === drawer.shelf[drawer.find(article)]) : 0)
  tabGuide.onclick = () => route('guide')
  roomTab.onclick = () => route('rooms')
  $('foundPrev').onclick = () => change(-1)
  $('foundNext').onclick = () => change(1)
  menu.addEventListener('keydown', (e) => {
    if (!inView() || e.ctrlKey || e.metaKey || e.altKey) return
    if (e.target === $('searchTrade')) {
      e.stopPropagation()
      if (e.code === 'Enter') {
        e.preventDefault()
        $('nearShops').querySelector('.visitStore')?.focus()
      }
      return
    }
    if (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT') {
      e.stopPropagation()
      return
    }
    if (e.code === 'Digit1' || e.code === 'KeyX') {
      e.stopPropagation()
      e.preventDefault()
      if (!e.repeat) menu.close()
      return
    }
    const step =
      e.code === 'ArrowLeft' || e.code === 'BracketLeft'
        ? -1
        : e.code === 'ArrowRight' || e.code === 'BracketRight'
          ? 1
          : 0
    if (step) {
      e.preventDefault()
      e.stopPropagation()
      if (mode === 'rooms') return rooms.next(step)
      if (mode === 'guide') {
        if (!$('tastingBook').hidden) {
          const list = [...$('tastingBook').querySelectorAll('.tasteOffer')]
          const i = list.indexOf(document.activeElement)
          list[(i + step + list.length) % list.length]?.focus()
        } else $(step === 1 ? 'listNext' : 'listPrev').click()
      } else change(step)
    }
  })
  panel.addEventListener('magnify', (e) => {
    if (!inView() || mode === 'guide' || mode === 'rooms') return
    const [yaw, pitch, zoom] = e.detail
    stage.adjust(yaw, pitch, exp(zoom))
  })
  return (origin) => {
    stock = origin?.collection ? origin : null
    route(
      stock ? 'store' : origin === 'guide' ? 'guide' : origin === 'rooms' ? 'rooms' : 'case',
      origin?.focus ?? 0,
    )
  }
}
