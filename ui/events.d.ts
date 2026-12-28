export interface MdeDatasetSelection {
  dataset: string
  field: string
  value: string
}

export interface MdeDashboardChange {
  action: 'filter' | 'drill' | 'clear-selection' | 'reset'
  filters: MdeDatasetSelection[]
  selection: MdeDatasetSelection | null
  datasets: { dataset: string; visibleRows: number; totalRows: number }[]
}

export interface MdeFormSubmit {
  formId: string
  data: FormData
  submitter: { name: string; value: string } | null
}

export interface MdeFormInvalid {
  formId: string
  errors: { name: string; message: string }[]
}

export interface MdeFormSuccess {
  formId: string
  response: Response | null
}

export interface MdeFormError extends MdeFormInvalid {
  reason: 'disabled' | 'configuration' | 'http' | 'network' | 'timeout' | 'canceled'
  message: string
  response: Response | null
}

export type MdeDialogClose =
  | { kind: 'alert'; result: undefined }
  | { kind: 'confirm'; result: boolean }
  | { kind: 'prompt'; result: string | null }

export type MdeMediaAction = { id: string; src: string } & (
  | { kind: 'audio' | 'video'; action: 'ready' | 'play' | 'pause' | 'ended' | 'error'; currentTime: number }
  | { kind: 'picture'; action: 'ready' | 'error' }
  | { kind: 'embed'; action: 'load' | 'unload' }
)

export interface MdeGalleryChange {
  id: string
  index: number
  previousIndex: number
  total: number
  label: string
}

export interface MdeUIEventMap {
  'mde-form-submit': CustomEvent<MdeFormSubmit>
  'mde-form-invalid': CustomEvent<MdeFormInvalid>
  'mde-form-success': CustomEvent<MdeFormSuccess>
  'mde-form-error': CustomEvent<MdeFormError>
  'mde-form-reset': CustomEvent<{ formId: string }>
  'mde-form-button': CustomEvent<{ formId: string; name: string; value: string }>
  'mde-dialog-close': CustomEvent<MdeDialogClose>
  'mde-media-action': CustomEvent<MdeMediaAction>
  'mde-gallery-change': CustomEvent<MdeGalleryChange>
  'mde-spoiler-toggle': CustomEvent<{ revealed: boolean; label: string }>
  'mde-dashboard-change': CustomEvent<MdeDashboardChange>
  'mde-chart-select': CustomEvent<MdeDatasetSelection & { selected: boolean }>
  'mde-slide-change': CustomEvent<{
    index: number
    previousIndex: number
    total: number
    title: string
    source: 'button' | 'keyboard' | 'overview' | 'presenter' | 'hash'
  }>
  'mde-presentation-mode': CustomEvent<{
    presenting: boolean
    overview: boolean
    notesVisible: boolean
    controlsHidden: boolean
  }>
  'mde-presentation-action': CustomEvent<{
    action: 'presenter-open' | 'print-request'
    index: number
  }>
}

declare global {
  interface GlobalEventHandlersEventMap extends MdeUIEventMap {}
}
