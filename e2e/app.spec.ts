import { expect, test } from '@playwright/test';

test('displays LogiTrack Express conveyor queue and updates package status', async ({ page }) => {
  await page.goto('/');

  await expect(page.getByRole('heading', { name: 'LogiTrack Express · Cinta' })).toBeVisible();
  await expect(page.getByText('LTK-1042-ES · MAD-HUB-01')).toBeVisible();

  const inspectButton = page.getByLabel('Marcar paquete LTK-1042-ES como inspeccionado');
  await expect(inspectButton).toBeEnabled();
  await inspectButton.click();
  await expect(inspectButton).toBeDisabled();
});
