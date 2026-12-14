import { prints } from '../press.js'
import { library, news, leads } from './library.js'
const $ = (id) => document.getElementById(id)
export function reading(source, onPin) {
  const node = $('reading'),
    book = $('edition'),
    menu = $('menu')
  const canvas = $('readImage'),
    ctx = canvas.getContext('2d')
  let data = [],
    index = 0
  const memory = {}
  function update() {
    const v = data[index]
    const isNews = data === news
    node.classList.toggle('newsprint', isNews)
    node.classList.toggle('verse', !!v.verse)
    $('readShop').textContent = isNews ? 'The Daily Arc' : 'Mariner Books'
    $('readCount').textContent =
      String(index + 1).padStart(2, '0') + ' / ' + String(data.length).padStart(2, '0')
    $('readSub').textContent = v.sub
    $('readTitle').textContent = v.title
    $('readBy').textContent = v.author
    const text = $('readCopy')
    text.replaceChildren()
    for (let row of v.paragraphs) {
      const p = document.createElement('p')
      p.textContent = row
      text.append(p)
    }
    const dest = leads[v.lead]
    const button = $('readPin')
    button.hidden = !dest
    if (dest) button.lastElementChild.textContent = 'Pin ' + dest.name
    const [x, y, w, h] = prints[v.art]
    canvas.width = w
    canvas.height = h
    canvas.setAttribute('aria-label', isNews ? 'Illustration from Bellwether' : 'Cover for ' + v.title)
    ctx.drawImage(source(), x, y, w, h, 0, 0, w, h)
    if (typeof book.animate === 'function' && !matchMedia('(prefers-reduced-motion:reduce)').matches)
      book.animate(
        [
          { opacity: 0.63, transform: 'translateY(1px)' },
          { opacity: 1, transform: 'none' },
        ],
        { duration: 150, easing: 'ease-out' },
      )
    memory[isNews ? 'paper' : 'book'] = index
    menu.scrollTop = 0
  }
  function change(dir) {
    index = (index + dir + data.length) % data.length
    update()
  }
  $('readPrev').onclick = () => change(-1)
  $('readNext').onclick = () => change(1)
  $('readPin').onclick = () => {
    const dest = leads[data[index].lead]
    if (dest) onPin(dest)
  }
  menu.addEventListener('keydown', (e) => {
    if (node.hidden || !['ArrowRight', 'ArrowLeft'].includes(e.code)) return
    e.preventDefault()
    e.stopPropagation()
    change(e.code === 'ArrowRight' ? 1 : -1)
  })
  return (key) => {
    data = key === 'paper' ? news : library
    index = memory[key] || 0
    update()
  }
}
