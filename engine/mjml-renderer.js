import { outputDirectives } from './directives.js'
import { headingId } from './heading-id.js'
import { mermaidFlow } from './mermaid-flow.js'
import { flowSteps } from '../ui/flow-data.js'
import { highlightRule } from '../ui/highlight-rule.js'
import { normalizeChart, parseChartInput } from '../ui/chart-data.js'
import { bindChart } from '../ui/chart-binding.js'
import {
  readCell,
  apiDatasetFence,
  parseApiDataset,
  parseDataset,
  requireColumn,
  summarize,
} from '../ui/dashboard-data.js'

const numberFormat = new Intl.NumberFormat(undefined, {
  maximumFractionDigits: 2,
})
const mediaActions = {
  audio: 'Listen to audio',
  video: 'Watch video',
  embed: 'Open embedded media',
  file: 'Open file',
}
const formControls = new Set(['input', 'textarea', 'select', 'fieldset'])
const fieldTypes = {
  text: 'Text',
  search: 'Search text',
  email: 'Email address',
  tel: 'Phone number',
  url: 'URL',
  number: 'Number',
  range: 'Numeric range',
  date: 'Date',
  time: 'Time',
  'datetime-local': 'Local date and time',
  month: 'Month',
  week: 'Week',
  color: 'Color',
  file: 'File upload',
  checkbox: 'Checkbox',
  radio: 'Radio option',
  textarea: 'Multiline text',
}
const boundedFieldTypes = new Set(['number', 'range', 'date', 'time', 'datetime-local', 'month', 'week'])
const textFieldTypes = new Set(['text', 'search', 'email', 'tel', 'url', 'textarea'])
const fileFormatLabels = { 'image/*': 'images', 'audio/*': 'audio', 'video/*': 'video' }
const dialogNames = new Set(['alert', 'confirm', 'prompt'])

function definitions(names) {
  return new Map(
    names.split(/\s+/).map((name) => [name, { tag: 'mde-ui-' + name }]),
  )
}

const emailDirectives = {
  block:
    definitions(`notice card disclosure hero grid metric quote figure timeline milestone
    progress dashboard panel dashboard-filter kpi data-table presentation slide slide-column
    speaker-notes form input textarea select fieldset option optgroup audio video picture
    gallery source track embed file email-summary qrcode barcode`),
  inline: definitions('badge tag kbd samp spoiler alert confirm prompt'),
}

export const mjmlRenderer = {
  name: 'mde-renderer-mjml',
  setup({ registerOutputRenderer, enableFrontMatter, markdown }) {
    enableFrontMatter()
    const highlight = highlightRule('mde-ui-highlight')
    markdown.inline.ruler.before(
      'emphasis',
      'mde_email_highlight',
      (state, silent) =>
        state.env[outputDirectives] === emailDirectives && highlight(state, silent),
    )
    registerOutputRenderer({ name: 'mjml', render: renderEmail })
  },
}

// Keep block boundaries until layout is decided. MJML layout elements cannot
// be nested inside an mj-text, even when the Markdown blocks are nested.
function blocks(tokens) {
  const root = []
  const stack = [root]
  for (const token of tokens) {
    if (token.nesting === -1) {
      stack.pop()
      continue
    }
    const children = []
    stack.at(-1).push({ token, children })
    if (token.nesting === 1) stack.push(children)
  }
  return root
}

function containsMath(token) {
  return token.type.startsWith('math_') || token.children?.some(containsMath)
}

