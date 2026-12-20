// Both entry points use the same content-addressed files. The game can start
// directly from these assets, the optional download reproduces the offline file.
(() => {
  const release = __RELEASE__
  const $ = name => document.getElementById(name)
  const archive = $('offline-file')
  const status = $('loadmsg')
  const retry = $('download-again')
  const parts = release.parts
  const total = parts.reduce((n, part) => n + part.length, 0)
  const cache = Array(parts.length)
  const delay = ms => new Promise(resolve => setTimeout(resolve, ms))
  let received = 0, active = false, launched = false
  function progress() {
    const percent = Math.floor(100 * received / total)
    status.textContent = (archive ? 'Preparing the file' : 'Loading Meridian') + ' · ' + percent + '%'
    $('network-line').style.width = percent + '%'
  }
  const sum = async bytes => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', bytes)),
    c => c.toString(16).padStart(2, '0')).join('')
  async function read(part) {
    for (let attempt = 0; ; attempt++) {
      const controller = new AbortController()
      const deadline = setTimeout(() => controller.abort(), 60000)
      try {
        const response = await fetch(part.path, { cache: attempt ? 'reload' : 'force-cache',
          credentials: 'same-origin', signal: controller.signal })
        if (!response.ok || response.redirected) throw Error('HTTP ' + response.status)
        const bytes = await response.arrayBuffer()
        if (bytes.byteLength !== part.length) throw Error('Incomplete transfer')
        if (window.crypto?.subtle && (await sum(bytes)) !== part.sha) throw Error('Inconsistent transfer')
        return bytes
      } catch (error) {
        if (attempt >= 2) throw error
        await delay(420 * (attempt + 1))
      } finally { clearTimeout(deadline) }
    }
  }
  async function chunks() {
    let next = 0, failed = false
    async function lane() {
      while (!failed && next < parts.length) {
        const i = next++
        if (cache[i]) continue
        try {
          cache[i] = await read(parts[i])
          received += parts[i].length
          progress()
        } catch { failed = true }
      }
    }
    await Promise.all(Array.from({length:4},lane))
    if (failed) throw Error('Transfer interrupted')
  }
  function engine() {
    if (typeof window.startMeridian === 'function') return Promise.resolve()
    return new Promise((resolve,reject) => {
      const node = document.createElement('script')
      node.src = release.code.path
      node.integrity = release.integrity
      node.onload = () => typeof window.startMeridian === 'function' ? resolve() : reject(Error('Empty program'))
      node.onerror = () => { node.remove(); reject(Error('Program unavailable')) }
      document.body.appendChild(node)
    })
  }
  function b64(blob) {
    return new Promise((resolve,reject) => {
      const r = new FileReader()
      r.onerror = () => reject(r.error)
      r.onload = () => resolve(r.result.slice(r.result.indexOf(',') + 1))
      r.readAsDataURL(blob)
    })
  }
  async function unpack(layout,blob) {
    if (!layout || typeof layout !== 'object') return layout
    if (layout.asset) {
      const { prefix, offset, length } = layout.asset
      return prefix + await b64(blob.slice(offset,offset+length))
    }
    const out = Array.isArray(layout) ? [] : Object.fromEntries(Object.keys(layout).map(k=>[k,null]))
    // Limit the number of simultaneous image readers on phones.
    const keys = Object.keys(layout)
    for (let start=0; start<keys.length; start+=12) {
      await Promise.all(keys.slice(start,start+12).map(async k => { out[k] = await unpack(layout[k],blob) }))
    }
    return out
  }
  async function restore(values) {
    const decoder = new TextDecoder()
    const [template,program,...images] = await Promise.all([release.head,release.code,...release.images].map(read))
    let prefix = decoder.decode(template)
    for (const [i, bytes] of images.entries()) {
      prefix = prefix.replace('@@COVER'+i+'@@',release.images[i].mime + await b64(new Blob([bytes])))
    }
    const js = new Uint8Array(program,release.jsAt,release.jsLength)
    const pieces = [prefix]
    for (const key of Object.keys(values)) {
      pieces.push('const '+key+'=',JSON.stringify(values[key]),';')
      delete values[key]
    }
    const html = new Blob([...pieces,js,release.tail],{type:'text/html;charset=utf-8'})
    if (html.size !== release.fileBytes || !(window.crypto?.subtle) ||
      (await sum(await html.arrayBuffer())) !== release.fileSha) throw Error('Offline file could not be verified')
    return html
  }
  function ready(file) {
    const path = URL.createObjectURL(file)
    archive.href = path
    archive.download = 'Meridian.html'
    archive.hidden = false
    retry.hidden = true
    status.textContent = 'File verified · 124,650,679 bytes'
    $('offline-tip').textContent = 'Save the file, then open it in a desktop browser. It works without a connection.'
    archive.focus()
  }
  async function start() {
    if (active) return
    if (launched) return location.reload()
    active = true
    retry.hidden = true
    try {
      if (!archive && typeof WebGL2RenderingContext === 'undefined') {
        window.meridianArrival.error('WebGL 2 unavailable')
        return
      }
      if (archive && !window.crypto?.subtle) {
        status.textContent = 'Open this page over HTTPS to verify the game file.'
        return
      }
      progress()
      await chunks()
      status.textContent = archive ? 'Assembling Meridian.html' : 'Preparing the game'
      if (!archive) await engine()
      const bytes = new Blob(cache)
      const assets = await unpack(release.layout,bytes)
      if (archive) {
        status.textContent = 'Checking the file'
        ready(await restore(assets))
      } else {
        status.textContent = 'Reading terrain and textures'
        $('network-line').hidden = true
        launched = true
        window.startMeridian(assets)
        delete window.startMeridian
      }
      retry.onclick = null
      cache.length = 0
    } catch (error) {
      console.warn('Meridian startup', error.message)
      if (launched) {
        retry.textContent = 'Reload'
        status.textContent = 'Could not start Meridian. Reload to try again.'
      } else {
        retry.textContent = 'Try again'
        status.textContent = received >= total ? 'Could not verify all files.' :
          'Download paused at '+Math.floor(100*received/total)+'%. Check your connection.'
      }
      retry.hidden = false
      active = false
    }
  }
  retry.onclick = start
  if (!archive) start()
})()
