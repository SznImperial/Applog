/**
 * Regenerates docs/screenshots/*.png from the compiled app.
 *
 *   npm run screenshots
 *
 * Runs against a throwaway userData directory seeded with demo data,
 * so your real applications are never read or modified.
 */
const { app, BrowserWindow, clipboard } = require('electron')
const { randomUUID } = require('crypto')
const fs = require('fs')
const os = require('os')
const path = require('path')

const root = path.resolve(__dirname, '..')
const outDir = path.join(root, 'docs', 'screenshots')
fs.mkdirSync(outDir, { recursive: true })

const userData = fs.mkdtempSync(path.join(os.tmpdir(), 'applog-screenshots-'))
app.setPath('userData', userData)

const MINUTE = 60_000
const DAY = 86_400_000
const now = Date.now()

const demo = [
  ['Linear', 'Senior Frontend Engineer', 'https://www.linkedin.com/jobs/view/4123456789', 'linkedin', 'Applied', 'Design engineering team', 6 * MINUTE],
  ['Figma', 'Product Engineer, Editor', 'https://jobright.ai/jobs/info/66a1f0c2', 'jobright', 'Applied', 'Referral from Sam', 25 * MINUTE],
  ['Vercel', 'Systems Engineer', 'https://jobright.ai/jobs/info/5f9e2b71', 'jobright', 'Interview', 'Technical screen on Tuesday', 1 * DAY],
  ['Stripe', 'Product Engineer, Checkout', 'https://stripe.com/jobs/listing/product-engineer', 'other', 'Offer', 'Final round completed', 3 * DAY],
  ['Notion', 'Software Engineer, Desktop', 'https://www.linkedin.com/jobs/view/4098765432', 'linkedin', 'Interview', 'Hiring manager call booked', 5 * DAY],
  ['Cloudflare', 'Distributed Systems Engineer', 'https://www.linkedin.com/jobs/view/4987654321', 'linkedin', 'Rejected', 'Workers runtime team', 9 * DAY],
  ['Raycast', 'Frontend Engineer', 'https://www.raycast.com/careers', 'other', 'Applied', '', 16 * DAY]
]

fs.writeFileSync(
  path.join(userData, 'applog-data.json'),
  JSON.stringify({
    applications: demo.map(([company, role, url, platform, status, notes, ago]) => ({
      id: randomUUID(),
      company,
      role,
      url,
      platform,
      status,
      notes,
      createdAt: new Date(now - ago).toISOString()
    }))
  })
)

require(path.join(root, 'out', 'main', 'index.js'))

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

async function waitFor(fn, label, timeout = 10_000) {
  const start = Date.now()
  while (Date.now() - start < timeout) {
    const value = await fn()
    if (value) return value
    await sleep(80)
  }
  throw new Error(`Timed out waiting for ${label}`)
}

async function save(win, name, settleMs = 400) {
  await sleep(settleMs) // let entrance animations settle
  const image = await win.webContents.capturePage()
  fs.writeFileSync(path.join(outDir, name), image.toPNG())
  console.log(`  saved docs/screenshots/${name}`)
}

app.whenReady().then(async () => {
  const previousClipboard = clipboard.readText()
  try {
    const main = await waitFor(() => BrowserWindow.getAllWindows()[0], 'main window')
    await waitFor(
      () => main.webContents.executeJavaScript("document.body.innerText.includes('Raycast')"),
      'main window data'
    )
    await save(main, 'main.png', 1200) // first paint includes window show + fade-in

    await main.webContents.executeJavaScript(
      "document.querySelector('[data-filter=\"Interview\"]').click()"
    )
    await save(main, 'filtered.png')

    clipboard.writeText('https://www.linkedin.com/jobs/view/4123456789')
    const quick = new BrowserWindow({
      width: 460,
      height: 392,
      frame: false,
      resizable: false,
      backgroundColor: '#0b0d10',
      webPreferences: {
        preload: path.join(root, 'out', 'preload', 'index.js'),
        contextIsolation: true,
        nodeIntegration: false
      }
    })
    await quick.loadFile(path.join(root, 'out', 'renderer', 'index.html'), { hash: 'quick-add' })
    await waitFor(
      () => quick.webContents.executeJavaScript("document.querySelector('#qa-url')?.value !== ''"),
      'clipboard prefill'
    )
    await quick.webContents.executeJavaScript(`(() => {
      const set = (sel, val) => {
        const el = document.querySelector(sel)
        Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(el, val)
        el.dispatchEvent(new Event('input', { bubbles: true }))
      }
      set('#qa-company', 'Linear')
      set('#qa-role', 'Senior Frontend Engineer')
      set('#qa-notes', 'Design engineering team')
    })()`)
    await save(quick, 'quick-add.png')
    quick.destroy()

    clipboard.writeText(previousClipboard)
    app.exit(0)
  } catch (err) {
    clipboard.writeText(previousClipboard)
    console.error(err)
    app.exit(1)
  }
})
