import { expect, test } from '@playwright/test';

test.describe('Ahmad Zaini Terminal Portfolio E2E', () => {
  test('renders immediate initial terminal output and supports Bash/PowerShell commands & screenshot viewer', async ({
    page,
  }) => {
    await page.goto('/');

    // Immediate initial output without artificial delay
    await expect(page.locator('.xterm')).toBeVisible();
    await expect(page.locator('.xterm-rows')).toContainText('Ahmad Zaini');
    await expect(page.locator('.xterm-rows')).toContainText("Type 'help' to get started.");
    await expect(page.locator('.xterm-rows')).toContainText('zain@portfolio:~$');

    // Type bash command sequence
    const input = page.locator('.xterm-helper-textarea').first();
    await input.focus();
    await page.keyboard.type('projects');
    await page.keyboard.press('Enter');
    await expect(page.locator('.xterm-rows')).toContainText('showroom-os');
    await expect(page.locator('.xterm-rows')).toContainText('hunirasa-erp');
    await expect(page.locator('.xterm-rows')).toContainText('cloom');

    // Open sanitized screenshot via command
    await page.keyboard.type('open projects/showroom-os/erp/screenshots/erp.webp');
    await page.keyboard.press('Enter');
    const viewer = page.getByTestId('screenshot-viewer');
    await expect(viewer).toBeVisible();
    await expect(viewer).toContainText('Kemudi ERP');

    // Navigate with ArrowRight and close with Escape -> focus returns to terminal
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('Escape');
    await expect(viewer).toBeHidden();

    // Switch shell to PowerShell via dropdown
    await page.getByLabel('Select shell environment').selectOption('powershell');
    await expect(page.locator('.xterm-rows')).toContainText('PS C:\\Users\\Zain>');

    // Run PowerShell cmdlet
    await input.focus();
    await page.keyboard.type('Get-Location');
    await page.keyboard.press('Enter');
    await expect(page.locator('.xterm-rows')).toContainText('C:\\Users\\Zain');
  });

  test('supports tabs, theme switching, accessible plain-text view, and session persistence', async ({
    page,
  }) => {
    await page.goto('/');

    // Create new tab
    await page.getByRole('button', { name: 'New terminal tab' }).click();
    await expect(page.getByRole('tab')).toHaveCount(2);

    // Open Settings and switch theme
    await page.getByRole('button', { name: 'Settings' }).click();
    await page.getByLabel('Theme').selectOption('tokyo-night');
    await page.getByRole('button', { name: 'Done' }).click();

    // Reload and verify session persistence
    await page.reload();
    await expect(page.getByRole('tab')).toHaveCount(2);

    // Toggle accessible plain-text view
    await page.getByRole('button', { name: 'Plain Text' }).click();
    await expect(page.getByRole('dialog', { name: 'Accessible plain-text portfolio view' })).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog', { name: 'Accessible plain-text portfolio view' })).toBeHidden();
  });
});
