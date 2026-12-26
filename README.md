# chromium-custom-pdf 1.1.0

แปลง HTML ที่เชื่อถือได้เป็น PDF ด้วย Puppeteer Core 2.1.1 และ Chromium 80.0.3987.0 revision 722234 สำหรับระบบเก่า เบราว์เซอร์รุ่นนี้มีช่องโหว่ ควรเปิด sandbox รันด้วยบัญชีที่ไม่ใช่ root และแยกระบบที่ใช้พิมพ์ออกจากเครือข่ายภายในและข้อมูลลับ ห้ามรับ HTML, URL, args หรือพาธไฟล์จากผู้ใช้โดยตรง

## ติดตั้งจาก npm เมื่อเผยแพร่แล้ว

```sh
npm install chromium-custom-pdf
npx install-chromium80
```

รันคำสั่งติดตั้งเบราว์เซอร์ด้วยบัญชีเดียวกับที่ใช้พิมพ์ หากมี Chromium 80 อยู่แล้ว ให้ตั้ง CHROME80_PATH เป็นพาธเต็มของไฟล์โปรแกรมและข้ามคำสั่งที่สอง

## ทดสอบจากซอร์สโค้ด

รันในโฟลเดอร์โปรเจกต์ด้วย Node.js 26 และ npm หากใช้ nvm ให้รัน `nvm install 26` และ `nvm use 26` ก่อนเริ่ม

```sh
npm ci
node setup.js
npm test
npm pack
```

หากรันเป็น root เช่นใน Docker หรือ CI ให้ใช้ `npm test -- --no-sandbox` เพราะ Chromium ไม่ยอมเปิด sandbox ภายใต้ root

คำสั่งทดสอบสร้าง sample.pdf และตรวจว่าเนื้อหาไฟล์ตรงกับ Buffer ส่วน npm pack สร้างแพ็กเกจสำหรับติดตั้งในโปรเจกต์อื่น

รุ่นนี้ใช้ Chromium ที่คอมไพล์ไว้แล้ว ตัวติดตั้งดาวน์โหลดเฉพาะรุ่นที่เหมาะกับระบบ การตัดส่วนประกอบเพิ่มเติมตอนคอมไพล์ยังเป็นแผนในอนาคต

## ติดตั้งจากไฟล์แพ็กเกจ

วางไฟล์ .tgz ในโปรเจกต์ Node.js แล้วรันด้วยบัญชีเดียวกับที่ใช้พิมพ์

```sh
npm install ./chromium-custom-pdf-1.1.0.tgz
npx install-chromium80
```

ตัวติดตั้งตรวจ SHA-256 ก่อนแตกไฟล์และเก็บเบราว์เซอร์ใน ~/.cache/chromium80-pdf (ใช้แคชเดิมร่วมกันเพื่อไม่ต้องดาวน์โหลดซ้ำ) แยกตามรุ่น ใช้พื้นที่ชั่วคราวเพิ่มตอนติดตั้ง ต้องมีฟอนต์ไทย เช่น Noto Sans Thai ในระบบหรือฝังฟอนต์ใน HTML

| ระบบ | ไฟล์ที่ใช้ | ผลทดสอบ |
|---|---|---|
| Linux x64 | Headless Shell จาก chrome-aws-lambda@2.1.1 ดาวน์โหลด 43.2 MB ติดตั้ง 138.4 MB ใช้ curl, tar และไลบรารีระบบ Chromium | ทดสอบ Node.js 26.15.1 บน Linux แบบแยกที่ต้องปิด sandbox เฉพาะการทดสอบ |
| Windows x64 | Chromium snapshot จาก Google ใช้ curl.exe และ tar.exe ของ Windows ตัด interactive_ui_tests.exe ในโฟลเดอร์ชั่วคราว เหลือประมาณ 192.8 MB | ตรวจ ZIP และชนิดไฟล์ ยังไม่ได้รันจริง |
| macOS Intel และ Apple Silicon | Chromium snapshot จาก Google ใช้ curl และ ditto เก็บแอปครบประมาณ 277.8 MB รุ่น Apple Silicon ต้องมี Rosetta 2 | ตรวจ ZIP และชนิดไฟล์ ยังไม่ได้รันจริง |

Linux รุ่นเล็กใช้เฉพาะไฟล์ Chromium ที่แตกจาก chromium.br ไม่มี SwiftShader เพิ่มเติม ควรทดสอบก่อนใช้กับ WebGL หรือกราฟิกซับซ้อน ถ้าต้องใช้ Chromium ตัวเต็มจาก Google ให้ตั้ง CHROME80_VARIANT=full ทั้งตอนติดตั้งและตอนรัน ต้องมี unzip ด้วย รุ่นเต็มใช้แคช 722234 ส่วนรุ่นเล็กใช้ 722234-headless ตัวติดตั้งไม่ลบแคชเดิม หากอัปเกรดจาก 1.0 จะใช้ตัวเต็มเดิมจนกว่าติดตั้งรุ่นเล็กสำเร็จ หากมี Chrome 80 อยู่แล้ว ข้ามคำสั่ง npx และตั้ง CHROME80_PATH เป็นพาธเต็มไปยังไฟล์โปรแกรมได้

## การใช้งาน

```js
const { printPdf, executablePath } = require('chromium-custom-pdf')
console.log(executablePath())
printPdf('<h1>ใบเสร็จรับเงิน</h1>', {
  pdf: { path: 'receipt.pdf', format: 'A4' }
}).then(buffer => console.log(buffer.length)).catch(console.error)
```

ตั้ง timeout (มิลลิวินาที ค่าเริ่มต้น 30000) เพื่อกำหนดเวลารอโหลด HTML รูป และฟอนต์ ใช้ 0 เพื่อรอไม่จำกัด ตัด path ออกเพื่อรับ Buffer อย่างเดียว ตัวเลือก pdf ส่งต่อไปยัง page.pdf() โดย CSS @page มีผลก่อน format ตามค่าเริ่มต้น ใช้ URL แบบเต็มหรือฝังรูปและฟอนต์ใน HTML หากใช้ Puppeteer โดยตรง ให้ส่ง executablePath() เป็นค่า executablePath ใน launch และตั้ง headless เป็น true

เปรียบเทียบตัวอย่างภาษาไทยสองหน้าที่มีตาราง สีพื้น SVG และ JavaScript บน Linux x64 แล้ว ข้อความที่สกัดได้และภาพที่แปลงจาก PDF ที่ 144 DPI ตรงกันทั้งสองหน้า ควรตรวจเทมเพลตและฟอนต์จริงก่อนเปลี่ยนระบบ
