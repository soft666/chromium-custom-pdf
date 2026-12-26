# chromium-custom-pdf

แปลง HTML เป็น PDF ด้วย [Puppeteer Core](https://github.com/puppeteer/puppeteer) 2.1.1 และ Chromium 80 (80.0.3987.0, revision 722234) สำหรับระบบเก่าที่ต้องการผลพิมพ์เหมือน Chromium 80 ทุกประการ

> [!WARNING]
> Chromium 80 เป็นรุ่นเก่าที่มีช่องโหว่ที่รู้จักแล้ว ใช้กับ **HTML ที่เชื่อถือได้เท่านั้น**
> - ห้ามส่ง HTML, URL, `args` หรือพาธไฟล์ที่มาจากผู้ใช้เข้ามาโดยตรง
> - เปิด sandbox และรันด้วยบัญชีที่ไม่ใช่ root
> - แยกเครื่องที่ใช้พิมพ์ออกจากเครือข่ายภายในและข้อมูลลับ

## เริ่มต้นใช้งาน

ต้องใช้ Node.js 26 (มี `.nvmrc` ให้ใช้ `nvm use`)

```sh
npm install chromium-custom-pdf
npx install-chromium80
```

รัน `npx install-chromium80` ด้วยบัญชีเดียวกับที่จะใช้พิมพ์ เพราะเบราว์เซอร์ถูกเก็บไว้ใน `~/.cache/chromium80-pdf` ของบัญชีนั้น ถ้ามี Chromium 80 อยู่แล้ว ข้ามคำสั่งนี้แล้วตั้ง `CHROME80_PATH` แทน

```js
const { printPdf } = require('chromium-custom-pdf')

printPdf('<h1>ใบเสร็จรับเงิน</h1>', {
  pdf: { path: 'receipt.pdf' }
}).then(buffer => console.log(buffer.length)) // Buffer ของไฟล์ PDF
  .catch(console.error)
```

## API

### `printPdf(html, options?)` → `Promise<Buffer>`

เปิด Chromium ใหม่ทุกครั้ง โหลด HTML รอจนเครือข่ายว่างและฟอนต์โหลดเสร็จ พิมพ์ PDF แล้วปิดเบราว์เซอร์ ถ้าเวอร์ชันเบราว์เซอร์ไม่ใช่ Chrome 80 จะโยน error

| ตัวเลือก | ค่าเริ่มต้น | คำอธิบาย |
|---|---|---|
| `pdf` | `{}` | ส่งต่อไปยัง [`page.pdf()`](https://github.com/puppeteer/puppeteer/blob/v2.1.1/docs/api.md#pagepdfoptions) ค่าเริ่มต้นคือ `format: 'A4'`, `printBackground: true`, `preferCSSPageSize: true` ใส่ `path` เพื่อบันทึกไฟล์ หรือไม่ใส่เพื่อรับแค่ Buffer |
| `waitUntil` | `'networkidle0'` | รอถึงเมื่อไรก่อนพิมพ์ `'networkidle0'` รอจนไม่มีการโหลดเครือข่าย 500 ms (ปลอดภัยกับเทมเพลตที่ใช้ JavaScript ดึงข้อมูล) ส่วน `'load'` เร็วกว่ามาก (~2 วินาทีเหลือ ~0.1 วินาทีต่อไฟล์) เหมาะกับ HTML ที่รูปและฟอนต์อยู่ในหน้าแล้ว |
| `timeout` | `30000` | เวลารอโหลด HTML รูป และฟอนต์ (มิลลิวินาที) ใช้ `0` เพื่อรอไม่จำกัด |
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

คืนพาธของ Chromium 80 ที่แพ็กเกจจะใช้ ใช้ได้เมื่อต้องการเรียก Puppeteer เอง:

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
| `CHROME80_PATH` | พาธเต็มของ Chromium 80 ที่มีอยู่แล้ว ถ้าตั้งไว้จะไม่ใช้เบราว์เซอร์ที่ดาวน์โหลด |
| `CHROME80_VARIANT` | Linux เท่านั้น: `slim` (ค่าเริ่มต้น) หรือ `full` ต้องตั้งให้ตรงกันทั้งตอนติดตั้งและตอนรัน |

## ระบบที่รองรับ

ตัวติดตั้งตรวจ SHA-256 ก่อนแตกไฟล์ทุกครั้ง และเก็บเบราว์เซอร์แยกตามรุ่นใน `~/.cache/chromium80-pdf`

| ระบบ | ที่มาของเบราว์เซอร์ | ขนาด | สถานะ |
|---|---|---|---|
| Linux x64 (`slim`) | Headless Shell จาก `chrome-aws-lambda@2.1.1` | ดาวน์โหลด 43.2 MB, ติดตั้ง 138.4 MB | ทดสอบรันจริงแล้ว |
| Linux x64 (`full`) | Chromium snapshot จาก Google | — | ต้องมี `unzip` |
| Windows x64 | Chromium snapshot จาก Google (ตัด `interactive_ui_tests.exe` ออก) | ประมาณ 192.8 MB | ตรวจไฟล์แล้ว ยังไม่ได้รันจริง |
| macOS Intel / Apple Silicon | Chromium snapshot จาก Google | ประมาณ 277.8 MB | ตรวจไฟล์แล้ว ยังไม่ได้รันจริง, Apple Silicon ต้องมี Rosetta 2 |

เครื่องมือที่ตัวติดตั้งต้องใช้: `curl` และ `tar` (Windows ใช้ `curl.exe` และ `tar.exe` ที่มากับระบบ, macOS ใช้ `ditto`) Linux ต้องมีไลบรารีระบบที่ Chromium ต้องการด้วย

Linux รุ่น `slim` ไม่มี SwiftShader ควรทดสอบก่อนถ้าใช้ WebGL หรือกราฟิกซับซ้อน ถ้าต้องการตัวเต็มให้ใช้ `CHROME80_VARIANT=full`

### อัปเกรดจาก 1.0

1.0 ใช้ Chromium ตัวเต็ม (แคช `722234`) ส่วน 1.1 ใช้รุ่น `slim` (แคช `722234-headless`) ระหว่างที่ยังไม่ได้ติดตั้งรุ่น `slim` แพ็กเกจจะใช้ตัวเต็มเดิมต่อไปได้ ตัวติดตั้งไม่ลบแคชเก่า

## ฟอนต์ภาษาไทย

ต้องมีฟอนต์ไทยในระบบ เช่น Noto Sans Thai หรือฝังฟอนต์ไว้ใน HTML มิฉะนั้นจะได้ตัวอักษรเป็นกล่องสี่เหลี่ยม

Chromium 80 อาจฝังฟอนต์ไทยเป็น Type 3 ตัวหนังสือที่แสดงจะถูกต้อง แต่ข้อความที่คัดลอกหรือค้นหาจาก PDF อาจไม่มีวรรณยุกต์บางตัว เช่นการันต์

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
npm install ./chromium-custom-pdf-1.1.0.tgz
npx install-chromium80
```

## แก้ปัญหา

| อาการ | สาเหตุและวิธีแก้ |
|---|---|
| `Running as root without --no-sandbox is not supported` | รันด้วยบัญชีที่ไม่ใช่ root หรือส่ง `args: ['--no-sandbox']` ในสภาพแวดล้อมที่แยกไว้แล้วเท่านั้น |
| `Expected Chromium 80, got ...` | `CHROME80_PATH` หรือ `executablePath` ชี้ไปที่เบราว์เซอร์รุ่นอื่น |
| `Unsupported platform` | ระบบไม่อยู่ในตาราง ตั้ง `CHROME80_PATH` เป็น Chromium 80 ที่หามาเอง |
| `Invalid Chromium archive checksum` | ไฟล์ดาวน์โหลดไม่สมบูรณ์หรือถูกแก้ไข ลองรันตัวติดตั้งใหม่ |
| `TimeoutError` | รูปหรือฟอนต์โหลดไม่ทันเวลา เพิ่ม `timeout` หรือฝังทรัพยากรไว้ใน HTML |
