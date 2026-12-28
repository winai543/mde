export function setupExamplePicker(root, groups, initial, onSelect) {
  const trigger = root.querySelector('#example-trigger')
  const value = root.querySelector('#example-value')
  const listbox = root.querySelector('#example-options')
  const options = []
  let selected = 0
  let active = 0
  let search = ''
  let lastKey = 0

  for (const [label, names] of groups) {
    const group = document.createElement('div')
    group.className = 'example-group'
    group.setAttribute('role', 'group')
    const heading = document.createElement('div')
    heading.id = 'example-group-' + options.length
    heading.className = 'example-group-label'
    heading.textContent = label
    group.setAttribute('aria-labelledby', heading.id)
    group.append(heading)

    for (const name of names) {
      const option = document.createElement('div')
      const index = options.length
      option.id = 'example-option-' + index
      option.className = 'example-option'
      option.setAttribute('role', 'option')
      option.setAttribute('aria-selected', String(name === initial))
      option.textContent = name
      option.addEventListener('click', () => choose(index))
      if (name === initial) selected = index
      options.push(option)
      group.append(option)
    }
    listbox.append(group)
  }

  value.textContent = options[selected].textContent

  function highlight(index) {
    options[active].removeAttribute('data-active')
    active = index
    const option = options[active]
    option.dataset.active = ''
    listbox.setAttribute('aria-activedescendant', option.id)
    option.scrollIntoView({ block: 'nearest' })
  }

  function open() {
    listbox.hidden = false
    trigger.setAttribute('aria-expanded', 'true')
    listbox.focus({ preventScroll: true })
    highlight(selected)
  }

  function close(restoreFocus = false) {
    listbox.hidden = true
    listbox.removeAttribute('aria-activedescendant')
    trigger.setAttribute('aria-expanded', 'false')
    search = ''
    if (restoreFocus) trigger.focus({ preventScroll: true })
  }

  function choose(index) {
    close(true)
    if (index === selected) return
    options[selected].setAttribute('aria-selected', 'false')
    selected = index
    const option = options[index]
    option.setAttribute('aria-selected', 'true')
    value.textContent = option.textContent
    onSelect(option.textContent)
  }

  trigger.addEventListener('click', () =>
    listbox.hidden ? open() : close(true),
  )
  trigger.addEventListener('keydown', (event) => {
    if (!['ArrowDown', 'ArrowUp'].includes(event.key)) return
    event.preventDefault()
    open()
  })
  listbox.addEventListener('keydown', (event) => {
    switch (event.key) {
      case 'ArrowDown':
        event.preventDefault()
        highlight(Math.min(active + 1, options.length - 1))
        return
      case 'ArrowUp':
        event.preventDefault()
        highlight(Math.max(active - 1, 0))
        return
      case 'Home':
        event.preventDefault()
        highlight(0)
        return
      case 'End':
        event.preventDefault()
        highlight(options.length - 1)
        return
      case 'Enter':
      case ' ':
        event.preventDefault()
        choose(active)
        return
      case 'Escape':
        event.preventDefault()
        close(true)
        return
      case 'Tab':
        close(true)
        return
    }

    if (
      event.key.length !== 1 ||
      event.altKey ||
      event.ctrlKey ||
      event.metaKey
    )
      return
    const now = performance.now()
    search =
      now - lastKey < 650
        ? search + event.key.toLowerCase()
        : event.key.toLowerCase()
    lastKey = now
    const repeated = Array.from(search).every(
      (character) => character === search[0],
    )
    const query = repeated ? search[0] : search
    const start = repeated ? active + 1 : active
    for (let offset = 0; offset < options.length; offset++) {
      const index = (start + offset) % options.length
      if (!options[index].textContent.toLowerCase().startsWith(query)) continue
      event.preventDefault()
      highlight(index)
      break
    }
  })
  root.addEventListener('focusout', ({ relatedTarget }) => {
    if (!listbox.hidden && relatedTarget && !root.contains(relatedTarget))
      close()
  })
  document.addEventListener('pointerdown', ({ target }) => {
    if (!listbox.hidden && !root.contains(target)) close()
  })
}
