import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'
import { excursion } from './shops/outing.js'
import { bell } from '../src/bell/survey.js'
import { tileAt } from '../src/borough/gardens/law.js'
await excursion('warwickUI', async ({ key, click, page, shot, out, options }) => {
  page.setDefaultTimeout(32000)
  const size = (width, height) => page.setViewportSize({ width, height })
  const mode = (i) => page.locator('[data-seat="' + i + '"]').click()
  const study = (i) => page.locator('[data-study="' + i + '"]').click()
  const team = (i) => page.locator('[data-side="' + i + '"]').click()
  const fine = options.includes('fine')
  async function view(name, n = 0) {
    const data = await page.evaluate(
      ({ n, draw }) => {
        const { frame, p, move } = check
        for (let i = 0; i < n; i++) move(1 / 60)
        if (draw) frame(performance.now(), undefined, p.now + 0.014)
        else p.pastime?.display()
        const game = p.pastime,
          c = game?.chess,
          g = c?.game,
          ui = game?.state
        const outside =
          game &&
          [...document.querySelectorAll('#pastime button')]
            .filter((el) => {
              let r = el.getBoundingClientRect()
              return (
                r.width &&
                (r.left < -0.5 ||
                  r.right > innerWidth + 0.5 ||
                  r.top < -0.5 ||
                  r.bottom > innerHeight + 0.5)
              )
            })
            .map((el) => el.id || el.textContent)
        const all = []
        if (c && !c.panel && !ui?.promotion && !ui?.history && !c.animation && !g.end)
          for (let i = 0; i < 64; i++) {
            const [x, y] = game.center(i)
            const el = document.elementFromPoint(x, y)
            if (!el || el.closest('button')) all.push(i)
          }
        return {
          at: [p.x, p.y, p.z, p.yaw, p.pitch],
          label: document.getElementById('liftlabel')?.innerText,
          outside,
          all,
          mode: ui?.mode,
          panel: c?.panel,
          flip: c?.flip,
          flat: c?.flat,
          card: ui?.card,
          record: ui?.history,
          promotion: ui?.promotion,
          solved: ui?.solved,
          score: g?.played.map((z) => z.text),
          over: g?.end?.label,
          side: g?.p.side,
          picked: c?.selected,
          cursor: c?.cursor,
          hint: c?.hint?.from,
          answer: c?.hint?.to,
          ai: ui?.thinking,
          anim: !!c?.animation,
        }
      },
      { draw: !!name, n },
    )
    if (name) await shot(name, data)
    assert(!data.all?.length, name + ' hidden squares ' + data.all)
    if (name) assert(!data.outside?.length, name + ' outside ' + data.outside)
    return data
  }
  const at = (i) => page.evaluate((i) => check.p.pastime.center(i), typeof i === 'string' ? tileAt(i) : i)
  async function tap(i) {
    const [x, y] = await at(i)
    if (fine) await page.mouse.click(x, y)
    else await page.touchscreen.tap(x, y)
  }
  const play = async (a, b) => {
    await tap(a)
    await tap(b)
  }
  const drag = async (a, b) => {
    const [x, y] = await at(a),
      [u, v] = await at(b)
    await page.mouse.move(x, y)
    await page.mouse.down()
    await page.mouse.move(u, v, { steps: 5 })
    await page.mouse.up()
  }
  await page.evaluate(({ x, z }) => {
    const { landAt, move, settings } = check
    Object.assign(settings, { hour: 12.543, weather: 0, scale: '.984' })
    document.getElementById('hud').hidden = false
    landAt(x + 104, z - 333 + 7.228, 0, -0.36)
    for (let i = 0; i < 20; i++) move(1 / 60)
  }, bell)
  const before = await view('enter')
  assert.match(before.label, /chess/i)
  await key('b')
  await key('x')
  assert((await view('lobby')).panel)
  await mode(2)
  await click('wcPlay')
  assert.equal((await view('table')).mode, 2)
  await tap('e2')
  assert.equal((await view('selected')).picked, 12)
  await tap('e4')
  assert((await view('rise', 13)).anim)
  assert.deepEqual((await view('landing', 34)).score, ['e4'])
  await drag('c7', 'c5')
  assert.deepEqual((await view('sicilian', 42)).score, ['e4', 'c5'])
  await click('wcFlip')
  await click('wcPlan')
  let reversed = await view('above')
  assert(reversed.flip && reversed.flat)
  await play('g1', 'f3')
  assert.equal((await view('knight', 46)).score.at(-1), 'Nf3')
  await click('wcRecord')
  assert((await view('moves')).record)
  const file = page.waitForEvent('download')
  await click('wcFile')
  const pgn = await file
  await pgn.saveAs(out + '/Warwick.pgn')
  assert.match(readFileSync(out + '/Warwick.pgn', 'utf8'), /1\. e4 c5 2\. Nf3/)
  await click('wcBack')
  await view(null, 1)
  await key('r')
  assert.deepEqual((await view('undo', 3)).score, ['e4', 'c5'])
  await click('wcExit')
  const after = await view('return', 1)
  for (let i = 0; i < 5; i++) assert(abs(after.at[i] - before.at[i]) < 0.084)
  function abs(v) {
    return Math.abs(v)
  }
  await key('x')
  await view('resume')
  await click('wcContinue')
  assert.deepEqual((await view('restored')).score, ['e4', 'c5'])
  await click('wcChoose')
  await view(null, 1)
  await mode(1)
  await team(-1)
  await click('wcPlay')
  let ai = await view('opening', 96)
  assert(ai.flip && ai.score.length === 1 && ai.side === -1)
  await key('h')
  const hint = await view('hint', 408)
  assert(hint.hint >= 0 && hint.answer >= 0)
  await play(hint.hint, hint.answer)
  let follow = await view('response', 493)
  assert.equal(follow.score.length, 3)
  await click('wcChoose')
  await view(null, 1)
  await mode(3)
  await study(4)
  await size(390, 844)
  await view('cards')
  await click('wcPlay')
  assert.equal((await view('puzzle')).card, 4)
  await play('b7', 'b8')
  assert((await view('promotion')).promotion)
  await page.locator('[data-promote="2"]').click()
  let wrong = await view('different', 6)
  assert.equal(wrong.score.length, 0)
  await play('b7', 'b8')
  await page.locator('[data-promote="5"]').click()
  let mate = await view('mate', 54)
  assert.equal(mate.over, 'Checkmate')
  assert(mate.solved === 1)
  await click('wcNext')
  const step = await view('advance')
  assert.equal(step.card, 5)
  await click('wcChoose')
  await view(null, 1)
  await study(6)
  await size(812, 375)
  await view('short')
  await click('wcPlay')
  const endgame = await view('double', 2)
  assert(endgame.flip && endgame.card === 6)
  await play('e1', 'f2')
  const response = await view('answer', 145)
  assert.deepEqual(response.score, ['Qf2+', 'Kh1'])
  await play('h5', 'g3')
  const complete = await view('checkmate', 41)
  assert.equal(complete.solved, 2)
  await click('wcChoose')
  await view(null, 1)
  await size(320, 618)
  await view('tiny')
  await mode(2)
  await click('wcPlay')
  await view('tinyplay', 1)
  await play('f2', 'f3')
  await view(null, 39)
  await play('e7', 'e5')
  await view(null, 39)
  await play('g2', 'g4')
  await view(null, 39)
  await play('d8', 'h4')
  const short = await view('tinywin', 47)
  assert.equal(short.over, 'Checkmate')
  await size(1133, 761)
  await click('wcChoose')
  await view(null, 1)
  await mode(0)
  await team(1)
  await click('wcPlay')
  await view('computer')
  await key('Space')
  await key('Space')
  const place = await view('keys')
  assert.equal(place.picked, 12)
  await key('ArrowUp')
  await key('ArrowUp')
  await key('Space')
  const played = await view('reply', 202)
  assert.equal(played.score.length, 2)
  await key('Escape')
  assert.equal((await view('exit')).panel, undefined)
})
