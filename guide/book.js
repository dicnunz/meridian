import fs from 'node:fs'
import path from 'node:path'
import { strict as assert } from 'node:assert'
import { atlas, bell, surface, cityRail, islandsMap, woodland } from './charts.js'
import { cards, sections } from '../src/weekend/stops.js'
import { travelLink, requestedCard } from '../src/weekend/pass.js'
import { locations } from '../lookouts/locations.js'

const pathOf = (name) => path.join(import.meta.dirname, name)
const read = (f) => fs.readFileSync(pathOf(f), 'utf8')
const number = (i) => String(i).padStart(2, '0')
const escape = (s) => s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('"', '&quot;')
const plates = new Set(['relief'])
const photo = (key, description = '', position = '50% 50%', size = '') => {
  plates.add(key)
  return `<div class="camera ${size}" data-photo="${key}" style="background-position:${position}" ${description ? 'role="img" aria-label="' + escape(description) + '"' : 'aria-hidden="true"'}></div>`
}
const pages = []
function page(name, tag, body, style = '') {
  const i = pages.length + 1
  const head = `<header class="running"><a href="#p3" aria-label="Contents">${logo()} Meridian</a><span>${tag}</span><b>${number(i)}</b></header>`
  const foot = `<footer><a href="#p3">Contents</a><a href="#p4">Map</a><a href="#p5">Stops</a><a href="#p24">Keys</a><a href="#p25">360°</a><span>${number(i)} &nbsp; / &nbsp; 28</span></footer>`
  const edge = i !== 1 && i !== 28
  pages.push({
    i,
    name,
    tag,
    html: `<section id="p${i}" aria-label="${escape(name)}" class="paper ${style}">${edge ? head : ''}<div class="column">${body}</div>${edge ? foot : ''}</section>`,
  })
}
const arrow = '<span class="arrow" aria-hidden="true">↗</span>'
const logo = () =>
  `<svg viewBox="0 0 54 54" class="mark" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="27" cy="27" r="20"/><ellipse cx="27" cy="27" rx="10" ry="20" transform="rotate(36 27 27)"/><path d="M11 29C-12 58 19 42 39 25Q63 3 42 13"/><circle cx="45" cy="19.1" r="3" fill="currentColor" stroke="none"/></svg>`
const jump = (url, html, label) => `<a href="${url}" class="play" aria-label="${escape(label)}">${html}</a>`
const key = (s) => `<b class="key">${s}</b>`
const text = (s) => s.replace(/\[([^\]]+)\]/g, (_, t) => key(t))
const words = (s) => `<p>${text(s)}</p>`
const eyebrow = (s) => `<div class="kicker">${s}</div>`
const title = (name, deck = '', label = '') =>
  `<div class="intro">${label ? eyebrow(label) : ''}<h1>${name}</h1>${deck ? words(deck) : ''}</div>`
const section = (name, s) => `<article><h2>${name}</h2>${words(s)}</article>`
const columns = (...items) => `<div class="cols n${items.length}">${items.join('')}</div>`
const hint = (name, desc) => `<aside class="tip">${eyebrow(name)}${words(desc)}</aside>`
const tag = (name, n) => `<span class="ticket">${name} <b>${number(n)}</b> ${arrow}</span>`
const ticket = (k, label) => {
  const c = cards.find((c) => c.key === k)
  assert(c, k)
  return jump(travelLink(c), tag('9', c.id + 1), label || 'Play ' + c.title)
}
const place = (id, name) =>
  jump('Meridian.html?site=' + (id - 1), tag('M', id), name || 'Travel to ' + atlas.places[id - 1].name)
const panorama = (p) => `Meridian-360.html?look=${p.slug}`
const lens = (slug) => {
  const p = locations.find((v) => v.slug === slug)
  assert(p)
  return jump(panorama(p), tag('360°', locations.indexOf(p) + 1), 'Look around ' + p.name)
}
const play = (k, label, body) =>
  `<article class="feature"><div class="line"><h2>${label}</h2>${typeof k === 'number' ? place(k) : ticket(k)}</div>${words(body)}</article>`
const list = (rows, cls = '') =>
  `<div class="facts ${cls}">${rows.map(([a, b]) => `<div><strong>${a}</strong><span>${text(b)}</span></div>`).join('')}</div>`
const fig = (img, capt = '', height = 326, pos = '50% 50%') =>
  `<figure style="--ht:${height}px">${photo(img, capt, pos)}${capt ? '<figcaption>' + capt + '</figcaption>' : ''}</figure>`
