# Field guide production notes

This A5 booklet uses one reading order on paper and screen. Navigate with the PDF outline, the index on page 3 or the links in the page footers. The map numbers are the one-based IDs in the player interface. They differ by one from the array indices in development tools.

## Source figures

I used separate passes for cartography, movement and image selection. The book uses the following figures.

| Figure | Purpose and source | Printed encoding | Check |
| --- | --- | --- | --- |
| Habitat map | Locate the 34 destinations on the unwrapped cylinder. The background is the 2,048² relief layer from the map canvas. | Preserve the ratio of circumference to station length. Numbered markers match the index. A leader connects a displaced marker to its anchor. The exterior entry marks the way into orbit. | Compare anchors to the in-game coordinates and keep labels inside the map. The page 3 index provides a text alternative. |
| Alder paths | Distinguish the lake circuit, ridge and lookout. Use the navigable path vertices from the game. | Plot X and Z at one scale with north up. Direct labels and different strokes reinforce the sign colors. | Check joins at the forks, pier orientation and route totals. |
| Zenith crossing | Show why the direct ride rises above the landscape and loses weight near the middle. | Sample positions along the cable. Plot the height above the cylindrical floor against progress. | Check both terraces at the same height and the midpoint at maximum clearance. |
| Views and controls | Help the player identify landmarks and use the controls at each stop. | Reuse unaltered gameplay captures and tour frames. Keep text, locator labels and images separate. | Verify framing at page size, correct names, key bindings and readable text. |

The scenery comes from development builds of Meridian. Some detail and lighting changed as the game was built. These are game captures. The final display depends on the graphics settings, display hardware and viewport. Distances and travel times describe the simulation. They have no real-world navigation use.

## Flight card

The separate one-page *Across the sky* card is designed for a second screen. The diagram looks north along the station axis. It plots the camera in a circular cross-section from the recorded east coordinate and height above the lake. The gold line uses the actual climb and descent and draws an arc between samples at constant altitude. The four views are frames from the keyboard test.

After building the game, run the following from the source directory. Use the same software and fonts as for the booklet and the browser checks. Rendering on another machine may change the photographs.

```sh
MERIDIAN_MESA=1 node tools/antipodes.js dist qa/crossing
python3 guide/crossing.py qa/crossing Meridian-Flight-Card.pdf
MERIDIAN_MESA=1 node tools/routeCard.js dist qa/card-flight
```

The first run measures a precise keyboard flight. The second uses the rounded cues on the card, including a heading within half a degree of north. It releases boost at the marked coordinates, coasts, then uses short taps to cross the seam. At the lake the test switches to swimming, saves the spot, travels to the farm and recalls the swim. It advances the movement model in small steps and renders at the checkpoints. People following the same cues will land at slightly different points.

## Regeneration

Build the game, then run `node tools/atlas.js dist guide` from the project root to refresh the relief and the coordinates. Use the same Chromium configuration as for the browser checks. The supplied plates already contain the views used by the guide.

Run `python guide/book.py` to compose the guide. The script uses ReportLab and the Open Sans, Noto Serif and DejaVu Sans Mono typefaces. Run `python guide/check.py` with PyMuPDF installed to check and render it. Generated inspection pages belong in `qa/`. The local font paths at the top of the script can be changed for other operating systems.

