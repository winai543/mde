# MDE · Markdown Web Components

แปลง Markdown เป็นเอกสารที่โต้ตอบได้ในเบราว์เซอร์ ใช้ `markdown-it` อ่าน Markdown แล้วสร้าง Custom Elements ที่ขึ้นต้นด้วย `mde-` แต่ละตัวใช้ Shadow DOM สำหรับปุ่มและส่วนควบคุม ส่วนเนื้อหา HTML อยู่ใน Light DOM ผ่าน slot เพื่อให้เลือกข้อความ ใช้ลิงก์หัวข้อ และปรับธีมจากภายนอกได้

![มาสคอต MDE รูปกระดาษ Markdown พับมุมกำลังโบกมือ](public/brand/mde.webp)

อ่าน [สารบัญเอกสาร MDE](docs/index.md) สำหรับคู่มือเริ่มต้น การเขียน Markdown และ API reference

## Quick start

ใช้ Node.js 22.14 ขึ้นไป และ npm ในโฟลเดอร์โปรเจกต์

```sh
npm ci
npm run dev
```

เปิด URL ที่ Vite แสดง แล้วเลือก **Quick start** เพื่อแก้ตัวอย่างได้ทันที หรือเลือก **Blank document** แล้ววาง Markdown ด้านล่าง บนจอแคบสลับระหว่าง **Editor** และ **Preview** ได้

~~~~markdown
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
~~~~

เลือก **Product guide** เพื่อลองคู่มือการตั้งค่า workspace ที่มีขั้นตอน วิธีเชิญสมาชิกแบบแท็บ ตัวทดลองเลือกสิทธิ์ checklist และตารางสถานะที่กรองได้ ไฟล์ต้นฉบับอยู่ใน [examples/product-guide.md](examples/product-guide.md)


เปิด **Docs** ใน Playground เพื่อดูสรุป แล้วกด **อ่านเอกสารฉบับเต็ม** เพื่อเปิดศูนย์เอกสารที่ `/docs/` เมื่อรัน Vite สามารถเปิด URL ของไฟล์ `.md` โดยตรงได้ด้วย

- **Sync scroll** เลื่อนสองฝั่งตามสัดส่วนความยาวเอกสาร
- ติ๊กงานใน Preview เพื่อแก้เครื่องหมายในต้นฉบับทันที
- **Reset** คืนต้นฉบับของตัวอย่างปัจจุบัน ใช้ Undo เพื่อย้อนกลับ
- **Export .md** ดาวน์โหลดต้นฉบับปัจจุบัน ภาพที่อ้างด้วย URL ยังเป็นลิงก์เดิม
- **Export .html** ดาวน์โหลด HTML ไฟล์เดียวพร้อม CSS และ JavaScript เปิดได้โดยตรงในเบราว์เซอร์
- เก็บร่างแต่ละตัวอย่างไว้ในหน่วยความจำจนกว่าจะโหลดหน้าใหม่ ควรส่งออกก่อนปิดหน้า

ใช้ `npm run build` เพื่อสร้างเว็บใน `dist/` และ `npm test` เพื่อทดสอบผ่าน Playwright หลังติดตั้ง Chromium ด้วย `npx playwright install chromium` ชุดทดสอบตรวจ keyboard navigation, accessibility tree, การกรอง HTML และการเปิดไฟล์ HTML ที่ส่งออกโดยตรงจากเครื่อง

## ใช้ engine ในโปรเจกต์อื่น

ในแอป Vite ให้ติดตั้งจากโฟลเดอร์นี้ด้วย `npm install /path/to/MDE` หรือใช้ `npm pack` แล้วติดตั้งไฟล์ tgz ที่ได้ ตัวอย่างนี้ใช้ชื่อแพ็กเกจในเครื่อง ยังไม่ได้เผยแพร่ขึ้น npm

