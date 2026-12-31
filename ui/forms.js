import { uiTag, localId } from './html.js'
import { directive, emitUiEvent } from './component.js'
import { controlStyles } from './form-controls.css.js'
import { selectFieldStyles } from './select-field.css.js'
import { errorStyles, formMessages } from './form-validation.js'
import { connectFormSubmission } from './form-submission.js'

const enabledForms = new WeakSet()

const inputTypes = [
  'text',
  'search',
  'email',
  'password',
  'tel',
  'url',
  'number',
  'range',
  'date',
  'time',
  'datetime-local',
  'month',
  'week',
  'color',
  'file',
  'checkbox',
  'radio',
  'hidden',
  'button',
  'submit',
  'reset',
  'image',
]
const booleanOption = { values: ['true', 'false'] }
const fieldOptions = {
  name: {},
  label: {},
  help: {},
  'required-error': {},
  'invalid-error': {},
  required: booleanOption,
  disabled: booleanOption,
}
const textOptions = {
  placeholder: {},
  autocomplete: {},
  inputmode: {},
  minlength: {},
  maxlength: {},
  readonly: booleanOption,
}
const inputOptions = {
  ...fieldOptions,
  ...textOptions,
  type: { values: inputTypes },
  value: {},
  min: {},
  max: {},
  step: {},
  pattern: {},
  size: {},
  accept: {},
  capture: {},
  'max-file-size': {},
  src: {},
  width: {},
  height: {},
  multiple: booleanOption,
  checked: booleanOption,
}
const selectOptions = {
  ...fieldOptions,
  autocomplete: {},
  multiple: booleanOption,
  size: {},
}
const textareaOptions = {
  ...fieldOptions,
  ...textOptions,
  value: {},
  rows: {},
  cols: {},
  wrap: {},
}
const groupOptions = { label: { required: true }, disabled: booleanOption }
const optionOptions = {
  label: {},
  value: {},
  selected: booleanOption,
  disabled: booleanOption,
}

const inputTag = 'mde-ui-input'
const textareaTag = 'mde-ui-textarea'
const selectTag = 'mde-ui-select'
const fieldsetTag = 'mde-ui-fieldset'
const optionTag = 'mde-ui-option'
const optgroupTag = 'mde-ui-optgroup'
const fieldTags = [inputTag, textareaTag, selectTag, fieldsetTag]
const fieldSelector = fieldTags.join(',')

const formStyles = `
  ${controlStyles}
  ${selectFieldStyles}
  ${errorStyles}
  :host {
    display: block;
    margin-block: 1em;
    padding: 1em;
    border: 1px solid var(--mde-border, #dedee7);
    border-radius: .8em;
    background: var(--mde-panel, Canvas);
  }
  ::slotted(:is(${fieldSelector})) { display: none; }
  .title { margin: 0 0 .5em; font-size: 1.1em; }
  .fields, .group { display: grid; gap: .85em; }
  .field, .field label { display: grid; gap: .3em; min-inline-size: 0; }
  .field label.choice {
    display: flex;
    align-items: baseline;
    gap: .45em;
  }
  .help, .required-note { color: var(--mde-muted, inherit); font-size: .9em; }
  label:has(:disabled, [readonly]) .required { display: none; }
  .status { margin-block: .6em 0; overflow-wrap: anywhere; }
  .status:empty { margin: 0; }
  .status:is([data-state=error],[data-state=invalid]) { color: var(--mde-form-error, light-dark(#a32132, #ffabb3)); }
  fieldset {
    margin: 0;
    min-inline-size: 0;
    border: 1px solid var(--mde-border, #dedee7);
    border-radius: .45em;
  }
  legend { padding-inline: .35em; }
  textarea { resize: vertical; }
  .actions { display: flex; flex-wrap: wrap; gap: .5em; }
  .actions:has(button:not([hidden])) { margin-block-start: .85em; }
`

class MdeForm extends HTMLElement {
  #abortSubmission

  disconnectedCallback() {
    this.#abortSubmission?.()
  }

