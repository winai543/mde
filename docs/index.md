# MDE Documentation

Write in Markdown and publish an interactive guide, a dashboard, a standalone HTML file, or an email. Try a working example, then adapt it to your own content.

## Choose your path

- [Install MDE from npm](quick-start.md#install-from-npm)\
  Add the engine, Web Component, and UI plugins to your app.
- [Write your first document](quick-start.md)\
  Try tabs, a checklist, and the Preview renderer picker.
- [Build a live dashboard](dashboard.md#loading-a-dataset-from-an-api)\
  Connect JSON or CSV to filters, charts, KPIs, and tables.
- [Create a newsletter](engine.md#creating-an-email)\
  Generate an editable MJML template and compiled email HTML.
- [Embed Markdown in your app](viewer.md)\
  Load a Markdown file with `<mde-viewer>`.
- [Publish a standalone HTML file](publishing.md#publishing-as-html)\
  Share a document that opens directly in a browser.
- [Explore real projects](use-cases.md)\
  Adapt a migration guide, staff handbook, dispatch report, or request form.

## Try a component here

Switch between the rendered checklist and the Markdown that defines it.

:::: tabs {label="Checklist example"}
::: tab {title="Try it"}
- [ ] Review the release notes.
- [ ] Open the exported page in a browser.
:::
::: tab {title="Markdown"}
```markdown
- [ ] Review the release notes.
- [ ] Open the exported page in a browser.
```
:::
::::

## Pick a renderer

| I want to… | Choose |
| --- | --- |
| Publish an interactive guide or embed it in a web app | [Web Components](viewer.md) |
| Inspect and style native HTML | [HTML](engine.md#choosing-a-dom-renderer) |
| Generate native HTML with Tailwind utilities and bundled styles | [Tailwind CSS](engine.md#rendering-with-tailwind-css) |
| Publish a newsletter or product announcement | [MJML](engine.md#creating-an-email) |

## Open a working example

Each example links to the editable version in the Playground from the reader toolbar.

| Example | Try this |
| --- | --- |
| [Product guide](../examples/product-guide.md) | Follow the onboarding steps and filter invitations by role. |
| [Sales dashboard](../examples/sales-dashboard.md) | Filter by month and click a chart bar to inspect matching orders. |
| [Forms and dialogs](../examples/forms-and-dialogs.md) | Submit an empty form to see validation, then try a confirmation dialog. |
| [Presentation](../examples/presentation.md) | Advance through the deck and open the speaker notes. |
| [Product update email](../examples/email-product-update.md) | Read the rendered email, then inspect the MJML template in the Playground. |
| [Workshop invitation](../examples/email-workshop-invitation.md) | Preview the compiled invitation, then customize the copy in the Playground. |
| [OTP email](../examples/email-otp.md) | Preview a sign-in email with a one-time code and its expiry. |

## Example projects

Browse complete repositories showing how to integrate `@winai/mde` into real apps:

- [mde-blogs](https://github.com/winai543/mde-blogs) — Blog site powered by MDE.
- [mde-email](https://github.com/winai543/mde-email) — Email and newsletter publishing with MDE's MJML renderer.
- [mde-wiki](https://github.com/winai543/mde-wiki) — Team wiki and documentation site built with MDE.

## Reference and troubleshooting

- Find directive syntax and options, including `size` for link buttons. [Markdown & interactive blocks](markdown.md)
- Add charts, forms, callouts, and layouts with the UI suite. [MDE UI](ui.md)
- Use the engine from JavaScript or a framework and react to document events. [Engine API](engine.md) · [React, Vue & Svelte](frameworks.md) · [Events API](events.md)
- Register a directive, fence, component, or renderer. [Authoring plugins](plugins.md)
- Fix missing components, unavailable datasets, and export issues. [Troubleshooting](troubleshooting.md)
