# Themes & publishing

## Themes

Choose `light`, `dark`, or `ocean` via `render(..., { theme })` or the theme toggle in the Playground. Set `root.dataset.theme = 'dark'` to switch themes while keeping active tabs and table filters intact. When using a preset, set CSS custom properties directly on `mde-document` to override preset colors:

```css
#post > mde-document {
  --mde-font: system-ui, sans-serif;
  --mde-mono: monospace;
  --mde-size: 16px;
  --mde-leading: 1.8;
  --mde-measure: 70ch;
  --mde-heading: #171726;
  --mde-text: #38384a;
  --mde-accent: #6543d4;
  --mde-border: #dedee7;
  --mde-muted: #79798d;
}
```

## Publishing as HTML

Pick a theme and click **Export .html** in the Playground. Double-click `mde-document.html` to open it in a browser, share it with others, or upload it as a single file to any static host.

In **HTML** and **Tailwind CSS** modes, the export includes formatted document markup and inline styles. Open the file to read the rendered page, or view its source to copy the markup. The bundled JavaScript enables interactive features such as tabs and filters. The export includes math fonts and syntax highlighting when the document uses them. If the preview has finished drawing the Mermaid diagrams, the export embeds their SVG and keeps the zoom controls. It includes Mermaid itself when a diagram is still rendering, or when custom JavaScript can create diagrams after the page opens.

Open the file directly from disk with a current browser that supports module import maps and gzip decompression. The export includes referenced media from the Playground examples. External image URLs still load from their origin, while other relative image paths resolve relative to the HTML file's location. Checklist state persists when the browser allows `localStorage`.

## Publishing as email

1. Choose **MJML** in Preview. Start with a [product update](../examples/email-product-update.md), a [workshop invitation](../examples/email-workshop-invitation.md), or a [one-time sign-in code](../examples/email-otp.md) to see how Markdown becomes an email layout.
2. Replace sample URLs and sender details. Read **Directive issues** for content that changes in email, and check the preview at a narrow width.
3. Use **Code** to inspect the generated markup. Download **.mjml** if you want to edit the template later or **Export .html** to import it into your email service.
4. Set the subject and audience in your email service, and preview a test message in the email clients your readers use.

For scripted builds, the engine can generate both versions from a Markdown file in Node.js. [Creating an email with the Engine API](engine.md#creating-an-email)

## Publishing Playground and Docs on GitHub Pages

Set **Settings → Pages → Build and deployment → Source** to **GitHub Actions** in your GitHub repository, then push to the default branch or run **Actions → Deploy to GitHub Pages → Run workflow** from the default branch. See [Configuring a publishing source for your GitHub Pages site](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site).

The workflow reads the site's base path from GitHub Pages, builds with Vite, and publishes the `dist` directory. For a project site named `MDE`, the Playground is served at `/MDE/` and the Docs at `/MDE/docs/`. Check the **github-pages** environment for the live URL after deployment succeeds.

## Scope and limitations

- Targets browsers and bundlers supporting ESM, CSS, and dynamic imports; no SSR.
- Requires HTTPS or `localhost` for the Clipboard API to work.
- Raw HTML is disabled except for the supported `<details>` format, and parser HTML output is sanitized with DOMPurify before rendering. Mermaid runs in strict mode with separate SVG sanitization. External images still make requests to their origin hosts.
- Enable `allowDemos` only for trusted documents. The Playground and exported HTML enable this option. Demo code only runs when clicked, inside a sandboxed cross-origin iframe with a Content Security Policy restricting resource loading. Users should still review code before running it, as demos can execute JavaScript and navigate within their own iframe.
- When accepting documents from untrusted sources, enforce size limits and image-source policies in your application before rendering. The engine processes the entire document on the main thread.

## Contributing

Read the [Contributing Guide](../CONTRIBUTING.md) for setup, testing, and pull request instructions.
