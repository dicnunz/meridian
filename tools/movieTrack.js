// Keep the English captions selectable while playing the pictures without
// captions by default. Some versions of the MP4 muxer mark a sole text
// track enabled even with -disposition:s:0 0. Only that flag should change.
import fs from 'node:fs'
import { strict as assert } from 'node:assert'
import path from 'node:path'

function boxes(data, start = 0, end = data.length) {
  const list = []
  for (let i = start; i < end;) {
    const type = data.toString('ascii', i + 4, i + 8)
    const n = data.readUInt32BE(i)
    const size = n === 0 ? end - i : n === 1 ? Number(data.readBigUInt64BE(i + 8)) : n
    const body = i + (n === 1 ? 16 : 8)
    assert(i + size <= end && size >= body - i)
    list.push({ type, body, end: i + size })
    i += size
  }
  return list
}

export function optionalCaptions(filename) {
  const file = fs.readFileSync(filename)
  const inside = (parent) => boxes(file, parent.body, parent.end)
  const find = (nodes, name) => nodes.find((x) => x.type === name)
  const moov = find(boxes(file), 'moov')
  const tracks = inside(moov).filter((x) => x.type === 'trak')
  const subtitles = []
  for (const track of tracks) {
    const children = inside(track)
    const media = inside(find(children, 'mdia'))
    const header = find(media, 'hdlr')
    const kind = file.toString('ascii', header.body + 8, header.body + 12)
    const desc = find(inside(find(inside(find(media, 'minf')), 'stbl')), 'stsd')
    const sample = desc && file.toString('ascii', desc.body + 12, desc.body + 16)
    if (['text', 'sbtl', 'subt'].includes(kind) && sample === 'tx3g') {
      subtitles.push(find(children, 'tkhd').body + 3)
    }
  }
  assert.equal(subtitles.length, 1)
  const at = subtitles[0]
  if (file[at] & 1) {
    const fd = fs.openSync(filename, 'r+')
    try {
      fs.writeSync(fd, Buffer.from([file[at] & ~1]), 0, 1, at)
    } finally {
      fs.closeSync(fd)
    }
  }
  return at
}
if (import.meta.filename === path.resolve(process.argv[1])) {
  const [input, output] = process.argv.slice(2)
  if (!input || !output || path.resolve(input) === path.resolve(output))
    throw Error('Supply the input and a separate output path.')
  fs.copyFileSync(input, output)
  console.log('Caption flag at byte', optionalCaptions(output))
}
