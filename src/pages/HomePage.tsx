import type {
  IonSearchbarCustomEvent,
  IonSelectCustomEvent,
  SearchbarInputEventDetail,
  SelectChangeEventDetail,
} from '@ionic/core';
import {
  IonContent,
  IonHeader,
  IonItem,
  IonItemOption,
  IonItemOptions,
  IonItemSliding,
  IonLabel,
  IonList,
  IonPage,
  IonProgressBar,
  IonSearchbar,
  IonSelect,
  IonSelectOption,
  IonTitle,
  IonToolbar,
} from '@ionic/react';
import React, { useCallback, useMemo, useState } from 'react';

import { PackageCard } from '../components/PackageCard';
import { useDebouncedValue } from '../hooks/useDebouncedValue';
import { usePackages } from '../hooks/usePackages';
import type { PackageStatus, PackageStatusChangeEvent, PriorityFilter } from '../models/package.model';
import { filterPackages } from '../services/package.service';

import './HomePage.css';

function isPriorityFilter(value: unknown): value is PriorityFilter {
  return value === 'ALL' || value === 'CRITICAL' || value === 'STANDARD' || value === 'LOW';
}

const HomePage: React.FC = () => {
  const { packages, isLoading, errorMessage, updatePackageStatus } = usePackages();
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedPriority, setSelectedPriority] = useState<PriorityFilter>('ALL');

  const debouncedQuery = useDebouncedValue(searchQuery, 200);

  const filteredPackages = useMemo(
    () => filterPackages(packages, debouncedQuery, selectedPriority),
    [packages, debouncedQuery, selectedPriority],
  );

  const handleStatusChange = useCallback(
    (event: PackageStatusChangeEvent): void => {
      updatePackageStatus(event.id, event.newStatus);
    },
    [updatePackageStatus],
  );

  const handleSearchInput = useCallback((event: IonSearchbarCustomEvent<SearchbarInputEventDetail>): void => {
    setSearchQuery(event.detail.value ?? '');
  }, []);

  const handleSearchClear = useCallback((): void => {
    setSearchQuery('');
  }, []);

  const handlePriorityChange = useCallback((event: IonSelectCustomEvent<SelectChangeEventDetail<unknown>>): void => {
    const nextValue = event.detail.value;
    if (isPriorityFilter(nextValue)) {
      setSelectedPriority(nextValue);
    }
  }, []);

  const handleSlidingAction = useCallback(
    (event: React.MouseEvent<HTMLIonItemOptionElement>, id: string, newStatus: PackageStatus): void => {
      updatePackageStatus(id, newStatus);
      const slidingItem = event.currentTarget.closest('ion-item-sliding');
      if (slidingItem) {
        void slidingItem.close();
      }
    },
    [updatePackageStatus],
  );

  return (
    <IonPage>
      <IonHeader translucent>
        <IonToolbar color="primary">
          <IonTitle>
            <h1 className="home-title">LogiTrack Express · Cinta</h1>
          </IonTitle>
        </IonToolbar>

        <IonToolbar>
          <IonSearchbar
            placeholder="Buscar tracking (LTK-XXXX-ES)"
            value={searchQuery}
            debounce={0}
            aria-label="Buscar paquete por código de seguimiento o centro de destino"
            onIonInput={handleSearchInput}
            onIonClear={handleSearchClear}
          />
        </IonToolbar>

        <IonToolbar>
          <IonItem lines="none">
            <IonSelect
              label="Filtrar por prioridad"
              labelPlacement="stacked"
              aria-label="Filtrar paquetes por prioridad"
              value={selectedPriority}
              interface="popover"
              onIonChange={handlePriorityChange}
            >
              <IonSelectOption value="ALL">Todas</IonSelectOption>
              <IonSelectOption value="CRITICAL">CRITICAL</IonSelectOption>
              <IonSelectOption value="STANDARD">STANDARD</IonSelectOption>
              <IonSelectOption value="LOW">LOW</IonSelectOption>
            </IonSelect>
          </IonItem>
        </IonToolbar>
      </IonHeader>

      <IonContent fullscreen>
        {isLoading && <IonProgressBar type="indeterminate" aria-label="Cargando paquetes desde Supabase" />}

        {errorMessage !== null && (
          <div className="sync-alert" role="status" aria-live="polite">
            {errorMessage}
          </div>
        )}

        <IonList aria-label="Listado de paquetes en cinta transportadora">
          {filteredPackages.length > 0 ? (
            filteredPackages.map((pkg) => (
              <IonItemSliding key={pkg.id}>
                <PackageCard packageData={pkg} onStatusChange={handleStatusChange} />

                <IonItemOptions side="end">
                  <IonItemOption
                    color="success"
                    disabled={pkg.status === 'INSPECTED'}
                    aria-label={`Deslizar para marcar paquete ${pkg.trackingCode} como inspeccionado`}
                    onClick={(event) => handleSlidingAction(event, pkg.id, 'INSPECTED')}
                  >
                    Inspeccionar
                  </IonItemOption>
                  <IonItemOption
                    color="danger"
                    disabled={pkg.status === 'REJECTED'}
                    aria-label={`Deslizar para marcar paquete ${pkg.trackingCode} como rechazado`}
                    onClick={(event) => handleSlidingAction(event, pkg.id, 'REJECTED')}
                  >
                    Rechazar
                  </IonItemOption>
                </IonItemOptions>
              </IonItemSliding>
            ))
          ) : (
            <IonItem lines="none">
              <IonLabel className="ion-text-center" role="status" aria-live="polite">
                <p>No hay paquetes que coincidan con el filtro actual.</p>
              </IonLabel>
            </IonItem>
          )}
        </IonList>
      </IonContent>
    </IonPage>
  );
};

export default HomePage;
