import { parseDocument } from 'htmlparser2'
import katex from 'katex'

const mathGroups = new Set(['span', 'math', 'semantics', 'mrow', 'mstyle'])
const limitsOperators = /^[∑∏∐⋂⋃∫∬∭∮]$/u
const spacedOperators = /^[=+−×÷±∓≤≥≠<>≈→∈]$/u

export function emailMath(source, displayMode, escape) {
  let requiresTrust = false
  const markup = katex.renderToString(source, {
    output: 'mathml',
    displayMode,
    maxExpand: 256,
    trust: () => {
      requiresTrust = true
      return false
    },
  })
  if (requiresTrust) throw new Error('Equation requires trusted HTML or URLs')

  const render = (node) => {
    if (node.type === 'text') return escape(node.data)
    const { name, children, attribs } = node
    if (name === 'annotation') return ''
    const parts = children.map(render)
    const contents = parts.join('')
    if (mathGroups.has(name) || ['mn', 'mtext'].includes(name)) return contents
    if (name === 'mi')
      return attribs.mathvariant !== 'normal' && children[0]?.data?.length === 1
        ? `<i>${contents}</i>`
        : contents
    if (name === 'mo')
      return spacedOperators.test(children[0]?.data)
        ? ` ${contents} `
        : contents
    if (name === 'mspace') return ' '
    const [base, first, second] = parts
    switch (name) {
      case 'msub': return `${base}<sub>${first}</sub>`
      case 'msup': return `${base}<sup>${first}</sup>`
      case 'msubsup': return `${base}<sub>${first}</sub><sup>${second}</sup>`
      case 'munder':
      case 'mover':
      case 'munderover':
        if (limitsOperators.test(base)) {
          if (name === 'munder') return `${base}<sub>${first}</sub>`
          if (name === 'mover') return `${base}<sup>${first}</sup>`
          return `${base}<sub>${first}</sub><sup>${second}</sup>`
        }
        break
      case 'mfrac':
        if (!Object.hasOwn(attribs, 'linethickness'))
          return `<sup>${base}</sup>⁄<sub>${first}</sub>`
        break
      case 'msqrt': return `√(${contents})`
      case 'mroot': return `<sup>${first}</sup>√(${base})`
    }
    throw new Error(`Unsupported MathML element: ${name}`)
  }
  return parseDocument(markup, { xmlMode: true }).children.map(render).join('')
}
