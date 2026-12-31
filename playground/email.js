import { createEngine } from '../engine/index.js'
import { mjmlRenderer } from '../engine/mjml-renderer.js'

const email = createEngine().use(mjmlRenderer)

export function compileEmail(source, theme, defaultAssetBase) {
  return email.renderTo(source, { renderer: 'mjml', theme, defaultAssetBase })
}
