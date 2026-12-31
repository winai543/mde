export const exportFeatures = {
  mermaid: {
    entry: 'mermaid',
    importId: 'mermaid',
    selector: 'mde-mermaid, .mde-mermaid',
  },
  math: {
    entry: './engine/katex-renderer.js',
    importId: '../katex-renderer.js',
    selector: 'mde-math, .mde-math',
  },
  highlight: {
    entry: 'highlight.js/lib/common',
    importId: 'highlight.js/lib/common',
    selector: 'mde-code-block, .mde-code-block',
  },
  qrcode: {
    entry: 'qrcode',
    importId: 'qrcode',
    selector: 'mde-ui-qrcode, .mde-ui-qrcode',
  },
  barcode: {
    entry: 'jsbarcode',
    importId: 'jsbarcode',
    selector: 'mde-ui-barcode, .mde-ui-barcode',
  },
}
