import type { MdePlugin } from '@winai/mde'
export type {
  MdeUIEventMap,
  MdeDashboardChange,
  MdeDatasetSelection,
  MdeFormSubmit,
  MdeFormInvalid,
  MdeFormSuccess,
  MdeFormError,
  MdeDialogClose,
  MdeMediaAction,
  MdeGalleryChange,
} from './events.js'

export interface MdeUIOptions {
  flow?: boolean
  chart?: boolean
  dashboard?: boolean
  presentation?: boolean
  highlight?: boolean
  notice?: boolean
  badge?: boolean
  kbd?: boolean
  card?: boolean
  disclosure?: boolean
  hero?: boolean
  grid?: boolean
  metric?: boolean
  quote?: boolean
  figure?: boolean
  timeline?: boolean
  milestone?: boolean
  progress?: boolean
  spoiler?: boolean
  tag?: boolean
  samp?: boolean
  forms?: boolean
  dialogs?: boolean
  media?: boolean
  qrcode?: boolean
  barcode?: boolean
  outline?: boolean
  /** Off by default. Overrides mde-paragraph. */
  paragraph?: boolean
}

export const mdeUI: MdePlugin<MdeUIOptions | void>
export const flowPlugin: MdePlugin
export const chartPlugin: MdePlugin
export const dashboardPlugin: MdePlugin
export const presentationPlugin: MdePlugin
export const highlightPlugin: MdePlugin
export const noticePlugin: MdePlugin
export const badgePlugin: MdePlugin
export const kbdPlugin: MdePlugin
export const cardPlugin: MdePlugin
export const disclosurePlugin: MdePlugin
export const documentOutlinePlugin: MdePlugin
export const paragraphPlugin: MdePlugin
export const heroPlugin: MdePlugin
export const gridPlugin: MdePlugin
export const metricPlugin: MdePlugin
export const quotePlugin: MdePlugin
export const figurePlugin: MdePlugin
export const timelinePlugin: MdePlugin
export const milestonePlugin: MdePlugin
export const progressPlugin: MdePlugin
export const spoilerPlugin: MdePlugin
export const tagPlugin: MdePlugin
export const sampPlugin: MdePlugin
export const formPlugin: MdePlugin
export const dialogPlugin: MdePlugin
export const mediaPlugin: MdePlugin
export const qrcodePlugin: MdePlugin
export const barcodePlugin: MdePlugin

export interface MdeAlertOptions {
  title?: string
  okLabel?: string
  mount?: Element | ShadowRoot
}

export interface MdeConfirmOptions extends MdeAlertOptions {
  cancelLabel?: string
}

export interface MdePromptOptions extends MdeConfirmOptions {
  inputLabel?: string
  defaultValue?: string
  placeholder?: string
  required?: boolean
  requiredError?: string
  lang?: string
}

export function mdeAlert(message: string, options?: MdeAlertOptions): Promise<void>
export function mdeConfirm(message: string, options?: MdeConfirmOptions): Promise<boolean>
export function mdePrompt(message: string, options?: MdePromptOptions): Promise<string | null>
