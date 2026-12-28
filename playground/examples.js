import uiDemo from '../examples/mde-ui.md?raw'
import formsAndDialogs from '../examples/forms-and-dialogs.md?raw'
import mediaUi from '../examples/media-ui.md?raw'
import dashboardDemo from '../examples/dashboard.md?raw'
import salesDashboard from '../examples/sales-dashboard.md?raw'
import projectDashboard from '../examples/project-dashboard.md?raw'
import surveyDashboard from '../examples/survey-dashboard.md?raw'
import presentation from '../examples/presentation.md?raw'
import componentTour from '../tour.md?raw'
import directivesDemo from '../examples/directives.md?raw'
import quickStart from '../examples/quick-start.md?raw'
import productGuide from '../examples/product-guide.md?raw'

export const initialExample = 'Component tour'

export const exampleGroups = [
  ['Getting started', ['Quick start', 'Component tour', 'Blank document']],
  ['Interactive UI', ['MDE UI', 'Forms & Dialogs', 'Media UI']],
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
  ['Extending MDE', ['Plugins', 'Plugin directives']],
]

export const markdownExamples = {
  'Component tour': componentTour,
  'Quick start': quickStart,
  'MDE UI': uiDemo,
  'Forms & Dialogs': formsAndDialogs,
  'Media UI': mediaUi,
  Dashboard: dashboardDemo,
  'Sales dashboard': salesDashboard,
  'Project dashboard': projectDashboard,
  'Survey dashboard': surveyDashboard,
  Presentation: presentation,
  'Product guide': productGuide,
  'Demo calculator':
    '# Estimate a project\n\n' +
    componentTour.slice(
      componentTour.indexOf('::: demo'),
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
