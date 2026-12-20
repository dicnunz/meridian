const icons = {
  paw: '<ellipse cx="5" cy="10" rx="2" ry="2.8" transform="rotate(-29 5 10)"/><ellipse cx="9.3" cy="5.4" rx="1.9" ry="2.7" transform="rotate(-11 9 5.4)"/><ellipse cx="15.3" cy="5.7" rx="1.9" ry="2.7" transform="rotate(19 15.3 5.7)"/><ellipse cx="19" cy="11" rx="2" ry="2.8" transform="rotate(30 19 11)"/><path d="M5.7 18.3c0-2.4 3.7-7.2 6.6-7.2s6.1 5 6.1 7.5c-.2 1.9-2 2.5-3.8 1.8-1.4-.7-3.5-1-5-.1-2.3 1-3.9-.1-3.9-2Z"/>',
  pet: '<path d="M12 20 4.1 12C-.6 6.7 7.1.7 12 6.2 17 .6 24.5 6.8 20 12Z"/><path d="M6.2 8a2.3 2.3 0 0 1 2-1.5"/>',
  bone: '<path d="M10 18.7a3.3 3.3 0 1 1-6.4-1.6 3.2 3.2 0 0 1 1-6.3l2 .1 6-5.9a3.3 3.3 0 0 1 6.5-.7 3.2 3.2 0 1 1 .1 6.4l-1.9-.1-7.4 6.7Z" transform="translate(0 .4)"/>',
  lead: '<circle cx="18.6" cy="5.3" r="2.5"/><path d="M16.7 7c-2 2.2-1.2 4.2-4.9 4.2H6a3.3 3.3 0 1 0 0 6.6h8.6M14.6 17.8c2.2-1.4 3.6-2.5 5.1-2.2 2.4.5 2.2 4.2.1 4.5-1.3.2-2.9-.6-5.2-2.3Z"/>',
  ball: '<circle cx="12" cy="12" r="9.4"/><path d="M3 15Q15 15 15 3M9 21Q9 9 21 9"/>',
  toss: '<path d="M2 18Q9 2 16 9M3 20h18m-2-5h.1"/><circle cx="19" cy="11" r="2.2"/>',
  high: '<path d="M2 18Q9-10 16 5M3 20h18m-1-5v1m-1-6.5.3.9"/><circle cx="18" cy="6" r="2.1"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
  audio: '<path d="M3.2 9H7l5.4-4v14L7 15H3.2ZM16 9q3 3 0 6m3-9q5 6 0 12"/>',
  quiet: '<path d="M3.2 9H7l5.4-4v14L7 15H3.2ZM16 10l5 5m0-5-5 5"/>',
  camera: '<path d="M3 7h4l2-3h6l2 3h4v13H3Z"/><circle cx="12" cy="13" r="4"/>',
  save: '<path d="M5 19H3V5h18v14h-2M6 8h4M12 10v11m-4-4 4 4 4-4"/>',
  hide: '<path d="M3 9V4h5M21 9V4h-5M3 15v5h5m13-5v5h-5"/><circle cx="12" cy="12" r="3"/>',
}
export const icon = (k) => '<svg viewBox="0 0 24 24" aria-hidden="true">' + icons[k] + '</svg>'
const round = (id, symbol, title) =>
  '<button id="pd' +
  id +
  '" type="button" aria-label="' +
  title +
  '" title="' +
  title +
  '">' +
  icon(symbol) +
  '</button>'
const trick = (id, symbol, title, key) =>
  '<button id="pd' +
  id +
  '" data-trick title="' +
  title +
  ' (' +
  key +
  ')">' +
  icon(symbol) +
  '<span>' +
  title +
  '</span></button>'
export function ribbon(d, field) {
  return `
 <canvas id="pdLine" aria-hidden="true" hidden></canvas>
 <div class="pd-top">
   <div class="pd-tag">
     <i>${icon('paw')}</i><div><small>${field}</small><h2>${d.name}</h2><span id="pdType">${d.type}</span></div>
   </div>
   <div class="pd-opts">
     ${round('Photo', 'save', 'Save photograph (K)')}
     ${round('Camera', 'camera', 'Tracking camera (V)')}
     ${round('Sound', 'audio', 'Sound (B)')}
     ${round('Leave', 'close', 'Back to the park (X)')}
   </div>
 </div>
 <div class="pd-record">
   <button type="button" id="pdWalk" title="Take ${d.name} for a walk (J)" aria-keyshortcuts="J">${icon('lead')} Walk together <kbd>J</kbd></button>
   <b id="pdStats"></b>
   <span id="pdMileage"></span>
 </div>
 <div class="pd-bottom">
   <div id="pdStatus" role="status"></div>
   <div id="pdMeter" hidden><i><b></b></i><output></output></div>
   <div class="pd-tools">
      <div class="pd-tricks">
        ${trick('Rub', 'pet', 'Pet', 'P')}
        ${trick('Paw', 'paw', 'Paw', 'R')}
        ${trick('Treat', 'bone', 'Biscuit', 'G')}
      </div>
      <div class="pd-throw">
        <button id="pdKind" title="Low throw or high lob (L)">${icon('toss')}<span>Low</span></button>
        <button data-hold id="pdThrow" title="Hold and release to throw (Space)">${icon('ball')}<span>Throw</span><kbd>Space</kbd></button>
      </div>
   </div>
 </div>
 <button id="pdShow" title="Show controls (H)" hidden>${icon('hide')}</button>`
}