const banner = (img, h1, s, ht = 344, pos = '50% 50%') => fig(img, '', ht, pos) + title(h1, s)
const drink = (img, k, h, desc) => `<div class="split">${photo(img, h)}${play(k, h, desc)}</div>`
const trim = (rows) =>
  `<div class="trim">${rows.map(([s, h, desc]) => drink(s, h, desc[0], desc[1])).join('')}</div>`
const cell = (p) => {
  const q = cards.find((c) => c.key === p)
  assert(q, p)
  return `<div class="stop-photo" role="img" aria-label="${escape(q.title)}" style="background-position:${(q.id % 6) * 20}% ${Math.floor(q.id / 6) * 20}%"></div>`
}
const invitation = (k, h, s) => `<div class="tripline">${cell(k)}${play(k, h, s)}</div>`
const visit = (k, h, s) => `<div class="tripcard"><div class="crop">${cell(k)}</div>${play(k, h, s)}</div>`
const thumb = (k, h, s) => `<div class="tripcard">${photo(k, h)}${section(h, s)}</div>`
const book = (n, label) => `<a href="#p${n}" class="internal">${label} <span>→</span></a>`
const year = 'Second edition'
const contents = [
  ['Getting started', 2, 'Controls, highlights and saved trips'],
  ['The whole station', 4, 'Unwrapped map and all 41 stops'],
  ['Bellwether', 6, 'By streetcar, through the market, across the green'],
  ['After sunset', 10, 'The Summer Players and the sky organ'],
  ['Lantern Islands', 12, 'Waterbuses, flower letters and Watch Light'],
  ['Out of town', 16, 'Mill roads, the big top and the midway'],
  ['Game day', 19, 'Sports, strategy and a crane on the waterfront'],
  ['Beyond the farms', 20, 'Flight, forest paths and underwater trails'],
  ['Camera and controls', 23, 'Compose a photograph, save a location or change pace'],
  ['Twenty panoramas', 25, 'A separate gallery with directional sound'],
  ['Cinema', 26, 'The Hours Between, with a seat at every scene'],
  ['Before you leave', 27, 'Practical notes, credits and offline help'],
]
page(
  'The Glass Quarter',
  'Field guide',
  `<div class="cover-top"><div>${logo()} <span>Field guide</span></div><span>${year}</span></div>
    <a href="#p2" class="sleeve">
      ${photo('cover', 'Palm Court in the central station. A clock hangs beneath the arched iron roof.', '52% 53%')}
      <div class="mast"><h1>Meridian</h1><em>The Glass Quarter</em></div>
    </a>
    <div class="cover-bottom"><b>01</b><span>Bellwether Central<br/>Palm Court</span><a href="#p3">Open the guide &nbsp;→</a></div>`,
  'cover edge',
)
page(
  'Where to begin',
  'First visit',
  title(
    'Where to begin',
    'Open <strong>Meridian.html</strong> in a desktop browser with WebGL 2. Choose City, Country, Flight or Tour while the world loads. Choose City for the station clock.',
  ) +
    fig(
      'guide',
      'Highlights opens on 9 or the Meridian emblem. Pick a photograph, then choose Visit.',
      330,
      '50% 42%',
    ) +
    columns(
      section(
        'The first few steps',
        'Drag the scene to look around. Move with [W A S D], hold [Shift] to run and read the action beside [X]. Turn on sound with [B]. Press [?] for help with your current activity.',
      ),
      section(
        'Choose your stops',
        'Open [9] for 36 activities. Use the arrows to browse and [Enter] to visit. [S] saves a favourite. In Saved, use Shift and the up or down arrow to change the order. Pick Trip card for an illustrated plan.',
      ),
    ) +
    `<div class="sample"><div>${ticket('fluke')}${place(35)}${lens('court')}</div>${words('Read these as Highlights 04, map stop 35 and panorama 01. In the HTML guide, select a tag to go there. Keep the guide and both Meridian HTML files together.')}</div>`,
)
page(
  'Contents',
  'Field guide',
  title('Inside the guide') +
    `<nav class="contents">${contents.map(([name, n, desc]) => `<a href="#p${n}"><span>${number(n)}</span><div><strong>${name}</strong><small>${desc}</small></div><b>→</b></a>`).join('')}</nav>`,
  'toc',
)
page(
  'The whole station',
  'Surface chart',
  title('The whole station') +
    surface() +
    `<div class="legend"><span><i class="dash"></i>Express rings</span><span><i></i>Zenith tram</span><span>${book(5, 'Index')}</span></div>` +
    words(
      'The map opens the cylinder along one seam. The left and right edges meet. North is up. The lake surface measures 94.25 km around and the end walls are 100 km apart.',
    ),
  'dark globe',
)
const towns = atlas.places.map((d) =>
  jump(
    'Meridian.html?site=' + (d.id - 1),
    `<span>${number(d.id)}</span><strong>${escape(d.name)}</strong><i>${arrow}</i>`,
    'Visit ' + d.name,
  ),
)
page(
  'All 41 stops',
  'Surface chart',
  title(
    'All 41 stops',
    'Open [M], choose a number and select Travel here. Set bearing points the way from your current position. Zoom in to see local streets. Nearby stops share a label on the printed map.',
  ) +
    `<div class="towns">${towns.join('')}</div>` +
    hint(
      'A point of your own',
      'Choose a point between landmarks to arrive in low flight. Press [G] to land. Stop 14 takes you straight out into orbit.',
    ),
  'all-stops',
)
page(
  'Bellwether Central',
  'Bellwether',
  banner(
    'rails',
    'Bellwether Central',
    'Listen for the bell. The green cars of the Lakeside Line leave from the edge of Palm Court and circle the western half of town.',
    349,
  ) +
    columns(
      play(
        'orrery',
        'Wind the fountain',
        'Start below the clock. Stand at the wheel and press [X]. Watch the globe gain speed as the jet in the centre rises. Turn towards the rails to find the first platform.',
      ),
      play(
        'tram',
        'Take the line',
        'At the stop, press [X] to wait or board. [Space] takes a seat. [Q] opens the line guide, [R] skips to the next stop and [X] pulls the cord. Step off when the doors open.',
      ),
    ) +
    hint(
      'At the controls',
      'On board, press [3]. Give it power with [W]. Coast, ring the bell on gold with [Space] and brake on red with [S]. Press [Q] for your progress or [X] to hand back the car.',
    ),
)
page(
  'Thirty outings',
  'Bellwether',
  title(
    'Thirty outings',
    'Use [5] for the City guide. Each outing has a starting point and a stamp. Choose a stop and go straight there, or follow a bearing on foot.',
  ) +
    cityRail() +
    '<div class="walks">' +
    bell.outings
      .map((d, i) => `<div><b>${number(i + 1)}</b><span>${escape(d.name)}</span></div>`)
      .join('') +
    '</div>' +
    '<p class="small">The route numbers above follow the eight streetcar platforms. The list follows the City guide, six outings per chapter.</p>',
  'walk-index',
)
page(
  'From market to roof',
  'Bellwether',
  title('From market to roof') +
    fig('hall', 'The stalls inside Glass Market. Follow the strip of sunlight to the counters.', 259) +
    columns(
      play(
        'bakery',
        'Pack a basket',
        'Open [4] for invitations. At Glass Market, press [X] to choose the food. Carry your basket to a table. Use [Backspace] to return it.',
      ),
      play(
        'garden',
        'Dawn Garden',
        'Take the express lift with [X]. Walk above the street signs, then look over the parapet to find the glass hall below.',
      ),
    ) +
    `<div class="pair">${photo('meadowgold', 'Meadowgold pear label on a brick wall')}${play('mural', 'Ghost Signs', 'Use the work lift to reach an old painted sign. Clean the lettering and make a print. Open [6] for the collection of sixteen signs.')}</div>`,
)
page(
  'A walk with Basil',
  'Bellwether',
  banner(
    'dog',
    'A walk with Basil',
    'Watch the ears and the turn of the head. Basil follows the ball with his eyes before he breaks into a run.',
    315,
  ) +
    columns(
      play(
        'dog',
        'Play fetch',
        'Meet Basil on Tailors’ Green with [X]. Hold [Space] to aim, then release. Give him room to turn and come back. Change views with [V] or use [K] for a photograph.',
      ),
      section(
        'Walk together',
        'Choose Walk together with [J]. Cross the green at a stroll, stop and wait for him to catch up. Press [X] to send him home. Two more dogs live at Victory Lawn and Mill Park.',
      ),
    ) +
    '<div class="pair">' +
    photo('pat', 'A hand reaches down to Basil') +
    photo('field', 'Basil runs across the lawn') +
    '</div>' +
    '<p class="small">In the game of fetch, [P] pets him, [R] asks for a paw and [G] offers a biscuit.</p>'.replace(
      /\[(.)\]/g,
      '<b>$1</b>',
    ),
)
page(
  'The Summer Players',
  'After sunset',
  banner(
    'jazz',
    'The Summer Players',
    'At Basin Gardens, take a seat at the piano. Listen through eight bars before playing. The marimba and bass will come back round.',
    327,
  ) +
    columns(
      play(
        'piano',
        'Play a chorus',
        'Press [X] to join. The white keys run from [A] to [K] along the middle row. Use [W E T Y U] for the black keys. Gold dots suggest notes that fit the chord. [Z] and [C] change octaves.',
      ),
      section(
        'Make a record',
        'Press [R] to start your layer and again to finish it. Listen on the next pass. Keys [1–5] switch individual players on or off. Choose Save WAV to keep the stereo mix.',
      ),
    ) +
    '<div class="pair">' +
    photo('player', 'A member of the band on the stand') +
    section(
      'A second tune',
      'Choose outing 15 from the City guide to play <em>The Last Ferry</em>. Count three beats to the bar. This bandstand remembers a separate piano part.',
    ) +
    '</div>',
  'dark',
)
page(
  'Music in the sky',
  'After sunset',
  banner(
    'pair',
    'Music in the sky',
    'Start at Victory Arch. A full-sized whale and calf, drawn by thousands of individual lights, move over the city. Press [X] to sit at the sky organ.',
    320,
  ) +
    columns(
      play(
        'fluke',
        'The first crossing',
        'Use [1–8] for the eight notes. Each lights a different part of the formation. Press [V] to follow the whales from above, then fly beside them. [M] turns the melody on and off.',
      ),
      play(
        'moons',
        'The moon dial',
        'At Selene Steps, follow the light down the arms of five jellyfish. Choose the overhead view for a different pattern. [H] hides the controls and [K] takes a picture.',
      ),
    ) +
    '<div class="pair">' +
    photo('wild', 'Light travels along the tentacles of the moon jellies.') +
    section(
      'Four bars',
      'Press [R], play a note and fill four bars. Add a second part over the first. Press [W] to download your loop in stereo and [X] to leave.',
    ) +
    '</div>',
  'midnight',
)
page(
  'Lantern Islands',
  'The harbour',
  title(
    'Lantern Islands',
    'Walk the length of a canal without crossing a road, follow a bicycle over a bridge, or take a waterbus through the middle of the market district.',
  ) +
    `<div class="port"><div>${islandsMap()}</div><div class="banks">
   ${play(41, 'At Citrine', 'Open the map at 41. Use Sights, Ferries and Streets to pick out the first place to visit. Zoom in for parked cars and bicycles.')}
   ${play('cycle', 'Take the bridge', 'Borrow a bicycle with [X]. Use [W] to pedal, [E] for the bell and [X] to step off. Look back at the glass roof of Citrine Market.')}
   ${play('skiff', 'Take the water', 'At Linen Island press [K] to launch a skiff. Steer with [A D] and look down in the helm view for the chart. Press [K] to return.')}
  </div></div>` +
    '<div class="routekey"><span><i></i>Island Line</span><span><i></i>Blue Line</span><span>32 islands &nbsp; · &nbsp; 42 road bridges</span></div>',
  'port-page',
)
page(
  'The two waterbuses',
  'Lantern Islands',
  banner(
    'firecrest',
    'The two waterbuses',
    'Two timetables meet at Citrine. Take the red boat west to Watch or the blue one north to the cargo cranes at Long Wharf.',
    292,
  ) +
    columns(
      play(
        'red',
        'Firecrest',
        'Board the red Island Line with [X]. Change views with [V]. Try the helm, sound the whistle with [F] and look for the lighthouse beyond the clock tower.',
      ),
      play(
        'blue',
        'Kingfisher',
        'From Long Wharf, follow the Blue Line south. Walk the saloon with [W A S D]. Turn to face the wake after the boat slips under the bridge.',
      ),
    ) +
    fig('crane', 'Container ship and gantries at Plover Docks.', 145, '50% 55%') +
    hint(
      'Getting ashore',
      'Press [G] to choose a landing. Use [Q] or [E] to skip a leg, [T] for the transfer at Citrine and [X] to step ashore.',
    ),
)
page(
  'Flowers for seven gardens',
  'Lantern Islands',
  title('Flowers for seven gardens') +
    fig(
      'hydrangea',
      'At the Tulip counter. Move the vase to see which stems still need colour.',
      314,
      '50% 37%',
    ) +
    columns(
      play(
        'flowers',
        'Read the letters',
        'Step up to Tulip in Citrine Market. Open the counter with [X], then [G] for the letters. Choose a garden with [Q E]. Try [R] for an idea or return to the counter with [G].',
      ),
      section(
        'Arrange the stems',
        'Tap a stem or choose a ring with [Q E]. Use [Space] to cycle through flowers. Drag to turn the vase. [F] changes the pot, [C] the glaze, [Z] undoes and [J] makes a postcard.',
      ),
    ) +
    '<div class="pair">' +
    photo('bouquet', 'A postcard printed at the florist') +
    section(
      'Make a delivery',
      'With a letter open, choose [T] to carry the arrangement along a marked route, or [Space] to go straight there. Use [X] to leave it by the orrery and read the reply.',
    ) +
    '</div>',
  'flowers-page',
)
page(
  'The light on the point',
  'Lantern Islands',
  banner(
    'lighthouse',
    'The light on the point',
    'Count the steps, follow the beam across the roofs and try the field glass. The islands look smaller from the gallery.',
    300,
  ) +
    columns(
      play(
        'watch',
        'Watch Light',
        'Press [X] by the tower. Climb the spiral with [W] or [S], one flight at a time. [Space] starts the automatic climb. Use [E] for the gallery and [V] for the field glass.',
      ),
      section(
        'Keep a record',
        'Use [Q] and [E] to check the six bearings. Press [K] to record what you see and [J] for a page from the keeper’s log. Come back after dark for the sweep of both beams.',
      ),
    ) +
    '<div class="pair">' +
    photo('watch', 'Anchor on the approach to Watch Light') +
    photo('log', 'A sheet of photographs from the keeper’s log') +
    '</div>' +
    `<div class="tinyLine">${lens('watch')}<span>A view from beside the tower, at dusk</span></div>`,
  'dark lighthouse',
)
page(
  'Beyond the ring road',
  'Peach Oaks',
  banner(
    'grain',
    'Beyond the ring road',
    'A grain elevator is a good place to leave the fast road. Most sit on the high street, a few steps from a parked car or a shopfront.',
    308,
  ) +
    columns(
      play(
        'mill',
        'Mill towns',
        'Zoom in on the map between cities and look for a mill. There are 602 new villages along these roads. In Peach Oaks, walk past the elevator towards the lights on the north common.',
      ),
      play(
        'bridge',
        'Cross the lake',
        'Start in cruise on Marigold Ring. Use [C] for a view over the bonnet. In assisted driving, tap [A] or [D] to change lanes and hold [D] to exit. Try [7] for the Road book.',
      ),
    ) +
    '<div class="pair">' +
    photo('road', 'A motorist crosses Starlight Bridge') +
    photo('signal', 'The elevated orbital railway') +
    '</div>' +
    '<p class="small">Use <b>8</b> for directions, <b>Y</b> for the garage and <b>G</b> to walk away from the car.</p>',
)
page(
  'The lights of Peach Oaks',
  'County fair',
  title(
    'The lights of Peach Oaks',
    'Enter at [M] 40. Stand under the red and cream arch and look up through the wheel at the fields overhead.',
  ) +
    fig('fair', '', 282, '50% 52%') +
    columns(
      play(
        'wheel',
        'Sun Wheel',
        'Press [X] to board. Each of the 36 cars swings on its own pivot. Press [Space] at the top for a photograph. Use [V] to change views, [K] for the album and [X] to leave.',
      ),
      play(
        'horse',
        'Flying Mares',
        'Ride a painted horse at the carousel. Change the speed with [R]. Try [L] for a temporary change of light. Look inwards past the poles to the central pipes.',
      ),
    ) +
    '<div class="pair">' +
    photo('mares', 'A brass pole beside a painted horse') +
    play(
      'comet',
      'Violet Comet',
      'Take a seat under the striped roof. Use [Q E] to find a stunt, switch to the rafters and try [R] to see the catch in slow motion.',
    ) +
    '</div>',
  'burgundy',
)
page(
  'A prize on the midway',
  'County fair',
  banner(
    'comet',
    'A prize on the midway',
    'Leave the trapeze and take the short walk to the fair booths. Two of the striped awnings shelter games you can play.',
    263,
  ) +
    columns(
      play(
        'ring',
        'Ring Toss',
        'Aim at a bottle, hold the mouse button or [Space] and let go on gold. Choose a new target with [Q E]. Try the near row first.',
      ),
      play(
        'star',
        'Lucky Star',
        'Pick a balloon, then tap or press [Space] to throw a dart. [V] toggles Assist in both games. Use [R] to try another round.',
      ),
    ) +
    '<div class="pair tickets">' +
    photo('ring', 'Printed Ring Toss souvenir') +
    photo('ticket', 'Printed Lucky Star souvenir') +
    '</div>' +
    '<p class="small">Use <b>W</b> for a souvenir of the round. The illustrated ticket includes your result.</p>',
)
page(
  'Game day',
  'Bellwether and beyond',
  title(
    'Game day',
    'Press [9] and choose Games. Select a photograph, choose Visit and use [X] at the starting point. Each game brings its own controls.',
  ) +
    `<div class="gamegrid">
   ${visit('race', 'Model regatta', 'Steer a little ahead of the next gate. Change views to see the course from the water.')}
   ${visit('chess', 'Giant chess', 'Choose a piece. The paving lights up under the squares it can reach.')}
   ${visit('soccer', 'Penalty kicks', 'Watch the keeper. Pick a corner and vary the power of the next shot.')}
   ${visit('court', 'Grass court', 'Use [A D] to aim and [Space] to hit on gold. [W] drives, [S] lobs.')}
   ${visit('gantry', 'Gantry shift', 'Move the trolley with [W A S D]. Let the load settle, then lower it with [Space].')}
   ${visit('bat', 'Batting practice', 'Go to Larkspur Field. Aim with [W A S D]. Swing with [Space] as the indicator turns gold.')}
  </div>`,
  'games',
)
page(
  'Above the fields',
  'Beyond the farms',
  banner(
    'farm',
    'Above the fields',
    'Start with Country and turn towards the lake. You can leave the road on foot, in a balloon, or in free flight.',
    286,
  ) +
    columns(
      play(
        'aerostat',
        'Haven Balloon',
        'Step into the basket with [X]. Look down at the altimeter and use [R] to pause the winch. [A D] move around the basket. Press [X] to return.',
      ),
      play(
        'plane',
        'Floatplane',
        'Board at Haven Air Dock. Press [R] to follow a sightseeing circuit, or use [A D] to bank and [E Q] to pitch. [C] changes your view.',
      ),
    ) +
    '<div class="pair">' +
    cell('orbit') +
    play(
      'orbit',
      'Out into orbit',
      'Press [O] to go outside. Use [R] to circle the habitat and switch to the cockpit with [C]. For the full launch sequence, start on the ground at South Terminal, map stop 33.',
    ) +
    '</div>' +
    '<p class="small">In free flight, <b>E</b> climbs and <b>Q</b> descends. Use <b>T</b> to adjust the maximum speed.</p>',
)
page(
  'Alder Trail',
  'Beyond the farms',
  title(
    'Alder Trail',
    'Choose [M] 32. The farm roads give way to a path through the trees. Turn sound on, hold [Q] to stroll and keep an eye on the edge of the clearing.',
  ) +
    '<div class="hike">' +
    woodland() +
    '<div class="banks">' +
    play(
      32,
      'The lake circuit',
      'The gold signs mark a 2.12 km loop. At North fork, take either side of the lake. Leave the main path at Beach fork and follow the cream signs out onto the pier.',
    ) +
    section(
      'Over the ridge',
      'The blue-green signs mark the 443 m ridge path. Check the junction at East ridge for a way back to the lakeside.',
    ) +
    '<div class="tinyLine">' +
    lens('hart') +
    '<span>At the glade</span></div></div></div>' +
    '<div class="pair">' +
    photo('butterfly', 'A butterfly alight on a bird of paradise flower') +
    play(
      'butterfly',
      'A closer look',
      'For another kind of wildlife, take the macro lens into East Meadow. Watch a butterfly settle, focus on the markings and take a picture.',
    ) +
    '</div>',
  'alder',
)
page(
  'Up close',
  'At a different scale',
  title(
    'Up close',
    'Try three changes of scale. Take a seat at a moving model of the heavens, follow a toy locomotive or drop below the lake surface.',
  ) +
    '<div class="three">' +
    drink(
      'sun',
      'coffee',
      'Coffee at Sapphire',
      'Use [X] to sit by the orrery and look up at the turning rings. Find the reflection of a moon between the jets. All seven island gardens have a different fountain.',
    ) +
    drink(
      'trains',
      'miniature',
      'Model railway',
      'Go to the Upper Gallery. Press [X], select a piece with the arrows and use [Space] to turn it. Work backwards from the goal. [Z] undoes the last change and [H] opens the instructions.',
    ) +
    '<div class="split">' +
    cell('reef') +
    play(
      'reef',
      'Sunfish Shoal',
      'Follow a shoal of fish into the submerged garden. Swim where you look. Change depth with [E Q], toggle the lamp with [Z] and glide with [R]. Press [X] to surface.',
    ) +
    '</div></div>',
  'scales',
)
page(
  'The camera club',
  'Photo walks',
  banner(
    'sunset',
    'The camera club',
    'Go to Lucent in Bellwether. Pick a walk, read the assignments and take a roll of photographs back to the darkroom.',
    311,
  ) +
    columns(
      play(
        'camera',
        'A walk for Lucent',
        'Press [X] at the counter. Try one assignment at street level and another from above. Compare the prints before choosing one for the wall.',
      ),
      section(
        'A shot of your own',
        'In ordinary play, press [Shift + P] to freeze the scene. Drag to frame it and tap to focus. Adjust the lens, aperture and exposure. Try a wide crop for the skyline.',
      ),
    ) +
    list([
      ['P', 'Save a JPEG up to 3,840 pixels in Photo mode.'],
      ['O', 'In Photo mode, save a full sphere as a 360° JPEG or an interactive HTML panorama.'],
      ['I', 'Revisit the last five photos from this session.'],
      ['K', 'Take a picture on a ride, at Watch Light or in the sky organ.'],
    ]),
)
page(
  'Controls & saves',
  'Reference',
  title(
    'Controls & saves',
    'Most controls depend on where you are. Read the nearby action first. If you lose your bearings, leave the activity with [X] and press [?].',
  ) +
    columns(
      list([
        ['W A S D', 'Move or steer'],
        ['Shift / Q', 'Run or stroll'],
        ['Space', 'Jump or brake'],
        ['X', 'Use, board or step away'],
        ['E', 'Greet a neighbour'],
        ['G / V', 'Walk or drive'],
        ['N / F', 'Rail or free flight'],
        ['L / K', 'Bicycle or skiff'],
        ['U / O', 'Dive or orbit'],
        ['C / R', 'View or cruise'],
      ]),
      list([
        ['M', 'Map and positions'],
        ['T', 'Environment'],
        ['B / H', 'Sound or interface'],
        ['Z', 'Flashlight'],
        ['J', 'Guided tour'],
        ['1 / 2', 'Shops or streetcars'],
        ['4 / 5', 'Picnics or City guide'],
        ['6 / 7', 'Ghost Signs or Road book'],
        ['8 / 9', 'Directions or Highlights'],
        ['Esc', 'Release mouse or close'],
      ]),
    ) +
    columns(
      section(
        'On a screen',
        'Drag the left stick to move and swipe the scene to look. Use the right arrows to jump or change height. Landscape orientation gives you more room.',
      ),
      section(
        'On a controller',
        'Use both sticks. A jumps or brakes, X interacts and Y changes views. View opens the map. The controller needs a standard browser mapping.',
      ),
    ) +
    hint(
      'Save a position',
      'Press [M] and choose Save position. Use Recall to go back to one of your last 24 locations. Keep the same browser, profile and address. A Session label means the position lasts until you close or reload the page.',
    ),
  'controls',
)
page(
  'Twenty panoramas',
  'Companion gallery',
  title(
    'Twenty panoramas',
    'Open <strong>Meridian-360.html</strong>. These are full spheres photographed in the game. Each lets you turn and zoom at a fixed point without WebGL.',
  ) +
    '<div class="contact">' +
    locations
      .map((p, i) =>
        jump(
          panorama(p),
          photo('sphere-' + p.slug) + `<b><span>${number(i + 1)}</span>${p.name}</b>`,
          'Panorama ' + p.name,
        ),
      )
      .join('') +
    '</div>' +
    '<div class="gutter">' +
    words(
      'Drag to turn. Pinch or scroll to zoom. [B] starts directional sound. Try [U] to look straight up, [Space] to turn slowly and [P] to keep a photo.',
    ) +
    words(
      'Press [M] for the gallery. Choose Play here to step into the game at the same spot. Keep both files side by side. [Home] resets the view.',
    ) +
    '</div>',
  'dark contact-page',
)
page(
  'The Hours Between',
  'Cinema',
  title(
    '<em>The Hours Between</em>',
    'Twenty-five scenes, from the wind in the wheat to two whales above the city. The opening shot lasts five seconds. So does every shot that follows.',
  ) +
    fig('whalelight', '', 373, '50% 20%') +
    columns(
      section(
        'Watch it inside the world',
        'Press [J]. Use [B] for sound and [C] for captions. Pause with [Space], choose a scene with [G] or drag along the timeline. [H] hides the controls.',
      ),
      section(
        'Leave the film',
        'Choose Take control on the shot you like. Try the model railway or turn towards the marquee at Peach Oaks. In play, the world keeps moving after the cut.',
      ),
    ) +
    `<div class="showtime">${jump('Meridian.html?start=tour', 'Start the tour ' + arrow, 'Start the live tour')}<span>02:05 &nbsp;·&nbsp; Stereo &nbsp;·&nbsp; English captions</span></div>` +
    '<p class="small">For the rendered film, press <b>G</b> during the tour, choose <b>MP4</b> and select <b>Meridian-Travel.mp4</b>. Take control works with either version.</p>',
  'midnight cinema',
)
page(
  'Before you leave',
  'Practical notes',
  title('Before you leave') +
    columns(
      section(
        'Opening the world',
        'Extract the folder. On a Mac, drag Meridian.html into Chrome. Allow time to unpack the terrain and prepare shaders. If files cannot run directly, see the loopback launcher below.',
      ),
      section(
        'Keeping it comfortable',
        'Use [T] to change the field of view, look sensitivity, head movement or weather. Choose Smooth or Low for movement on slower devices. Wait a moment after stopping for the fine detail.',
      ),
    ) +
    hint(
      'Local launcher',
      'With Python 3.9 or later, open a terminal in the extracted folder. Run <code>python3 play.py --guide</code> on a Mac or Linux, or <code>py play.py --guide</code> on Windows. Leave the terminal open. Press Ctrl+C there to stop.',
    ) +
    columns(
      section(
        'If 3D is unavailable',
        'The separate 360° gallery uses a 2D canvas. The Pocket version has smaller photographs. For headsets, the optional JPEG set uses 2:1 mono spheres with GPano tags.',
      ),
      section(
        'About the pictures',
        'The game and films supplied the scenery in these pages. Lighting and detail vary during travel. The public clocks, maps and distances belong to a fictional world.',
      ),
    ) +
    '<div class="credits">' +
    eyebrow('Selected credits') +
    words(
      'Three.js and fflate use MIT licences. Materials, models and music samples include CC0 contributions from Poly Haven, MakeHuman and VS Chamber Orchestra. The Moon uses NASA’s CGI Moon Kit. Planetary data includes maps by INOVE / Solar System Scope under CC BY 4.0. Full credits, adaptations and licence links are in the Credits folder.',
    ) +
    '</div>',
  'notes',
)
page(
  'At first light',
  'Second edition',
  `<div class="closing">${photo('flight', 'Morning above Bellwether. The loop of land continues across the sky.', '57% 50%')}<div>
   ${logo()}<h1>Meridian</h1><div class="tagline">The Glass Quarter</div>
   <p>Turn towards the fields overhead.<br/>Pick one. You can get there.</p></div></div>
   <div class="cover-bottom">${jump('Meridian.html?start=flight', 'Go flying &nbsp; ' + arrow, 'Start in flight')}<a href="#p3">Back to contents &nbsp;→</a></div>`,
  'edge back',
)

