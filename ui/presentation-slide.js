import { uiTag } from './html.js'
import { component, directive, fillText } from './component.js'

export const slideTag = 'mde-ui-slide'
export const notesTag = 'mde-ui-speaker-notes'

const Slide = component(
  `
  <style>
    :host { display: block; min-inline-size: 0; container-type: inline-size; }
    :host([data-inactive]) { display: none; }
    :host, * { box-sizing: border-box; }
    article {
      position: relative;
      isolation: isolate;
      display: grid;
      align-content: start;
      gap: clamp(.6rem, 2cqi, 1.8rem);
      min-block-size: 0;
      aspect-ratio: var(--deck-ratio, 16 / 9);
      padding: clamp(1.1rem, 5cqi, 4rem);
      overflow: auto;
      border: 1px solid var(--deck-line);
      border-radius: var(--deck-slide-radius, 1rem);
      background: var(--deck-panel, white);
      color: var(--deck-ink, #1b1b31);
      --mde-text: var(--deck-ink, #1b1b31);
      --mde-heading: var(--deck-ink, #1b1b31);
      --mde-muted: var(--deck-muted, #565666);
      --mde-accent: var(--deck-accent, #6338c3);
      --mde-border: var(--deck-line, #dedee7);
      --mde-panel: var(--deck-panel, white);
      --mde-size: clamp(.94rem, 2.6cqi, 1.45rem);
      --mde-leading: 1.55;
      font-size: var(--mde-size);
    }
    h2, p { margin: 0; overflow-wrap: anywhere; }
    h2 {
      max-inline-size: 24ch;
      font-size: clamp(1.5rem, 4.8cqi, 3.55rem);
      line-height: 1.18;
      letter-spacing: -.038em;
      color: var(--deck-ink, #1b1b31);
    }
    .subtitle {
      max-inline-size: 53ch;
      margin-block-start: .35em;
      color: var(--deck-muted, #565666);
    }
    .body { min-inline-size: 0; }
    .body ::slotted(:first-child) { margin-block-start: 0 !important; }
    .body ::slotted(:last-child) { margin-block-end: 0 !important; }
    :host(:is([data-layout="cover"], [data-layout="section"])) article {
      align-content: center;
      background:
        radial-gradient(ellipse at 95% 0%, var(--deck-glow, #e4d9ff), transparent 66%),
        linear-gradient(145deg, var(--deck-panel, white) 12%, var(--deck-surface, #f3eeff));
    }
    :host(:is([data-layout="cover"], [data-layout="section"])) h2 {
      max-inline-size: 18ch;
      font-size: clamp(2.1rem, 7.8cqi, 5.5rem);
      line-height: 1.09;
    }
    :host([data-layout="section"]) article { text-align: center; justify-items: center; }
    :host([data-layout="section"]) .subtitle { margin-inline: auto; }
    :host([data-layout="cover"]) header::before {
      content: '';
      display: block;
      inline-size: clamp(2.5rem, 8cqi, 6rem);
      block-size: .28rem;
      margin-block-end: clamp(.7rem, 2cqi, 1.45rem);
      border-radius: 1rem;
      background: var(--deck-accent, #6338c3);
    }
    :host([data-tone="accent"]) article { background: var(--deck-surface, #f3eeff); }
    :host([data-tone="contrast"]) article {
      --deck-ink: #f5f4ff;
      --deck-muted: #d5d4e8;
      --deck-panel: #242333;
      --deck-surface: #2e2845;
      --deck-line: #4d4567;
      --deck-accent: #c4a9ff;
      color-scheme: dark;
      background: radial-gradient(ellipse at 100% 0%, #4c356a, transparent 68%), #242333;
    }
    :host(:is([data-layout="split"], [data-layout="visual"])) .body {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: clamp(.65rem, 2.3cqi, 2rem);
    }
    :host([data-layout="visual"]) .body {
      grid-template-columns: minmax(0, 2fr) minmax(0, 3fr);
      align-items: center;
    }
    :host(:is([data-layout="split"], [data-layout="visual"])) .body ::slotted(:not(mde-ui-slide-column)) {
      grid-column: 1 / -1;
    }
    @media screen {
      @container (width < 32rem) {
        :host article { aspect-ratio: auto; min-block-size: 14rem; }
        :host(:is([data-layout="split"], [data-layout="visual"])) .body {
          grid-template-columns: minmax(0, 1fr);
        }
      }
    }
    @media print {
      :host([data-inactive]) { display: block; }
      :host article {
        display: block;
        padding: 3rem;
        overflow: visible;
        break-inside: avoid;
        border-width: var(--deck-print-slide-border, 1px);
        border-radius: 0;
        --mde-size: 1.25rem;
        print-color-adjust: exact;
        -webkit-print-color-adjust: exact;
      }
      h2 { font-size: 3rem; }
      header:not([hidden]) + .body { margin-block-start: 1.15rem; }
      :host(:is([data-layout="cover"], [data-layout="section"])) article {
        display: flex;
        flex-direction: column;
        justify-content: center;
        gap: 0;
      }
      :host(:is([data-layout="cover"], [data-layout="section"])) h2 { font-size: 4.5rem; }
      /* Use a print-specific flow for columns inside paginated Shadow DOM. */
      :host(:is([data-layout="split"], [data-layout="visual"])) .body {
        --print-column-gap: 1.5rem;
        display: flex;
        flex-wrap: wrap;
        gap: var(--print-column-gap);
      }
      .body ::slotted(mde-ui-slide-column) {
        flex: 0 0 calc((100% - var(--print-column-gap)) * .5);
      }
      :host([data-layout="visual"]) .body ::slotted(mde-ui-slide-column) {
        flex-basis: calc((100% - var(--print-column-gap)) * .6);
      }
      :host([data-layout="visual"]) .body ::slotted(mde-ui-slide-column:first-of-type) {
        flex-basis: calc((100% - var(--print-column-gap)) * .4);
      }
      :host(:is([data-layout="split"], [data-layout="visual"])) .body ::slotted(:not(mde-ui-slide-column)) {
        flex: 0 0 100%;
      }
    }
  </style>
  <article>
    <header><h2></h2><p class="subtitle"></p></header>
    <div class="body"><slot></slot></div>
  </article>
  <slot name="speaker-notes"></slot>
  `,
  (root, host) => {
    const { title, subtitle } = host.dataset
    fillText(root, { h2: title, '.subtitle': subtitle })
    root.querySelector('header').hidden = !title && !subtitle
    for (const notes of host.children)
      if (uiTag(notes) === notesTag) notes.slot = 'speaker-notes'
  },
)

