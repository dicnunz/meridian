import { walks, atLucent, guide, sceneAt, frameStudy } from './walks.js'
import { leads } from '../market/library.js'
import { cards } from './labels.js'
import { proof, saveSheet } from './contact.js'
import { darkroom } from './darkroom.js'
const $ = (id) => document.getElementById(id)
const pad = (i) => String(i).padStart(2, '0')
const still = () => matchMedia('(prefers-reduced-motion:reduce)').matches
export function society({ p, camera, U, say, go, hangPrint }) {
  const lab = darkroom(),
    rolls = lab.rolls,
    menu = $('menu'),
    box = $('club'),
    issue = box.querySelector('.club-issue')
  const poster = $('clubArt'),
    review = $('clubReview'),
    action = $('clubAction')
  const selected = () => rolls[cursor]
  const atlas = () => U.lucent.value.image
  let cursor = 0,
    active,
    examining = false,
    replacing = false,
    printed = false,
    any = false,
    loaded = false
  const atStore = () => !!atLucent(p)?.club
  const finish = (roll) => roll.index === walks[roll.which].scenes.length
  function paintArtwork(canvas, k) {
    const g = canvas.getContext('2d')
    g.imageSmoothingQuality = 'high'
    g.drawImage(atlas(), ...cards[k], 0, 0, canvas.width, canvas.height)
  }
  function show() {
    if (active) cursor = active.which
    examining = printed = replacing = false
    const roll = selected()
    if (finish(roll) && !roll.collected && atStore()) {
      lab.collect(roll)
      if (active === roll) active = null
      printed = true
      examining = true
    }
    paintArtwork($('clubMark'), 'lucent')
    redraw()
  }
  function redraw() {
    const trip = walks[cursor],
      roll = selected(),
      here = atStore(),
      complete = finish(roll),
      next = sceneAt(roll)
    const collected = roll.collected
    const canCollect = complete && !collected && here
    const away = !here && active !== roll && !roll.index
    action.disabled = !loaded
    issue.classList.toggle('proof', examining)
    issue.style.setProperty('--print', trip.ink)
    $('clubCount').textContent = pad(cursor + 1) + ' / ' + pad(walks.length)
    $('clubIssue').textContent = examining ? trip.title : trip.subtitle
    $('clubStatus').textContent = printed
      ? 'Fresh from the lab'
      : collected
        ? 'Developed'
        : complete
          ? 'Ready to print'
          : roll.index + ' / ' + trip.scenes.length + ' exposed'
    $('clubTitle').textContent = trip.title
    $('clubStory').textContent = trip.intro
    if (examining) {
      poster.width = 1296
      poster.height = 1008
      proof(roll, atlas(), poster)
      poster.setAttribute('aria-label', trip.title + ', ' + roll.index + ' photographs')
    } else {
      poster.width = 416
      poster.height = 608
      paintArtwork(poster, trip.art)
      poster.setAttribute('aria-label', 'Film poster for ' + trip.title)
    }
    const list = $('clubScenes')
    list.replaceChildren()
    trip.scenes.forEach((scene, i) => {
      const row = document.createElement('li')
      row.dataset.n = pad(i + 1)
      row.textContent = scene.title
      const state = document.createElement('span')
      if (i < roll.index) state.textContent = roll.frames[i].time
      if (i === roll.index) {
        row.setAttribute('aria-current', 'step')
        state.textContent = i ? 'Next' : 'Start'
      }
      row.append(state)
      list.append(row)
    })
    let caption = next?.tip || 'Bring your exposed roll to the counter at Lucent for processing.'
    if (!roll.index)
      caption = 'Follow the arrow on foot. When the subject is in frame, press X or tap Take photo.'
    if (away) caption = 'Start at Lucent in Bellwether Central. Collect four shots and take home a print.'
    if (canCollect) caption = 'The roll is ready. Develop all four shots at the counter.'
    if (collected)
      caption = examining
        ? 'A souvenir from Bellwether. Save the full 3240 × 2520 contact sheet.'
        : 'Review your finished sheet or take another walk.'
    if (replacing) caption = 'Replace these four photos with a new roll? Save a copy first to keep them.'
    $('clubGuide').textContent = caption
    $('clubFoot').textContent = !loaded
      ? 'Opening the darkroom…'
      : !lab.durable
        ? 'Browser storage is off. Shots last for this visit only.'
        : 'Walk photos are kept in this browser. Open Photo walks from the gallery to resume.'
    review.hidden = !roll.index
    review.textContent = replacing ? 'Keep roll' : examining ? 'Back to walk' : 'View sheet'
    action.textContent = !loaded
      ? 'One moment'
      : replacing
        ? 'Replace roll'
        : collected
          ? examining
            ? 'Save sheet'
            : 'New roll'
          : canCollect
            ? 'Develop roll'
            : away
              ? 'Visit Lucent'
              : complete
                ? 'Back to Lucent'
                : roll.index
                  ? 'Continue walk'
                  : active === roll
                    ? 'Resume walk'
                    : 'Start walk'
  }
  function load() {
    const roll = selected(),
      done = finish(roll),
      here = atStore()
    if (!loaded) return
    if (replacing) {
      lab.renew(roll)
      replacing = examining = printed = false
    } else if (roll.collected) {
      if (examining) {
        action.disabled = true
        saveSheet(roll, atlas())
          .then(() => {
            if (selected() === roll)
              $('clubGuide').textContent = 'Print prepared. Check your downloads for the contact sheet.'
          })
          .catch(() => {
            $('clubGuide').textContent = 'Could not prepare the print. Try again in a new tab.'
          })
          .finally(() => (action.disabled = false))
      } else {
        replacing = true
        redraw()
      }
      return
    } else if (done && here) {
      lab.collect(roll)
      if (roll === active) active = null
      printed = examining = true
      redraw()
      return
    }
    if (!here && ((!roll.index && active !== roll) || finish(roll))) {
      if (finish(roll)) active = roll
      menu.close()
      go(leads.lucent)
      say(
        finish(roll) ? 'Visit the counter to develop your roll' : 'Press X at Lucent to start a photo walk',
      )
      return
    }
    active = roll
    menu.close()
    say(sceneAt(active).tip)
  }
  function flip(dir) {
    cursor = (cursor + dir + rolls.length) % rolls.length
    examining = printed = replacing = false
    redraw()
  }
  $('clubPrev').onclick = () => flip(-1)
  $('clubNext').onclick = () => flip(1)
  action.onclick = load
  review.onclick = () => {
    if (replacing) replacing = false
    else examining = !examining
    redraw()
  }
  box.onkeydown = (e) => {
    if (e.code !== 'ArrowLeft' && e.code !== 'ArrowRight') return
    e.preventDefault()
    flip(e.code === 'ArrowLeft' ? -1 : 1)
  }
  lab.refresh(() => {
    if (menu.open && !box.hidden) redraw()
  })
  lab.loaded.then((photos) => {
    loaded = true
    if (!any) {
      for (let photo of photos.slice(-5)) hangPrint(photo)
      const unfinished = rolls.filter((r) => r.index && !r.collected)
      if (unfinished.length && box.hidden) cursor = unfinished[0].which
    }
    if (menu.open && !box.hidden) redraw()
  })
  return {
    show,
    direction: () => guide(p, active, U.eye.value, camera),
    get walking() {
      return !!active
    },
    ready: () => active && frameStudy(p, sceneAt(active), U.eye.value, camera)?.aligned,
    pause() {
      active = null
      say('Photo walk paused · Resume from the gallery')
    },
    record(photo) {
      any = true
      const scene = active && sceneAt(active)
      if (!scene || !frameStudy(p, scene, U.eye.value, camera)?.aligned) return
      photo.title = scene.title
      lab.keep(active, photo)
      if (!still())
        $('shutterBlink').animate([{ opacity: 0.68 }, { opacity: 0 }], {
          duration: 193,
          easing: 'ease-out',
        })
      const next = sceneAt(active)
      return next
        ? 'Frame ' + pad(active.index) + '   ·   ' + scene.title + '   /   Next up, ' + next.title
        : 'Roll complete · Bring it back to Lucent'
    },
  }
}
