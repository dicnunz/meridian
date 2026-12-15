import { wings } from './lepidoptera.js'
import { collections, herbarium } from './taxonomy.js'
import { glyph } from './reticle.js'
import { tally, folioNo, latestPrint } from './pressed.js'
const monogram = `<svg viewBox="0 0 48 48" class="mb-mark" aria-hidden="true">
<path d="M24 39c-2-8-8-13-14-16C1 19 2 7 4 6c9-3 19 5 20 18C25 11 35 3 44 6c2 1 3 13-6 17-6 3-12 8-14 16Z"/>
<path d="M24 39c4-13 22-21 18-8-2 10-12 10-18 8-6 2-16 2-18-8-4-13 14-5 18 8Z"/>
<path d="m6 11 17 17M42 11 25 28m-4 7-8-3m14 3 8-3M24 42V19l-5-9m5 9 5-9"/>
</svg>`
export function fieldLayout(bed) {
  const k = bed.species,
    h = bed.id,
    [common, latin] = herbarium[k]
  const [house] = collections[h]
  return `<div class="mb-finder">
    <div class="mb-brand">
       <div class="mb-folio">${monogram}<span>${house} &nbsp; / &nbsp; ${folioNo(k)}</span></div>
       <h2>${common}</h2>
       <i>${latin}</i>
    </div>
    <div class="mb-head">
       <button id="mbBook" title="Open album (N)" aria-label="Open glasshouse album">${glyph('chart')} <span>Album</span> <b id="mbTotal"></b></button>
       <button id="mbHelp" title="How to use the camera" aria-label="Camera guide">?</button>
       <button id="mbExit" title="Leave (X)" aria-label="Leave camera">${glyph('close')}</button>
    </div>
    <div class="mb-focus" aria-hidden="true"><b></b><b></b><b></b><b></b></div>
    <div class="mb-wing"><strong>${wings[h]}</strong><span id="mbFlight">At rest</span></div>
    <div class="mb-bottom">
       <div class="mb-gear">
          <button id="mbFollow" title="Follow the butterfly or lock on the plant (V)">${glyph('align')}<span id="mbFollowLabel"></span></button>
          <button id="mbIris" title="Depth of field (F)">${glyph('phase')}<span id="mbStop"></span></button>
       </div>
       <div class="mb-ring">
         <button id="mbOut" aria-label="Zoom out" title="Zoom out (Q)">−</button>
         <button id="mbTake" aria-label="Photograph" title="Take photograph (Space)">${glyph('camera')}</button>
         <button id="mbIn" aria-label="Zoom in" title="Zoom in (E)">+</button>
       </div>
       <div class="mb-gear mb-right">
          <button id="mbReset" aria-label="Reset camera" title="Reset camera (R)">${glyph('undo')}<span id="mbZoom"></span></button>
          <button id="mbHide" aria-label="Hide viewfinder" title="Hide viewfinder (H)">${glyph('diamond')}<span>Hide</span></button>
       </div>
    </div>
    <div class="mb-caption">Drag to orbit &nbsp; · &nbsp; Scroll to zoom &nbsp; · &nbsp; Space to photograph</div>
    <div class="mb-latest" hidden>
       <button id="mbLast" title="View photograph in album"><img alt="Latest photograph"></button>
       <button id="mbSave" title="Save photograph (P)">${glyph('download')} Save</button>
    </div>
    <div class="mb-modal" id="mbManual" hidden>
       <article class="mb-paper" role="dialog" aria-modal="true" aria-labelledby="mbTitle">
         <div class="mb-folio">${monogram}<span>East Meadow &nbsp; / &nbsp; Camera club</span></div>
         <h2 id="mbTitle">Watching the wings</h2>
         <p>Photograph all twelve plants across the four glasshouses. Approach a plant label on foot to use its camera.</p>
         <p>The lens follows a butterfly. Catch it in flight to earn a star. Switch to <b>Plant</b> to keep the flower still in the frame. Change the aperture to soften the background.</p>
         <p>Shots replace the previous picture of that plant. Stars stay in your album. Save the latest frame at full size or print the entire collection. Your last five pictures also hang in Lightwell Gallery.</p>
         <dl>
           <dt>Orbit</dt><dd>Drag, arrows or left stick</dd>
           <dt>Zoom</dt><dd>Q / E, pinch or triggers</dd>
           <dt>Shutter</dt><dd>Space or A</dd>
           <dt>Follow · Aperture · Reset</dt><dd>V · F · R</dd>
           <dt>Album · Save · Hide</dt><dd>N · P · H</dd>
         </dl>
         <button class="mb-solid" id="mbReady">Back to camera</button>
       </article>
    </div>
    <div class="mb-modal" id="mbAlbum" hidden>
       <article class="mb-paper mb-pages" role="dialog" aria-modal="true" aria-labelledby="mbAlbumTitle">
          <header>
             <div><div class="mb-folio">${monogram}<span>East Meadow &nbsp; / &nbsp; Natural history</span></div>
             <h2 id="mbAlbumTitle">A glasshouse album</h2></div>
             <button id="mbBack" title="Back to camera" aria-label="Back to camera">${glyph('close')}</button>
          </header>
          <div class="mb-spread">
            <div class="mb-left">
               <div id="mbScore"></div>
               <div id="mbPlates"></div>
               <button id="mbSheet">${glyph('download')} Save contact sheet</button>
            </div>
            <div class="mb-leaf">
               <div class="mb-line"><b id="mbStamp"></b><span id="mbLocation"></span></div>
               <div id="mbPane"><img alt="" hidden>${monogram}</div>
               <h3 id="mbSubject"></h3><i id="mbLatin"></i>
               <div class="mb-line" id="mbRange"></div>
               <p id="mbNotes"></p>
               <div class="mb-line mb-plate-actions"><span id="mbState"></span><button id="mbCopy">${glyph('download')} <span>Save</span></button></div>
            </div>
          </div>
          <button class="mb-solid" id="mbReturn">Back to camera</button>
       </article>
    </div>
 </div><div id="mbNotice" aria-live="polite" hidden></div><div id="mbFlash" hidden></div><button id="mbReveal" aria-label="Show camera controls" hidden>${glyph('camera')}</button>`
}
export function tableOfContents({ $, text, root }, book) {
  const plates = $('mbPlates')
  const buttons = []
  let selected
  function page(i) {
    selected = i
    const { total, visits, master, finished } = tally(book)
    const [name, , colour] = collections[Math.floor(i / 3)]
    const [subject, latin, range, note] = herbarium[i]
    const selectedPlate = book[i]
    const full = latestPrint()?.index === i
    text(
      'mbScore',
      master
        ? 'All twelve in flight'
        : (finished ? 'Complete' : total + ' / 12') + '    ·    ' + visits + ' in flight',
    )
    text('mbStamp', 'Nº  ' + folioNo(i))
    text('mbLocation', name)
    root.style.setProperty('--ink', colour)
    text('mbSubject', subject)
    text('mbLatin', latin)
    text('mbRange', range)
    text('mbNotes', note)
    text(
      'mbState',
      selectedPlate
        ? selectedPlate.air
          ? '✦   In flight'
          : selectedPlate.flight
            ? 'At rest   ·   ✦'
            : 'At rest'
        : 'Find this label in ' + name,
    )
    $('mbCopy').hidden = !selectedPlate
    $('mbCopy').querySelector('span').textContent = full ? 'Save photo' : 'Save print'
    const pane = $('mbPane')
    const img = pane.querySelector('img')
    img.hidden = !!!selectedPlate
    pane.querySelector('svg').style.display = selectedPlate ? 'none' : ''
    if (selectedPlate) {
      img.alt = subject
      img.src = selectedPlate.photo
    } else img.removeAttribute('src')
    buttons.forEach((button, j) => {
      button.setAttribute('aria-pressed', String(i === j))
      button.classList.toggle('mb-empty', !book[j])
      const image = button.firstChild
      if (book[j] && image.getAttribute('src') !== book[j].photo) image.src = book[j].photo
      image.hidden = !book[j]
      button.lastChild.hidden = !book[j]?.flight
    })
  }
  for (let [i, [subject]] of herbarium.entries()) {
    const card = document.createElement('button')
    card.innerHTML = '<img alt="" hidden><b>' + folioNo(i) + '</b><span>✦</span>'
    card.title = subject
    card.setAttribute('aria-label', folioNo(i) + ' ' + subject)
    card.onclick = () => page(i)
    plates.appendChild(card)
    buttons.push(card)
  }
  return {
    page,
    get index() {
      return selected
    },
    turn(n) {
      page((selected + n + 12) % 12)
    },
  }
}
