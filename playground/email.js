import { createEngine } from '../engine/index.js'
import { mjmlRenderer } from '../engine/mjml-renderer.js'

const email = createEngine().use(mjmlRenderer)

export function compileEmail(source, theme) {
  return email.renderTo(source, { renderer: 'mjml', theme })
}
