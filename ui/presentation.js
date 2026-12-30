import { localId, registerHtml, uiTag } from './html.js'
import { registerSlides, slideTag, notesTag } from './presentation-slide.js'
import { deckTemplate } from './presentation-template.js'
import { openPresenter, printDeck } from './presentation-tools.js'
import { emitUiEvent } from './component.js'

const tag = 'mde-ui-presentation'
const safeKeys = [
  'ArrowLeft',
  'ArrowRight',
  'PageUp',
  'PageDown',
  'Home',
  'End',
  ' ',
  'Escape',
  'h',
]

function titleFor(slide, index) {
  return (
    slide?.dataset.title ||
    slide?.querySelector('h1,h2,h3')?.textContent?.trim() ||
    `Slide ${index + 1}`
  )
}

class MdePresentation extends HTMLElement {
  #deck

  connectedCallback() {
    this.#deck ??= new Presentation(this, this.attachShadow({ mode: 'open' }))
    this.#deck.connect()
  }

  disconnectedCallback() {
    this.#deck.disconnect()
  }
}

function slideNotes(slide) {
  if (!slide) return []
  const view = slide.querySelector(':scope > .mde-view') ?? slide
  return Array.from(view.children).filter((child) => uiTag(child) === notesTag)
}

class Presentation {
  constructor(host, root) {
    this.host = host
    this.root = root
  }

  #events
  #slides = []
  #index = 0
  #notes = false
  #overview = false
  #presenter
  #presenting = false
  #mode
  #inert = []
  #parts

  connect() {
    if (!this.#parts) {
      const root = this.root
      root.innerHTML = deckTemplate
      const hint = root.querySelector('.hint')
      hint.id = localId(root, 'shortcuts')
      root.querySelector('.stage').setAttribute('aria-describedby', hint.id)
      const find = (selector) => root.querySelector(selector)
      this.#parts = {
        title: find('.title'),
        stage: find('.stage'),
        slides: find('.slides'),
        slot: find('slot'),
        overview: find('.overview'),
        overviewButton: find('.overview-button'),
        notes: find('.notes'),
        presenter: find('.presenter'),
        print: find('.print'),
        present: find('.present'),
        hideControls: find('.hide-controls'),
        showControls: find('.show-controls'),
        previous: find('.previous'),
        next: find('.next'),
        counter: find('.counter'),
        progress: find('progress'),
        status: find('.status'),
        empty: find('.empty'),
      }
    }

