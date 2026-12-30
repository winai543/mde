# Quick start

## Install from npm

With Node.js 22.14 or later, install [`@winai/mde` from npmjs](https://www.npmjs.com/package/@winai/mde) in your app.

```sh
npm install @winai/mde
```

Follow the [Web Component guide](viewer.md) to embed Markdown or the [Engine API guide](engine.md) to render it from JavaScript.

## Run the Playground locally

With Node.js 22.14 or later, run these commands in your source checkout.

```sh
npm ci
npm run dev
```

Open the URL shown by Vite, then select **Quick start** to edit an example right away, or choose **Blank document** and paste the Markdown below. On narrow screens, you can switch between **Editor** and **Preview**.

Use the Preview toolbar to switch between **Web Components**, **HTML**, **Tailwind CSS** and **MJML**. The selection applies across examples until you reload the page. The web renderers run the JavaScript tab again when you switch. See how MDE lets you reuse the same source across web pages, HTML files, and email. [Why MDE offers multiple renderers](engine.md#why-mde-offers-multiple-renderers).

Choose **MJML** to preview a static email with scripts disabled. Download the editable template with **.mjml** or the compiled email with **Export .html**. Check the warnings for missing URLs and interactive content. See the [email example](engine.md#creating-an-email) for buttons and image paths.

The **Email templates** group includes a product update and a workshop invitation. Both open in the MJML preview. Replace the sample links and sender details before using either template.

````markdown
# Release notes

::: callout {type=tip title="Before publishing"}
Run the tests and review the changes.
:::

:::: tabs {label="Installation commands"}
::: tab {title="npm"}

```sh
npm install @winai/mde
```

:::
::: tab {title="pnpm"}

```sh
pnpm add @winai/mde
```

:::
::::

- [ ] Publish the release
````

Select **Product guide** to explore a workspace setup guide with steps, tabbed invitation methods, an interactive permissions picker, a checklist, and a filterable status table. The source file is in [examples/product-guide.md](../examples/product-guide.md).

## Using the Editor and Preview

- **Sync scroll** scrolls both panes proportionally to the document length.
- Check off tasks in the Preview to update the checkboxes in the Markdown source immediately.
- **Reset** restores the original source of the current example (use Undo to revert).
- **Export .md** downloads the current Markdown source; images referenced by URL keep their original links.
- **Export .html** downloads a self-contained HTML file with CSS and JavaScript that opens directly in any browser.
- Edits to each example are kept in memory until the page reloads, so export before closing the tab.

## Building and testing

Run `npm run build` to build the site into `dist/`, and `npm test` to run the Playwright test suite (after installing Chromium with `npx playwright install chromium`). The test suite verifies keyboard navigation, the accessibility tree, HTML sanitization, and opening exported HTML files directly from disk.
