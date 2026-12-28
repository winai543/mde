import { MdeFlow } from '../ui/flow.js'

class DemoFlow extends MdeFlow {}

export const flowPlugin = {
  name: 'demo-flow',
  setup({ registerFence }) {
    if (!customElements.get('demo-flow'))
      customElements.define('demo-flow', DemoFlow)
    registerFence('flow', 'demo-flow')
  },
}
