// Hand-cut petals on the colour tickets. The transparent centres and
// overlapping whorls echo the flower currently on the workbench.
import { room, choose, icon } from '../peach/decals.js'
import { art } from '../nocturne/console.js'
import { petals, letters, bands } from './floristry.js'
const prev = icon('M15 5l-7 7 7 7'),
  next = icon('m9 5 7 7-7 7')
const ink = icon('M3 5h18v14H3zm0 0 9 8 9-8')
const undo = icon('M8 4 3 9l5 5M3 9h10a7 7 0 0 1 7 7v3')
const post = icon('M12 3v13m-5-5 5 5 5-5M4 16v4h16v-4')
const maker = icon('M6 5h12M7 5l2 5h6l2-5M9 10c-6 4-4 10 0 11h6c4 0 6-7 0-11M8 17h8')
const shuffle = icon('M3 7h3c5 0 7 10 12 10h3m-4-4 4 4-4 4M3 17h2c5 0 8-10 12-10h4m-4-4 4 4-4 4')
const sight = icon('M2 12q10-15 20 0-10 15-20 0m-13 0a3 3 0 1 0 6 0 3 3 0 1 0-6 0')
const bud = icon('M12 22v-8m0 5q1-4 8-5-1 5-8 5m0-2q-4 0-8-4 3-1 8 4M7 4v5a5 5 0 0 0 10 0V4l-3 2-2-4-2 4z')
const letter = icon('M6 4h12l2 5-8 12L4 9zM4 9h16M8 4l4 17 4-17')
export function hex(n) {
  return '#' + n.toString(16).padStart(6, '0')
}
function crown(shape, m) {
  const data = [
    'M0 0Q-12-9 0-16Q12-9 0 0',
    'M0 0Q-6-9 0-17Q6-9 0 0',
    'M0 0Q-6-18 0-16Q6-18 0 0',
    'M0 0Q-8-5-6-12Q0-19 6-12Q8-5 0 0',
    'M0 0Q-6-11 0-16Q6-11 0 0',
    'M0 0Q-13-12-4-13Q0-18 4-13Q13-12 0 0',
    'M0 0Q-10-18-2-14L0-16 2-14Q10-18 0 0',
    'M0 0 -4-16 -1-13 0-16 1-13 4-16z',
  ]
  let s = ''
  for (let j = 0; j < m; j++)
    s += '<path transform="rotate(' + (j * 360) / m + ')" d="' + data[shape] + '"/>'
  return s
}
const masks = Array.from({ length: 8 }, (_, i) => crown(i, [6, 14, 13, 8, 12, 6, 8, 12][i]))
export function rosette(k) {
  const { ink, form } = petals[k]
  const inner = form === 3 || form === 4 || !form
  const disk = form === 5 || form === 7 ? '#3c2642' : form === 1 ? '#6c341e' : inner ? '#ffcb7a' : '#ee9823'
  return (
    '<svg viewBox="-19 -19 38 38" class="fp-bud" aria-hidden="true"><g fill="' +
    hex(ink) +
    '" stroke="#52172b" stroke-opacity=".48" stroke-width=".61">' +
    masks[form] +
    (inner ? '<g transform="scale(.657) rotate(26)">' + masks[form] + '</g>' : '') +
    '</g><circle fill="' +
    disk +
    '" r="' +
    (inner ? 3 : form === 1 ? 6 : 4.5) +
    '"/><circle fill="#fff9cc" fill-opacity=".61" cy="-1.6" cx="-1" r="1.17"/></svg>'
  )
}
const menu = petals
  .map((f, i) =>
    choose('Stem' + i, f.name, rosette(i), i < 9 ? String(i + 1) : i === 9 ? '0' : i === 10 ? '-' : '='),
  )
  .join('')
const rows = [...bands, 'All'].map((b, i) => choose('Band' + i, b + ' flowers', b, 'Q / E')).join('')
export function tissue(studio) {
  const q = studio.counter
  const subtitle = q ? q.name + '   /   Citrine Market' : 'The Seven Gardens'
  const title = q ? 'Flower shop' : letters[studio.lawn.i].garden
  const top =
    '<div id="fpTitle"><div>' +
    bud +
    '</div><section><small>' +
    subtitle +
    '</small><strong>' +
    title +
    '</strong></section></div>'
  const tools = room(q ? 'Leave the flower shop' : 'Return to the garden')
  const lens =
    '<div id="fpLens">' +
    choose('Look', 'Change view', sight, 'V') +
    choose('Shutter', 'Save to album', art.photo, 'K') +
    choose('Card', 'Download a postcard', post, 'J') +
    '</div>'
  const marker = '<div id="fpMarker" hidden></div>'
  const toast = '<div id="fpTip" role="status" aria-live="polite"></div>'
  const hide = choose('Show', 'Show controls', art.show, 'H')
  const tray = q
    ? '<section id="fpTray"><div class="fp-head"><div id="fpRows">' +
      rows +
      '</div>' +
      '<div id="fpKit">' +
      choose('Vessel', 'Vase', maker + '<span></span>', 'F') +
      choose('Glaze', 'Glaze', '<i></i><span>Glaze</span>', 'C') +
      choose('Undo', 'Undo', undo, 'Z') +
      choose('Mix', 'Surprise me', shuffle, 'R') +
      '</div></div>' +
      '<section id="fpChoices">' +
      menu +
      '</section>' +
      '<div class="fp-foot"><b id="fpKind"></b>' +
      choose('Post', 'Garden letters', ink + '<span></span>', 'G') +
      '</div></section>'
    : '<section id="fpThanks"><small id="fpStatus"></small><p id="fpReply"></p><div>' +
      choose('BackTo', 'Visit Tulip', bud + '<span>Flower shop</span>', 'G') +
      choose('Stay', 'Back to the walk', 'Back to garden', 'X') +
      '</div></section>'
  const list = q
    ? '<div id="fpMail" role="dialog" aria-label="Letters to the florist" hidden><article>' +
      '<div class="fp-head"><em>Garden letters</em>' +
      choose('Back', 'Back to work', art.out, 'G') +
      '</div>' +
      '<div id="fpTurn">' +
      choose('Earlier', 'Previous garden', prev, 'Q') +
      '<section><small id="fpIndex"></small><strong id="fpGarden"></strong></section>' +
      choose('Later', 'Next garden', next, 'E') +
      '</div>' +
      '<p id="fpLetter"></p><div id="fpNeeds"><span></span><span></span></div>' +
      '<p id="fpCall"></p><div id="fpReplyRow">' +
      choose('Edit', 'Keep arranging', 'Edit') +
      choose('Help', 'Try a combination', 'Inspire me', 'R') +
      '</div>' +
      '<div id="fpSend">' +
      choose('Bring', 'Set walking directions', letter + '<span>Carry by hand</span>', 'T') +
      choose('Go', 'Travel with the flowers', bud + '<span>Go to garden</span>', 'Space') +
      '</div>' +
      '</article></div>'
    : ''
  return top + tools + lens + marker + tray + toast + hide + list
}
