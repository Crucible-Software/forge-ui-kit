import { chromium } from '@playwright/test'
import { mkdirSync, renameSync, rmSync } from 'fs'
import { resolve, dirname } from 'path'
import { fileURLToPath } from 'url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const mediaDir = resolve(__dirname, '../../docs/media')
const tmpVideoDir = resolve(__dirname, '../.tmp-video-hmi')

rmSync(tmpVideoDir, { recursive: true, force: true })
mkdirSync(tmpVideoDir, { recursive: true })
mkdirSync(mediaDir, { recursive: true })

const url = `${process.env.IGNITION_URL || 'http://localhost:18088'}/data/perspective/client/forge-ui-showcase/hmi`
const pause = (ms) => new Promise((r) => setTimeout(r, ms))
const browser = await chromium.launch({ headless: true })

async function open(options) {
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 }, ...options })
  const page = await context.newPage()
  await page.goto(url, { waitUntil: 'domcontentloaded' })
  await page.getByTestId('forge-device-tile').first().waitFor({ state: 'visible', timeout: 30_000 })
  await pause(1200)
  return { context, page }
}

const card = (page, title) => page.locator('.psc-fg-hmi-card').filter({ has: page.getByText(title) }).first()

/** Scrolls the page so that the card with this title is at the top, over `ms`. */
const scrollTo = (page, title, ms) =>
  card(page, title).evaluate(
    (el, duration) =>
      new Promise((done) => {
        let box = el.parentElement
        while (box && !(box.scrollHeight > box.clientHeight + 50 && /auto|scroll/.test(getComputedStyle(box).overflowY))) box = box.parentElement
        const from = box.scrollTop
        const by = el.getBoundingClientRect().top - box.getBoundingClientRect().top - 16
        const start = performance.now()
        const step = (now) => {
          const t = Math.min(1, Math.max(0, (now - start) / duration))
          box.scrollTop = from + by * (t < 0.5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2)
          if (t < 1) requestAnimationFrame(step)
          else done()
        }
        requestAnimationFrame(step)
      }),
    ms,
  )

try {
  // Screenshots, one per section
  const stills = await open({ deviceScaleFactor: 2, viewport: { width: 1280, height: 1400 } })
  const shoot = async (title, name) =>
    card(stills.page, title).screenshot({ path: resolve(mediaDir, `showcase-hmi-${name}.png`), animations: 'disabled' })
  await shoot('Device Tile: states', 'tiles')
  await shoot('Device Tile: bulk and grain', 'bulk')
  await shoot('Device Symbol:', 'symbols')
  await shoot('Orientation:', 'orientation')
  await shoot('Alarm Mark:', 'alarms')
  await shoot('Status Chip:', 'chips')
  await shoot('Value Readout,', 'values')
  await shoot('fg-hmi-colour-safe', 'colour-safe')
  await stills.page.getByTestId('forge-seg-dark').click()
  await pause(900)
  await shoot('Device Tile: states', 'tiles-dark')
  await stills.context.close()

  // Walkthrough
  const { context, page } = await open({ recordVideo: { dir: tmpVideoDir, size: { width: 1280, height: 800 } } })
  const tiles = page.getByTestId('forge-device-tile')
  await tiles.filter({ hasText: 'P-101' }).locator('[data-part="tile"]').click()
  await pause(1100)
  await page.keyboard.press('Tab')
  await page.keyboard.press('Enter')
  await pause(1300)
  await scrollTo(page, 'Device Tile: bulk and grain', 1300)
  await pause(1800)
  await scrollTo(page, 'fg-hmi-colour-safe', 1000)
  await pause(1500)
  await scrollTo(page, 'Device Symbol:', 1200)
  await pause(2200)
  await scrollTo(page, 'Orientation:', 1000)
  await pause(2000)
  await scrollTo(page, 'Status Chip:', 1200)
  await pause(2200)
  await scrollTo(page, 'Device Tile: states', 1200)
  await page.getByTestId('forge-seg-dark').click()
  await pause(1600)
  await scrollTo(page, 'Device Tile: bulk and grain', 1200)
  await pause(1500)
  await scrollTo(page, 'Device Symbol:', 1300)
  await pause(1600)
  await scrollTo(page, 'Status Chip:', 1200)
  await pause(1800)

  const videoPath = await page.video().path()
  await context.close()
  const outWebm = resolve(tmpVideoDir, 'walkthrough-hmi.webm')
  renameSync(videoPath, outWebm)
  console.log('Recorded raw HMI video:', outWebm)
} finally {
  await browser.close()
}
