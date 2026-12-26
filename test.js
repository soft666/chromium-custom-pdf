const {printPdf} = require('./index')
const assert = require('node:assert/strict')
printPdf('<h1>ทดสอบพิมพ์ PDF</h1>', {
  args: process.argv.slice(2),
  pdf: {path:'sample.pdf'}
}).then(data => {
  assert.equal(data.subarray(0,5).toString(), '%PDF-')
  assert.deepEqual(data, require('node:fs').readFileSync('sample.pdf'))
}).catch(error => { console.error(error); process.exitCode = 1 })
