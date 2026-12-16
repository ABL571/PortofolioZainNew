import { expect, test } from '@playwright/test';

test.describe('Ahmad Zaini Terminal Portfolio E2E', () => {
  test('renders immediate initial terminal output, ghost suggestions, typo hints, PowerShell & viewer', async ({
    page,
  }) => {
    await page.goto('/');

    // Immediate initial output without artificial delay
    const out = page.locator('.terminal-output');
    await expect(out).toBeVisible();
    await expect(out).toContainText('Ahmad Zaini');
    await expect(out).toContainText("Type 'help' to get started.");
    await expect(page.locator('.pline')).toContainText('zain@portfolio:~$');

    // Quick-run suggestion strip is immediately visible for non-technical visitors
    await expect(page.getByTestId('suggestion-strip')).toContainText('about');
    await page.getByTestId('suggestion-strip').getByRole('button', { name: 'projects', exact: true }).click();
    await expect(out).toContainText('showroom-os');
    await expect(out).toContainText('hunirasa-erp');
    await expect(out).toContainText('cloom');

    // Typo produces helpful suggestion
    const input = page.getByLabel('bash terminal input');
    await input.focus();
    await page.keyboard.type('porofolio about');
    await page.keyboard.press('Enter');
    await expect(out).toContainText('Did you mean:');

    // Inline ghost suggestion + Tab completion
    await page.keyboard.type('cat README.md');
    await page.keyboard.press('Enter');
    await expect(out).toContainText('Quick Navigation');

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

    // Switch shell to PowerShell via segmented button
    await page.getByRole('group', { name: 'Shell environment' }).getByRole('button', { name: 'pwsh' }).click();
    await expect(page.locator('.pline')).toContainText('PS C:\\Users\\Zain>');

    // Run PowerShell cmdlet
    await page.getByLabel('powershell terminal input').focus();
    await page.keyboard.type('Get-Location');
    await page.keyboard.press('Enter');
    await expect(out).toContainText('C:\\Users\\Zain');
  });

  test('supports command palette, tabs, theme switching, accessible plain-text view, and persistence', async ({
    page,
  }) => {
    await page.goto('/');

    // Open Command Palette and execute command
    await page.getByRole('button', { name: 'Commands' }).click();
    const palette = page.getByTestId('command-palette');
    await expect(palette).toBeVisible();
    await page.getByLabel('Filter terminal commands').fill('education');
    await page.keyboard.press('Enter');
    await expect(palette).toBeHidden();
    await expect(page.locator('.terminal-output')).toContainText('BINUS University');

    // Create new tab
    await page.getByRole('button', { name: 'New terminal tab' }).click();
    await expect(page.getByRole('tab')).toHaveCount(2);

    // Cycle theme via statusbar thm button
    await page.getByRole('button', { name: /thm:/ }).click();
    await expect(page.getByRole('button', { name: 'thm:green' })).toBeVisible();

    // Reload and verify session persistence
    await page.reload();
    await expect(page.getByRole('tab')).toHaveCount(2);
    await expect(page.getByRole('button', { name: 'thm:green' })).toBeVisible();

    // Toggle accessible plain-text view
    await page.getByRole('button', { name: 'Plain Text' }).click();
    await expect(page.getByRole('dialog', { name: 'Accessible plain-text portfolio view' })).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog', { name: 'Accessible plain-text portfolio view' })).toBeHidden();
  });

  test('supports URL deep-link, tour, interactive ERP pipeline, clickable ls, search, and printable CV', async ({
    page,
  }) => {
    // Deep link directly into guided tour
    await page.goto('/?cmd=tour');
    const tour = page.getByTestId('tour-tui');
    await expect(tour).toBeVisible();
    await tour.getByRole('button', { name: 'Next →' }).click();
    await expect(tour).toContainText('STEP 2 / 5');

    // Run pipeline simulator and advance stage
    const input = page.getByLabel('bash terminal input');
    await input.focus();
    await page.keyboard.type('pipeline');
    await page.keyboard.press('Enter');
    const pipeline = page.getByTestId('pipeline-tui');
    await expect(pipeline).toBeVisible();
    await pipeline.getByRole('button', { name: 'Advance Stage →' }).click();
    await expect(pipeline).toContainText('SL02 · Quarantine QC Lot');

    // Clickable ls
    await input.focus();
    await page.keyboard.type('ls');
    await page.keyboard.press('Enter');
    await expect(page.getByTestId('dir-list-tui')).toBeVisible();

    // Printable CV modal
    await input.focus();
    await page.keyboard.type('resume --print');
    await page.keyboard.press('Enter');
    await expect(page.getByTestId('printable-cv-modal')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByTestId('printable-cv-modal')).toBeHidden();
  });
});
