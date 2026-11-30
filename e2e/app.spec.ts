import { expect, test } from '@playwright/test';

test('displays LogiTrack Express conveyor queue and updates package status', async ({ page }) => {
  await page.goto('/');

  await expect(page.getByRole('heading', { name: 'LogiTrack Express' })).toBeVisible();
  await expect(page.getByText('LTK-4821-ES')).toBeVisible();

  const inspectButton = page.getByLabel('Marcar paquete LTK-4821-ES como inspeccionado');
  await expect(inspectButton).toBeEnabled();
  await inspectButton.click();
  await expect(inspectButton).toBeDisabled();
});
