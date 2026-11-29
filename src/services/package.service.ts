import type { PackageStatus, PriorityFilter, WarehousePackage } from '../models/package.model';

export const INITIAL_PACKAGES: readonly WarehousePackage[] = [
  {
    id: '550e8400-e29b-41d4-a716-446655440001',
    trackingCode: 'LTK-4821-ES',
    destinationHub: 'Madrid-Barajas Hub',
    weightKg: 14.8,
    priority: 'CRITICAL',
    status: 'IN_TRANSIT',
    timestamp: new Date('2026-11-20T08:12:30Z'),
  },
  {
    id: '550e8400-e29b-41d4-a716-446655440002',
    trackingCode: 'LTK-9034-ES',
    destinationHub: 'Zaragoza Logística',
    weightKg: 6.2,
    priority: 'CRITICAL',
    status: 'IN_TRANSIT',
    timestamp: new Date('2026-11-20T08:19:45Z'),
  },
  {
    id: '550e8400-e29b-41d4-a716-446655440003',
    trackingCode: 'LTK-2175-ES',
    destinationHub: 'Barcelona Zona Franca',
    weightKg: 22.5,
    priority: 'STANDARD',
    status: 'INSPECTED',
    timestamp: new Date('2026-11-20T08:25:10Z'),
  },
  {
    id: '550e8400-e29b-41d4-a716-446655440004',
    trackingCode: 'LTK-6540-ES',
    destinationHub: 'Valencia Puerto Norte',
    weightKg: 9.4,
    priority: 'STANDARD',
    status: 'IN_TRANSIT',
    timestamp: new Date('2026-11-20T08:31:05Z'),
  },
  {
    id: '550e8400-e29b-41d4-a716-446655440005',
    trackingCode: 'LTK-1189-ES',
    destinationHub: 'Bilbao Terminal Sur',
    weightKg: 31.0,
    priority: 'CRITICAL',
    status: 'REJECTED',
    timestamp: new Date('2026-11-20T08:37:52Z'),
  },
  {
    id: '550e8400-e29b-41d4-a716-446655440006',
    trackingCode: 'LTK-7712-ES',
    destinationHub: 'Sevilla Centro Aéreo',
    weightKg: 3.7,
    priority: 'LOW',
    status: 'IN_TRANSIT',
    timestamp: new Date('2026-11-20T08:44:18Z'),
  },
  {
    id: '550e8400-e29b-41d4-a716-446655440007',
    trackingCode: 'LTK-3498-ES',
    destinationHub: 'Málaga Costa Hub',
    weightKg: 11.6,
    priority: 'STANDARD',
    status: 'INSPECTED',
    timestamp: new Date('2026-11-20T08:50:40Z'),
  },
  {
    id: '550e8400-e29b-41d4-a716-446655440008',
    trackingCode: 'LTK-8203-ES',
    destinationHub: 'Vigo Atlántico',
    weightKg: 4.9,
    priority: 'LOW',
    status: 'IN_TRANSIT',
    timestamp: new Date('2026-11-20T08:56:15Z'),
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
