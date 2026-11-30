import type { PackageStatus, PriorityFilter, WarehousePackage } from '../models/package.model';

export const INITIAL_PACKAGES: readonly WarehousePackage[] = [
  {
    id: '550e8400-e29b-41d4-a716-446655440001',
    trackingCode: 'LTK-1042-ES',
    destinationHub: 'MAD-HUB-01',
    weightKg: 14.5,
    priority: 'CRITICAL',
    status: 'IN_TRANSIT',
    timestamp: new Date('2026-11-22T08:15:00Z'),
  },
  {
    id: '550e8400-e29b-41d4-a716-446655440002',
    trackingCode: 'LTK-1089-ES',
    destinationHub: 'BCN-HUB-02',
    weightKg: 4.2,
    priority: 'STANDARD',
    status: 'INSPECTED',
    timestamp: new Date('2026-11-22T08:40:00Z'),
  },
  {
    id: '550e8400-e29b-41d4-a716-446655440003',
    trackingCode: 'LTK-1104-ES',
    destinationHub: 'VLC-HUB-01',
    weightKg: 28.0,
    priority: 'LOW',
    status: 'REJECTED',
    timestamp: new Date('2026-11-22T09:05:00Z'),
  },
];

export function cloneInitialPackages(): readonly WarehousePackage[] {
  return INITIAL_PACKAGES.map((pkg) => ({
    ...pkg,
    timestamp: new Date(pkg.timestamp.getTime()),
  }));
}

export function updatePackageStatusImmutable(
  packages: readonly WarehousePackage[],
  id: string,
  newStatus: PackageStatus,
): readonly WarehousePackage[] {
  return packages.map((pkg) => (pkg.id === id ? { ...pkg, status: newStatus, timestamp: new Date() } : pkg));
}

export function filterPackages(
  packages: readonly WarehousePackage[],
  query: string,
  priority: PriorityFilter,
): readonly WarehousePackage[] {
  const normalizedQuery = query.trim().toUpperCase();

  return packages.filter((pkg) => {
    const matchesPriority = priority === 'ALL' || pkg.priority === priority;
    const matchesQuery =
      normalizedQuery.length === 0 ||
      pkg.trackingCode.toUpperCase().includes(normalizedQuery) ||
      pkg.destinationHub.toUpperCase().includes(normalizedQuery);

    return matchesPriority && matchesQuery;
  });
}
