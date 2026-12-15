import { entries } from './plateSurvey.js'
const strokes = {
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
  next: '<path d="m9 5 7 7-7 7"/>',
  pause: '<path stroke-width="3.5" d="M8 5v14M16 5v14"/>',
  play: '<path fill="currentColor" d="m6 4 13 8-13 8Z"/>',
  note: '<circle cx="12" cy="12" r="9.5"/><path d="M12 17v-5h-1m0 5h2M12 8v-.3" stroke-width="2.2"/>',
  align:
    '<circle cx="12" cy="12" r="7.5"/><circle cx="12" cy="12" r="1.6"/><path d="M12 1v5m0 12v5M1 12h5m12 0h5"/>',
  zoom: '<circle cx="10" cy="10" r="6.5"/><path d="m15 15 6 6M7 10h6m-3-3v6"/>',
  phase: '<circle cx="12" cy="12" r="8.5"/><path d="M12 3.5a8.5 8.5 0 0 1 0 17Z" fill="currentColor"/>',
  tilt: '<ellipse cx="12" cy="12" rx="10.5" ry="4.4" transform="rotate(-27 12 12)"/><path d="m7 2 10 20"/>',
  track: '<circle cx="12" cy="12" r="7"/><path d="m9 17-4-2-2 4m4-4C-2 15 3 12 6 10m12 3c4-2 6-5-1-5"/>',
  focus: '<path d="M4 9V4h5m11 5V4h-5M4 15v5h5m11-5v5h-5"/><circle cx="12" cy="12" r="4.4"/>',
  spin: '<path d="M3 9a9 9 0 1 1 0 7m0-12v5h5"/>',
  ev: '<path d="M3 3h18v18H3Zm0 18L21 3M6 9h5M8.5 6.5v5m5 5h4"/>',
  chart:
    '<path d="M3 5c4-1.2 6-1 9 .6 3-1.6 5-1.8 9-.6v14c-4-1.3-6-1.1-9 .5-3-1.6-5-1.8-9-.5Zm9 .6v14M6 9h3m6 0h3"/>',
  download: '<path d="M12 3v12m-5-5 5 5 5-5M3 15v6h18v-6"/>',
  camera: '<path d="M3 6h5l2-3h4l2 3h5v14H3Z"/><circle cx="12" cy="13" r="4"/>',
  diamond: '<path d="m12 1 3 8 7 3-7 3-3 8-3-8-7-3 7-3Z"/>',
  undo: '<path d="m9 4-6 6 6 6M3 10h11a6 6 0 1 1 0 12"/>',
  glass: '<path d="M3 10l15-6 2 5-15 5Zm0 1-2 1 1 2 2-1m6-1-3 9m4-9 5 9m-5-9v6m7-15 3 7"/>',
}
export const glyph = (k) => '<svg aria-hidden="true" viewBox="0 0 24 24">' + strokes[k] + '</svg>'
const icon = (id, k, tip, extra = '') =>
  '<button title="' +
  tip +
  '" aria-label="' +
  tip +
  '" class="opt-icon ' +
  extra +
  '" id="opt' +
  id +
  '">' +
  glyph(k) +
  '</button>'
export const params = [
  ['focus', 'Focus', 0, 100, 1, 'focus'],
  ['zoom', 'Zoom', 42, 328, 1, 'zoom'],
  ['phase', 'Light', 0, 159, 1, 'phase'],
  ['angle', 'Tilt', -79, 79, 1, 'tilt'],
  ['spin', 'Turn', 0, 360, 1, 'track'],
  ['ev', 'EV', -2, 2, 0.05, 'ev'],
]
const rail = params
  .map(
    ([key, name, a, b, step, ico]) => `
 <label class="opt-control">
   <span>${glyph(ico)}${name}<b id="du${key}"></b></span>
   <input type="range" id="op${key}" min="${a}" max="${b}" step="${step}" aria-label="${name}">
 </label>`,
  )
  .join('')
