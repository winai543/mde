import { X } from 'lucide'
import { defineComponent, createButton } from './shared.js'
import { emitMdeEvent } from '../events.js'

defineComponent(
  'image',
  function initializeImage(host, shadowRoot) {
    const image = host.querySelector('img')
    if (!image || image.closest('a')) return

    const dialog = document.createElement('dialog')
    const fullSizeImage = image.cloneNode()
    fullSizeImage.loading = 'eager'
    fullSizeImage.removeAttribute('src')
    const reportZoom = (open) =>
      emitMdeEvent(host, 'mde-image-zoom', {
        open,
        src: fullSizeImage.src,
        alt: image.alt,
      })
    const zoomButton = createButton('Zoom image', null, () => {
      fullSizeImage.src = image.src
      dialog.showModal()
      reportZoom(true)
    })
    zoomButton.replaceChildren(shadowRoot.querySelector('slot'))
    dialog.append(
      createButton('Close', X, () => dialog.close()),
      fullSizeImage,
    )
    dialog.onclick = () => dialog.close()
    dialog.addEventListener('close', () => reportZoom(false))

    const caption = document.createElement('small')
    caption.textContent = image.title || image.alt
    caption.toggleAttribute('data-alt-caption', !image.title)
    shadowRoot.append(zoomButton, caption, dialog)
  },
  `:host{display:inline-block;max-width:100%}button{padding:0;max-width:100%;cursor:zoom-in;display:block}::slotted(img){max-width:100%;height:auto;max-block-size:var(--mde-gallery-image-limit,none);object-fit:contain}small{display:block;text-align:center}small[data-alt-caption]{display:var(--mde-image-alt-caption-display,block)}dialog{background:white;color:black;border:none;border-radius:12px}dialog::backdrop{background:#111b}dialog img{display:block;max-width:85vw;max-height:80vh}`,
)
