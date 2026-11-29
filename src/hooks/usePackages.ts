import { useCallback, useEffect, useRef, useState } from 'react';

import type { PackageDataSource, PackageStatus, WarehousePackage } from '../models/package.model';
import { cloneInitialPackages, updatePackageStatusImmutable } from '../services/package.service';
import { type PackageRepository, supabasePackageService } from '../services/supabase.service';

export interface UsePackagesResult {
  readonly packages: readonly WarehousePackage[];
  readonly isLoading: boolean;
  readonly errorMessage: string | null;
  readonly dataSource: PackageDataSource;
  readonly isSupabaseConfigured: boolean;
  readonly updatePackageStatus: (id: string, newStatus: PackageStatus) => void;
  readonly reloadPackages: () => Promise<void>;
  readonly resetPackages: () => void;
}

const LOAD_FALLBACK_ERROR = 'No se pudo conectar con Supabase. Mostrando datos locales de respaldo.';
const PERSIST_FALLBACK_ERROR = 'Sin conexión con Supabase: cambio guardado solo en memoria local.';

export function usePackages(repository: PackageRepository = supabasePackageService): UsePackagesResult {
  const [packages, setPackages] = useState<readonly WarehousePackage[]>(() => cloneInitialPackages());
  const [isLoading, setIsLoading] = useState<boolean>(() => repository.isConfigured);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [dataSource, setDataSource] = useState<PackageDataSource>('memory');
  const isMountedRef = useRef<boolean>(true);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    if (!repository.isConfigured) {
      return;
    }

    let isCancelled = false;

    const loadFromSupabase = async (): Promise<void> => {
      try {
        const remotePackages = await repository.fetchPackages();
        if (isCancelled || !isMountedRef.current) {
          return;
        }
        if (remotePackages !== null) {
          setPackages(remotePackages);
          setDataSource('supabase');
          setErrorMessage(null);
        }
      } catch {
        if (isCancelled || !isMountedRef.current) {
          return;
        }
        setDataSource('memory');
        setErrorMessage(LOAD_FALLBACK_ERROR);
      } finally {
        if (!isCancelled && isMountedRef.current) {
          setIsLoading(false);
        }
      }
    };

    void loadFromSupabase();

    return () => {
      isCancelled = true;
    };
  }, [repository]);

  const reloadPackages = useCallback(async (): Promise<void> => {
    if (!repository.isConfigured) {
      setPackages(cloneInitialPackages());
      setDataSource('memory');
      setErrorMessage(null);
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setErrorMessage(null);

    try {
      const remotePackages = await repository.fetchPackages();
      if (!isMountedRef.current) {
        return;
      }
      if (remotePackages !== null) {
        setPackages(remotePackages);
        setDataSource('supabase');
      }
    } catch {
      if (!isMountedRef.current) {
        return;
      }
      setDataSource('memory');
      setErrorMessage(LOAD_FALLBACK_ERROR);
    } finally {
      if (isMountedRef.current) {
        setIsLoading(false);
      }
    }
  }, [repository]);

  const updatePackageStatus = useCallback(
    (id: string, newStatus: PackageStatus): void => {
      setPackages((currentPackages) => updatePackageStatusImmutable(currentPackages, id, newStatus));

      if (!repository.isConfigured) {
        return;
      }

      const persistStatus = async (): Promise<void> => {
        try {
          const updated = await repository.updatePackageStatus(id, newStatus);
          if (!isMountedRef.current) {
            return;
          }
          if (updated) {
            setDataSource('supabase');
            setErrorMessage(null);
          }
        } catch {
          if (!isMountedRef.current) {
            return;
          }
          setDataSource('memory');
          setErrorMessage(PERSIST_FALLBACK_ERROR);
        }
      };

      void persistStatus();
    },
    [repository],
  );

  const resetPackages = useCallback((): void => {
    setPackages(cloneInitialPackages());
    setDataSource('memory');
    setErrorMessage(null);
  }, []);

  return {
    packages,
    isLoading,
    errorMessage,
    dataSource,
    isSupabaseConfigured: repository.isConfigured,
    updatePackageStatus,
    reloadPackages,
    resetPackages,
  };
}
