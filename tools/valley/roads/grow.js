import { reset } from './division.js'
import { junctionSites, opportunities } from './opening.js'
import { permeable } from './connect.js'
import { choose } from './thread.js'
import { grants } from './grants.js'
import { printLanes } from './printing.js'
import { prepareRibbon } from '../../../src/ribbon/survey.js'
import { writeFileSync, readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
const net = reset()
prepareRibbon(net, undefined, null)
const sites = junctionSites(net)
const stage = choose(net, sites, opportunities(net, sites))
const start = stage.lanes.length
choose(net, sites, permeable(net, sites, stage, 0, true), stage)
const second = stage.lanes.length
choose(net, sites, permeable(net, sites, stage, start), stage)
choose(net, sites, permeable(net, sites, stage, second), stage)
const { parcels } = grants(net, stage)
if (process.argv.includes('--survey')) {
  const output = process.argv[process.argv.indexOf('--survey') + 1]
  assert(output && /^[A-Za-z0-9_]+$/.test(output))
  const root = 'qa/works/tmp/' + output
  writeFileSync(root + '.json', JSON.stringify(stage.lanes.map(({ segments, ...e }) => e)))
  writeFileSync(root + '-plots.json', JSON.stringify(parcels.map(({ b }) => b)))
}
const source = printLanes(stage.lanes, parcels)
const target = 'src/lanes/table.js'
if (process.argv.includes('--write')) writeFileSync(target, source)
else if (process.argv.includes('--check')) assert(readFileSync(target, 'utf8') === source)
