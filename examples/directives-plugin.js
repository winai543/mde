import { MdeNotice, MdeBadge } from '../ui/directives.js'
import { documentOutlinePlugin as outline } from '../ui/outline.js'

class DemoNotice extends MdeNotice {}
class DemoBadge extends MdeBadge {}

export const directivesPlugin = {
  name: 'demo-directives',
  setup({ registerBlockDirective, registerInlineDirective }) {
    if (!customElements.get('demo-notice'))
      customElements.define('demo-notice', DemoNotice)
    if (!customElements.get('demo-badge'))
      customElements.define('demo-badge', DemoBadge)
    registerBlockDirective('notice', 'demo-notice')
    registerInlineDirective('badge', 'demo-badge', {
      attributes: { variant: { values: ['muted', 'accent'] } },
    })
  },
}

export const documentOutlinePlugin = {
  ...outline,
  name: 'demo-document-outline',
}
