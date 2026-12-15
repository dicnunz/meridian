import { stocks } from './borough/stores/ticket.js'

export const cameraBodies = Object.freeze({
  rangefinder: { model: 'Lucent 35', mm: 35, f: 2, format: 1.5 },
  reflex: { model: 'Argent IV', mm: 50, f: 1.4, format: 1.5 },
  tripod: { model: 'Meridian Field', mm: 26, f: 11, format: 1 },
  telephoto: { model: 'Argent IV', mm: 135, f: 2.8, format: 1.5 },
})
export const filmNames = ['Natural', 'Slide', 'Warm print', 'Silver', ...stocks]
export const speeds = [0, 0, 0, 0, 400, 200, 100, 800]
export const equipment = (kind) => kind === 'film' || Object.hasOwn(cameraBodies, kind)
const key = 'meridian.optics.1'
export function lensCase(storage = () => localStorage) {
  let body = '',
    stock = 0,
    saved = true
  try {
    const data = JSON.parse(storage().getItem(key))
    if (typeof data?.body === 'string' && Object.hasOwn(cameraBodies, data.body)) body = data.body
    if (Number.isInteger(data?.stock) && data.stock >= 4 && data.stock <= 7) stock = data.stock
  } catch {
    saved = false
  }
  function persist() {
    try {
      storage().setItem(key, JSON.stringify({ body, stock }))
      saved = true
    } catch {
      saved = false
    }
  }
  function install({ kind, variant }) {
    if (kind === 'film' && Number.isInteger(variant) && variant >= 0) stock = 4 + (variant % 4)
    else if (Object.hasOwn(cameraBodies, kind)) body = kind
    else return false
    persist()
    return true
  }
  function empty() {
    if (!body && !stock) return
    body = ''
    stock = 0
    persist()
  }
  function setup() {
    return { ...cameraBodies[body], profile: stock, grain: stock > 0 }
  }
  function name() {
    return [cameraBodies[body]?.model, stock ? filmNames[stock] : ''].filter(Boolean).join(' · ')
  }
  return {
    install,
    empty,
    setup,
    name,
    get saved() {
      return saved
    },
  }
}
export function lensNote({ mm, f, profile }) {
  const label = [Math.round(mm) + ' mm', f ? 'f/' + f : 'Deep focus']
  if (filmNames[profile] && profile) label.unshift(filmNames[profile])
  return label.join(' · ')
}
