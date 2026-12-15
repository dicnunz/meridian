import { serial } from './stories.js'
import { swath } from './conservation.js'

const roller = `<svg viewBox="-122 -36 244 270" aria-hidden="true">
  <defs>
   <linearGradient id="gsMetal" x1="0.23" y1="0" x2="0" y2="1">
     <stop stop-color="#867868"/><stop offset=".21" stop-color="#fffbde"/>
     <stop offset=".35" stop-color="#7a7670"/><stop offset=".6" stop-color="#fffade"/>
     <stop offset=".82" stop-color="#98978e"/><stop offset="1" stop-color="#e3d6af"/>
   </linearGradient>
   <linearGradient id="gsRed" x2="1">
     <stop stop-color="#611f14"/><stop offset=".3" stop-color="#ffa358"/>
     <stop offset=".5" stop-color="#cd5432"/><stop offset="1" stop-color="#5a1e16"/>
   </linearGradient>
  </defs>
  <g fill="none" stroke-linejoin="round" stroke-linecap="round">
    <path stroke="#211b15" stroke-width="14" d="M35 146L21 102 -109 74 -109 0 -81 0"/>
    <path stroke="url(#gsMetal)" stroke-width="10" d="M35 146L21 102 -109 74 -109 0 -81 0"/>
    <path stroke="#fff4da" stroke-width="2" d="M30 126L22 99 -106 71 -106 1 -90 0"/>
  </g>
  <g transform="translate(27 115) rotate(-17)">
    <rect x="-13" width="26" height="116" rx="12" fill="url(#gsRed)" stroke="#391a14" stroke-width="4"/>
    <ellipse cy="97" rx="5" ry="8" fill="#36160e"/>
    <rect x="-16" y="0" width="32" height="16" rx="4" fill="url(#gsMetal)" stroke="#5c4532" stroke-width="3"/>
    <path d="M-9 22h19m-20 6h20m-20 7h20m-20 7h20" stroke="#71250b" stroke-width="3"/>
  </g>
  <rect x="-104" y="-25" width="203" height="50" rx="8" fill="url(#gsMetal)" stroke="#292115" stroke-width="5"/>
</svg><b></b><span></span>`
const cable = '<div aria-hidden="true" class="gst-stay"><i></i></div>'
export const liftView = (wall) => `
   <div class="gst-vignette"></div>
   <div class="gst-cradle" id="gsCradle" style="--brush:${swath * 100}%">
      ${cable}${cable}
      <div id="gsMissed" hidden aria-hidden="true"></div>
      <div id="gsBeam" hidden aria-hidden="true">${roller}</div>
   </div>
   <header>
      <div><small>Ghost Signs &nbsp; / &nbsp; ${serial(wall.i)}</small><strong>${wall.name}</strong></div>
      <div class="gst-gauge"><small id="gsMark">Restored</small><span id="gsScore">0%</span></div>
      <button id="gsStop" aria-label="Leave lift" title="Back to pavement (X)"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19" stroke="currentColor" stroke-width="2"/></svg></button>
      <b id="gsTrack"></b>
   </header>
   <footer>
      <span id="gsNote" role="status"></span>
      <div class="gst-keys">
         <button id="gsReturn" title="Back to street (X)">Go down</button>
         <button id="gsRetrace" title="Paint the sign again (V)" hidden>Repaint</button>
         <button id="gsSweep" title="Move the roller automatically (R)" aria-pressed="false">Sweep</button>
         <button id="gsPrize" title="Make an art print (P)" hidden>Make a print</button>
      </div>
   </footer>`