  connectedCallback() {
    if (this.shadowRoot) return
    this.#abortSubmission = MdeForm.initialize(
      this,
      this.attachShadow({ mode: 'open' }),
    )
  }

  static initialize(host, root) {
    root.innerHTML = `<style>${formStyles}</style>
      <form novalidate>
        <h2 class="title" id="title" hidden></h2>
        <slot></slot>
        <p class="required-note" hidden></p>
        <div class="fields"></div>
        <div class="actions"><button type="button" class="cancel-request" hidden></button></div>
        <p class="status" role="status" aria-atomic="true"></p>
      </form>`
    const doc = host.ownerDocument
    const form = root.querySelector('form')
    const title = root.querySelector('.title')
    title.id = localId(root, 'title')
    const formId = host.dataset.id ?? ''
    title.textContent = host.dataset.title ?? ''
    title.hidden = !title.textContent
    if (!title.hidden) form.setAttribute('aria-labelledby', title.id)
    else if (formId) form.setAttribute('aria-label', formId)
    form.addEventListener('click', (event) => {
      if (!event.target.matches('input[type=button]')) return
      const { name, value } = event.target
      emitUiEvent(host, 'mde-form-button', { formId, name, value })
    })

    const lang =
      host.dataset.lang ||
      host.closest('[lang]')?.lang ||
      doc.documentElement.lang
    if (lang) form.lang = lang
    const messages =
      lang?.toLowerCase().split('-')[0] === 'th'
        ? formMessages.th
        : formMessages.en
    const state = { fields: [], hasSubmitter: false, root }
    const abort = connectFormSubmission(
      host,
      form,
      state.fields,
      messages,
      enabledForms.has(host),
    )
    renderFields(host, root.querySelector('.fields'), state)
    const note = root.querySelector('.required-note')
    if (
      state.fields.some(
        ({ control, required }) => required && control.willValidate,
      )
    ) {
      note.hidden = false
      note.textContent = messages.required
    }
    const actions = root.querySelector('.actions')
    if (!state.hasSubmitter && host.dataset.submit !== 'false')
      actions.prepend(
        actionButton(doc, 'submit', host.dataset.submit || 'Submit'),
      )
    if (host.dataset.reset && host.dataset.reset !== 'false')
      actions
        .querySelector('.cancel-request')
        .before(actionButton(doc, 'reset', host.dataset.reset))
    return abort
  }
}

function actionButton(doc, type, title) {
  const button = doc.createElement('button')
  button.type = type
  button.textContent = title
  if (type === 'submit') button.className = 'primary'
  return button
}

function renderFields(source, target, state) {
  for (const field of source.children) {
    if (!fieldTags.includes(uiTag(field))) continue
    if (uiTag(field) === fieldsetTag) {
      const fieldset = field.ownerDocument.createElement('fieldset')
      const legend = field.ownerDocument.createElement('legend')
      const group = field.ownerDocument.createElement('div')
      group.className = 'group'
      legend.textContent = field.dataset.label ?? ''
      fieldset.disabled = field.dataset.disabled === 'true'
      renderFields(field, group, state)
      fieldset.append(legend, group)
      target.append(fieldset)
    } else {
      target.append(renderControl(field, state))
    }
  }
}

function applyOptions(element, source, schema, excluded = []) {
  for (const [name, option] of Object.entries(schema)) {
    const value = source.dataset[name]
    if (value === undefined || excluded.includes(name)) continue
    if (option === booleanOption)
      element.toggleAttribute(name, value === 'true')
    else element.setAttribute(name, value)
  }
}

function renderControl(field, state) {
  const doc = field.ownerDocument
  const kind = uiTag(field).slice('mde-ui-'.length)
  const control = doc.createElement(kind)
  const settings = {
    input: inputOptions,
    textarea: textareaOptions,
    select: selectOptions,
  }
  applyOptions(control, field, settings[kind], [
    'label',
    'help',
    'src',
    'value',
    'required-error',
    'invalid-error',
    'max-file-size',
  ])
  if (kind === 'textarea')
    control.defaultValue = field.dataset.value ?? field.textContent.trim()
  if (kind === 'select') fillOptions(control, field)
  if (kind === 'input') {
    const { type } = control
    if (type === 'submit' || type === 'image') state.hasSubmitter = true
    if (type !== 'file' && field.dataset.value !== undefined)
      control.defaultValue = field.dataset.value
    if (type === 'hidden') return control
    if (type === 'image') {
      control.alt = field.dataset.label || 'Submit'
      try {
        const url = new URL(field.dataset.src ?? '', doc.baseURI)
        if (
          field.dataset.src &&
          ['http:', 'https:', 'file:'].includes(url.protocol)
        )
          control.src = url.href
      } catch {
        // The alt text is available when the image cannot load.
      }
    }
  }

  const wrapper = doc.createElement('div')
  wrapper.className = 'field'
  const label = field.dataset.label || control.name || kind
  let required = false
  if (
    kind === 'input' &&
    ['button', 'submit', 'reset', 'image'].includes(control.type)
  ) {
    if (control.type !== 'image' && field.dataset.value === undefined)
      control.defaultValue =
        field.dataset.label ||
        { button: 'Button', reset: 'Reset', submit: 'Submit' }[control.type]
    if (field.dataset.label)
      control.setAttribute('aria-label', field.dataset.label)
    wrapper.append(control)
  } else {
    const caption = doc.createElement('label')
    const text = doc.createElement('span')
    text.textContent = label
    required = control.required && !['range', 'color'].includes(control.type)
    if (required) {
      const marker = doc.createElement('span')
      marker.className = 'required'
      marker.setAttribute('aria-hidden', 'true')
      text.append(marker)
    }
    if (kind === 'input' && ['checkbox', 'radio'].includes(control.type)) {
      caption.className = 'choice'
      caption.append(control, text)
    } else if (kind === 'select' && !control.multiple && control.size <= 1) {
      const selectField = doc.createElement('span')
      selectField.className = 'select-field'
      selectField.append(control)
      caption.append(text, selectField)
    } else caption.append(text, control)
    wrapper.append(caption)
  }
  const id = localId(state.root, String(state.fields.length + 1))
  let description
  if (field.dataset.help) {
    const hint = doc.createElement('small')
    hint.className = 'help'
    description = hint.id = 'help-' + id
    hint.textContent = field.dataset.help
    control.setAttribute('aria-describedby', hint.id)
    wrapper.append(hint)
  }
  const error = doc.createElement('small')
  error.className = 'error'
  error.id = 'error-' + id
  error.hidden = true
  wrapper.append(error)
  state.fields.push({
    control,
    error,
    description,
    required,
    requiredError: field.dataset.requiredError,
    invalidError: field.dataset.invalidError,
    maxFileSize: Number(field.dataset.maxFileSize),
  })
  return wrapper
}

