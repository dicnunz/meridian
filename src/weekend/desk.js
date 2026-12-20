import { sections, cards, ticket, count } from './stops.js'
import { favourites } from './journal.js'
import { postcard } from './postcard.js'
const $ = (id) => document.getElementById(id)
const heart =
  '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.5 4.3 13C-2.6 5.8 7.4-.6 12 6.4 16.6-.6 26.6 5.8 19.7 13z"/></svg>'
const az = (id, n) => ((id % n) / (n - 1)) * 100 + '%'
const align = (el, c) => {
  el.style.backgroundPosition = az(c.id, count) + ' ' + az(Math.floor(c.id / count), sections.length)
}
const number = (x) => String(x).padStart(2, '0')
function readTime(hour) {
  const t = Math.floor(hour * 60)
  return number(Math.floor(t / 60)) + ':' + number(t % 60)
}
export function highlights({ places, go, bearing, close, plates }) {
  const menu = $('weekend'),
    rail = $('wkPlaces'),
    list = $('wkTopics')
  const journal = favourites(cards, count)
  let current,
    note = '',
    timer,
    swipe
  const available = () => !menu.hidden && $('menu').open
  function message(text) {
    note = text
    $('wkStatus').textContent = text
    clearTimeout(timer)
    timer = setTimeout(() => {
      note = ''
      foot()
    }, 3900)
  }
  function foot() {
    const { personal, persistent } = journal.state
    $('wkStatus').textContent =
      note ||
      (!persistent
        ? 'Saved for this session'
        : personal
          ? 'Visit in any order'
          : 'Save stops with the heart')
  }
  function chip(text, press) {
    const b = document.createElement('button')
    b.textContent = text
    b.onclick = press
    return b
  }
  const tabs = sections.map((name, i) => chip(name, () => chapter(i)))
  const shelf = chip('', () => chapter(sections.length))
  shelf.id = 'wkShelf'
  shelf.innerHTML = heart + '<span></span>'
  tabs.push(shelf)
  list.append(...tabs)
  const tag = $('wkHeart')
  tag.innerHTML = heart
  function mark(node) {
    const a = list.getBoundingClientRect(),
      b = node.getBoundingClientRect()
    const right =
      node !== shelf && getComputedStyle(shelf).position === 'sticky'
        ? a.right - shelf.offsetWidth - 5
        : a.right
    if (b.left < a.left) list.scrollLeft += b.left - a.left
    else if (b.right > right) list.scrollLeft += b.right - right
  }
  let showing = ''
  function present({ focus = false, top = false } = {}) {
    const { tab, chosen, light, saved, list: group, personal } = journal.state
    const inStops = rail.contains(document.activeElement)
    const isSaved = saved.includes(chosen)
    const pos = group.indexOf(chosen)
    $('wkGroup').textContent = personal ? 'Your trip' : sections[tab]
    $('wkCounter').textContent = number(pos + 1) + ' / ' + number(group.length)
    shelf.setAttribute('aria-label', 'Saved stops, ' + saved.length)
    shelf.title = saved.length ? 'Your saved places' : 'Use the heart on a photograph to save a stop'
    shelf.lastElementChild.textContent = 'Saved' + (saved.length ? ' ' + saved.length : '')
    tabs.forEach((b, i) => b.setAttribute('aria-pressed', String(i === tab)))
    $('wkArrange').hidden = !personal
    $('wkEarlier').disabled = pos <= 0
    $('wkLater').disabled = pos === group.length - 1
    const shown = group.map((q) => q.key).join(',')
    if (showing !== shown) {
      showing = shown
      const nodes = group.map((c, i) => {
        let b = chip('', () => choose(c))
        b.dataset.way = c.key
        b.setAttribute('aria-label', c.title + ' · ' + c.area)
        const img = document.createElement('div')
        img.className = 'wkThumb'
        align(img, c)
        const fig = document.createElement('div')
        fig.className = 'wkLine'
        const title = document.createElement('b'),
          area = document.createElement('small')
        title.textContent = c.title
        area.textContent = c.area
        fig.append(title, area)
        const flag = document.createElement('span')
        flag.className = 'wkCheck'
        flag.setAttribute('aria-hidden', 'true')
        b.append(img, fig, flag)
        return b
      })
      rail.replaceChildren(...nodes)
    }
    for (let i = 0; i < group.length; i++) {
      const b = rail.children[i],
        c = group[i]
      b.setAttribute('aria-current', String(c === chosen))
      const flag = personal ? number(i + 1) : saved.includes(c) ? heart : ''
      if (b.lastElementChild.dataset.mark !== flag) {
        b.lastElementChild.innerHTML = flag
        b.lastElementChild.dataset.mark = flag
      }
    }
    align($('wkPhoto'), chosen)
    $('wkPhoto').dataset.way = chosen.key
    $('wkArea').textContent = chosen.area
    $('wkIndex').textContent = number(chosen.id + 1) + '  /  ' + cards.length
    $('wkHeadline').textContent = chosen.title
    $('wkStory').textContent = chosen.story
    $('wkAct').textContent = chosen.action
    $('wkKey').textContent = chosen.button
    tag.title = isSaved ? 'Remove from saved (S)' : 'Save for later (S)'
    tag.setAttribute('aria-label', isSaved ? 'Remove from saved' : 'Save for later')
    tag.setAttribute('aria-pressed', String(isSaved))
    const sky = $('wkLight')
    const label = light ? readTime(chosen.hour) : 'As is'
    sky.querySelector('span').textContent = label
    sky.setAttribute('aria-pressed', String(light))
    sky.title =
      (light
        ? 'Use clear skies at ' + label + ' · Switch to current conditions'
        : 'Keep time and weather · Use scene lighting') + ' (L)'
    sky.setAttribute('aria-label', 'Use clear skies at ' + readTime(chosen.hour))
    $('wkPin').hidden = chosen.code === 'M13'
    $('wkLight').hidden = chosen.code === 'M13'
    const node = rail.children[pos]
    // Keep the selected thumbnail in its own scroll area without
    // dragging the whole page down on a narrow, portrait display.
    if (node) {
      const a = rail.getBoundingClientRect(),
        b = node.getBoundingClientRect()
      if (b.top < a.top) rail.scrollTop += b.top - a.top
      else if (b.bottom > a.bottom) rail.scrollTop += b.bottom - a.bottom
      if (focus || (inStops && !rail.contains(document.activeElement))) node.focus({ preventScroll: true })
    }
    // Reordering the first or last stop disables its button. A tab
    // change can also remove the focused action from the dialog.
    const active = document.activeElement
    if (!menu.contains(active) || active.disabled || !active.getClientRects().length)
      $('wkGo').focus({ preventScroll: true })
    if (top) $('menu').scrollTop = 0
    if (list.scrollWidth > list.clientWidth) mark(tabs[tab])
    if (current !== chosen) {
      note = ''
      current = chosen
    }
    foot()
  }
  function choose(card, focus = false) {
    journal.pick(card)
    present({ focus, top: true })
  }
  function step(delta, focus = false) {
    journal.shift(delta)
    present({ focus, top: true })
  }
  function chapter(i) {
    if (i === sections.length && !journal.state.saved.length) {
      message('Tap the heart to save your first stop')
      tag.focus({ preventScroll: true })
      return
    }
    journal.chapter(i)
    present({ top: true })
  }
  function save() {
    const old = journal.state.chosen
    const added = journal.toggle()
    present()
    message((added ? 'Saved · ' : 'Removed · ') + old.title)
  }
  function arrange(delta) {
    journal.swap(delta)
    present()
  }
  function flip() {
    journal.light(!journal.state.light)
    present()
    message(journal.state.light ? 'Use the time shown and clear weather' : 'Keep your time and weather')
  }
  async function print(multi) {
    const { chosen, saved } = journal.state
    const group = multi ? saved : [chosen]
    if (!group.length) return
    const b = multi ? $('wkPrint') : $('wkDownload')
    if (b.disabled) return
    b.disabled = true
    try {
      await postcard(group, plates, multi)
      message(multi ? 'Trip card ready' : 'Postcard ready')
    } catch {
      message('Could not save the card. Try again in a moment.')
    } finally {
      b.disabled = false
    }
  }
  function depart(pin = false) {
    const { chosen, light } = journal.state
    const dest = ticket(chosen, places)
    if (!dest) {
      message('This stop is temporarily unavailable')
      return
    }
    if (pin && dest.pod) {
      message('Visit to board the survey craft')
      return
    }
    close()
    if (pin) bearing(dest, chosen)
    else go(dest, chosen, !dest.pod && light)
  }
  $('wkEarlier').onclick = () => arrange(-1)
  $('wkLater').onclick = () => arrange(1)
  $('wkGo').onclick = () => depart()
  $('wkPin').onclick = () => depart(true)
  $('wkBack').onclick = () => step(-1)
  $('wkAdvance').onclick = () => step(1)
  $('wkLight').onclick = flip
  $('wkDownload').onclick = () => print(false)
  $('wkPrint').onclick = () => print(true)
  tag.onclick = save
  const surface = $('wkCover')
  surface.addEventListener('pointerdown', (e) => {
    swipe = null
    if (e.target.closest('button') || !e.isPrimary) return
    swipe = { x: e.clientX, y: e.clientY, id: e.pointerId }
    if (surface.setPointerCapture) surface.setPointerCapture(e.pointerId)
  })
  surface.addEventListener('pointerup', (e) => {
    if (!swipe || e.pointerId !== swipe.id) return
    const dx = e.clientX - swipe.x,
      dy = e.clientY - swipe.y
    swipe = null
    if (Math.abs(dx) > Math.max(40, 1.3 * Math.abs(dy))) step(dx < 0 ? 1 : -1)
  })
  surface.addEventListener('pointercancel', () => (swipe = null))
  menu.addEventListener('wkMove', (e) => {
    if (!available()) return
    const { row, column, order } = e.detail
    if (order && journal.state.personal) return arrange(order)
    if (column) journal.chapter(journal.state.tab + column)
    if (row) journal.shift(row)
    present({ top: true })
  })
  menu.addEventListener('keydown', (e) => {
    if (e.metaKey || e.altKey || e.ctrlKey || !available()) return
    const d = e.code
    const key = d === 'ArrowUp' ? -1 : d === 'ArrowDown' ? 1 : 0
    if (key) {
      if (e.shiftKey && journal.state.personal) arrange(key)
      else step(key, rail.contains(e.target))
    } else if (d === 'ArrowRight' || d === 'ArrowLeft') {
      journal.chapter(journal.state.tab + (d === 'ArrowRight' ? 1 : -1))
      present({ top: true })
    } else if (d === 'Home' || d === 'End') {
      const group = journal.state.list
      choose(d === 'Home' ? group[0] : group[group.length - 1], true)
    } else if (d === 'Enter' && (rail.contains(e.target) || list.contains(e.target) || e.target === menu)) {
      if (!e.repeat) depart()
    } else {
      const commands = {
        Digit9: close,
        KeyG: () => depart(true),
        KeyP: () => print(e.shiftKey && journal.state.personal),
        KeyL: flip,
        KeyS: save,
      }
      if (!Object.prototype.hasOwnProperty.call(commands, d)) return
      if (!e.repeat) commands[d]()
    }
    e.preventDefault()
    e.stopPropagation()
  })
  let loaded = false
  return function open(firstStop) {
    if (firstStop) journal.pick(firstStop)
    if (!loaded) {
      // Keep the inherited CSS value short even with a 36-image sheet.
      // Creating a blob once also lets printing reuse the decoded bitmap.
      if (plates.startsWith('data:')) {
        const source = atob(plates.slice(plates.indexOf(',') + 1))
        const bytes = new Uint8Array(source.length)
        for (let i = 0; i < bytes.length; i++) bytes[i] = source.charCodeAt(i)
        plates = URL.createObjectURL(new Blob([bytes], { type: 'image/webp' }))
      }
      menu.style.setProperty('--wkPlates', 'url("' + plates + '")')
      loaded = true
    }
    note = ''
    present({ top: true })
    $('wkGo').focus({ preventScroll: true })
  }
}
