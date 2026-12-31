// Output plugins can recognize additional syntax for one parse only.
export const outputDirectives = Symbol('outputDirectives')

const openingPattern = /^(:{3,})[ \t]*([a-z][a-z0-9-]*)(?=[ \t{]|$)[ \t]*(.*)$/i
const inlineNamePattern = /^:([a-z][a-z0-9-]*)\[/i
const inlinePattern = /^:([a-z][a-z0-9-]*)\[((?:\\[^\n]|[^\\\[\]\n])*)\]/i
const attributeBlockPattern = /^\{(?:"[^"\n]*"|'[^'\n]*'|[^{}"'\n])*\}/

export const builtInBlockDirectives = new Map([
  [
    'callout',
    {
      tag: 'mde-callout',
      attributes: {
        type: {
          values: ['note', 'tip', 'info', 'warning', 'caution', 'important'],
        },
        title: {},
      },
    },
  ],
  ['tabs', { tag: 'mde-tabs', attributes: { label: {} } }],
  ['tab', { tag: 'mde-tab', attributes: { title: { required: true } } }],
  ['steps', { tag: 'mde-steps', attributes: { label: {} } }],
  ['step', { tag: 'mde-step', attributes: { title: { required: true } } }],
  ['demo', { tag: 'mde-demo', attributes: { title: {}, href: {} } }],
  ['email-summary', { tag: 'mde-email-summary', attributes: {} }],
  [
    'button',
    {
      tag: 'mde-button',
      attributes: {
        title: {},
        href: { required: true },
        size: { values: ['small', 'medium', 'large'] },
      },
    },
  ],
])

function report(env, name, code, line, message) {
  const diagnostics = (env.diagnostics ??= [])
  diagnostics.push({ directive: name, code, line, message })
}

function sourceLine({ firstLine, lineOffsets }, position) {
  let low = 0
  let high = lineOffsets.length
  while (high - low > 1) {
    const middle = Math.floor((low + high) / 2)
    if (lineOffsets[middle] <= position) low = middle
    else high = middle
  }
  return firstLine + low
}

function readAttributes(source, onDuplicate) {
  const attributes = new Map()
  if (!source) return attributes
  if (attributeBlockPattern.exec(source)?.[0] !== source) return null

  const content = source.slice(1, -1).trim()
  const pattern =
    /([a-z][a-z0-9-]*)=(?:"([^"\n]*)"|'([^'\n]*)'|([^\s"'{}]+))(?:[ \t]+|$)/gy
  while (pattern.lastIndex < content.length) {
    const match = pattern.exec(content)
    if (!match) return null
    const [, key, doubleQuoted, singleQuoted, bare] = match
    if (attributes.has(key)) onDuplicate?.(key)
    else attributes.set(key, doubleQuoted ?? singleQuoted ?? bare)
  }
  return attributes
}

function parseAttributes(source, { env, name, line, schema }) {
  const attributes = readAttributes(source, (key) =>
    report(env, name, 'duplicate-option', line, `Use “${key}” only once.`),
  )
  if (!attributes) {
    report(
      env,
      name,
      'invalid-options',
      line,
      'Write options as {key=value title="Multiple words"}.',
    )
    return null
  }

  if (!schema) return attributes
  for (const [key, value] of attributes) {
    if (!Object.hasOwn(schema, key)) {
      report(
        env,
        name,
        'unknown-option',
        line,
        `Remove “${key}”. Supported options: ${Object.keys(schema).join(', ') || 'none'}.`,
      )
      attributes.delete(key)
    } else if (schema[key].values && !schema[key].values.includes(value)) {
      report(
        env,
        name,
        'invalid-value',
        line,
        `Set “${key}” to one of: ${schema[key].values.join(', ')}.`,
      )
      attributes.delete(key)
    }
  }
  for (const [key, option] of Object.entries(schema)) {
    if (option.required && !attributes.get(key)?.trim())
      report(
        env,
        name,
        'required-option',
        line,
        `Add a nonempty “${key}” option.`,
      )
  }
  return attributes
}

function readLine(state, line) {
  return state.src.slice(
    state.bMarks[line] + state.tShift[line],
    state.eMarks[line],
  )
}

function findClosingLine(state, startLine, endLine, marker, blockDirectives) {
  let fence
  const stack = [marker.length]
  const outputBlocks = state.env[outputDirectives]?.block
  for (let line = startLine + 1; line < endLine; line++) {
    const text = readLine(state, line)
    if (text && state.sCount[line] < state.blkIndent)
      return { line, closed: false }
    if (state.sCount[line] - state.blkIndent >= 4) continue
    if (fence) {
      const closing = text.match(/^(`+|~+)[ \t]*$/)?.[1]
      if (closing?.[0] === fence[0] && closing.length >= fence.length)
        fence = undefined
      continue
    }
    const opening = text.match(/^(`{3,}|~{3,})(.*)$/)
    if (opening && (opening[1][0] === '~' || !opening[2].includes('`'))) {
      fence = opening[1]
      continue
    }
    const nested = text.trimEnd().match(openingPattern)
    if (
      nested &&
      (blockDirectives.has(nested[2]) || outputBlocks?.has(nested[2])) &&
      readAttributes(nested[3])
    ) {
      stack.push(nested[1].length)
      continue
    }
    const closing = text.match(/^(:{3,})[ \t]*$/)
    if (closing) {
      const length = closing[1].length
      // An equal marker closes the innermost block. Longer ancestor markers
      // also bound unclosed children, which report their own diagnostics.
      while (stack.length > 1 && length > stack.at(-1)) stack.pop()
      if (length >= stack.at(-1)) {
        stack.pop()
        if (stack.length === 0) return { line, closed: true }
      }
    }
  }
  return { line: endLine, closed: false }
}

export function installDirectives(
  markdown,
  { blockDirectives, inlineDirectives },
) {
  const { escapeHtml } = markdown.utils
  const inlineLines = new WeakMap()
  const renderOpening = ({ tag, meta }) =>
    '<' +
    tag +
    ` data-mde-source-line="${meta.line}"` +
    Array.from(
      meta.attributes,
      ([key, value]) => ` data-${key}="${escapeHtml(value)}"`,
    ).join('') +
    '>'

  // Inline rules receive a substring without its document line number.
  markdown.core.ruler.at('inline', (state) => {
    if (state.env.references)
      state.env.referenceBudget = Math.max(100000, state.src.length)
    try {
      const tokens = state.tokens.slice()
      for (const [index, token] of tokens.entries()) {
        if (token.type !== 'inline') continue
        const firstLine = (token.map?.[0] ?? 0) + 1
        const lines = token.content.split('\n')
        const lineOffsets = [0]
        for (let i = 0; i < lines.length - 1; i++)
          lineOffsets.push(lineOffsets[i] + lines[i].length + 1)
        inlineLines.set(state.env, { firstLine, lineOffsets })
        if (tokens[index - 1]?.type === 'paragraph_open') {
          for (const [offset, text] of lines.entries()) {
            const name = text.trim().match(openingPattern)?.[2]
            if (
              name &&
              !blockDirectives.has(name) &&
              !state.env[outputDirectives]?.block.has(name)
            )
              report(
                state.env,
                name,
                'unknown-directive',
                firstLine + offset,
                `Register “${name}” as a block directive or check its spelling.`,
              )
          }
        }
        state.md.inline.parse(
          token.content,
          state.md,
          state.env,
          token.children,
        )
      }
    } finally {
      inlineLines.delete(state.env)
    }
  })

  markdown.block.ruler.before(
    'fence',
    'mde_block_directive',
    (state, startLine, endLine, silent) => {
      if (state.sCount[startLine] - state.blkIndent >= 4) return false
      const match = readLine(state, startLine).trimEnd().match(openingPattern)
      if (!match) return false
      const [, marker, name, source] = match
      const definition =
        blockDirectives.get(name) ??
        state.env[outputDirectives]?.block.get(name)
      const line = startLine + 1
      if (!definition) return false
      if (silent) return true

      const attributes = parseAttributes(source, {
        env: state.env,
        name,
        line,
        schema: definition.attributes,
      })
      if (!attributes) return false
      const closing = findClosingLine(
        state,
        startLine,
        endLine,
        marker,
        blockDirectives,
      )
      if (!closing.closed)
        report(
          state.env,
          name,
          'unclosed-block',
          line,
          `Close “${name}” with ${marker} on its own line. Use more colons on the outer block when nesting.`,
        )

      const open = state.push('mde_directive_open', definition.tag, 1)
      open.block = true
      open.map = [startLine, closing.line]
      open.meta = { name, attributes, line }
      const oldParent = state.parentType
      const oldLineMax = state.lineMax
      state.parentType = 'container'
      state.lineMax = closing.line
      try {
        if (name !== 'email-summary' || state.env[outputDirectives]?.block.has(name))
          state.md.block.tokenize(state, startLine + 1, closing.line)
      } finally {
        state.parentType = oldParent
        state.lineMax = oldLineMax
      }
      state.push('mde_directive_close', definition.tag, -1).block = true
      state.line = closing.line + Number(closing.closed)
      return true
    },
    { alt: ['paragraph', 'reference', 'blockquote', 'list'] },
  )

  markdown.renderer.rules.mde_directive_open = (tokens, index) =>
    tokens[index].tag === 'mde-email-summary' ? '' : renderOpening(tokens[index]) + '\n'
  markdown.renderer.rules.mde_directive_close = (tokens, index) =>
    tokens[index].tag === 'mde-email-summary' ? '' : `</${tokens[index].tag}>\n`

  markdown.inline.ruler.before(
    'emphasis',
    'mde_inline_directive',
    (state, silent) => {
      if (
        state.src[state.pos] !== ':' ||
        state.linkLevel ||
        /[\p{L}\p{N}_]/u.test(state.src[state.pos - 1] ?? '')
      )
        return false
      const input = state.src.slice(state.pos, state.posMax)
      const name = input.match(inlineNamePattern)?.[1]
      if (!name) return false
      const definition =
        inlineDirectives.get(name) ??
        state.env[outputDirectives]?.inline.get(name)
      const context = inlineLines.get(state.env)
      const line = context ? sourceLine(context, state.pos) : 1
      if (!definition) {
        if (!silent)
          report(
            state.env,
            name,
            'unknown-directive',
            line,
            `Register “${name}” as an inline directive or check its spelling.`,
          )
        return false
      }
      const match = input.match(inlinePattern)
      if (!match) {
        if (!silent)
          report(
            state.env,
            name,
            'invalid-inline',
            line,
            'Write inline content as :name[text]. Escape literal square brackets with a backslash.',
          )
        return false
      }
      const content = match[2]

      let length = match[0].length
      const source =
        input[length] === '{'
          ? input.slice(length).match(attributeBlockPattern)?.[0]
          : ''
      if (silent) {
        if (source === undefined) return false
        state.pos += length + source.length
        return true
      }
      const attributes = parseAttributes(source ?? '{', {
        env: state.env,
        name,
        line,
        schema: definition.attributes,
      })
      if (!attributes) return false
      length += source.length
      const token = state.push('mde_inline_directive', definition.tag, 0)
      token.meta = { name, attributes, line }
      token.children = []
      state.md.inline.parse(content, state.md, state.env, token.children)
      state.pos += length
      return true
    },
  )
  markdown.renderer.rules.mde_inline_directive = (
    tokens,
    index,
    options,
    env,
    renderer,
  ) => {
    const token = tokens[index]
    return (
      renderOpening(token) +
      renderer.renderInline(token.children, options, env) +
      `</${token.tag}>`
    )
  }

  markdown.core.ruler.after(
    'inline',
    'mde_directive_structure',
    ({ tokens, env }) => {
      const blocks = []
      const requiredParents = {
        tab: ['tabs'],
        step: ['steps'],
        'email-summary': ['demo', 'form'],
      }
      const requiredChild = { tabs: 'tab', steps: 'step' }
      for (const token of tokens) {
        const parent = blocks.at(-1)
        if (
          parent &&
          token.nesting !== -1 &&
          token.type !== 'inline' &&
          token.level === parent.level + 1
        )
          parent.children.push(token)
        if (token.type === 'mde_directive_open') {
          const { name } = token.meta
          const line = token.map[0] + 1
          if (
            Object.hasOwn(requiredParents, name) &&
            (!requiredParents[name].includes(parent?.name) ||
              token.level !== parent.level + 1)
          )
            report(
              env,
              name,
              'invalid-parent',
              line,
              `Place “${name}” directly inside ${requiredParents[name].map((item) => `“${item}”`).join(' or ')}.`,
            )
          blocks.push({ name, line, level: token.level, children: [] })
        } else if (token.type === 'mde_directive_close') {
          const { name, line, children } = blocks.pop()
          if (
            Object.hasOwn(requiredChild, name) &&
            (!children.length ||
              children.some(
                (child) => child.meta?.name !== requiredChild[name],
              ))
          )
            report(
              env,
              name,
              'invalid-children',
              line,
              `Put one or more “${requiredChild[name]}” blocks directly inside “${name}”.`,
            )
          if (name === 'demo') {
            const codeBlocks = children.filter(
              (child) => child.type === 'fence' || child.type === 'code_block',
            )
            if (
              codeBlocks.length !== 1 ||
              !/^(html|js|javascript)(?:[\s{]|$)/i.test(
                codeBlocks[0].info.trim(),
              )
            )
              report(
                env,
                name,
                'invalid-demo',
                line,
                'Add exactly one direct code fence with language html, js, or javascript.',
              )
          }
        }
      }
    },
  )
}
