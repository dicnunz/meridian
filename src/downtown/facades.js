import { floorplate, masonry } from './masonry.js'
import { choices } from './materials.js'
import { terrace } from './portico.js'
import { displays } from './exhibits.js'
import { plantVerandahs } from './verandah.js'
export function completeBlock(B, G, t, fine) {
  plantVerandahs(B, G, t, fine)
  floorplate(B, t, fine)
  for (let wall of t.faces)
    for (let p of wall.shops) {
      const c = choices(t, p)
      masonry(B, t, wall, p, c, fine)
      terrace(B, t, wall, p, c, fine)
      if (fine) displays(B, G, p, c)
    }
}
