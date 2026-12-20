// Decode the actual delivery files, including the optional subtitle track.
// A flat or unusually different frame is useful for manual review. It is
// not itself evidence of a rendering fault, particularly at scene changes.
import { spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { strict as assert } from 'node:assert'
import fs from 'node:fs'
import path from 'node:path'
const [file, folder = 'qa/playback'] = process.argv.slice(2)
if (!file) throw Error('Supply a film and an output directory')
fs.mkdirSync(folder, { recursive: true })
function execute(app, args) {
  const process = spawnSync(app, args, { maxBuffer: 140 * 1024 * 1024 })
  if (process.error) throw process.error
  if (process.status !== 0) throw Error(String(process.stderr).slice(-1500))
  return process
}
const info = JSON.parse(
  execute('ffprobe', [
    '-v',
    'error',
    '-show_streams',
    '-show_format',
    '-show_chapters',
    '-of',
    'json',
    file,
  ]).stdout,
)
const picture = info.streams.find((v) => v.codec_type === 'video')
const sound = info.streams.find((v) => v.codec_type === 'audio')
const text = info.streams.find((v) => v.codec_type === 'subtitle')
assert(picture.codec_name === 'h264' && picture.pix_fmt === 'yuv420p' && picture.color_space === 'bt709')
assert(sound.codec_name === 'aac' && sound.channels === 2 && sound.sample_rate === '48000')
assert(text.codec_name === 'mov_text' && text.tags.language === 'eng' && !text.disposition.default)
const duration = Number(picture.duration),
  [n, d] = picture.avg_frame_rate.split('/').map(Number),
  fps = n / d
const long = duration === 175 || duration === 125
assert(long || duration === 36)
if (duration === 125) {
  assert.equal(picture.color_range, 'tv')
  assert.equal(picture.color_primaries, 'bt709')
  assert.equal(picture.color_transfer, 'iec61966-2-1')
  assert.equal(picture.level, 41)
  const head = Buffer.alloc(307200),
    fd = fs.openSync(file, 'r')
  try {
    fs.readSync(fd, head)
  } finally {
    fs.closeSync(fd)
  }
  assert(head.indexOf('moov') > 0 && head.indexOf('moov') < head.indexOf('mdat'))
  assert(head.includes(Buffer.from('636f6c726e636c780001000d000100', 'hex')))
}
assert(Math.abs(Number(sound.duration) - duration) < 0.03)
assert(picture.width === (long ? 1920 : 1280) && picture.height === (long ? 1080 : 720))
assert(fps === (long ? 30 : 24) && Number(picture.nb_frames) === fps * duration)
assert(info.chapters.length === (long ? 25 : 0))
const srt = execute('ffmpeg', [
  '-v',
  'error',
  '-xerror',
  '-i',
  file,
  '-map',
  '0:s:0',
  '-f',
  'srt',
  'pipe:1',
])
  .stdout.toString()
  .replaceAll('\r', '')
  .trim()
const cues = srt.split(/\n\n+/).map((cue, i) => {
  const [index, timeline, ...rest] = cue.split('\n')
  assert(Number(index) === i + 1)
  const [start, end] = timeline.split(' --> ').map((v) => {
    const [h, m, s] = v.replace(',', '.').split(':').map(Number)
    return (h * 60 + m) * 60 + s
  })
  assert(start >= 0 && end > start && end <= duration && rest.join(' ').trim().length > 1)
  return { start, end, text: rest.join(' ') }
})
assert(cues.length === (long ? 25 : 9))
for (let i = 1; i < cues.length; i++) assert(cues[i].start >= cues[i - 1].end)
console.log('Captions', cues.length, 'chapters', info.chapters.length)
const stats = execute('ffmpeg', [
  '-v',
  'info',
  '-nostats',
  '-xerror',
  '-threads',
  '2',
  '-i',
  file,
  '-map',
  '0:a:0',
  '-af',
  'ebur128=peak=true:framelog=verbose',
  '-f',
  'null',
  '-',
])
  .stderr.toString()
  .split('Summary:')
  .at(-1)
const loudness = Number(stats.match(/I:\s*([-.\d]+) LUFS/)[1])
const truePeak = Number(stats.match(/Peak:\s*([-.\d]+) dBFS/)[1])
console.log('Integrated LUFS', loudness, 'peak dBTP', truePeak)
assert(loudness < -12 && loudness > -23 && truePeak < 0)
const w = 160,
  h = 90,
  len = w * h
const pixels = execute('ffmpeg', [
  '-v',
  'error',
  '-xerror',
  '-threads',
  '2',
  '-filter_threads',
  '1',
  '-i',
  file,
  '-map',
  '0:v:0',
  '-vf',
  'scale=160:90:flags=area,format=gray',
  '-fps_mode',
  'passthrough',
  '-pix_fmt',
  'gray',
  '-threads:v',
  '1',
  '-f',
  'rawvideo',
  'pipe:1',
]).stdout
assert.equal(pixels.length, len * fps * duration)
const values = []
const rounded = (v) => Number(v.toFixed(4))
for (let offset = 0; offset < pixels.length; offset += len) {
  let total = 0,
    square = 0,
    change = 0
  for (let j = offset; j < offset + len; j++) {
    const v = pixels[j]
    total += v
    square += v * v
    if (offset) change += Math.abs(v - pixels[j - len])
  }
  const i = offset / len,
    mean = total / len
  const sd = Math.sqrt(Math.max(0, square / len - mean * mean))
  values.push({
    i,
    time: rounded(i / fps),
    mean: rounded(mean),
    sd: rounded(sd),
    delta: rounded(change / len),
    cut: long && i % (fps * (duration / 25)) === 0,
  })
}
const sorted = (key) => values.slice().sort((a, b) => a[key] - b[key])
const contrast = sorted('sd'),
  difference = sorted('delta')
    .filter((v) => !v.cut && v.i)
    .reverse(),
  brightness = sorted('mean')
function limits(key, series) {
  return [series[0][key], series.at(-1)[key]]
}
const digest = createHash('sha256')
for await (const block of fs.createReadStream(file)) digest.update(block)
fs.writeFileSync(path.join(folder, 'English.srt'), srt + '\n')
fs.writeFileSync(
  path.join(folder, 'English.vtt'),
  'WEBVTT\n\n' + srt.replaceAll(/(\d\d:\d\d:\d\d),(\d\d\d)/g, '$1.$2') + '\n',
)
const report = {
  file: path.basename(file),
  sha256: digest.digest('hex'),
  width: picture.width,
  height: picture.height,
  seconds: duration,
  fps,
  decodedFrames: values.length,
  codec: picture.codec_name,
  range: picture.color_range,
  matrix: picture.color_space,
  primaries: picture.color_primaries,
  transfer: picture.color_transfer,
  audio: sound.codec_name,
  channels: sound.channels,
  sampleRate: Number(sound.sample_rate),
  integratedLUFS: loudness,
  peakDbTP: truePeak,
  chapterCount: info.chapters.length,
  captionCount: cues.length,
  captionsInitiallyEnabled: Boolean(text.disposition.default),
  measurement:
    'Whole decoded frames reduced to 160 by 90 luminance samples. Adjacent-frame differences exclude known edits in the tour.',
  meanBrightnessRange: limits('mean', brightness),
  contrastSDRange: limits('sd', contrast),
  largestAdjacentDifference: difference[0],
  framesWithConstantLuminance: values.filter((v) => v.sd === 0).length,
  identicalAdjacentLuminanceSamples: difference.filter((v) => v.delta === 0).length,
}
console.log(report)
console.log(
  'Review frames',
  difference.slice(0, 8).map((v) => v.i),
  'lowest contrast',
  contrast.slice(0, 4).map((v) => v.i),
)
fs.writeFileSync(path.join(folder, 'result.json'), JSON.stringify(report, null, 2) + '\n')
fs.writeFileSync(path.join(folder, 'samples.json'), JSON.stringify({ cues, values }))
assert.equal(report.framesWithConstantLuminance, 0)
