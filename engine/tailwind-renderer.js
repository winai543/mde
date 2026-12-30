import { renderHtml } from './html-renderer.js'
import './tailwind-renderer.css'

const utilityClasses = [
  ['h1', 'tw:text-4xl! tw:sm:text-5xl! tw:font-extrabold! tw:tracking-tight! tw:text-balance'],
  ['h2', 'tw:text-2xl! tw:font-bold! tw:tracking-tight!'],
  ['h3', 'tw:text-xl! tw:font-semibold!'],
  ['h4, h5, h6', 'tw:font-semibold!'],
  ['p.mde-paragraph, blockquote', 'tw:leading-relaxed! tw:text-pretty'],
  ['a.mde-link', 'tw:underline-offset-4 tw:hover:decoration-2'],
  ['.mde-button > a', 'tw:rounded-lg! tw:shadow-sm'],
  [
    '.mde-callout, .mde-notice, .mde-card, .mde-ui-hero, .mde-details, .mde-disclosure',
    'tw:rounded-xl!',
  ],
  ['.mde-tabs, .mde-table, .mde-code-block', 'tw:rounded-xl!'],
  ['.mde-table th, .mde-ui-data-table th', 'tw:font-semibold! tw:tracking-wide!'],
  ['.mde-table td, .mde-ui-data-table td', 'tw:tabular-nums'],
  ['.mde-heading :is(h1, h2, h3, h4, h5, h6)', 'tw:min-w-0 tw:wrap-anywhere'],
  [
    ':is(a, button, summary, input, select, textarea):not([disabled])',
    'tw:focus-visible:outline-2 tw:focus-visible:outline-offset-2 tw:focus-visible:outline-[var(--accent)]',
  ],
]

export const tailwindRenderer = {
  name: 'mde-renderer-tailwind',
  setup({ registerRenderer, afterRender }) {
    registerRenderer({
      name: 'tailwind',
      render: renderHtml,
      componentFallback: 'html',
    })
    afterRender(({ root, renderer }) => {
      if (renderer !== 'tailwind') return
      root.dataset.mdeRenderer = 'tailwind'
      root.classList.add('tw:antialiased')
      for (const [selector, classes] of utilityClasses) {
        const tokens = classes.split(' ')
        for (const element of root.querySelectorAll(selector))
          element.classList.add(...tokens)
      }
    })
  },
}
