import { localId, scopeStyles, viewSignals } from './html.js'
import { directive, emitUiEvent } from './component.js'
import { controlStyles } from './form-controls.css.js'
import { errorStyles, formMessages } from './form-validation.js'

const dialogTag = 'mde-ui-dialog'
const titles = { alert: 'Notice', confirm: 'Confirm', prompt: 'Enter a value' }

const dialogStyles = `
  ${controlStyles}
  ${errorStyles}
  dialog {
    box-sizing: border-box;
    inline-size: min(100% - 2rem, 28rem);
    max-block-size: calc(100% - 2rem);
    padding: 1.2rem;
    border: 1px solid var(--mde-border, #dedee7);
    border-radius: .85rem;
    background: var(--mde-panel, Canvas);
    color: var(--mde-ink, CanvasText);
    box-shadow: 0 1rem 3rem rgb(0 0 0 / .25);
  }
  dialog::backdrop { background: rgb(12 15 26 / .58); }
  h2 { margin: 0; font-size: 1.2em; }
  p { margin: .65em 0 0; white-space: pre-wrap; overflow-wrap: anywhere; }
  label { display: grid; gap: .35em; margin-block-start: 1em; }
  :is(p, label, button)[hidden] { display: none; }
  .actions { display: flex; flex-wrap: wrap; justify-content: end; gap: .5em; margin-block-start: 1.15em; }
`

function openDialog(kind, message, options) {
  const mount = options.mount ?? document.body
  const doc = mount.ownerDocument
  const registry = doc.defaultView.customElements
  const signal = viewSignals.get(mount)
  const native = !!signal
  if (!native && !registry.get(dialogTag))
    registry.define(
      dialogTag,
      class extends doc.defaultView.HTMLElement {
        disconnectedCallback() {
          this.dismiss?.()
        }
      },
    )

  return new Promise((resolve) => {
    const host = doc.createElement(native ? 'span' : dialogTag)
    const root = native ? host : host.attachShadow({ mode: 'open' })
    if (native) host.className = 'mde-ui-dialog'
    root.innerHTML = `<style>${dialogStyles}</style>
      <dialog aria-labelledby="title">
        <form novalidate>
          <h2 id="title"></h2>
          <p id="message"></p>
          <label hidden><span></span><input type="text"></label>
          <p id="input-error" class="error" role="status" hidden></p>
          <div class="actions">
            <button type="button" class="cancel">Cancel</button>
            <button type="submit" class="primary">OK</button>
          </div>
        </form>
      </dialog>`

    const dialog = root.querySelector('dialog')
    const description = root.querySelector('p')
    const input = root.querySelector('input')
    const inputError = root.querySelector('#input-error')
    const cancel = root.querySelector('.cancel')
    const accept = root.querySelector('.primary')
    const title = root.querySelector('h2')
    title.textContent = options.title || titles[kind]
    if (native) {
      scopeStyles(root, 'dialog')
      for (const node of [title, description, inputError])
        node.id = localId(root, node.id)
      dialog.setAttribute('aria-labelledby', title.id)
    }
    description.textContent = message
    description.hidden = !description.textContent
    if (!description.hidden)
      dialog.setAttribute('aria-describedby', description.id)
    if (kind === 'alert') dialog.setAttribute('role', 'alertdialog')
    cancel.hidden = kind === 'alert'
    cancel.textContent = options.cancelLabel || 'Cancel'
    accept.textContent = options.okLabel || 'OK'

    if (kind === 'prompt') {
      const label = root.querySelector('label')
      label.hidden = false
      const caption = label.querySelector('span')
      caption.textContent = options.inputLabel || 'Value'
      input.value = options.defaultValue ?? ''
      input.placeholder = options.placeholder ?? ''
      input.required = options.required === true
      if (input.required) {
        const marker = doc.createElement('span')
        marker.className = 'required'
        marker.setAttribute('aria-hidden', 'true')
        caption.append(marker)
      }
      input.addEventListener('input', () => {
        input.removeAttribute('aria-invalid')
        input.removeAttribute('aria-describedby')
        inputError.hidden = true
        inputError.textContent = ''
      })
    }
    const focus = { alert: accept, confirm: cancel, prompt: input }[kind]
    focus.setAttribute('autofocus', '')

    const canceled = { alert: undefined, confirm: false, prompt: null }[kind]
    const dismiss = () => finish(canceled)
    function finish(value) {
      if (!host.dismiss) return
      signal?.removeEventListener('abort', dismiss)
      host.dismiss = null
      if (dialog.open) dialog.close()
      host.remove()
      resolve(value)
    }

    host.dismiss = dismiss
    signal?.addEventListener('abort', dismiss, { once: true })
    dialog.addEventListener('cancel', (event) => {
      event.preventDefault()
      dismiss()
    })
    dialog.addEventListener('close', dismiss)
    cancel.addEventListener('click', dismiss)
    root.querySelector('form').addEventListener('submit', (event) => {
      event.preventDefault()
      if (kind === 'prompt' && input.required && !input.value) {
        const lang =
          options.lang ||
          mount.closest?.('[lang]')?.lang ||
          mount.host?.closest('[lang]')?.lang ||
          doc.documentElement.lang
        const messages =
          lang?.toLowerCase().split('-')[0] === 'th'
            ? formMessages.th
            : formMessages.en
        inputError.hidden = false
        inputError.textContent = options.requiredError || messages.valueMissing
        input.setAttribute('aria-invalid', 'true')
        input.setAttribute('aria-describedby', inputError.id)
        input.focus()
        return
      }
      finish({ alert: undefined, confirm: true, prompt: input.value }[kind])
    })
    mount.append(host)
    if (!host.isConnected) {
      dismiss()
      return
    }
    try {
      dialog.showModal()
      if (kind === 'prompt') input.select()
    } catch (error) {
      signal?.removeEventListener('abort', dismiss)
      host.dismiss = null
      host.remove()
      throw error
    }
  })
}

