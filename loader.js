// The game and all of its data stay on this private origin.
// Failed transfers can be retried while successful chunks remain in memory.
(() => {
  const { pieces, layout, program, sri } = __INDEX__
  const status = document.getElementById('loadmsg')
  const retry = document.getElementById('download-again')
  const cache = Array(pieces.length).fill(null)
  const total = pieces.reduce((n, p) => n + p.size, 0)
  const pause = ms => new Promise(done => setTimeout(done, ms))
  let busy = false
  let received = 0
  let launched = false
  let downloaded = false
  function update() {
    status.textContent = 'Loading Meridian · ' + Math.floor(received * 100 / total) + '%'
    document.getElementById('arrival-line').style.width = (received * 100 / total) + '%'
  }
  async function request(i) {
    if (cache[i]) return
    const part = pieces[i]
    for (let attempt = 0; attempt < 3; attempt++) {
      const ctrl = new AbortController()
      const timer = setTimeout(() => ctrl.abort(), 55000)
      try {
        const reply = await fetch(part.path, {signal:ctrl.signal, cache:attempt?'reload':'default',credentials:'same-origin'})
        if (!reply.ok || reply.redirected) throw Error('HTTP '+reply.status)
        const data = await reply.arrayBuffer()
        if (data.byteLength !== part.size) throw Error('Incomplete data')
        if (window.crypto && crypto.subtle) {
          const hash = await crypto.subtle.digest('SHA-256', data)
          if (Array.from(new Uint8Array(hash), v => v.toString(16).padStart(2,'0')).join('') !== part.sha256) {
            throw Error('Unexpected asset')
          }
        }
        cache[i] = data
        received += data.byteLength
        update()
        return
      } catch (error) {
        if (attempt === 2) throw error
        await pause(500 * (attempt + 1))
      } finally {
        clearTimeout(timer)
      }
    }
  }
  async function download() {
    let next = 0
    const failures = []
    async function lane() {
      while (next < pieces.length && failures.length === 0) {
        const job = next++
        try { await request(job) }
        catch(e) { failures.push(e) }
      }
    }
    await Promise.all(Array.from({length:4}, lane))
    if (failures.length) throw failures[0]
  }
  function recover(value, data) {
    if (!value || typeof value !== 'object') return Promise.resolve(value)
    if (value.asset) {
      const {prefix, offset, length} = value.asset
      return new Promise((resolve,reject) => {
        const reader = new FileReader()
        reader.onerror = () => reject(reader.error)
        reader.onload = () => {
          const text = reader.result
          resolve(prefix + text.slice(text.indexOf(',')+1))
        }
        reader.readAsDataURL(data.slice(offset,offset+length))
      })
    }
    const result = Array.isArray(value) ? [] : Object.fromEntries(Object.keys(value).map(key => [key, null]))
    const writes = Object.keys(value).map(async key => { result[key] = await recover(value[key], data) })
    return Promise.all(writes).then(() => result)
  }
  function code() {
    if (typeof window.startMeridian === 'function') return Promise.resolve()
    return new Promise((resolve,reject) => {
      const script = document.createElement('script')
      script.src = program
      script.integrity = sri
      script.onload = () => typeof window.startMeridian === 'function' ? resolve() : reject(Error('Missing code'))
      script.onerror = () => {script.remove(); reject(Error('Could not retrieve game'))}
      document.body.appendChild(script)
    })
  }
  async function enter() {
    if (busy) return
    if (launched) return location.reload()
    busy = true
    retry.hidden = true
    try {
      if (typeof WebGL2RenderingContext === 'undefined') {
        status.textContent = 'Meridian needs WebGL 2. Turn on graphics acceleration in Chrome, then reopen the game.'
        return
      }
      update()
      if(!downloaded) {
        await download()
        downloaded = true
      }
      status.textContent = 'Preparing the game'
      await code()
      const data = new Blob(cache)
      const assets = await recover(layout, data)
      cache.fill(null)
      status.textContent = 'Reading terrain and textures'
      launched = true
      window.startMeridian(assets)
      delete window.startMeridian
      retry.onclick = null
    } catch (err) {
      busy = false
      retry.hidden = false
      if (launched) {
        retry.textContent = 'Reload'
        status.textContent = /webgl|context/i.test(err.message) ?
          'Turn on graphics acceleration in Chrome and restart it to use WebGL 2.' :
          'The game could not start. Reload to try again.'
      } else {
        status.textContent = 'Download paused at ' + Math.floor(received*100/total) + '%. Check your connection.'
      }
    }
  }
  retry.onclick = enter
  enter()
})()

