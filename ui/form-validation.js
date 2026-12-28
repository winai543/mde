export const formMessages = {
  en: {
    required: 'Required fields are marked with *.',
    valueMissing: 'Complete this field.',
    typeMismatch: 'Enter a value in the expected format.',
    email: 'Enter a valid email address.',
    url: 'Enter a valid URL.',
    patternMismatch: 'Use the expected format.',
    badInput: 'Enter a valid value.',
    tooShort: (input) => `Enter at least ${input.minLength} characters.`,
    tooLong: (input) => `Enter at most ${input.maxLength} characters.`,
    rangeUnderflow: (input) => `Enter a value of at least ${input.min}.`,
    rangeOverflow: (input) => `Enter a value of at most ${input.max}.`,
    stepMismatch: (input) => `Use a valid increment of ${input.step || 1}.`,
    fileType: 'Choose a file of an accepted type.',
    fileSize: 'A selected file exceeds the size limit.',
    invalid: 'Check the highlighted fields.',
    pending: 'Submitting…',
    cancel: 'Cancel submission',
    ok: 'OK',
    successTitle: 'Submitted',
    errorTitle: 'Submission failed',
    success: 'Submitted successfully.',
    failed: 'Could not submit the form. Try again.',
    unavailable: 'API requests are unavailable for this document.',
    configuration: 'Check the form API configuration.',
    timeout: 'The request timed out.',
    canceled: 'Stopped waiting for the response.',
  },
  th: {
    required: 'ช่องที่มี * ต้องกรอกหรือเลือก',
    valueMissing: 'กรุณากรอกหรือเลือกข้อมูลในช่องนี้',
    typeMismatch: 'กรุณากรอกข้อมูลตามรูปแบบที่กำหนด',
    email: 'กรุณากรอกอีเมลที่ถูกต้อง',
    url: 'กรุณากรอก URL ที่ถูกต้อง',
    patternMismatch: 'กรุณากรอกข้อมูลตามรูปแบบที่กำหนด',
    badInput: 'กรุณากรอกค่าที่ถูกต้อง',
    tooShort: (input) => `กรุณากรอกอย่างน้อย ${input.minLength} อักขระ`,
    tooLong: (input) => `กรุณากรอกไม่เกิน ${input.maxLength} อักขระ`,
    rangeUnderflow: (input) => `กรุณาระบุค่าตั้งแต่ ${input.min} ขึ้นไป`,
    rangeOverflow: (input) => `กรุณาระบุค่าไม่เกิน ${input.max}`,
    stepMismatch: (input) => `กรุณาระบุค่าที่เพิ่มหรือลดตามช่วง ${input.step || 1}`,
    fileType: 'กรุณาเลือกไฟล์ประเภทที่รองรับ',
    fileSize: 'ไฟล์ที่เลือกมีขนาดเกินกำหนด',
    invalid: 'กรุณาตรวจสอบช่องที่ระบุ',
    pending: 'กำลังส่งข้อมูล…',
    cancel: 'ยกเลิกการส่ง',
    ok: 'ตกลง',
    successTitle: 'ส่งข้อมูลสำเร็จ',
    errorTitle: 'ส่งข้อมูลไม่สำเร็จ',
    success: 'ส่งข้อมูลสำเร็จ',
    failed: 'ส่งข้อมูลไม่สำเร็จ กรุณาลองอีกครั้ง',
    unavailable: 'เอกสารนี้ยังไม่ได้เปิดให้ส่งข้อมูลไปยัง API',
    configuration: 'กรุณาตรวจสอบการตั้งค่า API ของฟอร์ม',
    timeout: 'การส่งข้อมูลหมดเวลา',
    canceled: 'หยุดรอผลการส่งแล้ว',
  },
}

export const errorStyles = `
  .required, .error { color: var(--mde-form-error, light-dark(#a32132, #ffabb3)); }
  .required::after { content: ' *'; white-space: pre; }
  .error, .required-note { font-size: .9em; }
  [aria-invalid=true] { outline: 1px solid var(--mde-form-error, light-dark(#a32132, #ffabb3)); }
`

function fileIssue(field) {
  const { control, maxFileSize } = field
  const types = control.accept
    .toLowerCase()
    .split(',')
    .map((type) => type.trim())
    .filter(Boolean)
  for (const file of control.files) {
    if (maxFileSize > 0 && file.size > maxFileSize) return 'fileSize'
    if (
      types.length &&
      !types.some((type) =>
        type.startsWith('.')
          ? file.name.toLowerCase().endsWith(type)
          : type.endsWith('/*')
            ? file.type.startsWith(type.slice(0, -1))
            : file.type === type,
      )
    )
      return 'fileType'
  }
}

function issueFor(field) {
  const { control } = field
  const validity = control.validity
  if (validity.customError) return 'customError'
  if (validity.badInput) return 'badInput'
  if (validity.valueMissing) return 'valueMissing'
  if (validity.typeMismatch) return control.type
  for (const issue of [
    'patternMismatch',
    'rangeUnderflow',
    'rangeOverflow',
    'stepMismatch',
  ])
    if (validity[issue]) return issue
  if (
    control.value &&
    ['textarea', 'text', 'search', 'password', 'tel', 'url', 'email'].includes(
      control.type,
    )
  ) {
    if (control.minLength > control.value.length) return 'tooShort'
    if (control.maxLength >= 0 && control.maxLength < control.value.length)
      return 'tooLong'
  }
  if (control.type === 'file') return fileIssue(field)
}

export function showFieldErrors(fields, messages, { client, server }) {
  const errors = []
  const radios = new Map()
  for (const field of fields) {
    const { control, error, description, requiredError, invalidError } = field
    error.textContent = ''
    error.hidden = true
    control.removeAttribute('aria-invalid')
    control.removeAttribute('aria-describedby')
    if (description) control.setAttribute('aria-describedby', description)
    if (!control.willValidate) continue
    const issue = client && issueFor(field)
    const serverMessage = server.get(control.name)
    if (!issue && !serverMessage) continue
    const radioName = control.type === 'radio' && control.name
    const groupError = radioName && radios.get(radioName)
    if (groupError) {
      markInvalid(control, description, groupError.id)
      continue
    }
    const fallback = messages[issue] ?? messages.typeMismatch
    const groupRequiredError =
      radioName && issue === 'valueMissing'
        ? fields.find(
            (candidate) =>
              candidate.control.type === 'radio' &&
              candidate.control.name === radioName &&
              candidate.control.required &&
              candidate.requiredError,
          )?.requiredError
        : undefined
    const message =
      serverMessage ||
      (issue === 'valueMissing'
        ? requiredError || groupRequiredError
        : invalidError) ||
      (issue === 'customError' && control.validationMessage) ||
      (typeof fallback === 'function' ? fallback(control) : fallback)
    error.textContent = message
    error.hidden = false
    markInvalid(control, description, error.id)
    if (radioName) radios.set(radioName, error)
    errors.push({ name: control.name, message, control })
  }
  return errors
}

function markInvalid(control, description, id) {
  control.setAttribute('aria-invalid', 'true')
  control.setAttribute(
    'aria-describedby',
    [description, id].filter(Boolean).join(' '),
  )
}
