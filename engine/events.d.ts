import type { RenderEnvironment } from './index.js'

export type MdeDemoAction =
  | { title: string; action: 'run' | 'restart' | 'stop' }
  | { title: string; action: 'view'; view: 'preview' | 'code' }
  | { title: string; action: 'resize'; width: string }

export interface MdeEventMap {
  'mde-render': CustomEvent<{ root: HTMLElement; env: RenderEnvironment }>
  'mde-error': CustomEvent<{ error: unknown }>
  'mde-task-change': CustomEvent<{
    title: string
    index: number
    line: number
    checked: boolean
  }>
  'mde-tab-change': CustomEvent<{
    index: number
    previousIndex: number
    title: string
    label: string
  }>
  'mde-table-filter': CustomEvent<{
    query: string
    visibleRows: number
    totalRows: number
  }>
  'mde-table-sort': CustomEvent<{
    column: number
    label: string
    direction: 'ascending' | 'descending'
  }>
  'mde-disclosure-toggle': CustomEvent<{ open: boolean; title: string }>
  'mde-copy': CustomEvent<{
    kind: 'code-block' | 'inline-code' | 'permalink'
    ok: boolean
  }>
  'mde-image-zoom': CustomEvent<{ open: boolean; src: string; alt: string }>
  'mde-diagram-zoom': CustomEvent<{ scale: number }>
  'mde-demo-action': CustomEvent<MdeDemoAction>
}

declare global {
  interface GlobalEventHandlersEventMap extends MdeEventMap {}
}
