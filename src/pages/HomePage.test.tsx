import { act, fireEvent, render, renderHook, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { PackageCard } from '../components/PackageCard';
import { usePackages } from '../hooks/usePackages';
import type { WarehousePackage } from '../models/package.model';
import { filterPackages, INITIAL_PACKAGES, updatePackageStatusImmutable } from '../services/package.service';
import type { PackageRepository } from '../services/supabase.service';

import HomePage from './HomePage';

describe('package.service pure operations', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('returns a new array and updates only the target package without mutating original data', () => {
    const firstPkg = INITIAL_PACKAGES[0];
    expect(firstPkg).toBeDefined();
    if (!firstPkg) {
      return;
    }

    const updated = updatePackageStatusImmutable(INITIAL_PACKAGES, firstPkg.id, 'INSPECTED');

    expect(updated).not.toBe(INITIAL_PACKAGES);
    expect(firstPkg.status).toBe('IN_TRANSIT');
    expect(updated[0]?.status).toBe('INSPECTED');
    expect(updated[1]).toBe(INITIAL_PACKAGES[1]);
  });

  it('filters packages by tracking code, destination hub and priority', () => {
    const byTracking = filterPackages(INITIAL_PACKAGES, 'ltk-1042', 'ALL');
    expect(byTracking).toHaveLength(1);
    expect(byTracking[0]?.trackingCode).toBe('LTK-1042-ES');

    const byHubAndPriority = filterPackages(INITIAL_PACKAGES, 'bcn-hub', 'STANDARD');
    expect(byHubAndPriority).toHaveLength(1);
    expect(byHubAndPriority[0]?.trackingCode).toBe('LTK-1089-ES');

    const noMatches = filterPackages(INITIAL_PACKAGES, 'UNKNOWN-999', 'LOW');
    expect(noMatches).toHaveLength(0);
  });
});

