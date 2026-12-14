// Deliver a 24 fps film from separately rendered game frames, diagram and mix.
// A timed subtitle track describes the continuous journey. It is optional.
import { spawnSync } from 'node:child_process'
import { strict as assert } from 'node:assert'
import fs from 'node:fs'
import path from 'node:path'
import { createHash } from 'node:crypto'
import { optionalCaptions } from './movieTrack.js'

const [base = 'qa/overflight', out = 'Meridian-Crossing.mp4', option] = process.argv.slice(2)
const log = JSON.parse(fs.readFileSync(path.join(base, 'track.json')))
const { width, height, duration, frames, fps, radius } = log
assert(width === 1280 && height === 720 && fps === 24 && duration === 36)
const draft = option === '--preview'
const count = draft ? 48 : frames.length
assert.equal(frames.length, duration * fps)
const interval = draft
  ? [[0.18, 1.9, 'We rise from Haven Ridge.']]
  : [
      [0.18, 3.74, 'A piano sounds over birdsong.\nWe rise from Haven Ridge.'],
      [4.1, 7.61, 'A lake and a grid of fields\nspread out below.'],
      [7.98, 11.58, 'The wind rises as we climb\nabove the clouds.'],
      [11.9, 15.55, 'The central light runs\nthe length of the station.'],
      [15.9, 20.09, 'Strings and flute swell\nas we curve around the light.'],
      [20.45, 24.29, 'The land that was overhead\nis now beneath us.'],
      [24.72, 28.61, 'We descend through clouds\non the far side.'],
      [29.03, 32.79, 'The wind eases.\nA road crosses the water.'],
      [33.04, 35.89, 'The lake lies directly\nopposite the farm.'],
    ]
const time = (s) =>
  '00:00:' +
  String(Math.floor(s)).padStart(2, '0') +
  ',' +
  String(Math.round(1000 * s) % 1000).padStart(3, '0')
const srt = interval
  .map(([start, stop, text], i) => {
    return [i + 1, time(start) + ' --> ' + time(stop), text].join('\n')
  })
  .join('\n\n')
