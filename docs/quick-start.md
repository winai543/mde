# Quick start

Try Markdown in the Playground, then integrate MDE into your site with the [Web Component guide](viewer.md) or [Engine API](engine.md).

## Run the Playground locally

Requires Node.js 22.14+ and npm in the project directory:

```sh
npm ci
npm run dev
```

Open the URL shown by Vite, then select **Quick start** to edit an example right away, or choose **Blank document** and paste the Markdown below. On narrow screens, you can switch between **Editor** and **Preview**.

````markdown
# Release notes

::: callout {type=tip title="Before publishing"}
Run the tests and review the changes.
:::

:::: tabs {label="Installation commands"}
::: tab {title="npm"}

```sh
npm install
```

:::
::: tab {title="pnpm"}

```sh
pnpm install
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
