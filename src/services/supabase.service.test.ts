import { describe, expect, it } from 'vitest';

import {
  createSupabasePackageService,
  isValidSupabaseConfig,
  mapRowToWarehousePackage,
  type WarehousePackageRow,
} from './supabase.service';

describe('supabase.service', () => {
  it('validates Supabase URL and anon key strictly', () => {
    expect(isValidSupabaseConfig('', '')).toBe(false);
    expect(isValidSupabaseConfig('https://your-project-ref.supabase.co', 'your-public-anon-key')).toBe(false);
    expect(isValidSupabaseConfig('ftp://invalid.supabase.co', 'public-anon-key')).toBe(false);
    expect(
      isValidSupabaseConfig('https://sasojtszldxkmwftejhc.supabase.co', 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.example'),
    ).toBe(true);
  });

  it('maps PostgreSQL snake_case rows to strict WarehousePackage objects', () => {
    const row: WarehousePackageRow = {
      id: '550e8400-e29b-41d4-a716-446655440001',
      tracking_code: 'LTK-1042-ES',
      destination_hub: 'MAD-HUB-01',
      weight_kg: 14.5,
      priority: 'CRITICAL',
      status: 'IN_TRANSIT',
      timestamp: '2026-11-22T08:15:00Z',
    };

    const mapped = mapRowToWarehousePackage(row);

    expect(mapped).toEqual({
      id: '550e8400-e29b-41d4-a716-446655440001',
      trackingCode: 'LTK-1042-ES',
      destinationHub: 'MAD-HUB-01',
      weightKg: 14.5,
      priority: 'CRITICAL',
      status: 'IN_TRANSIT',
      timestamp: new Date('2026-11-22T08:15:00Z'),
    });
  });

  it('returns null/false safely when Supabase credentials are absent', async () => {
    const repository = createSupabasePackageService({ url: '', anonKey: '' });

    expect(repository.isConfigured).toBe(false);
    await expect(repository.fetchPackages()).resolves.toBeNull();
    await expect(repository.updatePackageStatus('550e8400-e29b-41d4-a716-446655440001', 'INSPECTED')).resolves.toBe(
      false,
    );
  });
});
