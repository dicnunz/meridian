const $ = (id) => document.getElementById(id)
const rows = (list) =>
  list
    .map(
      ([label, key]) =>
        '<div class="line">' +
        label +
        '<span>' +
        key
          .split(' ')
          .map((v) => '<kbd>' + v + '</kbd>')
          .join('') +
        '</span></div>',
    )
    .join('')
const basic = ['Move', 'W A S D'],
  step = ['Nearby action', 'X'],
  back = ['Step away', 'X'],
  view = ['Change view', 'C']
const steering = ['Steer', 'A D'],
  pace = ['Throttle', 'W S'],
  brake = ['Brake', 'Space'],
  alt = ['Up or down', 'E Q']
const cruise = ['Cruise', 'R'],
  exit = ['Return', 'X']
const welcome =
  'Drag to look around. Click to capture the mouse and press Esc to release it. Open the map to travel, set a bearing or save your position.'
function activity(p) {
  if (p.match)
    return [
      'Tennis',
      [
        ['Serve or hit', 'Space'],
        ['Aim', 'A D'],
        ['Drive', 'W'],
        ['Lob', 'S'],
        ['Leave court', 'X'],
      ],
      'Hit when the indicator turns gold. Choose a side before contact.',
    ]
  if (p.derby)
    return [
      'Batting practice',
      [
        ['Aim', 'W A S D'],
        ['Swing', 'Space'],
        ['Follow the ball', 'C'],
        ['Leave the plate', 'X'],
      ],
      'Swing as the indicator turns gold. Watch where each hit lands with the ball camera.',
    ]
  if (p.aerostat)
    return [
      'Observation balloon',
      [['Adjust height', 'W S'], ['Stop or resume', 'R'], ['Move around basket', 'A D'], view, exit],
      'Look down to see the altimeter. The winch stops at the end of the line. Resume to start the descent.',
    ]
  if (p.plane)
    return [
      'Floatplane',
      [
        pace,
        ['Bank', 'A D'],
        ['Pitch', 'E Q'],
        ['Sightseeing circuit', 'R'],
        view,
        ['Return to dock', 'X'],
      ],
      'Use the circuit at the dock for a guided flight. For a manual landing, reduce power and bring the floats down gently over open water.',
    ]
  if (p.pod)
    return [
      'Survey craft',
      [basic, alt, [p.pod.gate ? 'Skip launch' : 'Orbit', 'R'], view, ['Return to dock', 'X']],
      'Use the cabin camera for the instrument panel. O returns you to the habitat.',
    ]
  if (p.streetcar?.training?.active)
    return [
      'Driving the Lakeside Line',
      [['Power', 'W'], ['Brake', 'S'], ['Bell', 'Space'], view, ['Driver’s card', 'Q'], ['Hand back', 'X']],
      'Wait for the doors to close, then take power. Release to coast. Ring in the gold section, brake at the red mark and ease off to roll the last few metres. Score 80 going into each stop to qualify.',
    ]
  if (p.streetcar)
    return [
      'Lakeside Line',
      [
        basic,
        ['Sit or stand', 'Space'],
        view,
        ['Line guide', 'Q'],
        ['Request stop or step off', 'X'],
        ['Take controls', '3'],
      ],
      'Pull the cord to get off at the next stop. Pull again while moving to cancel. Choose another stop in the line guide, or skip to the next one with R.',
    ]
  if (p.tram)
    return [
      'Zenith tram',
      [basic, ['Take a seat', 'X'], view, ['Skip to arrival', 'R']],
      'Walk to the windows for a view along the cable. Step out when the doors open at the far end.',
    ]
  if (p.dive)
    return [
      'Diving',
      [['Swim', 'W A S D'], alt, ['Boost', 'Shift'], ['Glide', 'R'], ['Dive lamp', 'C'], ['Surface', 'X']],
      'Swim where you look. Glide holds your course while you inspect the submerged landscape.',
    ]
  if (p.mode === 'drive')
    return [
      'Driving',
      [['Accelerate or reverse', 'W S'], steering, brake, view, cruise, ['Garage', 'Y']],
      'Steer or brake to take over from cruise. Tap A or D for a lane. Hold D to exit. On a slip road tap A or D for a turn. From a district road, X takes the signed ramp. Choose Direct to steer freely.',
    ]
  if (p.mode === 'tractor')
    return [
      'Tractor',
      [pace, steering, ['Hold throttle', 'R'], ['Look back', 'C'], ['Park', 'X']],
      'Watch the implement behind you and keep steering when you set the throttle.',
    ]
  if (p.mode === 'rail')
    return [
      'Orbital express',
      [basic, ['Sit or stand', 'X'], ['Change view', 'R'], ['Fly alongside', 'F']],
      'Walk up to a seat to sit down. After flying alongside, choose Rail again to reboard.',
    ]
  if (p.mode === 'bike')
    return [
      'Cycling',
      [['Pedal', 'W'], steering, ['Sprint', 'Shift'], brake, ['Pedal assist', 'R'], ['Dismount', 'X']],
      'Use E to ring the bell with sound on. Engage pedal assist while aligned with the road to follow it.',
    ]
  if (p.mode === 'boat')
    return [
      'Lake skiff',
      [pace, steering, cruise, view, ['Dive', 'U'], ['Return to pier', 'K']],
      'Look down in the helm view for the instruments. Stop near a pier to explore on foot.',
    ]
  if (p.mode === 'fly')
    return [
      'Free flight',
      [['Fly', 'W A S D'], alt, ['Boost', 'Shift'], cruise, ['Adjust flight speed', 'T'], ['Land', 'G']],
      'Fly where you look. Cruise holds a level course. Choose a spot on the ground and switch to Walk to land.',
    ]
  if (p.scope)
    return [
      'Telescope',
      [['Change target', 'C'], ['Zoom', 'Wheel'], back],
      'Look through the instrument and cycle through the available views.',
    ]
  if (p.cafeSeat)
    return [
      'Seated',
      [
        ['Look', '↑ ← ↓ →'],
        ['Zoom', 'Wheel'],
        ['Stand up', 'X'],
      ],
      'Take in the view. On a sofa, use the TV control to switch the screen on or off.',
    ]
  return [
    p.wet ? 'Swimming' : 'On foot',
    [basic, ['Run or stroll', 'Shift Q'], ['Jump', 'Space'], view, ['Say hello', 'E'], step],
    welcome,
  ]
}
export function handbook(places, bindings, icon, show) {
  $('bindings').innerHTML = rows(bindings)
  const map = (site) => {
    $('menu').close()
    show('atlas')
    if (site == null) return
    const goal = $('destinations').children[site]
    goal.click()
    goal.focus({ preventScroll: true })
    goal.scrollIntoView({ block: 'nearest' })
  }
  $('guideMap').onclick = () => map()
  for (let group of document.querySelectorAll('.guidePins')) {
    for (let key of group.dataset.stops.split(' ')) {
      const site = Number(key),
        place = places[site]
      const b = document.createElement('button')
      b.className = 'action'
      b.innerHTML = icon('locate')
      b.append(document.createTextNode(place.name))
      b.setAttribute('aria-label', 'Show ' + place.name + ' on map')
      b.title = 'Show on map'
      b.onclick = () => map(site)
      group.append(b)
    }
  }
  return (p) => {
    const [title, lines, hint] = activity(p)
    const touch = matchMedia('(pointer:coarse)').matches
    $('fieldMode').textContent = title
    $('fieldSite').textContent = $('place').textContent || 'Meridian'
    $('fieldKeys').innerHTML = rows(lines)
    $('fieldHint').textContent = touch
      ? 'Drag the stick to move and swipe the landscape to look. ' +
        (hint === welcome
          ? 'Tap the action beside Map to interact. The key list also works with a keyboard.'
          : hint)
      : hint
    for (let q of document.querySelectorAll('#help details')) q.open = false
  }
}
