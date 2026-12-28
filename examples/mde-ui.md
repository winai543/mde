---
title: MDE UI
toc: true
---

# MDE UI

## Publish a guide

:badge[Ready] Your draft is ==saved locally==. Press :kbd[Ctrl] + :kbd[S] to save a copy.

```flow
Write → Review → Publish
```

::: notice {variant=warning}
Check **private links** before sharing your guide.
:::

## Export options

:::: card {title="Offline reading"}
Choose **Export .html** to keep the interactive preview.

::: disclosure {title="What about images?"}
:badge[Tip]{variant=muted} Remote images still need a network connection.
:::
::::

## Layout and metrics

::: hero {eyebrow="Documentation toolkit"}
### Give readers a place to start

Group related material into cards, then link readers to the [release timeline](#release-timeline).
:::

:::: grid {columns=3}
::: metric {label="Guides ready" value="12"}
Reviewed and available to readers.
:::
::: metric {label="Open drafts" value="3"}
Waiting for a final check.
:::
::: card {title="Next review"}
Review examples on a narrow viewport.
:::
::::

::: progress {label="Launch checklist" value=12 max=15}
Twelve of fifteen items are complete.
:::

## Release timeline

:::: timeline {label="Documentation milestones"}
::: milestone {title="Draft ready" date=2026-12-12}
Review the quick-start guide and code samples.
:::
::: milestone {title="Public launch" date=2026-12-28}
Ship the standalone browser reference.
:::
::::

::: quote {by="Documentation team"}
A short example gives readers a place to start.
:::

## Inline feedback

Mark work as :tag[Documentation]{tone=accent}, show terminal output like :samp[Build complete], and offer optional hints with :spoiler[Use the offline export.]{label="Reveal hint"}.

::: figure {caption="The Markdown source and its interactive HTML export serve different workflows."}
| Format | Best for |
| --- | --- |
| Markdown | Editing and version control |
| HTML | Sharing an interactive offline page |
:::

## Charts

### Bar

```chart
{
  "type": "bar",
  "title": "ยอดสั่งซื้อรายเดือน",
  "labels": ["ม.ค.", "ก.พ.", "มี.ค.", "เม.ย."],
  "series": [
    {"name": "ออนไลน์", "values": [24, 37, 29, 48]},
    {"name": "หน้าร้าน", "values": [18, 25, 32, 30]}
  ]
}
```

### Line

```chart
{
  "type": "line",
  "title": "ผู้เข้าชมรายสัปดาห์",
  "labels": ["สัปดาห์ 1", "สัปดาห์ 2", "สัปดาห์ 3", "สัปดาห์ 4"],
  "series": [
    {"name": "ผู้เข้าชม", "values": [140, 180, 165, 230]}
  ]
}
```

### Area

```chart
{
  "type": "area",
  "title": "จำนวนเอกสารที่อ่าน",
  "labels": ["จ.", "อ.", "พ.", "พฤ.", "ศ."],
  "series": [
    {"name": "เอกสาร", "values": [18, 25, 22, 33, 43]}
  ]
}
```

### Pie

```chart
{
  "type": "pie",
  "title": "ประเภทเอกสาร",
  "labels": ["คู่มือ", "ตัวอย่าง", "API"],
  "values": [12, 8, 5]
}
```

### Donut

```chart
{
  "type": "donut",
  "title": "ช่องทางการเข้าชม",
  "labels": ["ค้นหา", "ลิงก์ตรง", "แนะนำต่อ"],
  "values": [52, 28, 20]
}
```

### Scatter

```chart
{
  "type": "scatter",
  "title": "เวลาอ่านและความยาวเอกสาร",
  "xLabel": "จำนวนหน้า",
  "yLabel": "นาที",
  "series": [
    {"name": "คู่มือ", "points": [[2, 4], [5, 8], [7, 13], [8, 12]]},
    {"name": "ตัวอย่าง", "points": [[2, 3], [4, 6], [6, 7], [8, 9]]}
  ]
}
```