export const reticle = `
 <div id="optSky"></div>
 <div id="optFrame">
   <i></i><i></i><i></i><i></i>
   <div class="cross-h"></div><div class="cross-v"></div>
 </div>
 <header class="opt-head">
    <div class="opt-title"><small>${glyph('glass')} Optical relay</small><h2 id="optName"></h2></div>
    <div id="optTargets" aria-label="Aim at a planet">
     ${entries.map((d, i) => '<button title="' + (i === 8 ? 'Expose all eight planets to unlock the Sun' : d.name + '  (' + (i + 1) + ')') + '" aria-label="' + d.name + '" data-sphere="' + i + '"><span></span><i></i></button>').join('')}
    </div>
    <div class="opt-top-actions">
       ${icon('Info', 'note', 'Field notes and controls (I)')}
       <button id="optAtlas" title="View the plate collection (G)">${glyph('chart')} <b id="optCount">0 / 8</b></button>
       ${icon('Leave', 'close', 'Leave observatory (X)')}
    </div>
 </header>
 <div class="opt-caption"><section class="opt-story" id="optStats">
   <small>Field notes</small>
   <p id="optFact"></p>
   <dl id="optMeasures"></dl>
 </section>
 <section id="optChallenge">
    <small>${glyph('diamond')} <span id="optSecret"></span></small>
    <p id="optMission"></p>
 </section>
 </div>
 <section id="optAdjust">
   <div class="opt-sliders">${rail}</div>
   <div class="opt-options">
     <button id="optHold" title="Start or pause motion (P)"></button>
     <button id="optVariant" title="Switch view (V)"></button>
     ${icon('Reset', 'spin', 'Restore initial view')}
   </div>
 </section>
 <footer id="optCapture">
    <div class="opt-fine"><small id="optAim"></small><b id="optScore"></b><span> / 100</span></div>
    <button class="opt-shutter" id="optShoot" title="Expose a plate (Space)" aria-label="Expose a plate">${glyph('camera')}</button>
    <div class="opt-action"><button id="optAlign" title="Centre the target and focus (F)">${glyph('align')} Align</button></div>
 </footer>
 <div id="optGuide"><kbd>Drag</kbd> Pan &nbsp; <kbd>Wheel</kbd> Zoom</div>
 <div id="optAdvice"><kbd>Space</kbd> Expose &nbsp; <kbd>Q E</kbd> Planet</div>
 <div id="optBrief">Score 90 or more on each planet to unlock the Sun.</div>
 <div id="optFlash" hidden></div>
 <aside id="optReview" hidden>
   <div class="opt-proof">
     <div><small id="optResult"></small><h3 id="optPoints"></h3><p id="optAdviceLine"></p></div>
     <section><button id="optRetry">${glyph('undo')} Return</button><button id="optImage">${glyph('download')} Image</button><button id="optPrint">${glyph('download')} Print</button><button id="optNext">Next ${glyph('next')}</button></section>
   </div>
 </aside>
 <div class="opt-backdrop" id="optModal" hidden>
  <article id="optPage">
    ${icon('Dismiss', 'close', 'Close page')}
    <small>Observatory Park &nbsp; / &nbsp; Meridian</small>
    <div id="optHow">
      <h2 id="optWorld"></h2>
      <p id="optExplain"></p>
      <dl id="optTable"></dl>
      <h3>Expose a plate</h3>
      <p>Drag the image into the middle of the frame and adjust the zoom and focus. Align does all three. Use the shutter to photograph a planet. Score at least 90 on all eight to open the solar filter. Each planet also has a special assignment.</p>
      <p>Use Turn and Tilt to orbit. Pause to hold a view. Switch modes to track satellites or see beneath the clouds on Venus. Your highest scoring plate for each world stays in the book on this device, with special assignments taking priority.</p>
      <dl class="opt-help">
        <div><dt>Drag or arrows</dt><dd>Pan</dd></div>
        <div><dt>Pinch or wheel</dt><dd>Zoom</dd></div>
        <div><dt>Q / E</dt><dd>Switch planet</dd></div>
        <div><dt>P</dt><dd>Start or pause</dd></div>
        <div><dt>F</dt><dd>Align</dd></div>
        <div><dt>Space</dt><dd>Shutter</dd></div>
        <div><dt>V</dt><dd>Switch view</dd></div>
        <div><dt>G</dt><dd>Open book</dd></div>
      </dl>
      <p class="opt-credit">Simulated views with accelerated rotation, compressed orbits and illustrative colours and surface relief on Jupiter’s moons. Physical parameters from JPL. Maps adapted from Solar System Scope under CC BY 4.0. Lunar map from NASA’s Scientific Visualization Studio, LROC and LOLA. See the game credits for sources and licences.</p>
    </div>
    <div id="optCollection">
      <h2>The Solar Walk</h2>
      <p id="optProgress"></p>
      <div id="optNegatives"></div>
      <div class="opt-album">
        <p id="optBest"></p><button id="optSet">${glyph('download')} Save poster</button>
      </div>
    </div>
  </article>
 </div>
 <div id="optNotice" role="status" hidden></div>
`
