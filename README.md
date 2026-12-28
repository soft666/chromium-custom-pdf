# chromium-custom-pdf

แปลง HTML เป็น PDF ด้วย [Puppeteer Core](https://github.com/puppeteer/puppeteer) 2.1.1 และ Chromium 92 โดยจัดหน้าให้ออกมาเหมือน Chromium 80 สำหรับระบบเก่าที่ต้องการผลพิมพ์เดิม และรันบน Mac Apple Silicon ได้โดยตรง

> [!WARNING]
> Chromium 92 เป็นรุ่นเก่าที่มีช่องโหว่ที่รู้จักแล้ว ใช้กับ **HTML ที่เชื่อถือได้เท่านั้น**
> - ห้ามส่ง HTML, URL, `args` หรือพาธไฟล์ที่มาจากผู้ใช้เข้ามาโดยตรง
> - เปิด sandbox และรันด้วยบัญชีที่ไม่ใช่ root
> - แยกเครื่องที่ใช้พิมพ์ออกจากเครือข่ายภายในและข้อมูลลับ

## เริ่มต้นใช้งาน

ต้องใช้ Node.js 26 (มี `.nvmrc` ให้ใช้ `nvm use`)

```sh
npm install chromium-custom-pdf
npx install-chromium
```

รัน `npx install-chromium` ด้วยบัญชีเดียวกับที่จะใช้พิมพ์ เพราะเบราว์เซอร์ถูกเก็บไว้ใน `~/.cache/chromium-custom-pdf` ของบัญชีนั้น ถ้ามี Chromium 92 อยู่แล้ว ข้ามคำสั่งนี้แล้วตั้ง `CHROMIUM_PATH` แทน

```js
const { printPdf } = require('chromium-custom-pdf')

printPdf('<h1>ใบเสร็จรับเงิน</h1>', {
  pdf: { path: 'receipt.pdf' }
}).then(buffer => console.log(buffer.length)) // Buffer ของไฟล์ PDF
  .catch(console.error)
```

## API

### `printPdf(html, options?)` → `Promise<Buffer>`

เปิด Chromium ใหม่ทุกครั้ง โหลด HTML รอจนเครือข่ายว่างและฟอนต์โหลดเสร็จ พิมพ์ PDF แล้วปิดเบราว์เซอร์ ถ้าเวอร์ชันเบราว์เซอร์ไม่ใช่ Chrome 92 จะโยน error

| ตัวเลือก | ค่าเริ่มต้น | คำอธิบาย |
|---|---|---|
| `pdf` | `{}` | ส่งต่อไปยัง [`page.pdf()`](https://github.com/puppeteer/puppeteer/blob/v2.1.1/docs/api.md#pagepdfoptions) ค่าเริ่มต้นคือ `format: 'A4'`, `printBackground: true`, `preferCSSPageSize: true` ใส่ `path` เพื่อบันทึกไฟล์ หรือไม่ใส่เพื่อรับแค่ Buffer |
| `waitUntil` | `'networkidle0'` | รอถึงเมื่อไรก่อนพิมพ์ `'networkidle0'` รอจนไม่มีการโหลดเครือข่าย 500 ms (ปลอดภัยกับเทมเพลตที่ใช้ JavaScript ดึงข้อมูล) ส่วน `'load'` เร็วกว่ามาก (~2 วินาทีเหลือ ~0.1 วินาทีต่อไฟล์) เหมาะกับ HTML ที่รูปและฟอนต์อยู่ในหน้าแล้ว |
| `timeout` | `30000` | เวลารอโหลด HTML รูป และฟอนต์ (มิลลิวินาที) ใช้ `0` เพื่อรอไม่จำกัด |
| `chromium80` | `true` | ปรับ CSS ให้จัดหน้าแบบ Chromium 80 (ดู[ผลพิมพ์เทียบกับ Chromium 80](#ผลพิมพ์เทียบกับ-chromium-80)) ตั้ง `false` เพื่อใช้การจัดหน้าของ Chromium 92 ตามปกติ |
| `args` | `[]` | อาร์กิวเมนต์เพิ่มเติมของ Chromium เช่น `['--no-sandbox']` |
| `executablePath` | `executablePath()` | พาธของ Chromium ที่จะใช้ |

หมายเหตุ
- CSS `@page` มีผลก่อน `format` เพราะเปิด `preferCSSPageSize` ไว้
- ใช้ URL แบบเต็ม หรือฝังรูปและฟอนต์ไว้ใน HTML (เช่น data URI) เพราะหน้าไม่มี base URL

### `createPrinter(options?)` → `Promise<{ print, close }>`

เปิด Chromium ครั้งเดียวแล้วพิมพ์ได้หลายไฟล์ เหมาะกับงาน batch หรือ server ที่พิมพ์บ่อย รับตัวเลือกเดียวกับ `printPdf` เป็นค่าเริ่มต้น และ `print()` แต่ละครั้งส่งตัวเลือกทับได้ เรียก `print()` พร้อมกันหลายไฟล์ได้ เพราะแต่ละไฟล์ใช้แท็บของตัวเอง

```js
const { createPrinter } = require('chromium-custom-pdf')

async function main() {
  const printer = await createPrinter({ waitUntil: 'load' })
  try {
    for (const [i, html] of documents.entries())
      await printer.print(html, { pdf: { path: `doc-${i}.pdf` } })
  } finally {
    await printer.close()
  }
}
```

อย่าลืมเรียก `close()` เมื่อเลิกใช้ ไม่อย่างนั้นโปรเซส Chromium จะค้างอยู่

### `executablePath()` → `string`

คืนพาธของ Chromium 92 ที่แพ็กเกจจะใช้ ใช้ได้เมื่อต้องการเรียก Puppeteer เอง:

```js
const puppeteer = require('puppeteer-core')
const { executablePath } = require('chromium-custom-pdf')
puppeteer.launch({ executablePath: executablePath(), headless: true }).then(async browser => {
  // ...
  await browser.close()
})
```

## ตัวแปรสภาพแวดล้อม

| ตัวแปร | ความหมาย |
|---|---|
| `CHROMIUM_PATH` | พาธเต็มของ Chromium 92 ที่มีอยู่แล้ว ถ้าตั้งไว้จะไม่ใช้เบราว์เซอร์ที่ดาวน์โหลด |
| `CHROMIUM_VARIANT` | Linux เท่านั้น: `slim` (ค่าเริ่มต้น) หรือ `full` ต้องตั้งให้ตรงกันทั้งตอนติดตั้งและตอนรัน |

ชื่อเดิม `CHROME80_PATH` และ `CHROME80_VARIANT` ยังใช้ได้ ถ้าตั้งทั้งสองแบบ ชื่อใหม่มีผลก่อน

## ระบบที่รองรับ

ตัวติดตั้งตรวจ SHA-256 ก่อนแตกไฟล์ทุกครั้ง และเก็บเบราว์เซอร์แยกตามรุ่นใน `~/.cache/chromium-custom-pdf`

| ระบบ | ที่มาของเบราว์เซอร์ | ดาวน์โหลด / ติดตั้ง | สถานะ |
|---|---|---|---|
| Linux x64 (`slim`) | Headless Shell 92.0.4512.0 จาก `chrome-aws-lambda@10.1.0` | 49.5 MB / 153.3 MB | ทดสอบรันจริงแล้ว |
| Linux x64 (`full`) | Chromium snapshot 92.0.4506.0 (revision 882387) จาก Google | 145.3 MB / 246.4 MB | ทดสอบรันจริงแล้ว ต้องมี `unzip` |
| Windows x64 | Chromium snapshot revision 882387 จาก Google (ตัด `interactive_ui_tests.exe` ออก) | 177.5 MB / 233.2 MB | ตรวจไฟล์แล้ว ยังไม่ได้รันจริง |
| macOS Apple Silicon | Chromium snapshot revision 882387 จาก Google | 116.2 MB / 258.8 MB | ตรวจไฟล์แล้ว ยังไม่ได้รันจริง รันแบบ native ไม่ต้องใช้ Rosetta 2 |
| macOS Intel | Chromium snapshot revision 882384 จาก Google (ไม่มี build ของ 882387) | 119.0 MB / 258.9 MB | ตรวจไฟล์แล้ว ยังไม่ได้รันจริง |

เครื่องมือที่ตัวติดตั้งต้องใช้: `curl` และ `tar` (Windows ใช้ `curl.exe` และ `tar.exe` ที่มากับระบบ, macOS ใช้ `ditto`) Linux ต้องมีไลบรารีระบบที่ Chromium ต้องการด้วย

Linux รุ่น `full` ตัดไฟล์ที่การพิมพ์ PDF ไม่ได้ใช้ออกตอนติดตั้ง ได้แก่ ภาษา UI อื่นนอกจาก `en-US` และ `th`, Native Client, ClearKey และ `*.pak.info` แล้ว `strip` สัญลักษณ์ debug ออกจากไฟล์ `chrome` ถ้าในเครื่องไม่มี `strip` จะข้ามขั้นนี้ และขนาดติดตั้งจะเป็น 337.1 MB ผลพิมพ์เหมือนกับตัวที่ไม่ได้ตัดทุกพิกเซล ทั้งเมื่อเครื่องตั้งภาษาเป็นไทย อังกฤษ และญี่ปุ่น

Linux รุ่น `slim` ไม่มี SwiftShader ควรทดสอบก่อนถ้าใช้ WebGL หรือกราฟิกซับซ้อน ถ้าต้องการตัวเต็มให้ใช้ `CHROMIUM_VARIANT=full`

### อัปเกรดจาก 1.x

2.0 เปลี่ยนเป็น Chromium 92 ต้องรัน `npx install-chromium` ใหม่หลังอัปเกรด เพราะแพ็กเกจจะไม่ใช้ Chromium 80 เดิมแล้ว คำสั่ง `install-chromium80` ยังใช้ได้และทำงานเหมือนกัน เบราว์เซอร์ 80 เดิมใน `~/.cache/chromium80-pdf` ไม่ถูกลบ ลบเองได้เมื่อไม่ใช้แล้ว

## ผลพิมพ์เทียบกับ Chromium 80

ค่าเริ่มต้น `chromium80: true` จะปรับหน้าก่อนพิมพ์ ให้ Chromium 92 ทำเหมือน Chromium 80 ซึ่งไม่รู้จัก CSS เหล่านี้:

| CSS | Chromium 80 | สิ่งที่แพ็กเกจทำ |
|---|---|---|
| `gap`, `row-gap`, `column-gap` ใน flex | ไม่เว้นช่อง (grid และ multi-column ยังเว้นตามปกติ) | ตั้ง gap ของกล่อง flex เป็น `normal` |
| `aspect-ratio`, `inset` และ `inset-*`, `counter-set`, `text-underline-offset`, `text-decoration-thickness`, `content-visibility`, `contain-intrinsic-size`, `overflow: clip` | ไม่สนใจ declaration นี้ | ลบ declaration นั้นออก |
| selector `::marker`, `:is()`, `:where()`, `:focus-visible` | ไม่สนใจทั้ง rule | ลบ rule นั้นออก |
| `ascent-override`, `descent-override`, `line-gap-override`, `size-adjust` ใน `@font-face` | ไม่สนใจ | ลบออก |
| รูปที่มี EXIF orientation | ไม่หมุนรูปตาม EXIF | ตั้ง `image-orientation: none` |

ทดสอบบน Linux x64 ด้วยใบเสร็จภาษาไทย 4 หน้า (ตาราง 85 แถว, thead ซ้ำทุกหน้า, colspan), รายงานแนวนอน 4 หน้า (grid, flex, multi-column, SVG), แบบฟอร์ม (position, transform) และหน้าที่รวม CSS ทุกตัวในตารางด้านบน แปลงเป็นภาพที่ 150 DPI แล้วเทียบกับ Chromium 80 ทีละหน้า ทุกหน้าตรงกันทุกพิกเซล ยกเว้นขอบตัวอักษร 2 พิกเซลในหน้าเดียว จำนวนหน้าและจุดขึ้นหน้าใหม่เท่ากันทั้งหมด ถ้าปิด `chromium80` รายงานและแบบฟอร์มจะต่างจาก 80 เพราะ flex gap

สิ่งที่ยังต่างจาก Chromium 80:
- **ช่องฟอร์ม:** `<input>`, `<select>`, `<button>`, `<textarea>` และ `<progress>` หน้าตาเปลี่ยนตั้งแต่ Chrome 83 ปรับกลับไม่ได้ ถ้าเทมเพลตใช้ช่องฟอร์ม ควรวาดด้วย `<span>` และ CSS แทน
- **ข้อความใน PDF:** ไฟล์ไม่ตรงกันทุกไบต์ และข้อความที่คัดลอกจาก PDF ของ 92 มีวรรณยุกต์ไทยครบ ซึ่งดีกว่า 80
- **CSS จากโดเมนอื่น:** stylesheet ที่โหลดจาก URL ภายนอกอ่านไม่ได้ จึงไม่ถูกปรับ ให้ใส่ CSS ไว้ใน `<style>` ของหน้า
- **`@supports`:** เงื่อนไขอย่าง `@supports (aspect-ratio: 1)` เป็นจริงใน 92 แต่เป็นเท็จใน 80

ควรเทียบเทมเพลตจริงกับ Chromium 80 ก่อนเปลี่ยนระบบ

## ฟอนต์ภาษาไทย

ต้องมีฟอนต์ไทยในระบบ เช่น Noto Sans Thai หรือฝังฟอนต์ไว้ใน HTML มิฉะนั้นจะได้ตัวอักษรเป็นกล่องสี่เหลี่ยม

Chromium 92 ยังฝังฟอนต์ไทยเป็น Type 3 แต่ข้อความที่คัดลอกหรือค้นหาจาก PDF มีวรรณยุกต์ครบ ต่างจาก Chromium 80 ที่วรรณยุกต์บางตัวหายไป

## พัฒนาและทดสอบ

```sh
nvm use
npm ci
node setup.js
npm test          # ถ้ารันเป็น root เช่นใน Docker หรือ CI ใช้ npm test -- --no-sandbox
npm pack          # สร้าง chromium-custom-pdf-<version>.tgz
```

`npm test` สร้าง `sample.pdf` แล้วตรวจว่าไฟล์ขึ้นต้นด้วย `%PDF-` และตรงกับ Buffer ที่ได้คืนมา

ติดตั้งจากไฟล์แพ็กเกจในโปรเจกต์อื่นได้ด้วย:

```sh
npm install ./chromium-custom-pdf-2.0.0.tgz
npx install-chromium
```

## แก้ปัญหา

| อาการ | สาเหตุและวิธีแก้ |
|---|---|
| `Running as root without --no-sandbox is not supported` | รันด้วยบัญชีที่ไม่ใช่ root หรือส่ง `args: ['--no-sandbox']` ในสภาพแวดล้อมที่แยกไว้แล้วเท่านั้น |
| `Expected Chromium 92, got ...` | `CHROMIUM_PATH` หรือ `executablePath` ชี้ไปที่เบราว์เซอร์รุ่นอื่น เช่น Chromium 80 เดิม |
| `Unsupported platform` | ระบบไม่อยู่ในตาราง ตั้ง `CHROMIUM_PATH` เป็น Chromium 92 ที่หามาเอง |
| `Invalid Chromium archive checksum` | ไฟล์ดาวน์โหลดไม่สมบูรณ์หรือถูกแก้ไข ลองรันตัวติดตั้งใหม่ |
| `TimeoutError` | รูปหรือฟอนต์โหลดไม่ทันเวลา เพิ่ม `timeout` หรือฝังทรัพยากรไว้ใน HTML |
