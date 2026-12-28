# สร้างปลั๊กอิน

## ลงทะเบียนปลั๊กอินและอ่าน PluginContext

แต่ละ engine ที่สร้างด้วย `createEngine()` มี parser, ปลั๊กอิน และ component override ของตัวเอง ติดตั้งปลั๊กอินด้วย `engine.use()` ก่อนเรนเดอร์

```js
import { createEngine } from 'mde'

const engine = createEngine().use(
  {
    name: 'acme-heading',
    setup({ overrideComponent }, { tag }) {
      overrideComponent('mde-heading', tag)
    },
  },
  { tag: 'acme-heading' },
)

engine.render('# หัวข้อ', document.querySelector('#post'))
```

ตัวอย่างนี้ให้แอปลงทะเบียน `acme-heading` ด้วย `customElements.define()` และใช้ `<slot>` เพื่อแสดงหัวข้อเดิม แบบระบุชื่อแท็กจะย้าย attributes และ children เดิมให้ รวมถึง ID ที่ใช้เป็นจุดอ้างอิง หากต้องการปรับ component เดิม ให้ส่งฟังก์ชันแทนชื่อแท็ก ฟังก์ชันรับ `(element, { env })` และคืน `HTMLElement` เพื่อแทนที่ หรือคืน `undefined` เพื่อใช้ element เดิม

| API                                            | ใช้เมื่อ                                                                                                                                                                      |
| ---------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `engine.use({ name, setup }, options?)`        | ลงทะเบียนปลั๊กอินก่อน render โดย setup ทำงานแบบ synchronous หนึ่งครั้งต่อชื่อในแต่ละ engine และรายงานข้อผิดพลาดเมื่อชื่อซ้ำ                                                                    |
| `setup({ markdown }, options)`                 | เรียก `markdown.use(plugin, options)` สำหรับปลั๊กอิน markdown-it หรือเพิ่มกฎผ่าน `markdown.inline.ruler`, `markdown.block.ruler` และ `markdown.renderer.rules`                      |
| `registerFence(language, tag)`                 | ให้บล็อกโค้ดที่ระบุชื่อภาษาส่งเนื้อหาไปยัง Custom Element                                                                                                                              |
| `registerBlockDirective(name, tag, options?)`  | ให้ `::: name` ครอบเนื้อหา Markdown ที่เรนเดอร์แล้ว                                                                                                                               |
| `registerInlineDirective(name, tag, options?)` | ให้ `:name[text]` สร้าง Custom Element ในบรรทัด                                                                                                                               |
| `enableFrontMatter()`                          | อ่าน YAML ต้นเอกสารเป็น `env.frontMatter`                                                                                                                                     |
| `afterRender(callback)`                        | อ่านและปรับ DOM ของเอกสารก่อนนำไปแสดง                                                                                                                                         |
| `overrideComponent(tag, replacement)`          | ปรับหรือแทน Custom Element ภายใน `mde-document` หลัง MDE สร้างโครงสร้างแล้วและก่อนแสดงในหน้า ทำงานจาก element ลูกไปหา element แม่ เมื่อมีหลายปลั๊กอิน override แท็กเดียวกัน ใช้ตัวที่ลงทะเบียนล่าสุด |
| `engine.render(source, target, { env })`       | ส่งข้อมูลต่อการเรนเดอร์ให้กฎ parser, renderer และ callback ของ override ถ้าไม่ระบุจะสร้างอ็อบเจ็กต์ใหม่ทุกครั้ง                                                                             |

### เพิ่มไวยากรณ์และใช้ปลั๊กอินที่มีอยู่