async function renderEmail({ markdown, parse, env, options }) {
  env[outputDirectives] = emailDirectives
  let tokens
  try {
    tokens = parse()
  } finally {
    delete env[outputDirectives]
  }
  const mathRenderer = tokens.some(containsMath) ? await import('./email-math.js') : null
  const { escapeHtml: escape } = markdown.utils
  const metadata = env.frontMatter ?? {}
  const text = (value) => escape(String(value ?? ''))
  const firstHeading = tokens.findIndex(
    (token) => token.type === 'heading_open',
  )
  const title =
    options.title ??
    metadata.title ??
    (firstHeading >= 0 ? inlineLabel(tokens[firstHeading + 1].children) : 'Newsletter')
  const preview = options.preview ?? metadata.preview ?? ''
  const base = options.assetBase ?? metadata.assetBase ?? options.defaultAssetBase
  const webUrl = options.webUrl ?? metadata.webUrl
  const headingIds = new Set()
  const accent =
    options.theme === 'dark'
      ? '#b39aff'
      : options.theme === 'ocean'
        ? '#086b89'
        : '#6543d4'
  const dark = options.theme === 'dark'
  const ink = dark ? '#deddeb' : '#303342'
  const panel = dark ? '#222431' : '#ffffff'
  const tint = dark ? '#302b40' : '#f3f1fb'
  const background = dark ? '#181923' : '#f4f5f9'
  const datasetDeclarations = new Set()
  let datasets = new Map()
  let hasHorizontalFlow = false

  function dashboardDatasets(children) {
    const result = new Map()
    function collect(nodes) {
      for (const { token, children } of nodes) {
        if (['dashboard', 'speaker-notes', 'demo'].includes(token.meta?.name))
          continue
        if (token.type === 'fence' && /^dataset\s/i.test(token.info.trim())) {
          datasetDeclarations.add(token)
          try {
            const api = apiDatasetFence.exec(token.info.trim())
            const dataset = api
              ? parseApiDataset(token.info, token.content).fallback
              : parseDataset(token.info, token.content)
            if (api)
              warn(token, dataset
                ? 'Email uses the fallback snapshot for this API dataset.'
                : 'Add fallback records to include this API dataset in the email.')
            const name = api?.[1] ?? dataset.name
            result.set(name, result.has(name) ? null : dataset)
          } catch (error) {
            warn(token, error.message)
          }
        }
        collect(children)
      }
    }
    collect(children)
    return result
  }

  function getDataset(name) {
    const dataset = datasets.get(name)
    if (!dataset)
      throw new Error(`Dataset “${name}” is unavailable in this dashboard.`)
    return dataset
  }

  function warn(token, message, code = 'unsupported-component') {
    env.diagnostics.push({
      line: token.meta?.line ?? (token.map?.[0] ?? 0) + 1,
      directive:
        token.meta?.name ||
        token.info?.split(/\s/)[0] ||
        token.type ||
        'front-matter',
      message,
      code,
    })
  }

  function resolveUrl(value, image = false) {
    const path = typeof value === 'string' ? value.trim() : ''
    if (!path) return ''
    if (!image && path.startsWith('#')) return text(path)
    const parsed = URL.parse(path, base || undefined)
    if (parsed && (
      ['https:', 'http:'].includes(parsed.protocol) ||
      (!image && ['mailto:', 'tel:'].includes(parsed.protocol))
    ))
      return text(parsed.href)
    return ''
  }

  function url(value, token, image = false) {
    const resolved = resolveUrl(value, image)
    if (resolved) return resolved
    warn(
      token,
      'Supply a public URL or set assetBase for relative paths.',
      'email-url',
    )
    return ''
  }

  function inline(items, parent, insideLink = false) {
    const links = []
    return items
      .map((token) => {
        const content = text(token.content)
        switch (token.type) {
          case 'link_open': {
            const href = url(token.attrGet('href'), parent)
            links.push(href)
            return href ? `<a href="${href}" style="color:${accent}">` : ''
          }
          case 'link_close':
            return links.pop() ? '</a>' : ''
          case 'image': {
            const src = url(token.attrGet('src'), parent, true)
            const alt = text(inlineLabel(token.children))
            return src
              ? `<img src="${src}" alt="${alt}" style="max-width:100%;height:auto" />`
              : alt
          }
          case 'softbreak':
            return ' '
          case 'hardbreak':
            return '<br />'
          case 'code_inline':
            return `<code style="background:${tint};padding:2px 4px">${content}</code>`
          case 'mde-ui-highlight':
            return `<mark style="background-color:#ffec99;color:#372914">${content}</mark>`
          case 'math_inline':
          case 'math_inline_double':
            return math(token, true, parent)
          case 'footnote_ref':
            return `<sup>[${token.meta.id + 1}]</sup>`
          case 'mde_inline_directive': {
            const name = token.meta.name
            const linked = insideLink || links.some(Boolean)
            if (name === 'spoiler') {
              const style = `background-color:${tint};padding:2px 6px`
              if (token.meta.attributes.get('email') === 'true')
                return `<span style="${style}">${inline(token.children, parent, linked)}</span>`
              const href = !linked && resolveUrl(webUrl, true)
              const label = text(token.meta.attributes.get('label') || 'View spoiler online')
              return href
                ? `<a href="${href}" style="color:${accent};${style}">${label}</a>`
                : `<span style="${style}">Spoiler hidden</span>`
            }
            if (dialogNames.has(name))
              return emailDialog(token, linked, items.length === 1)
            const label = inline(token.children, parent, linked)
            if (name === 'kbd' || name === 'samp')
              return `<${name}>${label}</${name}>`
            if (name === 'badge' || name === 'tag')
              return `<span style="color:${accent};background:${tint};padding:2px 6px">${label}</span>`
            const attrs = Object.fromEntries(token.meta.attributes)
            warn(token, 'Shown as plain text in email.')
            return [label, text(attrs.message)].filter(Boolean).join(' · ')
          }
          default:
            if (['strong', 'em', 's'].includes(token.tag) && token.nesting)
              return token.nesting === 1
                ? '<' + token.tag + '>'
                : '</' + token.tag + '>'
            return content
        }
      })
      .join('')
  }

  function table(columns, rows, nested, title = '') {
    const style =
      'padding:8px;border-bottom:1px solid #dedee7;text-align:left;vertical-align:top;word-wrap:break-word;overflow-wrap:anywhere'
    const renderCell = (value) => {
      const display = Number.isFinite(value) && !Number.isInteger(value)
        ? numberFormat.format(value)
        : value
      return `<td style="${style}">${text(display)}</td>`
    }
    let content
    // Keep wide records readable even when the mail client strips media queries.
    if (columns.length > 4) {
      content = rows
        .map((row, index) => {
          const color = index % 2 === 0 ? tint : panel
          const fields = columns
            .map((column, field) =>
              `<tr bgcolor="${color}"><th scope="row" width="38%" style="${style}">${text(column)}</th>${renderCell(row[field])}</tr>`,
            )
            .join('')
          return `<tbody>${fields}</tbody>`
        })
        .join('')
    } else {
      const head = columns
        .map((column) => `<th scope="col" bgcolor="${tint}" style="${style}">${text(column)}</th>`)
        .join('')
      const body = rows.map((row) => '<tr>' + row.map(renderCell).join('') + '</tr>').join('')
      content = `<thead><tr>${head}</tr></thead><tbody>${body}</tbody>`
    }
    const caption = title && `<p style="margin:0 0 8px"><strong>${text(title)}</strong></p>`
    return nested
      ? caption +
          `<table width="100%" style="border-collapse:collapse;table-layout:fixed;font-size:14px">${content}</table>`
      : paragraph(caption) + `<mj-table table-layout="fixed">${content}</mj-table>`
  }

  function chartSummary(token, nested) {
    const input = parseChartInput(token.content)
    const resolved = input.dataset
      ? bindChart(input, getDataset(input.dataset))?.input
      : input
    const wrap = nested ? (content) => content : paragraph
    if (!resolved) return wrap('<p>No chart data.</p>')
    const chart = normalizeChart(resolved)
    const { title, type, labels, series, xLabel, yLabel } = chart
    if (type === 'gauge') {
      const value = numberFormat.format(chart.value)
      const range = [chart.min, chart.max].map(numberFormat.format).join('–')
      const target =
        chart.target === undefined
          ? ''
          : ' · Target: ' + numberFormat.format(chart.target)
      return wrap(
        `<p>${text(title || 'Gauge')}: <strong>${value}</strong> (${range})${target}</p>`,
      )
    }
    if (type === 'scatter') {
      const rows = series.flatMap(({ name, points }) =>
        points.map(([x, y]) => [name, x, y]),
      )
      return table(
        ['Series', xLabel || 'X', yLabel || 'Y'],
        rows,
        nested,
        title,
      )
    }
    const values = chart.radial
      ? [{ name: yLabel || 'Value', values: chart.values }]
      : series
    const columns = [xLabel || 'Category', ...values.map(({ name }) => name)]
    const rows = labels.map((label, index) => [
      label,
      ...values.map((item) => item.values[index]),
    ])
    return table(columns, rows, nested, title)
  }

  function flowDiagram(steps, nested, vertical = false) {
    if (!steps.length) return ''

    const horizontal = !nested && !vertical && steps.length > 1 && steps.length <= 4 &&
      steps.every((step) => step.length <= 24)
    if (horizontal) hasHorizontalFlow = true

    const items = steps.map((step, index) => {
      const last = index === steps.length - 1
      const color = last ? tint : panel
      const border = last ? accent : dark ? '#484959' : '#dedee7'
      const arrow = last ? '' :
        `<div class="mde-email-flow-down" aria-hidden="true" style="text-align:center;font-size:18px;line-height:26px;color:${accent}">&#8595;</div>`
      const rightArrow = horizontal && !last
        ? `<span class="mde-email-flow-right" aria-hidden="true" style="display:none;mso-hide:all;color:${accent}">&#8594;</span>`
        : ''
      return `<li${last ? '' : ' class="mde-email-flow-next"'} style="margin:0;padding:0;list-style:none">
        <table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="table-layout:fixed;border-collapse:separate">
          <tr><td align="center" valign="middle" bgcolor="${color}" style="padding:12px;border:1px solid ${border};border-radius:8px;font-size:15px;font-weight:bold;line-height:1.4;word-wrap:break-word;overflow-wrap:anywhere">${text(step)}</td></tr>
        </table>${arrow}${rightArrow}
      </li>`
    })
    return `<ol${horizontal ? ' class="mde-email-flow-row"' : ''} role="list" aria-label="Flow steps" style="box-sizing:border-box;margin:0;padding:12px;border-radius:10px;list-style:none;background-color:${background}">${items.join('')}</ol>`
  }

  function fence(token, nested) {
    const language = token.info.trim().split(/[\s{]/)[0].toLowerCase()
    const wrap = nested ? (content) => content : paragraph
    if (language === 'dataset') {
      if (!datasetDeclarations.has(token))
        warn(token, 'Declare this dataset inside a dashboard to use it in email.')
      return ''
    }
    if (['chart', 'mermaid', 'flow'].includes(language)) {
      const line = token.map[0] + 1
      const snapshot = options.images?.[line]
      if (snapshot) {
        const rendered = image(
          snapshot,
          language,
          token,
          undefined,
          nested,
          false,
        )
        if (rendered) return rendered
      }
      if (language === 'flow') return wrap(flowDiagram(flowSteps(token.content), nested))
      if (language === 'mermaid') {
        const flow = mermaidFlow(token.content)
        if (flow) return wrap(flowDiagram(flow.steps, nested, flow.vertical))
      }
      if (language === 'chart') {
        try {
          return chartSummary(token, nested)
        } catch (error) {
          warn(token, error.message)
        }
      }
      warn(token, 'Supply a static image or webUrl for this diagram.')
      const link = webUrl && url(webUrl, token)
      if (!link) return wrap(text(language) + ' unavailable in email')
      const label = 'View ' + language + ' online'
      return nested
        ? `<a href="${link}">${label}</a>`
        : `<mj-button href="${link}">${label}</mj-button>`
    }
    return wrap(
      `<pre style="white-space:pre-wrap;overflow-wrap:anywhere;background:${tint};padding:14px">${text(token.content)}</pre>`,
    )
  }

  function math(token, nested, parent = token) {
    const display = token.type.startsWith('math_block')
    const source = token.content.trim()
    const number = token.type === 'math_block_eqno' ? ` (${text(token.info)})` : ''
    const wrap = nested ? (content) => content : paragraph
    if (display && options.images?.[token.map[0] + 1]) {
      const snapshot = image(options.images[token.map[0] + 1],
        source.replace(/\s+/g, ' ') + (number ? ` (${token.info})` : ''),
        token, undefined, nested, false)
      if (snapshot) return snapshot
    }
    let formula
    try {
      formula = `<span style="font-family:Georgia,'Times New Roman',serif">${mathRenderer.emailMath(source, display, text)}</span>`
    } catch {
      warn(
        { ...token, map: parent.map, meta: { name: 'math' } },
        'Equation shown as TeX. Use a public image for complex display equations.',
        'email-math',
      )
      formula = `<code style="white-space:pre-wrap;overflow-wrap:anywhere">${text(source)}</code>`
    }
    return display
      ? wrap(`<div style="text-align:center;padding:12px 8px;background-color:${tint};font-size:18px;overflow-wrap:anywhere">${formula}${number}</div>`)
      : formula
  }

  function prose(node) {
    const { token, children } = node
    const body = () => children.map(prose).join('')
    if (token.type === 'inline') return inline(token.children, token)
    if (token.type.startsWith('math_block')) return math(token, true)
    if (token.type === 'hr') return '<hr />'
    if (token.type === 'list_item_open') {
      const item = body().replace(
        /^(<p[^>]*>)?\[([ xX])\]\s/,
        (_, p, check) => (p ?? '') + (check === ' ' ? '☐ ' : '☑ '),
      )
      return '<li>' + item + '</li>'
    }
    if (token.type === 'paragraph_open' && token.hidden) return body()
    if (token.type === 'footnote_open')
      return '<p>[' + (token.meta.id + 1) + ']</p>' + body()
    if (token.type === 'html_block') {
      const summary = token.content.match(/<summary>(.*?)<\/summary>/)
      return summary
        ? '<strong>' +
            text(markdown.utils.unescapeAll(summary[1])) +
            '</strong>'
        : ''
    }
    if (token.type === 'fence' || token.type === 'code_block')
      return fence(token, true)
    if (token.type === 'blockquote_open') {
      const quote = body()
      const marker = quote.match(
        /^<p[^>]*>\[!(TIP|NOTE|INFO|WARNING|CAUTION|IMPORTANT)\]/i,
      )
      if (marker)
        return `<div style="border-left:4px solid ${accent};background:${tint};padding:16px"><strong>${marker[1]}</strong>${quote.slice(marker[0].length).replace(/^\s*/, '<p>')}</div>`
      return '<blockquote>' + quote + '</blockquote>'
    }
    if (['th', 'td'].includes(token.tag)) {
      const align =
        token.attrGet('style')?.match(/text-align:(left|center|right)/)?.[1] ??
        'left'
      return `<${token.tag} style="padding:8px;border-bottom:1px solid #dedee7;text-align:${align}">${body()}</${token.tag}>`
    }
    if (token.type === 'heading_open') {
      const items = children[0]?.token.children ?? []
      const label = inlineLabel(items)
      const id = headingId(label, headingIds)
      return `<${token.tag} id="${text(id)}" style="margin:0;line-height:1.25">${body()}</${token.tag}>`
    }
    if (
      [
        'p',
        'strong',
        'ul',
        'ol',
        'blockquote',
        'thead',
        'tbody',
        'tr',
        'table',
      ].includes(token.tag)
    ) {
      const style = token.tag === 'p' ? ' style="margin:0"' : ''
      const start =
        token.tag === 'ol' && token.attrGet('start')
          ? ' start="' + text(token.attrGet('start')) + '"'
          : ''
      return `<${token.tag}${style}${start}>${body()}</${token.tag}>`
    }
    if (token.type === 'mde_directive_open') return directive(node, true)
    return body() || text(token.content)
  }

  function inlineLabel(items) {
    return items
      .map((item) => {
        if (item.meta?.name === 'spoiler' && item.meta.attributes.get('email') !== 'true')
          return 'Spoiler hidden'
        if (item.children?.length) return inlineLabel(item.children)
        if (item.type === 'softbreak' || item.type === 'hardbreak') return ' '
        return item.content
      })
      .join('')
  }

  function paragraph(content) {
    return content ? '<mj-text>' + content + '</mj-text>' : ''
  }

  function image(src, alt, token, href, nested = false, fallback = true) {
    const source = url(src, token, true)
    if (!source)
      return fallback ? (nested ? text(alt) : paragraph(text(alt))) : ''
    return renderImage(source, alt, href && url(href, token), nested)
  }

  function renderImage(source, alt, link, nested, width) {
    if (nested) {
      const img = `<img src="${source}" alt="${text(alt)}"${width ? ` width="${width}"` : ''} style="max-width:100%;height:auto" />`
      return link ? `<a href="${link}">${img}</a>` : img
    }
    return `<mj-image src="${source}" alt="${text(alt)}"${width ? ` width="${width}px"` : ''}${link ? ' href="' + link + '"' : ''} />`
  }

  function actionLink(link, caption, nested, sizing = '') {
    return nested
      ? `<a href="${link}" style="color:${accent}">${caption}</a>`
      : `<mj-button href="${link}"${sizing}>${caption}</mj-button>`
  }

  function sectionTitle(label, description, tag, highlighted = false) {
    const heading = label
      ? `<${tag} style="margin:0;font-size:${tag === 'h2' ? 24 : 20}px;line-height:1.25">${label}</${tag}>`
      : ''
    const subtitle = description
      ? `<p style="margin:${label ? 6 : 0}px 0 0">${text(description)}</p>`
      : ''
    const content = heading + subtitle
    return content && highlighted
      ? `<div style="padding:16px;border-left:4px solid ${accent};background-color:${tint}">${content}</div>`
      : content
  }

  function emailDialog(token, linked, standalone) {
    const attrs = Object.fromEntries(token.meta.attributes)
    const title = text(attrs.title || inlineLabel(token.children))
    const message = text(attrs.message)
    const input = token.meta.name === 'prompt'
      ? `<span style="font-size:14px">Expected input: ${text(attrs['input-label'] || 'Text')}${attrs.required === 'true' ? ' · Required' : ''}</span>`
      : ''
    const link = !linked && attrs.href && url(attrs.href, token, true)
    const action = link
      ? `<a href="${link}" style="color:${accent};font-size:14px">View dialog online</a>`
      : ''
    const content = [title && `<strong>${title}</strong>`, message, input, action]
      .filter(Boolean)
      .join(standalone ? '<br />' : ' · ')
    const layout = standalone ? 'display:block;padding:12px 14px;border-left:3px solid ' + accent : 'padding:2px 6px'
    return `<span style="background-color:${tint};${layout}">${content}</span>`
  }

  function renderEmailSummary(children, nested) {
    return children
      .flatMap((child) => child.token.meta?.name === 'email-summary' ? child.children : [child])
      .map(nested ? prose : block)
      .join('')
  }

  function formFieldDetails(type, attrs, children) {
    const multiple = attrs.multiple === 'true'
    const details = [type === 'select'
      ? (multiple ? 'Multiple choices' : 'Single choice')
      : (Object.hasOwn(fieldTypes, type) ? fieldTypes[type] : fieldTypes.text)]
    if (type === 'select') {
      const choices = formChoices(children)
      if (choices.length) details.push('Options: ' + choices.join(', '))
    }
    if (boundedFieldTypes.has(type)) {
      if (attrs.min) details.push('Minimum ' + attrs.min)
      if (attrs.max) details.push('Maximum ' + attrs.max)
      if (['number', 'range'].includes(type) && Number(attrs.step) > 0)
        details.push('Step ' + attrs.step)
    }
    if (textFieldTypes.has(type)) {
      if (/^\d+$/.test(attrs.minlength ?? ''))
        details.push('At least ' + attrs.minlength + ' characters')
      if (/^\d+$/.test(attrs.maxlength ?? ''))
        details.push('Up to ' + attrs.maxlength + ' characters')
    }
    if (type === 'file') {
      if (multiple) details.push('Multiple files allowed')
      const formats = attrs.accept?.split(',').map((format) => format.trim()).filter(Boolean)
      if (formats?.length) {
        const labels = formats.map((format) =>
          Object.hasOwn(fileFormatLabels, format) ? fileFormatLabels[format] : format,
        )
        details.push('Accepted formats: ' + labels.join(', '))
      }
      const maxBytes = Number(attrs['max-file-size'])
      if (Number.isFinite(maxBytes) && maxBytes > 0)
        details.push('Up to ' + numberFormat.format(maxBytes) + ' bytes per file')
    }
    return details.map(text).join(' · ')
  }

  function formFields(children) {
    const items = children.map(({ token, children }) => {
      const name = token.meta?.name
      if (!formControls.has(name)) return ''
      const attrs = Object.fromEntries(token.meta.attributes)
      const type = name === 'input' ? attrs.type?.toLowerCase() || 'text' : name
      if (attrs.disabled === 'true' || attrs.readonly === 'true' ||
          ['hidden', 'password', 'submit', 'reset', 'button', 'image'].includes(type))
        return ''
      if (name === 'fieldset') {
        const fields = formFields(children)
        if (!fields) return ''
        return attrs.label
          ? `<li style="padding-top:8px"><strong>${text(attrs.label)}</strong><div style="padding-left:12px">${fields}</div></li>`
          : `<li style="list-style:none">${fields}</li>`
      }
      const label = text(attrs.label || attrs.name)
      if (!label) return ''
      const required = attrs.required === 'true'
        ? ` <span style="font-size:12px;color:${accent};background-color:${tint};padding:2px 5px">Required</span>`
        : ''
      const details = formFieldDetails(type, attrs, children)
      const metadata = details.toLowerCase() === label.toLowerCase()
        ? ''
        : `<p style="margin:2px 0 0;font-size:14px">${details}</p>`
      const help = attrs.help ? `<p style="margin:3px 0 0;font-size:14px">${text(attrs.help)}</p>` : ''
      return `<li style="padding:8px 0;border-bottom:1px solid #dedee7"><strong>${label}</strong>${required}${metadata}${help}</li>`
    }).join('')
    return items ? `<ul role="list" style="list-style:none;margin:0;padding:0;overflow-wrap:anywhere">${items}</ul>` : ''
  }

  function formChoices(children) {
    return children.flatMap(({ token, children }) => {
      const attrs = token.meta?.attributes
      if (!attrs || attrs.get('disabled') === 'true') return []
      if (token.meta.name === 'optgroup') return formChoices(children)
      if (token.meta.name !== 'option') return []
      const label = attrs.get('label') ?? children
        .flatMap((child) => child.children)
        .filter((child) => child.token.type === 'inline')
        .map((child) => inlineLabel(child.token.children))
        .join(' ')
      return label ? [label] : []
    })
  }

  function mediaSources(children, name) {
    return children
      .filter(({ token }) => token.meta?.name === name)
      .map(({ token }) => ({ ...Object.fromEntries(token.meta.attributes), token }))
  }

  function media(node, attrs, label, nested) {
    const { token, children } = node
    const { name } = token.meta
    const wrap = nested
      ? (content) => (content ? `<p style="margin:0 0 8px">${content}</p>` : '')
      : paragraph
    const sources = mediaSources(children, 'source')
    const urls = [attrs.href, attrs.src, ...sources.map(({ src }) => src)]
    const link =
      urls.map((value) => resolveUrl(value, true)).find(Boolean) ||
      resolveUrl(webUrl, true)
    const title = label || text(name)
    if (!link)
      warn(token, 'Supply a public URL or set assetBase for relative paths.', 'email-url')
    const poster = name === 'video' && attrs.poster
      ? url(attrs.poster, token, true)
      : ''
    const captions = name === 'video'
      ? mediaSources(children, 'track')
          .filter(({ kind }) => !kind || ['captions', 'subtitles'].includes(kind))
          .map(({ src, label, srclang, token }) => {
            const href = url(src, token, true)
            const language = label || srclang
            return href && wrap(`<a href="${href}" style="color:${accent}">Captions${language ? ' (' + text(language) + ')' : ''}</a>`)
          })
          .filter(Boolean)
          .join('')
      : ''
    const description = [attrs.subtitle, attrs.description, attrs.caption]
      .filter(Boolean).map(text).join(' · ')
    const content = children.map(nested ? prose : block).join('')
    const action = link ? actionLink(link, text(mediaActions[name]), nested) : ''
    return (
      wrap(`<strong>${title}</strong>`) +
      (poster ? renderImage(poster, attrs.title || 'Video', link, nested) : '') +
      (nested ? wrap(action) : action) +
      wrap(description) +
      captions +
      content
    )
  }

  function accordion(content, nested) {
    return nested
      ? content
      : `<mj-accordion border="1px solid #dedee7" font-family="Arial, sans-serif" icon-width="16px" icon-height="16px">${content}</mj-accordion>`
  }

  function accordionPanel(title, content, expanded) {
    return expanded
      ? `<div style="border:1px solid #dedee7;margin:8px 0"><h3 style="margin:0;background:${tint};padding:10px;font-size:16px">${title}</h3><div style="padding:10px">${content}</div></div>`
      : `<mj-accordion-element>
          <mj-accordion-title background-color="${tint}" color="${ink}" font-size="16px" font-weight="bold">${title}</mj-accordion-title>
          <mj-accordion-text background-color="${panel}" color="${ink}" font-size="16px" line-height="160%">${content}</mj-accordion-text>
        </mj-accordion-element>`
  }

  function tabs(children, label, nested) {
    const heading = label ? '<p><strong>' + label + '</strong></p>' : ''
    const panels = []
    let result = nested ? heading : paragraph(heading)

    function flush() {
      if (!panels.length) return
      result += accordion(panels.join(''), nested)
      panels.length = 0
    }

    for (const child of children) {
      if (child.token.meta?.name !== 'tab') {
        flush()
        result += nested ? prose(child) : block(child)
        continue
      }
      const title = text(
        Object.fromEntries(child.token.meta.attributes).title || 'Tab',
      )
      const content = child.children.map(prose).join('')
      panels.push(accordionPanel(title, content, nested))
    }
    flush()
    return result
  }

  function milestone(children, title, date) {
    const dateLabel = date
      ? `<p style="margin:0 0 4px;font-size:12px;line-height:1.4;font-weight:bold;color:${accent}">${text(date)}</p>`
      : ''
    const details = children.map(prose).join('')
    const heading = title
      ? `<p style="margin:0;font-size:16px;line-height:1.35"><strong>${title}</strong></p>`
      : ''
    if (!dateLabel && !heading && !details) return ''
    return `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="table-layout:fixed">
      <tr><td bgcolor="${tint}" style="padding:12px 14px;border-radius:8px;word-wrap:break-word;overflow-wrap:anywhere">
        ${dateLabel}${heading}${details ? `<div style="padding-top:${dateLabel || heading ? 6 : 0}px">${details}</div>` : ''}
      </td></tr>
    </table>`
  }

  function timelineItem(card, previous, next) {
    const rail = `2px solid ${accent}`
    const connector = previous || next
      ? `<div style="height:14px;font-size:0;line-height:0;border-bottom:${rail}${next ? '' : ';border-left:' + rail}">&nbsp;</div>`
      : ''
    return `<li style="margin:0;padding:0">
      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="table-layout:fixed">
        <tr>
          <td width="12" valign="top" aria-hidden="true"${next ? ` style="border-left:${rail}"` : ''}>${connector}</td>
          <td width="10" valign="top" aria-hidden="true" style="padding-top:7px;font-size:13px;line-height:16px;color:${accent}">&#9679;</td>
          <td valign="top" style="padding:0 0 ${next ? 10 : 0}px 6px">${card}</td>
        </tr>
      </table>
    </li>`
  }

  function timeline(children, label, nested) {
    const wrap = nested ? (content) => content : paragraph
    const cards = []
    let result = wrap(label ? `<p style="margin:0;font-weight:bold">${label}</p>` : '')
    function flush() {
      if (cards.length === 0) return
      const items = cards.map((card, index) =>
        timelineItem(card, index > 0, index < cards.length - 1),
      )
      result += wrap(`<ol role="list"${label ? ` aria-label="${label}"` : ''} style="list-style:none;margin:0;padding:0">${items.join('')}</ol>`)
      cards.length = 0
    }
    for (const child of children) {
      if (child.token.meta?.name === 'milestone') {
        const attrs = Object.fromEntries(child.token.meta.attributes)
        const card = milestone(child.children, text(attrs.title || attrs.label), attrs.date)
        if (card) cards.push(card)
      } else {
        flush()
        result += nested ? prose(child) : block(child)
      }
    }
    flush()
    return result
  }

  function directive(node, nested = false) {
    const { token, children } = node
    const { name, attributes } = token.meta
    const attrs = Object.fromEntries(attributes)
    const label = text(
      attrs.title ||
        attrs.label ||
        (name === 'callout' ? attrs.type || 'Note' : ''),
    )
    const heading = label ? '<strong>' + label + '</strong>' : ''
    const wrap = nested ? (content) => content : paragraph
    const body = () => children.map(nested ? prose : block).join('')
    const description = attrs['email-description'] ?? attrs.description
    if (name === 'tabs') return tabs(children, label, nested)
    if (name === 'qrcode' || name === 'barcode') {
      const kind = name === 'qrcode' ? 'QR code' : 'Barcode'
      const title = label || kind
      const snapshot = options.images?.[token.meta.line] ?? attrs.src
      const source = snapshot && url(snapshot, token, true)
      const alignment = source ? 'text-align:center;' : ''
      const code = attrs.value
        ? `<p style="${alignment}margin:0;overflow-wrap:anywhere"><code>${text(attrs.value)}</code></p>`
        : ''
      const width = name === 'qrcode' ? 176 : 260
      const symbol = source ? renderImage(source, attrs.label || kind, '', nested, width) : ''
      return wrap(`<p style="${alignment}margin:0"><strong>${title}</strong></p>`) +
        (nested && symbol ? `<div style="text-align:center">${symbol}</div>` : symbol) +
        wrap(code) + body()
    }
    if (name === 'timeline') return timeline(children, label, nested)
    if (name === 'milestone') return wrap(milestone(children, label, attrs.date))
    if (name === 'disclosure') {
      const expanded = nested || attrs.open === 'true'
      const content = accordionPanel(
        label || 'Details',
        children.map(prose).join(''),
        expanded,
      )
      return expanded ? wrap(content) : accordion(content, false)
    }
    if (name === 'hero') {
      const eyebrow = attrs.eyebrow
        ? `<p style="margin:0 0 12px;color:${accent};font-size:12px;font-weight:bold;letter-spacing:1px">${text(attrs.eyebrow)}</p>`
        : ''
      const content = children.map(prose).join('')
      return wrap(
        `<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td bgcolor="${tint}" style="padding:24px;border:1px solid #dedee7;border-radius:12px">${eyebrow}${content}</td></tr></table>`,
      )
    }
    if (name === 'speaker-notes') {
      if (attrs.email !== 'true') return ''
      return wrap(
        `<div style="padding:12px;background-color:${tint}"><p style="margin:0 0 8px"><strong>Speaker notes</strong></p>${children.map(prose).join('')}</div>`,
      )
    }
    if (name === 'presentation') {
      const target = attrs.href || attrs.src || webUrl
      const link = target && url(target, token)
      return wrap(sectionTitle(label, description, 'h2')) +
        body() +
        (link ? actionLink(link, 'View presentation online', nested) : '')
    }
    if (name === 'slide')
      return wrap(sectionTitle(
        label,
        attrs.subtitle,
        'h3',
        ['cover', 'section'].includes(attrs.layout) || attrs.tone === 'contrast',
      )) + body()
    if (['dashboard-filter', 'source', 'track'].includes(name)) return ''
    if (Object.hasOwn(mediaActions, name))
      return media(node, attrs, label, nested)
    if (
      [
        'input',
        'textarea',
        'select',
        'fieldset',
        'option',
        'optgroup',
      ].includes(name)
    ) {
      if (attrs.type === 'hidden') return ''
      return wrap(label && '<p>' + label + '</p>') + body()
    }
    if (name === 'dashboard') {
      const previous = datasets
      datasets = dashboardDatasets(children)
      try {
        const link = webUrl && url(webUrl, token)
        const snapshot = Array.from(datasets.values()).some(Boolean)
          ? wrap('<p style="margin:0">Snapshot based on all available records.</p>')
          : ''
        return wrap(sectionTitle(label, description, 'h2')) +
          snapshot + body() +
          (link ? actionLink(link, 'Open interactive dashboard', nested) : '')
      } finally {
        datasets = previous
      }
    }
    if (name === 'panel')
      return wrap(sectionTitle(label, description, 'h3')) + body()
    if (name === 'email-summary') return ''
    if (name === 'demo') {
      const content = children.filter(({ token }) => !['fence', 'code_block'].includes(token.type))
      const summary = renderEmailSummary(content, nested)
      const target = attrs.href || (!summary && webUrl)
      const link = target && url(target, token, true)
      if (!summary && !target)
        warn(token, 'Add an email-summary block or a public demo URL for email.')
      return wrap(sectionTitle(label || 'Interactive demo', '', 'h2')) +
        summary +
        (link ? wrap(`<a href="${link}" style="color:${accent};font-size:14px">View demo online</a>`) : '')
    }
    if (name === 'form') {
      const link = attrs.href && url(attrs.href, token, true)
      const summaries = children.filter(({ token }) => token.meta?.name === 'email-summary')
      const content = summaries.length ? summaries : children.filter(
        ({ token }) => !formControls.has(token.meta?.name),
      )
      const summary = renderEmailSummary(content, nested)
      const fields = formFields(children)
      return wrap(sectionTitle(label || 'Form', '', 'h3')) +
        summary + wrap(fields) +
        (link ? wrap(`<a href="${link}" style="color:${accent};font-size:14px">Open ${label || 'form'} online</a>`) : '')
    }
    if (name === 'button') {
      const target = attrs.href || attrs.src
      const caption =
        label || text(children[0]?.children[0]?.token.content || 'View online')
      const link = url(target, token)
      const sizing = attrs.size === 'small'
        ? ' font-size="12px" inner-padding="8px 16px"'
        : attrs.size === 'large'
          ? ' font-size="18px" inner-padding="14px 24px"'
          : ''
      return link ? actionLink(link, caption, nested, sizing) : wrap(caption)
    }
    if (name === 'picture') {
      const alt = attrs.alt || attrs.title
      const sources = mediaSources(children, 'source')
        .filter(({ media }) => !media)
        .map(({ src }) => src)
      const source = [attrs.src, ...sources]
        .map((value) => resolveUrl(value, true)).find(Boolean)
      if (!source)
        warn(token, 'Supply a public fallback image or set assetBase for relative paths.', 'email-url')
      return (
        (source ? renderImage(source, alt, '', nested) : wrap(text(alt))) +
        wrap(text(attrs.caption)) +
        body()
      )
    }
    if (name === 'data-table') {
      try {
        const dataset = getDataset(attrs.dataset)
        const columns = attrs.columns
          ? attrs.columns.split(',').map((column) => column.trim())
          : dataset.columns
        for (const column of columns) requireColumn(dataset, column)
        const rows = dataset.rows.map((row) =>
          columns.map((column) => readCell(row, column)),
        )
        return (
          wrap(heading) +
          (rows.length && columns.length
            ? table(columns, rows, nested)
            : wrap('No records.')) +
          body()
        )
      } catch (error) {
        warn(token, error.message)
        return wrap(heading || 'Data table unavailable') + body()
      }
    }
    let displayValue = attrs.value
    if (name === 'kpi') {
      if (attrs.dataset) {
        try {
          const value = summarize(getDataset(attrs.dataset), attrs)
          displayValue = Number.isFinite(value)
            ? (attrs.prefix ?? '') + numberFormat.format(value) + (attrs.suffix ?? '')
            : '—'
        } catch (error) {
          warn(token, error.message)
          displayValue ??= '—'
        }
      }
      const details = [attrs.change, attrs.description].filter(Boolean).map(text).join(' · ')
      return wrap(
        `<div style="padding:12px 16px;background-color:${tint};border-left:4px solid ${accent}">
          <p style="margin:0;font-size:14px;font-weight:bold">${label}</p>
          <p style="margin:3px 0 0;font-size:26px;line-height:1.2;font-weight:bold">${text(displayValue)}</p>
          ${details ? `<p style="margin:6px 0 0">${details}</p>` : ''}
        </div>`,
      ) + body()
    } else if (name === 'progress' && attrs.value != null) {
      displayValue = `${attrs.value} / ${attrs.max ?? 100}`
    }
    const value = [
      displayValue,
      attrs.change,
      attrs.description,
      attrs.subtitle,
      attrs.caption,
      attrs.by,
      attrs.date,
    ]
      .filter(Boolean)
      .map(text)
      .join(' · ')
    const header = [heading, value].filter(Boolean).join(' ')
    if (['notice', 'callout', 'card'].includes(name)) {
      return wrap(
        `<div style="border-left:4px solid ${accent};background:${tint};padding:16px">${header}${children.map(prose).join('')}</div>`,
      )
    }
    return wrap(header) + body()
  }

  function block(node) {
    const { token, children } = node
    if (token.type === 'mde_directive_open') return directive(node)
    if (token.type === 'hr') return '<mj-divider />'
    if (token.type === 'paragraph_open') {
      const items = children[0]?.token.children ?? []
      if (items.length === 1 && items[0].type === 'image')
        return image(items[0].attrGet('src'), inlineLabel(items[0].children), token)
      if (
        items.length === 3 &&
        items[0].type === 'link_open' &&
        items[1].type === 'image'
      )
        return image(
          items[1].attrGet('src'),
          inlineLabel(items[1].children),
          token,
          items[0].attrGet('href'),
        )
    }
    if (token.type === 'table_open') {
      if (children[0]?.children[0]?.children.length > 4)
        warn(token, 'Wide table may overflow on mobile.', 'email-wide-table')
      return '<mj-table>' + children.map(prose).join('') + '</mj-table>'
    }
    if (token.type === 'fence') return fence(token, false)
    if (token.type.startsWith('math_block')) return math(token, false)
    return paragraph(prose(node))
  }

  if (env.frontMatterError) warn({}, env.frontMatterError, 'email-metadata')
  const body = blocks(tokens).map(block).filter(Boolean).join('\n        ')
  const flowStyles = hasHorizontalFlow
    ? `<mj-style>
      @media only screen and (min-width: 480px) {
        .mde-email-flow-row { display: flex !important; }
        .mde-email-flow-row > li { display: flex !important; flex: 1 1 0%; min-width: 0; position: relative; }
        .mde-email-flow-row > .mde-email-flow-next { margin-right: 26px !important; }
        .mde-email-flow-row .mde-email-flow-down { display: none !important; }
        .mde-email-flow-row .mde-email-flow-right {
          display: block !important; position: absolute; left: 100%; top: 50%; width: 26px;
          margin-top: -10px; font-size: 18px; line-height: 20px; text-align: center;
        }
      }
    </mj-style>`
    : ''
  const mjml = `<mjml>
  <mj-head>
    <mj-title>${text(title)}</mj-title>
    <mj-preview>${text(preview)}</mj-preview>
    ${flowStyles}
    <mj-attributes>
      <mj-all font-family="Arial, sans-serif" />
      <mj-text color="${ink}" font-size="16px" line-height="1.6" />
      <mj-table color="${ink}" font-size="14px" />
      <mj-button background-color="${accent}" color="${panel}" border-radius="6px" />
      <mj-divider border-color="#dedee7" border-width="1px" />
    </mj-attributes>
  </mj-head>
  <mj-body background-color="${background}" width="600px">
    <mj-section background-color="${panel}" padding="20px 0">
      <mj-column>
        ${body || '<mj-text></mj-text>'}
      </mj-column>
    </mj-section>
  </mj-body>
</mjml>`
  if (options.compile === false) return { mjml }
  const { default: compile } = await import('#email-compiler')
  const { html } = await compile(mjml, {
    validationLevel: 'strict',
    ignoreIncludes: true,
  })
  return { mjml, html }
}
