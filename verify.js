import { launch } from './tools/valley/browser.js'
import { audit } from './tools/valley/regression.js'
import { checkBindings } from './tools/valley/mapBindings.js'
console.log('Map bindings', checkBindings())
const app = await launch({ width: 820, height: 530, query: 'still', instrument: true })
try {
  await app.ready()
  const { summary } = await audit(app.page)
  console.log('Travel and input verified', summary)
} finally {
  await app.finish()
}
