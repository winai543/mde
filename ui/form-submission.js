import { emitUiEvent } from './component.js'
import { mdeAlert } from './dialogs.js'
import { buildFormRequest, formUrl, readFormError } from './form-requests.js'
import { showFieldErrors } from './form-validation.js'

export function connectFormSubmission(
  host,
  form,
  fields,
  messages,
  requestsAllowed,
) {
  const settings = host.dataset
  const root = host.shadowRoot ?? form.parentElement
  const status = root.querySelector('.status')
  const controls = root.querySelector('.fields')
  const cancel = root.querySelector('.cancel-request')
  const view = host.ownerDocument.defaultView
  const formId = settings.id ?? ''
  const validate = settings.novalidate !== 'true'
  let attempted = false
  let resettingAfterSuccess = false
  let server = new Map()
  let active

  cancel.textContent = settings.cancel || messages.cancel
  cancel.addEventListener('click', () => active?.abort('canceled'))

  function showStatus(kind, message) {
    status.dataset.state = kind
    status.textContent = message
  }

  function refreshErrors() {
    return showFieldErrors(fields, messages, {
      client: validate && attempted,
      server,
    })
  }

  function reportFailure(reason, message, response = null) {
    if (!host.isConnected) return
    showStatus('', '')
    const errors = refreshErrors()
    if (
      !emitUiEvent(
        host,
        'mde-form-error',
        {
          formId,
          reason,
          message,
          response,
          errors: eventErrors(errors),
        },
        { cancelable: true },
      ) ||
      !host.isConnected
    )
      return

    showStatus('error', message)
    const target = errors[0]?.control
    if (settings.errorDialog === 'true' && reason !== 'canceled') {
      void mdeAlert(message, {
        mount: root,
        title: settings.errorTitle || messages.errorTitle,
        okLabel: settings.dialogOkLabel || messages.ok,
      }).then(() => {
        if (host.isConnected) target?.focus()
      })
    } else target?.focus()
  }

  form.addEventListener('input', updateErrors)
  form.addEventListener('change', updateErrors)
  function updateErrors(event) {
    if (!attempted && !server.size) return
    const changedServerError = server.delete(event.target.name)
    if (
      !refreshErrors().length &&
      (changedServerError || status.dataset.state === 'invalid')
    )
      showStatus('', '')
  }

  form.addEventListener('reset', (event) => {
    if (active && !resettingAfterSuccess) {
      event.preventDefault()
      return
    }
    const keepStatus = resettingAfterSuccess
    queueMicrotask(() => {
      if (event.defaultPrevented) return
      attempted = false
      server.clear()
      refreshErrors()
      if (!keepStatus) showStatus('', '')
      emitUiEvent(host, 'mde-form-reset', { formId })
    })
  })

  form.addEventListener('submit', async (event) => {
    event.preventDefault()
    if (active) return

    attempted = true
    server.clear()
    const errors = refreshErrors()
    if (errors.length) {
      showStatus('invalid', settings.invalidMessage || messages.invalid)
      errors[0].control.focus()
      emitUiEvent(host, 'mde-form-invalid', {
        formId,
        errors: eventErrors(errors),
      })
      return
    }
    const submitter = event.submitter
    const data = new view.FormData(form, submitter)
    const controller = new AbortController()
    active = controller
    let response = null
    try {
      const detail = {
        formId,
        data,
        submitter: submitter
          ? { name: submitter.name, value: submitter.value }
          : null,
      }
      showStatus('', '')
      if (
        !emitUiEvent(host, 'mde-form-submit', detail, { cancelable: true }) ||
        controller.signal.aborted
      )
        return

      if (
        (settings.endpoint !== undefined ||
          settings.successRedirect !== undefined) &&
        !requestsAllowed
      ) {
        reportFailure('disabled', messages.unavailable)
        return
      }
      let request
      let timeout
      let redirect
      try {
        const base = host.ownerDocument.baseURI
        if (settings.successRedirect !== undefined) {
          if (!settings.successRedirect.trim())
            throw new TypeError('Expected a redirect URL')
          redirect = formUrl(settings.successRedirect, base)
        }
        if (settings.endpoint !== undefined) {
          request = buildFormRequest(settings, data, base, controller.signal)
          timeout =
            settings.timeout === undefined ? 30000 : Number(settings.timeout)
          if (!Number.isInteger(timeout) || timeout < 1 || timeout > 2147483647)
            throw new TypeError('Invalid request timeout')
        }
      } catch {
        reportFailure(
          'configuration',
          settings.errorMessage || messages.configuration,
        )
        return
      }

      if (request) {
        const lockedButtons = Array.from(
          root.querySelectorAll(
            'button:is([type=submit],[type=reset]), input:is([type=submit],[type=reset],[type=image])',
          ),
        ).filter((button) => !button.disabled)
        for (const button of lockedButtons) button.disabled = true
        controls.inert = true
        controls.setAttribute('aria-busy', 'true')
        cancel.hidden = settings.cancel === 'false'
        showStatus('pending', settings.pendingMessage || messages.pending)
        if (!cancel.hidden) cancel.focus()
        const timeoutId = setTimeout(() => controller.abort('timeout'), timeout)
        let failure
        try {
          response = await view.fetch(...request)
          if (!response.ok) failure = await readFormError(response)
        } catch {
          // Abort is reported separately from a transport error.
        } finally {
          clearTimeout(timeoutId)
          const activeControl = root.host ? root.activeElement : host.ownerDocument.activeElement
          const restoreFocus = activeControl === cancel ||
            ((!activeControl || activeControl === host.ownerDocument.body) &&
              host.ownerDocument.activeElement === host.ownerDocument.body)
          controls.inert = false
          controls.removeAttribute('aria-busy')
          cancel.hidden = true
          for (const button of lockedButtons) button.disabled = false
          if (restoreFocus && host.isConnected) submitter?.focus()
        }

        if (controller.signal.aborted) {
          const reason = controller.signal.reason
          if (reason !== 'detached')
            reportFailure(reason, messages[reason], response)
          return
        }
        if (!response) {
          reportFailure('network', settings.errorMessage || messages.failed)
          return
        }
        if (!response.ok) {
          server = failure?.errors ?? new Map()
          reportFailure(
            'http',
            settings.errorMessage || failure?.message || messages.failed,
            response,
          )
          return
        }
      }

      if (
        !emitUiEvent(
          host,
          'mde-form-success',
          { formId, response },
          { cancelable: true },
        ) ||
        controller.signal.aborted
      ) {
        showStatus('', '')
        return
      }
      const message = settings.successMessage || messages.success
      showStatus('success', settings.successMessage === 'false' ? '' : message)
      if (settings.successReset === 'true') {
        resettingAfterSuccess = true
        try {
          view.HTMLFormElement.prototype.reset.call(form)
        } finally {
          resettingAfterSuccess = false
        }
      }
      if (settings.successDialog === 'true') {
        await mdeAlert(
          settings.successMessage === 'false' ? messages.success : message,
          {
            mount: root,
            title: settings.successTitle || messages.successTitle,
            okLabel: settings.dialogOkLabel || messages.ok,
          },
        )
      }
      if (redirect && !controller.signal.aborted)
        view.location.assign(redirect.href)
    } finally {
      active = undefined
    }
  })

  return () => active?.abort('detached')
}

function eventErrors(errors) {
  return errors.map(({ name, message }) => ({ name, message }))
}