วาง `<article id="post"></article><script type="module" src="/src/main.js"></script>` ใน `index.html` แล้วใส่ตัวอย่างนี้ไว้ใน `src/main.js`

```js
import { createEngine } from 'mde'

const engine = createEngine()

const post = document.querySelector('#post')
const source = '# บันทึกวันนี้\n\n- [ ] อ่านคู่มือ'
const env = {}
const root = engine.render(source, post, {
  theme: 'ocean',
  env,
  anchorPrefix: 'post-42-',
  taskStorageKey: 'post-42',
  dividerVariant: 'gradient',
  dividerLabel: '✦',
  bulletStyle: 'square',
  dropCap: true
})
console.log(env.diagnostics)

post.addEventListener('mde-task-change', event => {
  const { title, index, line, checked } = event.detail
  console.log(title, index, line, checked)
})
```

`engine.render(source, target, options?)` รับสตริงและ DOM Element แทนที่เนื้อหาใน target แล้วคืน `mde-document` ทันที การเน้นโค้ด สมการ และแผนภาพโหลดแยกเมื่อพบในเอกสาร เรียกซ้ำเมื่อ source เปลี่ยน สถานะเปิดปิด การกรองและการเรียงตารางจะเริ่มใหม่

| Option | ค่าเริ่มต้น | การใช้งาน |
| --- | --- | --- |
| anchorPrefix | สตริงว่าง | แยก ID ของแต่ละเอกสารในหน้าเดียวกัน รวมลิงก์ภายในและเชิงอรรถ |
| theme | สืบทอด CSS | เลือก `light`, `dark` หรือ `ocean` |
| allowDemos | false | เปิดปุ่ม Run demo สำหรับเอกสารที่เชื่อถือได้ |
| env | อ็อบเจ็กต์ใหม่ | อ่าน `env.diagnostics` หลัง render และส่งข้อมูลให้ปลั๊กอิน |
| taskStorageKey | สตริงว่าง | ระบุชื่อเอกสารเพื่อเปิด localStorage |
| dropCap | false | ขยายอักษรแรกของย่อหน้าหลักแรก |
| dividerVariant | solid | เลือก solid, dashed หรือ gradient |
| dividerLabel | สตริงว่าง | ข้อความกลางเส้นคั่น |
| bulletStyle | สตริงว่าง | ค่า CSS list-style-type เช่น circle หรือ square |

Event ส่งขึ้นไปยัง element แม่เสมอ โดย line เริ่มที่ 1 และ index เริ่มที่ 0 นับเฉพาะงานชื่อเดียวกัน หากเปิด taskStorageKey สถานะที่บันทึกไว้จะมีผลเหนือเครื่องหมายใน source ใช้ key ใหม่เมื่อต้องการแยกชุดข้อมูล การเปลี่ยนชื่องานหรือสลับงานชื่อซ้ำอาจเปลี่ยนการจับคู่ Playground ใช้ event แก้ source จึงปิด taskStorageKey ไว้

## ใช้เป็น Web Component

ในแอป Vite ที่ติดตั้ง `mde` แล้ว ให้เพิ่ม `import 'mde/viewer'` ในไฟล์ JavaScript หลัก การ import นี้ลงทะเบียน `<mde-viewer>` ให้เบราว์เซอร์

```html
<mde-viewer theme="ocean">
  <script type="text/markdown">
# คู่มือการใช้งาน

- [ ] อ่านขั้นตอนติดตั้ง
- [ ] ทดลองใช้งาน
  </script>
</mde-viewer>

<mde-viewer src="/docs/product-guide.md" ui></mde-viewer>
```

วางไฟล์ให้เว็บเสิร์ฟเป็น Markdown เช่น `public/docs/product-guide.md` ในแอป Vite ลิงก์และรูปภาพที่ใช้พาธสัมพัทธ์จะยึดตำแหน่งของไฟล์ต้นฉบับ ส่วนไฟล์ข้ามโดเมนต้องเปิด CORS ให้กับแอป

