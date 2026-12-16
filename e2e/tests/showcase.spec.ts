import { expect, test } from '@playwright/test'

test.describe('Forge UI Kit — Live Ignition 8.3 Showcase', () => {
  test('renders all 8 components with zero errors and verifies live interactions', async ({ page }) => {
    const pageErrors: string[] = []
    const consoleErrors: string[] = []

    page.on('pageerror', (err) => pageErrors.push(err.message))
    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        const text = msg.text()
        // Ignore non-fatal tile/favicon network noise if offline
        if (!text.includes('favicon.ico')) {
          consoleErrors.push(text)
        }
      }
    })

    await page.goto('/data/perspective/client/forge-ui-showcase/', { waitUntil: 'domcontentloaded' })

    // Wait for Perspective view header to mount
    await expect(
      page.getByText('Forge UI Kit — 8-Component Live Showcase'),
    ).toBeVisible({ timeout: 30_000 })

    // 1. DateTime Range Picker — open and select a shift preset
    const dtrTrigger = page.getByTestId('forge-dtr-trigger')
    await expect(dtrTrigger).toBeVisible()
    await dtrTrigger.click()
    await page.getByRole('button', { name: 'Last 8 Hours (Shift)' }).click()
    await expect(dtrTrigger).toContainText('→')

    // 2. Cascader — navigate Plant 01 -> Process Area 1 -> Tank 101
    const cascaderTrigger = page.getByTestId('forge-cascader-trigger')
    await expect(cascaderTrigger).toBeVisible()
    await cascaderTrigger.click()
    await page.getByRole('button', { name: 'Plant 01' }).click()
    await page.getByRole('button', { name: 'Process Area 1' }).click()
    await page.getByRole('button', { name: 'Tank 101' }).click()
    await expect(cascaderTrigger).toContainText('Plant 01 / Process Area 1 / Tank 101')

    // 3. ECharts 6 — canvas rendered with non-zero bounding box
    const echartsEl = page.getByTestId('forge-echarts')
    await expect(echartsEl).toBeVisible()
    const canvas = echartsEl.locator('canvas').first()
    await expect(canvas).toBeVisible()
    const box = await canvas.boundingBox()
    expect(box?.width ?? 0).toBeGreaterThan(100)
    expect(box?.height ?? 0).toBeGreaterThan(100)

    // 4. Flow Diagram — standard node + LIVE embedded Perspective View node!
    const flowEl = page.getByTestId('forge-flow')
    await expect(flowEl).toBeVisible()
    await expect(flowEl.getByText('Feed Pump P-101')).toBeVisible()
    await expect(flowEl.getByTestId('forge-flow-pnode-tk-101')).toBeVisible()
    await expect(flowEl.getByText('Process Tank TK-101')).toBeVisible({ timeout: 15_000 })
    await expect(flowEl.getByText('RUNNING · 84.2 F')).toBeVisible()
    await flowEl.getByTestId('forge-flow-autolayout').click()

    // 5. Zoom & Pan — wraps live Perspective View + zoom controls work
    const zoomEl = page.getByTestId('forge-zoompan')
    await expect(zoomEl).toBeVisible()
    await expect(zoomEl.getByText('Heat Exchanger HX-201')).toBeVisible({ timeout: 15_000 })
    await expect(zoomEl.getByTestId('forge-zoom-pct')).toHaveText('100%')
    await zoomEl.getByRole('button', { name: 'Zoom in' }).click()
    await expect(zoomEl.getByTestId('forge-zoom-pct')).toHaveText('115%')
    await zoomEl.getByRole('button', { name: 'Reset zoom' }).click()
    await expect(zoomEl.getByTestId('forge-zoom-pct')).toHaveText('100%')

    // 6. Calendar — renders with RRULE-expanded Daily CIP Cycle occurrences
    const calEl = page.getByTestId('forge-calendar')
    await expect(calEl).toBeVisible()
    await expect(calEl.getByText('Daily CIP Cycle').first()).toBeVisible()
    expect(await calEl.getByText('Daily CIP Cycle').count()).toBeGreaterThanOrEqual(3)

    // 7. Rich Text Editor — renders TipTap toolbar + editable content
    const rteEl = page.getByTestId('forge-rte')
    await expect(rteEl).toBeVisible()
    await expect(rteEl.getByRole('toolbar')).toBeVisible()
    await expect(rteEl.getByText('TK-101 pressure steady at 14.8 psi.')).toBeVisible()

    // 8. Map (MapLibre GL) — renders map container (WebGL canvas or graceful fallback in headless)
    const mapEl = page.getByTestId('forge-map')
    await expect(mapEl).toBeVisible()

    // Capture screenshots across top, middle, and bottom sections of the scrollable Perspective view
    await dtrTrigger.scrollIntoViewIfNeeded()
    await page.screenshot({ path: 'screenshots/showcase-top.png' })
    await flowEl.scrollIntoViewIfNeeded()
    await page.screenshot({ path: 'screenshots/showcase-mid.png' })
    await mapEl.scrollIntoViewIfNeeded()
    await page.screenshot({ path: 'screenshots/showcase-bottom.png' })

    expect(pageErrors, `Uncaught page errors: ${pageErrors.join('\n')}`).toEqual([])
    expect(consoleErrors, `Console errors: ${consoleErrors.join('\n')}`).toEqual([])
  })

  test('renders all 10 v0.2 components on /v2 with zero errors and live embedded views', async ({ page }) => {
    const pageErrors: string[] = []
    const consoleErrors: string[] = []

    page.on('pageerror', (err) => pageErrors.push(err.message))
    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        const text = msg.text()
        if (!text.includes('favicon.ico')) {
          consoleErrors.push(text)
        }
      }
    })

    await page.goto('/data/perspective/client/forge-ui-showcase/v2', { waitUntil: 'domcontentloaded' })

    await expect(
      page.getByText('Forge UI Kit — v0.2 Showcase (SFC, Data Grid, shadcn Overlays & Ops)'),
    ).toBeVisible({ timeout: 30_000 })

    // 1. Toaster — initial notification visible
    await expect(page.getByTestId('forge-toaster')).toBeAttached()
    await expect(page.getByText('Batch B-2026-041 Active')).toBeVisible({ timeout: 10_000 })

    // 2. Combobox — open dropdown and select two equipment items
    const combo = page.getByTestId('forge-combobox')
    await expect(combo).toBeVisible()
    await combo.getByTestId('forge-combobox-trigger').click()
    await page.getByText('Tank TK-101').first().click()
    await page.getByText('Heat Exchanger HX-201').first().click()
    await expect(combo).toContainText('Tank TK-101')
    await page.keyboard.press('Escape')

    // 3. Command Palette — open dialog, search, select item
    const cmdTrigger = page.getByTestId('forge-cmdk-trigger')
    await expect(cmdTrigger).toBeVisible()
    await cmdTrigger.click()
    await expect(page.getByText('Acknowledge Active Alarms')).toBeVisible()
    await page.getByText('Acknowledge Active Alarms').click()

    // 4. Sheet — open slide-over drawer and verify live embedded Perspective View renders inside
    const sheetTrigger = page.getByTestId('forge-sheet-trigger')
    await expect(sheetTrigger).toBeVisible()
    await sheetTrigger.click()
    const sheetDialog = page.getByRole('dialog')
    await expect(sheetDialog.getByText('Equipment Faceplate')).toBeVisible()
    await expect(sheetDialog.getByText('Process Tank TK-101')).toBeVisible({ timeout: 15_000 })
    await expect(sheetDialog.getByText('RUNNING · 84.2 F')).toBeVisible()
    await page.keyboard.press('Escape')

    // 5. SFC Monitor — header, RUNNING state, active step + inspector
    const sfcEl = page.getByTestId('forge-sfc')
    await sfcEl.scrollIntoViewIfNeeded()
    await expect(sfcEl).toBeVisible()
    await expect(sfcEl.getByText('Batch Transfer SFC')).toBeVisible()
    await expect(sfcEl.getByText('Heat & Agitate').first()).toBeVisible({ timeout: 15_000 })

    // 6. Data Grid — search, clear, and expand a row to mount live embedded Perspective View
    const gridEl = page.getByTestId('forge-data-grid')
    await gridEl.scrollIntoViewIfNeeded()
    await expect(gridEl).toBeVisible()
    const searchInput = gridEl.getByPlaceholder(/search/i)
    await searchInput.fill('HX-201')
    await expect(gridEl.getByText('Heat Exchanger HX-201')).toBeVisible()
    await expect(gridEl.getByText('Feed Pump P-101')).not.toBeVisible()
    await searchInput.fill('')
    await gridEl.getByRole('button', { name: 'Expand row' }).first().click()
    await expect(gridEl.getByText('RUNNING · 84.2 F')).toBeVisible({ timeout: 15_000 })

    // 7. Gantt Chart — resources, tasks, and scale switcher
    const ganttEl = page.getByTestId('forge-gantt')
    await ganttEl.scrollIntoViewIfNeeded()
    await expect(ganttEl).toBeVisible()
    await expect(ganttEl.getByText('Batch B-041')).toBeVisible()
    await expect(ganttEl.getByText('CIP Cycle')).toBeVisible()

    // 8. Split Pane — renders both resizable panels with live embedded Perspective Views
    const splitEl = page.getByTestId('forge-split-pane')
    await splitEl.scrollIntoViewIfNeeded()
    await expect(splitEl).toBeVisible()
    await expect(splitEl.getByText('Upstream Unit')).toBeVisible()
    await expect(splitEl.getByText('Downstream Unit')).toBeVisible()
    await expect(splitEl.getByText('Process Tank TK-101')).toBeVisible({ timeout: 15_000 })
    await expect(splitEl.getByText('Heat Exchanger HX-201')).toBeVisible({ timeout: 15_000 })

    // 9. Code Editor — CodeMirror 6 mounts with Valid JSON badge and Format button
    const editorEl = page.getByTestId('forge-code-editor')
    await editorEl.scrollIntoViewIfNeeded()
    await expect(editorEl).toBeVisible()
    await expect(editorEl.getByTestId('forge-code-json-status')).toHaveText('Valid JSON')
    await editorEl.getByTestId('forge-code-format-btn').click()

    // 10. File Dropzone — accepts a CSV upload and displays queued file
    const dropEl = page.getByTestId('forge-file-dropzone')
    await dropEl.scrollIntoViewIfNeeded()
    await expect(dropEl).toBeVisible()
    await dropEl.getByTestId('forge-dropzone-input').setInputFiles({
      name: 'batch-report.csv',
      mimeType: 'text/csv',
      buffer: Buffer.from('unit,temp\nTK-101,84.2\n'),
    })
    await expect(dropEl.getByText('batch-report.csv')).toBeVisible()

    expect(pageErrors, `Uncaught page errors: ${pageErrors.join('\n')}`).toEqual([])
    expect(consoleErrors, `Console errors: ${consoleErrors.join('\n')}`).toEqual([])
  })

  test('renders all 6 v0.3 shadcn components + auto-loaded fg-* CSS utilities on /v3', async ({ page }) => {
    const pageErrors: string[] = []
    const consoleErrors: string[] = []

    page.on('pageerror', (err) => pageErrors.push(err.message))
    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        const text = msg.text()
        if (!text.includes('favicon.ico')) {
          consoleErrors.push(text)
        }
      }
    })

    await page.goto('/data/perspective/client/forge-ui-showcase/v3', { waitUntil: 'domcontentloaded' })

    await expect(
      page.getByText('Forge UI Kit — v0.3 Showcase (shadcn Pack 2 & Zero-Preflight fg-* CSS)'),
    ).toBeVisible({ timeout: 30_000 })

    // 1. Dropdown Menu — open and select item
    await page.getByTestId('forge-dropdown-trigger').click()
    await expect(page.getByTestId('forge-dropdown-content')).toBeVisible()
    await page.getByRole('menuitem', { name: /Inspect Faceplate/i }).click()

    // 2. Popover — open and verify live embedded Perspective View renders inside
    await page.getByTestId('forge-popover-trigger').click()
    const popover = page.getByTestId('forge-popover-content')
    await expect(popover).toBeVisible()
    await expect(popover.getByText('RUNNING · 84.2 F')).toBeVisible({ timeout: 15_000 })
    await page.keyboard.press('Escape')

    // 3. Alert Dialog — verify ABORT phrase interlock disables confirm until typed
    await page.getByTestId('forge-alert-trigger').click()
    const confirmBtn = page.getByTestId('forge-alert-confirm')
    await expect(confirmBtn).toBeDisabled()
    await page.getByTestId('forge-alert-phrase-input').fill('ABORT')
    await expect(confirmBtn).toBeEnabled()
    await page.getByTestId('forge-alert-cancel').click()

    // 4. Context Menu — right-click wrapped live Perspective View
    const ctxTrigger = page.getByTestId('forge-context-trigger')
    await expect(ctxTrigger.getByText('Right-Click Tank TK-101')).toBeVisible({ timeout: 15_000 })
    await ctxTrigger.click({ button: 'right' })
    await expect(page.getByTestId('forge-context-content')).toBeVisible()
    await page.getByRole('menuitem', { name: /Open Faceplate/i }).click()

    // 5. Tabs — verify embedded View on tab 1 and switch to tab 2 live embedded View
    const tabsEl = page.getByTestId('forge-tabs')
    await expect(tabsEl.getByText('Process Tank TK-101')).toBeVisible({ timeout: 15_000 })
    await page.getByTestId('forge-tab-exchanger').click()
    await expect(tabsEl.getByText('Heat Exchanger HX-201')).toBeVisible({ timeout: 15_000 })

    // 6. Accordion — expand Phase 2 live embedded Perspective View
    const accEl = page.getByTestId('forge-accordion')
    await accEl.getByText('Phase 2 — Live Equipment Card').click()
    await expect(accEl.getByText('RUNNING · 148.6 F')).toBeVisible({ timeout: 15_000 })

    // 7. Auto-loaded Zero-Preflight fg-* Utility CSS on NATIVE Perspective components (no stylesheet.css!)
    const badgeEl = page.locator('.psc-fg-badge-success').first()
    await expect(badgeEl).toBeVisible()
    const badgeRadius = await badgeEl.evaluate((el) => window.getComputedStyle(el).borderRadius)
    expect(badgeRadius).toBe('9999px')

    const cardEl = page.locator('.psc-fg-card').first()
    await expect(cardEl).toBeVisible()
    const cardRadius = await cardEl.evaluate((el) => window.getComputedStyle(el).borderRadius)
    expect(cardRadius).toBe('8px')

    // 8. Live Ignition Perspective dark theme switch — verify .psc-fg-card follows Ignition's --neutral-10 dark var
    const lightBg = await cardEl.evaluate((el) => window.getComputedStyle(el).backgroundColor)
    await page.getByRole('button', { name: 'Toggle Ignition Theme' }).click()
    await expect
      .poll(async () => cardEl.evaluate((el) => window.getComputedStyle(el).backgroundColor), { timeout: 10_000 })
      .not.toBe(lightBg)

    expect(pageErrors, `Uncaught page errors: ${pageErrors.join('\n')}`).toEqual([])
    expect(consoleErrors, `Console errors: ${consoleErrors.join('\n')}`).toEqual([])
  })

  test('renders forge.ui.side-nav in both sections rail and ISA-95 drilldown modes on /sidenav', async ({ page }) => {
    const pageErrors: string[] = []
    const consoleErrors: string[] = []

    page.on('pageerror', (err) => pageErrors.push(err.message))
    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        const text = msg.text()
        if (!text.includes('favicon.ico')) {
          consoleErrors.push(text)
        }
      }
    })

    await page.goto('/data/perspective/client/forge-ui-showcase/sidenav', { waitUntil: 'domcontentloaded' })

    await expect(
      page.getByText('Forge UI Kit — Side Nav Showcase (Sections Rail + ISA-95 Drilldown Drawer)'),
    ).toBeVisible({ timeout: 30_000 })

    // 1. Classic sections mode (left sidebar) with Forge styling & Ignition native icon
    const sectionsNav = page.locator('[data-testid="forge-side-nav"][data-mode="sections"]')
    await expect(sectionsNav).toBeVisible()
    await expect(sectionsNav).toHaveAttribute('data-active-style', 'left-bar')
    await expect(sectionsNav).toHaveAttribute('data-surface', 'subtle')
    await expect(sectionsNav).toHaveAttribute('data-icon-container', 'subtle')
    await expect(sectionsNav.getByTestId('forge-sidenav-item-pid-loops')).toBeVisible()
    await expect(sectionsNav.locator('[data-ignition-icon="material/tune"]')).toBeVisible()
    await expect(sectionsNav.getByTestId('forge-sidenav-item-audit-trail')).toBeDisabled()

    // Collapse a non-active section header ("Operations")
    await sectionsNav.getByTestId('forge-sidenav-section-head-operations').click()
    await expect(sectionsNav.getByTestId('forge-sidenav-item-process-overview')).not.toBeVisible()
    await sectionsNav.getByTestId('forge-sidenav-section-head-operations').click()
    await expect(sectionsNav.getByTestId('forge-sidenav-item-process-overview')).toBeVisible()

    // Live interactive style controls (Active Style, Icon Style, Surface)
    await page.getByRole('button', { name: 'Filled' }).click()
    await expect(sectionsNav).toHaveAttribute('data-active-style', 'filled')
    await page.getByRole('button', { name: 'Tinted Box' }).click()
    await expect(sectionsNav).toHaveAttribute('data-icon-container', 'tinted')
    await page.getByRole('button', { name: 'Inverted Dark' }).click()
    await expect(sectionsNav).toHaveAttribute('data-surface', 'inverted')
    await page.getByRole('button', { name: 'Subtle', exact: true }).click()
    await page.getByRole('button', { name: 'Left Bar' }).click()

    // Quick search modal filters by keywords ("gauges" -> Calibration)
    await sectionsNav.getByTestId('forge-sidenav-search-trigger').click()
    await expect(sectionsNav.getByTestId('forge-sidenav-search-modal')).toBeVisible()
    await sectionsNav.getByTestId('forge-sidenav-search-input').fill('gauges')
    await expect(sectionsNav.getByTestId('forge-sidenav-search-result-0')).toContainText('Calibration')
    await sectionsNav.getByTestId('forge-sidenav-search-result-0').click()
    await expect(sectionsNav.getByTestId('forge-sidenav-search-modal')).not.toBeVisible()

    // Collapse to 58px icon rail + open hover/click flyout popover
    await sectionsNav.getByTestId('forge-sidenav-collapse-btn').click()
    await expect(sectionsNav).toHaveAttribute('data-collapsed', 'true')
    await expect(sectionsNav.getByTestId('forge-sidenav-rail')).toBeVisible()
    await sectionsNav.getByTestId('forge-sidenav-rail-reliability').click()
    const flyout = sectionsNav.getByTestId('forge-sidenav-flyout')
    await expect(flyout).toBeVisible()
    await expect(flyout).toContainText('Calibration')
    const flyoutBox = await flyout.boundingBox()
    expect(flyoutBox?.width ?? 0).toBeGreaterThan(200)
    expect(flyoutBox?.width ?? 9999).toBeLessThan(420)
    await sectionsNav.getByTestId('forge-sidenav-expand-btn').click()
    await expect(sectionsNav).toHaveAttribute('data-collapsed', 'false')

    // 2. ISA-95 Equipment Hierarchy Drilldown drawer (center card)
    const drillNav = page.locator('[data-testid="forge-side-nav"][data-mode="drilldown"]')
    await expect(drillNav).toBeVisible()
    await expect(drillNav).toHaveAttribute('data-motion', 'none')
    await expect(drillNav.getByTestId('forge-sidenav-alarm-summary')).toBeVisible()

    // Auto-opened to activePath SITE01/AREA1/TK_101 with stacked parent breadcrumbs (sentence case)
    await expect(drillNav.getByTestId('forge-sidenav-stack-site_01')).toBeVisible()
    await expect(drillNav.getByTestId('forge-sidenav-stack-area_1')).toBeVisible()
    await expect(drillNav.getByTestId('forge-sidenav-node-em_cooling')).toBeVisible()

    // Drill up to Process Area 1 -> verify 2-column unit grid + collapsed schema 1.2 section ("Reference displays")
    await drillNav.getByTestId('forge-sidenav-stack-area_1').click()
    await expect(drillNav.getByTestId('forge-sidenav-grid-tk_101')).toBeVisible()
    await expect(drillNav.getByTestId('forge-sidenav-grid-tk_103')).toBeVisible()
    await expect(drillNav.getByTestId('forge-sidenav-drill-section-toggle-refs')).toBeVisible()
    await expect(drillNav.getByText('Thermal loop overview')).not.toBeVisible()
    await drillNav.getByTestId('forge-sidenav-drill-section-toggle-refs').click()
    await expect(drillNav.getByText('Thermal loop overview')).toBeVisible()

    // Inline search stays inside the drilldown drawer (never covers alarm banner)
    await drillNav.getByTestId('forge-sidenav-search-trigger').click()
    await expect(drillNav.getByTestId('forge-sidenav-search-inline')).toBeVisible()
    await drillNav.getByTestId('forge-sidenav-search-input').press('Escape')
    await expect(drillNav.getByTestId('forge-sidenav-search-inline')).not.toBeVisible()

    // Drill down TK-101 -> Cooling -> verify control module TCV_101 AND live alarm tick does NOT snap stack back!
    await drillNav.getByTestId('forge-sidenav-grid-tk_101').click()
    await drillNav.getByTestId('forge-sidenav-node-em_cooling').click()
    await expect(drillNav.getByTestId('forge-sidenav-node-tcv_101')).toBeVisible()
    await page.getByRole('button', { name: 'Simulate Alarm Tick' }).click()
    await expect(drillNav.getByTestId('forge-sidenav-node-tcv_101')).toBeVisible()

    // 3. Live Ignition Dark Theme toggle updates side nav background
    const lightBg = await sectionsNav.evaluate((el) => window.getComputedStyle(el).backgroundColor)
    await page.getByRole('button', { name: 'Toggle Ignition Theme' }).click()
    await expect
      .poll(async () => sectionsNav.evaluate((el) => window.getComputedStyle(el).backgroundColor), { timeout: 10_000 })
      .not.toBe(lightBg)

    expect(pageErrors, `Uncaught page errors: ${pageErrors.join('\n')}`).toEqual([])
    expect(consoleErrors, `Console errors: ${consoleErrors.join('\n')}`).toEqual([])
  })

  test('renders v0.6 workspace (DataGrid v2, StatCard, Segmented, Breadcrumb & SideNav slots) on /v6', async ({ page }) => {
    const pageErrors: string[] = []
    const consoleErrors: string[] = []

    page.on('pageerror', (err) => pageErrors.push(err.message))
    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        const text = msg.text()
        if (!text.includes('favicon.ico')) {
          consoleErrors.push(text)
        }
      }
    })

    await page.goto('/data/perspective/client/forge-ui-showcase/v6', { waitUntil: 'domcontentloaded' })

    await expect(
      page.getByText('Forge UI Kit — v0.6 Operations & Inventory Workspace'),
    ).toBeVisible({ timeout: 30_000 })

    // 1. Side Nav environment switcher + Ignition user profile popover
    const nav = page.getByTestId('forge-side-nav')
    await expect(nav.getByTestId('forge-sidenav-env-trigger')).toContainText('Staging')
    await nav.getByTestId('forge-sidenav-env-trigger').click()
    await nav.getByTestId('forge-sidenav-env-opt-prod').click()
    await expect(nav.getByTestId('forge-sidenav-env-trigger')).toContainText('Production')
    await expect(nav.getByTestId('forge-sidenav-user')).toContainText('Alex Rivera')
    await nav.getByTestId('forge-sidenav-user').click()
    const navUserPane = page.getByTestId('forge-sidenav-user-pane')
    await expect(navUserPane).toBeVisible()
    await expect(navUserPane.getByTestId('forge-user-roles')).toContainText('OperationsLead')
    await page.keyboard.press('Escape')
    await expect(navUserPane).not.toBeVisible()

    // 1b. Standalone forge.ui.user-profile header chip -> Ignition slide-over drawer with live session ID, security levels & theme switcher
    const userProfile = page.getByTestId('forge-user-profile')
    await userProfile.getByTestId('forge-user-profile-trigger').click()
    const userDrawer = page.getByTestId('forge-user-profile-drawer')
    await expect(userDrawer).toBeVisible()
    await expect(userDrawer.getByTestId('forge-user-auth-status')).toContainText('Authenticated')
    await userDrawer.getByTestId('forge-user-security-levels-toggle').click()
    await expect(userDrawer.getByTestId('forge-user-security-levels')).toContainText('Authenticated/Areas/Materials')
    await userDrawer.getByTestId('forge-user-session-toggle').click()
    await expect(userDrawer.getByTestId('forge-user-session-diag')).toContainText('PL01-GW01')
    await userDrawer.getByTestId('forge-user-profile-close').click()
    await expect(userDrawer).not.toBeVisible()

    // 2. Asset Breadcrumb sibling switcher dropdown with ISA-18.2 alarm marks
    const bc = page.getByTestId('forge-breadcrumb')
    await expect(bc).toBeVisible()
    await bc.getByTestId('forge-bc-sep-1').click()
    await expect(page.getByTestId('forge-bc-sibling-menu')).toBeVisible()
    await expect(page.getByTestId('forge-bc-sibling-zone-q1')).toContainText('Quarantine Bay')
    await page.keyboard.press('Escape')

    // 3. Stat Cards (4 KPI cards with sparklines) + Segmented Control (exact 3 tabs, no schema bleed)
    expect(await page.getByTestId('forge-stat-card').count()).toBe(4)
    expect(await page.getByTestId('forge-stat-sparkline').count()).toBe(4)
    expect(await page.getByTestId('forge-segmented').getByRole('tab').count()).toBe(3)
    await page.getByTestId('forge-seg-day').click()
    await expect(page.getByTestId('forge-seg-day')).toHaveAttribute('aria-selected', 'true')

    // 4. Data Grid v2: responsive +N overflow pill, auto-generated key/value detail row,
    //    Excel-style column filter popover with counts, quick filter tabs, row actions, footer total, and Excel/CSV/PDF export buttons
    const grid = page.getByTestId('forge-data-grid')
    await expect(grid.getByTestId('forge-grid-overflow-pill')).toBeVisible()
    await expect(grid.getByTestId('forge-grid-export-excel')).toBeVisible()
    await expect(grid.getByTestId('forge-grid-export-csv')).toBeVisible()
    await expect(grid.getByTestId('forge-grid-export-pdf')).toBeVisible()
    await expect(grid.getByTestId('forge-grid-summary-footer')).toBeVisible()

    // Expand row -> auto-generated key/value detail grid displays hidden columns
    await grid.getByTestId('forge-grid-expand-LOT-101').click()
    await expect(grid.getByTestId('forge-grid-detail-LOT-101')).toContainText('Northstar Materials')

    // Row actions disabled until a row is selected
    const issueBtn = grid.getByTestId('forge-grid-row-action-issue')
    await expect(issueBtn).toBeDisabled()
    await grid.getByLabel('Select row LOT-101').click()
    await expect(issueBtn).toBeEnabled()

    // Excel-style column filter popover on Status
    await grid.getByTestId('forge-grid-filter-btn-status').click()
    const filterPop = page.getByTestId('forge-grid-filter-popover-status')
    await expect(filterPop).toBeVisible()
    await filterPop.getByTestId('forge-grid-filter-select-all').click()
    await filterPop.getByTestId('forge-grid-filter-opt-Defective').locator('input').click()
    await filterPop.getByTestId('forge-grid-filter-apply').click()
    await expect(grid.getByText('SKU-2088')).toBeVisible()
    await expect(grid.getByText('SKU-1042')).not.toBeVisible()

    // Clear filters restores full dataset
    await grid.getByTestId('forge-grid-clear-filters').click()
    await expect(grid.getByText('SKU-1042').first()).toBeVisible()

    // 5. Live Ignition Dark Theme toggle directly inside the Ignition User Profile Drawer
    const lightBg = await grid.evaluate((el) => window.getComputedStyle(el).backgroundColor)
    await userProfile.getByTestId('forge-user-profile-trigger').click()
    await expect(userDrawer).toBeVisible()
    await userDrawer.getByTestId('forge-user-theme-dark').click()
    await userDrawer.getByTestId('forge-user-profile-close').click()
    await expect
      .poll(async () => grid.evaluate((el) => window.getComputedStyle(el).backgroundColor), { timeout: 10_000 })
      .not.toBe(lightBg)

    expect(pageErrors, `Uncaught page errors: ${pageErrors.join('\n')}`).toEqual([])
    expect(consoleErrors, `Console errors: ${consoleErrors.join('\n')}`).toEqual([])
  })

  test('renders HMI primitives on /hmi', async ({ page }) => {
    const pageErrors: string[] = []
    const consoleErrors: string[] = []

    page.on('pageerror', (err) => pageErrors.push(err.message))
    page.on('console', (msg) => {
      if (msg.type() === 'error' && !msg.text().includes('favicon.ico')) {
        consoleErrors.push(msg.text())
      }
    })

    await page.goto('/data/perspective/client/forge-ui-showcase/hmi', { waitUntil: 'domcontentloaded' })

    const tiles = page.getByTestId('forge-device-tile')
    await expect(tiles.first()).toBeVisible({ timeout: 30_000 })

    // the tile is centred in its box whatever its live data, and never collapses in a flex container
    for (const g of await tiles.evaluateAll((els) => els.map((el) => {
      const b = el.getBoundingClientRect(), t = el.querySelector('[data-part="tile"]')!.getBoundingClientRect()
      const row = el.parentElement!.getBoundingClientRect()
      return { dx: b.x + b.width / 2 - t.x - t.width / 2, dy: b.y + b.height / 2 - t.y - t.height / 2, edge: t.width, over: b.bottom - row.bottom }
    }))) {
      expect(Math.abs(g.dx)).toBeLessThan(0.6); expect(Math.abs(g.dy)).toBeLessThan(0.6); expect(g.edge).toBeGreaterThan(20)
      expect(g.over, 'a tile runs out of its container').toBeLessThan(0.6)
    }
    // the widest three chips stay inside the box
    const wide = tiles.filter({ hasText: 'P-109' })   // chips: maintenance, override, program
    const [box, chips] = [(await wide.boundingBox())!, (await wide.locator('[data-part="chips"]').boundingBox())!]
    expect(chips.x + chips.width).toBeLessThanOrEqual(box.x + box.width + 0.5)
    // a row wider than the tile sticks out equally on both sides, and a narrow one starts at the corner
    const overhang = async (tag: string) => {
      const tile = tiles.filter({ hasText: tag })
      const body = (await tile.locator('[data-part="tile"]').boundingBox())!
      const [first, last] = [tile.locator('[data-kind]').first(), tile.locator('[data-part="chips"] > *').last()]
      const [a, b] = [(await first.boundingBox())!, (await last.boundingBox())!]
      return { left: body.x - a.x, right: b.x + b.width - (body.x + body.width) }
    }
    const row = await overhang('P-109')
    expect(Math.abs(row.left - row.right)).toBeLessThan(1)
    expect(row.left, 'three chips stick out too far from a 48 px tile').toBeLessThan(20)
    expect((await overhang('P-115')).left).toBeCloseTo(4, 0)

    // a readout beside the tile has room for an ordinary value and unit
    for (const tag of ['P-111', 'P-112']) {
      const cut = await tiles.filter({ hasText: tag }).locator('.forge-hmi-tile-value').evaluate((e) => e.scrollWidth > e.clientWidth)
      expect(cut, `${tag} value is cut off`).toBe(false)
    }
    // every symbol is on the page and stays inside its 24 x 24 drawing
    const drawings = await page.getByTestId('forge-device-symbol').evaluateAll((els) => els.map((el) => {
      const boxes = [...el.querySelectorAll<SVGGraphicsElement>('svg g, [data-part="fixed"]')].map((part) => part.getBBox())
      return { name: el.getAttribute('aria-label')!.split(',')[0], inside: boxes.every((b) => b.x >= 0 && b.y >= 0 && b.x + b.width <= 24 && b.y + b.height <= 24) }
    }))
    expect(new Set(drawings.map((d) => d.name)).size).toBe(42)
    expect(drawings.filter((d) => !d.inside)).toEqual([])

    // bad quality shows on the plate, also where there is no number to strike through
    const plate = (tag: string) => tiles.filter({ hasText: tag }).locator('.forge-hmi-plate').evaluate((e) => {
      const s = getComputedStyle(e)
      return [s.borderTopWidth, s.backgroundImage]
    })
    const good = await plate('P-101')
    for (const tag of ['FV-205', 'FV-208']) {
      const bad = await plate(tag)
      expect(bad[0], `${tag} border`).not.toBe(good[0])
      expect(bad[1], `${tag} cross`).not.toBe(good[1])
    }
    // the alarm mark lines up with its note
    const [mark, note] = await Promise.all(
      ['.forge-sidenav-alarm-svg', '.forge-hmi-alarm-note'].map((s) => page.getByTestId('forge-alarm-mark').first().locator(s).boundingBox()),
    )
    expect(Math.abs(mark!.y + mark!.height / 2 - note!.y - note!.height / 2)).toBeLessThan(1)

    // clicking the tile reports it, clicking the empty margin does not
    const pump = tiles.filter({ hasText: 'P-101' })
    await pump.locator('[data-part="tile"]').click()
    await expect(page.getByText('Last click: P-101 running')).toBeVisible()
    // a mouse click leaves no focus outline, which the Ignition theme would draw around the whole box
    const bubble = page.getByTestId('forge-instrument-bubble').first()
    await expect(pump.locator('[data-part="stage"]')).toHaveCSS('outline-style', 'none')
    await bubble.click()
    await expect(bubble).toBeFocused()
    await expect(bubble).toHaveCSS('outline-style', 'none')
    const pb = (await pump.boundingBox())!
    expect(await page.evaluate(([x, y]) => !!document.elementFromPoint(x, y)?.closest('[data-testid="forge-device-tile"]'), [pb.x + 3, pb.y + 3] as const)).toBe(false)

    // palettes apply by scope, and a live theme change reaches the bypass colour
    const fill = (scope: string) => page.locator(`${scope} .forge-sidenav-alarm-wrap[data-priority="p1"] polygon`).first().evaluate((e) => getComputedStyle(e).fill)
    expect(await fill('.psc-fg-hmi-colour-safe')).toBe('rgb(192, 84, 0)')
    expect(await fill('.psc-fg-hmi-high-contrast')).toBe('rgb(213, 0, 0)')
    const bypass = page.getByTestId('forge-status-chip').filter({ hasText: /^BYP$/ }).first().locator('.forge-hmi-chip')
    await expect(bypass).toHaveCSS('background-color', 'rgb(180, 0, 180)')
    await page.getByTestId('forge-seg-dark').click()
    await expect(bypass).toHaveCSS('background-color', 'rgb(245, 144, 245)')

    // the text colour holds whichever Forge stylesheet loads last, because each one carries .forge-root
    await page.addStyleTag({ content: '.forge-root { color: rgb(1, 2, 3) }' })
    await expect(page.getByTestId('forge-status-indicator').first()).not.toHaveCSS('color', 'rgb(1, 2, 3)')

    expect(pageErrors).toEqual([]); expect(consoleErrors).toEqual([])
  })
})
