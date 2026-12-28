export function emitMdeEvent(target, type, detail) {
  target.dispatchEvent(
    new CustomEvent(type, { detail, bubbles: true, composed: true }),
  )
}
