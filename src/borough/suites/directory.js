import { stopOutside, landing } from './census.js'

const $ = (id) => document.getElementById(id)
const cardText = [
  'Look along the shelves for a book on loan from downstairs. Open it to read a page or visit the bookshop to keep a copy.',
  'The glass roof of the Exchange is just below. Cross the sitting room and draw the curtains to see the shadow of the mullions on the cloth.',
  'The cabinet sits beside a fruiting citrus tree. Pots and cut flowers from the florist fill the open shelves until you move your own pieces in.',
  'Take the stairs to the bedroom. Try the lamp by the bed or rest until sunset and watch the daylight move across the quilt.',
  'Start the kettle on the hob. When it whistles, pour a cup of spiced tea at the island and look down to take a sip.',
  'Turn out the lights at the switch beside the lift. The city is especially bright through the windows after dusk.',
  'Find one of the clocks on the wall of shelves. Turn its hands to change the hour throughout the habitat.',
  'The brass mirror in the bedroom reflects the clothes you wear. Try on a different outfit from the tailor below.',
  'Try a glaze on a piece from the potter. Keep it in your cabinet and choose a shelf to see the glaze in the daylight here.',
  'Take a seat in the reading chair for a view of the rooftops. Or put on a record in the study at the back.',
  'Pick up the rangefinder from the desk. Take a photograph, then turn to the frame above the desk to hang your print.',
  'Listen to First Bloom or The Crossing. Choose a sleeve above the turntable to start the record, or use the player to stop it.',
]
const upstairs = (r) => ({
  ...landing(r),
  name: r.name,
  deck: r.id,
  kind: 'Guild Rooms',
  guildId: r.trade,
  floor: r.floor,
})
export function roomsGuide({ service, p, pin, go, U, make, signPlate }) {
  const list = $('guildDoors'),
    preview = $('roomPostcard')
  let selected = 1,
    first = true,
    installed = false
  function choose(i, focus = false) {
    const rooms = service.rooms
    if (!rooms?.length) return
    selected = (i + rooms.length) % rooms.length
    const r = rooms[selected]
    $('roomLocation').textContent = r.at.address + '  ·  Floor ' + r.floor
    $('roomHouse').textContent = r.name
    $('roomMaker').textContent = 'Above ' + r.at.name
    $('roomLetter').textContent = cardText[selected]
    const active = selected === p.deck?.trade && p.deck?.suite
    $('roomVisit').textContent = active ? 'Back to room' : 'Go upstairs'
    const colour = '#' + r.paint.toString(16).padStart(6, '0')
    preview.style.backgroundColor = colour
    if (typeof files !== 'undefined' && files['roomCards.webp']) {
      if (!installed)
        preview.firstElementChild.style.backgroundImage = 'url("' + files['roomCards.webp'] + '")'
      installed = true
      preview.firstElementChild.style.backgroundPosition =
        ((selected % 4) * 100) / 3 + '% ' + Math.floor(selected / 4) * 50 + '%'
    }
    preview.setAttribute('aria-label', 'View inside ' + r.name)
    for (let j = 0; j < list.children.length; j++) {
      const b = list.children[j]
      const here = j === selected
      b.setAttribute('aria-pressed', String(here))
      if (here && focus) {
        b.focus({ preventScroll: true })
        b.scrollIntoView({ block: 'nearest', inline: 'nearest' })
      }
    }
    // Start the same worker a walk towards the building would start.
    // A direct trip bypasses the lift's natural loading interval.
    service.guest.summon()
    $('pinHouse').onclick = () => pin(stopOutside(r))
    $('rideHouse').onclick = () => go(stopOutside(r))
    $('roomVisit').onclick = () => {
      if (active) return $('menu').close()
      if (service.guest.ready) return go(upstairs(r))
      const b = $('roomVisit')
      b.disabled = true
      b.textContent = 'Opening…'
      service.guest.summon().then(() => {
        b.disabled = false
        if (!$('menu').open || $('guildRegister').hidden || selected !== i) return
        b.textContent = 'Go upstairs'
        if (service.guest.ready) go(upstairs(r))
        else b.textContent = 'Try again'
      })
    }
  }
  function open() {
    list.replaceChildren()
    if (first && p.deck?.suite) selected = p.deck.trade
    else if (first && service.cabinet.count) selected = service.cabinet.owned()[0].trade
    first = false
    for (let [i, r] of service.rooms.entries()) {
      const b = make('button')
      b.className = 'houseKey'
      b.setAttribute('aria-label', r.name + ' · ' + r.guild + ' · Floor ' + r.floor)
      const badge = make('canvas')
      signPlate(U.shophands.value.image, i, badge, false)
      b.append(badge, make('span', r.name), make('small', String(r.floor).padStart(2, '0')))
      b.onclick = () => choose(i)
      list.append(b)
    }
    choose(selected)
  }
  function next(n) {
    choose((selected + n + 12) % 12, true)
  }
  return { open, next }
}
