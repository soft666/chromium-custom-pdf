const puppeteer = require('puppeteer-core')
const {executablePath: browserPath} = require('./runtime')

async function printPdf(html, {executablePath = browserPath(), pdf = {}, args = [], timeout = 30000} = {}) {
  if (typeof html !== 'string') throw new TypeError('Expected HTML string')
  const browser = await puppeteer.launch({executablePath, args, headless:true})
  try {
    const version = await browser.version()
    if (!/Chrome\/80\./.test(version)) throw Error('Expected Chromium 80, got ' + version)
    const page = await browser.newPage()
    page.setDefaultTimeout(timeout)
    await page.emulateMediaType('print')
    await page.setContent(html, {waitUntil:'networkidle0', timeout})
    await page.evaluate(async () => { await document.fonts.ready })
    return await page.pdf({format:'A4', printBackground:true, preferCSSPageSize:true, ...pdf})
  } finally {
    await browser.close()
  }
}
module.exports = {printPdf, executablePath: browserPath}
