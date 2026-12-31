import { flowPlugin } from './flow.js'
import { chartPlugin } from './chart.js'
import { dashboardPlugin } from './dashboard.js'
import { presentationPlugin } from './presentation.js'
import { highlightPlugin, paragraphPlugin } from './highlight.js'
import { documentOutlinePlugin } from './outline.js'
import { formPlugin } from './forms.js'
import { dialogPlugin } from './dialogs.js'
import { mediaPlugin } from './media.js'
import { qrcodePlugin, barcodePlugin } from './codes.js'
import {
  noticePlugin,
  badgePlugin,
  kbdPlugin,
  cardPlugin,
  disclosurePlugin,
} from './directives.js'

import {
  heroPlugin,
  gridPlugin,
  metricPlugin,
  quotePlugin,
  figurePlugin,
  timelinePlugin,
  milestonePlugin,
} from './layout.js'
import {
  progressPlugin,
  spoilerPlugin,
  tagPlugin,
  sampPlugin,
} from './feedback.js'

export { mdeAlert, mdeConfirm, mdePrompt } from './dialogs.js'

export {
  flowPlugin,
  chartPlugin,
  dashboardPlugin,
  presentationPlugin,
  highlightPlugin,
  paragraphPlugin,
  documentOutlinePlugin,
  noticePlugin,
  badgePlugin,
  kbdPlugin,
  cardPlugin,
  disclosurePlugin,
  heroPlugin,
  gridPlugin,
  metricPlugin,
  quotePlugin,
  figurePlugin,
  timelinePlugin,
  milestonePlugin,
  progressPlugin,
  spoilerPlugin,
  tagPlugin,
  sampPlugin,
  formPlugin,
  dialogPlugin,
  mediaPlugin,
  qrcodePlugin,
  barcodePlugin,
}

const plugins = {
  flow: flowPlugin,
  chart: chartPlugin,
  dashboard: dashboardPlugin,
  presentation: presentationPlugin,
  highlight: highlightPlugin,
  notice: noticePlugin,
  badge: badgePlugin,
  kbd: kbdPlugin,
  card: cardPlugin,
  disclosure: disclosurePlugin,
  hero: heroPlugin,
  grid: gridPlugin,
  metric: metricPlugin,
  quote: quotePlugin,
  figure: figurePlugin,
  timeline: timelinePlugin,
  milestone: milestonePlugin,
  progress: progressPlugin,
  spoiler: spoilerPlugin,
  tag: tagPlugin,
  samp: sampPlugin,
  forms: formPlugin,
  dialogs: dialogPlugin,
  media: mediaPlugin,
  qrcode: qrcodePlugin,
  barcode: barcodePlugin,
  outline: documentOutlinePlugin,
  paragraph: paragraphPlugin,
}

export const mdeUI = {
  name: 'mde-ui',
  setup(context, options = {}) {
    for (const [key, enabled] of Object.entries(options)) {
      if (!Object.hasOwn(plugins, key) || typeof enabled !== 'boolean')
        throw new TypeError('Invalid MDE UI option: ' + key)
    }
    for (const [key, plugin] of Object.entries(plugins)) {
      if (options[key] ?? key !== 'paragraph') plugin.setup(context)
    }
  },
}
