import type { MdeEventMap } from './events.js'
import type {} from '../ui/events.js'

export interface MdeViewerEventMap extends Pick<
  MdeEventMap,
  'mde-render' | 'mde-error'
> {}

export declare class MdeViewer extends HTMLElement {
  markdown: string | null
  addEventListener<K extends keyof MdeViewerEventMap>(
    type: K,
    listener: (this: MdeViewer, event: MdeViewerEventMap[K]) => void,
    options?: boolean | AddEventListenerOptions,
  ): void
  addEventListener<K extends keyof HTMLElementEventMap>(
    type: K,
    listener: (this: MdeViewer, event: HTMLElementEventMap[K]) => void,
    options?: boolean | AddEventListenerOptions,
  ): void
  addEventListener(
    type: string,
    listener: EventListenerOrEventListenerObject | null,
    options?: boolean | AddEventListenerOptions,
  ): void
}

declare global {
  interface HTMLElementTagNameMap {
    'mde-viewer': MdeViewer
  }
}
