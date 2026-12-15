// The genus labels in the houses also identify each illustrated page
// in the curator's album. Use actual species and their native ranges.
export const collections = [
  ['Palm House', 'Humid tropics', '#0c4234'],
  ['Water Garden', 'Ponds & margins', '#123c5d'],
  ['Dry Garden', 'Desert & scrub', '#713724'],
  ['Orchid House', 'Cloud forest', '#582f51'],
]
export const herbarium = [
  [
    'Bird of paradise',
    'Strelitzia reginae',
    'South Africa',
    'The blue petals hold the pollen. A sunbird landing on the flower presses them apart and picks up pollen on its feet.',
  ],
  [
    'Swiss cheese plant',
    'Monstera deliciosa',
    'Mexico & Central America',
    'A small leaf starts as a solid heart. Leaves higher on the vine acquire the familiar holes and cuts before unfurling.',
  ],
  [
    'Golden cane palm',
    'Chrysalidocarpus lutescens',
    'Eastern Madagascar',
    'Look low down for the rings left by old leaf bases. New stems rise from the same clump and the long leaflets arch outwards.',
  ],
  [
    'Blue water lily',
    'Nymphaea caerulea',
    'Eastern & southern Africa',
    'The flower opens in daylight and folds again by evening. A notch reaches from the edge of a floating pad towards the stem.',
  ],
  [
    'Sacred lotus',
    'Nelumbo nucifera',
    'Asia & Australia',
    'The circular leaves stand above the water. Fine wax crystals make droplets roll away carrying grains of dirt.',
  ],
  [
    'Egyptian papyrus',
    'Cyperus papyrus',
    'Tropical Africa',
    'Each tuft sits on a triangular stem. Ancient paper makers crossed two layers of thin strips from the stem and pressed them together.',
  ],
  [
    'Golden barrel',
    'Kroenleinia grusonii',
    'Central Mexico',
    'The ribs spread apart as the plant stores water. Small yellow flowers appear in the pale wool near the crown of a mature plant.',
  ],
  [
    'Foxtail agave',
    'Agave attenuata',
    'Western Mexico',
    'Broad grey-green blades end in soft tips. Each rosette flowers once on a long arching spike. Offsets can continue to grow beside it.',
  ],
  [
    'Prickly pear',
    'Opuntia ficus-indica',
    'Mexico',
    'The green pads are stems that carry out photosynthesis. Groups of tiny barbed hairs grow at the same points as the larger spines.',
  ],
  [
    'Moth orchid',
    'Phalaenopsis amabilis',
    'Southeast Asia & Australia',
    'The thick roots grip tree bark. A spongy outer layer absorbs moisture from rain, then turns silvery as it dries.',
  ],
  [
    'Dancing lady',
    'Gomesa flexuosa',
    'South America',
    'Its many small flowers are carried on branching sprays. The wide yellow lip is one of three petals. Tiny insects use it as a landing place.',
  ],
  [
    'Crimson cattleya',
    'Cattleya labiata',
    'Northeastern Brazil',
    'Each new swollen stem stores water and carries a single leathery leaf. The ruffled lip guides a visiting bee to the centre of the flower.',
  ],
]
export function handLetter({ sheet, g, type, rect, outline, circle, poly, local }) {
  const ink = '#153d30',
    gold = '#f6ce81',
    white = '#f6efda',
    paper = '#efe3bd'
  function frond(size) {
    for (let i = 1; i <= 6; i++) {
      const w = 16 * Math.sin(((i + 0.3) * Math.PI) / 7) + 7,
        y = -5 * i
      for (let e of [-1, 1])
        poly(
          [
            [0, y],
            [e * w, y - 10],
            [e * 0.83 * w, y - 5],
            [0, y + 3],
          ],
          gold,
        )
    }
    rect(-1, -38, 2, 44, gold)
  }
  for (let [i, [name, realm, green]] of collections.entries()) {
    sheet(i + 16, green, () => {
      outline(8, 8, 496, 240, 17, gold, 3)
      outline(14, 14, 484, 228, 11, gold, 1)
      type('EAST   MEADOW', 256, 53, 22, gold, 'Georgia,serif', 600, 432, 6)
      type(name, 256, 131, 59, white, 'Georgia,serif', 400, 439)
      type(realm.toUpperCase(), 256, 178, 18, gold, 'Arial', 600, 428, 4)
      rect(39, 211, 148, 1, gold)
      rect(325, 211, 148, 1, gold)
      type(['I', 'II', 'III', 'IV'][i], 256, 222, 34, white, 'Georgia,serif', 400, 100, 4)
      for (let x of [57, 455]) local(x, 61, 0.687, 0.687, frond)
    })
  }
  for (let [i, [name, latin, range]] of herbarium.entries()) {
    const [, section, colour] = collections[Math.floor(i / 3)]
    sheet(i + 20, paper, () => {
      outline(8, 8, 496, 240, 5, ink, 3)
      rect(9, 9, 494, 50, colour)
      type(
        'Nº ' + String(i + 1).padStart(2, '0') + '    /    ' + section.toUpperCase(),
        256,
        41,
        20,
        white,
        'Arial',
        600,
        446,
        4,
      )
      type(name, 256, 117, 44, ink, 'Georgia,serif', 600, 442)
      type(latin, 256, 159, 27, ink, 'Georgia,serif', 400, 436, 1.1)
      rect(63, 178, 386, 1, ink)
      type(range.toUpperCase(), 256, 216, 19, ink, 'Arial', 600, 420, 2)
    })
  }
}
