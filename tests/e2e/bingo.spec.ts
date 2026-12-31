import { test, expect } from '@playwright/test'

test.describe('Conference Bingo e2e — card generation and interaction', () => {
  test('loads the page with mode tabs and generate controls', async ({ page }) => {
    await page.goto('/')

    // Mode tabs should be visible
    await expect(page.getByRole('button', { name: /^conference$/i })).toBeVisible()
    await expect(page.getByRole('button', { name: /^numbers$/i })).toBeVisible()

    // Generate and Random buttons
    await expect(page.getByRole('button', { name: /^apply code$/i })).toBeVisible()
    await expect(page.getByRole('button', { name: /random/i })).toBeVisible()
  })

  test('clicking Random generates a bingo card with 25 cells', async ({ page }) => {
    await page.goto('/')

    await page.getByRole('button', { name: /random/i }).click()

    // The bingo card grid should appear with data-testid="bingo-card"
    const card = page.locator('[data-testid="bingo-card"]')
    await expect(card).toBeVisible({ timeout: 10_000 })

    // 5x5 = 25 cells
    const cells = page.locator('.bingo-cell')
    await expect(cells).toHaveCount(25)
  })

  test('clicking a cell marks it as checked', async ({ page }) => {
    await page.goto('/')

    await page.getByRole('button', { name: /random/i }).click()

    const card = page.locator('[data-testid="bingo-card"]')
    await expect(card).toBeVisible({ timeout: 10_000 })

    // The center cell (index 12) is the free space — always checked
    // Click the first non-free cell (index 0)
    const firstCell = page.locator('.bingo-cell').first()
    await expect(firstCell).not.toHaveClass(/checked/)

    await firstCell.click()

    await expect(firstCell).toHaveClass(/checked/)
  })

  test('switching to Number Bingo mode and generating shows BINGO headers', async ({ page }) => {
    await page.goto('/')

    await page.getByRole('button', { name: /^numbers$/i }).click()
    await page.getByRole('button', { name: /random/i }).click()

    const card = page.locator('[data-testid="bingo-card"]')
    await expect(card).toBeVisible({ timeout: 10_000 })

    // Number mode renders BINGO column headers
    await expect(page.locator('.bingo-header-cell').first()).toBeVisible()
  })
})

test('AMR Genomes 2026 fits a phone and remembers a winning diagonal', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/?seed=BADGE&mode=conference&preset=amr2026')
  await expect(page.getByRole('heading', { name: 'AMR Genomes 2026' })).toBeVisible()
  const cells = page.locator('.bingo-cell')
  await expect(cells.first()).toContainText('Horizontal gene transfer')
  await expect(cells.nth(1)).toHaveText('Age-sex heterogeneity mentioned')
  await expect(cells.nth(1)).toHaveAccessibleName('Age-sex heterogeneity mentioned')
  await page.locator('#seed-display').focus()
  await page.keyboard.press('Tab')
  await page.keyboard.press('Enter')
  await expect(page.locator('#share-btn')).toBeFocused()
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390)
  for (const i of [0, 6, 18, 24]) await cells.nth(i).click()
  await expect(page.getByRole('alert')).toContainText('Bingo!')
  await page.reload()
  await expect(page.locator('.winning')).toHaveCount(5)
  await cells.first().press('Enter')
  await expect(page.locator('.winning')).toHaveCount(0)
})

test('a shared custom list reproduces the card without the sender’s marks', async ({ page, browser }) => {
  await page.goto('/?seed=BADGE')
  await page.getByText('Custom phrases', { exact: true }).click()
  const phrases = Array.from({ length: 25 }, (_, i) => 'Café & Q&A #' + i)
  await page.locator('textarea').fill(phrases.join('\n'))
  await page.getByRole('button', { name: 'Use phrases' }).click()
  await page.locator('.bingo-cell').first().click()
  const guest = await browser.newPage()
  await guest.goto(page.url())
  await expect(guest.locator('.bingo-cell')).toHaveText(await page.locator('.bingo-cell').allTextContents())
  await expect(guest.locator('.bingo-cell[aria-pressed=true]')).toHaveCount(0)
  await guest.close()
})

test('blocked storage permits play, theme switching, About and shuffle recovery', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', error => errors.push(error.message))
  await page.addInitScript(() => Object.defineProperty(window, 'localStorage', {
    get() { throw new DOMException('Unavailable', 'SecurityError') },
  }))
  await page.goto('/?seed=BADGE&preset=amr2026')
  await page.getByRole('button', { name: 'Light theme' }).click()
  const first = page.locator('.bingo-cell').first()
  await first.click()
  await page.getByText('New random card').click()
  await page.getByText('Undo shuffle').click()
  await expect(first).toHaveAttribute('aria-pressed', 'true')
  await page.getByText('About', { exact: true }).click()
  await page.getByText('Back to your card').first().click()
  await expect(page.locator('#card-name')).toHaveText('AMR Genomes 2026')
  await expect(first).toHaveAttribute('aria-pressed', 'true')
  expect(errors).toEqual([])
})

