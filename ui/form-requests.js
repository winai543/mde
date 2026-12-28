const requestMethods = ['GET', 'HEAD', 'POST', 'PUT', 'PATCH', 'DELETE']
const requestFormats = ['json', 'multipart', 'urlencoded']

export function formUrl(value, base) {
  const url = new URL(value, base)
  if (
    !['https:', 'http:'].includes(url.protocol) ||
    url.username ||
    url.password
  )
    throw new TypeError('Expected an HTTP(S) URL without embedded credentials')
  return url
}

function stringEntries(data) {
  const entries = []
  for (const [name, value] of data) {
    if (typeof value === 'string') entries.push([name, value])
    else if (value.name) throw new TypeError('Files require multipart encoding')
  }
  return entries
}

export function buildFormRequest(settings, data, base, signal) {
  if (!settings.endpoint.trim()) throw new TypeError('Expected an endpoint')
  const url = formUrl(settings.endpoint, base)
  const method = (settings.method ?? 'POST').toUpperCase()
  const format = settings.encoding ?? 'json'
  if (!requestMethods.includes(method) || !requestFormats.includes(format))
    throw new TypeError('Invalid form request method or encoding')

  const headers = new Headers()
  if (settings.headers) {
    const overrides = JSON.parse(settings.headers)
    if (!overrides || typeof overrides !== 'object' || Array.isArray(overrides))
      throw new TypeError('Expected a JSON object of request headers')
    for (const [name, value] of Object.entries(overrides)) {
      if (typeof value !== 'string')
        throw new TypeError('Expected a header string')
      headers.set(name, value)
    }
  }
  const options = {
    method,
    headers,
    signal,
    credentials: 'omit',
    redirect: 'error',
    referrerPolicy: 'no-referrer',
  }
  if (method === 'GET' || method === 'HEAD') {
    for (const [key, value] of stringEntries(data))
      url.searchParams.append(key, value)
  } else if (format === 'multipart') {
    headers.delete('Content-Type')
    options.body = data
  } else if (format === 'urlencoded') {
    headers.set(
      'Content-Type',
      'application/x-www-form-urlencoded;charset=UTF-8',
    )
    options.body = new URLSearchParams(stringEntries(data))
  } else {
    const grouped = Object.create(null)
    for (const [key, value] of stringEntries(data)) {
      if (Array.isArray(grouped[key])) grouped[key].push(value)
      else if (Object.hasOwn(grouped, key)) grouped[key] = [grouped[key], value]
      else grouped[key] = value
    }
    headers.set('Content-Type', 'application/json')
    options.body = JSON.stringify(grouped)
  }
  return [url, options]
}

export async function readFormError(response) {
  const errors = new Map()
  let message = ''
  if (/\bjson\b/i.test(response.headers.get('content-type') ?? '')) {
    const body = await response
      .clone()
      .json()
      .catch(() => null)
    if (typeof body?.message === 'string') message = body.message
    if (
      body?.errors &&
      typeof body.errors === 'object' &&
      !Array.isArray(body.errors)
    ) {
      for (const [name, value] of Object.entries(body.errors)) {
        const text = Array.isArray(value)
          ? value.find((item) => typeof item === 'string')
          : value
        if (typeof text === 'string' && text.trim()) errors.set(name, text)
      }
    }
  }
  return { message, errors }
}
