// Exercise the transfer component against local fixtures without a server,
// including a damaged packet and a retry, before opening the full world.
// The installed entry point is intercepted only for this transfer test.
import fs from 'node:fs'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { join } from 'node:path'
import { chromium } from 'playwright'
const [, , folder, standalone] = process.argv
assert(folder && standalone, 'node tools/valley/web/verify.js <packed-directory> <standalone.html>')
function sha(d) {
  return createHash('sha256').update(d).digest('hex')
}

function inspect() {
  const offline = fs.readFileSync(standalone)
  const shell = fs.readFileSync(join(folder, 'index.html'))
  const head = offline.indexOf('<script>/*\n# Meridian credits')
  const tail = offline.lastIndexOf('</script>')
  const variables = offline.indexOf('const files=', head)
  const body = offline.indexOf(';const WORKSHOP_SOURCE=', variables) + 1
  assert(head > 0 && body > variables)
  assert(offline.subarray(0, head).equals(shell.subarray(0, head)))
  assert(offline.subarray(tail).equals(shell.subarray(-offline.length + tail)))
  const values = offline.toString('utf8', variables, body).slice(6, -1)
  const names = [],
    expected = {},
    dims = []
  function audit(v) {
    if (!v || typeof v !== 'object') {
      if (typeof v !== 'string') return v
      dims.push(v.length)
      return [v.length, sha(v)]
    }
    return Array.isArray(v) ? v.map(audit) : Object.fromEntries(Object.keys(v).map((k) => [k, audit(v[k])]))
  }
  for (const decl of values.split(';const ')) {
    const n = decl.indexOf('=')
    const k = decl.slice(0, n)
    assert(!names.includes(k))
    names.push(k)
    expected[k] = audit(JSON.parse(decl.slice(n + 1)))
  }
  const all = fs.readdirSync(folder)
  const code = all.filter((s) => /^engine-\w+\.js$/.test(s))
  const packs = all.filter((s) => /^pack-\w+\.bin$/.test(s))
  assert(code.length === 1 && packs.length > 40 && all.length === packs.length + 2)
  for (const name of [...code, ...packs]) {
    const v = fs.readFileSync(join(folder, name))
    assert(name.includes(sha(v).slice(0, 24)))
    if (name.endsWith('.bin')) assert(v.length <= 2 * 1024 * 1024)
  }
  const js = fs.readFileSync(join(folder, code[0]))
  const exact = Buffer.concat([
    offline.subarray(head + 8, variables),
    Buffer.from('window.openWaterworks=({' + names.join(',') + '})=>{\n'),
    offline.subarray(body, tail),
    Buffer.from('\n};\n'),
  ])
  assert(js.equals(exact))
  assert(shell.includes('sha256-' + createHash('sha256').update(exact).digest('base64')))
  console.log(
    'Matched code, title, credits, source data lengths and digest',
    sha(offline),
    'values',
    dims.length,
    'packs',
    packs.length,
    'bytes',
    dims.reduce((a, b) => a + b, 0),
  )
  return { expected, code: code[0], packs }
}
const { expected, code, packs } = inspect()
const browser = await chromium.launch({
  executablePath: process.env.MERIDIAN_CHROMIUM || '/usr/bin/chromium',
  args: ['--disable-gpu'],
})
async function test(fallback) {
  const page = await browser.newPage({ viewport: { width: 899, height: 504 } })
  const log = {},
    errors = []
  const host = 'https://meridian-fixture.invalid/'
  const broken = packs[Math.floor(packs.length * 0.43)]
  let recovering = false
  await page.addInitScript(
    ({ fallback }) => {
      if (fallback) Object.defineProperty(Uint8Array.prototype, 'toBase64', { value: undefined })
      const proof = (window.proof = {
        calls: 0,
        method: typeof Uint8Array.prototype.toBase64 === 'function',
        status: [],
      })
      async function audit(v) {
        if (typeof v === 'string') {
          const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(v))
          return [
            v.length,
            Array.from(new Uint8Array(hash), (u) => u.toString(16).padStart(2, '0')).join(''),
          ]
        }
        if (v && typeof v === 'object') {
          const out = Array.isArray(v) ? [] : {}
          for (let key of Object.keys(v)) out[key] = await audit(v[key])
          return out
        }
        return v
      }
      const check = async (payload) => {
        proof.calls++
        proof.result = await audit(payload)
        window.meridianArrival.stage('Building the landscape')
        window.meridianArrival.stage('Preparing movement', 8)
        window.meridianArrival.stage('Lighting the first view', 9)
        window.meridianArrival.end(() => {
          proof.play = true
        })
      }
      let instrument
      Object.defineProperty(window, 'openWaterworks', {
        configurable: true,
        set(actual) {
          proof.code = typeof actual
          instrument = check
        },
        get() {
          return instrument
        },
      })
      window.addEventListener('DOMContentLoaded', () => {
        const el = document.querySelector('#progress')
        const record = () => proof.status.push(+el.style.getPropertyValue('--stages'))
        new MutationObserver(record).observe(el, { attributes: true, attributeFilter: ['style'] })
        record()
      })
    },
    { fallback },
  )
  page.on('pageerror', (e) => errors.push(e.message))
  await page.route('**/*', async (route) => {
    const url = route.request().url()
    if (!url.startsWith(host)) {
      errors.push('Off-site request')
      return route.abort()
    }
    const name = url.slice(host.length) || 'index.html'
    log[name] = (log[name] || 0) + 1
    if (![...packs, code, 'index.html'].includes(name)) {
      errors.push(name)
      return route.abort()
    }
    const file = join(folder, name)
    if (!fallback && !recovering && name === broken) {
      const bytes = fs.readFileSync(file)
      bytes[222] ^= 1
      return route.fulfill({ status: 200, body: bytes, contentType: 'application/octet-stream' })
    }
    if (fallback && !recovering && name === code) return route.fulfill({ status: 503, body: '' })
    return route.fulfill({
      status: 200,
      path: file,
      contentType: name.endsWith('.html')
        ? 'text/html'
        : name.endsWith('.js')
          ? 'text/javascript'
          : 'application/octet-stream',
    })
  })
  await page.goto(host)
  await page.locator('#retry').waitFor({ timeout: 125000 })
  assert.equal(await page.evaluate(() => window.proof.calls), 0)
  assert.equal(log[fallback ? code : broken], fallback ? 1 : 3)
  recovering = true
  await page.locator('#retry').click()
  await page.locator('#enter').waitFor({ timeout: 125000 })
  for (const pack of packs) assert.equal(log[pack], pack === broken && !fallback ? 4 : 1, pack)
  assert.equal(log[code], fallback ? 2 : 1)
  assert.equal(log['index.html'], 1)
  await page.keyboard.press('Enter')
  const result = await page.evaluate(() => window.proof)
  assert(result.play && result.code === 'function' && result.calls === 1 && (!fallback || !result.method))
  assert.deepEqual(result.result, expected)
  assert.deepEqual(errors, [])
  assert(result.status.length > 2)
  for (let i = 1; i < result.status.length; i++) assert(result.status[i] >= result.status[i - 1])
  console.log(
    'OK',
    fallback ? 'script error, FileReader' : 'bad data, automatic and manual retries',
    result.method ? 'native' : 'fallback',
    'stages',
    result.status.length,
    'requests',
    Object.values(log).reduce((s, v) => s + v, 0),
  )
  await page.close()
}
try {
  await test(false)
  await test(true)
} finally {
  await browser.close()
}
