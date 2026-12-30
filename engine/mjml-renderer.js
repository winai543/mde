import { outputDirectives } from './directives.js'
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
    gallery source track embed file`),
  inline: definitions('badge tag kbd samp spoiler alert confirm prompt'),
}

export const mjmlRenderer = {
  name: 'mde-renderer-mjml',
  setup({ registerOutputRenderer, enableFrontMatter }) {
    enableFrontMatter()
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

async function renderEmail({ markdown, parse, env, options }) {
  env[outputDirectives] = emailDirectives
  let tokens
  try {
    tokens = parse()
  } finally {
    delete env[outputDirectives]
  }
  const { escapeHtml: escape } = markdown.utils
  const metadata = env.frontMatter ?? {}
  const text = (value) => escape(String(value ?? ''))
  const firstHeading = tokens.findIndex(
    (token) => token.type === 'heading_open',
  )
  const title =
    options.title ??
    metadata.title ??
    (firstHeading >= 0 ? tokens[firstHeading + 1].content : 'Newsletter')
  const preview = options.preview ?? metadata.preview ?? ''
  const base = options.assetBase ?? metadata.assetBase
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
  let datasets = new Map()

  function dashboardDatasets(children) {
    const result = new Map()
    function collect(nodes) {
      for (const { token, children } of nodes) {
        if (['dashboard', 'speaker-notes', 'demo'].includes(token.meta?.name))
          continue
        if (token.type === 'fence' && /^dataset\s/i.test(token.info.trim())) {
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

  function url(value, token, image = false) {
    try {
      const parsed = new URL(String(value || '').trim(), base || undefined)
      if (
        typeof value === 'string' &&
        value.trim() &&
        (['https:', 'http:'].includes(parsed.protocol) ||
          (!image && ['mailto:', 'tel:'].includes(parsed.protocol)))
      )
        return text(parsed.href)
    } catch {
      // Missing base or invalid destination. Preserve the visible label.
    }
    warn(
      token,
      'Supply a public URL or set assetBase for relative paths.',
      'email-url',
    )
    return ''
  }

  function inline(items, parent) {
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
            return src
              ? `<img src="${src}" alt="${content}" style="max-width:100%;height:auto" />`
              : content
          }
          case 'softbreak':
            return ' '
          case 'hardbreak':
            return '<br />'
          case 'code_inline':
            return `<code style="background:${tint};padding:2px 4px">${content}</code>`
          case 'footnote_ref':
            return `<sup>[${token.meta.id + 1}]</sup>`
          case 'mde_inline_directive': {
            const label = inline(token.children, parent)
            const name = token.meta.name
            if (name === 'kbd' || name === 'samp')
              return `<${name}>${label}</${name}>`
            if (name === 'badge' || name === 'tag')
              return `<span style="color:${accent};background:${tint};padding:2px 6px">${label}</span>`
            warn(token, 'Shown as plain text in email.')
            const attrs = Object.fromEntries(token.meta.attributes)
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

  function table(columns, rows, token, nested, title = '') {
    if (columns.length > 4)
      warn(token, 'Wide table may overflow on mobile.', 'email-wide-table')
    const style =
      'padding:8px;border-bottom:1px solid #dedee7;text-align:left;overflow-wrap:anywhere'
    const head = columns
      .map((column) => `<th scope="col" style="${style}">${text(column)}</th>`)
      .join('')
    const body = rows
      .map(
        (row) =>
          '<tr>' +
          row
            .map((value) => {
              const display =
                Number.isFinite(value) && !Number.isInteger(value)
                  ? numberFormat.format(value)
                  : value
              return `<td style="${style}">${text(display)}</td>`
            })
            .join('') +
          '</tr>',
      )
      .join('')
    const content = `<thead><tr>${head}</tr></thead><tbody>${body}</tbody>`
    const caption = title && '<strong>' + text(title) + '</strong>'
    return nested
      ? caption +
          `<table width="100%" style="border-collapse:collapse;font-size:14px">${content}</table>`
      : paragraph(caption) + '<mj-table>' + content + '</mj-table>'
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
        token,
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
    return table(columns, rows, token, nested, title)
  }

  function fence(token, nested) {
    const language = token.info.trim().split(/[\s{]/)[0].toLowerCase()
    const wrap = nested ? (content) => content : paragraph
    if (language === 'dataset') {
      if (!apiDatasetFence.test(token.info.trim()))
        warn(token, 'Dataset omitted from the email.')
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
      if (language === 'flow') {
        const steps = token.content
          .split(/->|→/u)
          .map((step) => step.trim())
          .filter(Boolean)
        return wrap(
          '<ol>' +
            steps.map((step) => '<li>' + text(step) + '</li>').join('') +
            '</ol>',
        )
      }
      if (language === 'chart') {
        try {
          return chartSummary(token, nested)
        } catch (error) {
          warn(token, error.message)
        }
      }
      warn(token, 'Supply a static image or webUrl for this diagram.')
      const href = options.webUrl || metadata.webUrl
      const link = href && url(href, token)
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

  function prose(node) {
    const { token, children } = node
    const body = () => children.map(prose).join('')
    if (token.type === 'inline') return inline(token.children, token)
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
        'h1',
        'h2',
        'h3',
        'h4',
        'h5',
        'h6',
      ].includes(token.tag)
    ) {
      const style = /^h\d$/.test(token.tag)
        ? ' style="margin:0;line-height:1.25"'
        : token.tag === 'p'
          ? ' style="margin:0"'
          : ''
      const start =
        token.tag === 'ol' && token.attrGet('start')
          ? ' start="' + text(token.attrGet('start')) + '"'
          : ''
      return `<${token.tag}${style}${start}>${body()}</${token.tag}>`
    }
    if (token.type === 'mde_directive_open') return directive(node, true)
    return body() || text(token.content)
  }

  function paragraph(content) {
    return content ? '<mj-text>' + content + '</mj-text>' : ''
  }

  function image(src, alt, token, href, nested = false, fallback = true) {
    const source = url(src, token, true)
    if (!source)
      return fallback ? (nested ? text(alt) : paragraph(text(alt))) : ''
    const link = href && url(href, token)
    if (nested) {
      const img = `<img src="${source}" alt="${text(alt)}" style="max-width:100%;height:auto" />`
      return link ? `<a href="${link}">${img}</a>` : img
    }
    return `<mj-image src="${source}" alt="${text(alt)}"${link ? ' href="' + link + '"' : ''} />`
  }

  function tabs(children, label, nested) {
    const heading = label ? '<p><strong>' + label + '</strong></p>' : ''
    const panels = []
    let result = nested ? heading : paragraph(heading)

    function flush() {
      if (!panels.length) return
      const content = panels.join('')
      result += nested
        ? content
        : `<mj-accordion border="1px solid #dedee7" font-family="Arial, sans-serif" icon-width="16px" icon-height="16px">${content}</mj-accordion>`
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
      panels.push(
        nested
          ? `<div style="border:1px solid #dedee7;margin:8px 0"><h3 style="margin:0;background:${tint};padding:10px;font-size:16px">${title}</h3><div style="padding:10px">${content}</div></div>`
          : `<mj-accordion-element>
          <mj-accordion-title background-color="${tint}" color="${ink}" font-size="16px" font-weight="bold">${title}</mj-accordion-title>
          <mj-accordion-text background-color="${panel}" color="${ink}" font-size="16px" line-height="160%">${content}</mj-accordion-text>
        </mj-accordion-element>`,
      )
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
    if (name === 'tabs') return tabs(children, label, nested)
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
      warn(token, 'Speaker notes omitted from the email.')
      return ''
    }
    if (['dashboard-filter', 'source', 'track'].includes(name)) return ''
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
      warn(token, 'Dashboard shows a static snapshot of all records.')
      try {
        return wrap(heading) + wrap(text(attrs.description)) + body()
      } finally {
        datasets = previous
      }
    }
    if (
      name === 'button' ||
      [
        'form',
        'demo',
        'video',
        'audio',
        'file',
        'embed',
        'presentation',
      ].includes(name)
    ) {
      if (name !== 'button')
        warn(token, 'Email uses a link or static summary for this component.')
      const childSource = children.find(
        ({ token }) => token.meta?.name === 'source',
      )
      const target =
        attrs.href ||
        attrs.src ||
        (childSource &&
          Object.fromEntries(childSource.token.meta.attributes).src) ||
        (name !== 'button' && (options.webUrl || metadata.webUrl))
      const caption =
        label || text(children[0]?.children[0]?.token.content || 'View online')
      const link = (target || name === 'button') && url(target, token)
      const sizing = name === 'button' && attrs.size === 'small'
        ? ' font-size="12px" inner-padding="8px 16px"'
        : name === 'button' && attrs.size === 'large'
          ? ' font-size="18px" inner-padding="14px 24px"'
          : ''
      const action = link
        ? nested
          ? `<a href="${link}">${caption}</a>`
          : `<mj-button href="${link}"${sizing}>${caption}</mj-button>`
        : wrap(name === 'button' ? caption : heading || text(name))
      if (name === 'button' || name === 'demo') return action
      const poster =
        name === 'video' && attrs.poster
          ? image(attrs.poster, attrs.title || 'Video', token, target, nested)
          : ''
      const description = [attrs.subtitle, attrs.description, attrs.caption]
        .filter(Boolean)
        .map(text)
        .join(' · ')
      return poster + action + wrap(description) + body()
    }
    if (name === 'picture') {
      const alt = attrs.alt || attrs.title
      return (
        image(attrs.src, alt, token, undefined, nested) +
        wrap(text(attrs.caption)) +
        body()
      )
    }
    if (name === 'disclosure') warn(token, 'Converted to static email content.')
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
          (rows.length
            ? table(columns, rows, token, nested)
            : wrap('No records.')) +
          body()
        )
      } catch (error) {
        warn(token, error.message)
        return wrap(heading || 'Data table unavailable') + body()
      }
    }
    let displayValue = attrs.value
    if (name === 'kpi' && attrs.dataset) {
      try {
        const value = summarize(getDataset(attrs.dataset), attrs)
        displayValue = Number.isFinite(value)
          ? (attrs.prefix ?? '') +
            numberFormat.format(value) +
            (attrs.suffix ?? '')
          : '—'
      } catch (error) {
        warn(token, error.message)
      }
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
        return image(items[0].attrGet('src'), items[0].content, token)
      if (
        items.length === 3 &&
        items[0].type === 'link_open' &&
        items[1].type === 'image'
      )
        return image(
          items[1].attrGet('src'),
          items[1].content,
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
    return paragraph(prose(node))
  }

  if (env.frontMatterError) warn({}, env.frontMatterError, 'email-metadata')
  const body = blocks(tokens).map(block).filter(Boolean).join('\n        ')
  const mjml = `<mjml>
  <mj-head>
    <mj-title>${text(title)}</mj-title>
    <mj-preview>${text(preview)}</mj-preview>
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