const captions = path.join(base, draft ? 'proof.srt' : 'crossing.srt')
fs.writeFileSync(captions, srt + '\n')
let previous = Buffer.alloc(0)
const hashes = new Set()
for (let i = 0; i < count; i++) {
  const seq = String(i).padStart(4, '0')
  const frame = fs.readFileSync(path.join(base, 'frames', seq + '.jpg'))
  const png = fs.readFileSync(path.join(base, 'strip', seq + '.png'))
  assert(
    frame.length > 4200 &&
      frame.readUInt16BE(0) === 0xffd8 &&
      frame.readUInt16BE(frame.length - 2) === 0xffd9,
  )
  assert(png.length > 9000 && png.readUInt32BE(16) === width && png.readUInt32BE(20) === 216)
  assert(!frame.equals(previous), 'Duplicate frame ' + seq)
  hashes.add(createHash('sha256').update(frame).digest('hex'))
  previous = frame
  assert(Math.abs(frames[i].t - i / fps) < 1e-9)
  if (i) {
    const next = frames[i],
      before = frames[i - 1]
    assert(next.distance >= before.distance && next.distance - before.distance < 85)
    assert(next.z === before.z)
    const radians = Math.atan2(
      Math.sin((next.x - before.x) / radius),
      Math.cos((next.x - before.x) / radius),
    )
    assert(Math.abs(next.a - before.a - radians) < 1e-10)
  }
}
assert(hashes.size === count)
assert(Math.abs(Math.abs(frames[0].x - frames.at(-1).x) - Math.PI * radius) < 0.001)
console.log(count, 'independently rendered, sequential frames.')
function execute(program, ...args) {
  const p = spawnSync(program, args, { encoding: 'utf8', maxBuffer: 4194304 })
  if (p.error) throw p.error
  if (p.stderr.trim()) console.log(p.stderr.trim().slice(-1550))
  assert.equal(p.status, 0, p.signal || program)
  return p.stdout
}
const temp = path.join(base, draft ? 'proof.mp4' : 'crossing.mp4')
const graph = [
  '[0:v]scale=1280:720:in_range=full:in_color_matrix=bt601:out_range=full:flags=bicubic+accurate_rnd,format=rgb24[game]',
  '[game][1:v]overlay=0:H-h:format=rgb:shortest=1,scale=1280:720:in_range=full:out_range=tv:out_color_matrix=bt709:flags=bicubic+accurate_rnd,format=yuv420p[picture]',
].join(';')
const source = (dir, ext) => [
  '-threads',
  '1',
  '-f',
  'image2',
  '-framerate',
  String(fps),
  '-start_number',
  '0',
  '-i',
  path.join(base, dir, '%04d.' + ext),
]
execute(
  'ffmpeg',
  '-hide_banner',
  '-loglevel',
  'error',
  '-xerror',
  '-y',
  '-filter_complex_threads',
  '1',
  ...source('frames', 'jpg'),
  ...source('strip', 'png'),
  '-i',
  path.join(base, 'Far-Water.wav'),
  '-i',
  captions,
  '-filter_complex',
  graph,
  '-map',
  '[picture]',
  '-map',
  '2:a:0',
  '-map',
  '3:s:0',
  '-t',
  String(count / fps),
  '-c:v',
  'libx264',
  '-preset',
  'medium',
  '-crf',
  '16',
  '-threads:v',
  '2',
  '-pix_fmt',
  'yuv420p',
  '-profile:v',
  'high',
  '-colorspace',
  'bt709',
  '-color_primaries',
  'bt709',
  '-color_trc',
  'bt709',
  '-c:a',
  'aac',
  '-b:a',
  '224k',
  '-ar',
  '48000',
  '-c:s',
  'mov_text',
  '-disposition:s:0',
  '0',
  '-metadata:s:s:0',
  'language=eng',
  '-metadata:s:s:0',
  'handler_name=English descriptions',
  '-metadata:s:a:0',
  'handler_name=Far Water and flight soundscape',
  '-metadata',
  'title=Meridian · The Crossing',
  '-metadata',
  'description=A continuous 30.97 km flight from Haven Ridge to the opposite lake. Rendered frame by frame in Meridian. The speed is cinematic.',
  '-movflags',
  '+faststart',
  temp,
)
optionalCaptions(temp)
const probe = JSON.parse(
  execute('ffprobe', '-v', 'error', '-show_streams', '-show_format', '-of', 'json', temp),
)
const [video, audio, subtitle] = probe.streams
assert(video.width === width && video.height === height && Number(video.nb_frames) === count)
assert(video.codec_name === 'h264' && video.pix_fmt === 'yuv420p' && video.avg_frame_rate === fps + '/1')
assert(audio.codec_name === 'aac' && audio.channels === 2 && audio.sample_rate === '48000')
assert(
  subtitle.codec_name === 'mov_text' && subtitle.tags.language === 'eng' && !subtitle.disposition.default,
)
const decoded = execute('ffmpeg', '-v', 'error', '-i', temp, '-map', '0:s', '-f', 'srt', 'pipe:1')
assert.equal(decoded.replaceAll('\r', '').trim(), srt.trim(), 'Subtitle round trip')
if (!draft)
  for (const entry of [video, audio, probe.format])
    assert(Math.abs(Number(entry.duration) - duration) < 0.03)
execute(
  'ffmpeg',
  '-loglevel',
  'error',
  '-xerror',
  '-threads',
  '2',
  '-i',
  temp,
  '-map',
  '0:v',
  '-map',
  '0:a',
  '-f',
  'null',
  '-',
)
const report = {
  game: log.hash,
  width,
  height,
  fps,
  frames: count,
  unique: hashes.size,
  durationSeconds: Number(video.duration),
  stereo: true,
  descriptionLanguage: subtitle.tags.language,
  subtitleCues: draft ? 1 : interval.length,
  distanceMetres: log.distance,
  maxStepMetres: log.maxStep,
  highPointMetres: Math.max(...frames.map((s) => s.y)),
  endHeightMetres: frames.at(-1).y,
  bytes: fs.statSync(temp).size,
  sha256: createHash('sha256').update(fs.readFileSync(temp)).digest('hex'),
}
if (path.resolve(temp) !== path.resolve(out)) fs.copyFileSync(temp, out)
fs.writeFileSync(
  path.join(base, draft ? 'proof.json' : 'movie.json'),
  JSON.stringify(report, null, 2) + '\n',
)
console.log(report)
