#!/usr/bin/env node
const fs = require('node:fs')
const path = require('node:path')
const {execFileSync: run} = require('node:child_process')
const {pipeline} = require('node:stream/promises')
const {createBrotliDecompress} = require('node:zlib')
const {createHash} = require('node:crypto')
const {cache, runtime} = require('./runtime')

// The Linux snapshot carries files that headless PDF printing never uses. Dropping them, and
// stripping debug symbols from the binary, cuts the install from 411 MB to 246 MB with
// identical PDF output. en-US and th language files stay so default fonts don't change.
function trim(folder, binary) {
  const locales = path.join(folder, 'locales')
  for (const name of fs.readdirSync(locales))
    if (!/^(en-US|th)\.pak$/.test(name)) fs.rmSync(path.join(locales, name))
  for (const name of fs.readdirSync(folder))
    if (name.endsWith('.pak.info') || name.startsWith('nacl_') || name === 'ClearKeyCdm')
      fs.rmSync(path.join(folder, name), {recursive:true})
  try { run('strip', [binary]) }
  catch (error) { console.warn('strip not found, keeping debug symbols (about 90 MB more)') }
}

async function install() {
  const spec = runtime()
  if (fs.existsSync(spec.executable)) return spec.executable
  fs.mkdirSync(cache, {recursive:true})
  const cwd = fs.mkdtempSync(path.join(cache, 'download-'))
  try {
    const archive = path.join(cwd, spec.folder ? 'browser.zip' : 'browser.tgz')
    console.log('Downloading ' + spec.url)
    run(process.platform === 'win32' ? 'curl.exe' : 'curl',
      ['-q','-fsSL','--proto','=https','--retry','2','-o',archive,spec.url], {cwd,stdio:'inherit'})
    const hash = createHash('sha256')
    for await (const chunk of fs.createReadStream(archive)) hash.update(chunk)
    if (hash.digest('hex') !== spec.sha256) throw Error('Invalid Chromium archive checksum')
    const folder = path.join(cwd, spec.folder || 'headless')
    const binary = path.join(folder, spec.file)
    if (!spec.folder) {
      run('tar',['-xzf',archive,'package/bin/chromium.br'],{cwd})
      fs.mkdirSync(folder)
      await pipeline(fs.createReadStream(path.join(cwd,'package/bin/chromium.br')),
        createBrotliDecompress(), fs.createWriteStream(binary, {mode:0o755}))
    } else if (process.platform === 'win32') {
      run('tar.exe',['-xf',archive],{cwd})
      fs.unlinkSync(path.join(folder,'interactive_ui_tests.exe'))
    } else if (process.platform === 'darwin') {
      run('/usr/bin/ditto',['-x','-k',archive,cwd],{cwd})
    } else {
      run('unzip',['-q',archive],{cwd})
    }
    if (spec.trim) trim(folder, binary)
    fs.accessSync(binary,fs.constants.X_OK)
    // Remove a broken or partial install (e.g. binary missing, Chromium-created locales/) so rename can succeed.
    fs.rmSync(spec.target,{recursive:true,force:true})
    fs.renameSync(folder,spec.target)
    return spec.executable
  } finally {
    fs.rmSync(cwd,{recursive:true,force:true})
  }
}
install().then(console.log).catch(error => { console.error(error.message); process.exitCode = 1 })
