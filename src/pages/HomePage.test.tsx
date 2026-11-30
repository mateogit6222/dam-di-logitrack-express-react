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
    const byTracking = filterPackages(INITIAL_PACKAGES, 'ltk-4821', 'ALL');
    expect(byTracking).toHaveLength(1);
    expect(byTracking[0]?.trackingCode).toBe('LTK-4821-ES');

    const byHubAndPriority = filterPackages(INITIAL_PACKAGES, 'zaragoza', 'CRITICAL');
    expect(byHubAndPriority).toHaveLength(1);
    expect(byHubAndPriority[0]?.trackingCode).toBe('LTK-9034-ES');

    const noMatches = filterPackages(INITIAL_PACKAGES, 'UNKNOWN-999', 'LOW');
    expect(noMatches).toHaveLength(0);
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

    render(<PackageCard packageData={sample} onStatusChange={onStatusChange} />);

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
  it('renders initial packages, filters to empty state, and updates package status', () => {
    vi.useFakeTimers();
    render(<HomePage />);

    expect(screen.getByText('LogiTrack Express')).toBeInTheDocument();
    expect(screen.getByText('LTK-4821-ES')).toBeInTheDocument();
    expect(screen.getByText('Modo local')).toBeInTheDocument();

    const inspectFirstBtn = screen.getByLabelText(
      'Marcar paquete LTK-4821-ES como inspeccionado',
    ) as HTMLIonButtonElement;
    expect(inspectFirstBtn.disabled).toBe(false);

    fireEvent.click(inspectFirstBtn);
    expect(inspectFirstBtn.disabled).toBe(true);

    const searchbar = screen.getByLabelText('Buscar paquete por código de seguimiento o centro de destino');
    fireEvent(searchbar, new CustomEvent('ionInput', { detail: { value: 'NO-EXISTE-999' } }));

    act(() => {
      vi.advanceTimersByTime(300);
    });

    expect(screen.getByText('No se encontraron paquetes con los filtros actuales')).toBeInTheDocument();

    const resetFiltersBtn = screen.getByLabelText('Restablecer filtros de búsqueda y prioridad');
    fireEvent.click(resetFiltersBtn);

    act(() => {
      vi.advanceTimersByTime(300);
    });

    expect(screen.getByText('LTK-4821-ES')).toBeInTheDocument();
    vi.useRealTimers();
  });
});
