import { isMap, parseDocument } from 'yaml'

export function installFrontMatter(markdown) {
  markdown.core.ruler.before('block', 'mde_front_matter', (state) => {
    if (state.inlineMode) return
    delete state.env.frontMatter
    delete state.env.frontMatterError
    const headerMatch = /^---[ \t]*\n([\s\S]*?)^---[ \t]*(?=\n|$)/m.exec(
      state.src,
    )
    if (!headerMatch || headerMatch.index !== 0) return

    try {
      const yamlDocument = parseDocument(headerMatch[1])
      const problem = yamlDocument.errors[0] || yamlDocument.warnings[0]
      if (problem) throw problem
      if (yamlDocument.contents !== null && !isMap(yamlDocument.contents))
        throw new Error('Front matter must contain a YAML mapping')
      state.env.frontMatter = yamlDocument.toJS({ maxAliasCount: 0 }) ?? {}
      // Retain source line numbers for editor integrations such as task lists.
      state.src =
        headerMatch[0].replace(/[^\n]/g, '') +
        state.src.slice(headerMatch[0].length)
    } catch (error) {
      state.env.frontMatterError = error.message
    }
  })
}
