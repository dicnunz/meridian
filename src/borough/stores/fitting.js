import { clothes, colours, prints, cuts, topper, fit } from '../../closet.js'
import { canHike } from '../../hiking.js'
import { annotation } from './ticket.js'

function node(tag, className, text) {
  const n = document.createElement(tag)
  if (className) n.className = className
  if (text) n.textContent = text
  return n
}
function select(label, id, names, active, change) {
  const row = node('label', 'tailorLine')
  row.append(node('span', '', label))
  const control = node('select')
  control.id = id
  for (let [i, name] of names.entries()) control.add(new Option(name, String(i)))
  control.selectedIndex = active
  control.onchange = () => change(control.selectedIndex)
  row.append(control)
  return row
}
function strip(inks, active, patterns, change) {
  const holder = node('div', 'tailorTiles')
  function sync() {
    for (let [i, b] of [...holder.children].entries()) b.setAttribute('aria-pressed', String(i === active))
  }
  function swatch(name) {
    const i = holder.childElementCount
    const b = node('button')
    b.title = name
    b.setAttribute('aria-label', name)
    b.onclick = () => {
      active = i
      sync()
      change(i, name)
    }
    holder.append(b)
    return b
  }
  for (let [name, value] of colours)
    swatch(name).style.backgroundColor = '#' + value.toString(16).padStart(6, '0')
  if (patterns) {
    for (let [i, name] of prints.entries()) {
      const stamp = node('canvas')
      stamp.width = stamp.height = 54
      stamp.getContext('2d').drawImage(inks, i * 256 + 8, 1288, 40, 40, 0, 0, 54, 54)
      swatch(name).append(stamp)
    }
  }
  sync()
  return holder
}
export function fitting({ article, p, U, stage, copy, options, button, status, perform }) {
  const locker = clothes()
  const hat = topper(article.kind)
  const title = hat ? 'Try on hat' : 'Try on'
  let draft
  function preview(retain = false) {
    stage.display({ outfit: draft, hat, retain })
  }
  function back() {
    copy.textContent = annotation(article)
    options.hidden = true
    options.replaceChildren()
    status()
    stage.display(article)
    button(title, start)
  }
  function apply() {
    const held = locker.use(draft)
    const restored = !draft.hat && !draft.top
    if (canHike(p) && !p.errand) {
      p.zoom = 1
      p.footView = true
      p.pitch = -0.158
      p.walkRig = null
    }
    const message = restored ? 'Travel clothes restored' : 'Outfit changed'
    perform(
      message +
        (held
          ? canHike(p)
            ? ' · Drag to orbit · Change view to return'
            : ' · Worn on your next walk'
          : ' · This session'),
    )
  }
  function start() {
    draft = fit(locker.copy(), article)
    // Switching cloth or cut leaves the viewer angle and lamp in
    // place to make comparing fabrics possible.
    copy.textContent = hat
      ? 'Choose the felt or ribbon colour.'
      : 'Choose a cut and a fabric. The tailor keeps your measurements.'
    options.hidden = false
    const controls = node('div', 'tailorTools')
    if (!hat) {
      controls.append(
        select('Cut', 'jacketCut', cuts, draft.top.cut, (cut) => {
          draft.top.cut = cut
          status(cuts[cut])
          preview(true)
        }),
      )
    }
    const item = hat ? draft.hat : draft.top,
      field = hat ? 'dye' : 'fabric'
    controls.append(
      strip(U.printer.value.image, item[field], !hat, (i, name) => {
        item[field] = i
        status(name)
        preview(true)
      }),
    )
    const actions = node('div', 'tailorActions')
    const original = node('button', '', hat ? 'Remove hat' : 'Travel clothes')
    original.onclick = () => {
      if (hat) draft.hat = null
      else draft.top = null
      apply()
    }
    const cancel = node('button', '', 'Back to piece')
    cancel.onclick = back
    actions.append(cancel, original)
    controls.append(actions)
    options.replaceChildren(controls)
    preview()
    button('Wear outfit', apply)
    status('On foot · Zoom in for a closer look')
  }
  button(title, start)
}
