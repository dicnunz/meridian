// Optional 30 fps picture track. The film and live tour share one
// screenplay. Only pictures come from the MP4. Keep using the player's
// two local sound stems and volume settings. Never request a sibling URL.
const $ = (id) => document.getElementById(id)
export async function pictureReel(file, scenes) {
  if (!file || file.size < 262144) return false
  const bytes = await file.slice(0, 524288).arrayBuffer()
  const title = new TextDecoder().decode(bytes)
  if (!title.includes('ftyp') || !title.includes('The Hours Between')) return false
  // Fast-start prints carry a chapter table with all 25 names.
  let at = 0
  for (const label of scenes) {
    const i = title.indexOf(label, at)
    if (i === -1) return false
    at = i + label.length
  }
  return true
}
export function projector({ scenes, duration, first, here, held, pause, seek, exitSheet }) {
  const option = $('pictureOptions'),
    button = $('pictureSwitch'),
    select = $('pictureFile')
  const info = $('pictureStatus'),
    prompt = $('pickPrint'),
    back = $('pictureClose'),
    release = $('useEngine')
  const screen = $('screening')
  let film = null,
    shown = false,
    link = 0,
    loading = false,
    stalled = true,
    playback = 0
  let lastFrame = 0,
    frameId
  button.hidden = first
  const limit = (t) => Math.max(0, Math.min(duration - 1 / 30, t))
  function change(text) {
    info.textContent = text
    prompt.disabled = loading
    release.hidden = !film
    button.setAttribute('aria-pressed', String(!!film))
    button.title = film ? '1080p film linked. Change or remove it.' : 'Link a local 1080p film'
    prompt.textContent = film ? 'Choose another MP4' : 'Choose MP4'
  }
  function open() {
    if (first || option.open) return
    change(
      film
        ? 'The 1080p film is linked for this session.'
        : 'No film linked. The live tour works on its own.',
    )
    option.showModal()
    prompt.focus({ preventScroll: true })
  }
  button.onclick = open
  back.onclick = () => option.close()
  prompt.onclick = () => select.click()
  function stopWatch() {
    if (frameId != null) film?.cancelVideoFrameCallback?.(frameId)
    frameId = null
  }
  function watch() {
    if (!shown || !film?.requestVideoFrameCallback) return
    frameId = film.requestVideoFrameCallback((now, f) => {
      lastFrame = limit(f.mediaTime)
      watch()
    })
  }
  function hold(yes) {
    if (!shown) return
    const id = ++playback
    if (yes || document.hidden) {
      film.pause()
      stalled = true
    } else {
      film.play().catch(() => {
        if (id !== playback || !shown) return
        pause(true)
      })
    }
  }
  function seekPrint(at) {
    if (!shown) return
    const target = limit(at)
    lastFrame = target
    if (Math.abs(film.currentTime - target) < 0.0001) return
    stalled = true
    film.currentTime = target
  }
  function begin() {
    if (!film || shown) return
    shown = true
    screen.hidden = false
    document.body.classList.add('watchingFilm')
    stalled = true
    seekPrint(here())
    watch()
    hold(held())
  }
  function leave() {
    if (!shown) return null
    const at = film.ended
      ? duration - 1 / 30
      : film.seeking || held()
        ? limit(here())
        : film.requestVideoFrameCallback
          ? lastFrame
          : limit(film.currentTime)
    stopWatch()
    hold(true)
    shown = false
    screen.hidden = true
    document.body.classList.remove('watchingFilm')
    return at
  }
  function discard(reel) {
    if (!reel) return
    reel.pause()
    URL.revokeObjectURL(reel.src)
    reel.removeAttribute('src')
    reel.load()
    reel.remove()
  }
  function unlink() {
    const at = leave()
    const old = film
    film = null
    discard(old)
    if (at !== null) seek(at)
    change('The tour is running in 3D.')
  }
  release.onclick = () => {
    unlink()
    option.close()
  }
  option.addEventListener('close', () => {
    // A person can close the selector before metadata has arrived.
    link++
    loading = false
  })
  async function mount(file) {
    const rev = ++link
    let candidate
    loading = true
    change('Checking the film…')
    try {
      const valid = await pictureReel(file, scenes)
      if (rev !== link || !option.open) return
      if (!valid) throw Error('Choose Meridian-Travel.mp4 or the full print of The Hours Between.')
      candidate = document.createElement('video')
      const clip = candidate
      clip.playsInline = true
      clip.muted = true
      clip.defaultMuted = true
      clip.preload = 'auto'
      clip.disablePictureInPicture = true
      clip.disableRemotePlayback = true
      await new Promise((ok, fail) => {
        const timer = setTimeout(
          () => fail(Error('The film took too long to open. Try the smaller print.')),
          16000,
        )
        clip.onloadedmetadata = () => {
          clearTimeout(timer)
          ok()
        }
        clip.onerror = () => {
          clearTimeout(timer)
          fail(Error('This browser could not read the selected film.'))
        }
        clip.src = URL.createObjectURL(file)
        clip.load()
      })
      if (rev !== link || !option.open) return
      if (
        Math.abs(clip.duration - duration) > 0.08 ||
        clip.videoWidth !== 1920 ||
        clip.videoHeight !== 1080
      )
        throw Error('Choose a 1080p, 2 min 05 s print of The Hours Between.')
      if (film) unlink()
      film = clip
      candidate = null
      clip.onplaying = () => {
        if (clip === film) stalled = false
      }
      clip.onwaiting = () => {
        if (clip === film) stalled = true
      }
      clip.onseeked = () => {
        if (clip === film && !clip.paused && clip.readyState >= 3) stalled = false
      }
      clip.onerror = () => {
        if (clip !== film) return
        unlink()
        if ($('chapters').open) change('The film stopped decoding. The 3D tour is available.')
      }
      screen.replaceChildren(film)
      loading = false
      change('1080p film linked.')
      begin()
      option.close()
      exitSheet()
    } catch (err) {
      if (rev === link && option.open) {
        loading = false
        change(err.message)
        prompt.focus({ preventScroll: true })
      }
    } finally {
      discard(candidate)
    }
  }
  select.onchange = () => {
    const file = select.files[0]
    select.value = ''
    if (file) mount(file)
  }
  document.addEventListener('visibilitychange', () => {
    if (shown) hold(held())
  })
  return {
    option,
    hold,
    seek: seekPrint,
    get active() {
      return shown
    },
    begin,
    leave() {
      if (option.open) option.close()
      return leave()
    },
    clock() {
      return {
        time: limit(film.currentTime),
        stalled: stalled || film.paused || film.seeking || film.readyState < 2,
        ended: film.ended,
      }
    },
  }
}
