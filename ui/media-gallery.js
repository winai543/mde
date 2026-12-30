import { uiTag } from './html.js'
import { component, directive, emitUiEvent } from './component.js'
import { controlStyles } from './form-controls.css.js'

const Gallery = component(
  `<style>
    ${controlStyles}
    :host { display: block; container-type: inline-size; margin-block: 1.1em; }
    .gallery {
      --gallery-stage-height: clamp(10rem, 47cqw, 22rem);
      --mde-gallery-image-limit: calc(var(--gallery-stage-height) - 3.25rem);
      --mde-image-alt-caption-display: none;
      display: grid;
      gap: .75em;
      min-inline-size: 0;
      padding: clamp(.65rem, 2vw, 1rem);
      border: 1px solid var(--mde-border, #dedee7);
      border-radius: .85em;
      background: var(--mde-panel, Canvas);
    }
    .title { margin: 0; color: var(--mde-heading, inherit); font-weight: 650; line-height: 1.4; }
    .stage {
      display: grid;
      place-content: center stretch;
      min-block-size: var(--gallery-stage-height);
      min-inline-size: 0;
      padding: .6em;
      border-radius: .6em;
      background: color-mix(in srgb, var(--mde-panel, Canvas) 93%, var(--mde-accent, #7047e9));
      text-align: center;
    }
    .footer {
      display: grid;
      grid-template-areas: "status controls";
      grid-template-columns: minmax(0, 1fr) auto;
      align-items: center;
      gap: .5em .8em;
    }
    .controls { grid-area: controls; display: flex; flex-wrap: wrap; justify-content: flex-end; gap: .35em; }
    .controls button { min-block-size: 2.75rem; font-size: .875em; }
    .controls button:hover:not([aria-disabled=true]) { background: var(--mde-tint, Canvas); }
    .controls[hidden], .title[hidden], .stage[hidden], .description[hidden] { display: none; }
    .status {
      grid-area: status;
      margin: 0;
      color: var(--mde-muted, inherit);
      font-size: .9em;
      line-height: 1.5;
      overflow-wrap: anywhere;
    }
    button[aria-disabled=true] { opacity: .6; cursor: default; }
    .gallery:focus-visible { outline: 2px solid var(--mde-accent, #7047e9); outline-offset: 2px; }
    ::slotted([data-mde-gallery-slide]) {
      margin: 0 !important;
      min-inline-size: 0;
      max-inline-size: 100% !important;
      text-align: center;
    }
    ::slotted([data-mde-gallery-slide][hidden]) { display: none !important; }
    @container (max-width: 26rem) {
      .footer { grid-template-areas: "status" "controls"; grid-template-columns: minmax(0, 1fr); }
      .controls { justify-content: space-between; }
    }
  </style>
  <div class="gallery" role="region">
    <p class="title"></p>
    <div class="description" hidden><slot></slot></div>
    <div class="stage" hidden><slot name="gallery-slide"></slot></div>
    <div class="footer">
      <p class="status" role="status" aria-atomic="true"></p>
      <div class="controls" hidden>
        <button type="button" class="previous"></button>
        <button type="button" class="next"></button>
      </div>
    </div>
  </div>`,
  (root, host) => {
    const { dataset } = host
    const lang =
      dataset.lang ||
      host.closest('[lang]')?.lang ||
      host.ownerDocument.documentElement.lang
    const th = lang?.toLowerCase().split('-')[0] === 'th'
    const region = root.querySelector('.gallery')
    const title = root.querySelector('.title')
    const status = root.querySelector('.status')
    title.textContent = dataset.title || ''
    title.hidden = !title.textContent
    region.setAttribute(
      'aria-label',
      dataset.title || (th ? 'แกลเลอรี' : 'Image gallery'),
    )
    if (lang) region.lang = lang

    const slides = Array.from(host.children).flatMap((element) => {
      if (element.hidden) return []
      if (uiTag(element) === 'mde-ui-picture') {
        return [
          {
            element,
            label: element.dataset.alt || element.dataset.title || '',
          },
        ]
      }
      if (!element.matches('mde-paragraph,mde-image,p')) return []
      const images = element.querySelectorAll('img')
      if (images.length !== 1 || element.textContent.trim()) return []
      return [{ element, label: images[0].alt || images[0].title }]
    })
    for (const { element } of slides) {
      element.dataset.mdeGallerySlide = ''
      element.slot = 'gallery-slide'
    }
    const description = root.querySelector('.description')
    const updateDescription = () => {
      description.hidden = !(
        root.host
          ? description.querySelector('slot').assignedElements()
          : Array.from(host.children).filter((element) => !element.slot)
      ).some((element) => !element.hidden)
    }
    description.addEventListener('slotchange', updateDescription)
    updateDescription()
    if (!slides.length) {
      status.textContent = th
        ? 'แกลเลอรีนี้ยังไม่มีรูป'
        : 'This gallery has no images.'
      return
    }

    let index = 0
    root.querySelector('.stage').hidden = false
    const previous = root.querySelector('.previous')
    const next = root.querySelector('.next')
    previous.textContent = dataset.prevLabel || (th ? 'ก่อนหน้า' : 'Previous')
    next.textContent = dataset.nextLabel || (th ? 'ถัดไป' : 'Next')
    const wrap = dataset.wrap === 'true'
    root.querySelector('.controls').hidden = slides.length < 2
    if (slides.length > 1) region.tabIndex = 0

    function show() {
      for (const [position, { element }] of slides.entries())
        element.hidden = position !== index
      const count = th
        ? `รูป ${index + 1} จาก ${slides.length}`
        : `Image ${index + 1} of ${slides.length}`
      status.textContent = slides[index].label
        ? count + ' · ' + slides[index].label
        : count
      previous.setAttribute('aria-disabled', String(!wrap && index === 0))
      next.setAttribute(
        'aria-disabled',
        String(!wrap && index === slides.length - 1),
      )
    }

    function go(target) {
      if (wrap) target = (target + slides.length) % slides.length
      if (target === index || target < 0 || target >= slides.length) return
      const previousIndex = index
      index = target
      show()
      emitUiEvent(host, 'mde-gallery-change', {
        id: dataset.id ?? '',
        index,
        previousIndex,
        total: slides.length,
        label: slides[index].label,
      })
    }

    previous.addEventListener('click', () => go(index - 1))
    next.addEventListener('click', () => go(index + 1))
    region.addEventListener('keydown', (event) => {
      if (
        slides.length < 2 ||
        ![region, previous, next].includes(event.composedPath()[0])
      )
        return
      const target = {
        ArrowLeft: index - 1,
        ArrowRight: index + 1,
        Home: 0,
        End: slides.length - 1,
      }[event.key]
      if (typeof target !== 'number') return
      event.preventDefault()
      go(target)
    })
    show()
  },
)

export const galleryPlugin = directive('gallery', Gallery, {
  id: {},
  title: {},
  lang: {},
  'prev-label': {},
  'next-label': {},
  wrap: { values: ['true', 'false'] },
})