`ui` เป็น boolean attribute เพิ่มเมื่อจะใช้ปลั๊กอิน MDE UI เช่น `:badge[Beta]`, `::: card` หรือ code fence ภาษา `flow` คอมโพเนนต์จะโหลดชุดปลั๊กอินเมื่อมีแอตทริบิวต์นี้ หากต้องการปิดให้เอาแอตทริบิวต์ออก

ตั้ง Markdown จาก JavaScript ได้โดยกำหนดพร็อพเพอร์ตี `markdown` ค่านั้นมีลำดับก่อน `src` และ Markdown แบบ inline ตั้งเป็น `null` เพื่อกลับไปใช้ค่าจาก HTML

```js
import 'mde/viewer'

const viewer = document.querySelector('mde-viewer')
viewer.addEventListener('mde-render', ({ detail }) => {
  console.log(detail.env.diagnostics)
})
viewer.addEventListener('mde-error', ({ detail }) => {
  console.error(detail.error)
})
viewer.markdown = '# เอกสารที่อัปเดตแล้ว'
```

ใช้ `theme="light"`, `theme="dark"` หรือ `theme="ocean"` เพื่อเลือกธีม ใช้ `anchor-prefix` เมื่อต้องกำหนดรหัสหัวข้อให้คงที่ข้ามการโหลดหน้า และใช้ `task-storage-key` เมื่อต้องการเก็บสถานะเช็กลิสต์

## MDE UI

![มาสคอต MDE UI ถือแผงแท็บสีเทอร์ควอยซ์](public/brand/mde-ui.webp)

เปิดชุดปลั๊กอิน UI อย่างเป็นทางการด้วย `.use(mdeUI)` บน engine ที่มีอยู่ หรือสร้าง engine ใหม่ตามตัวอย่างนี้

```js
import { createEngine } from 'mde'
import { mdeUI } from 'mde/ui'

const engine = createEngine().use(mdeUI)
engine.render(':badge[Ready] กด :kbd[Enter] เพื่อ ==เริ่มต้น==', document.querySelector('#post'))
```

MDE ปกติยังทำงานเหมือนเดิมเมื่อไม่ได้ติดตั้งปลั๊กอิน เลือก **MDE UI** ใน Playground เพื่อทดลอง [ตัวอย่าง](examples/mde-ui.md) และส่งออก HTML พร้อมปลั๊กอิน

ชุดนี้มีปลั๊กอิน 26 ตัว ครอบคลุมสไลด์นำเสนอ แผนภาพ กราฟข้อมูล กล่องเนื้อหา เลย์เอาต์การ์ด ตัวเลขสรุป แถบความคืบหน้า ไทม์ไลน์ และข้อความที่กดเปิดดูได้ หากต้องการเส้นข้างย่อหน้าหรือปิดสารบัญ ให้ใช้ `.use(mdeUI, { paragraph: true, outline: false })` หากต้องการเฉพาะแผนภาพ ให้ import `flowPlugin` จาก `mde/ui` แล้วเรียก `.use(flowPlugin)` ดู [รายการปลั๊กอินและตัวเลือกทั้งหมด](ui/README.md)

สำหรับโปรเจกต์ที่ติดตั้ง MDE 1.x อยู่แล้วและต้องการแยกแพ็กเกจ ให้รัน `npm pack ./ui` จากโฟลเดอร์ MDE แล้วติดตั้งไฟล์ที่ได้ด้วย `npm install /path/to/mde-ui-1.0.0.tgz` ในแอป จากนั้นเปลี่ยน import เป็น `import { mdeUI } from 'mde-ui'` ตัวเสริมใช้ engine เดิมผ่าน peer dependency

## Interactive blocks และการตรวจ directive

