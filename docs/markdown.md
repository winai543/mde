# Markdown & interactive blocks

MDE supports standard Markdown along with checklists, tables, footnotes, math, Mermaid diagrams, and directives for tabs, steps, and demos. Open [Product guide](../examples/product-guide.md) to see many of these combined in a single document.

## Syntax examples

Add line ranges in curly braces after the language name. Unrecognized languages render as plain text.

````markdown
```js {1,3-4}
const a = 1
const b = 2
const c = a + b
console.log(c)
```

> [!TIP]
> Helpful advice

Read more in the footnote[^1].

[^1]: Additional details

$E=mc^2$

$$
a^2 + b^2 = c^2
$$

```mermaid
flowchart LR
  A[Markdown] --> B[Preview]
```

<details>
<summary>Read more</summary>

**Markdown** content
</details>
````

Write `<details>` across separate lines as shown above. Use `<details open>` to expand it by default. Plain-text summaries and single-level disclosures are supported.

## Interactive blocks and directive validation

| Directive | Options | Content |
| --- | --- | --- |
| `callout` | `type` (`note`, `tip`, `info`, `warning`, `caution`, or `important`) and text `title` | Standard Markdown; `type` defaults to `note` |
| `tabs` | `label` for the tab group name | One or more `tab` blocks |
| `tab` | `title` (required) for the tab label | Tab Markdown, nested directly inside `tabs` |
| `steps` | `label` for the step list name | One or more `step` blocks |
| `step` | `title` (required) for the step heading | Step Markdown, nested directly inside `steps` |
| `demo` | `title` for the preview heading, `href` for an optional link from the email | One direct code fence (`html`, `js`, or `javascript`), optional Markdown description and optional `email-summary` |
| `email-summary` | None | Markdown for the email, nested directly inside `demo` or `form` |

Focus tabs with `Tab`, switch between tabs with the Left and Right arrow keys, jump to the first or last tab with `Home` and `End`, and press `Tab` to move into the active panel. Table filters announce the matching row count, and column headers expose their sort order.

Select **Demo calculator** in the Playground to estimate pricing by choosing presets, adjusting hours, and adding contingency. Toggle between **Preview** and **Code** to inspect or copy the code while preserving your current inputs. **Fit**, **Tablet**, and **Phone** resize the preview width within the available space. **Run again** restarts the demo, and **Clear preview** stops and closes it.

The MJML version of **Demo calculator** shows a worked estimate and the preset totals. Add an `email-summary` block to supply a similar email view for your own demo. Set the demo's `href` if readers need a text link to the interactive version. The email's `webUrl` supplies a fallback link for a demo without a description or summary.

`engine.validate(source)` validates directives against the engine's registered plugins without needing a DOM target. `engine.render(source, target, { env })` populates the same diagnostics in `env.diagnostics` on every render. Each entry contains `directive`, `code`, a 1-based `line`, and a `message` explaining how to fix it. In the Playground, open **Directive issues** and click a line number to jump straight to that line in the editor.

```js
const issues = engine.validate('::: callout {type=urgent}\nCheck the list\n:::')
console.log(issues[0])
// { directive: 'callout', code: 'invalid-value', line: 1, message: '...' }
```

When option syntax is malformed, MDE preserves the text in the document. When a value fails schema validation, MDE reports a diagnostic and falls back to the component default. Duplicate options use the first value. Unclosed blocks terminate at their parent block boundary or the end of the document.

## Nesting tabs and steps

Use more colons for the outer block to make the nesting easy to read. When nested blocks use the same number of colons, each closing fence closes the innermost open block.

````markdown
:::: tabs {label="Installation"}
::: tab {title="npm"}

```sh
npm ci
```

:::
::: tab {title="Verify"}
Open the Playground and select Quick start.
:::
::::
````

Use the same pattern for `steps` and `step`, setting `title` on each step.

## Components

| Markdown | Component | Behavior |
| --- | --- | --- |
| Document | `mde-document` | Document boundary and theme scope |
| H1–H6 | `mde-heading` | Generates IDs (including Unicode/Thai), deduplicates with suffixes, adds anchor link and copy button |
| Paragraph | `mde-paragraph` | Controls measure, line height, and drop cap |
| Horizontal rule | `mde-divider` | Configurable variant and centered label |
| List | `mde-list` | Preserves `ol`, `ul`, `li`, and nesting |
| Task list | `mde-task-list`, `mde-task-item` | Interactive checkboxes with change events |
| Inline code | `mde-inline-code` | Click to copy |
| Code block | `mde-code-block` | Highlight.js common bundle, line numbers, copy button, and line wrapping |
| Blockquote | `mde-callout` | Supports `quote`, `tip`, `note`, `info`, `important`, `warning`, and `caution` |
| Table | `mde-table` | Horizontal scroll, search filter, and column sorting |
| Link | `mde-link` | Shows destination on hover; opens external links in a new tab |
| Image | `mde-image` | Lazy loads near viewport, uses `title` or `alt` as caption, click-to-zoom (except linked images) |
| Footnote | `mde-footnote` | Displays popover on hover or focus |
| Diagram | `mde-mermaid` | Zoom with `+`/`-` and drag to pan |
| Math | `mde-math` | KaTeX inline and display equations |
| Collapsible | `mde-details` | Uses native `<details>` and `<summary>` |

`strong`, `em`, `s`, and table sub-elements remain native HTML to minimize Shadow Root overhead. Use the render API to generate the internal structure each component expects.

## Link buttons

Use `button` for a link that needs a clear call to action. Set `size` to `small`, `medium` (the default), or `large`. The web renderers and standalone MJML buttons apply the selected size.

```markdown
::: button {title="Open the guide" href="/docs/migration" size=large}
:::
```

For email, use an absolute HTTPS URL or configure an asset base. A button inside an email text block that cannot contain an MJML button displays as an inline link. [Creating an email](engine.md#creating-an-email)
