const puppeteer = require('puppeteer-core')
const {executablePath: browserPath} = require('./runtime')
const compat80 = require('./compat80')

async function launch({executablePath = browserPath(), args = []} = {}) {
  const browser = await puppeteer.launch({executablePath, args, headless:true})
  try {
    const version = await browser.version()
    if (!/Chrome\/92\./.test(version)) throw Error('Expected Chromium 92, got ' + version)
    return browser
  } catch (error) {
    await browser.close()
    throw error
  }
}

async function render(browser, html, {pdf = {}, timeout = 30000, waitUntil = 'networkidle0', chromium80 = true} = {}) {
  if (typeof html !== 'string') throw new TypeError('Expected HTML string')
  const page = await browser.newPage()
  try {
    page.setDefaultTimeout(timeout)
    await page.emulateMediaType('print')
    await page.setContent(html, {waitUntil, timeout})
    if (chromium80) await page.evaluate(compat80)
    await page.evaluate(async () => { await document.fonts.ready })
    return await page.pdf({format:'A4', printBackground:true, preferCSSPageSize:true, ...pdf})
  } finally {
    await page.close()
  }
}

async function printPdf(html, options = {}) {
  if (typeof html !== 'string') throw new TypeError('Expected HTML string')
  const browser = await launch(options)
  try {
    return await render(browser, html, options)
  } finally {
    await browser.close()
  }
}

async function createPrinter(options = {}) {
  const browser = await launch(options)
  return {
    print: (html, printOptions = {}) => render(browser, html, {...options, ...printOptions}),
    close: () => browser.close()
  }
}

module.exports = {printPdf, createPrinter, executablePath: browserPath}