| Directive | ตัวเลือก | เนื้อหา |
| --- | --- | --- |
| `callout` | `type` เป็น `note`, `tip`, `info`, `warning`, `caution` หรือ `important` และ `title` เป็นข้อความ | Markdown ทั่วไป ค่า type เริ่มต้นคือ `note` |
| `tabs` | `label` เป็นชื่อชุดแท็บ | บล็อก `tab` อย่างน้อยหนึ่งบล็อก |
| `tab` | `title` เป็นชื่อแท็บและต้องระบุ | Markdown ของแท็บ อยู่ภายใน `tabs` โดยตรง |
| `steps` | `label` เป็นชื่อรายการขั้นตอน | บล็อก `step` อย่างน้อยหนึ่งบล็อก |
| `step` | `title` เป็นชื่อขั้นตอนและต้องระบุ | Markdown ของขั้นตอน อยู่ภายใน `steps` โดยตรง |
| `demo` | `title` เป็นชื่อ preview | code fence โดยตรงหนึ่งบล็อก ใช้ภาษา `html`, `js` หรือ `javascript` ใส่คำอธิบาย Markdown เพิ่มได้ |

โฟกัสแท็บด้วย Tab ใช้ลูกศรซ้ายและขวาเพื่อเปลี่ยนแท็บ ใช้ Home และ End เพื่อไปแท็บแรกหรือสุดท้าย แล้วกด Tab เพื่อเข้าเนื้อหาที่เลือก ตัวกรองตารางแสดงจำนวนแถวที่ตรงกัน และหัวคอลัมน์แจ้งลำดับการเรียง

เลือก **Demo calculator** ใน Playground เพื่อคำนวณราคาโดยเลือก preset ปรับชั่วโมง และเผื่องบ สลับ **Preview** กับ **Code** เพื่ออ่านหรือคัดลอกโค้ดโดยคงค่าที่ทดลองไว้ ปุ่ม **Fit**, **Tablet** และ **Phone** ปรับความกว้างของ preview ตามพื้นที่ที่มี ปุ่ม **Run again** เริ่มเดโมใหม่ ส่วน **Clear preview** หยุดและปิด preview

`engine.validate(source)` ตรวจ directive ด้วยชุดปลั๊กอินของ engine โดยไม่ต้องมี target ส่วน `engine.render(source, target, { env })` เติมผลชุดเดียวกันใน `env.diagnostics` ทุกครั้ง แต่ละรายการมี `directive`, `code`, `line` ที่เริ่มจาก 1 และ `message` ที่บอกวิธีแก้ ใน Playground เปิด **directive issues** แล้วกดหมายเลขบรรทัดเพื่อกลับไปแก้ที่ editor

```js
const issues = engine.validate('::: callout {type=urgent}\nตรวจรายการ\n:::')
console.log(issues[0])
// { directive: 'callout', code: 'invalid-value', line: 1, message: '...' }
```

เมื่อรูปแบบตัวเลือกผิด MDE คงข้อความไว้ในเอกสาร เมื่อค่าผิด schema ระบบรายงานและใช้ค่าเริ่มต้นของ component ตัวเลือกที่เขียนซ้ำใช้ค่าตัวแรก บล็อกที่ขาดตัวปิดจะสิ้นสุดที่ขอบเขตของบล็อกแม่หรือท้ายเอกสาร

## ปลั๊กอินสำหรับนักพัฒนา

แต่ละ engine ที่สร้างด้วย `createEngine()` มี parser, ปลั๊กอิน และ component override ของตัวเอง ติดตั้งปลั๊กอินด้วย `engine.use()` ก่อนเรนเดอร์

```js
import { createEngine } from 'mde'

const engine = createEngine().use({
  name: 'acme-heading',
  setup({ overrideComponent }, { tag }) {
    overrideComponent('mde-heading', tag)
  },
}, { tag: 'acme-heading' })

engine.render('# หัวข้อ', document.querySelector('#post'))
```

