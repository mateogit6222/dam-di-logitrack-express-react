import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { PackageCard } from '../components/PackageCard';
import type { WarehousePackage } from '../models/package.model';
import {
  INITIAL_PACKAGES,
  updatePackageStatusImmutable,
} from '../services/package.service';

import HomePage from './HomePage';

describe('package.service immutability', () => {
  it('returns a new array and updates only the target package without mutating original data', () => {
    const firstPkg = INITIAL_PACKAGES[0];
    expect(firstPkg).toBeDefined();
    if (!firstPkg) {
      return;
    }

    const updated = updatePackageStatusImmutable(
      INITIAL_PACKAGES,
      firstPkg.id,
      'INSPECTED',
    );

    expect(updated).not.toBe(INITIAL_PACKAGES);
    expect(firstPkg.status).toBe('IN_TRANSIT');
    expect(updated[0]?.status).toBe('INSPECTED');
    expect(updated[1]).toBe(INITIAL_PACKAGES[1]);
  });
});

describe('PackageCard presentational contract', () => {
  it('emits onStatusChange with id and newStatus and disables the active state button', () => {
    const sample: WarehousePackage = {
      id: 'test-uuid-1',
      trackingCode: 'LTK-9999-ES',
      destinationHub: 'Madrid-Barajas Hub',
      weightKg: 10.5,
      priority: 'CRITICAL',
      status: 'INSPECTED',
      timestamp: new Date('2026-11-20T09:00:00Z'),
    };
    const onStatusChange = vi.fn();

    render(
      <PackageCard packageData={sample} onStatusChange={onStatusChange} />,
    );

    const inspectBtn = screen.getByLabelText(
      'Marcar paquete LTK-9999-ES como inspeccionado',
    ) as HTMLIonButtonElement;
    const rejectBtn = screen.getByLabelText(
      'Marcar paquete LTK-9999-ES como rechazado',
    ) as HTMLIonButtonElement;

    expect(inspectBtn.disabled).toBe(true);
    expect(rejectBtn.disabled).toBe(false);

    fireEvent.click(rejectBtn);
    expect(onStatusChange).toHaveBeenCalledTimes(1);
    expect(onStatusChange).toHaveBeenCalledWith({
      id: 'test-uuid-1',
      newStatus: 'REJECTED',
    });
  });
});

describe('HomePage Parent-Child reactive flow', () => {
  it('renders initial packages and updates package status via PackageCard actions', () => {
    render(<HomePage />);

    expect(screen.getByText('LogiTrack Express')).toBeInTheDocument();
    expect(screen.getByText('LTK-4821-ES')).toBeInTheDocument();

    const inspectFirstBtn = screen.getByLabelText(
      'Marcar paquete LTK-4821-ES como inspeccionado',
    ) as HTMLIonButtonElement;
    expect(inspectFirstBtn.disabled).toBe(false);

    fireEvent.click(inspectFirstBtn);

    expect(inspectFirstBtn.disabled).toBe(true);
  });
});
