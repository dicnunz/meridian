// Run tests in separate Node processes. Each group gets its own survey
// file. Keep diagnostic logs and optional browser captures under qa/.
import fs from 'node:fs'
import path from 'node:path'
import { spawnSync } from 'node:child_process'
import { surveyImage } from './encode.js'

const geometry =
  'check loop water traffic tiller gait range derby quality birds cityBirds coach falls orbit hull parcels streets commons powertrain follow hiking cycling route passing tennis swing ruts linen garden grip pedals kestrel viaduct diveSurvey homes towers arcades visitors clearance carshare zenith neighbours stalls deliveries seaplane corridor footprints tempest helm alder woodland attitude deer glades excursion terminalWalk concourse rollingShade serviceBays cluster sward archive veranda doorplates districtLights forestWarp sundial winch spans lattice workshop cascade screens preparation facets energy glassQuarter loungeSeats repetition rounds lightmeter yard reliefExhibit boroughNet lakeside trolleyWire pickup rollingStock lakesideRide boarders motorman doorway binding gong qualify intervals stopWalk civicWay turns footTraffic boroughParking courtyard civicGardens arboretum flowerBeds squareWorks marketDay vitreous onTerrace saturday bronzeWorks promenade gantry grind boating telescope fairfield northCommon houses albumPages outing civicMap cityGuide aisles promWalk pathsOnFoot squareGuests streetWorks illuminance forestry upperWalk ghostSigns skyways roadworks longDrive overpass motorcade handling steering districtTurns estates catchments localService yieldChecks ringDrive dipped wayfarers forecourts cupolas gardenWalk commercial commerceCargo motorClub signals roadPhotos mileBook pedestrian boulevard curbside arterial westDrive landRegistry keystone rooftop gables dawnRide dawnOptics groveWalk koi mirrors glaziers shophands stoops joinery shopwalk shoproutes stockroom keepsakes guildwalk residenceCollection perf/contacts perf/radiance perf/carSections perf/occlusion nocturne/skies nocturne/composition civil/piles civil/shades civil/spans perf/valleys perf/charts mill/plots mill/storage mill/loop peach/winding peach/mounts peach/ballistics peach/routine screenplay cays/channels cays/keels cays/people cays/squares cays/wheels cays/circuits cays/flow cays/beacon cays/passage cays/manifest cays/steps cays/pavement cays/bouquets weekend/journal'.split(
    ' ',
  )
const additional =
  'commute express driver journey packed itinerary lens buoyancy logbook sidestep valve booths tasting concert wardrobe concourseFlow chorus ensemble seamstress handwork pavementTurn cityCruise cityFlow crossers railWatch placement filmstocks townwear servings teaGrip household lightPlates chess matinee perf/test perf/grids perf/controls perf/hands perf/downshift perf/meter perf/walkLight perf/poseBounds perf/prism perf/arches perf/rays perf/deck perf/contours perf/first perf/images perf/empty perf/preamble perf/interpolation hounds/pace hounds/trail hounds/ramble hounds/turf nocturne/rounds cays/patterns cays/goods cays/sightlines cays/buoys'.split(
    ' ',
  )
const browser =
  'play cafe inlet surveycraft guides garage tour hours riding traveller match nearby lounge listen balcony score roadtrip diving houseTour television arcadeWalk prints local parking reflection crossing hello market seaplaneUI outdoors squall viewfinder portrait regatta ramble nightFlight fauna terminal departures portUI skyline motoring clusterView mail verandaUI balloonUI handbook reader duet roundTrip darkroom yardUI bellDrive streetsUI dawnUI fieldUI gardenUI verify independent map gamepad controlsUI arrival filmFit landingUI guideLayout winchAudio courtAudio startup antipodes lengthwise walkIn showcase filmUI outfitUI brewUI passageUI guildUI cabinetUI homeUI dwellingUI suiteAudio streetcarUI ticketsUI pilotUI carAudio promenadeUI pavementAudio stripesUI picnicUI craneUI clubUI fairAudio opticUI tennisUI penaltyUI warwickUI jazzUI butterfliesUI ghostsUI daysUI civicMapUI roadAtlasUI pavementAtlasUI motorwayUI coachUI touringUI laneUI landUI motorClubUI motorSound gardenWalkUI circulationUI hounds/ears hounds/play hounds/companions perf/budget nocturne/join nocturne/layout nocturne/mix mill/play peach/wheel peach/saddle peach/games peach/fit peach/music peach/map peach/comet cays/inspect cays/live cays/watch cays/ear cays/fit cays/boat cays/labels cays/plan cays/navigate cays/stems weekend/layout weekend/opener'.split(
    ' ',
  )