ตัวอย่างนี้ให้แอปลงทะเบียน `acme-heading` ด้วย `customElements.define()` และใช้ `<slot>` เพื่อแสดงหัวข้อเดิม แบบระบุชื่อแท็กจะย้าย attributes และ children เดิมให้ รวมถึง ID ที่ใช้เป็นจุดอ้างอิง หากต้องการปรับ component เดิม ให้ส่งฟังก์ชันแทนชื่อแท็ก ฟังก์ชันรับ `(element, { env })` และคืน `HTMLElement` เพื่อแทนที่ หรือคืน `undefined` เพื่อใช้ element เดิม

| API | ใช้เมื่อ |
| --- | --- |
| `engine.use({ name, setup }, options?)` | ลงทะเบียนปลั๊กอินก่อน render โดย setup ทำงานแบบ synchronous หนึ่งครั้งต่อชื่อในแต่ละ engine และรายงานข้อผิดพลาดเมื่อชื่อซ้ำ |
| `setup({ markdown }, options)` | เรียก `markdown.use(plugin, options)` สำหรับปลั๊กอิน markdown-it หรือเพิ่มกฎผ่าน `markdown.inline.ruler`, `markdown.block.ruler` และ `markdown.renderer.rules` |
| `registerFence(language, tag)` | ให้บล็อกโค้ดที่ระบุชื่อภาษาส่งเนื้อหาไปยัง Custom Element |
| `registerBlockDirective(name, tag, options?)` | ให้ `::: name` ครอบเนื้อหา Markdown ที่เรนเดอร์แล้ว |
| `registerInlineDirective(name, tag, options?)` | ให้ `:name[text]` สร้าง Custom Element ในบรรทัด |
| `enableFrontMatter()` | อ่าน YAML ต้นเอกสารเป็น `env.frontMatter` |
| `afterRender(callback)` | อ่านและปรับ DOM ของเอกสารก่อนนำไปแสดง |
| `overrideComponent(tag, replacement)` | ปรับหรือแทน Custom Element ภายใน `mde-document` หลัง MDE สร้างโครงสร้างแล้วและก่อนแสดงในหน้า ทำงานจาก element ลูกไปหา element แม่ เมื่อมีหลายปลั๊กอิน override แท็กเดียวกัน ใช้ตัวที่ลงทะเบียนล่าสุด |
| `engine.render(source, target, { env })` | ส่งข้อมูลต่อการเรนเดอร์ให้กฎ parser, renderer และ callback ของ override ถ้าไม่ระบุจะสร้างอ็อบเจ็กต์ใหม่ทุกครั้ง |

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