describe('PackageCard presentational contract', () => {
  it('renders compact row and emits onStatusChange with id and newStatus', () => {
    const sample: WarehousePackage = {
      id: 'test-uuid-1',
      trackingCode: 'LTK-9999-ES',
      destinationHub: 'MAD-HUB-01',
      weightKg: 10.5,
      priority: 'CRITICAL',
      status: 'INSPECTED',
      timestamp: new Date('2026-11-22T09:00:00Z'),
    };
    const onStatusChange = vi.fn();

    render(<PackageCard packageData={sample} onStatusChange={onStatusChange} />);

    expect(screen.getByText('LTK-9999-ES · MAD-HUB-01')).toBeInTheDocument();
    expect(screen.getByText('Peso: 10.5 kg')).toBeInTheDocument();

    const inspectBtn = screen.getByLabelText('Marcar paquete LTK-9999-ES como inspeccionado') as HTMLIonButtonElement;
    const rejectBtn = screen.getByLabelText('Marcar paquete LTK-9999-ES como rechazado') as HTMLIonButtonElement;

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

describe('usePackages Supabase integration and memory fallback', () => {
  it('loads remote packages from Supabase repository when configured', async () => {
    const remotePackage: WarehousePackage = {
      id: '550e8400-e29b-41d4-a716-446655440099',
      trackingCode: 'LTK-5555-ES',
      destinationHub: 'MAD-HUB-CLOUD',
      weightKg: 18.2,
      priority: 'CRITICAL',
      status: 'IN_TRANSIT',
      timestamp: new Date('2026-11-22T10:00:00Z'),
    };

    const mockRepository: PackageRepository = {
      isConfigured: true,
      fetchPackages: vi.fn().mockResolvedValue([remotePackage]),
      updatePackageStatus: vi.fn().mockResolvedValue(true),
    };

    const { result } = renderHook(() => usePackages(mockRepository));

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(result.current.dataSource).toBe('supabase');
    expect(result.current.errorMessage).toBeNull();
    expect(result.current.packages).toHaveLength(1);
    expect(result.current.packages[0]?.trackingCode).toBe('LTK-5555-ES');

    act(() => {
      result.current.updatePackageStatus(remotePackage.id, 'INSPECTED');
    });

    await waitFor(() => {
      expect(mockRepository.updatePackageStatus).toHaveBeenCalledWith(remotePackage.id, 'INSPECTED');
    });
    expect(result.current.packages[0]?.status).toBe('INSPECTED');
  });

  it('falls back gracefully to memory data when Supabase network fails', async () => {
    const mockRepository: PackageRepository = {
      isConfigured: true,
      fetchPackages: vi.fn().mockRejectedValue(new Error('Network offline')),
      updatePackageStatus: vi.fn().mockRejectedValue(new Error('Network offline')),
    };

    const { result } = renderHook(() => usePackages(mockRepository));

    await waitFor(() => {
      expect(result.current.isLoading).toBe(false);
    });

    expect(result.current.dataSource).toBe('memory');
    expect(result.current.errorMessage).toContain('No se pudo conectar');
    expect(result.current.packages).toHaveLength(INITIAL_PACKAGES.length);

    const firstId = INITIAL_PACKAGES[0]?.id;
    expect(firstId).toBeDefined();
    if (!firstId) {
      return;
    }

    act(() => {
      result.current.updatePackageStatus(firstId, 'REJECTED');
    });

    await waitFor(() => {
      expect(result.current.errorMessage).toContain('cambio guardado solo en memoria local');
    });
    expect(result.current.packages[0]?.status).toBe('REJECTED');
  });

  it('cancels pending async state updates safely when unmounted', () => {
    let resolveFetch: ((value: readonly WarehousePackage[]) => void) | null = null;
    const pendingFetch = new Promise<readonly WarehousePackage[]>((resolve) => {
      resolveFetch = resolve;
    });

    const mockRepository: PackageRepository = {
      isConfigured: true,
      fetchPackages: vi.fn(() => pendingFetch),
      updatePackageStatus: vi.fn().mockResolvedValue(true),
    };

    const { unmount } = renderHook(() => usePackages(mockRepository));
    unmount();

    act(() => {
      resolveFetch?.([]);
    });

    expect(mockRepository.fetchPackages).toHaveBeenCalledTimes(1);
  });
});

describe('HomePage Parent-Child reactive flow', () => {
  it('renders Angular-aligned conveyor layout, filters by search and priority, and updates status', () => {
    vi.useFakeTimers();
    render(<HomePage />);

    expect(screen.getByText('LogiTrack Express · Cinta')).toBeInTheDocument();
    expect(screen.getByText('LTK-1042-ES · MAD-HUB-01')).toBeInTheDocument();
    expect(screen.getByText('Peso: 14.5 kg')).toBeInTheDocument();
    expect(screen.queryByText('Modo local')).not.toBeInTheDocument();

    const inspectFirstBtn = screen.getByLabelText(
      'Marcar paquete LTK-1042-ES como inspeccionado',
    ) as HTMLIonButtonElement;
    expect(inspectFirstBtn.disabled).toBe(false);

    fireEvent.click(inspectFirstBtn);
    expect(inspectFirstBtn.disabled).toBe(true);

    const prioritySelect = screen.getByLabelText('Filtrar paquetes por prioridad');
    fireEvent(prioritySelect, new CustomEvent('ionChange', { detail: { value: 'STANDARD' } }));
    expect(screen.queryByText('LTK-1042-ES · MAD-HUB-01')).not.toBeInTheDocument();
    expect(screen.getByText('LTK-1089-ES · BCN-HUB-02')).toBeInTheDocument();

    const searchbar = screen.getByLabelText('Buscar paquete por código de seguimiento o centro de destino');
    fireEvent(searchbar, new CustomEvent('ionInput', { detail: { value: 'NO-EXISTE-999' } }));

    act(() => {
      vi.advanceTimersByTime(250);
    });

    expect(screen.getByText('No hay paquetes que coincidan con el filtro actual.')).toBeInTheDocument();

    fireEvent(searchbar, new CustomEvent('ionClear'));
    fireEvent(prioritySelect, new CustomEvent('ionChange', { detail: { value: 'ALL' } }));

    act(() => {
      vi.advanceTimersByTime(250);
    });

    expect(screen.getByText('LTK-1042-ES · MAD-HUB-01')).toBeInTheDocument();
    vi.useRealTimers();
  });
});
