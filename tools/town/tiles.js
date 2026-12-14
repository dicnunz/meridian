import { spawnSync } from 'node:child_process'
import { writeFileSync } from 'node:fs'
import { orders } from '../../src/borough/orders.js'

const dir = process.argv[2] || 'qa'
const n = +(process.argv[3] || 384)
const options = { stdio: 'inherit' }
let x = spawnSync(
  'g++',
  [
    '-O3',
    '-ffast-math',
    '-std=c++20',
    '-fopenmp',
    'tools/town/tiles.cpp',
    '-l:libwebp.so.7',
    '-o',
    dir + '/tiles',
  ],
  options,
)
if (x.status !== 0) throw Error('Compiler ' + x.status)
writeFileSync(dir + '/bay.txt', orders.map((q) => q.join(' ')).join('\n') + '\n')
x = spawnSync(dir + '/tiles', [dir, String(n)], options)
if (x.status !== 0) throw Error('Render ' + x.status)
