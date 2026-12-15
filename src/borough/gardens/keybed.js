import { keyNames, keyCaps, natural, stages } from './setList.js'
export function keybed(song) {
  const keys = keyNames
    .map((name, k) => {
      const black = name.length === 2
      const n = black ? natural.indexOf(k - 1) + 1 : natural.indexOf(k)
      const label = name.replace('♯', ' sharp').replace('♭', ' flat')
      return `<button class="jp-key ${black ? 'jp-black' : 'jp-white'}" data-note="${k}" style="--k:${n}" aria-label="${label}, key ${keyCaps[k]}"><i></i><b>${keyCaps[k]}</b><small>${name}</small></button>`
    })
    .join('')
  const parts = stages
    .map(
      (name, i) =>
        `<button data-channel="${i}" title="Switch ${name.toLowerCase()} on or off · ${i + 1}" aria-pressed="true"><i></i>${name}</button>`,
    )
    .join('')
  const bars = song.sequence
    .map((name, i) => `<div data-bar="${i}"><small>${i + 1}</small>${name}</div>`)
    .join('')
  const lights = '<i></i>'.repeat(song.meter)
  return `
 <div class="jp-title"><span>${song.location} &nbsp; / &nbsp; Summer Players</span><strong>${song.title}</strong>
 <div>${song.meter}/4 &nbsp; · &nbsp; ♩ = ${song.bpm} &nbsp;<span id="jpLights">${lights}</span></div></div>
 <div class="jp-actions">
 <button id="jpHelp" title="Playing guide · ?" aria-label="Playing guide">?</button>
 <button id="jpCamera" title="Switch camera · V">Bandstand</button>
 <button id="jpAudio" title="Sound · B">Sound on</button>
 <button id="jpLeave" title="Return to the street · X">Leave</button></div>
 <section id="jpPanel">
  <div class="jp-grille"></div><div class="jp-grille jp-other"></div>
  <div class="jp-ledger">
    <div class="jp-score">${bars}</div>
    <div id="jpTape"><canvas id="jpRoll" width="1560" height="68"></canvas><div id="jpLine"></div></div>
  </div>
  <div class="jp-bench">
    <div class="jp-track">
      <span class="jp-caps">Players</span>
      ${parts}
    </div>
    <div class="jp-board">
      <div class="jp-oct"><button id="jpLow" title="Lower octave · Z" aria-label="Lower octave">−</button><b id="jpPitch">C4</b><button id="jpHigh" title="Higher octave · C" aria-label="Higher octave">+</button></div>
      <div id="jpKeys">${keys}</div>
    </div>
    <div class="jp-controls">
       <button id="jpRecord" aria-pressed="false" title="Overdub piano · R"><i></i><span id="jpRecText">Record</span></button>
       <button id="jpGuide" title="Show chord tones">Guide</button>
       <button id="jpSnap" title="Round to the nearest 16th note">Snap</button>
       <button id="jpUndo" title="Undo last recording or clear">Undo</button>
       <button id="jpClear" title="Clear the piano track">Clear</button>
       <button id="jpSave" title="Download one pass as a stereo WAV">Save WAV</button>
    </div>
  </div>
  <div class="jp-base"><span id="jpCaption">Play any lit key</span><b id="jpStatus" aria-live="polite"></b><span id="jpCount">8 bars</span></div>
 </section>
 <div id="jpManual" hidden>
  <div class="jp-sheet" role="dialog" aria-label="Playing guide" aria-modal="true">
    <span class="jp-caps">Playing guide</span>
    <h2>Take a chorus</h2>
    <p>The band repeats eight bars. Play by touch or use <b>A S D F G H J K</b> for the white keys and <b>W E T Y U</b> for the black. Gold dots suggest notes in each chord. Use <b>Z</b> and <b>C</b> to change octaves.</p>
    <p><b>R</b> starts a layer right away. Press again to finish. Your part comes back on the next pass. Snap rounds new notes to sixteenths. Undo removes the last layer or restores a cleared part.</p>
    <p>Use <b>1–5</b> to switch players on or off. Save WAV downloads the current mix. Each bandstand keeps its own piano loop on this device.</p>
    <p>On a controller, move left or right and play with A. Y records, X switches cameras and the shoulders change octaves.</p>
    <button id="jpReturn">Back to the piano</button>
  </div>
 </div>`
}
