// This copy of the book is entirely offline. Its only destinations are
// the printed pages and two neighbouring documents. No URL or text the
// visitor types is used to construct a destination.
;(() => {
  const $ = (id) => document.getElementById(id)
  const pages = Array.from(document.querySelectorAll('.paper'))
  const all = JSON.parse($('entries').textContent)
  const dialog = $('catalogue'),
    query = $('query'),
    results = $('results')
  const groups = ['All', ...new Set(all.map((row) => row[0]))]
  let area = 'All',
    selected = 0,
    tick,
    current
  const pad = (i) => String(i).padStart(2, '0')
  function scroll() {
    tick = 0
    let page = 0
    const edge = Math.min(innerHeight / 3, 225)
    for (const p of pages) if (p.getBoundingClientRect().top <= edge) page++
    page = Math.max(page, 1)
    if (current === page) return
    current = page
    $('back').disabled = page === 1
    $('forward').disabled = page === pages.length
    $('reading').textContent = pad(page) + ' / ' + pages.length
  }
  function moved() {
    if (!tick) tick = requestAnimationFrame(scroll)
  }
  addEventListener('scroll', moved, { passive: true })
  addEventListener('resize', moved)
  scroll()
  function go(index) {
    const sheet = pages[Math.max(0, Math.min(pages.length - 1, index - 1))]
    sheet.scrollIntoView({ block: 'start' })
    moved()
  }
  $('back').onclick = () => go(current - 1)
  $('forward').onclick = () => go(current + 1)
  function normal(s) {
    return s
      .normalize('NFD')
      .toLowerCase()
      .replace(/[\u0300-\u036f’']/g, '')
  }
  const filterButtons = groups.map((group) => {
    const e = document.createElement('button')
    e.textContent = group
    e.onclick = () => {
      area = group
      render()
      e.scrollIntoView({ block: 'nearest', inline: 'nearest' })
    }
    $('filters').append(e)
    return e
  })
  function mark(index, focus) {
    if (!results.childElementCount) return
    const old = results.children[selected]
    old?.removeAttribute('aria-current')
    if (old) old.tabIndex = -1
    selected = (index + results.childElementCount) % results.childElementCount
    const row = results.children[selected]
    row.setAttribute('aria-current', 'true')
    row.tabIndex = 0
    if (focus) row.focus({ preventScroll: true })
    row.scrollIntoView({ block: 'nearest' })
  }
  function render() {
    filterButtons.forEach((b, i) => b.setAttribute('aria-pressed', String(area === groups[i])))
    const words = normal(query.value).trim().split(/\s+/)
    const list = all.filter(([group, name, tag, , label]) => {
      if (area !== 'All' && area !== group) return false
      const title = normal([name, tag, group, label].join(' '))
      return words.every((term) => title.includes(term))
    })
    const entries = list.map(([group, name, tag, url, label]) => {
      const a = document.createElement('a')
      a.href = url
      a.tabIndex = -1
      a.addEventListener('click', () => dialog.close())
      const b = document.createElement('b'),
        d = document.createElement('span'),
        sm = document.createElement('small')
      b.textContent = label
      d.textContent = name
      sm.textContent = group + '  ·  ' + tag
      d.append(sm)
      const end = document.createElement('i')
      end.setAttribute('aria-hidden', 'true')
      end.innerHTML =
        '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.75">' +
        (url.startsWith('#') ? '<path d="M2 10h15m-6-6 6 6-6 6"/>' : '<path d="M5 15 15 5M5 5h10v10"/>') +
        '</svg>'
      a.append(b, d, end)
      return a
    })
    results.replaceChildren(...entries)
    $('found').textContent = list.length
      ? list.length + (list.length === 1 ? ' result' : ' results')
      : 'No results. Try a place or activity.'
    results.scrollTop = 0
    mark(0, false)
  }
  function find() {
    if (!dialog.open) dialog.showModal()
    render()
    query.focus()
    query.select()
  }
  $('find').onclick = find
  $('close').onclick = () => dialog.close()
  query.oninput = render
  dialog.addEventListener('click', (e) => {
    if (e.target !== dialog) return
    const r = dialog.getBoundingClientRect()
    if (e.clientX < r.left || e.clientY < r.top || e.clientX > r.right || e.clientY > r.bottom)
      dialog.close()
  })
  addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.altKey || e.metaKey) return
    const k = e.key
    if (dialog.open) {
      if (k === 'ArrowUp' || k === 'ArrowDown')
        mark(selected + (k === 'ArrowUp' ? -1 : 1), results.contains(e.target))
      else if (k === 'Enter' && e.target === query) results.children[selected]?.click()
      else if (k === 'Escape') dialog.close()
      else return
    } else if (k === '/' || k === 'f') find()
    else if (k === 'ArrowLeft' || k === 'ArrowRight') go(current + (k === 'ArrowLeft' ? -1 : 1))
    else return
    e.preventDefault()
  })
})()
