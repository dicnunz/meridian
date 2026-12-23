// Images sampled by exact texel, cut into UI elements, or read back into
// simulation data must keep their native grid on every device. Ordinary
// material maps use normalised UVs. Reduce those by whole mip levels only.
const exact = new Set([
  'height',
  'cumulus',
  'radiators',
  'hallField',
  'biomes',
  'shophands',
  'linePlates',
  'lucent',
  'lithos',
  'letterpress',
  'printer',
  'heliograph',
  'annulus',
  'lunation',
  'milkyway',
  'grass_ground',
  'aerial_grass_rock',
])
const onDemand = new Set([
  'irradiance0',
  'irradiance1',
  'irradiance2',
  'foundry',
  'toolmark',
  'burnish',
  'humus',
  'rosette',
  'underleaf',
  'cistern',
  'angular',
  'filemarks',
  'fractures',
  'plates',
  'folio',
  'rigging',
  'rubbed',
  'salvage',
  'suite',
  'suiteField',
  'roomCards',
  'outingCards',
  'journeys',
  'bridges',
  'trials',
])
export const initialMap = (name) => !onDemand.has(name.split('.')[0]) && name !== 'height.png'

export function texturePlan(request, ram, touch) {
  const level =
    request === 'full'
      ? 0
      : request === 'light'
        ? 2
        : request === 'compact'
          ? 1
          : ram > 0 && ram <= 2
            ? 2
            : touch || (ram > 0 && ram < 6)
              ? 1
              : 0
  const parallel = level === 2 ? 2 : level === 1 ? 3 : 9
  function step(name, w, h) {
    if (!level || w * h <= 1392640) return 1
    const key = name.split('.')[0]
    if (exact.has(key) || key.startsWith('print_')) return 1
    // Extra room around the samples in these baked lighting atlases is
    // only a few texels wide. Retain their gutter even in the light tier.
    const indirect = key === 'indirect' || key === 'atrium' || key === 'hangar' || key === 'hollis'
    return !indirect && level === 2 && w * h >= 5700000 ? 4 : 2
  }
  return { level, parallel, step }
}

// Avoid launching dozens of full-resolution decodes on the same frame.
// Terrain survey, the fleet and the citizens are already loading in parallel.
export async function decodeMaps(files, plan, read) {
  const queue = Object.entries(files).filter(([key]) => initialMap(key))
  let index = 0
  async function reader() {
    while (index < queue.length) await read(queue[index++])
  }
  await Promise.all(Array.from({ length: Math.min(queue.length, plan.parallel) }, reader))
}

export function fitMap(image, name, plan) {
  const factor = plan.step(name, image.width, image.height)
  if (factor === 1) return image
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.ceil(image.width / factor))
  canvas.height = Math.max(1, Math.ceil(image.height / factor))
  const g = canvas.getContext('2d', { willReadFrequently: true })
  if (!g) return image
  g.imageSmoothingEnabled = true
  g.imageSmoothingQuality = 'high'
  g.drawImage(image, 0, 0, canvas.width, canvas.height)
  // The canvas now owns this reduced source, including after a GL reset.
  image.removeAttribute('src')
  return canvas
}
