const path = require('node:path')
const os = require('node:os')
const cache = path.join(os.homedir(), '.cache', 'chromium80-pdf')
const snapshots = 'https://storage.googleapis.com/chromium-browser-snapshots/'

function runtime(platform = process.platform, arch = process.arch, variant = process.env.CHROME80_VARIANT || 'slim') {
  let spec
  if (platform === 'linux' && arch === 'x64') {
    if (variant === 'slim') {
      spec = {
        dir: '722234-headless', file: 'chrome',
        url: 'https://registry.npmjs.org/chrome-aws-lambda/-/chrome-aws-lambda-2.1.1.tgz',
        sha256: '94f8953cd47c3fbd9d0ba8f50d2e5aa4e8136ca52b37e2babcc12e43018ade77'
      }
    } else if (variant === 'full') {
      spec = {
        dir: '722234', file: 'chrome', folder: 'chrome-linux',
        url: snapshots + 'Linux_x64/722234/chrome-linux.zip',
        sha256: '2a7f1d1cf4fd933f4090739667f86b52187431a5a22e5f33a4a2be158d4574dc'
      }
    } else throw Error('CHROME80_VARIANT must be slim or full')
  } else if (platform === 'win32' && arch === 'x64') {
    spec = {
      dir: '722234-win64', file: 'chrome.exe', folder: 'chrome-win',
      url: snapshots + 'Win_x64/722234/chrome-win.zip',
      sha256: '1f673943d2b4e011f0dd61c97603f6b21c4e979817c3d8195c6c77b0c64cb69a'
    }
  } else if (platform === 'darwin' && ['x64','arm64'].includes(arch)) {
    spec = {
      dir: '722234-mac64', file: 'Chromium.app/Contents/MacOS/Chromium', folder: 'chrome-mac',
      url: snapshots + 'Mac/722234/chrome-mac.zip',
      sha256: '17bcb3f006dced760f28f21d2decbf14ce40cad21581fa158bb60310e5175eba'
    }
  } else throw Error('Unsupported platform. Set CHROME80_PATH to a Chromium 80 executable.')
  const target = path.join(cache, spec.dir)
  return {...spec, target, executable: path.join(target, spec.file)}
}

function executablePath() {
  if (process.env.CHROME80_PATH) return process.env.CHROME80_PATH
  const selected = runtime().executable
  // Existing 1.0 installations can keep running until the slim download completes.
  if (process.platform === 'linux' && !process.env.CHROME80_VARIANT) {
    const {existsSync} = require('node:fs')
    const previous = runtime('linux', 'x64', 'full').executable
    if (!existsSync(selected) && existsSync(previous)) return previous
  }
  return selected
}
module.exports = { cache, runtime, executablePath }
