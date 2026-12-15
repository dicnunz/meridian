import { studies } from './diagrams.js'
export const menuOptions = ['Café regular', 'Club captain', 'Two players', 'Puzzles']
export const introduction = [
  'A short look ahead and a few surprises. Play at your own pace.',
  'A stronger opponent with a longer search. Hints are still available.',
  'Play both colours on one screen. Flip the board as you trade places.',
  'Find the only first move that forces mate. Each card plays to the end.',
]
export const lobby = `
<div id="wcStreet"><button id="wcExit" title="Leave square (X)">Exit</button></div>
<div id="wcLobby">
 <section class="wc-card">
  <div class="wc-mark"><svg viewBox="0 0 44 48" width="30" height="32" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 39h32l1 5H5z M11 35h22l-3-6-2-9H16l-2 9z M13 19l-3-4V5h5v5h5V5h5v5h5V5h5v10l-3 4Z"/><path d="M12 15h20M15 31h14"/></svg><span>Warwick Square</span></div>
  <h2>Giant chess</h2>
  <div id="wcContinueBox"><button id="wcContinue" class="wc-primary">Resume</button></div>
  <div id="wcModes">${menuOptions.map((v, i) => '<button data-seat="' + i + '">' + v + '</button>').join('')}</div>
  <p id="wcIntro"></p>
  <div id="wcSides"><button data-side="1"><i></i>White</button><button data-side="-1"><i></i>Black</button></div>
  <div id="wcCards">${studies.map((t, i) => '<button data-study="' + i + '" title="' + t.name + '">' + String(i + 1).padStart(2, '0') + '</button>').join('')}</div>
  <div id="wcTrack"></div>
  <button id="wcPlay">Play</button>
 </section>
</div>
<div id="wcBoard">
 <div id="wcCrest">
  <span id="wcWho"></span><strong id="wcTitle"></strong>
  <div id="wcScore"></div><div id="wcLast"></div>
  <div id="wcLost"></div>
 </div>
 <div id="wcNotes"><div id="wcStatus" aria-live="polite"></div><div id="wcKeys">Tap a piece and its destination</div></div>
 <div id="wcButtons">
   <button id="wcUndo" title="Take back a turn (R)">Undo</button>
   <button id="wcHint" title="Suggest a move (H)">Hint</button>
   <button id="wcFlip" title="Change seats (F)">Flip</button>
   <button id="wcPlan" title="Change angle (V)">Above</button>
   <button id="wcRecord" title="Review moves (M)">Moves</button>
 </div>
 <button id="wcChoose" title="Choose a game (P)">Table</button>
 <div id="wcFinish"><div id="wcWinner"></div><div id="wcPrize"></div><button id="wcNext" class="wc-primary">New game</button></div>
 <div id="wcPick"><section class="wc-card"><span>Promotion</span><h3>Choose a piece</h3>
 <div>${['Queen', 'Rook', 'Bishop', 'Knight'].map((t, i) => '<button data-promote="' + (5 - i) + '">' + t + '</button>').join('')}</div>
 <button id="wcCancel">Cancel</button></section></div>
 <div id="wcHistory"><section class="wc-card"><div class="wc-mark">Warwick Square</div>
 <h3>Match record</h3><div id="wcPgn"></div><div id="wcTools"><button id="wcFile" title="Save this game as portable game notation">Save PGN</button><button id="wcBack" class="wc-primary">Back</button></div></section></div>
</div>
`
