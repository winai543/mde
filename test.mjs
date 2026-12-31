import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { chromium } from 'playwright'
import { createServer } from 'vite'
import assert from 'node:assert/strict'
import { createEngine } from '@winai/mde'
import { mjmlRenderer } from '@winai/mde/renderers/mjml'

const mail = createEngine().use(mjmlRenderer)
const emailSource = [
  '---', 'title: News', 'preview: Weekly summary', '---',
  '# Updates', '', '![Photo](news.jpg)', '', '::: callout {type=tip}',
  'A **strong** message', ':::', '', '::: card {title="Details"}',
  '', '```dataset private', 'sensitive-row', '```', ':::', '',
  '::: button {href="javascript:alert(1)" title="Unsafe"}', ':::',
  '', '```chart', '{}', '```',
].join('\n')
const email = await mail.renderTo(emailSource, {
  renderer: 'mjml', assetBase: 'https://example.org/images/', images: { 23: 'chart.png' },
})
assert.match(email.mjml, /<mj-title>News<\/mj-title>/)
assert.match(email.html, /https:\/\/example.org\/images\/news.jpg/)
assert.match(email.html, /chart.png/)
assert.doesNotMatch(email.html, /javascript:|sensitive-row|<script/i)
assert.deepEqual(email.diagnostics.map(entry => entry.code), ['unsupported-component', 'email-url'])
const newsletter = await mail.renderTo(
  [
    '---', 'assetBase: https://example.org/news/', '---',
    '::: button {href="article?a=1&b=2"}', 'Read more', ':::',
    '', '::: speaker-notes', 'private notes', ':::',
    '', '```dataset{1}', 'private data', '```',
  ].join('\n'),
  { renderer: 'mjml' },
)
assert.ok(newsletter.html.includes('https://example.org/news/article?a=1&amp;b=2'))
assert.doesNotMatch(newsletter.html, /private notes|private data/)

const staticEmailExamples = [
  ['project-dashboard', ['Total tasks', 'Estimated workdays', '<th scope="col"', '<td style=']],
  ['survey-dashboard', [`Gauge: <strong>${(4.33).toLocaleString()}</strong> (0–5) · Target: ${(4.5).toLocaleString()}`]],
  ['forms-and-dialogs', ['For questions or feedback, prepare your contact details', 'Preferred reply channel', 'The document is ready for review.']],
  ['presentation', ['Guides should lead to outcomes']],
  ['media-ui', ['This clip plays two short pulses', 'Shows the lake on narrow screens', 'mde-ui.png']],
  ['codes-ui', ['Event check-in', 'https://example.com/check-in', 'MDE-2027-001', '5901234123457']],
  ['email-product-update', ['A clearer view of your work', 'Explore what’s new', 'Unsubscribe']],
  ['email-workshop-invitation', ['Build a better project brief', 'Reserve my seat', 'What should I bring?', 'Unsubscribe']],
  ['email-otp', ['Your Fieldnote sign-in code', '482731', 'Expires in 10 minutes']],
]
for (const [example, expected] of staticEmailExamples) {
  const source = await readFile(new URL(`./examples/${example}.md`, import.meta.url), 'utf8')
  const { html } = await mail.renderTo(source, {
    renderer: 'mjml',
    webUrl: 'https://example.org/report',
    assetBase: 'https://example.org/',
  })
  for (const fragment of expected)
    assert.ok(html.includes(fragment), `${example} email should contain ${fragment}`)
  assert.doesNotMatch(html, /<form\b|<input\b(?! class="mj-accordion-checkbox")|<script\b/i)
}
const codeEmail = await mail.renderTo(
  '::: qrcode {value="https://example.org/check-in" label="Check-in code"}\n:::',
  { renderer: 'mjml', images: { 1: 'https://example.org/check-in.png' } },
)
assert.deepEqual(codeEmail.diagnostics, [])
assert.match(codeEmail.mjml, /<mj-image src="https:\/\/example\.org\/check-in\.png" alt="Check-in code"/)
assert.match(codeEmail.html, /<code>https:\/\/example\.org\/check-in<\/code>/)
const codeTextEmail = await mail.renderTo(
  '::: barcode {value="MDE-2027-001" label="Registration ID"}\n:::',
  { renderer: 'mjml' },
)
assert.match(codeTextEmail.html, /<code>MDE-2027-001<\/code>/)
assert.doesNotMatch(codeTextEmail.mjml, /<mj-image\b/)
const salesEmail = await mail.renderTo(
  await readFile(new URL('./examples/sales-dashboard.md', import.meta.url), 'utf8'),
  { renderer: 'mjml', webUrl: 'https://example.org/sales' },
)
assert.deepEqual(salesEmail.diagnostics, [])
assert.match(salesEmail.html, /\$11,650/)
assert.match(salesEmail.html, /<h3[^>]*>Order details<\/h3>/)
assert.equal(salesEmail.html.match(/<th scope="row"[^>]*>order<\/th>/g)?.length, 10)
assert.match(salesEmail.html, /S-001[\s\S]+S-010/)
assert.match(salesEmail.mjml, /<mj-button href="https:\/\/example\.org\/sales">Open interactive dashboard<\/mj-button>/)
assert.doesNotMatch(salesEmail.html, /Filter by month|Click a bar|order,month,region,channel,revenue|<select\b/)

const presentationSource = await readFile(new URL('./examples/presentation.md', import.meta.url), 'utf8')
const presentationEmail = await mail.renderTo(presentationSource, {
  renderer: 'mjml',
  webUrl: 'https://example.org/deck',
})
assert.deepEqual(presentationEmail.diagnostics, [])
assert.match(presentationEmail.html, /<h3[^>]*>Launching the Documentation Hub<\/h3>/)
assert.match(presentationEmail.html, /<h3[^>]*>Decisions for today<\/h3>/)
assert.match(presentationEmail.html, /What readers need to do[\s\S]+What we will measure/)
assert.match(presentationEmail.html, /aria-label="Three-week plan"[\s\S]+Revise drafts and review content[\s\S]+Open internal team beta[\s\S]+Publish and gather feedback/)
assert.match(presentationEmail.mjml, /<mj-button href="https:\/\/example\.org\/deck">View presentation online<\/mj-button>/)
assert.doesNotMatch(presentationEmail.html, /Start with the real problem|Leave time for questions|Speaker notes/)
const publicNotesEmail = await mail.renderTo(presentationSource.replace(
  ':::: speaker-notes\nStart', ':::: speaker-notes {email=true}\nStart',
), { renderer: 'mjml' })
assert.match(publicNotesEmail.html, /Speaker notes[\s\S]+Start with the real problem/)
assert.doesNotMatch(publicNotesEmail.html, /Leave time for questions/)

