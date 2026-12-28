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
  anchorPrefix?: string
  theme?: 'light' | 'dark' | 'ocean'
  allowDemos?: boolean
  allowFormRequests?: boolean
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

export interface PluginContext {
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
      env: RenderEnvironment
      allowFormRequests: boolean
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
  validate(source: string): DirectiveDiagnostic[]
  render(source: string, target: Element, options?: RenderOptions): HTMLElement
}

export function createEngine(): MdeEngine