assert.equal(pages.length, 28)
const entries = [
  ...pages.map((p) => ['Pages', p.name, p.tag, '#p' + p.i, number(p.i)]),
  ...cards.map((c) => [
    'Highlights',
    c.title,
    c.area + ' · ' + sections[Math.floor(c.id / 6)],
    travelLink(c),
    '9 · ' + number(c.id + 1),
  ]),
  ...atlas.places.map((p) => [
    'Map',
    p.name,
    p.kind,
    'Meridian.html?site=' + (p.id - 1),
    'M · ' + number(p.id),
  ]),
  ...locations.map((p, i) => ['360°', p.name, p.type, panorama(p), number(i + 1)]),
]
for (const c of cards) {
  const url = travelLink(c)
  assert.equal(requestedCard(new URL(url, 'https://example.invalid/').searchParams), c)
  assert(
    pages.some((p) => p.html.includes(url)),
    c.key,
  )
}
function inline(f) {
  const ext = f.slice(f.lastIndexOf('.') + 1)
  return (
    'url("data:image/' +
    (ext === 'jpg' ? 'jpeg' : ext) +
    ';base64,' +
    fs.readFileSync(pathOf(f)).toString('base64') +
    '")'
  )
}
const styles = [...plates].map((name) => {
  const f =
    name === 'relief' ? 'relief.jpg' : 'plates/' + name + (name.startsWith('sphere-') ? '.webp' : '.jpg')
  return `[data-photo="${name}"]{background-image:${inline(f)}}`
})
styles.push('.stop-photo{background-image:' + inline('../assets/weekend.webp') + '}')
const source = read('reader.html')
  .replace('/*STYLE*/', () => read('book.css') + '\n' + styles.join('\n'))
  .replace('<!--PAGES-->', () => pages.map((p) => p.html).join('\n'))
  .replace('<!--ICON-->', logo)
  .replace('/*INDEX*/', () => JSON.stringify(entries).replaceAll('<', '\\u003c'))
  .replace('/*SCRIPT*/', () => read('reader.js'))
fs.writeFileSync(pathOf('Meridian-field-guide.html'), source)
console.log(
  'Wrote',
  pages.length,
  'pages,',
  plates.size,
  'plates,',
  entries.length,
  'index entries and',
  Buffer.byteLength(source),
  'bytes.',
)
