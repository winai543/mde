import {
  createHighlightPlugin,
  MdeHighlight,
  paragraphPlugin as paragraph,
} from '../ui/highlight.js'

export const highlightPlugin = createHighlightPlugin(
  'demo-highlight',
  class extends MdeHighlight {},
)
export const paragraphPlugin = { ...paragraph, name: 'demo-paragraph' }
