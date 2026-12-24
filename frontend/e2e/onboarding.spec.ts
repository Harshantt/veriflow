import { expect, test } from '@playwright/test'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const dir = path.dirname(fileURLToPath(import.meta.url))
const sample = path.join(dir, 'fixtures', 'sample.jpg')

async function signIn(page: import('@playwright/test').Page) {
  const email = `asha.${Date.now()}@example.com`
  await page.goto('/login')
  await page.getByRole('button', { name: 'Create account' }).click()
  await page.getByLabel('Email').fill(email)
  await page.getByLabel('Password').fill('correct-horse')
  await page.getByRole('button', { name: 'Create account' }).click()
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Individual verification')
}

test('redirects a signed-out visitor to sign in', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Sign in')
})

test('completes KYC and stores the application', async ({ page }) => {
  await signIn(page)

  await page.getByLabel('Full legal name').fill('Asha Rao')
  await page.getByLabel('Email').fill('asha.rao@example.com')
  await page.getByLabel('Mobile number').fill('9876543210')
  await page.getByLabel('Nationality').fill('Ind')
  await page.getByRole('option', { name: 'India' }).click()
  await page.getByLabel('ID document type').selectOption('passport')
  await page.locator('[data-testid="file-document"]').setInputFiles(sample)
  await page.getByLabel('Residential address').fill('12 Sample Street, Bengaluru')
  await page.getByRole('button', { name: 'Continue' }).click()

  await page.getByTestId('tab-selfie').click()
  await page.locator('[data-testid="file-selfie"]').setInputFiles(sample)
  await page.getByRole('button', { name: 'Continue' }).click()

  await page.getByLabel('Network').selectOption('fail_once')
  await page.getByRole('button', { name: 'Submit' }).click()
  await expect(page.getByText(/first attempt failed on purpose/)).toBeVisible({ timeout: 15_000 })
  await page.getByRole('button', { name: 'Retry' }).click()
  await expect(page.getByText(/Accepted/)).toBeVisible({ timeout: 15_000 })
  await expect(page.getByText(/VF-/)).toBeVisible()

  await page.getByRole('button', { name: 'Applications' }).click()
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Your applications')
  await expect(page.getByText('Asha Rao')).toBeVisible()
})

test('loads KYB embed URL in Hindi', async ({ page }) => {
  await signIn(page)
  await page.goto('/?embed=true&flow=kyb&theme=emerald&lang=hi')
  await expect(page.getByTestId('embed-banner')).toBeVisible()
  await expect(page.getByTestId('embed-banner')).toContainText('Emerald')
  await expect(page.getByRole('heading', { level: 1 })).toContainText('व्यवसाय')
})