ปลั๊กอิน MDE ใช้ `name` และ `setup` เป็นจุดเชื่อมต่อ ส่วนกฎ Markdown ใช้ API ของ markdown-it v14 ที่ engine ใช้อยู่ ตัวอย่างนี้ส่งปลั๊กอินของ markdown-it เข้า parser โดยตรง [คู่มือ markdown-it v14](https://github.com/markdown-it/markdown-it/tree/14.1.0#plugins-load)

```js
// ติดตั้ง markdown-it-container ในแอปก่อนใช้ตัวอย่างนี้
import { createEngine } from 'mde'
import container from 'markdown-it-container'

const notice = {
  name: 'acme-notice',
  setup({ markdown }) {
    markdown.use(container, 'notice')
  },
}

const engine = createEngine().use(notice)
engine.render('::: notice\n**ประกาศ**\n:::', document.querySelector('#post'))
```

เลือกตัวอย่าง **Plugins** ใน Playground เพื่อลอง `==ข้อความ==` ที่เรนเดอร์เป็น `<demo-highlight>` และ override ที่เติมขอบให้ `mde-paragraph` ดูโค้ดใน `examples/highlight-plugin.js`

แพ็กเกจมี TypeScript declarations สำหรับ `MdePlugin<Options>`, `PluginContext` และ `RenderOptions` ใช้ชื่อ rule และ Custom Element ที่มี prefix ของปลั๊กอินเพื่อเลี่ยงชื่อซ้ำ เพราะเบราว์เซอร์ใช้ Custom Elements registry ร่วมกันในหน้าเดียว แม้ parser แต่ละ engine จะแยกกัน

ปลั๊กอินรัน JavaScript ด้วยสิทธิ์ของแอป ติดตั้งจากแหล่งที่เชื่อถือได้ คงการปิด raw HTML สำหรับเอกสารทั่วไป และใช้ `markdown.utils.escapeHtml()` ก่อนประกอบข้อความจาก token ลงใน HTML

### สร้างปลั๊กอินแบบ Mermaid

ใช้ `registerFence('flow', 'demo-flow')` เมื่อปลั๊กอินอ่านข้อมูลจากบล็อกที่ขึ้นต้นด้วยสาม backticks และชื่อภาษา เช่น

````markdown
```flow
Markdown -> Plugin -> Preview
```
````

```js
import { createEngine } from 'mde'
import { FlowElement } from './flow-element.js'

const flowPlugin = {
  name: 'example-flow',
  setup({ registerFence }) {
    if (!customElements.get('example-flow'))
      customElements.define('example-flow', FlowElement)
    registerFence('flow', 'example-flow')
  },
}

const engine = createEngine().use(flowPlugin)
```

ใน `connectedCallback()` ให้อ่านข้อมูลจาก `this.textContent` และอ่านชื่อภาษาพร้อมตัวเลือกหลัง backticks จาก `this.dataset.info` เช่น `flow compact` MDE escape เนื้อหาและตัวเลือกก่อนส่งเข้า element ให้ใช้ `textContent` เมื่อแสดงข้อความ หรือใช้ renderer ที่รองรับข้อมูลจากผู้ใช้เมื่อต้องการสร้างแผนภาพ

ชื่อภาษาไม่สนตัวพิมพ์เล็กใหญ่ การลงทะเบียนมีผลต่อ engine ที่ติดตั้งปลั๊กอินเท่านั้น โดยชื่อภาษาที่ไม่ได้ลงทะเบียนยังแสดงเป็นโค้ดตามปกติ Mermaid ใช้กลไกเดียวกัน ถ้าต้องการเปลี่ยน renderer ของ Mermaid ให้ลงทะเบียนชื่อ `mermaid` กับแท็กใหม่ ตัวที่ลงทะเบียนล่าสุดมีผล

เลือก **Plugins** ใน Playground เพื่อลอง `flow` ใช้ `->` หรือ `→` คั่นแต่ละขั้นตอน แผนภาพจะเรียงแนวตั้งเมื่อพื้นที่แคบหรือมีมากกว่าสี่ขั้นตอน ตัวอย่างอยู่ใน `examples/flow-plugin.js`

### Block และ Inline directive

ใช้ directive เมื่อ component ต้องรับเนื้อหาที่ผ่านการแปลง Markdown แล้ว ลงทะเบียนชื่อกับ Custom Element ภายใน `setup()`

```js
const directives = {
  name: 'acme-directives',
  setup({ registerBlockDirective, registerInlineDirective }) {
    registerBlockDirective('notice', 'acme-notice')
    registerInlineDirective('badge', 'acme-badge', {
      attributes: {
        variant: { required: true, values: ['muted', 'accent'] },
      },
    })
  },
}
```

ให้แอปลงทะเบียน `acme-notice` ด้วย `customElements.define()` และใช้ slot เพื่อแสดง Markdown ที่เรนเดอร์แล้ว ตัวอย่างนี้ให้ badge อ่านค่าที่ส่งมาจาก Markdown และแสดงเนื้อหาผ่าน slot

```js
customElements.define(
  'acme-badge',
  class extends HTMLElement {
    connectedCallback() {
      if (this.shadowRoot) return
      const badge = document.createElement('mark')
      badge.style.background =
        this.dataset.variant === 'accent' ? '#fce388' : '#e5e7eb'
      badge.append(document.createElement('slot'))
      this.attachShadow({ mode: 'open' }).append(badge)
    }
  },
)
```

```markdown
:::: notice {variant="warning"}
**ตรวจสอบก่อนเผยแพร่** :badge[ฉบับร่าง]{variant=muted}

::: notice

- กล่องด้านในยังรองรับ Markdown
  :::
  ::::
```

- ชื่อ directive ใช้ตัวพิมพ์เล็ก ตัวเลข และขีดกลาง โดยเริ่มด้วยตัวอักษร
- Block เปิดด้วย colon อย่างน้อยสามตัวตามด้วยชื่อ ปิดด้วย colon อย่างน้อยเท่ากับตัวเปิดบนบรรทัดของตัวเอง เมื่อต้องการซ้อนใช้ colon ของบล็อกด้านนอกยาวกว่าด้านใน บรรทัด colon ใน code fence เป็นส่วนหนึ่งของโค้ด
- Inline ใช้ `:ชื่อ[ข้อความ]` ข้อความรองรับ Markdown ในบรรทัดเดียว เช่น ตัวหนาและตัวเอียง ใช้ backslash เพื่อเขียนวงเล็บเหลี่ยมเป็นข้อความ
- ตัวเลือกเป็น `{key=value key2="หลายคำ"}` รองรับค่าแบบไม่ใส่เครื่องหมาย คำพูดเดี่ยว และคำพูดคู่ MDE ส่งเป็น `data-*` ที่ escape แล้ว อ่าน `variant` ด้วย `this.dataset.variant`
- ชื่อที่ไม่ได้ลงทะเบียนคงเป็น Markdown ปกติ หากลงทะเบียนชื่อซ้ำในประเภทเดียวกัน ตัวล่าสุดมีผลสำหรับ engine นั้น ปลั๊กอินที่ส่ง `options.attributes` ระบุคีย์ที่รับได้ กำหนด `required: true` เมื่อต้องการค่าที่ไม่ว่าง และใช้ `values` เพื่อจำกัดค่าที่รับได้

### Front matter และ post-render hook

เปิด front matter จากปลั๊กอินด้วย `enableFrontMatter()` แล้วเขียน YAML mapping คร่อมด้วย `---` ที่บรรทัดแรกของเอกสาร

```markdown
---
title: คู่มือการใช้งาน
toc: true
---

# เริ่มต้น
```

```js
import { createEngine } from 'mde'

const engine = createEngine().use({
  name: 'acme-document-metadata',
  setup({ enableFrontMatter, afterRender }) {
    enableFrontMatter()
    afterRender(({ root, env }) => {
      const title = env.frontMatter?.title
      if (typeof title === 'string') root.setAttribute('aria-label', title)
    })
  },
})

const env = {}
engine.render(source, document.querySelector('#post'), { env })
console.log(env.frontMatter)
```

ข้อมูลอยู่ที่ `env.frontMatter` และไม่แสดงในเนื้อหา การแปลงจะคงเลขบรรทัดเดิมไว้สำหรับ event ของงาน หาก YAML ที่มีตัวปิดไม่ถูกต้อง จะคงข้อความเดิมไว้ให้แก้ต่อและรายงานข้อความผิดพลาดใน `env.frontMatterError` รองรับ mapping ที่มีข้อมูลซ้อนกัน และปิด YAML aliases

`afterRender(callback)` ทำงานแบบ synchronous ตามลำดับที่ลงทะเบียน หลังใช้ component overrides และก่อนนำเอกสารเข้า target ใช้ `root` เพื่ออ่านโครงสร้างและสร้างสารบัญ หรือเติม attributes จาก metadata ช่วงนี้ยังวัดขนาดที่แสดงบนหน้าจอไม่ได้ และ component ที่โหลดแบบ async อาจยังไม่พร้อมใช้งาน

เลือก **Plugin directives** ใน Playground เพื่อทดสอบทั้งสอง directive, front matter, สารบัญ และ code fence `flow` ในเอกสารเดียวกัน ดูโค้ดใน `examples/directives-plugin.js`
