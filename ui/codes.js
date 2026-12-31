import { component, directive, fillText } from './component.js'

const svgNamespace = 'http://www.w3.org/2000/svg'
const barcodeFormats = {
  CODE128: 'Code 128',
  CODE39: 'Code 39',
  EAN13: 'EAN-13',
  EAN8: 'EAN-8',
  UPC: 'UPC-A',
}

async function createQrCode(svg, value) {
  const { default: QRCode } = await import('qrcode')
  const { modules } = QRCode.create(value, { errorCorrectionLevel: 'M' })
  const margin = 4
  const side = modules.size + margin * 2
  const doc = svg.ownerDocument
  const background = doc.createElementNS(svgNamespace, 'rect')
  const path = doc.createElementNS(svgNamespace, 'path')
  const runs = []

  for (let row = 0; row < modules.size; row++) {
    let start = 0
    for (let column = 0; column <= modules.size; column++) {
      if (column < modules.size && modules.get(row, column)) continue
      if (column > start) {
        const width = column - start
        runs.push(`M${start + margin} ${row + margin}h${width}v1h-${width}z`)
      }
      start = column + 1
    }
  }

  svg.setAttribute('viewBox', `0 0 ${side} ${side}`)
  svg.setAttribute('width', '176')
  svg.setAttribute('height', '176')
  svg.setAttribute('shape-rendering', 'crispEdges')
  background.setAttribute('width', side)
  background.setAttribute('height', side)
  background.setAttribute('fill', '#fff')
  path.setAttribute('d', runs.join(''))
  path.setAttribute('fill', '#000')
  svg.append(background, path)
}

async function createBarcode(svg, value, format = 'CODE128') {
  const { default: JsBarcode } = await import('jsbarcode')
  JsBarcode(svg, value, {
    format,
    width: 2,
    height: 54,
    margin: 22,
    marginTop: 10,
    marginBottom: 10,
    fontSize: 16,
    lineColor: '#000',
    background: '#fff',
    xmlDocument: svg.ownerDocument,
  })
  svg.setAttribute('shape-rendering', 'crispEdges')
}

function codeComponent(name, render) {
  return component(
    `
    <style>
      :host { display: flex; flex-direction: column; min-inline-size: 0; margin-block: 1em; }
      figure {
        display: flex;
        flex: 1;
        flex-direction: column;
        gap: .75rem;
        margin: 0;
        padding: 1rem;
        border: 1px solid var(--mde-border, #dedee7);
        border-radius: .9rem;
        background: var(--mde-panel, Canvas);
      }
      figcaption { font-weight: 700; line-height: 1.35; }
      .symbol {
        display: grid;
        flex: 1;
        min-inline-size: 0;
        min-block-size: 7rem;
        place-items: center;
        background: #fff;
        border: 1px solid var(--mde-border, #dedee7);
        border-radius: .65rem;
        padding: .5rem;
      }
      .symbol[hidden] { display: none; }
      svg { display: block; max-inline-size: min(100%, 20rem); block-size: auto; }
      code, p { margin: 0; overflow-wrap: anywhere; }
      code, .format {
        color: var(--mde-muted, currentColor);
        font-size: .875em;
        line-height: 1.4;
        text-align: center;
      }
    </style>
    <figure>
      <figcaption hidden></figcaption>
      <div class="symbol" hidden></div>
      <p role="status" hidden></p>
      <code hidden></code>
      <p class="format" hidden></p>
    </figure>
    <slot></slot>
    `,
    (root, host) => {
      const { value, label, format } = host.dataset
      fillText(root, { figcaption: label, code: value })
      const figure = root.querySelector('figure')
      const surface = root.querySelector('.symbol')
      const status = root.querySelector('[role="status"]')
      if (!value?.trim()) {
        status.textContent = `Add a value to generate this ${name}.`
        status.hidden = false
        return
      }
      const svg = host.ownerDocument.createElementNS(svgNamespace, 'svg')
      svg.setAttribute('role', 'img')
      svg.setAttribute('aria-label', name === 'barcode' ? `${label || name}: ${value}` : name)
      figure.setAttribute('aria-busy', 'true')
      render(svg, value, format)
        .then(() => {
          surface.append(svg)
          surface.hidden = false
          if (name === 'barcode') {
            root.querySelector('code').hidden = true
            fillText(root, { '.format': barcodeFormats[format || 'CODE128'] })
          }
        })
        .catch(() => {
          status.textContent = name === 'barcode'
            ? `Unable to encode this value as ${format || 'CODE128'}.`
            : 'Unable to encode this value as a QR code.'
          status.hidden = false
        })
        .finally(() => figure.removeAttribute('aria-busy'))
    },
  )
}

const codeOptions = { value: { required: true }, label: {}, src: {} }
export const qrcodePlugin = directive(
  'qrcode',
  codeComponent('QR code', createQrCode),
  codeOptions,
)
export const barcodePlugin = directive(
  'barcode',
  codeComponent('barcode', createBarcode),
  { ...codeOptions, format: { values: Object.keys(barcodeFormats) } },
)
