import { keyColour, noteName } from './music.js'
const outline = (d) => '<svg viewBox="0 0 24 24" aria-hidden="true">' + d + '</svg>'
const line = (d) => outline('<path d="' + d + '"/>')
export const art = {
  eye: line('M2 12s3.9-7 10-7 10 7 10 7-3.9 7-10 7-10-7-10-7ZM15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0'),
  photo: line(
    'M4 7H7L9 4H15L17 7H20Q22 7 22 9V18Q22 20 20 20H4Q2 20 2 18V9Q2 7 4 7ZM16 13a4 4 0 1 1-8 0 4 4 0 0 1 8 0M18.6 9.8h.1',
  ),
  out: line('M5 5l14 14M19 5 5 19'),
  record: outline('<circle class="ot-red" cx="12" cy="12" r="6.3" fill="currentColor" stroke="none"/>'),
  stop: line('M5.7 5.7H18.3V18.3H5.7Z'),
  save: line('M12 2.5V16m-5-5 5 5 5-5M4 16.5v2A2 2 0 0 0 6 21H18a2 2 0 0 0 2-2v-2.5'),
  theme: line(
    'M8.7 17.7V6L20 3.2v11.7M8.7 10 20 7.2M8.7 17.5c0 3.4-6.4 4.4-6.4 1.1 0-3.3 6.4-4.5 6.4-1.1ZM20 14.7c0 3.4-6.4 4.4-6.4 1.1 0-3.3 6.4-4.5 6.4-1.1Z',
  ),
  clear: line('M3.6 6.4h16.8M9 6V3h6v3M6 7l1.1 13.4H17L18 7M10.3 10v6.7M13.7 10v6.7'),
  undo: line('M9.2 5 4 10.4 9.2 16M4 10.4H14a6 6 0 0 1 6 6V19'),
  sound: line('M3 9H7L12.5 4v16L7 15H3ZM16 8q3 4 0 8M19 5q6 7 0 14'),
  quiet: line('M3 9H7L12.5 4v16L7 15H3ZM16 9l6 6m0-6-6 6'),
  hide: line('M7 3H3v4M17 3h4v4M7 21H3v-4M17 21h4v-4M7 12h10'),
  show: line('M3 7h4V3m14 4h-4V3M3 17h4v4m14-4h-4v4M9 12h6'),
}
function badge() {
  let nodes = ''
  for (let i = 0; i < 15; i++) {
    const a = (i * Math.PI) / 7.5
    const x = Math.sin(a) * 14 + 18,
      y = Math.cos(a) * 14 + 18
    nodes += '<circle cx="' + x.toFixed(2) + '" cy="' + y.toFixed(2) + '" r="1.17"/>'
  }
  return (
    '<svg class="ot-orbit" viewBox="0 0 36 36" aria-hidden="true"><g fill="currentColor" stroke="none">' +
    nodes +
    '</g><path d="M10 18h16M18 9v18M14 13v10M22 13v10"/></svg>'
  )
}
const button = (id, mark, label, title, extra = '') =>
  '<button type="button" id="ot' +
  id +
  '" title="' +
  title +
  '" aria-label="' +
  title +
  '" ' +
  extra +
  '>' +
  art[mark] +
  (label ? '<span>' + label + '</span>' : '') +
  '</button>'
export function consolePanel(venue, chart) {
  const { place, name, count } = venue
  const keys = chart.notes
    .map((midi, i) => {
      const note = noteName(midi)
      const colour = keyColour(i).join(',')
      const name = note.replace('♯', ' sharp ').replace('♭', ' flat ')
      return (
        '<button type="button" class="ot-voice" aria-label="' +
        (i + 1) +
        ' · ' +
        name +
        '" data-tone="' +
        i +
        '" style="--bulb:' +
        colour +
        '"><b>' +
        (i + 1) +
        '</b><small>' +
        note +
        '</small></button>'
      )
    })
    .join('')
  return `
  <div class="ot-head">
    <div class="ot-brand">${badge()}<div><small>${place}<i></i>${count.toLocaleString('en-US')} drones</small><strong>${name}</strong></div></div>
    <nav class="ot-view" aria-label="View and sound">
       ${button('Lens', 'eye', venue.id ? 'Steps' : 'Lawn', 'Change view (V)')}
       ${button('Photo', 'photo', '', 'Save to album (K)')}
       ${button('Audio', 'sound', '', 'Sound (B)')}
       ${button('Hide', 'hide', '', 'Hide controls (H)')}
       ${button('Leave', 'out', '', 'Leave performance (X)')}
    </nav>
  </div>
  <div class="ot-desk">
     <div class="ot-cue"><span id="otMessage" role="status"></span></div>
     <div class="ot-player">
        <div class="ot-bank ot-before">
        ${button('Theme', 'theme', 'Melody', 'Toggle melody (M)')}
        ${button('Record', 'record', 'Record', 'Record four bars (R)')}
        </div>
        <div class="ot-console">
          <div id="otKeys" role="group" aria-label="Sky organ keys">${keys}</div>
          <div class="ot-track" aria-hidden="true"><div id="otBeat">${'<i></i>'.repeat(16)}</div><span id="otNeedle"></span></div>
        </div>
        <div class="ot-bank ot-after">
        ${button('Erase', 'clear', 'Clear', 'Clear loop (C)')}
        ${button('Save', 'save', 'WAV', 'Download a stereo loop (W)')}
        </div>
     </div>
  </div>
  ${button('Show', 'show', '', 'Show controls (H)', 'hidden')}`
}
