import type {
  MdePlugin,
  DirectiveDiagnostic,
  RenderEnvironment,
  RenderOptions,
} from './index.js'

export interface MjmlOptions {
  renderer: 'mjml'
  compile?: boolean
  env?: RenderEnvironment
  theme?: RenderOptions['theme']
  title?: string
  preview?: string
  assetBase?: string | URL
  defaultAssetBase?: string | URL
  webUrl?: string
  images?: Record<number, string>
}

export interface MjmlResult {
  mjml: string
  html?: string
  diagnostics: DirectiveDiagnostic[]
}

declare module './index.js' {
  interface MdeEngine {
    renderTo(
      source: string,
      options: MjmlOptions & { compile?: true },
    ): Promise<MjmlResult & { html: string }>
    renderTo(source: string, options: MjmlOptions): Promise<MjmlResult>
  }
}

export const mjmlRenderer: MdePlugin