~~~~markdown
```flow
Markdown -> Plugin -> Preview
```
~~~~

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
customElements.define('acme-badge', class extends HTMLElement {
  connectedCallback() {
    if (this.shadowRoot) return
    const badge = document.createElement('mark')
    badge.style.background = this.dataset.variant === 'accent' ? '#fce388' : '#e5e7eb'
    badge.append(document.createElement('slot'))
    this.attachShadow({ mode: 'open' }).append(badge)
  }
})
```

~~~~markdown
:::: notice {variant="warning"}
**ตรวจสอบก่อนเผยแพร่** :badge[ฉบับร่าง]{variant=muted}

::: notice
- กล่องด้านในยังรองรับ Markdown
:::
::::
~~~~

- ชื่อ directive ใช้ตัวพิมพ์เล็ก ตัวเลข และขีดกลาง โดยเริ่มด้วยตัวอักษร
- Block เปิดด้วย colon อย่างน้อยสามตัวตามด้วยชื่อ ปิดด้วย colon อย่างน้อยเท่ากับตัวเปิดบนบรรทัดของตัวเอง เมื่อต้องการซ้อนใช้ colon ของบล็อกด้านนอกยาวกว่าด้านใน บรรทัด colon ใน code fence เป็นส่วนหนึ่งของโค้ด
- Inline ใช้ `:ชื่อ[ข้อความ]` ข้อความรองรับ Markdown ในบรรทัดเดียว เช่น ตัวหนาและตัวเอียง ใช้ backslash เพื่อเขียนวงเล็บเหลี่ยมเป็นข้อความ
- ตัวเลือกเป็น `{key=value key2="หลายคำ"}` รองรับค่าแบบไม่ใส่เครื่องหมาย คำพูดเดี่ยว และคำพูดคู่ MDE ส่งเป็น `data-*` ที่ escape แล้ว อ่าน `variant` ด้วย `this.dataset.variant`
- ชื่อที่ไม่ได้ลงทะเบียนคงเป็น Markdown ปกติ หากลงทะเบียนชื่อซ้ำในประเภทเดียวกัน ตัวล่าสุดมีผลสำหรับ engine นั้น ปลั๊กอินที่ส่ง `options.attributes` ระบุคีย์ที่รับได้ กำหนด `required: true` เมื่อต้องการค่าที่ไม่ว่าง และใช้ `values` เพื่อจำกัดค่าที่รับได้

### Front matter และ post-render hook

เปิด front matter จากปลั๊กอินด้วย `enableFrontMatter()` แล้วเขียน YAML mapping คร่อมด้วย `---` ที่บรรทัดแรกของเอกสาร

~~~~markdown
---
title: คู่มือการใช้งาน
toc: true
---

# เริ่มต้น
~~~~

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

## รายการ Component

| Markdown | Component | การทำงาน |
| --- | --- | --- |
| เอกสาร | mde-document | ขอบเขตเอกสารและธีม |
| H1 ถึง H6 | mde-heading | สร้าง ID รองรับภาษาไทย เติมเลขเมื่อซ้ำ มีลิงก์และปุ่มคัดลอก |
| ย่อหน้า | mde-paragraph | กำหนดความกว้าง ระยะบรรทัด และ drop cap |
| เส้นคั่น | mde-divider | เลือกรูปแบบและป้ายข้อความ |
| รายการ | mde-list | คง ol, ul, li และลำดับซ้อน |
| งาน | mde-task-list, mde-task-item | checkbox พร้อม event |
| โค้ดสั้น | mde-inline-code | คลิกเพื่อคัดลอก |
| บล็อกโค้ด | mde-code-block | Highlight.js ชุด common เลขบรรทัด คัดลอก และตัดบรรทัด |
| ข้อความอ้างอิง | mde-callout | quote, tip, note, info, important, warning, caution |
| ตาราง | mde-table | เลื่อนแนวนอน ค้นหาและเรียงตามคอลัมน์ |
| ลิงก์ | mde-link | แสดงปลายทางเมื่อชี้ เปิดเว็บภายนอกในแท็บใหม่ |
| รูปภาพ | mde-image | โหลดเมื่อใกล้จอ ใช้ title หรือ alt เป็นคำบรรยาย คลิกซูม ยกเว้นรูปที่เป็นลิงก์ |
| เชิงอรรถ | mde-footnote | แสดงเมื่อชี้หรือโฟกัส |
| แผนภาพ | mde-mermaid | กดบวกหรือลบเพื่อซูม ลากเพื่อเลื่อน |
| สมการ | mde-math | KaTeX ทั้งแบบในบรรทัดและแยกบล็อก |
| เนื้อหาพับได้ | mde-details | ใช้ details และ summary ของเบราว์เซอร์ |

คง strong, em, s และส่วนย่อยของตารางเป็น native HTML เพื่อลดจำนวน Shadow Root ใช้ API render เพื่อสร้างโครงสร้างภายในที่แต่ละ component ต้องใช้

## ตัวอย่างไวยากรณ์

เพิ่มช่วงบรรทัดในวงเล็บปีกกาหลังชื่อภาษา ภาษาที่ไม่รู้จักจะแสดงเป็นข้อความธรรมดา

~~~~markdown
```js {1,3-4}
const a = 1
const b = 2
const c = a + b
console.log(c)
```

> [!TIP]
> ข้อแนะนำ

อ่านต่อได้ที่เชิงอรรถ[^1]

[^1]: รายละเอียดเพิ่มเติม

$E=mc^2$

$$
a^2 + b^2 = c^2
$$

```mermaid
flowchart LR
  A[Markdown] --> B[Preview]