const Column = component(`
  <style>
    :host { display: block; min-inline-size: 0; overflow-wrap: anywhere; }
    ::slotted(:first-child) { margin-block-start: 0 !important; }
    ::slotted(:last-child) { margin-block-end: 0 !important; }
  </style>
  <slot></slot>
`)

const Notes = component(`
  <style>
    :host { display: none; margin-block-start: .75rem; }
    :host([data-visible]) { display: block; }
    aside {
      padding: .8rem 1rem;
      border: 1px solid var(--deck-line, #dedee7);
      border-inline-start: .2rem solid var(--deck-accent, #6338c3);
      border-radius: .65rem;
      background: var(--deck-panel, white);
      color: var(--deck-ink, #1b1b31);
    }
    strong { display: block; margin-bottom: .4em; }
    ::slotted(:first-child) { margin-block-start: 0 !important; }
    ::slotted(:last-child) { margin-block-end: 0 !important; }
    @media print { :host([data-visible]) { display: none; } }
  </style>
  <aside aria-label="Speaker notes"><strong>Speaker notes</strong><slot></slot></aside>
`)

export function registerSlides(context) {
  directive('slide', Slide, {
    title: {},
    subtitle: {},
    layout: { values: ['cover', 'content', 'split', 'visual', 'section'] },
    tone: { values: ['neutral', 'accent', 'contrast'] },
  }).setup(context)
  directive('slide-column', Column, {}).setup(context)
  directive('speaker-notes', Notes, {
    email: { values: ['true', 'false'] },
  }).setup(context)
}
