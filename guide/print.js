// Inspect both editions with scripts and GPU acceleration disabled where
// possible. The print sheets have an exact size and live internal links.
import { chromium } from 'playwright'
import { launchOptions } from '../tools/chromium.js'
import { oneFile } from '../tools/isolated.js'
import fs from 'node:fs'
import path from 'node:path'
import { strict as assert } from 'node:assert'
const [out = 'qa/proofs', ...opts] = process.argv.slice(2)
fs.mkdirSync(out, { recursive: true })
const printing = !opts.includes('web'),
  screen = !opts.includes('print')
const issues = [],
  errors = [],
  screens = [],
  formats = []
const browser = await chromium.launch(launchOptions(['--disable-webgl', '--disable-gpu']))
try {
  const page = await browser.newPage({
    viewport: { width: 1000, height: 926 },
    hasTouch: true,
    acceptDownloads: true,
    reducedMotion: 'reduce',
  })
  page.setDefaultTimeout(120000)
  page.on('pageerror', (e) => errors.push(String(e)))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 240))
  })
  const file = path.join(import.meta.dirname, 'Meridian-field-guide.html')
  const site = await oneFile(page, file)
  await page.goto(site.root)
  const snap = async (name) => {
    await page.screenshot({ path: out + '/' + name + '.jpg', quality: 92 })
    screens.push(name)
  }
  const raf = () =>
    page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))))
  const pictures = await page.evaluate(async () => {
    const selectors = [...document.styleSheets]
      .flatMap((s) => [...s.cssRules])
      .filter((r) => r.style?.backgroundImage?.includes('data:image/'))
    for (const r of selectors) {
      const url = r.style.backgroundImage.match(/url\(["']?([^"')]+)/)
      const im = new Image()
      im.src = url[1]
      await im.decode()
      if (im.naturalWidth < 120 || im.naturalHeight < 96) throw Error(r.selectorText)
    }
    await document.fonts.ready
    return [selectors.length, [...document.querySelectorAll('a.play')].length]
  })
  console.log('Decoded plates and travel links', pictures)
  assert(pictures[0] >= 56 && pictures[1] >= 137)
  async function layout(print = false) {
    await raf()
    const value = await page.evaluate((print) => {
      const dims = [],
        bad = []
      const check = (id, ...a) => {
        if (bad.length < 40) bad.push([id, ...a])
      }
      const book = [...document.querySelectorAll('.paper')]
      for (const p of book) {
        const main = p.getBoundingClientRect()
        const id = p.id.replace(/^p/, '')
        const col = p.querySelector('.column')
        const foot = p.querySelector('footer')?.getBoundingClientRect()
        const items = [...col.children].filter((q) => q.getBoundingClientRect().width)
        const used = items.reduce((v, q) => v + q.getBoundingClientRect().height, 0)
        const last = items.at(-1)?.getBoundingClientRect()
        const top = items[0].getBoundingClientRect().top
        dims.push({
          id,
          height: main.height,
          free: Math.round(last.bottom - top - used),
          margin: Math.round((foot?.top ?? main.bottom) - last.bottom),
        })
        if (print && Math.abs(main.height - 1032) > 0.1) check(id, 'page height', main.height)
        if (foot && last.bottom > foot.top - 0.1) check(id, 'body overlaps footer')
        if (foot && foot.bottom > main.bottom + 0.75)
          check(id, 'overflow by', Math.ceil(foot.bottom - main.bottom))
        if (main.width > innerWidth + 1) check(id, 'width', main.width)
        for (const a of p.querySelectorAll(
          'p,h1,h2,.running,.brand,.contents a,.contact b,.ticket,.tripcard,.line,.intro,.column,.banks,.legend,article,.key,.small,footer,.facts>div,.running span,.cover-bottom',
        )) {
          const b = a.getBoundingClientRect()
          if (!b.width) continue
          const limit = main.width
          if (b.left < main.left - 0.9 || b.right > main.left + limit + 0.9)
            check(id, a.tagName, a.textContent.slice(0, 29), 'clipped')
          if (a.clientWidth && a.scrollWidth > a.clientWidth + 1)
            check(id, a.tagName, a.textContent.slice(0, 26), 'overflow', a.scrollWidth - a.clientWidth)
        }
        for (const img of p.querySelectorAll('.camera,.stop-photo')) {
          if (img.offsetWidth < 43 || img.offsetHeight < 40)
            check(id, 'image too small', img.dataset.photo, img.clientHeight)
        }
        for (const diagram of p.querySelectorAll('.diagram')) {
          const bounds = diagram.getBoundingClientRect()
          const glyphs = [...diagram.querySelectorAll('text')]
          let rows = []
          for (const t of glyphs) {
            const r = t.getBoundingClientRect()
            if (
              r.left < bounds.left - 0.5 ||
              r.right > bounds.right + 1 ||
              r.top < bounds.top - 0.5 ||
              r.bottom > bounds.bottom + 0.5
            )
              check(id, 'map edge', t.textContent)
            for (const [s, b] of rows) {
              if (
                Math.min(r.right, b.right) - Math.max(r.left, b.left) > 0.5 &&
                Math.min(r.bottom, b.bottom) - Math.max(r.top, b.top) > 0.5
              )
                check(id, 'map clash', t.textContent, s)
            }
            rows.push([t.textContent, r])
          }
        }
      }
      const nav = document.querySelector('#reader')
      if (
        nav.clientWidth > 0 &&
        (nav.scrollWidth > nav.clientWidth + 1 || nav.getBoundingClientRect().top < 0)
      )
        check('reader', 'nav')
      return { width: innerWidth, print, dims, bad }
    }, print)
    formats.push(value)
    if (value.bad.length) {
      console.log(print ? 'print' : value.width, JSON.stringify(value.bad.slice(0, 12)))
      issues.push([value.width, value.bad])
    }
    if (print)
      console.log(value.dims.map(({ id, free, margin }) => id + ':' + free + '/' + margin).join(' '))
  }
  if (screen) {
    for (const [width, height] of [
      [1440, 915],
      [912, 844],
      [800, 1024],
      [768, 1059],
      [689, 860],
      [690, 599],
      [714, 508],
      [565, 312],
      [430, 901],
      [412, 915],
      [320, 520],
      [375, 846],
      [360, 751],
      [320, 412],
      [290, 651],
      [1024, 565],
      [844, 390],
      [652, 360],
      [390, 844],
    ]) {
      await page.setViewportSize({ width, height })
      await layout()
      const key = (s) => page.keyboard.press(s)
      if ([1440, 390, 844, 320].includes(width)) {
        await page.evaluate(() => scrollTo(0, 0))
        await raf()
        await snap('cover' + width + '-' + height)
        await page.tap('#find')
        await page.tap('#filters button:first-child')
        const query = page.locator('#query')
        await query.fill('Citrine')
        await page.waitForSelector('#results>a', { timeout: 5000 })
        assert((await page.locator('#results>a').count()) >= 2)
        await snap('search' + width + '-' + height)
        await page.tap('#filters button:last-child')
        const url = await page.locator('#results>a').first().getAttribute('href')
        assert(url.includes('Meridian-360.html'))
        await key('Escape')
        await key('/')
        await page.tap('#filters button:nth-child(2)')
        await query.fill('twenty')
        await key('Enter')
        await page.waitForFunction(() => location.hash === '#p25')
        await raf()
        assert.equal(await page.locator('#reading').textContent(), '25 / 28')
        await snap('plates' + width + '-' + height)
        await key('ArrowLeft')
        await raf()
        assert.equal(await page.locator('#reading').textContent(), '24 / 28')
        await key('ArrowRight')
        await page.tap('#back')
        await raf()
        assert.equal(await page.locator('#reading').textContent(), '24 / 28')
        await page.evaluate(() => {
          location.hash = 'p2'
        })
        await raf()
        await snap('first' + width + '-' + height)
      }
    }
    const links = await page.evaluate(() => {
      const l = [...document.querySelectorAll('main a[href]')].map((q) => q.getAttribute('href'))
      for (const hash of l.filter((x) => x.startsWith('#')))
        if (!document.getElementById(hash.slice(1))) throw Error(hash)
      return l
    })
    console.log(links.length, 'links', screens.length, 'screens', formats.length, 'layouts')
  }
  if (printing) {
    await page.setViewportSize({ width: 1130, height: 1095 })
    await page.emulateMedia({ media: 'print' })
    await page.evaluate(() => {
      // Leave page jumps as annotations, keep the printable reference
      // numbers and omit any link to a local HTML file from the PDF.
      for (const a of document.querySelectorAll('a[href]')) {
        if (!a.getAttribute('href').startsWith('#')) a.removeAttribute('href')
      }
      document.getElementById('catalogue').close()
      history.replaceState(null, '', location.pathname)
      window.scrollTo(0, 0)
    })
    await layout(true)
    await page.pdf({
      path: path.join(import.meta.dirname, 'Meridian-field-guide.pdf'),
      preferCSSPageSize: true,
      printBackground: true,
      tagged: true,
      outline: true,
    })
  }
  assert.deepEqual(errors, [])
  assert.deepEqual(site.requests, [site.root])
  assert.equal(issues.length, 0)
} finally {
  fs.writeFileSync(out + '/proof.json', JSON.stringify({ formats, issues, errors, screens }, null, 2))
  await browser.close()
}