    const doc = this.host.ownerDocument
    this.#events = new AbortController()
    const { signal } = this.#events
    const parts = this.#parts
    parts.title.textContent = this.host.dataset.title || 'Presentation'
    parts.slot.addEventListener('slotchange', () => this.#loadSlides(), {
      signal,
    })
    this.root.addEventListener('keydown', (event) => this.#keyboard(event), {
      signal,
    })
    doc.addEventListener(
      'fullscreenchange',
      () => {
        if (this.host.matches(':fullscreen')) {
          this.#presenting = true
          this.#update()
        } else if (
          this.#presenting &&
          !this.host.hasAttribute('data-expanded')
        ) {
          this.#finishPresenting()
        }
      },
      { signal },
    )
    doc.defaultView.addEventListener('hashchange', () => this.#openHash(), {
      signal,
    })
    parts.previous.onclick = () => this.#go(this.#index - 1, 'button')
    parts.next.onclick = () => this.#go(this.#index + 1, 'button')
    parts.overviewButton.onclick = () => this.#toggleOverview(!this.#overview)
    parts.notes.onclick = () => {
      this.#notes = !this.#notes
      this.#update()
    }
    parts.presenter.onclick = () => this.#openPresenter()
    parts.hideControls.onclick = () => this.#setControlsHidden(true)
    parts.showControls.onclick = () => this.#setControlsHidden(false)
    parts.present.onclick = () => {
      if (this.#presenting) void this.#exitPresentation()
      else void this.#startPresentation()
    }
    parts.print.onclick = async () => {
      if (this.#presenting) await this.#exitPresentation()
      try {
        emitUiEvent(this.host, 'mde-presentation-action', {
          action: 'print-request',
          index: this.#index,
        })
        if (this.host.isConnected) printDeck(this.host)
      } catch {
        this.#report('The browser could not open the print dialog.')
      }
    }
    this.#loadSlides()
  }

  disconnect() {
    this.#events?.abort()
    this.#presenter?.close()
    this.#presenter = undefined
    this.#presenting = false
    this.#mode = undefined
    this.host.removeAttribute('data-expanded')
    this.host.removeAttribute('data-controls-hidden')
    this.#releaseBackground()
  }

  #loadSlides() {
    const children = this.root.host
      ? this.#parts.slot.assignedElements()
      : Array.from(this.host.children)
    const slides = children.filter((slide) => uiTag(slide) === slideTag)
    if (
      this.#slides.length &&
      slides.length === this.#slides.length &&
      slides.every((slide, index) => slide === this.#slides[index])
    )
      return
    const previous = slides.indexOf(this.#slides[this.#index])
    this.#slides = slides
    this.#index =
      previous < 0
        ? Math.max(0, Math.min(this.#index, slides.length - 1))
        : previous
    const overview = this.#parts.overview
    overview.replaceChildren()
    slides.forEach((slide, index) => {
      const item = this.host.ownerDocument.createElement('button')
      item.type = 'button'
      const number = this.host.ownerDocument.createElement('small')
      number.textContent = `Slide ${index + 1}`
      item.append(
        number,
        this.host.ownerDocument.createTextNode(titleFor(slide, index)),
      )
      item.onclick = () => {
        this.#toggleOverview(false)
        this.#go(index, 'overview')
      }
      overview.append(item)
      slide.setAttribute('role', 'group')
      slide.setAttribute('aria-roledescription', 'slide')
      slide.setAttribute(
        'aria-label',
        `${index + 1} of ${slides.length}: ${titleFor(slide, index)}`,
      )
    })
    if (!this.#openHash()) this.#update()
  }

  #openHash() {
    const hash = this.host.ownerDocument.defaultView.location.hash.slice(1)
    if (!hash) return false
    let id
    try {
      id = decodeURIComponent(hash)
    } catch {
      return false
    }
    const index = this.#slides.findIndex(
      (slide) =>
        slide.id === id ||
        Array.from(slide.querySelectorAll('[id]')).some(
          (element) => element.id === id,
        ),
    )
    if (index < 0) return false
    this.#go(index, 'hash')
    return true
  }

  #update() {
    const parts = this.#parts
    const total = this.#slides.length
    const index = this.#index
    const activeSlide = this.#slides[index]
    this.#slides.forEach((slide, i) => {
      const active = i === index
      slide.toggleAttribute('data-inactive', !active)
      slide.inert = !active || this.#overview
      for (const note of slideNotes(slide))
        note.toggleAttribute(
          'data-visible',
          active && this.#notes && !this.#presenting,
        )
      if (active)
        parts.overview.children[i].setAttribute('aria-current', 'true')
      else parts.overview.children[i].removeAttribute('aria-current')
    })
    const hasNotes = slideNotes(activeSlide).length > 0
    parts.notes.disabled = !hasNotes || this.#presenting
    parts.notes.setAttribute(
      'aria-pressed',
      String(this.#notes && hasNotes && !this.#presenting),
    )
    parts.overviewButton.disabled = total < 2
    parts.overviewButton.setAttribute('aria-pressed', String(this.#overview))
    parts.presenter.disabled = !total
    parts.present.disabled = !total
    parts.print.disabled = !total
    parts.hideControls.hidden = !this.#presenting
    parts.showControls.hidden = !this.host.hasAttribute('data-controls-hidden')
    parts.previous.disabled = !total || index === 0
    parts.next.disabled = index + 1 >= total
    parts.present.textContent = this.#presenting
      ? 'Exit presentation'
      : 'Present'
    parts.counter.textContent = total
      ? `Slide ${index + 1} of ${total}`
      : '0 slides'
    parts.progress.max = Math.max(total, 1)
    parts.progress.value = total ? index + 1 : 0
    parts.empty.hidden = total > 0
    parts.overview.hidden = !this.#overview
    parts.slides.hidden = this.#overview
    this.#presenter?.update()
    const mode = {
      presenting: this.#presenting,
      overview: this.#overview,
      notesVisible:
        this.#notes && hasNotes && !this.#presenting && !this.#overview,
      controlsHidden: this.host.hasAttribute('data-controls-hidden'),
    }
    const previous = this.#mode
    this.#mode = mode
    if (
      previous &&
      Object.keys(mode).some((key) => mode[key] !== previous[key])
    )
      emitUiEvent(this.host, 'mde-presentation-mode', { ...mode })
  }

  #go(index, source) {
    if (!this.#slides.length) return
    const previousIndex = this.#index
    this.#index = Math.max(0, Math.min(index, this.#slides.length - 1))
    this.#parts.stage.scrollTop = 0
    this.#update()
    if (this.#index !== previousIndex)
      emitUiEvent(this.host, 'mde-slide-change', {
        index: this.#index,
        previousIndex,
        total: this.#slides.length,
        title: titleFor(this.#slides[this.#index], this.#index),
        source,
      })
  }

  #toggleOverview(open) {
    this.#overview = open && this.#slides.length > 1
    this.#update()
    if (this.#overview) this.#parts.overview.children[this.#index]?.focus()
    else this.#parts.stage.focus({ preventScroll: true })
  }

  #keyboard(event) {
    const key = event.key.length === 1 ? event.key.toLowerCase() : event.key
    if (
      event.defaultPrevented ||
      event.altKey ||
      event.ctrlKey ||
      event.metaKey ||
      !safeKeys.includes(key)
    )
      return
    const origin = event.composedPath()[0]
    if (
      origin.matches?.(
        'input, select, textarea, [contenteditable="true"], [role="slider"], [role="tab"]',
      )
    )
      return
    if (key === 'h') {
      if (!this.#presenting || event.repeat) return
      event.preventDefault()
      this.#setControlsHidden(!this.host.hasAttribute('data-controls-hidden'))
      return
    }
    if (key === 'Escape') {
      if (this.#overview) {
        event.preventDefault()
        this.#toggleOverview(false)
      } else if (this.#presenting && this.host.hasAttribute('data-expanded')) {
        event.preventDefault()
        void this.#exitPresentation()
      }
      return
    }
    if (
      this.#overview ||
      (event.key === ' ' && origin.matches?.('button, a, summary'))
    )
      return

    event.preventDefault()
    const direction =
      ['ArrowRight', 'PageDown'].includes(event.key) ||
      (event.key === ' ' && !event.shiftKey)
        ? 1
        : -1
    const target =
      event.key === 'Home'
        ? 0
        : event.key === 'End'
          ? this.#slides.length - 1
          : this.#index + direction
    this.#go(target, 'keyboard')
  }

  async #startPresentation() {
    this.#overview = false
    this.#parts.status.hidden = true
    if (this.host.requestFullscreen) {
      try {
        await this.host.requestFullscreen()
      } catch {
        // Embedded pages and some mobile browsers require the expanded view.
      }
    }
    if (!this.host.isConnected) return
    if (!this.host.matches(':fullscreen')) {
      this.host.setAttribute('data-expanded', '')
      this.#isolateBackground()
    }
    this.#presenting = true
    this.#update()
    this.#parts.stage.focus({ preventScroll: true })
  }

  async #exitPresentation() {
    if (this.host.matches(':fullscreen')) {
      try {
        await this.host.ownerDocument.exitFullscreen()
      } catch {
        this.#report('Use Escape to exit fullscreen.')
        return
      }
    }
    this.#finishPresenting()
  }

  #finishPresenting() {
    this.#presenting = false
    this.host.removeAttribute('data-expanded')
    this.host.removeAttribute('data-controls-hidden')
    this.#releaseBackground()
    this.#update()
    this.#parts.present.focus({ preventScroll: true })
  }

  #setControlsHidden(hidden) {
    this.host.toggleAttribute('data-controls-hidden', hidden)
    this.#update()
    this.#parts.stage.focus({ preventScroll: true })
  }

  #isolateBackground() {
    for (let branch = this.host; branch;) {
      const parent = branch.parentNode
      if (!parent || parent.nodeType === 9) break
      for (const sibling of parent.children) {
        if (sibling === branch || sibling.inert || !('inert' in sibling))
          continue
        sibling.inert = true
        this.#inert.push(sibling)
      }
      branch = parent.host ?? branch.parentElement
    }
  }

  #releaseBackground() {
    for (const element of this.#inert) element.inert = false
    this.#inert = []
  }

  #openPresenter() {
    this.#parts.status.hidden = true
    if (!this.#presenter || this.#presenter.closed) {
      this.#presenter = openPresenter(this.host.ownerDocument, {
        go: (direction) => this.#go(this.#index + direction, 'presenter'),
        read: () => this.#presenterState(),
      })
    }
    if (!this.#presenter) {
      this.#report(
        'The presenter window was blocked. Enable pop-ups or use Notes in the slide viewer.',
      )
      return
    }
    this.#presenter.update()
    this.#presenter.focus()
    emitUiEvent(this.host, 'mde-presentation-action', {
      action: 'presenter-open',
      index: this.#index,
    })
  }

  #presenterState() {
    const { index, total } = { index: this.#index, total: this.#slides.length }
    const slide = this.#slides[index]
    const notes = slideNotes(slide)
      .flatMap((note) =>
        Array.from(note.children, (block) => block.textContent.trim()),
      )
      .filter(Boolean)
      .join('\n\n')
    return {
      index,
      total,
      title: titleFor(slide, index),
      next:
        this.#slides[index + 1] && titleFor(this.#slides[index + 1], index + 1),
      notes,
    }
  }

  #report(message) {
    this.#parts.status.textContent = message
    this.#parts.status.hidden = false
  }
}

export const presentationPlugin = {
  name: tag,
  setup(context) {
    if (!customElements.get(tag)) customElements.define(tag, MdePresentation)
    context.registerBlockDirective('presentation', tag, {
      attributes: {
        title: {},
        theme: { values: ['indigo', 'ocean', 'forest', 'mono'] },
        ratio: { values: ['16:9', '4:3'] },
      },
    })
    registerHtml(context, 'presentation', (host, root) => {
      const deck = new Presentation(host, root)
      deck.connect()
      return () => deck.disconnect()
    })
    registerSlides(context)
  },
}
