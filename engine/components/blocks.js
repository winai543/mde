import { defineComponent, createButton } from './shared.js'
import { emitMdeEvent } from '../events.js'

let nextTabsId = 0

defineComponent(
  'tabs',
  (host, shadowRoot) => {
    const panels = Array.from(host.children).filter(
      (child) => child.localName === 'mde-tab',
    )
    if (!panels.length) return

    const doc = host.ownerDocument
    let groupId
    do {
      groupId = ++nextTabsId
    } while (
      panels.some(
        (_, index) =>
          doc.getElementById(`mde-tab-panel-${groupId}-${index + 1}`) ||
          doc.getElementById(`mde-tab-button-${groupId}-${index + 1}`),
      )
    )
    const tablist = document.createElement('div')
    tablist.slot = 'tablist'
    tablist.setAttribute('role', 'tablist')
    tablist.setAttribute('aria-label', host.dataset.label || 'Document tabs')
    const buttons = panels.map((panel, index) => {
      const panelId = `mde-tab-panel-${groupId}-${index + 1}`
      const buttonId = `mde-tab-button-${groupId}-${index + 1}`
      const button = createButton(
        panel.dataset.title || `Tab ${index + 1}`,
        null,
        () => selectTab(index, true),
        true,
      )
      button.id = buttonId
      button.setAttribute('role', 'tab')
      button.setAttribute('aria-controls', panelId)
      panel.id = panelId
      panel.setAttribute('role', 'tabpanel')
      panel.setAttribute('aria-labelledby', buttonId)
      panel.tabIndex = 0
      tablist.append(button)
      return button
    })

    let activeIndex
    function selectTab(selectedIndex, focus) {
      const previousIndex = activeIndex
      activeIndex = selectedIndex
      buttons.forEach((button, index) => {
        const selected = index === selectedIndex
        button.setAttribute('aria-selected', String(selected))
        button.tabIndex = selected ? 0 : -1
        panels[index].hidden = !selected
      })
      if (focus) buttons[selectedIndex].focus()
      if (previousIndex !== undefined && previousIndex !== selectedIndex)
        emitMdeEvent(host, 'mde-tab-change', {
          index: selectedIndex,
          previousIndex,
          title: buttons[selectedIndex].textContent,
          label: tablist.getAttribute('aria-label'),
        })
    }

    tablist.addEventListener('keydown', (event) => {
      const currentIndex = buttons.indexOf(event.target)
      if (currentIndex < 0) return
      let nextIndex
      if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
        const rtl = getComputedStyle(tablist).direction === 'rtl'
        const direction = (event.key === 'ArrowRight') !== rtl ? 1 : -1
        nextIndex = (currentIndex + direction + buttons.length) % buttons.length
      } else if (event.key === 'Home') nextIndex = 0
      else if (event.key === 'End') nextIndex = buttons.length - 1
      else return
      event.preventDefault()
      selectTab(nextIndex, true)
    })

    const slot = document.createElement('slot')
    slot.name = 'tablist'
    shadowRoot.prepend(slot)
    host.prepend(tablist)
    selectTab(0, false)
  },
  `:host{display:block;border:1px solid var(--mde-border,#e5e5ec);border-radius:9px;overflow:hidden}
::slotted(mde-tab){padding:14px}::slotted(mde-tab[hidden]){display:none}`,
)

defineComponent(
  'tab',
  undefined,
  ':host{display:block}:host([hidden]){display:none}',
)

defineComponent(
  'steps',
  (host) => {
    host.setAttribute('role', 'list')
    host.setAttribute('aria-label', host.dataset.label || 'Steps')
    Array.from(host.children)
      .filter((child) => child.localName === 'mde-step')
      .forEach((step, index) => {
        step.dataset.step = String(index + 1)
        step.setAttribute('role', 'listitem')
        step.setAttribute(
          'aria-label',
          step.dataset.title || `Step ${index + 1}`,
        )
      })
  },
  ':host{display:grid;gap:14px}',
)

defineComponent(
  'step',
  (host, shadowRoot) => {
    const title = host.dataset.title
    if (title) {
      const heading = document.createElement('strong')
      heading.textContent = title
      shadowRoot.prepend(heading)
    }
  },
  `:host{display:block;position:relative;padding-inline-start:42px;min-height:32px}
:host:before{content:attr(data-step);position:absolute;inset-inline-start:0;top:0;display:grid;place-items:center;width:28px;height:28px;border-radius:50%;background:var(--mde-accent,#7047e9);color:white;font-weight:650}
strong{display:block;margin-bottom:4px}`,
)