test('custom editing keeps the draft code and About restores the full custom link', async ({ page }) => {
  await page.goto('/?seed=BADGE')
  await page.fill('#seed-input', 'PEACH')
  await page.selectOption('#preset-select', 'amr2026')
  await expect(page.locator('#seed-input')).toHaveValue('PEACH')
  await expect(page.locator('#code-help')).toContainText('still use BADGE')
  await page.click('#generate-btn')
  await expect(page.locator('#seed-code')).toHaveText('PEACH')
  await expect(page.locator('#code-help')).not.toContainText('Not applied')
  await page.click('#custom-body summary')
  const lines = Array.from({length: 24}, (_, i) => 'Phrase ' + i)
  await page.fill('textarea', [...lines, 'phrase 0'].join('\n'))
  await page.click('#use-custom-btn')
  await page.getByText('Remove repeats').click()
  await page.click('#use-custom-btn')
  await expect(page.getByText('24 custom phrases in use.')).toBeVisible()
  await expect(page.locator('#card-name')).toBeFocused()
  const url = page.url()
  await page.click('a[href="/about"]')
  await page.getByText('Back to your card').first().click()
  await expect(page).toHaveURL(url)
  await expect(page.locator('#card-name')).toHaveText('Custom conference')
  await page.goto(url.split('#')[0])
  await expect(page.getByRole('alert')).toContainText('incomplete')
  await expect(page.locator('#bingo-grid')).not.toBeVisible()
})

test('larger numbers keep column letters after reload at enlarged text size', async ({ page }) => {
  await page.setViewportSize({width:320,height:844})
  await page.goto('/?mode=number&seed=BADGE')
  await page.click('#view-btn')
  await page.reload()
  await expect(page.locator('.column-letter')).toHaveCount(24)
  await page.addStyleTag({content:'html{font-size:200% !important}'})
  await page.click('#settings summary')
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320)
  await expect(page.locator('.column-letter').nth(1)).toHaveText('I')
})

test('unknown lists wait for an explicit choice and long phrases get actionable guidance', async ({ page }) => {
  await page.goto('/?preset=absent&seed=BADGE')
  await expect(page.getByRole('alert')).toContainText('absent')
  await expect(page).toHaveURL(/preset=absent/)
  await page.getByText('Use Generic Conference').click()
  await expect(page.locator('#card-name')).toHaveText('Generic Conference')
  await page.click('#custom-body summary')
  const list = Array.from({length:24}, (_, i) => 'Talk ' + i)
  list[5] += ' long note'.repeat(100)
  await page.fill('textarea', list.join('\n'))
  await page.click('#use-custom-btn')
  await expect(page.getByText(/line 6 may span multiple printed pages/)).toBeVisible()
  await page.click('#export-pdf-btn')
  await expect(page.getByText(/Shorten “Talk 5/)).toContainText('line 6')
})

test('About keeps unsaved phrases private and the list keeps the win in view', async ({ page }) => {
  await page.setViewportSize({width:390,height:844})
  await page.goto('/?preset=amr2026&seed=BADGE')
  await page.click('#settings summary')
  await page.click('#custom-body summary')
  await page.fill('textarea', 'Draft only')
  await page.click('a[href="/about"]')
  await page.getByText('Back to your card').first().click()
  await expect(page.locator('textarea')).toHaveValue('Draft only')
  expect(page.url()).not.toContain('Draft')
  await page.click('#view-btn')
  for (const i of [20,21,22,23,24]) await page.locator('.bingo-cell').nth(i).click()
  await expect(page.getByRole('alert')).toBeInViewport()
  await expect(page.locator('#view-btn')).toBeInViewport()
})

test('the previous phrase list stays with the tab and out of shared number links', async ({ page, browser }) => {
  await page.goto('/?preset=amr2026&seed=BADGE')
  await page.click('[data-mode=number]')
  await page.reload()
  await page.click('[data-mode=conference]')
  await expect(page.locator('#card-name')).toHaveText('AMR Genomes 2026')
  await page.click('#custom-body summary')
  const phrases = Array.from({length: 24}, (_, i) => 'Presentation ' + i).join('\n')
  await page.fill('textarea', phrases)
  await page.click('#use-custom-btn')
  await page.click('[data-mode=number]')
  await expect(page).toHaveURL(/mode=number/)
  expect(page.url()).not.toMatch(/preset|custom|phrases|#/)
  const guest = await browser.newPage()
  await guest.goto(page.url())
  await guest.click('[data-mode=conference]')
  await expect(guest.locator('#card-name')).toHaveText('Generic Conference')
  await guest.close()
  await page.reload()
  await page.click('a[href="/about"]')
  await page.getByText('Back to your card').first().click()
  await page.click('[data-mode=conference]')
  await expect(page.locator('#card-name')).toHaveText('Custom conference')
  await expect(page.locator('textarea')).toHaveValue(phrases)
})

test('enlarged phone text keeps icons and provides coordinates without hiding the grid option', async ({ page }) => {
  await page.setViewportSize({width:320,height:740})
  await page.goto('/?seed=BADGE&preset=amr2026')
  await expect(page.locator('.quick-rule')).toBeInViewport()
  await expect(page.locator('.science .annotation').first()).toBeHidden()
  for (const size of [150,200]) {
    await page.addStyleTag({content:'html{font-size:'+size+'% !important}'})
    for (const icon of await page.locator('.gx-theme-btn svg').all()) await expect(icon).toBeVisible()
    await expect(page.locator('.position-label').first()).toHaveText('B1')
    await expect(page.locator('.position-label').last()).toHaveText('O5')
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320)
  }
  await page.click('#view-btn')
  await expect(page.locator('.bingo-header-cell').first()).toBeVisible()
})

test('unbroken custom terms wrap in both downloads', async ({ page }) => {
  await page.goto('/?seed=BADGE')
  await page.click('#custom-body summary')
  const list = Array.from({length:24}, (_, i) => i === 3 ? 'W'.repeat(32) : 'Talk ' + i)
  await page.fill('textarea', list.join('\n'))
  await page.click('#use-custom-btn')
  for (const format of ['pdf', 'png']) {
    const download = page.waitForEvent('download')
    await page.click('#export-' + format + '-btn')
    expect(await (await download).failure()).toBeNull()
  }
})
