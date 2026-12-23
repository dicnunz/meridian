// Force slow, stalled and malformed responses on the real transfer code.
// A virtual transport clock lets a single request span several minutes
// without depending on a network connection or a particular browser.
import assert from 'node:assert/strict'
import { createHash, webcrypto } from 'node:crypto'
import { readFileSync } from 'node:fs'
import vm from 'node:vm'

const source = new vm.Script(readFileSync(new URL('./transfer.js', import.meta.url), 'utf8'), {
  filename: 'transfer.js',
})
const bytes = Uint8Array.from({ length: 97 }, (_, i) => (i * 17) % 251)
const sha = createHash('sha256').update(bytes).digest('hex')
const pack = { n: bytes.length, path: 'segment.bin', sha }
const program = { path: 'engine.js', sri: 'test', n: 18 }
const layout = { test: { pack: ['x', bytes.length, [[0, 0, bytes.length, 1]]] } }
class Bin extends Uint8Array {
  toBase64() {
    return Buffer.from(this).toString('base64')
  }
}

async function pass(first) {
  const WATERWORKS = { layout, packets: [pack], program }
  const progress = [],
    handles = new Map()
  let requested = 0,
    fired = 0,
    now = 0,
    calls = 0,
    error,
    done = 0,
    held = 0,
    script = 0
  const clock = {
    setTimeout(fn, period) {
      const id = ++calls
      if (period < 2000) {
        now += period
        queueMicrotask(fn)
      } else handles.set(id, { fn, at: period + now })
      return id
    },
    clearTimeout(id) {
      handles.delete(id)
    },
    move(ms) {
      now += ms
      for (const [k, h] of handles)
        if (h.at <= now) {
          handles.delete(k)
          fired++
          h.fn()
        }
    },
  }
  function open(payload) {
    assert.equal(payload.test, 'x' + Buffer.from(bytes).toString('base64'))
    done++
  }
  async function fetch(url, { credentials, cache, signal }) {
    assert.equal(url, pack.path)
    assert.equal(credentials, 'same-origin')
    const type = requested++ === 0 ? first : 'slow'
    assert.equal(cache, requested === 1 ? 'default' : 'reload')
    clock.move(37000)
    const bad = type === 'bad'
    const end = bytes.length + (type === 'long' ? 1 : type === 'short' ? -1 : 0)
    const answer = Uint8Array.from({ length: end }, (_, k) => (bad && k === 20 ? 17 : bytes[k] || 0))
    return {
      ok: true,
      redirected: type === 'login',
      arrayBuffer() {
        return answer.buffer
      },
      body:
        type === 'legacy'
          ? null
          : {
              getReader() {
                held++
                let n = 0
                return {
                  async read() {
                    if (n === end) return { done: true }
                    clock.move(type === 'stalled' && n === 22 ? 81000 : 41000)
                    signal.throwIfAborted()
                    const value = answer.slice(n, n + 11)
                    n += value.length
                    return { value, done: false }
                  },
                  releaseLock() {
                    held--
                  },
                }
              },
            },
    }
  }
  const window = {
    crypto: webcrypto,
    meridianArrival: {
      transfer(v) {
        progress.push(v)
      },
      error(e) {
        error = e
      },
    },
  }
  const document = {
    createElement(tag) {
      assert.equal(tag, 'script')
      return {}
    },
    head: {
      appendChild(s) {
        script++
        assert.equal(s.integrity, program.sri)
        window.openWaterworks = open
        queueMicrotask(() => s.onload())
      },
    },
  }
  const ctx = {
    ...clock,
    WATERWORKS,
    fetch,
    document,
    window,
    AbortController,
    crypto: webcrypto,
    Uint8Array: Bin,
    performance: { now: () => now },
    navigator: { connection: { effectiveType: '3g', downlink: 0.32 } },
  }
  await source.runInNewContext(ctx)
  assert.equal(error, undefined)
  assert.equal(done, 1)
  assert.equal(held, 0)
  assert.equal(handles.size, 0)
  assert.equal(requested, ['legacy', 'slow'].includes(first) ? 1 : 2)
  assert.equal(fired, first === 'stalled' ? 1 : 0)
  assert.equal(script, 1)
  if (first !== 'legacy') assert(now > 5 * 62000 && progress.length > 5)
  assert.equal(progress.at(-1), 1)
  assert(progress.every((v, i) => v >= 0 && v <= 1 && (!i || v >= progress[i - 1])))
  console.log(first, now / 1000, 's', requested, 'transfers', fired, 'timeouts', progress.length, 'updates')
}
for (const type of ['slow', 'legacy', 'stalled', 'bad', 'long', 'short', 'login']) await pass(type)