function fillOptions(target, source) {
  for (const child of source.children) {
    const doc = source.ownerDocument
    if (uiTag(child) === optionTag) {
      const option = doc.createElement('option')
      option.textContent = child.dataset.label ?? child.textContent.trim()
      applyOptions(option, child, optionOptions, ['label'])
      target.append(option)
    } else if (uiTag(child) === optgroupTag && target.localName === 'select') {
      const group = doc.createElement('optgroup')
      applyOptions(group, child, groupOptions)
      fillOptions(group, child)
      target.append(group)
    }
  }
}

const formDirectives = [
  directive('form', MdeForm, {
    id: {},
    title: {},
    href: {},
    submit: {},
    reset: {},
    novalidate: booleanOption,
    lang: {},
    endpoint: {},
    method: {},
    encoding: {},
    headers: {},
    timeout: {},
    cancel: {},
    'invalid-message': {},
    'pending-message': {},
    'success-message': {},
    'success-reset': booleanOption,
    'success-dialog': booleanOption,
    'success-title': {},
    'success-redirect': {},
    'error-message': {},
    'error-dialog': booleanOption,
    'error-title': {},
    'dialog-ok-label': {},
  }),
  directive('input', class extends HTMLElement {}, inputOptions),
  directive('textarea', class extends HTMLElement {}, textareaOptions),
  directive('select', class extends HTMLElement {}, selectOptions),
  directive('fieldset', class extends HTMLElement {}, groupOptions),
  directive('option', class extends HTMLElement {}, optionOptions),
  directive('optgroup', class extends HTMLElement {}, groupOptions),
]

const fieldParents = {
  input: ['form', 'fieldset'],
  textarea: ['form', 'fieldset'],
  select: ['form', 'fieldset'],
  fieldset: ['form', 'fieldset'],
  optgroup: ['select'],
  option: ['select', 'optgroup'],
}

export const formPlugin = {
  name: 'mde-ui-forms',
  setup(context) {
    for (const plugin of formDirectives) plugin.setup(context)
    context.afterRender(({ root, allowFormRequests }) => {
      if (allowFormRequests)
        for (const form of root.querySelectorAll('mde-ui-form, .mde-ui-form'))
          enabledForms.add(form)
    })
    context.markdown.core.ruler.push(
      'mde_form_structure',
      ({ tokens, env }) => {
        const blocks = []
        for (const token of tokens) {
          if (token.type === 'mde_directive_close') blocks.pop()
          if (token.type !== 'mde_directive_open') continue
          const { name } = token.meta
          const parent = blocks.at(-1)
          const allowed = Object.hasOwn(fieldParents, name)
            ? fieldParents[name]
            : null
          if (
            allowed &&
            (!allowed.includes(parent?.meta.name) ||
              token.level !== parent.level + 1)
          ) {
            ;(env.diagnostics ??= []).push({
              directive: name,
              code: 'invalid-parent',
              line: token.map[0] + 1,
              message: `Place “${name}” directly inside ${allowed.map((item) => `“${item}”`).join(' or ')}.`,
            })
          }
          blocks.push(token)
        }
      },
    )
  },
}
