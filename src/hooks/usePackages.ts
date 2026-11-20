import { useCallback, useState } from 'react';

import type { PackageStatus, WarehousePackage } from '../models/package.model';
import {
  cloneInitialPackages,
  updatePackageStatusImmutable,
} from '../services/package.service';

export interface UsePackagesResult {
  readonly packages: readonly WarehousePackage[];
  readonly updatePackageStatus: (id: string, newStatus: PackageStatus) => void;
  readonly resetPackages: () => void;
}

export function usePackages(): UsePackagesResult {
  const [packages, setPackages] = useState<readonly WarehousePackage[]>(() =>
    cloneInitialPackages(),
  );

  const updatePackageStatus = useCallback(
    (id: string, newStatus: PackageStatus): void => {
      setPackages((currentPackages) =>
        updatePackageStatusImmutable(currentPackages, id, newStatus),
      );
    },
    [],
  );

  const resetPackages = useCallback((): void => {
    setPackages(cloneInitialPackages());
  }, []);

  return {
    packages,
    updatePackageStatus,
    resetPackages,
  };
}