```

<details>
<summary>อ่านเพิ่ม</summary>

เนื้อหา **Markdown**
</details>
~~~~

เขียน details แยกบรรทัดตามตัวอย่าง ใช้ `<details open>` เพื่อเปิดไว้ตั้งแต่ต้น รองรับ summary แบบข้อความล้วนและกล่องชั้นเดียว

## ธีม

เลือก `light`, `dark` หรือ `ocean` ผ่าน `render(..., { theme })` หรือกดปุ่มธีมใน Playground ตั้ง `root.dataset.theme = 'dark'` เพื่อเปลี่ยนธีมโดยคงแท็บและตัวกรองที่ใช้อยู่ หากเลือก preset ให้กำหนด CSS variables บน `mde-document` โดยตรงเพื่อปรับทับค่าสีของ preset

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

## เผยแพร่เป็น HTML

เลือกธีมแล้วกด **Export .html** ใน Playground ดับเบิลคลิกเปิด `mde-document.html` ในเบราว์เซอร์ ส่งไฟล์ให้ผู้อื่น หรืออัปโหลดไฟล์เดียวไปยัง static hosting ได้เลย

ไฟล์ HTML ฝัง CSS, JavaScript, ฟอนต์สมการ และรูปประกอบของตัวอย่าง **Media & details** ธีม ปลั๊กอินตัวอย่าง แท็บ ตาราง สมการ แผนภาพ และ demo ใช้ได้เมื่อเปิดไฟล์โดยตรง รูปจาก URL ภายนอกยังโหลดจากต้นทาง ส่วนรูปอื่นที่อ้างด้วยพาธสัมพัทธ์จะอ้างจากตำแหน่งของไฟล์ HTML สถานะ checklist เริ่มจาก Markdown ที่ส่งออกและบันทึกต่อเมื่อเบราว์เซอร์เปิดให้ใช้ localStorage

## ขอบเขตการใช้งาน

- ใช้กับ browser และ bundler ที่รองรับ ESM, CSS และ dynamic import ไม่มี SSR
- ใช้ HTTPS หรือ localhost เพื่อให้ Clipboard API ทำงาน
- ปิด raw HTML ยกเว้นรูปแบบ details ที่กำหนด และกรอง HTML จาก parser ด้วย DOMPurify ก่อนแสดงผล Mermaid ใช้ strict mode และกรอง SVG แยก รูปภายนอกยังส่งคำขอไปยังเว็บไซต์ต้นทาง
- เปิด `allowDemos` เฉพาะเอกสารที่เชื่อถือได้ Playground และ HTML ที่ส่งออกเปิดตัวเลือกนี้ โค้ดเริ่มทำงานเมื่อกด Run ใน sandbox iframe ที่แยก origin และใช้ Content Security Policy จำกัดการโหลดทรัพยากร ผู้ใช้ควรตรวจโค้ดก่อนกด Run เพราะ demo ยังเรียกใช้ JavaScript และนำทางภายใน iframe ของตัวเองได้
- หากรับเอกสารจากบุคคลอื่น ควรกำหนดเพดานขนาดและนโยบายแหล่งรูปภาพที่แอปก่อน render ตัว engine ประมวลผลเอกสารทั้งฉบับใน main thread


## ร่วมพัฒนา

อ่านขั้นตอนติดตั้งและทดสอบใน [คู่มือสำหรับผู้ร่วมพัฒนา](CONTRIBUTING.md) โปรเจกต์ใช้ [MIT License](LICENSE)

ดูที่มาของภาพมาสคอตทั้งสองรุ่นใน [บันทึกงานภาพ](public/brand/README.md)
