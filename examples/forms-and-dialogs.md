# Forms & Dialogs

## ข้อมูลติดต่อ

::::: form {id=contact lang=th title="แบบฟอร์มติดต่อ" submit="ตรวจข้อมูล" reset="ล้างค่า" success-message="ตรวจสอบข้อมูลเรียบร้อย"}
ลองกรอกอีเมล เลือกหัวข้อ แล้วกด **ตรวจข้อมูล** เพื่อทดสอบการตรวจฟอร์ม

::: input {name=reference type=hidden value=playground}
:::

::: input {name=full-name label="ชื่อ" autocomplete=name required=true}
:::

::: input {name=email type=email label="อีเมล" autocomplete=email required=true invalid-error="กรอกอีเมลให้มีชื่อผู้ใช้และโดเมน"}
:::

::: input {name=phone type=tel label="เบอร์โทรศัพท์" autocomplete=tel}
:::

:::: select {name=topic label="หัวข้อ" required=true}
::: option {value="" label="เลือกหัวข้อ" disabled=true selected=true}
:::
::: option {value=question label="สอบถาม"}
:::
::: option {value=feedback label="ส่งความคิดเห็น"}
:::
::::

:::: fieldset {label="ช่องทางติดต่อกลับ"}
::: input {type=radio name=reply value=email label="อีเมล" checked=true}
:::
::: input {type=radio name=reply value=phone label="โทรศัพท์"}
:::
::::

::: textarea {name=message label="ข้อความ" required=true rows=4 maxlength=500}
:::

::: input {name=attachment type=file label="ไฟล์แนบ" accept="image/*,.pdf" multiple=true}
:::

::: input {name=terms type=checkbox value=accepted label="ยืนยันว่าข้อมูลถูกต้อง" required=true}
:::
:::::

## ทดลองส่ง API ไปยัง httpbin

ตัวอย่างนี้ส่งข้อมูลไปยัง httpbin.org และรอผลตอบกลับ ใช้ข้อความจำลองสำหรับการทดลอง

:::: form {id=httpbin lang=th title="ทดสอบ HTTP POST" endpoint="https://httpbin.org/post" method=POST encoding=json submit="ส่งข้อมูลจำลอง" success-message="httpbin ตอบกลับสำเร็จ" success-dialog=true success-reset=true}
::: input {name=sample label="ข้อความทดสอบ" placeholder="mde-form-check" required=true autocomplete=off}
:::
::: input {name=source type=hidden value=mde-playground}
:::
::::

## ตัวเลือกเพิ่มเติม

:::: form {id=preferences title="ตั้งค่าตัวอย่าง" submit=false reset="คืนค่าเริ่มต้น"}
::: input {type=search name=query label="ค้นหา"}
:::
::: input {type=url name=website label="เว็บไซต์" placeholder="https://example.com"}
:::
::: input {type=password name=password label="รหัสผ่านตัวอย่าง" autocomplete=new-password}
:::
::: input {type=number name=quantity label="จำนวน" min=1 max=10 value=2}
:::
::: input {type=range name=volume label="ระดับเสียง" min=0 max=100 step=5 value=40}
:::
::: input {type=date name=date label="วันที่"}
:::
::: input {type=time name=time label="เวลา"}
:::
::: input {type=datetime-local name=appointment label="วันและเวลานัด"}
:::
::: input {type=month name=month label="เดือน"}
:::
::: input {type=week name=week label="สัปดาห์"}
:::
::: input {type=color name=color label="สี" value="#6543d4"}
:::
::::

## Dialogs

:alert[แสดงข้อความ]{title="แจ้งเตือน" message="เอกสารพร้อมให้ตรวจทานแล้ว" ok-label="ปิด"}

:confirm[ทดสอบการยืนยัน]{title="ยืนยันการดำเนินการ" message="ต้องการคงการตั้งค่านี้ไหม" ok-label="ยืนยัน" cancel-label="ยกเลิก"}

:prompt[กรอกชื่อโปรเจกต์]{title="เปลี่ยนชื่อโปรเจกต์" message="ป้อนชื่อที่จะแสดง" input-label="ชื่อโปรเจกต์" default-value="โปรเจกต์ใหม่" required=true lang=th ok-label="บันทึก" cancel-label="ยกเลิก"}
