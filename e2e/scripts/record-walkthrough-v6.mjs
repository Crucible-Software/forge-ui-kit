import { chromium } from '@playwright/test'
import { mkdirSync, renameSync, rmSync } from 'fs'
import { resolve, dirname } from 'path'
import { fileURLToPath } from 'url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const repoRoot = resolve(__dirname, '../..')
const mediaDir = resolve(repoRoot, 'docs/media')
const tmpVideoDir = resolve(__dirname, '../.tmp-video-v6')

rmSync(tmpVideoDir, { recursive: true, force: true })
mkdirSync(tmpVideoDir, { recursive: true })
mkdirSync(mediaDir, { recursive: true })

const baseUrl = process.env.IGNITION_URL || 'http://localhost:18088'
const pause = (ms) => new Promise((r) => setTimeout(r, ms))

const browser = await chromium.launch({ headless: true })
const context = await browser.newContext({
  viewport: { width: 1280, height: 800 },
  deviceScaleFactor: 2,
  recordVideo: {
    dir: tmpVideoDir,
    size: { width: 1280, height: 800 },
  },
})

const page = await context.newPage()

try {
  await page.goto(`${baseUrl}/data/perspective/client/forge-ui-showcase/v6`, {
    waitUntil: 'domcontentloaded',
  })

  await page
    .getByText('Forge UI Kit — v0.6 Operations & Inventory Workspace')
    .waitFor({ state: 'visible', timeout: 30_000 })

  const grid = page.getByTestId('forge-data-grid')
  await grid.waitFor({ state: 'visible', timeout: 15_000 })
  await pause(900)

  // 1. Expand row LOT-101 to show responsive +N hidden columns auto-detail grid + capture Light workspace screenshot
  await grid.getByTestId('forge-grid-expand-LOT-101').click()
  await grid.getByTestId('forge-grid-detail-LOT-101').waitFor({ state: 'visible', timeout: 5_000 })
  await pause(800)
  await page.screenshot({ path: resolve(mediaDir, 'showcase-v6-workspace.png') })
  await pause(500)
  await grid.getByTestId('forge-grid-expand-LOT-101').click()
  await pause(350)

  // 2. Open Asset Breadcrumb sibling switcher dropdown with ISA-18.2 alarm marks
  await page.getByTestId('forge-breadcrumb').getByTestId('forge-bc-sep-1').click()
  await page.getByTestId('forge-bc-sibling-menu').waitFor({ state: 'visible', timeout: 5_000 })
  await pause(800)
  await page.keyboard.press('Escape')
  await pause(350)

  // 3. Open Side Nav environment switcher (Staging -> Production)
  await page.getByTestId('forge-sidenav-env-trigger').click()
  await pause(550)
  await page.getByTestId('forge-sidenav-env-opt-prod').click()
  await pause(500)

  // 4. Open Excel-style column filter popover on Status (with live value counts) & capture screenshot
  await grid.getByTestId('forge-grid-filter-btn-status').click()
  const filterPop = page.getByTestId('forge-grid-filter-popover-status')
  await filterPop.waitFor({ state: 'visible', timeout: 5_000 })
  await pause(850)
  await page.screenshot({ path: resolve(mediaDir, 'showcase-v6-column-filter.png') })
  await pause(450)
  await filterPop.getByTestId('forge-grid-filter-select-all').click()
  await pause(300)
  await filterPop.getByTestId('forge-grid-filter-opt-Available').locator('input').click()
  await pause(350)
  await filterPop.getByTestId('forge-grid-filter-apply').click()
  await pause(750)
  await grid.getByTestId('forge-grid-clear-filters').click()
  await pause(450)

  // 5. Open Ignition User Profile slide-over drawer (expand Security Levels & Session Diagnostics, capture screenshot, switch to Dark Theme directly inside the pane!)
  await page.getByTestId('forge-user-profile-trigger').click()
  const drawer = page.getByTestId('forge-user-profile-drawer')
  await drawer.waitFor({ state: 'visible', timeout: 5_000 })
  await pause(450)
  await drawer.getByTestId('forge-user-security-levels-toggle').click()
  await pause(300)
  await drawer.getByTestId('forge-user-session-toggle').click()
  await pause(650)
  await page.screenshot({ path: resolve(mediaDir, 'showcase-v6-user-profile.png') })
  await pause(550)
  await drawer.getByTestId('forge-user-theme-dark').click()
  await pause(900)
  await drawer.getByTestId('forge-user-profile-close').click()
  await pause(350)

  // 6. Select row LOT-101 so row actions light up, expand detail, and capture Dark Theme screenshot
  await grid.getByLabel('Select row LOT-101').click()
  await grid.getByTestId('forge-grid-expand-LOT-101').click()
  await pause(900)
  await page.screenshot({ path: resolve(mediaDir, 'showcase-v6-dark.png') })
  await pause(800)

  const videoPath = await page.video()?.path()
  await context.close()
  await browser.close()

  if (videoPath) {
    const outWebm = resolve(tmpVideoDir, 'walkthrough-v6.webm')
    renameSync(videoPath, outWebm)
    console.log('Recorded raw v6 video:', outWebm)
  }
} catch (err) {
  await context.close()
  await browser.close()
  throw err
}
