# Using MDE with React, Vue, and Svelte

MDE renders Markdown into a DOM element that your framework gives it. Keep that element dedicated to MDE: the framework should own the wrapper, and MDE should own the wrapper's rendered contents. The engine imports its component styles when you import `mde`.

Install MDE in your app with `npm install mde` when using the published package. While working from this repository, use `npm install /path/to/MDE` instead.

The examples below render Markdown from a component prop or reactive value. Each uses the core engine. To enable the MDE UI directives, create the engine with `createEngine().use(mdeUI)` and import `mdeUI` from `mde/ui`.

## React

```jsx
import { useEffect, useRef } from 'react'
import { createEngine } from 'mde'

const engine = createEngine()

export function Markdown({ source }) {
  const target = useRef(null)

  useEffect(() => {
    if (!target.current) return
    engine.render(source, target.current)
  }, [source])

  return <article ref={target} />
}
```

When `source` changes, React's effect renders the new document into the same target element. Rendered custom elements and their interactive state are replaced as part of that update.

## Vue

```vue
<script setup>
import { onMounted, ref, watch } from 'vue'
import { createEngine } from 'mde'

const props = defineProps({ source: { type: String, required: true } })
const target = ref(null)
const engine = createEngine()

onMounted(() => engine.render(props.source, target.value))

watch(
  () => props.source,
  (source) => {
    if (target.value) engine.render(source, target.value)
  },
  { flush: 'post' },
)
</script>

<template>
  <article ref="target" />
</template>
```

## Svelte

This example uses Svelte 5 runes:

```svelte
<script>
  import { createEngine } from 'mde'

  let { source } = $props()
  let target
  const engine = createEngine()

  $effect(() => {
    if (target) engine.render(source, target)
  })
</script>

<article bind:this={target}></article>
```

`$effect` runs after the element is mounted and again when `source` changes. For Svelte 4, use `onMount` to capture the element and a reactive statement to render when the source changes:

```svelte
<script>
  import { onMount } from 'svelte'
  import { createEngine } from 'mde'

  export let source
  let target
  let mounted = false
  const engine = createEngine()

  onMount(() => {
    mounted = true
    return () => target?.replaceChildren()
  })

  $: if (mounted && target) engine.render(source, target)
</script>

<article bind:this={target}></article>
```

## Events and UI plugins

MDE events bubble from the rendered document, so attach listeners to the target element in the framework's mount/effect lifecycle and remove them during cleanup. See the [Events API](events.md) for event names and payloads. For forms, dialogs, and other UI directives, register `mdeUI` before calling `render()`; see [MDE UI](ui.md).
