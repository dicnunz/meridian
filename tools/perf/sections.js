// No arbitrary in-page scripts in a route file. Keys stay down for the entire
// marked section. Screenshots and modal clicks take place between sections.
export function validateRoute(raw) {
  if (!Array.isArray(raw) || !raw.length) throw Error('Expected an array of sections')
  const names = new Set()
  return raw.map((item) => {
    if (typeof item.name !== 'string' || !item.name.trim() || item.name.length > 60 || names.has(item.name))
      throw Error('Missing or duplicate section name')
    names.add(item.name)
    if (!Number.isFinite(item.ms) || item.ms < 250 || item.ms > 240000) throw Error('Invalid duration')
    const keys = item.keys ?? []
    if (
      !Array.isArray(keys) ||
      keys.length > 5 ||
      keys.some((k) => typeof k !== 'string' || !/^[a-zA-Z0-9]+$/.test(k))
    )
      throw Error('Invalid keys')
    if (new Set(keys).size !== keys.length) throw Error('Repeated key')
    if (item.press !== undefined && (typeof item.press !== 'string' || !/^[a-zA-Z0-9]+$/.test(item.press)))
      throw Error('Invalid press')
    if (item.button !== undefined && (typeof item.button !== 'string' || !item.button))
      throw Error('Invalid button')
    if (
      item.click !== undefined &&
      (!Array.isArray(item.click) ||
        item.click.length !== 2 ||
        !item.click.every((x) => Number.isFinite(x) && x >= 0 && x <= 1))
    )
      throw Error('Use click coordinates between zero and one')
    if (item.wait !== undefined && (!Number.isFinite(item.wait) || item.wait < 0 || item.wait > 240000))
      throw Error('Invalid settling time')
    return {
      name: item.name,
      ms: item.ms,
      keys,
      press: item.press,
      button: item.button,
      click: item.click,
      wait: item.wait ?? 0,
    }
  })
}

export function localURL(url) {
  const parsed = new URL(url)
  if (
    !['localhost', '127.0.0.1', '[::1]'].includes(parsed.hostname) ||
    parsed.protocol !== 'http:' ||
    parsed.username ||
    parsed.password
  ) {
    throw Error('Use an isolated loopback server for the development build')
  }
  return parsed
}

export function runSections(page, route, origin, capture = async () => {}) {
  const sections = validateRoute(route)
  const verify = () => {
    if (localURL(page.url()).origin !== origin)
      throw Error('The test page navigated away from the local build')
  }
  const mark = (name) => page.evaluate((tag) => window.__meridianFrameTrace.mark(tag), name)
  return (async () => {
    for (let i = 0; i < sections.length; i++) {
      const item = sections[i]
      verify()
      if (item.button) await page.getByRole('button', { name: item.button, exact: true }).click()
      if (item.click) {
        verify()
        const { width, height } = page.viewportSize()
        await page.mouse.click(width * item.click[0], height * item.click[1])
      }
      if (item.press) {
        verify()
        await page.keyboard.press(item.press)
      }
      if (item.wait) await page.waitForTimeout(item.wait)
      verify()
      const held = []
      await mark(item.name)
      try {
        for (let key of item.keys) {
          await page.keyboard.down(key)
          held.push(key)
        }
        await page.waitForTimeout(item.ms)
      } finally {
        for (let key of held.reverse()) await page.keyboard.up(key)
      }
      verify()
      await mark('')
      await capture(i, item.name)
    }
  })()
}
