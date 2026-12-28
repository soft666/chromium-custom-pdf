const path = require('node:path')
const os = require('node:os')
const cache = path.join(os.homedir(), '.cache', 'chromium-custom-pdf')
const snapshots = 'https://storage.googleapis.com/chromium-browser-snapshots/'
const env = name => process.env['CHROMIUM_' + name] || process.env['CHROME80_' + name]

// Chromium 92. Snapshot revision 882387 (92.0.4506.0) is the first with a Mac ARM build;
// Intel Mac has no build at 882387, so it uses 882384, three commits earlier.
function runtime(platform = process.platform, arch = process.arch, variant = env('VARIANT') || 'slim') {
  let spec
  if (platform === 'linux' && arch === 'x64') {
    if (variant === 'slim') {
      spec = {
        dir: '92-headless', file: 'chrome',
        url: 'https://registry.npmjs.org/chrome-aws-lambda/-/chrome-aws-lambda-10.1.0.tgz',
        sha256: '6745d06176d629be7021538a901a5a969f335c5a8c10a581b40862e7ed66996e'
      }
    } else if (variant === 'full') {
      spec = {
        dir: '882387-trimmed', file: 'chrome', folder: 'chrome-linux', trim: true,
        url: snapshots + 'Linux_x64/882387/chrome-linux.zip',
        sha256: 'b713c7c06b9048f83ea981468fe161fcfa2f03302d4b5fe102984cde39b47a10'
      }
    } else throw Error('CHROMIUM_VARIANT must be slim or full')
  } else if (platform === 'win32' && arch === 'x64') {
    spec = {
      dir: '882387-win64', file: 'chrome.exe', folder: 'chrome-win',
      url: snapshots + 'Win_x64/882387/chrome-win.zip',
      sha256: 'f9966f6057625386638b31dacba3abc024c84929bc49a94caeb19ab758e7c29a'
    }
  } else if (platform === 'darwin' && arch === 'arm64') {
    spec = {
      dir: '882387-mac-arm64', file: 'Chromium.app/Contents/MacOS/Chromium', folder: 'chrome-mac',
      url: snapshots + 'Mac_Arm/882387/chrome-mac.zip',
      sha256: 'f0f2d79c2dc6ae7957ee4ffff2b4ffc3dccdcfef7e3df0cedef12755167d9ef1'
    }
  } else if (platform === 'darwin' && arch === 'x64') {
    spec = {
      dir: '882384-mac64', file: 'Chromium.app/Contents/MacOS/Chromium', folder: 'chrome-mac',
      url: snapshots + 'Mac/882384/chrome-mac.zip',
      sha256: '9c86b7b74a99c131453af4c4ce410d6c04c4a86c67cb205052e1dbc8fece23ae'
    }
  } else throw Error('Unsupported platform. Set CHROMIUM_PATH to a Chromium 92 executable.')
  const target = path.join(cache, spec.dir)
  return {...spec, target, executable: path.join(target, spec.file)}
}

function executablePath() {
  return env('PATH') || runtime().executable
}
module.exports = { cache, runtime, executablePath }
