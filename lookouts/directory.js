// A keyboard and touch index. Only the chosen large cube is ever
// decoded. Browsing this sheet uses the small, printed thumbnails.
function photoIndex({
  get,
  views,
  perSector,
  sectors,
  image,
  number,
  engage,
  here,
  focus,
  stop,
  pan,
  save,
  sky,
}) {
  const sheet = get('directorySheet')
  const board = get('viewGallery')
  const buttons = []
  const local =
    location.protocol === 'file:' || ['127.0.0.1', 'localhost', '[::1]'].includes(location.hostname)
  let selected = 0
  function choose(i, move = false) {
    selected = i
    const place = views[i],
      current = here() === i
    get('selectedName').textContent = place.name
    get('selectedNotes').textContent = place.detail
    const time = Math.round(place.hour * 60)
    get('selectedTag').textContent =
      number(i + 1) +
      '   /   ' +
      place.type +
      '   ·   ' +
      number(Math.floor(time / 60)) +
      ':' +
      number(time % 60)
    get('viewCount').textContent = number(i + 1) + ' / ' + number(views.length)
    const url = new URLSearchParams({ site: place.pin - 1, look: place.slug })
    if (current) {
      const h = sky()
      url.set('az', h.yaw.toFixed(5))
      url.set('el', h.pitch.toFixed(5))
    }
    const game = get('stepIn')
    game.hidden = get('alongside').hidden = !local
    if (local) game.href = 'Meridian.html?' + url
    for (let j = 0; j < buttons.length; j++) {
      buttons[j].setAttribute('aria-pressed', String(i === j))
      buttons[j].tabIndex = i === j ? 0 : -1
    }
    const pick = buttons[i]
    if (move) {
      pick.focus({ preventScroll: true })
      const a = board.getBoundingClientRect(),
        b = pick.getBoundingClientRect()
      if (b.top < a.top + 8) board.scrollTop += b.top - a.top - 36
      else if (b.bottom > a.bottom - 5) board.scrollTop += b.bottom - a.bottom + 6
    }
  }
  async function visit(then) {
    engage()
    sheet.close()
    if (selected !== here() && !(await focus(selected))) return
    then?.()
  }
  sectors.forEach((s, k) => {
    const block = document.createElement('section')
    const row = document.createElement('div')
    const label = document.createElement('h3')
    label.textContent = s
    block.append(label, row)
    board.append(block)
    for (let i = perSector * k; i < Math.min(perSector * (k + 1), views.length); i++) {
      const q = views[i]
      const b = document.createElement('button')
      b.setAttribute('aria-label', number(i + 1) + ' · ' + q.name)
      b.dataset.place = q.slug
      const digit = document.createElement('small')
      digit.textContent = number(i + 1)
      const title = document.createElement('span')
      title.textContent = q.name
      b.append(image(q.preview), digit, title)
      b.onclick = () => (i === selected ? visit() : choose(i))
      buttons.push(b)
      row.append(b)
    }
  })
  get('lookAt').onclick = () => visit()
  get('glide').onclick = () => visit(pan)
  get('printScene').onclick = () => visit(save)
  function open() {
    if (sheet.open) {
      sheet.close()
      return
    }
    if (here() < 0) return
    stop()
    engage()
    sheet.showModal()
    choose(here(), true)
  }
  sheet.onclick = (e) => {
    if (e.target !== sheet) return
    const b = sheet.getBoundingClientRect()
    if (e.clientX < b.left || e.clientX > b.right || e.clientY < b.top || e.clientY > b.bottom)
      sheet.close()
  }
  sheet.addEventListener('keydown', (e) => {
    // On touch, Chromium can send the first key after Escape to a button
    // in the already closed dialog. Let the landscape receive that key.
    if (!sheet.open || e.altKey || e.metaKey || e.ctrlKey) return
    const code = e.key
    const n = views.length
    // A column can disappear when the final row in a section is short.
    // Keep the horizontal position as close as possible across the seam.
    const along = (dir) => {
      const rows = []
      for (const b of buttons) {
        const top = b.offsetTop
        if (rows.at(-1)?.top !== top) rows.push({ top, items: [] })
        rows.at(-1).items.push(b)
      }
      const pick = buttons[selected],
        i = rows.findIndex((r) => r.items.includes(pick))
      const next = rows[(i + dir + rows.length) % rows.length].items
      return buttons.indexOf(next[Math.min(rows[i].items.indexOf(pick), next.length - 1)])
    }
    const amount = {
      ArrowLeft: -1,
      ArrowRight: 1,
      PageDown: perSector,
      PageUp: -perSector,
      Home: -selected,
      End: n - selected - 1,
    }
    if (code === 'm' || code === 'M') sheet.close()
    else if (code === 'Enter' && board.contains(e.target)) visit()
    else if (code === 'p' || code === 'P') visit(save)
    else if (code === 'ArrowUp' || code === 'ArrowDown') choose(along(code === 'ArrowUp' ? -1 : 1), true)
    else if (Object.prototype.hasOwnProperty.call(amount, code))
      choose((selected + amount[code] + n) % n, true)
    else return
    e.preventDefault()
    e.stopPropagation()
  })
  return { open, sheet }
}
