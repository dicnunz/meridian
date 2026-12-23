# Night shift in the fitting shop

At the drill bench the removed pedestal bearing has a 90 mm bore and 17 rolling elements. Check it against the printed section above the lamp. The lower support, cap, oil connection and both drilled bolt shoulders are separate pieces. The races have a curved running surface and the pressed brass cage rises away from each element before returning to the rivet. A gauge slip is held down with washers. The two addresses on the slips refer to the stopped third machine and to one of the changing lockers.

The spanners, hacksaw frame, screwdriver rack and stock chest are real geometry. A filtered cutout shader draws the rows of 34 mm centres across the board. The sheet of numbered drawers has two empty spaces. The raised lips, screw heads and contents of the open trays cast shadows. The clamp lamp and the strip over the tools have different shades. Three filaments spread the light along the tube. Reflected highlights slide along it as the eye moves.

The pegs inside the door carry a coiled power lead and an apron. The two sides of the webbing are offset along the strap normal, with a rotation towards the hook. The copper fittings, raised stitches and eyelets pierce the fabric. The seam test excludes these threads and checks the body, pocket, belts, neck tape, hook and rubber insulation.

## Checks

From the repository root, run

```sh
node tools/works/races.js
node tools/works/changing.js
node tools/works/art.js
node tools/works/weave.js --strict
node tools/works/stores/contact.js --strict
node tools/works/traverse.js
node tools/works/clearance.js .056 --strict
node tools/works/overlaps.js vest,drying,sparesHook,sheath,mud,flask,cartridge,sphereCase,overhaul,lube,toolRow,partsBins,annex,drill,apothecary,plantLog,ratchet 866
```

The race test recovers the assembly from the actual triangles in the shop. Distances are from the ideal rolling surfaces to the nearest point on any triangle of the surrounding races and cage. The calculated clearance refers to the assembled pose, with no applied load. The changing-room test checks geometric intersections and the distance from each turn of the cable to its support. An eyelet and the ties are attached separately.

For card and tag changes, rebuild the ink sheet with `node tools/works/folio.mjs`. The layout in `src/works/folio.js` includes a 192-pixel outer strip for all the new stock cards and slips. Preserve the same pixel coordinates under any change in texture quality. The registration test checks every corner, wrapping edge and drawing allocation. Recompute the light banks together after geometry changes, following QUAY.md.
