import type MarkdownIt = require('markdown-it')
export type { MdeEventMap, MdeDemoAction } from './events.js'

export interface RenderEnvironment extends Record<string, unknown> {
  frontMatter?: Record<string, unknown>
  frontMatterError?: string
  diagnostics?: DirectiveDiagnostic[]
}

export interface DirectiveDiagnostic {
  directive: string
  line: number
  code:
    | 'unknown-directive'
    | 'invalid-options'
    | 'invalid-inline'
    | 'duplicate-option'
    | 'unknown-option'
    | 'invalid-value'
    | 'required-option'
    | 'unclosed-block'
    | 'invalid-parent'
    | 'invalid-children'
    | 'invalid-demo'
    | 'unsupported-component'
    | 'email-url'
    | 'email-metadata'
    | 'email-math'
    | 'email-wide-table'
  message: string
}

export interface DirectiveOptions {
  attributes?: Readonly<
    Record<
      string,
      {
        required?: boolean
        values?: readonly string[]
      }
    >
  >
}

export interface RenderOptions {
  renderer?: string
  anchorPrefix?: string
  theme?: 'light' | 'dark' | 'ocean'
  allowDemos?: boolean
  allowFormRequests?: boolean
  allowDatasetRequests?: boolean
  datasetFetch?: typeof fetch
  assetBase?: string | URL
  taskStorageKey?: string
  dropCap?: boolean
  dividerVariant?: 'solid' | 'dashed' | 'gradient'
  dividerLabel?: string
  bulletStyle?: string
  env?: RenderEnvironment
}

export type ComponentOverride =
  | string
  | ((
      component: HTMLElement,
      context: { env: RenderEnvironment },
    ) => HTMLElement | undefined | void)

export interface ComponentRenderContext {
  type: string
  attributes: Readonly<Record<string, string>>
  content: DocumentFragment
  document: Document
  env: RenderEnvironment & { diagnostics: DirectiveDiagnostic[] }
  line: number
  fence: boolean
  signal: AbortSignal
  beforeMount(callback: (root: HTMLElement) => void): void
}

export type ComponentRenderer = (
  context: ComponentRenderContext,
) => Element | DocumentFragment

export interface OutputOptions {
  renderer: string
  env?: RenderEnvironment
  [key: string]: unknown
}

export interface OutputContext {
  options: Record<string, unknown>
  env: RenderEnvironment & { diagnostics: DirectiveDiagnostic[] }
  markdown: MarkdownIt
  parse(): ReturnType<MarkdownIt['parse']>
}

export interface PluginContext {
  registerOutputRenderer(renderer: {
    name: string
    render(context: OutputContext): object | Promise<object>
  }): void
  registerRenderer(renderer: {
    name: string
    render: ComponentRenderer
    componentFallback?: string
  }): void
  registerComponentRenderer(
    renderer: string,
    type: string,
    handler: ComponentRenderer,
    options?: { fallback?: boolean },
  ): void
  markdown: MarkdownIt
  registerFence(language: string, tagName: string): void
  registerBlockDirective(
    name: string,
    tagName: string,
    options?: DirectiveOptions,
  ): void
  registerInlineDirective(
    name: string,
    tagName: string,
    options?: DirectiveOptions,
  ): void
  afterRender(
    callback: (context: {
      root: HTMLElement
      renderer: string
      env: RenderEnvironment
      allowFormRequests: boolean
      allowDatasetRequests: boolean
      datasetFetch?: typeof fetch
      signal: AbortSignal
      assetBase?: string | URL
    }) => void,
  ): void
  enableFrontMatter(): void
  overrideComponent(tagName: string, replacement: ComponentOverride): void
}

export interface MdePlugin<Options = void> {
  name: string
  setup(context: PluginContext, options: Options): void
}

export interface MdeEngine {
  use(plugin: MdePlugin): this
  use<Options>(plugin: MdePlugin<Options>, options: Options): this
  renderTo(
    source: string,
    options: OutputOptions,
  ): Promise<Record<string, unknown> & { diagnostics: DirectiveDiagnostic[] }>
  unmount(target: Element): void
  validate(source: string): DirectiveDiagnostic[]
  render(source: string, target: Element, options?: RenderOptions): HTMLElement
}

export function createEngine(): MdeEngine
