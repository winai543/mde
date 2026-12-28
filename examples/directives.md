---
title: Plugin directives
toc: true
---

# Plugin directives

## Block and inline directives

:::: notice {variant=warning}
A block directive can contain **Markdown** and inline labels such as :badge[Preview]{variant=muted}.

::: notice
- This is a nested directive.
- Lists keep their native structure.
:::
::::

## Fenced plugin

```flow
Markdown -> Component -> Preview
```

## Document metadata

Set `toc: false` at the top to hide the outline. The example plugin builds the outline after rendering.
