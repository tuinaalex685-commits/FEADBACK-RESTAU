import { test, expect } from '@playwright/test'

test.describe('Socle technique', () => {
  test('l’adresse courte ouvre le restaurant de démo, en français, sans erreur console', async ({ page }) => {
    const errors: string[] = []
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(msg.text())
    })
    page.on('pageerror', (err) => errors.push(err.message))

    await page.goto('/')

    await expect(page).toHaveURL(/\/r\/le-verger-de-koulouba$/)
    await expect(page.locator('html')).toHaveAttribute('lang', 'fr')
    await expect(page.getByRole('heading', { level: 1, name: 'Le Verger de Koulouba' })).toBeVisible()
    expect(errors).toEqual([])
  })
})
