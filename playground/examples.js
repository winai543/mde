import uiDemo from '../examples/mde-ui.md?raw'
import formsAndDialogs from '../examples/forms-and-dialogs.md?raw'
import mediaUi from '../examples/media-ui.md?raw'
import codesUi from '../examples/codes-ui.md?raw'
import jsEvents from '../examples/js-events.md?raw'
import dashboardDemo from '../examples/dashboard.md?raw'
import salesDashboard from '../examples/sales-dashboard.md?raw'
import projectDashboard from '../examples/project-dashboard.md?raw'
import surveyDashboard from '../examples/survey-dashboard.md?raw'
import presentation from '../examples/presentation.md?raw'
import componentTour from '../tour.md?raw'
import directivesDemo from '../examples/directives.md?raw'
import quickStart from '../examples/quick-start.md?raw'
import productGuide from '../examples/product-guide.md?raw'
import productUpdateEmail from '../examples/email-product-update.md?raw'
import workshopEmail from '../examples/email-workshop-invitation.md?raw'
import otpEmail from '../examples/email-otp.md?raw'

export const initialExample = 'Component tour'
export const emailExampleNames = ['Product update email', 'Workshop invitation email', 'OTP email']

export const exampleGroups = [
  ['Getting started', ['Quick start', 'Component tour', 'Blank document']],
  ['Interactive UI', ['MDE UI', 'Forms & Dialogs', 'Media UI', 'QR & barcodes', 'JavaScript events']],
  [
    'Markdown basics',
    [
      'Text & callouts',
      'Code & tasks',
      'Tables',
      'Math & diagrams',
      'Media & details',
    ],
  ],
  [
    'Dashboards',
    ['Dashboard', 'Sales dashboard', 'Project dashboard', 'Survey dashboard'],
  ],
  ['Document examples', ['Product guide', 'Presentation', 'Demo calculator']],
  ['Email templates', emailExampleNames],
  ['Extending MDE', ['Plugins', 'Plugin directives']],
]

export const markdownExamples = {
  'Component tour': componentTour,
  'Quick start': quickStart,
  'MDE UI': uiDemo,
  'Forms & Dialogs': formsAndDialogs,
  'Media UI': mediaUi,
  'QR & barcodes': codesUi,
  'JavaScript events': jsEvents,
  Dashboard: dashboardDemo,
  'Sales dashboard': salesDashboard,
  'Project dashboard': projectDashboard,
  'Survey dashboard': surveyDashboard,
  Presentation: presentation,
  'Product guide': productGuide,
  'Product update email': productUpdateEmail,
  'Workshop invitation email': workshopEmail,
  'OTP email': otpEmail,
  'Demo calculator':
    '# Estimate a project\n\n' +
    componentTour.slice(
      componentTour.indexOf('::::: demo'),
      componentTour.indexOf('## More'),
    ),
  'Text & callouts': `# Text formatting

**Bold**, *italic*, ~~strikethrough~~, and \`inline code\`

---

> A simple quote

> [!NOTE]
> Additional information

> [!WARNING]
> Review before saving

## Nested lists

1. First
   - Child
   - Child
2. Second`,
  'Code & tasks': componentTour
    .slice(
      componentTour.indexOf('## Code'),
      componentTour.indexOf('## Component'),
    )
    .replace('js\n', 'js {1,3-4}\n'),
  Tables: componentTour.slice(
    componentTour.indexOf('## Component'),
    componentTour.indexOf('## Interactive blocks'),
  ),
  'Math & diagrams': `# Math & diagrams

Inline math $E=mc^2$

$$
\\int_0^1 x^2\\,dx = \\frac{1}{3}
$$

## Rendering pipeline

\`\`\`mermaid
flowchart LR
  A[Markdown] --> B[Parser]
  B --> C[Web Components]
\`\`\``,
  'Media & details':
    '# Mountain light\n\n![Mountain lake](./lake.svg "Tap to zoom")\n\n' +
    componentTour.slice(componentTour.indexOf('## More')),
  Plugins: `# Markdown plugins

Wrap text in ==two equals signs== to highlight it.

This paragraph uses a component override.

Use a flow code fence to render steps.

\`\`\`flow
Markdown -> Plugin -> Preview
\`\`\``,
  'Plugin directives': directivesDemo,
  'Blank document': '',
}

export const javascriptExamples = {
  'JavaScript events': `// Available in Playground:
//   on(eventName, handler)  -> preview.addEventListener with auto-cleanup
//   log(tag, ...args)       -> prints to the Event console below
//   root, preview, signal   -> rendered document, container, AbortSignal
//   mdeAlert, mdeConfirm, mdePrompt -> built-in MDE UI dialogs

let activeEnv = 'Development'

// 1. Track checklist progress & celebrate when all tasks are checked
on('mde-task-change', ({ detail }) => {
  log('mde-task-change', \`\${detail.checked ? '✓' : '○'} \${detail.title} (line \${detail.line})\`)
  const boxes = [...preview.querySelectorAll('li.task input[type="checkbox"]')]
  const done = boxes.filter((box) => box.checked).length
  if (boxes.length > 0 && done === boxes.length) {
    mdeAlert(\`All \${done} release checks passed! Ready to deploy to \${activeEnv}.\`, {
      title: 'Release ready',
    })
  }
})

// 2. React to tab switches
on('mde-tab-change', ({ detail }) => {
  activeEnv = detail.title
  log('mde-tab-change', \`\${detail.label} → \${detail.title}\`)
})

// 3. Observe table filtering & sorting
on('mde-table-filter', ({ detail }) => {
  log('mde-table-filter', \`\${detail.visibleRows}/\${detail.totalRows} rows (query: "\${detail.query}")\`)
})

on('mde-table-sort', ({ detail }) => {
  log('mde-table-sort', \`\${detail.label} (\${detail.direction})\`)
})

// 4. Listen to disclosures, spoilers, and copy actions
on('mde-disclosure-toggle', ({ detail }) => {
  log('mde-disclosure-toggle', \`\${detail.title}: \${detail.open ? 'opened' : 'closed'}\`)
})

on('mde-spoiler-toggle', ({ detail }) => {
  log('mde-spoiler-toggle', \`\${detail.label}: \${detail.revealed ? 'revealed' : 'hidden'}\`)
})

on('mde-copy', ({ detail }) => {
  log('mde-copy', \`\${detail.kind} (\${detail.ok ? 'copied' : 'failed'})\`)
})

// 5. Intercept form submission with a confirmation dialog
on('mde-form-submit', async (event) => {
  const { formId, data } = event.detail
  if (formId !== 'deploy') return
  event.preventDefault()

  const version = data.get('version')
  const notes = data.get('notes') || 'No notes'
  const confirmed = await mdeConfirm(
    \`Deploy \${version} to \${activeEnv}?\\n\\nNotes: \${notes}\`,
    { title: 'Confirm deployment', okLabel: 'Deploy', cancelLabel: 'Cancel' },
  )

  if (confirmed) {
    log('deploy', \`Deployed \${version} to \${activeEnv}\`)
    await mdeAlert(\`Deployment \${version} queued for \${activeEnv}.\`, {
      title: 'Deployment started',
    })
  } else {
    log('deploy', 'Deployment canceled')
  }
})

log('ready', 'Listening for MDE events — interact with the preview!')`,
}
