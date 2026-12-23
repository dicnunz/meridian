import {build} from 'esbuild'
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {launchOptions} from '../chromium.js'
const source=await build({entryPoints:['tools/works/bearingProbe.js'],write:false,bundle:true,format:'iife',globalName:'bushes'})
const browser=await chromium.launch(launchOptions())
try{
  const page=await browser.newPage()
  await page.route('**/*',route=>new URL(route.request().url()).pathname==='/journal.bin'?
    route.fulfill({path:'assets/journal.bin'}):route.fulfill({contentType:'text/html',body:'<!doctype html>'}))
  await page.goto('https://works.test')
  await page.addScriptTag({content:source.outputFiles[0].text})
  const r=await page.evaluate(n=>bushes.verify(n),+(process.argv[2]||29))
  console.log(r)
  assert(r.scores.n>260000&&r.scores.stitch>14000)
  assert(r.scores.error<.000012&&r.scores.join<.000012&&r.scores.strap<.000014)
  assert(r.total>1e6&&r.across>1e6&&!r.escaped)
  assert(r.error<.000012&&r.angular<.00001)
  assert(r.drift<.00001&&r.still===0&&r.spread>.65)
  assert(r.illumination<.00001&&r.changed>45000&&r.hidden>12345)
}finally{await browser.close()}