const flowEmail = await mail.renderTo('```flow\nDraft -> Review → Publish\n```', {
  renderer: 'mjml',
})
assert.match(flowEmail.html, /aria-label="Flow steps"[\s\S]+>Draft<\/td>[\s\S]+>Review<\/td>[\s\S]+>Publish<\/td>/)
assert.equal(flowEmail.mjml.match(/class="mde-email-flow-down"/g)?.length, 2)
assert.equal(flowEmail.mjml.match(/class="mde-email-flow-right"/g)?.length, 2)
assert.deepEqual(flowEmail.diagnostics, [])
const stackedFlow = await mail.renderTo(
  '::: card {title="Workflow"}\n\n```flow\nOne → <img src=x>\n```\n\n:::\n\n' +
  '```flow\nOne -> Two -> Three -> Four -> Five\n```',
  { renderer: 'mjml' },
)
assert.doesNotMatch(stackedFlow.html, /mde-email-flow-row|<img\b/)
assert.match(stackedFlow.html, /&lt;img src=x&gt;/)
assert.equal(stackedFlow.mjml.match(/class="mde-email-flow-down"/g)?.length, 5)
const flowSnapshot = await mail.renderTo('```flow\nDraft -> Review\n```', {
  renderer: 'mjml',
  images: { 1: 'https://example.org/flow.png' },
})
assert.match(flowSnapshot.mjml, /<mj-image src="https:\/\/example.org\/flow\.png"/)
assert.doesNotMatch(flowSnapshot.mjml, /Flow steps/)
const mathEmail = await mail.renderTo(
  String.raw`Inline $E=mc^2$

$$
\int_0^1 x^2\,dx = \frac{1}{3}
$$ (1)

` + '\n```mermaid\nflowchart LR\n  A[Markdown] --> B[Parser]\n  B --> C[Web Components]\n```',
  { renderer: 'mjml' },
)
assert.deepEqual(mathEmail.diagnostics, [])
assert.match(mathEmail.html, /<i>c<\/i><sup>2<\/sup>/)
assert.match(mathEmail.html, /∫<sub>0<\/sub><sup>1<\/sup>[\s\S]+<sup>1<\/sup>⁄<sub>3<\/sub><\/span> \(1\)/)
assert.match(mathEmail.html, /aria-label="Flow steps"[\s\S]+Markdown<\/td>[\s\S]+Parser<\/td>[\s\S]+Web Components<\/td>/)
assert.doesNotMatch(mathEmail.html, /\\int|<math\b|<script\b/)
const complexMath = String.raw`$$
\begin{pmatrix}1&2\\3&4\end{pmatrix}
$$`
const fallbackMath = await mail.renderTo(complexMath, { renderer: 'mjml' })
assert.equal(fallbackMath.diagnostics[0]?.code, 'email-math')
assert.match(fallbackMath.html, /<code[^>]*>\\begin\{pmatrix\}1&amp;2/)
const mathSnapshot = await mail.renderTo(complexMath, {
  renderer: 'mjml', images: { 1: 'https://example.org/matrix.png' },
})
assert.deepEqual(mathSnapshot.diagnostics, [])
assert.match(mathSnapshot.mjml, /<mj-image src="https:\/\/example\.org\/matrix\.png"/)
const branchEmail = await mail.renderTo('```mermaid\nflowchart LR\nA --> B\nA --> C\n```', {
  renderer: 'mjml',
  webUrl: 'https://example.org/diagram',
})
assert.doesNotMatch(branchEmail.html, /aria-label="Flow steps"/)
assert.match(branchEmail.mjml, /href="https:\/\/example\.org\/diagram">View mermaid online/)
const tourSource = await readFile(new URL('./tour.md', import.meta.url), 'utf8')
const calculatorSource = tourSource.slice(
  tourSource.indexOf('::::: demo'),
  tourSource.indexOf('## More to explore'),
)
const calculatorEmail = await mail.renderTo(calculatorSource, {
  renderer: 'mjml',
  webUrl: 'https://example.org/mde/',
})
assert.deepEqual(calculatorEmail.diagnostics, [])
assert.match(calculatorEmail.html, /Launch page estimate[\s\S]+\$2,880/)
assert.match(calculatorEmail.html, /Quick fix[\s\S]+\$720[\s\S]+Full site[\s\S]+\$7,680/)
assert.match(calculatorEmail.html, /10% contingency adds <strong>\$288<\/strong>[\s\S]+<strong>\$3,168<\/strong>/)
assert.doesNotMatch(calculatorEmail.mjml.split('<mj-body')[1], /<mj-button\b|<a\b/)
assert.doesNotMatch(calculatorEmail.mjml + calculatorEmail.html, /<script\b|<input\b|<iframe\b|updateQuote|data-hours/)
const linkedDemo = await mail.renderTo(
  '::: demo {title="Example" href="https://example.org/demo"}\nA plain description.\n\n```js\nalert("Demo source")\n```\n:::',
  { renderer: 'mjml' },
)
assert.deepEqual(linkedDemo.diagnostics, [])
assert.match(linkedDemo.html, /A plain description\./)
assert.match(linkedDemo.mjml, /<a href="https:\/\/example\.org\/demo"[^>]*>View demo online<\/a>/)
assert.doesNotMatch(linkedDemo.mjml.split('<mj-body')[1], /<mj-button\b/)
assert.doesNotMatch(linkedDemo.html, /Demo source/)
const demoLinkFallback = await mail.renderTo('::: demo\n```js\nalert("Demo source")\n```\n:::', {
  renderer: 'mjml',
  webUrl: 'https://example.org/demo',
})
assert.deepEqual(demoLinkFallback.diagnostics, [])
assert.match(demoLinkFallback.html, /<a href="https:\/\/example\.org\/demo"[^>]*>View demo online<\/a>/)
const formsEmail = await mail.renderTo(
  await readFile(new URL('./examples/forms-and-dialogs.md', import.meta.url), 'utf8'),
  { renderer: 'mjml', webUrl: 'https://example.org/forms' },
)
assert.deepEqual(formsEmail.diagnostics, [])
assert.match(formsEmail.html, /<strong>Topic<\/strong> <span[^>]*>Required<\/span><p[^>]*>Single choice · Options: Question, Send feedback/)
assert.match(formsEmail.html, /Multiline text · Up to 500 characters/)
assert.match(formsEmail.html, /File upload · Multiple files allowed · Accepted formats: images, \.pdf/)
assert.match(formsEmail.html, /Number · Minimum 1 · Maximum 10/)
assert.match(formsEmail.html, /Numeric range · Minimum 0 · Maximum 100 · Step 5/)
assert.doesNotMatch(formsEmail.mjml.split('<mj-body')[1], /<mj-button\b|<a\b/)
assert.match(formsEmail.html, /<strong>Rename project<\/strong><br\s*\/>Enter a display name/)
assert.match(formsEmail.html, /Expected input: Project name · Required/)
assert.doesNotMatch(formsEmail.html, /Test confirmation|Enter project name|View dialog online/)
const dialogEmail = await mail.renderTo(
  ':confirm[Confirm]{message="Review the settings."}\n\n' +
  ':prompt[Reply]{message="Enter a value." input-label="Team name" href="https://example.org/reply"}',
  { renderer: 'mjml', webUrl: 'https://example.org/' },
)
assert.deepEqual(dialogEmail.diagnostics, [])
assert.match(dialogEmail.html, /Expected input: Team name/)
assert.match(dialogEmail.html, /<a href="https:\/\/example\.org\/reply"[^>]*>View dialog online<\/a>/)
assert.doesNotMatch(dialogEmail.html, /href="https:\/\/example\.org\/"/)
const linkedFormEmail = await mail.renderTo(
  '::: form {title="Contact form" href="https://example.org/contact"}\nSend a question or feedback.\n:::',
  { renderer: 'mjml' },
)
assert.deepEqual(linkedFormEmail.diagnostics, [])
assert.match(linkedFormEmail.html, /<a href="https:\/\/example\.org\/contact"[^>]*>Open Contact form online<\/a>/)
assert.doesNotMatch(formsEmail.mjml + formsEmail.html,
  /<form\b|<input\b|<select\b|<textarea\b|httpbin\.org\/post|Sample password|mde-playground|mde-form-check|New project|Try entering an email/,
)
const mediaEmail = await mail.renderTo(
  await readFile(new URL('./examples/media-ui.md', import.meta.url), 'utf8'),
  { renderer: 'mjml', defaultAssetBase: 'https://example.org/mde/' },
)
assert.deepEqual(mediaEmail.diagnostics, [])
assert.equal(mediaEmail.mjml.match(/<mj-image src="https:\/\/example\.org\/mde\/lake\.png"/g)?.length, 2)
assert.match(mediaEmail.mjml, /<mj-image [^>]+mde-ui\.png"[^>]+href="https:\/\/example\.org\/mde\/media\/preview\.mp4"/)
assert.match(mediaEmail.mjml, /href="https:\/\/example\.org\/mde\/media\/preview\.vtt"[^>]*>Captions \(English\)/)
assert.doesNotMatch(mediaEmail.html, /<(?:audio|video|iframe|picture)\b|preview\.webm|mde-ui\.webp/)
const uiEmail = await mail.renderTo(
  await readFile(new URL('./examples/mde-ui.md', import.meta.url), 'utf8'),
  { renderer: 'mjml' },
)
assert.match(uiEmail.html, /<mark[^>]*>saved locally<\/mark>/)
assert.match(uiEmail.html, /href="#release-timeline"/)
assert.match(uiEmail.html, /id="release-timeline"/)
assert.match(uiEmail.html, /aria-label="Documentation milestones"[\s\S]+2026-12-12[\s\S]+Draft ready[\s\S]+Review the quick-start guide[\s\S]+2026-12-28[\s\S]+Public launch/)
assert.match(uiEmail.html, /<span[^>]*>Use the offline export<\/span>\./)
assert.deepEqual(uiEmail.diagnostics, [])
const privateSpoilerSource =
  '# Quiz :spoiler[Hidden heading answer]\n\n' +
  'Hint: :spoiler[**Hidden inline answer**]{label="Reveal hint"}.\n\n' +
  '![Photo :spoiler[Hidden alt answer]](https://example.org/quiz.png)'
const privateSpoiler = await mail.renderTo(privateSpoilerSource, { renderer: 'mjml' })
assert.deepEqual(privateSpoiler.diagnostics, [])
assert.match(privateSpoiler.mjml, /<mj-title>Quiz Spoiler hidden<\/mj-title>/)
assert.match(privateSpoiler.mjml, /alt="Photo Spoiler hidden"/)
assert.match(privateSpoiler.html, /Hint: <span[^>]*>Spoiler hidden<\/span>/)
assert.doesNotMatch(privateSpoiler.mjml + privateSpoiler.html, /Hidden (?:heading|inline|alt) answer/)
const linkedSpoiler = await mail.renderTo(privateSpoilerSource, {
  renderer: 'mjml',
  webUrl: 'https://example.org/quiz',
})
assert.match(linkedSpoiler.html, /<a href="https:\/\/example.org\/quiz"[^>]*>Reveal hint<\/a>/)
assert.doesNotMatch(linkedSpoiler.html, /Hidden inline answer/)
const milestoneEmail = await mail.renderTo(
  '::: milestone {title="First & second" date="Week 1"}\n**Read** the [guide](https://example.org/guide).\n:::',
  { renderer: 'mjml', theme: 'dark' },
)
assert.deepEqual(milestoneEmail.diagnostics, [])
assert.match(milestoneEmail.html, /bgcolor="#302b40"[\s\S]+Week 1[\s\S]+First &amp; second[\s\S]+<strong>Read<\/strong>[\s\S]+href="https:\/\/example.org\/guide"/)
const disclosureEmail = await mail.renderTo(
  '::: disclosure {title="More details"}\nRead the full instructions.\n:::\n\n' +
    '::: disclosure {title="Already open" open=true}\nKeep this visible.\n:::',
  { renderer: 'mjml' },
)
assert.match(disclosureEmail.mjml, /<mj-accordion-title[^>]*>More details<\/mj-accordion-title>/)
assert.match(disclosureEmail.html, /<h3[^>]*>Already open<\/h3>/)
assert.deepEqual(disclosureEmail.diagnostics, [])
const emailTabsSource = [
  ':::::: tabs {label="Setup"}',
  '::::: tab {title="npm"}', 'Install with npm.', '',
  ':::: tabs {label="Options"}',
  '::: tab {title="Offline"}', 'Use your cache.', ':::', '::::',
  ':::::',
  '::::: tab {title="pnpm"}', 'Install with pnpm.', ':::::',
  '::::::',
].join('\n')
const emailTabs = await mail.renderTo(emailTabsSource, { renderer: 'mjml' })
assert.equal(emailTabs.mjml.match(/<mj-accordion-element>/g)?.length, 2)
assert.match(emailTabs.mjml, /<h3[^>]*>Offline<\/h3>/)
assert.match(emailTabs.html, /Install with npm\.[\s\S]+Use your cache\.[\s\S]+Install with pnpm\./)
const equalFenceGrid = [
  '::: grid {columns=3}',
  '::: metric {label="Payback Period" value="< 2 months"}', ':::',
  '::: metric {label="Hours Reclaimed" value="4,800 hrs"}', ':::',
  '::: metric {label="Schema Accuracy" value="99.2%"}', ':::',
  ':::', '', 'After the grid.',
].join('\n')
const emailGrid = await mail.renderTo(equalFenceGrid, { renderer: 'mjml' })
assert.deepEqual(emailGrid.diagnostics, [])
assert.match(emailGrid.html, /Payback Period[\s\S]+Hours Reclaimed[\s\S]+Schema Accuracy[\s\S]+After the grid\./)
assert.equal((await mail.renderTo('Hello', { renderer: 'mjml', compile: false })).html, undefined)
await assert.rejects(createEngine().renderTo('', { renderer: 'mjml' }), /Unknown output renderer/)

const server = await createServer({ server: { host: '127.0.0.1', port: 5190 } })
await server.listen()
let browser
const exportDirectory = await mkdtemp(join(tmpdir(), 'mde-exports-'))
let exportCount = 0
try {
  browser = await chromium.launch({
    channel: process.env.MDE_TEST_BROWSER_CHANNEL,
  })
  const viewerPage = await browser.newPage()
  const uiImports = []
  viewerPage.on('request', (request) => {
    if (new URL(request.url()).pathname === '/ui/index.js')
      uiImports.push(request.url())
  })
  await viewerPage.route('**/viewer-test.html', (route) =>
    route.fulfill({
      contentType: 'text/html',
      body: `<!doctype html><mde-viewer theme="ocean" anchor-prefix="inline-">
<script type="text/markdown">
# Inline guide

[Jump](#inline-guide)

:badge[Beta]
</script>
</mde-viewer>
<script type="module" src="/engine/viewer.js"></script>`,
    }),
  )
  await viewerPage.goto(
    new URL('viewer-test.html', server.resolvedUrls.local[0]).href,
  )
  const viewer = viewerPage.locator('mde-viewer')
  await viewer.locator('h1').filter({ hasText: 'Inline guide' }).waitFor()
  assert.equal(uiImports.length, 0)
  assert.equal(await viewer.locator('mde-ui-badge').count(), 0)
  assert.equal(
    await viewer.locator('mde-document').getAttribute('data-theme'),
    'ocean',
  )
  assert.equal(
    await viewer.getByRole('link', { name: 'Jump' }).getAttribute('href'),
    '#inline-inline-guide',
  )

  await viewer.evaluate((element) => element.setAttribute('ui', ''))
  await viewer.locator('mde-ui-badge').waitFor()
  assert.equal(uiImports.length, 1)
  await viewer.evaluate((element) => element.setAttribute('renderer', 'html'))
  await viewer.locator('article.mde-document .mde-badge').waitFor()
  assert.equal(await viewer.locator('mde-document').count(), 0)
  await viewer.evaluate((element) => element.setAttribute('renderer', 'tailwind'))
  const tailwindViewer = viewer.locator('article[data-mde-renderer="tailwind"]')
  await tailwindViewer.locator('.mde-badge').waitFor()
  assert.equal(await tailwindViewer.locator('h1').evaluate(heading => getComputedStyle(heading).fontWeight), '800')
  await viewer.evaluate((element) => element.removeAttribute('renderer'))
  await viewer.locator('mde-ui-badge').waitFor()
  await viewer.evaluate((element) => element.removeAttribute('ui'))
  await viewer.getByText(':badge[Beta]').waitFor()

  await viewer.evaluate((element) =>
    element.setAttribute('src', '/examples/product-guide.md'),
  )
  await viewer.locator('mde-steps').waitFor()
  const nextRender = viewer.evaluate((element) =>
    new Promise((resolve) => {
      document.addEventListener('mde-render', (event) => {
        resolve({
          title: event.detail.root.querySelector('h1')?.textContent,
          diagnostics: event.detail.env.diagnostics,
          composed: event.composed,
        })
      }, { once: true })
      element.markdown = '# From JavaScript'
    }),
  )
  assert.deepEqual(await nextRender, {
    title: 'From JavaScript',
    diagnostics: [],
    composed: true,
  })
  await viewer.getByRole('heading', { name: 'From JavaScript' }).waitFor()
  await viewer.evaluate((element) => {
    element.markdown = null
  })
  await viewer.locator('mde-steps').waitFor()

  const didReportError = await viewer.evaluate(
    (element) =>
      new Promise((resolve) => {
        document.addEventListener('mde-error', ({ detail }) => resolve(typeof detail.error.message === 'string'), {
          once: true,
        })
        element.setAttribute('src', '/')
      }),
  )
  assert(didReportError)
  assert.equal(
    await viewer.getByRole('status').textContent(),
    'Unable to render Markdown.',
  )
  const rendererResults = await viewerPage.evaluate(async () => {
    const { createEngine } = await import('/engine/index.js')
    const { htmlRenderer } = await import('/engine/html-renderer.js')
    const { mdeUI } = await import('/ui/index.js')
    const target = document.createElement('div')
    document.body.append(target)
    let disposed = false
    let checked = false
    target.addEventListener('mde-task-change', (event) => checked = event.detail.checked)
    const engine = createEngine().use(mdeUI).use({
      name: 'example-renderers',
      setup({ registerRenderer, registerComponentRenderer, registerFence }) {
        registerFence('sample', 'example-fence')
        registerComponentRenderer('html', 'ui:badge', ({ content, document, signal }) => {
          signal.addEventListener('abort', () => disposed = true)
          const label = document.createElement('em')
          label.append(content)
          return label
        })
        registerRenderer({
          name: 'minimal',
          render({ type, content, document }) {
            if (type !== 'document') return content
            const section = document.createElement('section')
            section.append(content)
            return section
          },
        })
      },
    }).use(htmlRenderer)
    const env = {}
    const root = engine.render([
      '---', 'toc: true', '---', '## Guide', '', '## Guide', '',
      '::: card {title="Hello"}', ':badge[**New**] [link](#guide)', ':::', '',
      '- [ ] task', '', '```sample', '<img src=x>', '```', '',
      '::: disclosure {title="More"}', 'Contents', ':::', '',
      '```js', 'const n = 1', '```', '', '$x$',
    ].join('\n'), target, { renderer: 'html', anchorPrefix: 'post-', env })
    root.querySelector('input').click()
    await new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error('HTML math failed to render ' + root.innerHTML.slice(-450))), 10000)
      const observer = new MutationObserver(() => {
        if (!root.querySelector('.katex')) return
        clearTimeout(timer)
        observer.disconnect()
        resolve()
      })
      observer.observe(root, { childList: true, subtree: true })
    })
    const result = {
      root: root.localName,
      ids: Array.from(root.querySelectorAll('h2'), heading => heading.id),
      toc: root.querySelector('[role=navigation] a')?.getAttribute('href'),
      label: root.querySelector('section em strong')?.textContent,
      summary: root.querySelector('summary')?.textContent,
      checked,
      source: root.querySelector('pre code')?.textContent,
      diagnostic: env.diagnostics.map(({ code, line }) => [code, line]),
      copy: !!root.querySelector('button[aria-label="Copy"]'),
      custom: [root, ...root.querySelectorAll('*')].some(node => node.localName.includes('-') || node.shadowRoot),
    }
    try {
      createEngine().render('', target, { renderer: 'html' })
    } catch (error) {
      result.isolated = /Unknown renderer/.test(error.message) && target.firstChild === root && !disposed
    }
    result.minimal = engine.render('# Title', target, { renderer: 'minimal' }).outerHTML
    result.disposed = disposed
    result.web = engine.render('# Title', target).localName
    target.remove()
    return result
  })
  assert.deepEqual(rendererResults, {
    root: 'article',
    ids: ['post-guide', 'post-guide-2'],
    toc: '#post-guide',
    label: 'New',
    summary: 'More',
    checked: true,
    source: '<img src=x>\n',
    diagnostic: [['unsupported-component', 14]],
    copy: true,
    custom: false,
    isolated: true,
    minimal: '<section><h1>Title</h1>\n</section>',
    disposed: true,
    web: 'mde-document',
  })
  await viewerPage.route('https://httpbin.org/**', route => route.abort())
  const native = await viewerPage.evaluate(async () => {
    const { createEngine } = await import('/engine/index.js')
    const { htmlRenderer } = await import('/engine/html-renderer.js')
    const { mdeUI } = await import('/ui/index.js')
    const engine = createEngine().use(htmlRenderer).use(mdeUI)
    const target = document.createElement('div')
    document.body.append(target)
    const env = {}
    const unsupported = []
    const custom = []
    async function render(example) {
      const source = await (await fetch('/examples/' + example + '.md')).text()
      const root = engine.render(source, target, { renderer: 'html', env })
      await new Promise(resolve => requestAnimationFrame(resolve))
      unsupported.push(...env.diagnostics.filter(d => d.code === 'unsupported-component'))
      for (const node of root.querySelectorAll('*'))
        if (node.shadowRoot || node.localName.includes('-') || node.localName === 'slot')
          custom.push(node.localName)
      return root
    }
    const dashboard = await render('sales-dashboard')
    const rows = () => dashboard.querySelectorAll('.mde-ui-data-table tbody tr').length
    const before = rows()
    const filter = dashboard.querySelector('select')
    filter.selectedIndex = 1
    filter.dispatchEvent(new Event('change'))
    const filtered = rows()
    const charts = dashboard.querySelectorAll('.plot svg').length
    const kpi = dashboard.querySelector('.kpi strong').textContent
    dashboard.querySelector('[data-mde-category]').dispatchEvent(new MouseEvent('click'))
    const drilled = rows()

    const forms = await render('forms-and-dialogs')
    const apiForm = forms.querySelector('[data-id=httpbin] form')
    apiForm.elements.sample.value = 'local test'
    let disabled = false
    forms.addEventListener('mde-form-error', event => {
      disabled = event.detail.reason === 'disabled'
    })
    apiForm.requestSubmit()
    const form = forms.querySelector('form')
    form.requestSubmit()
    const invalid = form.querySelector('[aria-invalid=true]')?.name
    form.elements['full-name'].value = 'Example'
    form.elements.email.value = 'reader@example.com'
    form.elements.topic.value = 'question'
    form.elements.message.value = 'Hello'
    form.elements.terms.checked = true
    let submitted = false
    forms.addEventListener('mde-form-submit', event => {
      event.preventDefault()
      submitted = true
    })
    form.requestSubmit()
    forms.querySelector('.mde-ui-confirm button').click()
    const dialog = forms.querySelector('dialog[open]')
    dialog.querySelector('.cancel').click()

    const deck = await render('presentation')
    deck.querySelector('.notes').click()
    const note = deck.querySelector('.mde-ui-speaker-notes')
    const notes = note.hasAttribute('data-visible') && getComputedStyle(note).display !== 'none'
    deck.querySelector('.next').click()
    const slides = [...deck.querySelectorAll('.mde-ui-slide')]
    const visible = slides.filter(slide => getComputedStyle(slide).display !== 'none')
    const media = await render('media-ui')
    media.querySelector('.gallery .next').click()
    const gallery = media.querySelector('.gallery .footer .status').textContent
    const tracks = media.querySelectorAll('video track').length
    await render('mde-ui')
    const controls = engine.render([
      '|Name|', '|---|', '|B|', '|A|', '', '![Lake](/lake.svg)', '',
      '::: demo', '```html', '<b>hello</b>', '```', ':::',
    ].join('\n'), target, { renderer: 'html', allowDemos: true })
    controls.querySelector('.mde-sort').click()
    const sorted = controls.querySelector('tbody td').textContent
    controls.querySelector('[aria-label="Zoom image"]').click()
    const zoom = !!controls.querySelector('dialog[open]')
    controls.querySelector('dialog').close()
    controls.querySelector('.mde-demo .start button').click()
    const sandbox = controls.querySelector('iframe').getAttribute('sandbox')
    engine.unmount(target)
    if (target.firstChild) throw new Error('unmount left active content')
    target.remove()
    return { unsupported, custom, before, filtered, charts, kpi, drilled, invalid, submitted, disabled,
      notes, slide: visible.length === 1 && visible[0] === slides[1], gallery, tracks,
      sorted, zoom, sandbox }
  })
  assert.deepEqual(native, {
    unsupported: [], custom: [], before: 10, filtered: 4, charts: 3, kpi: '$3,590',
    drilled: 2, invalid: 'full-name', submitted: true, disabled: true, notes: true, slide: true,
    gallery: 'Image 2 of 2 · Responsive viewport image', tracks: 1,
    sorted: 'A', zoom: true, sandbox: 'allow-scripts',
  })
  await viewerPage.close()

  const page = await browser.newPage({
    viewport: { width: 1366, height: 900 },
  })
  page.setDefaultTimeout(10000)
  const firstPaintPage = await browser.newPage({
    viewport: { width: 390, height: 800 },
  })
  await firstPaintPage.route('**/main.js', (route) => route.abort())
  await firstPaintPage.goto(server.resolvedUrls.local[0])
  assert.equal(
    await firstPaintPage
      .locator('.top')
      .evaluate((header) => getComputedStyle(header).display),
    'flex',
  )
  assert(await firstPaintPage.locator('#source').isVisible())
  assert.equal(await firstPaintPage.locator('#output').isVisible(), false)
  await firstPaintPage.setViewportSize({ width: 1366, height: 900 })
  assert(await firstPaintPage.locator('#output').isVisible())
  await firstPaintPage.close()
  const errors = []
  page.on('pageerror', (e) => {
    errors.push(e.message)
    console.error(e)
  })
  const interactionEvents = [
    'mde-task-change',
    'mde-tab-change',
    'mde-table-filter',
    'mde-table-sort',
    'mde-disclosure-toggle',
    'mde-spoiler-toggle',
    'mde-copy',
    'mde-image-zoom',
    'mde-diagram-zoom',
    'mde-demo-action',
    'mde-dashboard-change',
    'mde-chart-select',
    'mde-slide-change',
    'mde-presentation-mode',
    'mde-presentation-action',
  ]
  await page.addInitScript((names) => {
    window.mdeEventLog = []
    for (const name of names)
      document.addEventListener(name, ({ type, detail, bubbles, composed }) =>
        window.mdeEventLog.push({ type, detail, bubbles, composed }),
      )
  }, interactionEvents)
  await page.goto(server.resolvedUrls.local[0])
  await page.waitForSelector('#preview h1')
  await page.evaluate(() => document.fonts.ready)
  const exampleTrigger = page.getByRole('button', { name: /^Example / })
  const exampleList = page.getByRole('listbox', { name: 'Examples' })
  async function chooseExample(name) {
    await exampleTrigger.click()
    await exampleList.getByRole('option', { name, exact: true }).click()
  }
  const activeExample = () => exampleList.evaluate((listbox) =>
    document.getElementById(listbox.getAttribute('aria-activedescendant')).textContent,
  )
  await exampleTrigger.press('ArrowDown')
  assert.equal(await activeExample(), 'Component tour')
  assert.deepEqual(
    await exampleList.locator('.example-group-label').allTextContents(),
    ['Getting started', 'Interactive UI', 'Markdown basics', 'Dashboards', 'Document examples', 'Email templates', 'Extending MDE'],
  )
  const exampleNames = await page.evaluate(async () => {
    const { markdownExamples } = await import('/playground/examples.js')
    return Object.keys(markdownExamples).sort()
  })
  assert.deepEqual((await exampleList.getByRole('option').allTextContents()).sort(), exampleNames)
  await page.keyboard.press('End')
  assert.equal(await activeExample(), 'Plugin directives')
  await page.keyboard.press('f')
  assert.equal(await activeExample(), 'Forms & Dialogs')
  await page.keyboard.press('Escape')
  assert.equal(await exampleTrigger.getAttribute('aria-expanded'), 'false')
  assert.equal(await page.locator('#example-value').innerText(), 'Component tour')
  assert(await exampleTrigger.evaluate((button) => document.activeElement === button))
  await exampleTrigger.press('ArrowDown')
  await page.keyboard.press('Home')
  await page.keyboard.press('Enter')
  assert.equal(await exampleTrigger.getAttribute('aria-expanded'), 'false')
  await page.getByRole('button', { name: 'Example Quick start' }).waitFor()
  await chooseExample('Component tour')
  await exampleTrigger.click()
  await page.keyboard.press('Tab')
  assert.equal(await exampleTrigger.getAttribute('aria-expanded'), 'false')
  assert(await page.locator('.mode[data-mode="editor"]').evaluate((button) => button === document.activeElement))
  await exampleTrigger.click()
  await page.locator('#output header b').click()
  assert.equal(await exampleTrigger.getAttribute('aria-expanded'), 'false')
  async function assertPlaygroundFillsViewport() {
    const layout = await page.evaluate(() => {
      const footer = document
        .querySelector('main > footer')
        .getBoundingClientRect()
      const panels = document.querySelector('#panels').getBoundingClientRect()
      const root = document.scrollingElement
      return {
        gapBelowFooter: Math.round(
          document.documentElement.clientHeight - footer.bottom,
        ),
        gapAboveFooter: Math.round(footer.top - panels.bottom),
        documentOverflow: root.scrollHeight - root.clientHeight,
      }
    })
    assert.deepEqual(layout, {
      gapBelowFooter: 0,
      gapAboveFooter: 0,
      documentOverflow: 0,
    })
  }
  await assertPlaygroundFillsViewport()
  await page.setViewportSize({ width: 1413, height: 743 })
  await assertPlaygroundFillsViewport()
  await page.evaluate(() => window.scrollTo(0, 600))
  assert.equal(await page.evaluate(() => window.scrollY), 0)
  await page.setViewportSize({ width: 1366, height: 1180 })
  await assertPlaygroundFillsViewport()
  await page.setViewportSize({ width: 1366, height: 900 })
  if (process.env.SCREEN)
    await page.screenshot({ path: '/private/tmp/mde.png' })
  assert.equal(await page.locator('#preview mde-tabs').count(), 1)
  assert.equal(await page.locator('#preview mde-steps').count(), 1)
  assert.equal(await page.locator('#preview mde-demo').count(), 1)
  assert.equal(await page.locator('#diagnostics').isHidden(), true)
  const previewStyles = () => page.locator('#preview').evaluate((preview) =>
    [
      ['h1', ['fontSize', 'letterSpacing', 'lineHeight']],
      ['mde-code-block, .mde-code-block', ['backgroundColor', 'borderRadius', 'marginTop']],
      ['mde-tabs, .mde-tabs', ['borderRadius', 'borderTopWidth', 'marginTop']],
    ].map(([selector, properties]) => {
      const styles = getComputedStyle(preview.querySelector(selector))
      return properties.map(property => styles[property])
    }),
  )
  const webStyles = await previewStyles()
  const rendererIcon = page.locator('.renderer-icon svg')
  const webIcon = await rendererIcon.evaluate(icon => icon.outerHTML)
  const previewRenderer = page.getByRole('combobox', { name: 'Preview renderer' })
  await previewRenderer.selectOption('html')
  assert.deepEqual(await previewStyles(), webStyles)
  assert.notEqual(await rendererIcon.evaluate(icon => icon.outerHTML), webIcon)
  await previewRenderer.selectOption('web-component')
  assert.equal(await rendererIcon.evaluate(icon => icon.outerHTML), webIcon)
  const tabs = page.locator('#preview mde-tabs')
  const tablist = tabs.getByRole('tablist', { name: 'Code examples' })
  const htmlTab = tablist.getByRole('tab', { name: 'HTML' })
  const markdownTab = tablist.getByRole('tab', { name: 'Markdown' })
  await htmlTab.focus()
  await page.keyboard.press('ArrowRight')
  for (const [key, label] of [
    ['End', 'Markdown'],
    ['Home', 'HTML'],
    ['ArrowLeft', 'Markdown'],
    ['ArrowRight', 'HTML'],
    ['ArrowRight', 'Markdown'],
  ]) {
    await page.keyboard.press(key)
    const selected = tablist.getByRole('tab', { name: label, selected: true })
    assert.equal(await selected.count(), 1)
    assert(
      await selected.evaluate((button) => button === document.activeElement),
    )
    assert.equal(await selected.getAttribute('tabindex'), '0')
    const panel = tabs.getByRole('tabpanel', { name: label })
    assert.equal(
      await panel.getAttribute('id'),
      await selected.getAttribute('aria-controls'),
    )
    assert.equal(
      await panel.getAttribute('aria-labelledby'),
      await selected.getAttribute('id'),
    )
    assert.equal(await tabs.getByRole('tabpanel').count(), 1)
  }
  assert.equal(await htmlTab.getAttribute('tabindex'), '-1')
  const tabsTree = await tabs.ariaSnapshot()
  assert.match(tabsTree, /tablist "Code examples"/)
  assert.match(tabsTree, /tab "Markdown" \[selected\]/)
  assert.match(tabsTree, /tabpanel "Markdown"/)
  assert.doesNotMatch(tabsTree, /tabpanel "HTML"/)
  await page.keyboard.press('Tab')
  assert(
    await tabs
      .getByRole('tabpanel', { name: 'Markdown' })
      .evaluate((panel) => panel === document.activeElement),
  )
  assert.equal(await markdownTab.getAttribute('aria-selected'), 'true')
  assert.equal(
    await page
      .locator('#preview mde-callout[data-type="tip"]')
      .getAttribute('role'),
    'note',
  )
  const demo = page.locator('#preview mde-demo')
  const codeView = demo.getByRole('button', { name: 'Code', exact: true })
  const previewView = demo.getByRole('button', {
    name: 'Preview',
    exact: true,
  })
  assert.equal(await demo.locator('iframe').count(), 0)
  assert.equal(await demo.locator('mde-code-block').isHidden(), true)
  if (process.env.SCREEN)
    await demo.screenshot({ path: '/private/tmp/mde-demo-idle.png' })
  await codeView.focus()
  await page.keyboard.press('Enter')
  await demo.locator('mde-code-block').waitFor()
  assert.equal(await codeView.getAttribute('aria-pressed'), 'true')
  assert.equal(await demo.getByRole('button', { name: 'Copy' }).count(), 1)
  await previewView.click()
  await demo.getByRole('button', { name: 'Run demo', exact: true }).click()
  const demoFrame = page.frameLocator('#preview mde-demo iframe')
  const total = demoFrame.locator('#total')
  assert.equal(await total.innerText(), '$2,880')
  await demoFrame.getByRole('button', { name: 'Full site' }).click()
  await demoFrame.getByRole('checkbox', { name: 'Add 10% contingency' }).check()
  assert.equal(await total.innerText(), '$8,448')
  await codeView.click()
  assert.equal(await demo.locator('iframe').isHidden(), true)
  await previewView.click()
  assert.equal(await total.innerText(), '$8,448')
  const frameWidth = () =>
    demo.locator('iframe').evaluate((frame) => frame.clientWidth)
  const fitWidth = await frameWidth()
  await demo.getByRole('button', { name: 'Phone', exact: true }).click()
  assert((await frameWidth()) < fitWidth)
  assert((await frameWidth()) <= 360)
  assert.equal(await total.innerText(), '$8,448')
  if (process.env.SCREEN)
    await demo.screenshot({ path: '/private/tmp/mde-demo-phone.png' })
  await demo.getByRole('button', { name: 'Tablet', exact: true }).click()
  assert((await frameWidth()) > 360)
  await demo.getByRole('button', { name: 'Run again', exact: true }).click()
  await total.filter({ hasText: '$2,880' }).waitFor()
  assert.equal(
    await demo.locator('iframe').getAttribute('sandbox'),
    'allow-scripts',
  )
  assert.equal(
    await demoFrame.locator('body').evaluate(() => {
      try {
        return parent.document.body.localName
      } catch (error) {
        return error.name
      }
    }),
    'SecurityError',
  )
  await demo.getByRole('button', { name: 'Fit', exact: true }).click()
  if (process.env.SCREEN)
    await demo.screenshot({ path: '/private/tmp/mde-demo-running.png' })
  let demoRequest = false
  const demoProbe = server.resolvedUrls.local[0] + 'mde-demo-network-probe'
  await page.route(demoProbe, (route) => {
    demoRequest = true
    return route.fulfill({ status: 204 })
  })
  assert.equal(
    await demoFrame.locator('body').evaluate(async (_, url) => {
      try {
        await fetch(url, { mode: 'no-cors' })
        return 'allowed'
      } catch {
        return 'blocked'
      }
    }, demoProbe),
    'blocked',
  )
  assert.equal(demoRequest, false)
  await page.unroute(demoProbe)
  await demo.getByRole('button', { name: 'Clear preview' }).focus()
  await page.keyboard.press('Enter')
  assert.equal(await demo.locator('iframe:visible').count(), 0)
  assert.match(await demo.getByRole('status').innerText(), /Preview cleared/)
  assert(
    await demo
      .getByRole('button', { name: 'Run demo' })
      .evaluate((button) => button === button.getRootNode().activeElement),
  )
  assert.equal(await page.locator('mde-task-item').count(), 3)
  const task = page.locator('mde-task-item input').nth(1)
  const sourceTabs = page.getByRole('tablist', { name: 'Source language' })
  const firstCodeLine = page.locator('#preview mde-code-block code .line').first()
  const originalCodeLine = await firstCodeLine.elementHandle()
  const sameCodeLine = () => firstCodeLine.evaluate(
    (line, original) => line === original, originalCodeLine,
  )
  async function waitForTaskSource(text) {
    // CodeMirror only renders source near the visible editor viewport.
    await page.locator('#editor .cm-scroller').evaluate((scroller) => {
      scroller.scrollTop = 0
    })
    await page.locator('#editor .cm-line').filter({ hasText: text }).waitFor()
  }
  await task.check()
  await waitForTaskSource('[x] Write some Markdown')
  assert(await task.isChecked())
  assert(await sameCodeLine())
  const undo = process.platform === 'darwin' ? 'Meta+z' : 'Control+z'
  await page.locator('.cm-content').press(undo)
  assert.equal(await task.isChecked(), false)
  assert(await sameCodeLine())
  await task.check()
  await sourceTabs.getByRole('tab', { name: 'JavaScript', exact: true }).click()
  await task.uncheck()
  assert(await sameCodeLine())
  await sourceTabs.getByRole('tab', { name: 'Markdown', exact: true }).click()
  await waitForTaskSource('[ ] Write some Markdown')
  await task.check()
  assert(await sameCodeLine())
  await originalCodeLine.dispose()
  const downloaded = page.waitForEvent('download')
  await page.click('#download')
  const file = await downloaded
  assert.match(
    await readFile(await file.path(), 'utf8'),
    /\[x\] Write some Markdown/,
  )
  async function downloadHtml() {
    const downloading = page.waitForEvent('download')
    await page.click('#downloadHtml')
    const download = await downloading
    assert.equal(download.suggestedFilename(), 'mde-document.html')
    const file = join(exportDirectory, 'document-' + ++exportCount + '.html')
    await download.saveAs(file)
    return file
  }

  async function openExport(file) {
    const exportPage = await browser.newPage({
      viewport: { width: 900, height: 900 },
    })
    await exportPage.route(/^https?:/, async (route) => {
      errors.push('Standalone export requested ' + route.request().url())
      await route.abort()
    })
    exportPage.on('pageerror', (error) => errors.push(error.message))
    await exportPage.goto(pathToFileURL(file).href, {
      waitUntil: 'domcontentloaded',
    })
    await exportPage.locator('#document[data-mde-ready] h1').first().waitFor()
    return exportPage
  }

  const standaloneFile = await downloadHtml()
  const exportedHtml = await readFile(standaloneFile, 'utf8')
  assert.match(exportedHtml, /^<!doctype html>/)
  assert.match(exportedHtml, /Interactive blocks/)
  assert.ok(Buffer.byteLength(exportedHtml) < 600_000, 'Component tour export should omit unused packages')
  assert.doesNotMatch(exportedHtml, /<script[^>]+src=|<link[^>]+stylesheet/)
  assert.equal(exportedHtml.match(/<\/script>/gi).length, 1)
  const exportPage = await openExport(standaloneFile)
  const exportedTabs = exportPage.getByRole('tablist', {
    name: 'Code examples',
  })
  await exportedTabs.getByRole('tab', { name: 'Markdown' }).click()
  assert.equal(
    await exportPage.getByRole('tabpanel', { name: 'Markdown' }).count(),
    1,
  )
  assert.equal(
    await exportPage
      .locator('#document input[type=checkbox]')
      .nth(1)
      .isChecked(),
    true,
  )
  assert.equal(
    await exportedTabs.evaluate((list) => getComputedStyle(list).display),
    'flex',
  )
  await exportPage.getByRole('button', { name: 'Run demo' }).click()
  const exportedDemo = exportPage.frameLocator('mde-demo iframe')
  await exportedDemo.getByRole('button', { name: 'Quick fix' }).click()
  assert.equal(await exportedDemo.locator('#total').innerText(), '$720')
  await exportPage.close()
  assert.match(
    await page.locator('mde-footnote').getAttribute('note'),
    /Footnotes/,
  )
  await page.locator('mde-code-block .hljs-keyword').first().waitFor()
  await page
    .locator('#preview > mde-document > mde-code-block')
    .getByRole('button', { name: 'Wrap text' })
    .click()
  assert.equal(await page.locator('mde-code-block[wrap]').count(), 1)
  await page.locator('#preview > mde-document > mde-code-block')
    .getByRole('button', { name: 'Copy', exact: true }).click()
  await page.locator('mde-details summary').click()
  await page.locator('details[open]').waitFor()
  const sort = page.getByRole('button', { name: 'Sort Component' })
  const sortSharesHeaderLine = () =>
    sort.evaluate((button) => {
      const label = document.createRange()
      label.selectNode(button.previousSibling)
      const text = label.getBoundingClientRect()
      const icon = button.getBoundingClientRect()
      return (
        icon.left >= text.right &&
        icon.top < text.bottom &&
        icon.bottom > text.top
      )
    })
  assert(await sortSharesHeaderLine())
  await sort.click()
  await sort.click()
  assert.equal(
    await page.locator('tbody tr').first().locator('td').first().innerText(),
    'Table',
  )
  await page.getByRole('searchbox').fill('image')
  assert.equal(await page.locator('tbody tr:visible').count(), 1)
  assert.equal(
    await page.locator('mde-table').getByRole('status').innerText(),
    '1 of 3 rows',
  )
  const mascot = page.locator('#mascot')
  const uiCheckbox = page.getByRole('checkbox', { name: 'MDE UI', exact: true })
  assert.equal(await uiCheckbox.isChecked(), true)
  assert.match(await mascot.getAttribute('src'), /\/brand\/mde-ui\.webp$/)
  await chooseExample('Blank document')
  assert.equal(await uiCheckbox.isChecked(), true)
  const uiDraft = [
    '# MDE UI example',
    '',
    ':::: card {title="Guide"}',
    '::: disclosure {title="How do I save?"}',
    'Press :kbd[Ctrl] + :kbd[S]',
    ':::',
    '::::',
  ].join('\n')
  await page.locator('.cm-content').fill(uiDraft)
  await page.locator('#preview mde-ui-card mde-ui-disclosure summary').waitFor()
  await uiCheckbox.uncheck()
  assert.equal(await uiCheckbox.isChecked(), false)
  assert.match(await mascot.getAttribute('src'), /\/brand\/mde\.webp$/)
  await page.getByText('4 directive issues', { exact: true }).waitFor()
  await uiCheckbox.check()
  const draftDisclosure = page.locator('#preview mde-ui-card mde-ui-disclosure')
  await draftDisclosure.locator('summary').waitFor()
  assert.equal(await page.locator('#diagnostics').isHidden(), true)
  assert.equal(await draftDisclosure.locator('mde-ui-kbd').count(), 2)
  assert.equal(
    await page.locator('.cm-line').allTextContents().then((lines) => lines.join('\n')),
    uiDraft,
  )
  await uiCheckbox.uncheck()
  assert.equal(await page.locator('#preview mde-ui-card').count(), 0)
  await uiCheckbox.check()
  const draftExport = await openExport(await downloadHtml())
  await draftExport.locator('mde-ui-disclosure summary').click()
  assert.equal(await draftExport.locator('mde-ui-kbd:visible').count(), 2)
  await draftExport.close()

  const rendererPicker = page.getByRole('combobox', { name: 'Preview renderer' })
  assert.equal(await rendererPicker.inputValue(), 'web-component')
  await rendererPicker.selectOption('html')
  const htmlPreview = page.locator('#preview > article.mde-document')
  await htmlPreview.locator('summary').click()
  assert.equal(await htmlPreview.locator('kbd:visible').count(), 2)
  assert.equal(await page.locator('#preview mde-document').count(), 0)
  await uiCheckbox.uncheck()
  await page.getByText('4 directive issues', { exact: true }).waitFor()
  await uiCheckbox.check()
  assert.equal(await rendererPicker.inputValue(), 'html')
  assert.equal((await page.locator('.cm-line').allTextContents()).join('\n'), uiDraft)
  const htmlExport = await openExport(await downloadHtml())
  await htmlExport.locator('#document > article.mde-document summary').click()
  assert.equal(await htmlExport.locator('kbd:visible').count(), 2)
  await htmlExport.close()
  const emailLoading = page.locator('#email-loading')
  await page.route(/\/playground\/email\.js(?:\?|$)/, async (route) => {
    await emailLoading.waitFor({ state: 'visible' })
    await route.continue()
  }, { times: 1 })
  await rendererPicker.selectOption('mjml')
  const emailFrame = page.frameLocator('#preview iframe')
  await emailFrame.getByText('How do I save?', { exact: true }).waitFor()
  await emailLoading.waitFor({ state: 'hidden' })
  await page.locator('.cm-content').fill(emailTabsSource)
  const npmPanel = emailFrame.getByText('Install with npm.', { exact: true })
  const pnpmPanel = emailFrame.getByText('Install with pnpm.', { exact: true })
  await npmPanel.waitFor({ state: 'attached' })
  assert.equal(await npmPanel.isVisible(), false)
  await emailFrame.getByText('npm', { exact: true }).click()
  await npmPanel.waitFor()
  await emailFrame.getByText('Offline', { exact: true }).waitFor()
  assert.equal(await pnpmPanel.isVisible(), false)
  await emailFrame.locator('html').evaluate((root) => {
    root.querySelectorAll('style').forEach((style) => style.remove())
  })
  await pnpmPanel.waitFor()
  assert.equal(await npmPanel.isVisible(), true)
  await page.locator('.cm-content').fill('# Newsletter\n\n::: button {title="Read now" href="https://example.org/news"}\n:::')
  await emailFrame.getByRole('link', { name: 'Read now' }).waitFor()
  const codeDialog = page.getByRole('dialog', { name: 'Generated code' })
  const codeViewer = page.getByRole('button', { name: 'View generated code' })
  async function readGeneratedCode(dialog) {
    await dialog.locator('#copy-generated-code:enabled').waitFor()
    return dialog.locator('#generated-code-source .cm-editor').evaluate(async element => {
      const { EditorView } = await import('/node_modules/.vite/deps/@codemirror_view.js')
      return EditorView.findFromDOM(element).state.doc.toString()
    })
  }
  for (const [button, extension] of [['#downloadMjml', 'mjml'], ['#downloadHtml', 'html']]) {
    await codeViewer.click()
    await codeDialog.getByRole('combobox', { name: 'Code format' }).selectOption(extension)
    const arrow = await codeDialog.locator('.select-picker-chevron').boundingBox()
    const picker = await codeDialog.getByRole('combobox', { name: 'Code format' }).boundingBox()
    assert.equal(arrow.width, 16)
    assert.ok(Math.abs(picker.x + picker.width - arrow.x - arrow.width - 10) < 1)
    const displayedCode = await readGeneratedCode(codeDialog)
    assert.ok(await codeDialog.locator('.cm-content span').count() > 0)
    await page.keyboard.press('Escape')
    await codeDialog.waitFor({ state: 'hidden' })
    const downloading = page.waitForEvent('download')
    await page.locator(button).click()
    const download = await downloading
    assert.equal(download.suggestedFilename(), 'mde-email.' + extension)
    const result = await readFile(await download.path(), 'utf8')
    assert.equal(displayedCode, result)
    assert.match(result, /Read now/)
    assert.match(result, extension === 'mjml' ? /<mj-button/ : /<html/i)
    assert.doesNotMatch(result, /<script|<mde-/i)
  }
  await page.locator('.cm-content').fill(uiDraft)
  await rendererPicker.selectOption('html')
  assert.equal(await codeViewer.isVisible(), true)
  await chooseExample('Product update email')
  assert.equal(await rendererPicker.inputValue(), 'mjml')
  await emailFrame.getByRole('link', { name: 'Explore what’s new' }).waitFor()
  for (const [mode, selector] of [
    ['web-component', '#preview mde-button'],
    ['html', '#preview article .mde-button'],
    ['tailwind', '#preview article[data-mde-renderer="tailwind"] .mde-button'],
  ]) {
    await rendererPicker.selectOption(mode)
    const action = page.locator(selector).getByRole('link', { name: 'Explore what’s new' })
    await action.waitFor()
    assert.equal(await action.getAttribute('href'), 'https://example.com/fieldnote/updates/june')
    await codeViewer.click()
    const markupDialog = page.getByRole('dialog', {
      name: { html: 'HTML markup', tailwind: 'Tailwind CSS markup', 'web-component': 'Web Components markup' }[mode],
    })
    const markup = await readGeneratedCode(markupDialog)
    assert.ok(markup.startsWith(mode === 'web-component' ? '<mde-document' : '<article'))
    assert.match(markup, /Explore what’s new/)
    if (mode === 'tailwind') assert.match(markup, /tw:font-extrabold!/)
    assert.match(markup, /\n +<[^>]+>/)
    assert.equal(await markupDialog.locator('#generated-code-format').isVisible(), false)
    await page.keyboard.press('Escape')
  }
  await chooseExample('Workshop invitation email')
  await emailFrame.getByRole('link', { name: 'Reserve my seat' }).waitFor()
  await chooseExample('OTP email')
  assert.equal(await rendererPicker.inputValue(), 'mjml')
  await emailFrame.getByText('482731', { exact: true }).waitFor()
  await page.locator('#preview iframe').evaluate((frame) => { frame.style.width = '320px' })
  assert(await emailFrame.getByText('Expires in 10 minutes', { exact: true }).isVisible())
  assert(await emailFrame.locator('html').evaluate((root) => root.scrollWidth <= root.clientWidth))
  assert.equal(await emailFrame.getByRole('link').count(), 0)
  assert(await page.locator('#diagnostics').isHidden())
  await rendererPicker.selectOption('html')
  await page.locator('.cm-content').fill('# Buttons\n\n::: button {href="#buttons"}\nBack to heading\n:::\n\n::: button {title="Unsafe destination" href="javascript:alert(1)"}\n:::')
  const buttons = page.locator('#preview article .mde-button')
  assert.equal(await buttons.getByRole('link', { name: 'Back to heading' }).getAttribute('href'), '#buttons')
  assert.equal(await buttons.getByRole('link', { name: 'Unsafe destination' }).count(), 0)
  await buttons.getByText('Unsafe destination').waitFor()
  await chooseExample('Sales dashboard')
  assert.equal(await rendererPicker.inputValue(), 'html')
  await rendererPicker.selectOption('tailwind')
  const tailwindPreview = page.locator('#preview article[data-mde-renderer="tailwind"]')
  await tailwindPreview.getByRole('combobox', { name: 'Month' }).selectOption({ label: '2026-06' })
  assert.equal(await tailwindPreview.locator('.mde-ui-data-table tbody tr').count(), 4)
  const tailwindFile = await downloadHtml()
  const tailwindSource = await readFile(tailwindFile, 'utf8')
  assert.match(tailwindSource, /<main id="document">\n<article/)
  const staticExport = await browser.newPage({ javaScriptEnabled: false })
  await staticExport.goto(pathToFileURL(tailwindFile).href)
  const staticHeading = staticExport.locator('#document article[data-mde-renderer="tailwind"] h1')
  await staticHeading.waitFor()
  assert.equal(await staticHeading.evaluate(heading => getComputedStyle(heading).fontWeight), '800')
  await staticExport.close()
  const tailwindExport = await openExport(tailwindFile)
  const tailwindHeading = tailwindExport.locator('article[data-mde-renderer="tailwind"] h1')
  assert.equal(await tailwindHeading.evaluate(heading => getComputedStyle(heading).fontWeight), '800')
  await tailwindExport.close()
  await rendererPicker.selectOption('html')
  await htmlPreview.getByRole('combobox', { name: 'Month' }).selectOption({ label: '2026-06' })
  assert.equal(await htmlPreview.locator('.mde-ui-data-table tbody tr').count(), 4)
  await rendererPicker.selectOption('mjml')
  await emailFrame.getByRole('heading', { name: 'Order details' }).waitFor()
  await page.locator('#preview iframe').evaluate((frame) => { frame.style.width = '320px' })
  await emailFrame.getByText('S-010', { exact: true }).waitFor()
  assert.equal(await emailFrame.getByRole('rowheader', { name: 'order', exact: true }).count(), 10)
  assert(await emailFrame.locator('html').evaluate((root) => root.scrollWidth <= root.clientWidth))
  assert(await page.locator('#diagnostics').isHidden())
  await rendererPicker.selectOption('web-component')
  await page.locator('#preview mde-ui-dashboard').waitFor()
  assert.equal(await htmlPreview.count(), 0)
  await chooseExample('Presentation')
  await rendererPicker.selectOption('mjml')
  await emailFrame.getByRole('heading', { name: 'Decisions for today' }).waitFor()
  await page.locator('#preview iframe').evaluate((frame) => { frame.style.width = '320px' })
  const emailTimeline = emailFrame.getByRole('list', { name: 'Three-week plan' })
  assert.deepEqual(await emailTimeline.getByRole('listitem').allTextContents().then(items => items.map(item => item.replace(/●/g, '').trim())), [
    'Revise drafts and review content', 'Open internal team beta', 'Publish and gather feedback',
  ])
  assert(await emailTimeline.evaluate((list) => {
    const track = list.getBoundingClientRect()
    const cards = Array.from(list.querySelectorAll('li > table > tbody > tr > td:last-child'))
    if (cards.length !== 3) return false
    return cards.every((cell) => {
      const card = cell.getBoundingClientRect()
      return card.left >= track.left && card.right <= track.right
    })
  }))
  assert.equal(await emailFrame.getByText('Speaker notes', { exact: true }).count(), 0)
  assert(await page.locator('#diagnostics').isHidden())
  await rendererPicker.selectOption('web-component')
  await chooseExample('Forms & Dialogs')
  await rendererPicker.selectOption('mjml')
  await emailFrame.getByRole('heading', { name: 'Contact form', exact: true }).waitFor()
  assert.equal(await emailFrame.getByRole('link').count(), 0)
  await page.locator('#preview iframe').evaluate((frame) => { frame.style.width = '320px' })
  await emailFrame.getByText('The document is ready for review.').waitFor()
  await emailFrame.getByText('Expected input: Project name · Required', { exact: true }).waitFor()
  assert.equal(await emailFrame.getByRole('link', { name: /Test confirmation|Enter project name|View dialog online/ }).count(), 0)
  assert.equal(await emailFrame.locator('form, input, select, textarea, dialog').count(), 0)
  assert(await emailFrame.locator('html').evaluate((root) => root.scrollWidth <= root.clientWidth))
  assert(await page.locator('#diagnostics').isHidden())
  await rendererPicker.selectOption('web-component')
  const form = page.getByRole('form', { name: 'Contact form' })
  await form.waitFor()
  assert(await page.locator('#diagnostics').isHidden())
  const formEvents = await page.evaluateHandle(() => {
    const events = []
    const preview = document.querySelector('#preview')
    preview.addEventListener('mde-form-submit', ({ detail }) => {
      events.push({
        id: detail.formId,
        values: Array.from(detail.data, ([name, value]) => [
          name,
          typeof value === 'string' ? value : value.name,
        ]),
      })
    })
    preview.addEventListener('mde-form-reset', ({ detail }) => events.push(detail))
    preview.addEventListener('mde-dialog-close', ({ detail }) => events.push(detail))
    return events
  })
  const submit = form.getByRole('button', { name: 'Validate' })
  await submit.click()
  assert.deepEqual(await formEvents.jsonValue(), [])
  assert(await form.locator('.required').first().isVisible())
  const requiredName = form.getByLabel('Name', { exact: true })
  assert.equal(await requiredName.getAttribute('aria-invalid'), 'true')
  const fieldError = form.locator('#' + await requiredName.getAttribute('aria-describedby'))
  assert.equal(await fieldError.textContent(), 'Complete this field.')
  assert(await requiredName.evaluate((field) => field.matches(':focus')))
  await form.getByLabel('Name', { exact: true }).fill('Kai')
  await form.getByRole('textbox', { name: 'Email', exact: true }).fill('kai@example.org')
  await form.getByLabel('Topic').selectOption('feedback')
  await form.getByLabel('Message', { exact: true }).fill('Thanks!')
  await form.getByLabel('Attachment').setInputFiles({
    name: 'notes.pdf', mimeType: 'application/pdf', buffer: Buffer.from('notes'),
  })
  await form.getByRole('checkbox').check()
  await submit.click()
  assert.deepEqual(await formEvents.jsonValue(), [{
    id: 'contact',
    values: [
      ['reference', 'playground'], ['full-name', 'Kai'], ['email', 'kai@example.org'],
      ['phone', ''], ['topic', 'feedback'], ['reply', 'email'], ['message', 'Thanks!'],
      ['attachment', 'notes.pdf'], ['terms', 'accepted'],
    ],
  }])
  await form.getByRole('button', { name: 'Reset' }).click()
  assert.equal(await form.getByLabel('Name', { exact: true }).inputValue(), '')
  assert.deepEqual((await formEvents.jsonValue()).at(-1), { formId: 'contact' })

  const confirmTrigger = page.getByRole('button', { name: 'Test confirmation' })
  await confirmTrigger.click()
  const confirmDialog = page.getByRole('dialog', { name: 'Confirm action' })
  await confirmDialog.getByRole('button', { name: 'Confirm', exact: true }).click()
  assert(await confirmTrigger.evaluate((button) => button.matches(':focus')))
  assert.deepEqual((await formEvents.jsonValue()).at(-1), { kind: 'confirm', result: true })
  const promptTrigger = page.getByRole('button', { name: 'Enter project name' })
  await promptTrigger.click()
  const promptDialog = page.getByRole('dialog', { name: 'Rename project' })
  const input = promptDialog.getByLabel('Project name')
  assert.equal(await input.inputValue(), 'New project')
  await input.fill('')
  await input.press('Enter')
  assert(await promptDialog.isVisible())
  assert.equal(await input.getAttribute('aria-invalid'), 'true')
  await input.fill('MDE')
  await input.press('Enter')
  assert.deepEqual((await formEvents.jsonValue()).at(-1), { kind: 'prompt', result: 'MDE' })
  await promptTrigger.click()
  await page.keyboard.press('Escape')
  assert.deepEqual((await formEvents.jsonValue()).at(-1), { kind: 'prompt', result: null })

  assert.equal(await page.evaluate(async () => {
    const { mdeConfirm } = await import('/ui/index.js')
    const mount = document.body.appendChild(document.createElement('div'))
    const pending = mdeConfirm('Continue?', { mount })
    mount.remove()
    return pending
  }), false)
  const formsExport = await openExport(await downloadHtml())
  await formsExport.getByRole('form', { name: 'Contact form' }).getByLabel('Topic').selectOption('feedback')
  await formsExport.getByRole('button', { name: 'Show notice' }).click()
  await formsExport.getByRole('alertdialog', { name: 'Notice' }).getByRole('button', { name: 'Close' }).click()
  await formsExport.close()
  if (!process.env.MDE_TEST_HTTPBIN) {
    await page.route('https://httpbin.org/post', (route) =>
      route.fulfill({
        headers: { 'Access-Control-Allow-Origin': '*' },
        json: { json: route.request().postDataJSON() },
      }),
    )
  }
  const echoed = page.evaluate(() => new Promise((resolve) => {
    const preview = document.querySelector('#preview')
    preview.addEventListener('mde-form-success', async ({ detail }) => {
      if (detail.formId === 'httpbin') resolve((await detail.response.json()).json)
    })
    preview.addEventListener('mde-form-error', ({ detail }) => {
      if (detail.formId === 'httpbin') resolve({ reason: detail.reason, status: detail.response?.status })
    })
  }))
  const httpbinForm = page.getByRole('form', { name: 'HTTP POST test' })
  const sample = httpbinForm.getByLabel('Test message')
  await sample.fill('mde-form-check')
  await httpbinForm.getByRole('button', { name: 'Send sample data' }).click()
  assert.deepEqual(await echoed, { sample: 'mde-form-check', source: 'mde-playground' })
  await page.getByRole('alertdialog', { name: 'Submitted' }).getByRole('button', { name: 'OK' }).click()
  assert.equal(await sample.inputValue(), '')
  await formEvents.dispose()
  const apiPage = await browser.newPage()
  const apiCalls = []
  await apiPage.route('**/mde-form-probe.html', (route) =>
    route.fulfill({ contentType: 'text/html', body: '<main></main>' }),
  )
  await apiPage.route('**/mde-form-probe-api?*', async (route) => {
    const request = route.request()
    const url = new URL(request.url())
    apiCalls.push(request)
    switch (url.searchParams.get('result')) {
      case 'invalid':
        await route.fulfill({ status: 422, json: {
          message: 'Check the request',
          errors: { sample: ['Already used'] },
        } })
        break
      case 'network':
        await route.abort('failed')
        break
      case 'hold':
        break
      default:
        await route.fulfill({ status: 204 })
    }
  })
  await apiPage.goto(new URL('mde-form-probe.html', server.resolvedUrls.local[0]).href)
  await apiPage.evaluate(async () => {
    const { createEngine } = await import('/engine/index.js')
    const { formPlugin } = await import('/ui/index.js')
    const engine = createEngine().use(formPlugin)
    const host = document.querySelector('main')
    window.renderProbe = (options, allowFormRequests, file) => {
      engine.render([
        ':::: form {id=probe title="API probe" ' + options + '}',
        '::: input {name=sample label="Sample" required=true}',
        ':::',
        '::: input {name=tag type=hidden value=one}',
        ':::',
        '::: input {name=tag type=hidden value=two}',
        ':::',
        ...(file ? ['::: input {name=file label="File" type=file max-file-size=10 accept=".txt"}', ':::'] : []),
        '::::',
      ].join('\n'), host, { allowFormRequests })
    }
    for (const type of ['mde-form-error', 'mde-form-success']) {
      host.addEventListener(type, ({ detail }) => {
        host.dataset.result = detail.reason || String(detail.response.status)
      })
    }
  })
  const apiStatus = apiPage.getByRole('status')
  const probeSubmit = apiPage.getByRole('button', { name: 'Submit', exact: true })
  async function renderProbe(options, allow = true, file = false) {
    await apiPage.evaluate(({ options, allow, file }) => {
      document.querySelector('main').removeAttribute('data-result')
      window.renderProbe(options, allow, file)
    }, { options, allow, file })
    await apiPage.getByLabel('Sample').fill('hello + world')
  }
  async function waitForProbe(result) {
    await apiPage.locator(`main[data-result="${result}"]`).waitFor()
  }

  await renderProbe('endpoint="/mde-form-probe-api?result=ok"', false)
  await probeSubmit.click()
  await waitForProbe('disabled')
  assert.equal(apiCalls.length, 0)

  await renderProbe('endpoint="/mde-form-probe-api?result=invalid" method=PATCH headers=\'{"X-MDE-Test":"fixture"}\'')
  await probeSubmit.click()
  await waitForProbe('http')
  assert.equal(apiCalls.at(-1).method(), 'PATCH')
  assert.equal(apiCalls.at(-1).headers()['x-mde-test'], 'fixture')
  assert.deepEqual(apiCalls.at(-1).postDataJSON(), { sample: 'hello + world', tag: ['one', 'two'] })
  const probeField = apiPage.getByLabel('Sample')
  assert.equal(await probeField.getAttribute('aria-invalid'), 'true')
  assert(await apiPage.getByText('Already used').isVisible())
  assert.equal(await apiStatus.innerText(), 'Check the request')
  await probeField.fill('new value')
  assert.equal(await probeField.getAttribute('aria-invalid'), null)

  await renderProbe('endpoint="/mde-form-probe-api?result=ok" method=GET')
  await probeSubmit.click()
  await waitForProbe('204')
  const query = new URL(apiCalls.at(-1).url()).searchParams
  assert.equal(query.get('sample'), 'hello + world')
  assert.deepEqual(query.getAll('tag'), ['one', 'two'])

  await renderProbe('endpoint="/mde-form-probe-api?result=ok" encoding=urlencoded')
  await probeSubmit.click()
  await waitForProbe('204')
  assert.equal(apiCalls.at(-1).postData(), 'sample=hello+%2B+world&tag=one&tag=two')

  await renderProbe('endpoint="/mde-form-probe-api?result=ok" encoding=multipart', true, true)
  const upload = apiPage.getByLabel('File')
  await upload.setInputFiles({ name: 'file.txt', mimeType: 'text/plain', buffer: Buffer.from('sample over limit') })
  const beforeInvalidFile = apiCalls.length
  await probeSubmit.click()
  assert(await apiPage.getByText('A selected file exceeds the size limit.').isVisible())
  assert.equal(apiCalls.length, beforeInvalidFile)
  await upload.setInputFiles({ name: 'file.txt', mimeType: 'text/plain', buffer: Buffer.from('sample') })
  await probeSubmit.click()
  await waitForProbe('204')
  assert.match(apiCalls.at(-1).headers()['content-type'], /^multipart\/form-data; boundary=/)
  assert.match(apiCalls.at(-1).postData(), /filename="file.txt"/)

  await renderProbe('endpoint="/mde-form-probe-api?result=network"')
  await probeSubmit.click()
  await waitForProbe('network')
  assert.equal(await probeField.inputValue(), 'hello + world')

  await renderProbe('endpoint="/mde-form-probe-api?result=hold" timeout=40 cancel=false')
  await probeSubmit.click()
  await waitForProbe('timeout')
  assert(await probeSubmit.isEnabled())

  await renderProbe('endpoint="/mde-form-probe-api?result=hold"')
  const cancelSubmission = apiPage.getByRole('button', { name: 'Cancel submission' })
  await probeSubmit.click()
  assert(await probeSubmit.isDisabled())
  await cancelSubmission.click()
  await waitForProbe('canceled')
  assert(await probeSubmit.isEnabled())

  await apiPage.evaluate(() => {
    document.querySelector('main').addEventListener('mde-form-submit', (event) => event.preventDefault(), { once: true })
  })
  await renderProbe('endpoint="/mde-form-probe-api?result=ok"')
  const beforePrevent = apiCalls.length
  await probeSubmit.click()
  assert.equal(apiCalls.length, beforePrevent)

  await renderProbe('endpoint="/mde-form-probe-api?result=ok" success-redirect="/mde-form-probe.html#done"')
  await probeSubmit.click()
  await apiPage.waitForURL('**/mde-form-probe.html#done')
  await apiPage.close()
  await chooseExample('Blank document')
  await uiCheckbox.uncheck()
  await chooseExample('Tables')
  assert.equal(await uiCheckbox.isChecked(), true)
  await chooseExample('Blank document')
  assert.equal(await uiCheckbox.isChecked(), false)
  await uiCheckbox.check()
  await draftDisclosure.locator('summary').waitFor()
  await uiCheckbox.uncheck()
  await page.click('#reset')
  await chooseExample('MDE UI')
  assert.equal(await uiCheckbox.isChecked(), true)
  assert.match(await mascot.getAttribute('src'), /\/brand\/mde-ui\.webp$/)
  await mascot.evaluate((image) => image.decode())
  await page.locator('mde-ui-flow li').first().waitFor()
  assert.equal(await page.locator('mde-ui-kbd kbd').count(), 2)
  assert.equal(
    await page.locator('mde-ui-highlight').innerText(),
    'saved locally',
  )
  assert.equal(
    await page.locator('mde-ui-notice').getAttribute('data-variant'),
    'warning',
  )
  const summary = page.locator('mde-ui-card mde-ui-disclosure summary')
  await summary.press('Enter')
  assert(await page.locator('mde-ui-disclosure mde-ui-badge').isVisible())
  const spoiler = page.locator('mde-ui-spoiler')
  const reveal = spoiler.getByRole('button', { name: 'Reveal hint' })
  assert.equal(await reveal.getAttribute('aria-expanded'), 'false')
  await reveal.press('Enter')
  assert.equal(
    await spoiler
      .getByRole('button', { name: 'Hide' })
      .getAttribute('aria-expanded'),
    'true',
  )
  const progress = page.getByRole('progressbar', { name: 'Launch checklist' })
  assert.deepEqual(
    await progress.evaluate(({ value, max }) => [value, max]),
    [12, 15],
  )
  assert.equal(await page.locator('mde-ui-milestone time').count(), 2)
  assert.equal(await page.locator('mde-ui-grid mde-ui-metric').count(), 2)
  const charts = page.locator('#preview mde-ui-chart')
  const chartTypes = ['bar', 'line', 'area', 'pie', 'donut', 'scatter']
  assert.equal(await charts.count(), chartTypes.length)
  for (const [index, type] of chartTypes.entries()) {
    const chart = charts.nth(index)
    await chart.getByRole('img', { name: new RegExp(type + ' chart') }).waitFor()
  }
  const chartData = charts.first().getByText('Chart data', { exact: true })
  await chartData.click()
  assert.equal(await charts.first().getByRole('cell', { name: '24' }).innerText(), '24')
  const uiExport = await openExport(await downloadHtml())
  const exportedCharts = uiExport.locator('mde-ui-chart')
  assert.equal(await exportedCharts.locator('svg').count(), chartTypes.length)
  assert.equal(await exportedCharts.nth(0).locator('svg rect').count(), 8)
  assert.equal(await exportedCharts.nth(1).locator('svg polyline').count(), 1)
  assert.equal(await exportedCharts.nth(2).locator('svg polygon').count(), 1)
  assert.equal(await exportedCharts.nth(3).locator('svg circle').count(), 3)
  assert.equal(await exportedCharts.nth(4).locator('svg .total').textContent(), '100')
  assert.equal(await exportedCharts.nth(5).locator('svg circle').count(), 8)
  await uiExport.locator('mde-ui-disclosure summary').click()
  assert(await uiExport.locator('mde-ui-disclosure mde-ui-badge').isVisible())
  assert.equal(await uiExport.locator('mde-ui-flow li').count(), 3)
  await uiExport.getByRole('button', { name: 'Reveal hint' }).click()
  assert.equal(
    await uiExport
      .locator('mde-ui-spoiler button')
      .getAttribute('aria-expanded'),
    'true',
  )
  assert.equal(
    await uiExport
      .getByRole('progressbar', { name: 'Launch checklist' })
      .count(),
    1,
  )
  const layout = uiExport.locator('mde-ui-grid div')
  assert.equal(
    (
      await layout.evaluate(
        (node) => getComputedStyle(node).gridTemplateColumns,
      )
    ).split(' ').length,
    3,
  )
  await uiExport.setViewportSize({ width: 390, height: 800 })
  assert.equal(
    (
      await layout.evaluate(
        (node) => getComputedStyle(node).gridTemplateColumns,
      )
    ).split(' ').length,
    1,
  )
  await uiExport.close()
  await rendererPicker.selectOption('mjml')
  await emailFrame.getByText('Use the offline export', { exact: true }).waitFor()
  assert(await page.locator('#diagnostics').isHidden())
  await rendererPicker.selectOption('web-component')

  await chooseExample('Dashboard')
  const dashboard = page.locator('#preview mde-ui-dashboard')
  const dashboardTypes = [
    'sparkline',
    'combo',
    'gauge',
    'stacked-bar',
    'horizontal-bar',
    'heatmap',
    'histogram',
  ]
  assert.equal(await dashboard.locator('mde-ui-kpi').count(), 4)
  for (const type of dashboardTypes)
    await dashboard.getByRole('img', { name: type + ' chart', exact: true }).waitFor()
  const dashboardExport = await openExport(await downloadHtml())
  const report = dashboardExport.locator('mde-ui-dashboard')
  assert.equal(await report.locator('mde-ui-chart svg').count(), 7)
  assert.equal(await report.locator('mde-ui-chart svg .total').textContent(), '72')
  assert.equal(
    await report.locator('mde-ui-panel[data-span="full"] tbody tr').count(),
    2,
  )
  const layoutColumns = () =>
    report.evaluate((host) =>
      getComputedStyle(host.shadowRoot.querySelector('.grid'))
        .gridTemplateColumns.split(' ').length,
    )
  assert((await layoutColumns()) >= 2)
  await dashboardExport.setViewportSize({ width: 375, height: 780 })
  assert.equal(await layoutColumns(), 1)
  assert.equal(await dashboardExport.evaluate(() => document.documentElement.scrollWidth), 375)
  await dashboardExport.close()

  await chooseExample('Sales dashboard')
  const sales = page.locator('#preview mde-ui-dashboard')
  const salesTotal = sales.locator('mde-ui-kpi').first().locator('strong')
  const salesTable = sales.locator('mde-ui-data-table')
  const month = sales.getByRole('combobox', { name: 'Month' })
  const region = sales.getByRole('combobox', { name: 'Region' })
  await month.waitFor()
  assert.equal(await salesTable.locator('tbody tr').count(), 10)
  await month.selectOption({ label: '2026-06' })
  assert.match(await salesTotal.textContent(), /3,590/)
  assert.equal(await salesTable.locator('tbody tr').count(), 4)
  const online = sales.getByRole('button', { name: /^Filter by Online/ })
  await online.press('Enter')
  assert.equal(await online.getAttribute('aria-pressed'), 'true')
  assert.match(await salesTotal.textContent(), /1,840/)
  assert.equal(await salesTable.locator('tbody tr').count(), 2)
  await sales.getByRole('button', { name: /^Clear selection/ }).click()
  assert.equal(await salesTable.locator('tbody tr').count(), 4)
  await month.selectOption({ label: '2026-08' })
  await region.selectOption({ label: 'Chiang Mai' })
  await salesTable.getByText('No matching records.').waitFor()
  await sales.getByText('No matching data to chart.').first().waitFor()
  await sales.getByRole('button', { name: 'Reset filters' }).click()
  assert.equal(await salesTable.locator('tbody tr').count(), 10)

  const interactiveExport = await openExport(await downloadHtml())
  const offlineSales = interactiveExport.locator('mde-ui-dashboard')
  await offlineSales.getByRole('combobox', { name: 'Month' }).selectOption({ label: '2026-07' })
  await offlineSales.getByRole('button', { name: /^Filter by In-store/ }).click()
  assert.equal(await offlineSales.locator('mde-ui-data-table tbody tr').count(), 2)
  assert.match(await offlineSales.locator('mde-ui-kpi').first().locator('strong').textContent(), /2,150/)
  await interactiveExport.close()

  for (const example of ['Project dashboard', 'Survey dashboard']) {
    await chooseExample(example)
    await page.locator('#preview mde-ui-data-table tbody tr').first().waitFor()
    assert.equal(await page.locator('#preview mde-ui-data-table tbody tr').count(), 6)
  }

  await chooseExample('Presentation')
  const deck = page.locator('#preview mde-ui-presentation')
  const slideCounter = deck.getByText('Slide 1 of 5', { exact: true })
  await slideCounter.waitFor()
  const stage = deck.getByRole('group', { name: 'Slide stage' })
  await stage.press('ArrowRight')
  assert.equal(await deck.getByText('Slide 2 of 5', { exact: true }).count(), 1)
  await deck.getByRole('button', { name: 'Notes', exact: true }).click()
  await deck.getByRole('complementary', { name: 'Speaker notes', exact: true }).waitFor()
  await deck.getByRole('button', { name: 'All slides', exact: true }).click()
  await deck.getByRole('button', { name: /^Slide 3 / }).click()
  await deck.getByRole('img', { name: 'bar chart', exact: true }).waitFor()
  const [presenter] = await Promise.all([
    page.waitForEvent('popup'),
    deck.getByRole('button', { name: 'Presenter view', exact: true }).click(),
  ])
  await presenter.getByRole('heading', { name: 'Next slide' }).waitFor()
  await presenter.getByRole('button', { name: 'Next', exact: true }).click()
  assert.equal(await deck.getByText('Slide 4 of 5', { exact: true }).count(), 1)
  await presenter.close()

  const presentationExport = await openExport(await downloadHtml())
  const offlineDeck = presentationExport.locator('mde-ui-presentation')
  await offlineDeck.getByRole('button', { name: 'Present', exact: true }).click()
  await offlineDeck.getByRole('button', { name: 'Exit presentation', exact: true }).waitFor()
  await offlineDeck.getByRole('button', { name: 'Hide controls', exact: true }).click()
  await offlineDeck.getByRole('button', { name: 'Show controls', exact: true }).waitFor()
  await offlineDeck.getByRole('group', { name: 'Slide stage' }).press('End')
  await offlineDeck.getByRole('heading', { name: 'Decisions for today' }).waitFor()
  assert.equal(await offlineDeck.locator('mde-ui-speaker-notes[data-visible]').count(), 0)
  await offlineDeck.getByRole('button', { name: 'Show controls', exact: true }).click()
  await offlineDeck.getByText('Slide 5 of 5', { exact: true }).waitFor()
  await offlineDeck.getByRole('button', { name: 'Exit presentation', exact: true }).click()
  await offlineDeck.getByRole('button', { name: 'Present', exact: true }).waitFor()
  await presentationExport.evaluate(() => { window.print = () => {} })
  const resultsSlide = offlineDeck.locator('mde-ui-slide[data-layout="visual"]')
  for (const [ratio, width] of [['16:9', 960], ['4:3', 720]]) {
    await offlineDeck.evaluate((element, value) => { element.dataset.ratio = value }, ratio)
    await offlineDeck.getByRole('button', { name: 'Print / PDF', exact: true }).click()
    await presentationExport.emulateMedia({ media: 'print' })
    await resultsSlide.getByText('7 of 10 users', { exact: true }).waitFor()
    await resultsSlide.locator('mde-ui-chart svg rect').first().waitFor()
    const pdf = (await presentationExport.pdf({
      preferCSSPageSize: true,
      printBackground: true,
    })).toString('latin1')
    const slideSize = new RegExp(`/MediaBox\\s*\\[0\\s+0\\s+${width}\\s+540\\]`, 'g')
    assert.equal(pdf.match(slideSize)?.length, 5)
    assert.equal(pdf.match(/\/Type\s+\/Page\b/g)?.length, 5)
    await presentationExport.emulateMedia({ media: 'screen' })
    await presentationExport.evaluate(() => window.dispatchEvent(new Event('afterprint')))
  }
  await presentationExport.close()

  const ui = await page.evaluate(async () => {
    const { createEngine } = await import('/engine/index.js')
    const { mdeUI, badgePlugin } = await import('/ui/index.js')
    const target = document.createElement('div')
    const source = ':badge[Ready] ==text=='
    const engine = createEngine().use(mdeUI, {
      highlight: false,
      paragraph: true,
    })
    document.body.append(target)
    const root = engine.render(source, target)
    const paragraph = getComputedStyle(
      root.querySelector('mde-paragraph'),
    ).borderInlineStartWidth
    target.remove()
    const plain = createEngine().render(source, target)
    const single = createEngine().use(badgePlugin).render(source, target)
    return {
      badge: root.querySelector('mde-ui-badge')?.textContent,
      highlight: root.textContent.includes('==text=='),
      paragraph,
      plain: plain.textContent.trim(),
      single: single.querySelector('mde-ui-badge')?.textContent,
      errors: engine
        .validate('::: disclosure {open=yes}\nText\n:::')
        .map((d) => d.code),
    }
  })
  assert.deepEqual(ui, {
    badge: 'Ready',
    highlight: true,
    paragraph: '3px',
    plain: ':badge[Ready] ==text==',
    single: 'Ready',
    errors: ['invalid-value', 'required-option'],
  })

  await chooseExample('Plugins')
  assert.match(await mascot.getAttribute('src'), /\/brand\/mde-ui\.webp$/)
  assert.deepEqual(await page.locator('demo-flow li').allTextContents(), [
    'Markdown',
    'Plugin',
    'Preview',
  ])
  assert.equal(await page.locator('demo-flow .connector').count(), 2)
  const flowDirection = () =>
    page
      .locator('demo-flow ol')
      .evaluate((list) => getComputedStyle(list).flexDirection)
  assert.equal(await flowDirection(), 'row')
  await rendererPicker.selectOption('mjml')
  const emailFlow = emailFrame.getByRole('list', { name: 'Flow steps' })
  await emailFlow.waitFor()
  const emailPreview = page.locator('#preview iframe')
  await emailPreview.evaluate((frame) => { frame.style.width = '580px' })
  assert.equal(await emailFlow.evaluate((list) => getComputedStyle(list).display), 'flex')
  assert.equal(await emailFlow.getByRole('listitem').count(), 3)
  assert.equal(await emailFlow.locator('.mde-email-flow-right:visible').count(), 2)
  await emailPreview.evaluate((frame) => { frame.style.width = '320px' })
  assert.equal(await emailFlow.locator('.mde-email-flow-down:visible').count(), 2)
  assert(await emailFrame.locator('html').evaluate((root) => root.scrollWidth <= root.clientWidth))
  await emailPreview.evaluate((frame) => { frame.style.width = '580px' })
  await emailFrame.locator('head style').evaluateAll((styles) => styles.forEach((style) => style.remove()))
  assert.equal(await emailFlow.locator('.mde-email-flow-down:visible').count(), 2)
  await rendererPicker.selectOption('web-component')
  await page.locator('demo-flow li').first().waitFor()
  const fences = await page.evaluate(async () => {
    const { createEngine } = await import('/engine/index.js')
    const { flowPlugin } = await import('/examples/flow-plugin.js')
    const target = document.createElement('div')
    document.body.append(target)
    const source = '```FLOW title="<x>"\nOne → <img src=x>\n```'
    const plain = createEngine().render(source, target)
    const engine = createEngine()
      .use(flowPlugin)
      .use({
        name: 'test-mermaid-fence',
        setup({ registerFence }) {
          registerFence('mermaid', 'test-mermaid')
        },
      })
    const root = engine.render(source + '\n\n```mermaid\nchart\n```', target)
    const flow = root.querySelector('demo-flow')
    const result = {
      fallback: plain.querySelector('mde-code-block')?.lang,
      info: flow.dataset.info,
      literal: flow.shadowRoot.querySelector('li:last-child').textContent,
      mermaidOverride: !!root.querySelector('test-mermaid'),
    }
    target.remove()
    return result
  })
  assert.deepEqual(fences, {
    fallback: 'flow',
    info: 'FLOW title="<x>"',
    literal: '<img src=x>',
    mermaidOverride: true,
  })
  assert.equal(
    await page.locator('demo-highlight').innerText(),
    'two equals signs',
  )
  assert.equal(
    await page
      .locator('#preview mde-paragraph')
      .first()
      .evaluate(
        (paragraph) => getComputedStyle(paragraph).borderInlineStartWidth,
      ),
    '3px',
  )

  const plugins = await page.evaluate(async () => {
    const { createEngine } = await import('/engine/index.js')
    const { highlightPlugin } = await import('/examples/highlight-plugin.js')
    const target = document.createElement('div')
    const env = {}
    const override = {
      name: 'test-heading',
      setup({ markdown, overrideComponent }, { tag }) {
        markdown.use((parser) => {
          parser.core.ruler.push('test_heading', (state) => {
            state.env.visited = true
          })
        })
        overrideComponent('mde-heading', tag)
      },
    }
    const engine = createEngine()
      .use(highlightPlugin)
      .use(override, { tag: 'test-heading' })
    const root = engine.render('# Test\n\n==<img src=x>==', target, {
      anchorPrefix: 'plugin-',
      env,
    })
    const heading = root.querySelector('test-heading')
    const highlight = root.querySelector('demo-highlight')
    let duplicateRejected = false
    try {
      engine.use(override, { tag: 'other-heading' })
    } catch (error) {
      duplicateRejected = error.message.includes('already installed')
    }
    const plain = createEngine().render('# Test\n\n==word==', target)
    return {
      heading: heading.id,
      nativeHeading: heading.querySelector('h1').textContent,
      literalText: highlight.textContent,
      imageCount: highlight.querySelectorAll('img').length,
      visited: env.visited,
      duplicateRejected,
      isolated:
        !!plain.querySelector('mde-heading') &&
        !plain.querySelector('demo-highlight') &&
        plain.querySelector('p').textContent === '==word==',
    }
  })
  assert.deepEqual(plugins, {
    heading: 'plugin-test',
    nativeHeading: 'Test',
    literalText: '<img src=x>',
    imageCount: 0,
    visited: true,
    duplicateRejected: true,
    isolated: true,
  })
  await chooseExample('Plugin directives')
  await page.locator('demo-notice demo-notice').waitFor()
  assert.equal(
    await page.locator('demo-badge').getAttribute('data-variant'),
    'muted',
  )
  assert.equal(
    await page.locator('#preview mde-document').getAttribute('aria-label'),
    'Plugin directives',
  )
  assert.equal(
    await page
      .getByRole('navigation', { name: 'On this page' })
      .getByText('Fenced plugin')
      .getAttribute('href'),
    '#fenced-plugin',
  )

  const pluginExport = await openExport(await downloadHtml())
  assert.equal(await pluginExport.locator('demo-notice demo-notice').count(), 1)
  assert.equal(
    await pluginExport
      .getByRole('navigation', { name: 'On this page' })
      .count(),
    1,
  )
  await pluginExport.close()

  const directives = await page.evaluate(async () => {
    const { createEngine } = await import('/engine/index.js')
    const { directivesPlugin } = await import('/examples/directives-plugin.js')
    const target = document.createElement('div')
    const events = []
    const env = {}
    const engine = createEngine()
      .use(directivesPlugin)
      .use({
        name: 'test-document',
        setup({ enableFrontMatter, afterRender, overrideComponent }) {
          enableFrontMatter()
          enableFrontMatter()
          overrideComponent('mde-heading', 'test-title')
          afterRender(({ root }) => {
            events.push(
              root.querySelector('test-title')?.id === 'result'
                ? 'first'
                : 'other',
            )
          })
          afterRender(() => events.push('second'))
        },
      })
    const source = [
      '---',
      'title: Test',
      'tags: [a, b]',
      '---',
      '',
      '# Result',
      '::: notice {variant="high priority" onclick="evil()"}',
      'A :badge[**label**]{variant=muted} and :unknown[plain].',
      '',
      '- [ ] Do the work',
      ':::',
    ].join('\n')
    const root = engine.render(source, target, { env })
    const notice = root.querySelector('demo-notice')
    const result = {
      events: events.slice(),
      metadata: env.frontMatter,
      heading: root.querySelector('h1').textContent,
      line: root.querySelector('li').dataset.line,
      inline: root.querySelector('demo-badge strong').textContent,
      unknown: notice.textContent.includes(':unknown[plain]'),
      variant: notice.dataset.variant,
      eventAttribute: notice.getAttribute('onclick'),
      literalEventValue: notice.dataset.onclick,
      isolation: !createEngine()
        .render(source, target)
        .querySelector('demo-notice, demo-badge'),
    }
    const invalid = engine.render(
      '---\nlist: [broken\n---\n\n# Result',
      target,
      { env },
    )
    result.invalidReported =
      !!env.frontMatterError &&
      !env.frontMatter &&
      invalid.textContent.includes('list: [broken')
    engine.render('# Result', target, { env })
    result.errorReset = !env.frontMatterError
    return result
  })
  assert.deepEqual(directives, {
    events: ['first', 'second'],
    metadata: { title: 'Test', tags: ['a', 'b'] },
    heading: 'Result',
    line: '10',
    inline: 'label',
    unknown: true,
    variant: 'high priority',
    eventAttribute: null,
    literalEventValue: 'evil()',
    isolation: true,
    invalidReported: true,
    errorReset: true,
  })
  const checks = await page.evaluate(async () => {
    const { createEngine } = await import('/engine/index.js')
    const engine = createEngine().use({
      name: 'test-validated-directive',
      setup({ registerInlineDirective }) {
        registerInlineDirective('status', 'test-status', {
          attributes: { level: { required: true, values: ['ready', 'draft'] } },
        })
      },
    })
    const source = [
      ':::: tabs {label="Examples"}',
      '::: tab {title="First" title="Duplicate"}',
      ':status[**Ready**]{level=ready}',
      ':::',
      '::::',
      '',
      '::: callout {type=weird onclick="evil()"}',
      'Untrusted <img src=x onerror=alert(1)> text.',
      ':::',
      '',
      '::: steps',
      'Missing a step',
      ':::',
      '',
      ':status[Draft]{level=broken}',
      '',
      '::: demo',
      '```html',
      ':::',
      '<button>Example</button>',
      '```',
      ':::',
      '',
      '::: tab {title="Incomplete"',
      '',
      '::: step',
      'Missing a close',
      '',
      'Check the inline directive',
      ':status[unfinished',
      '::: misspelled',
    ].join('\n')
    const host = document.body.appendChild(document.createElement('div'))
    const env = {}
    const root = engine.render(source, host, { env })
    const summary = env.diagnostics.map(({ line, code }) => [line, code])
    const validate = engine
      .validate(source)
      .map(({ line, code }) => [line, code])
    const label = root.querySelector(
      'test-status[data-level=ready] strong',
    )?.textContent
    const fencedColons = root
      .querySelector('mde-demo code')
      ?.textContent.includes(':::')
    const defaultDemoDisabled = !root
      .querySelector('mde-demo')
      .shadowRoot.querySelector('iframe')
    const rawHtmlEscaped = !root.querySelector('img')
    const sanitized = createEngine()
      .use({
        name: 'test-unsafe-renderer',
        setup({ markdown }) {
          markdown.set({ html: true })
        },
      })
      .render(
        '<script>evil()</script>\n\n' +
          '<img src="x" onerror="evil()" srcset="x 1x" style="color:red">\n\n' +
          '<a href="jav&#x61;script:evil()">unsafe</a>\n\n' +
          '<iframe srcdoc="<script>evil()</script>"></iframe>\n\n' +
          '<style>body {display:none}</style>',
        host,
      )
    const unsafe = sanitized.querySelectorAll(
      'script, [onerror], [srcset], [style], iframe, style, a[href^="javascript:"]',
    ).length
    const safeImage = sanitized.querySelector('img')?.getAttribute('src')
    engine.render('# Fixed', host, { env })
    host.remove()
    return {
      summary,
      validate,
      label,
      fencedColons,
      defaultDemoDisabled,
      rawHtmlEscaped,
      unsafe,
      safeImage,
      reset: env.diagnostics.length,
    }
  })
  assert.deepEqual(checks.summary, [
    [2, 'duplicate-option'],
    [7, 'invalid-value'],
    [7, 'unknown-option'],
    [11, 'invalid-children'],
    [15, 'invalid-value'],
    [15, 'required-option'],
    [24, 'invalid-options'],
    [26, 'required-option'],
    [26, 'unclosed-block'],
    [26, 'invalid-parent'],
    [30, 'invalid-inline'],
    [31, 'unknown-directive'],
  ])
  assert.deepEqual(checks.validate, checks.summary)
  assert.equal(checks.label, 'Ready')
  assert(
    checks.fencedColons && checks.defaultDemoDisabled && checks.rawHtmlEscaped,
  )
  assert.equal(checks.unsafe, 0)
  assert.equal(checks.safeImage, 'x')
  assert.equal(checks.reset, 0)
  const nestedGrid = await page.evaluate(async (source) => {
    const { createEngine } = await import('/engine/index.js')
    const { mdeUI } = await import('/ui/index.js')
    const engine = createEngine().use(mdeUI)
    const env = {}
    const root = engine.render(source, document.createElement('div'), { env })
    return {
      labels: Array.from(root.querySelectorAll('mde-ui-grid > mde-ui-metric'), (metric) => metric.dataset.label),
      metrics: root.querySelectorAll('mde-ui-metric').length,
      following: root.querySelector('mde-ui-grid').nextElementSibling?.textContent.trim(),
      diagnostics: env.diagnostics,
    }
  }, equalFenceGrid)
  assert.deepEqual(nestedGrid, {
    labels: ['Payback Period', 'Hours Reclaimed', 'Schema Accuracy'],
    metrics: 3,
    following: 'After the grid.',
    diagnostics: [],
  })

  await chooseExample('Product guide')
  assert.match(
    await page.locator('mde-steps').ariaSnapshot(),
    /list "Workspace setup"/,
  )
  await page
    .getByRole('checkbox', {
      name: 'Verify a teammate can open the project board.',
    })
    .check()
  await page.getByRole('searchbox', { name: 'Filter rows' }).fill('pending')
  assert.equal(await page.locator('#preview tbody tr:visible').count(), 2)
  await page.getByRole('button', { name: 'Run demo' }).click()
  const rolePicker = page.frameLocator('#preview mde-demo iframe')
  await rolePicker.getByLabel('Workspace role').selectOption('Admin')
  assert.match(
    await rolePicker.getByRole('status').innerText(),
    /manage workspace settings/,
  )
  await page.click('#theme')
  await page.click('#theme')
  assert.equal(
    await page.locator('#preview mde-document').getAttribute('data-theme'),
    'ocean',
  )
  assert.equal(await page.locator('#preview tbody tr:visible').count(), 2)
  await page.click('#docs')
  const docs = page.getByRole('dialog', { name: 'MDE Docs' })
  await docs.getByRole('heading', { name: 'Interactive Markdown' }).waitFor()
  assert.equal(await page.locator(':focus').getAttribute('id'), 'docs-title')
  assert.equal(await docs.locator('mde-document').count(), 0)
  const fullDocsLink = docs.getByRole('link', { name: 'Read full documentation' })
  assert.equal(await fullDocsLink.getAttribute('target'), '_blank')
  assert.match(await fullDocsLink.getAttribute('rel'), /\bnoopener\b/)
  const [reader] = await Promise.all([
    page.waitForEvent('popup'),
    fullDocsLink.click(),
  ])
  await reader
    .getByRole('heading', { name: 'MDE Documentation', exact: true })
    .waitFor()
  const menu = reader.getByRole('navigation', { name: 'Documentation menu' })
  assert.equal(
    await menu
      .getByRole('link', { name: 'Overview' })
      .getAttribute('aria-current'),
    'page',
  )
  await menu.getByRole('link', { name: 'Engine API' }).click()
  await reader.getByRole('heading', { name: 'Engine API' }).waitFor()
  assert.equal(
    await menu
      .getByRole('link', { name: 'Engine API' })
      .getAttribute('aria-current'),
    'page',
  )
  const contents = reader.getByRole('navigation', { name: 'On this page' })
  await contents.getByRole('link', { name: 'Render options' }).click()
  assert.equal(new URL(reader.url()).hash, '#render-options')
  await reader.reload()
  await reader.locator('#document[aria-busy="false"] #render-options').waitFor()
  const headingPosition = await reader.locator('#render-options').boundingBox()
  assert(headingPosition.y >= 64 && headingPosition.y < 140)
  await reader
    .getByRole('navigation', { name: 'Previous and next pages' })
    .getByRole('link', { name: 'Next MDE UI' })
    .click()
  await reader.getByRole('heading', { name: 'MDE UI', exact: true }).waitFor()
  await reader.setViewportSize({ width: 375, height: 700 })
  await reader.locator('.reader-sidebar summary').click()
  await menu.getByRole('link', { name: 'Product guide' }).click()
  await reader.locator('.reader-document mde-steps').waitFor()
  assert.equal(
    await reader.evaluate(() => document.documentElement.scrollWidth),
    375,
  )
  const readerUrl = reader.url()
  assert.match(readerUrl, /reader\.html\?doc=examples%2Fproduct-guide\.md$/)
  const direct = await reader.goto(
    new URL('/examples/product-guide.md', server.resolvedUrls.local[0]).href,
  )
  assert.match(direct.headers()['content-type'], /text\/html/)
  await reader.locator('.reader-document mde-steps').waitFor()
  await reader.goto(
    new URL(
      '/examples/mde-ui.md#release-timeline',
      server.resolvedUrls.local[0],
    ).href,
  )
  await reader.locator('.reader-document mde-ui-grid').waitFor()
  assert.equal(await reader.locator('#release-timeline').count(), 1)
  await reader.close()
  await page.keyboard.press('Escape')
  assert.equal(await docs.isVisible(), false)
  assert.equal(await page.locator(':focus').getAttribute('id'), 'docs')
  await page.keyboard.press('Enter')
  await page.keyboard.press('Tab')
  assert.equal(await page.locator(':focus').getAttribute('id'), 'close')
  await page.keyboard.press('Enter')
  assert.equal(await docs.isVisible(), false)
  assert.equal(await page.locator(':focus').getAttribute('id'), 'docs')

  const slowPreview = await browser.newPage()
  let resumeRenderers
  const holdRenderers = new Promise((resolve) => { resumeRenderers = resolve })
  await slowPreview.route((url) =>
    url.pathname === '/engine/katex-renderer.js' ||
    /\/node_modules\/(?:\.vite\/deps\/mermaid\.js|mermaid\/dist\/mermaid[^/]*\.m?js)$/.test(url.pathname),
  async (route) => {
    await holdRenderers
    await route.continue()
  })
  try {
    await slowPreview.goto(server.resolvedUrls.local[0])
    await slowPreview.getByRole('button', { name: /^Example / }).click()
    await slowPreview.getByRole('option', { name: 'Math & diagrams' }).click()
    const preview = slowPreview.locator('#preview')
    const math = preview.locator('mde-math')
    const diagram = preview.locator('mde-mermaid')
    await math.first().getByText('Rendering equation…', { exact: true }).waitFor()
    await diagram.getByText('Rendering diagram…', { exact: true }).waitFor()
    for (const block of [math.first(), math.last(), diagram]) {
      assert.equal(await block.getAttribute('aria-busy'), 'true')
      assert.equal(await block.locator('slot').count(), 0)
    }
    await preview.getByRole('heading', { name: 'Rendering pipeline' }).waitFor()
    resumeRenderers()
    await math.last().locator('.katex').waitFor()
    await diagram.locator('svg').first().waitFor()
    assert.equal(await diagram.getAttribute('aria-busy'), 'false')
    assert.equal(await diagram.getByRole('status').count(), 0)

    await slowPreview.locator('.cm-content').fill(
      '$\\unknowncommand{a}$\n\n```mermaid\nunknown diagram kind\n```',
    )
    await math.getByText('Equation unavailable', { exact: true }).waitFor()
    await diagram.getByText('Diagram unavailable', { exact: true }).waitFor()
    assert.equal(await math.locator('slot').count(), 0)
    assert.equal(await diagram.locator('slot').count(), 0)
  } finally {
    resumeRenderers()
    await slowPreview.close()
  }

  await chooseExample('Math & diagrams')
  await page.locator('mde-math .katex').first().waitFor()
  await page.locator('mde-mermaid svg').first().waitFor()
  const mathFile = await downloadHtml()
  const mathHtml = await readFile(mathFile, 'utf8')
  assert.ok(Buffer.byteLength(mathHtml) < 1_000_000, 'Rendered diagram should travel without Mermaid')
  const mathExport = await openExport(mathFile)
  await mathExport.locator('mde-math .katex').first().waitFor()
  for (const view of [page, mathExport]) {
    const svg = view.locator('mde-mermaid svg').first()
    for (const label of ['Markdown', 'Parser', 'Web Components']) {
      await svg
        .locator('.node text')
        .filter({ hasText: new RegExp('^' + label + '$') })
        .waitFor()
    }
    assert.equal(await svg.locator('foreignObject').count(), 0)
  }
  assert.equal(
    await mathExport
      .locator('.katex')
      .first()
      .evaluate((math) => getComputedStyle(math).fontFamily.includes('KaTeX')),
    true,
  )
  assert.equal(
    await mathExport.locator('mde-document').getAttribute('data-theme'),
    'ocean',
  )
  await mathExport.close()
  await rendererPicker.selectOption('mjml')
  await emailFrame.locator('sup').filter({ hasText: '2' }).first().waitFor()
  assert(await emailFrame.locator('sub').filter({ hasText: '3' }).isVisible())
  assert.deepEqual(
    await emailFrame.getByRole('list', { name: 'Flow steps' }).locator('td').allTextContents(),
    ['Markdown', 'Parser', 'Web Components'],
  )
  assert(await page.locator('#diagnostics').isHidden())
  await rendererPicker.selectOption('web-component')
  await page.locator('mde-mermaid').getByRole('button', { name: '+', exact: true }).click()
  await chooseExample('Media & details')
  const mediaExport = await openExport(await downloadHtml())
  const image = mediaExport.getByRole('img', { name: 'Mountain lake' })
  await image.scrollIntoViewIfNeeded()
  await image.evaluate((element) => element.decode())
  await mediaExport.close()
  await page.getByRole('button', { name: 'Zoom image' }).click()
  await page.locator('mde-image dialog[open]').waitFor()
  await page.keyboard.press('Escape')
  await page.waitForFunction(() =>
    window.mdeEventLog.some(({ type, detail }) => type === 'mde-image-zoom' && !detail.open),
  )
  await chooseExample('QR & barcodes')
  const qrCode = page.locator('#preview mde-ui-qrcode svg')
  const barCode = page.locator('#preview mde-ui-barcode svg')
  await qrCode.locator('path').waitFor()
  await barCode.last().locator('g').first().waitFor()
  assert.equal(await barCode.count(), 2)
  assert.match(await qrCode.getAttribute('viewBox'), /^0 0 \d+ \d+$/)
  assert.match(await barCode.first().locator('text').allTextContents().then((parts) => parts.join('')), /MDE-2027-001/)
  assert(await page.locator('#diagnostics').isHidden())
  assert(await page.locator('mde-ui-grid').evaluate((grid) => {
    const cards = Array.from(grid.children, (child) => child.getBoundingClientRect())
    return cards.length === 3 && cards[0].top === cards[1].top &&
      Math.abs(cards[0].height - cards[1].height) <= 1
  }))
  const codesExport = await openExport(await downloadHtml())
  await codesExport.locator('mde-ui-qrcode svg path').waitFor()
  await codesExport.locator('mde-ui-barcode svg').last().locator('g').first().waitFor()
  await codesExport.close()
  await rendererPicker.selectOption('html')
  await htmlPreview.locator('.mde-ui-qrcode svg path').waitFor()
  await htmlPreview.locator('.mde-ui-barcode svg').last().locator('g').first().waitFor()
  await rendererPicker.selectOption('mjml')
  const emailCodes = emailFrame.getByRole('img', { name: /Event check-in|Registration ID|EAN-13 product code/ })
  await emailCodes.last().waitFor()
  assert.equal(await emailCodes.count(), 3)
  for (const code of await emailCodes.all())
    assert(await code.evaluate(async (img) => {
      await img.decode()
      return img.naturalWidth > 0
    }))
  assert(await emailFrame.getByText('MDE-2027-001', { exact: true }).isVisible())
  assert(await page.locator('#diagnostics').isHidden())
  await rendererPicker.selectOption('html')
  await page.locator('.cm-content').fill('::: barcode {value="123" format=EAN13}\n:::')
  await htmlPreview.getByRole('status').filter({ hasText: 'Unable to encode this value as EAN13.' }).waitFor()
  assert.equal(await htmlPreview.locator('.mde-ui-barcode svg').count(), 0)
  await rendererPicker.selectOption('web-component')
  await page.evaluate(() => {
    window.mediaEvents = []
    for (const type of ['mde-media-action', 'mde-gallery-change']) {
      document.querySelector('#preview').addEventListener(type, ({ detail }) => window.mediaEvents.push(detail))
    }
  })
  await chooseExample('Media UI')
  const mediaAudio = page.locator('mde-ui-audio audio')
  const mediaVideo = page.locator('mde-ui-video video')
  await mediaAudio.waitFor()
  assert(await page.locator('#diagnostics').isHidden())
  await page.waitForFunction(() =>
    document.querySelector('mde-ui-video')?.shadowRoot.querySelector('track').readyState === 2,
  )
  assert.equal(await mediaVideo.evaluate((video) => video.textTracks[0].cues.length), 3)
  await mediaAudio.evaluate(async (audio) => {
    audio.muted = true
    await audio.play()
    audio.pause()
  })
  await page.waitForFunction(() =>
    window.mediaEvents.some(({ id, action }) => id === 'sample-audio' && action === 'pause'),
  )
  const gallery = page.locator('mde-ui-gallery')
  assert(await gallery.getByRole('region', { name: 'Sample images' }).isVisible())
  const nextImage = gallery.getByRole('button', { name: 'Next' })
  await gallery.getByRole('img', { name: 'Mountain lake', exact: true }).waitFor()
  await nextImage.click()
  const picture = gallery.getByRole('img', { name: 'Responsive viewport image' })
  await picture.scrollIntoViewIfNeeded()
  await page.waitForFunction(
    (image) => image.complete && image.naturalWidth > 0 && /brand\/mde-ui\.webp$/.test(image.currentSrc),
    await picture.elementHandle(),
  )
  assert.match(await gallery.getByRole('status').innerText(), /Image 2 of 2/)
  await nextImage.press('ArrowRight')
  await gallery.getByRole('img', { name: 'Mountain lake', exact: true }).waitFor()
  assert(await page.evaluate(() => window.mediaEvents.some(({ id, index, previousIndex }) =>
    id === 'sample-gallery' && index === 0 && previousIndex === 1,
  )))

  const embed = page.locator('mde-ui-embed')
  assert.equal(await embed.locator('iframe').count(), 0)
  await embed.getByRole('button', { name: 'Load embed' }).click()
  const frame = embed.locator('iframe')
  assert.equal(await frame.getAttribute('sandbox'), 'allow-scripts allow-presentation')
  await frame.contentFrame().getByRole('heading', { name: 'Embedded media example' }).waitFor()
  await embed.getByRole('button', { name: 'Close embed' }).click()
  assert.equal(await frame.count(), 0)
  const downloadingMedia = page.waitForEvent('download')
  await page.locator('mde-ui-file').getByRole('link', { name: 'Download' }).click()
  assert.equal((await downloadingMedia).suggestedFilename(), 'mde-preview.vtt')

  const standaloneMedia = await openExport(await downloadHtml())
  await standaloneMedia.waitForFunction(() => {
    const player = (name) => document.querySelector('mde-ui-' + name)?.shadowRoot.querySelector(name)
    return player('audio')?.readyState >= 1 && player('video')?.textTracks[0]?.cues?.length === 3
  })
  assert.match(await standaloneMedia.locator('mde-ui-video video').evaluate((video) => video.currentSrc), /^data:video\//)
  const offlineGallery = standaloneMedia.locator('mde-ui-gallery')
  await offlineGallery.getByRole('button', { name: 'Next' }).click()
  const offlinePicture = offlineGallery.getByRole('img', { name: 'Responsive viewport image' })
  await offlinePicture.scrollIntoViewIfNeeded()
  await standaloneMedia.waitForFunction(
    (image) => image.complete && image.naturalWidth > 0 && image.currentSrc.startsWith('data:image/'),
    await offlinePicture.elementHandle(),
  )
  await standaloneMedia.close()
  await rendererPicker.selectOption('mjml')
  for (const name of ['Mountain lake', 'Responsive viewport image', 'MDE UI video sample']) {
    const image = emailFrame.getByRole('img', { name, exact: true })
    await image.waitFor()
    assert(await image.evaluate(async (element) => {
      await element.decode()
      return element.naturalWidth > 0
    }))
  }
  assert.match(await emailFrame.getByRole('link', { name: 'Watch video', exact: true }).getAttribute('href'), /\/media\/preview\.mp4$/)
  assert(await page.locator('#diagnostics').isHidden())
  const downloadingEmailMedia = page.waitForEvent('download')
  await page.locator('#downloadMjml').click()
  const mediaTemplate = await readFile(await (await downloadingEmailMedia).path(), 'utf8')
  assert.ok(mediaTemplate.includes(new URL('lake.png', server.resolvedUrls.local[0]).href))
  await rendererPicker.selectOption('web-component')

  const mediaViewer = await browser.newPage()
  await mediaViewer.addInitScript(() => {
    window.embedEvents = []
    document.addEventListener('mde-media-action', ({ detail }) => {
      if (detail.kind === 'embed') window.embedEvents.push(detail)
    })
  })
  await mediaViewer.route('**/media-viewer-probe.html', (route) => route.fulfill({
    contentType: 'text/html',
    body: '<mde-viewer src="/media/fixture.md" ui></mde-viewer><script type="module" src="/engine/viewer.js"></script>',
  }))
  await mediaViewer.route('**/media/fixture.md', (route) => route.fulfill({
    contentType: 'text/markdown',
    body: [
      '# Viewer Media',
      '::: audio {src="./pulse.ogg"}\n:::',
      '::: embed {src="javascript:alert(1)" title="Invalid link" open=true}\n:::',
      '::: embed {id=auto-frame src="./embed.html" title="Start open" open=true}\n:::',
      '::: embed {provider=vimeo src="https://vimeo.com/123456789" title="Vimeo clip" open=false}\n:::',
    ].join('\n\n'),
  }))
  await mediaViewer.route('https://player.vimeo.com/**', (route) =>
    route.fulfill({ contentType: 'text/html', body: '<h1>Provider frame</h1>' }),
  )
  await mediaViewer.goto(new URL('media-viewer-probe.html', server.resolvedUrls.local[0]).href)
  const viewerAudio = mediaViewer.locator('mde-viewer mde-ui-audio source')
  assert.equal(await viewerAudio.getAttribute('src'), new URL('media/pulse.ogg', server.resolvedUrls.local[0]).href)
  const invalidEmbed = mediaViewer.locator('mde-ui-embed[data-title="Invalid link"]')
  assert.equal(await invalidEmbed.getByRole('status').innerText(), 'No supported media URL was supplied.')
  assert.equal(await invalidEmbed.locator('a, iframe').count(), 0)
  const autoEmbed = mediaViewer.locator('mde-ui-embed[data-id="auto-frame"]')
  const autoClose = autoEmbed.getByRole('button', { name: 'Close embed' })
  assert.equal(await autoClose.getAttribute('aria-expanded'), 'true')
  const autoFrame = autoEmbed.locator('iframe')
  await autoFrame.contentFrame().getByRole('heading', { name: 'Embedded media example' }).waitFor()
  await autoClose.click()
  assert.equal(await autoFrame.count(), 0)
  assert.deepEqual(await mediaViewer.evaluate(() =>
    window.embedEvents.filter(({ id }) => id === 'auto-frame').map(({ action }) => action),
  ), ['load', 'unload'])
  const providerEmbed = mediaViewer.locator('mde-ui-embed[data-title="Vimeo clip"]')
  assert.equal(await providerEmbed.locator('iframe').count(), 0)
  await providerEmbed.getByRole('button', { name: 'Load embed' }).click()
  const providerFrame = providerEmbed.locator('iframe')
  assert.equal(await providerFrame.getAttribute('src'), 'https://player.vimeo.com/video/123456789')
  await providerFrame.contentFrame().getByRole('heading', { name: 'Provider frame' }).waitFor()
  await mediaViewer.close()

  await page.setViewportSize({ width: 390, height: 820 })
  await assertPlaygroundFillsViewport()
  await exampleTrigger.click()
  const mobileMenu = await exampleList.boundingBox()
  assert(mobileMenu.x >= 0 && mobileMenu.x + mobileMenu.width <= 390)
  assert(mobileMenu.y >= 0 && mobileMenu.y + mobileMenu.height <= 820)
  await page.keyboard.press('Escape')
  await chooseExample('Demo calculator')
  await page.click('[data-mode=preview].mode')
  await assertPlaygroundFillsViewport()
  assert(await page.locator('#output > header').evaluate(header => header.scrollWidth <= header.clientWidth))
  await rendererPicker.selectOption('mjml')
  await emailFrame.getByText('Launch page estimate', { exact: true }).waitFor()
  assert(await emailFrame.getByRole('cell', { name: '$7,680', exact: true }).isVisible())
  assert(await emailFrame.getByText('$3,168', { exact: true }).isVisible())
  assert.equal(await emailFrame.getByRole('link').count(), 0)
  assert(await emailFrame.locator('html').evaluate((root) => root.scrollWidth <= root.clientWidth))
  assert(await page.locator('#diagnostics').isHidden())
  await rendererPicker.selectOption('html')
  await htmlPreview.getByRole('button', { name: 'Run demo', exact: true }).waitFor()
  assert.equal(await htmlPreview.getByText('Launch page estimate', { exact: true }).count(), 0)
  await rendererPicker.selectOption('web-component')
  assert.equal(await page.locator('#diagnostics').isHidden(), true)
  await demo.getByRole('button', { name: 'Run demo', exact: true }).click()
  await demo.getByRole('button', { name: 'Phone', exact: true }).click()
  await demoFrame.getByRole('button', { name: 'Quick fix' }).focus()
  await page.keyboard.press('Enter')
  assert.equal(await total.innerText(), '$720')
  assert(
    await demoFrame
      .locator('html')
      .evaluate((root) => root.scrollWidth <= root.clientWidth),
  )
  if (process.env.SCREEN)
    await demo.screenshot({ path: '/private/tmp/mde-demo-mobile.png' })
  await page.click('[data-mode=editor].mode')
  await chooseExample('Plugins')
  await page.click('[data-mode=preview].mode')
  assert.equal(await flowDirection(), 'column')
  await page.click('[data-mode=editor].mode')
  await chooseExample('Tables')
  await page.click('[data-mode=preview].mode')
  assert(await sortSharesHeaderLine())
  await page.click('[data-mode=editor].mode')
  await page
    .locator('.cm-content')
    .fill(
      '| Component | Feature |\n| --- | --- |\n| Table | ' +
        'A wide table cell that requires horizontal scrolling. '.repeat(6) +
        ' |',
    )
  await page.click('[data-mode=preview].mode')
  const table = page.locator('#preview mde-table')
  assert(
    await table.evaluate((host) => {
      const viewport = host.shadowRoot.querySelector('.table-viewport')
      const filter = host.shadowRoot.querySelector('input')
      const left = filter.getBoundingClientRect().left
      viewport.scrollLeft = 100
      return (
        viewport.scrollLeft > 0 && filter.getBoundingClientRect().left === left
      )
    }),
  )
  await page.click('[data-mode=editor].mode')
  await chooseExample('Blank document')
  await page
    .locator('.cm-content')
    .fill('# ไทย\n\n# ไทย\n\n<script>alert(1)</script>\n\n[x](javascript:evil)')
  await page.click('[data-mode=preview].mode')
  await page.locator('mde-heading[id="ไทย-2"]').waitFor()
  assert.equal(
    await page
      .locator('#preview script,#preview a[href^="javascript"]')
      .count(),
    0,
  )
  assert(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  )
  await page.click('[data-mode=editor].mode')
  await page
    .locator('.cm-content')
    .fill('# Fix this\n\n::: callout {type=urgent}\nBody\n:::')
  await page.click('[data-mode=preview].mode')
  await page.locator('#diagnostics summary').click()
  await page.getByRole('button', { name: 'Line 3 · callout' }).click()
  assert.equal(await page.locator('body').getAttribute('data-mode'), 'editor')
  assert.match(await page.locator('#position').innerText(), /Ln 3, Col 1/)
  assert(
    await page
      .locator('.cm-content')
      .evaluate((content) => content === document.activeElement),
  )
  const saved = await page.evaluate(async () => {
    const { createEngine } = await import('/engine/index.js')
    const host = document.createElement('div')
    document.body.append(host)
    const engine = createEngine()
    const renderTasks = () =>
      engine.render('- [ ] persistent', host, { taskStorageKey: 'test' })
    renderTasks().querySelector('input').click()
    return renderTasks().querySelector('input').checked
  })
  assert(saved)
  const events = await page.evaluate(() => window.mdeEventLog)
  assert.deepEqual(new Set(events.map(({ type }) => type)), new Set(interactionEvents))
  assert(events.every(({ bubbles, composed }) => bubbles && composed))
  const details = (name) => events.filter(({ type }) => type === name).map((entry) => entry.detail)
  assert(details('mde-tab-change').some(({ index, previousIndex }) => index === 1 && previousIndex === 0))
  assert(details('mde-disclosure-toggle').some(({ title, open }) => title === 'What about images?' && open))
  assert(details('mde-image-zoom').some(({ open }) => !open))
  assert(details('mde-diagram-zoom').some(({ scale }) => scale === 1.25))
  assert(details('mde-dashboard-change').some(({ action, selection, datasets }) =>
    action === 'drill' && selection?.value === 'Online' &&
    datasets.some(({ dataset, visibleRows }) => dataset === 'sales' && visibleRows === 2),
  ))
  assert(details('mde-chart-select').some(({ value, selected }) => value === 'Online' && selected))
  assert(details('mde-slide-change').some(({ index, source }) => index === 3 && source === 'presenter'))
  assert(details('mde-presentation-mode').some(({ overview }) => overview))
  assert.deepEqual(errors, [])
  console.log('Browser tests passed')
} finally {
  await browser?.close()
  await server.close()
  await rm(exportDirectory, { recursive: true, force: true })
}
