# ธีมและการเผยแพร่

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

## เผยแพร่ Playground และ Docs บน GitHub Pages

ตั้ง **Settings → Pages → Build and deployment → Source** เป็น **GitHub Actions** ในรีโพ GitHub แล้ว push ไปยัง default branch หรือเลือก **Actions → Deploy to GitHub Pages → Run workflow** จาก default branch ดู [วิธีตั้งค่า GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)

Workflow อ่าน base path ของไซต์จาก GitHub Pages แล้ว build ด้วย Vite และเผยแพร่โฟลเดอร์ `dist` สำหรับ project site ที่ชื่อรีโพ `MDE` จะได้ Playground ที่ `/MDE/` ส่วน Docs อยู่ที่ `/MDE/docs/` ดู URL จริงใน environment **github-pages** หลัง deploy สำเร็จ

## ขอบเขตการใช้งาน

- ใช้กับ browser และ bundler ที่รองรับ ESM, CSS และ dynamic import ไม่มี SSR
- ใช้ HTTPS หรือ localhost เพื่อให้ Clipboard API ทำงาน
- ปิด raw HTML ยกเว้นรูปแบบ details ที่กำหนด และกรอง HTML จาก parser ด้วย DOMPurify ก่อนแสดงผล Mermaid ใช้ strict mode และกรอง SVG แยก รูปภายนอกยังส่งคำขอไปยังเว็บไซต์ต้นทาง
- เปิด `allowDemos` เฉพาะเอกสารที่เชื่อถือได้ Playground และ HTML ที่ส่งออกเปิดตัวเลือกนี้ โค้ดเริ่มทำงานเมื่อกด Run ใน sandbox iframe ที่แยก origin และใช้ Content Security Policy จำกัดการโหลดทรัพยากร ผู้ใช้ควรตรวจโค้ดก่อนกด Run เพราะ demo ยังเรียกใช้ JavaScript และนำทางภายใน iframe ของตัวเองได้
- หากรับเอกสารจากบุคคลอื่น ควรกำหนดเพดานขนาดและนโยบายแหล่งรูปภาพที่แอปก่อน render ตัว engine ประมวลผลเอกสารทั้งฉบับใน main thread

## ทำงานกับโปรเจกต์

อ่าน [คู่มือสำหรับผู้ร่วมพัฒนา](../CONTRIBUTING.md) สำหรับขั้นตอนติดตั้ง ทดสอบ และส่งการเปลี่ยนแปลง
