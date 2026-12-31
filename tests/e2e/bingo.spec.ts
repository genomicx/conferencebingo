import { test, expect } from '@playwright/test'

test.describe('Conference Bingo e2e — card generation and interaction', () => {
  test('loads the page with mode tabs and generate controls', async ({ page }) => {
    await page.goto('/')

    // Mode tabs should be visible
    await expect(page.getByRole('button', { name: /^conference$/i })).toBeVisible()
    await expect(page.getByRole('button', { name: /^numbers$/i })).toBeVisible()

    // Generate and Random buttons
    await expect(page.getByRole('button', { name: /^apply$/i })).toBeVisible()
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