const world = [...geometry, ...additional]
const collection = { world, browser }
const opts = process.argv.slice(2)
const group = opts.shift() || 'world'
if (!(group in collection) || !Array.isArray(collection[group]))
  throw Error('Use world or browser, followed by optional test names')
const full = opts.includes('--full')
const requested = opts.filter((s) => s !== '--full')
const tests = requested.length ? requested : collection[group]
for (const key of tests) {
  if (!collection[group].includes(key)) throw Error('Unknown ' + group + ' test ' + key)
}
const root = process.env.MERIDIAN_BUILD || 'dist'
if (group === 'browser' && !fs.existsSync(path.join(root, 'index.html')))
  throw Error('Run npm run build before the browser tests.')
fs.mkdirSync('qa', { recursive: true })
const output = fs.mkdtempSync('qa/' + group + '-')
console.log(output, tests.length, 'checks')
const survey = path.join(output, 'terrain.rgba')
fs.writeFileSync(survey, surveyImage().rgba)
const log = []
for (const name of tests) {
  const started = Date.now()
  const main = ['verify', 'independent'].includes(name)
  const script = (main ? '' : 'tools/') + name + '.js'
  let args = []
  if (geometry.includes(name)) {
    args.push(survey)
    if (
      full &&
      (name === 'cityGuide' ||
        name === 'pathsOnFoot' ||
        name === 'motorcade' ||
        name === 'steering' ||
        name === 'districtTurns')
    )
      args.push('--long')
    if (full && ['nocturne/skies', 'nocturne/composition'].includes(name)) args.push('', '--full')
    if (full && (name === 'wayfarers' || name === 'forecourts')) args.push('--full')
    if (name === 'footTraffic' && full) args.push('', 128)
    if (full && ['localService', 'yieldChecks', 'ringDrive'].includes(name)) args.push('--all')
    if (name === 'coach') args.push(path.join(output, 'coach.json'))
    if (full && (name === 'arcades' || name === 'carshare' || name === 'catchments')) args.push('--all')
  } else if (full && name === 'hounds/trail') {
    args.push('720', '2160')
  } else if (name === 'driver' || name === 'journey') {
    args.push(survey)
    if (full) args.push(name === 'driver' ? '--matrix' : '--full')
  } else if (group === 'browser' && !main) {
    const dir = path.join(output, name)
    args.push(root, ['play', 'map'].includes(name) ? path.relative('qa', dir) : dir)
    if (
      [
        'guides',
        'tour',
        'arcadeWalk',
        'prints',
        'local',
        'parking',
        'reflection',
        'bellDrive',
        'streetsUI',
      ].includes(name)
    )
      args.push(survey)
    if (name === 'startup') args.push('--local')
  }
  fs.mkdirSync(path.dirname(path.join(output, name)), { recursive: true })
  const stream = fs.openSync(path.join(output, name + '.log'), 'w')
  const result = spawnSync(process.execPath, [script, ...args], {
    stdio: ['ignore', stream, stream],
    env: { ...process.env, MERIDIAN_BUILD: root, MERIDIAN_SCREENSHOTS: path.join(output, name) },
  })
  fs.closeSync(stream)
  if (result.error) throw result.error
  const seconds = (Date.now() - started) / 1000
  const { status, signal } = result
  const ok = status === 0
  log.push({ name, ok, status, signal, seconds })
  fs.writeFileSync(path.join(output, 'checks.json'), JSON.stringify(log, null, 2))
  console.log('[' + log.length + '/' + tests.length + ']', name, ok ? 'PASS' : 'FAIL', seconds + 's')
}
const errors = log.filter((row) => !row.ok).map((row) => row.name)
console.log(log.length - errors.length, 'passed,', errors.length, 'failed', errors.join(', '))
if (errors.length) process.exitCode = 1
