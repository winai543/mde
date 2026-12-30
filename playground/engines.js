import { mdeAlert, mdeConfirm, mdePrompt, mdeUI } from '../ui/index.js'
import { createEngine } from '../engine/index.js'
import {
  highlightPlugin,
  paragraphPlugin,
} from '../examples/highlight-plugin.js'
import { flowPlugin } from '../examples/flow-plugin.js'
import {
  directivesPlugin,
  documentOutlinePlugin,
} from '../examples/directives-plugin.js'

export { htmlRenderer } from '../engine/html-renderer.js'
export { tailwindRenderer } from '../engine/tailwind-renderer.js'
export { createEngine, mdeAlert, mdeConfirm, mdePrompt }
export { loadDiagramSnapshots } from '../engine/components/mermaid.js'

export function createExampleEngine({ ui = false } = {}) {
  const engine = createEngine()
    .use(highlightPlugin)
    .use(paragraphPlugin)
    .use(flowPlugin)
    .use(directivesPlugin)
    .use(documentOutlinePlugin)

  // Keep the example implementations for features shared with MDE UI.
  if (ui)
    engine.use(mdeUI, {
      flow: false,
      highlight: false,
      notice: false,
      badge: false,
      outline: false,
    })
  return engine
}

export function createUIEngine() {
  return createEngine().use(mdeUI)
}
