// An optional contact sheet made from the actual camera moves. The
// sole source of time and place is still the player's tour playhead.
import words from './filmCues.json'
const node = (id) => document.getElementById(id)
const pad = (n) => String(n).padStart(2, '0')
const time = (s) => Math.floor(s / 60) + ':' + pad(Math.floor(s) % 60)
const at = (index) => (index % 5) * 25 + '% ' + Math.floor(index / 5) * 25 + '%'
const bounded = (n, max) => Math.min(max, Math.max(0, n))

export function matinee({ scenes, span, duration, first, pause, seek, held, here }) {
  const bar = node('tourbar'),
    list = node('chapterList'),
    box = node('tourbox')
  const sheet = node('chapters'),
    returnTo = node('chapterReturn'),
    cc = node('chapterSub')
  const line = node('intertitle'),
    screen = node('game'),
    timeline = node('scrub')
  const preview = node('filmFrame')
  let timer,
    closed = true,
    pointer = false,
    sticky = false,
    wasPaused = false
  let active = -1,
    captions = false,
    previous = '',
    inspecting = -1,
    width = 0
  const clips = []
  node('filmLength').textContent = scenes.length + ' scenes · ' + time(duration)
  node('filmTitle').textContent = first ? 'An Acre of Sky' : 'The Hours Between'
  cc.hidden = first
  function init() {
    if (clips.length) return
    if (!first) {
      // The two regions share one decoded texture. Do not even set
      // the background property until the visitor asks for the sheet.
      const url = 'url(data:image/webp;base64,' + reelData + ')'
      for (const item of [preview, list]) item.style.setProperty('--frames', url)
    }
    list.classList.toggle('classic', first)
    for (let [i, name] of scenes.entries()) {
      const tile = document.createElement('button')
      tile.type = 'button'
      const num = document.createElement('small')
      num.textContent = first ? time(i * span) : pad(i + 1)
      const label = document.createElement('span')
      label.textContent = name
      label.className = 'clipName'
      if (!first) {
        const view = document.createElement('span')
        view.className = 'exposure'
        view.setAttribute('aria-hidden', 'true')
        view.style.setProperty('--at', at(i))
        view.dataset.time = time(i * span)
        tile.append(view)
      }
      tile.append(num, label)
      tile.onclick = () => close(i)
      list.append(tile)
      clips.push(tile)
    }
  }
  function subtitle() {
    const now = here()
    const n = Math.min(scenes.length - 1, Math.floor(now / span))
    const position = now - n * span
    const show = !closed && captions && !sheet.open && position >= 0.283 && position < 4.34
    const text = show ? '[' + words[n] + ']' : ''
    if (previous === text) return
    previous = text
    line.textContent = text
    line.hidden = !text
  }
  const quiet = () => document.body.classList.contains('watch')
  function hide() {
    clearTimeout(timer)
    preview.hidden = true
    if (bar.contains(document.activeElement)) document.activeElement.blur()
    document.body.classList.add('watch')
  }
  function wake() {
    if (closed) return
    sticky = false
    if (quiet()) document.body.classList.remove('watch')
    clearTimeout(timer)
    // Wait until the loading card has actually left the screen.
    if (!held() && !sheet.open && !bar.inert) {
      timer = setTimeout(() => {
        if (!pointer && !bar.querySelector(':focus-visible')) hide()
      }, 3640)
    }
  }
  function toggle() {
    if (quiet()) wake()
    else {
      hide()
      sticky = true
    }
  }
  function focus(i) {
    const choice = clips[bounded(i, clips.length - 1)]
    choice.focus({ preventScroll: true })
    choice.scrollIntoView({ block: 'nearest', inline: 'nearest' })
  }
  function open() {
    if (closed || sheet.open || bar.inert) return
    init()
    wasPaused = held()
    pause(true)
    preview.hidden = true
    if (active !== -1) clips[active].removeAttribute('aria-current')
    active = Math.min(scenes.length - 1, Math.floor(here() / span))
    clips[active].setAttribute('aria-current', 'true')
    sheet.showModal()
    subtitle()
    focus(active)
  }
  function close(i) {
    if (!sheet.open) return
    sheet.close()
    if (closed) return
    if (i != null) seek(i * span)
    pause(wasPaused)
    if (!held()) document.activeElement?.blur()
    wake()
    subtitle()
  }
  function toggleCaptions() {
    if (first) return
    captions = !captions
    cc.setAttribute('aria-pressed', String(captions))
    subtitle()
  }
  function navigate(code) {
    const target = document.activeElement
    const i = clips.indexOf(target)
    if (code === 'Escape' || code === 'KeyG' || code === 'KeyJ') close()
    else if (code === 'KeyC') toggleCaptions()
    else if (code === 'Home') focus(0)
    else if (code === 'End') focus(clips.length - 1)
    else if (code === 'Enter' || code === 'Space') target?.click()
    else if (code.startsWith('Arrow')) {
      if (i < 0) focus(active)
      else {
        const columns = getComputedStyle(list).gridTemplateColumns.split(' ').length
        const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -columns, ArrowDown: columns }
        focus(i + step[code])
      }
    }
  }
  function key(e) {
    if (e.key === 'Shift' || e.altKey || e.ctrlKey || e.metaKey) return true
    if (sheet.open) {
      if (e.code !== 'Tab' && e.key !== 'Shift') {
        e.preventDefault()
        if (!e.repeat || e.code.startsWith('Arrow')) navigate(e.code)
      }
      return true
    }
    if (e.code === 'KeyH') {
      e.preventDefault()
      if (!e.repeat) toggle()
      return true
    }
    wake()
    if (e.code === 'KeyC' || e.code === 'KeyG') {
      e.preventDefault()
      if (!e.repeat) {
        if (e.code === 'KeyC') toggleCaptions()
        else open()
      }
      return true
    }
    return false
  }
  function hover(e) {
    if (closed || first || sheet.open || quiet()) return
    init()
    const box = timeline.getBoundingClientRect()
    const p = bounded((e.clientX - box.left - 5.5) / (box.width - 11), 1)
    const i = bounded(Math.floor(p * scenes.length), scenes.length - 1)
    preview.hidden = false
    if (inspecting !== i) {
      inspecting = i
      preview.firstElementChild.style.setProperty('--at', at(i))
      preview.lastElementChild.textContent = scenes[i] + ' · ' + time(span * i)
    }
    if (!width) width = preview.offsetWidth
    preview.style.left = 5 + bounded(e.clientX - width * 0.5 - 5, innerWidth - width - 10) + 'px'
  }
  box.onclick = open
  cc.onclick = toggleCaptions
  returnTo.onclick = () => close()
  sheet.oncancel = (e) => {
    e.preventDefault()
    close()
  }
  sheet.addEventListener('click', (e) => {
    if (e.target !== sheet) return
    const rect = sheet.getBoundingClientRect()
    if (e.clientX < rect.left || e.clientY < rect.top || e.clientX > rect.right || e.clientY > rect.bottom)
      close()
  })
  timeline.addEventListener('pointermove', hover)
  timeline.addEventListener('pointerdown', hover)
  for (const event of ['pointerleave', 'pointercancel', 'lostpointercapture', 'pointerup'])
    timeline.addEventListener(event, () => {
      preview.hidden = true
    })
  window.addEventListener('resize', () => {
    width = 0
    preview.hidden = true
  })
  bar.addEventListener('pointerenter', (e) => {
    if (e.pointerType === 'mouse') pointer = true
  })
  bar.addEventListener('pointerleave', () => {
    pointer = false
    if (!sticky) wake()
  })
  bar.addEventListener('focusin', wake)
  bar.addEventListener('click', wake)
  window.addEventListener(
    'pointermove',
    (e) => {
      if (!closed && !sticky && !sheet.open && e.pointerType === 'mouse') wake()
    },
    { passive: true },
  )
  screen.addEventListener(
    'wheel',
    (e) => {
      if (!closed) {
        e.stopImmediatePropagation()
        e.preventDefault()
      }
    },
    { capture: true, passive: false },
  )
  screen.addEventListener(
    'pointerdown',
    (e) => {
      if (closed || sheet.open) return
      e.stopImmediatePropagation()
      if (!bar.inert && e.isPrimary && e.button === 0) toggle()
    },
    true,
  )
  return {
    key,
    sheet,
    open,
    subtitle,
    wake,
    navigate,
    toggle,
    enter() {
      closed = false
      document.body.classList.add('inTour')
      wake()
    },
    leave() {
      closed = true
      close()
      pointer = sticky = false
      clearTimeout(timer)
      preview.hidden = true
      document.body.classList.remove('inTour', 'watch')
      subtitle()
    },
  }
}
