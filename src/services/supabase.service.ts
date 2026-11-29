import { createClient, type SupabaseClient } from '@supabase/supabase-js';

import type { PackagePriority, PackageStatus, WarehousePackage } from '../models/package.model';

export type WarehousePackageRow = {
  id: string;
  tracking_code: string;
  destination_hub: string;
  weight_kg: number;
  priority: PackagePriority;
  status: PackageStatus;
  timestamp: string;
};

export type WarehousePackagesDatabase = {
  public: {
    Tables: {
      warehouse_packages: {
        Row: WarehousePackageRow;
        Insert: Omit<WarehousePackageRow, 'timestamp'> & { timestamp?: string };
        Update: Partial<WarehousePackageRow>;
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};

export interface SupabaseConfig {
  readonly url: string;
  readonly anonKey: string;
}

export interface PackageRepository {
  readonly isConfigured: boolean;
  fetchPackages: () => Promise<readonly WarehousePackage[] | null>;
  updatePackageStatus: (id: string, status: PackageStatus) => Promise<boolean>;
}

export function isValidSupabaseConfig(url: string, anonKey: string): boolean {
  const trimmedUrl = url.trim();
  const trimmedKey = anonKey.trim();

  if (
    trimmedUrl.length === 0 ||
    trimmedKey.length === 0 ||
    trimmedUrl.includes('your-project-ref') ||
    trimmedKey.includes('your-public-anon-key')
  ) {
    return false;
  }

  try {
    const parsedUrl = new URL(trimmedUrl);
    return parsedUrl.protocol === 'https:' || parsedUrl.protocol === 'http:';
  } catch {
    return false;
  }
}

export function mapRowToWarehousePackage(row: WarehousePackageRow): WarehousePackage {
  return {
    id: row.id,
    trackingCode: row.tracking_code,
    destinationHub: row.destination_hub,
    weightKg: Number(row.weight_kg),
    priority: row.priority,
    status: row.status,
    timestamp: new Date(row.timestamp),
  };
}

export function getSupabaseConfigFromEnv(): SupabaseConfig {
  return {
    url: (import.meta.env.VITE_SUPABASE_URL ?? '').trim(),
    anonKey: (import.meta.env.VITE_SUPABASE_ANON_KEY ?? '').trim(),
  };
}

export function createSupabasePackageService(config: SupabaseConfig = getSupabaseConfigFromEnv()): PackageRepository {
  const client: SupabaseClient<WarehousePackagesDatabase> | null = isValidSupabaseConfig(config.url, config.anonKey)
    ? createClient<WarehousePackagesDatabase>(config.url.trim(), config.anonKey.trim(), {
        auth: {
          persistSession: false,
          autoRefreshToken: false,
        },
      })
    : null;

  return {
    isConfigured: client !== null,
    async fetchPackages(): Promise<readonly WarehousePackage[] | null> {
      if (!client) {
        return null;
      }

      const { data, error } = await client
        .from('warehouse_packages')
        .select('id, tracking_code, destination_hub, weight_kg, priority, status, timestamp')
        .order('timestamp', { ascending: true });

      if (error) {
        throw new Error(error.message);
      }

      return data.map(mapRowToWarehousePackage);
    },
    async updatePackageStatus(id: string, status: PackageStatus): Promise<boolean> {
      if (!client) {
        return false;
      }

      const { error } = await client.from('warehouse_packages').update({ status }).eq('id', id);

      if (error) {
        throw new Error(error.message);
      }

      return true;
    },
  };
}

export const supabasePackageService: PackageRepository = createSupabasePackageService();