export function mdeAlert(message, options = {}) {
  return openDialog('alert', message, options)
}

export function mdeConfirm(message, options = {}) {
  return openDialog('confirm', message, options)
}

export function mdePrompt(message, options = {}) {
  return openDialog('prompt', message, options)
}

const openers = { alert: mdeAlert, confirm: mdeConfirm, prompt: mdePrompt }
const common = { message: { required: true }, title: {}, href: {}, 'ok-label': {} }
const cancelOptions = { ...common, 'cancel-label': {} }
const promptOptions = {
  ...cancelOptions,
  'input-label': {},
  'default-value': {},
  placeholder: {},
  required: { values: ['true', 'false'] },
  'required-error': {},
  lang: {},
}

function trigger(kind, attributes) {
  return directive(
    kind,
    class extends HTMLElement {
      connectedCallback() {
        if (this.shadowRoot) return
        this.constructor.initialize(this, this.attachShadow({ mode: 'open' }))
      }

      static initialize(host, root) {
        root.innerHTML = `<style>${controlStyles}</style><button type="button"></button>`
        const button = root.querySelector('button')
        button.textContent = host.textContent.trim() || titles[kind]
        let pending = false
        button.addEventListener('click', async () => {
          if (pending) return
          pending = true
          const {
            message,
            title,
            okLabel,
            cancelLabel,
            inputLabel,
            defaultValue,
            placeholder,
            required,
            requiredError,
            lang,
          } = host.dataset
          try {
            const result = await openers[kind](message ?? '', {
              mount: root,
              title,
              okLabel,
              cancelLabel,
              inputLabel,
              defaultValue,
              placeholder,
              required: required === 'true',
              requiredError,
              lang,
            })
            if (host.isConnected)
              emitUiEvent(host, 'mde-dialog-close', { kind, result })
          } finally {
            pending = false
          }
        })
      }
    },
    attributes,
    true,
  )
}

export const dialogPlugin = {
  name: 'mde-ui-dialogs',
  setup(context) {
    trigger('alert', common).setup(context)
    trigger('confirm', cancelOptions).setup(context)
    trigger('prompt', promptOptions).setup(context)
  },
}
