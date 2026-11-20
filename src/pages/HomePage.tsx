import type {
  IonSearchbarCustomEvent,
  IonSegmentCustomEvent,
  SearchbarInputEventDetail,
  SegmentChangeEventDetail,
} from '@ionic/core';
import {
  IonButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonIcon,
  IonItem,
  IonItemOption,
  IonItemOptions,
  IonItemSliding,
  IonLabel,
  IonList,
  IonPage,
  IonSearchbar,
  IonSegment,
  IonSegmentButton,
  IonTitle,
  IonToolbar,
} from '@ionic/react';
import {
  checkmarkCircleOutline,
  closeCircleOutline,
  cubeOutline,
  funnelOutline,
  refreshOutline,
} from 'ionicons/icons';
import React, { useCallback, useMemo, useState } from 'react';

import { PackageCard } from '../components/PackageCard';
import { useDebouncedValue } from '../hooks/useDebouncedValue';
import { usePackages } from '../hooks/usePackages';
import type {
  PackageStatus,
  PackageStatusChangeEvent,
  PriorityFilter,
} from '../models/package.model';

import './HomePage.css';

const PRIORITY_FILTER_OPTIONS: readonly {
  readonly value: PriorityFilter;
  readonly label: string;
}[] = [
  { value: 'ALL', label: 'Todas' },
  { value: 'CRITICAL', label: 'Crítica' },
  { value: 'STANDARD', label: 'Estándar' },
  { value: 'LOW', label: 'Baja' },
];

function isPriorityFilter(value: unknown): value is PriorityFilter {
  return (
    value === 'ALL' ||
    value === 'CRITICAL' ||
    value === 'STANDARD' ||
    value === 'LOW'
  );
}

const HomePage: React.FC = () => {
  const { packages, updatePackageStatus, resetPackages } = usePackages();
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedPriority, setSelectedPriority] =
    useState<PriorityFilter>('ALL');

  const debouncedQuery = useDebouncedValue(searchQuery, 250);

  const filteredPackages = useMemo(() => {
    const normalizedQuery = debouncedQuery.trim().toUpperCase();

    return packages.filter((pkg) => {
      const matchesPriority =
        selectedPriority === 'ALL' || pkg.priority === selectedPriority;
      const matchesTracking =
        normalizedQuery.length === 0 ||
        pkg.trackingCode.toUpperCase().includes(normalizedQuery);

      return matchesPriority && matchesTracking;
    });
  }, [packages, debouncedQuery, selectedPriority]);

  const statusSummary = useMemo(() => {
    let inTransit = 0;
    let inspected = 0;
    let rejected = 0;

    for (const pkg of packages) {
      if (pkg.status === 'IN_TRANSIT') {
        inTransit += 1;
      } else if (pkg.status === 'INSPECTED') {
        inspected += 1;
      } else {
        rejected += 1;
      }
    }

    return { inTransit, inspected, rejected };
  }, [packages]);

  const handleStatusChange = useCallback(
    (event: PackageStatusChangeEvent): void => {
      updatePackageStatus(event.id, event.newStatus);
    },
    [updatePackageStatus],
  );

  const handleSearchInput = useCallback(
    (event: IonSearchbarCustomEvent<SearchbarInputEventDetail>): void => {
      setSearchQuery(event.detail.value ?? '');
    },
    [],
  );

  const handleSearchClear = useCallback((): void => {
    setSearchQuery('');
  }, []);

  const handlePriorityChange = useCallback(
    (event: IonSegmentCustomEvent<SegmentChangeEventDetail>): void => {
      const nextValue = event.detail.value;
      if (isPriorityFilter(nextValue)) {
        setSelectedPriority(nextValue);
      }
    },
    [],
  );

  const handleResetFilters = useCallback((): void => {
    setSearchQuery('');
    setSelectedPriority('ALL');
  }, []);

  const handleResetAll = useCallback((): void => {
    setSearchQuery('');
    setSelectedPriority('ALL');
    resetPackages();
  }, [resetPackages]);

  const handleSlidingAction = useCallback(
    (
      event: React.MouseEvent<HTMLIonItemOptionElement>,
      id: string,
      newStatus: PackageStatus,
    ): void => {
      updatePackageStatus(id, newStatus);
      const slidingItem = event.currentTarget.closest('ion-item-sliding');
      if (slidingItem) {
        void slidingItem.close();
      }
    },
    [updatePackageStatus],
  );

  return (
    <IonPage className="home-page">
      <IonHeader className="home-header">
        <IonToolbar className="home-toolbar">
          <IonTitle className="home-title">
            <span className="home-title__content">
              <IonIcon icon={cubeOutline} aria-hidden="true" />
              <span>LogiTrack Express</span>
            </span>
          </IonTitle>
          <IonButtons slot="end">
            <IonButton
              type="button"
              className="reset-button"
              onClick={handleResetAll}
              aria-label="Restablecer filtros y datos de paquetes"
            >
              <IonIcon icon={refreshOutline} slot="start" aria-hidden="true" />
              Reiniciar
            </IonButton>
          </IonButtons>
        </IonToolbar>
      </IonHeader>

      <IonContent fullscreen className="home-content">
        <main className="home-container">
          <section className="control-panel" aria-label="Filtros y telemetría de cinta transportadora">
            <div className="telemetry-bar" aria-label="Resumen de estados de paquetes">
              <div className="telemetry-chip telemetry-chip--transit">
                <span className="telemetry-chip__label">En tránsito</span>
                <strong className="telemetry-chip__value">{statusSummary.inTransit}</strong>
              </div>
              <div className="telemetry-chip telemetry-chip--inspected">
                <span className="telemetry-chip__label">Inspeccionados</span>
                <strong className="telemetry-chip__value">{statusSummary.inspected}</strong>
              </div>
              <div className="telemetry-chip telemetry-chip--rejected">
                <span className="telemetry-chip__label">Rechazados</span>
                <strong className="telemetry-chip__value">{statusSummary.rejected}</strong>
              </div>
            </div>

            <div className="search-wrapper">
              <IonSearchbar
                className="tracking-searchbar"
                value={searchQuery}
                debounce={0}
                placeholder="Buscar por código LTK-XXXX-ES..."
                inputmode="search"
                showClearButton="focus"
                aria-label="Buscar paquete por código de seguimiento"
                onIonInput={handleSearchInput}
                onIonClear={handleSearchClear}
              />
            </div>

            <div className="segment-wrapper">
              <IonSegment
                className="priority-segment"
                value={selectedPriority}
                onIonChange={handlePriorityChange}
                aria-label="Filtrar paquetes por prioridad"
              >
                {PRIORITY_FILTER_OPTIONS.map((option) => (
                  <IonSegmentButton
                    key={option.value}
                    value={option.value}
                    className="priority-segment__button"
                  >
                    <IonLabel>{option.label}</IonLabel>
                  </IonSegmentButton>
                ))}
              </IonSegment>
            </div>

            <p className="results-counter" aria-live="polite">
              Mostrando <strong>{filteredPackages.length}</strong> de{' '}
              <strong>{packages.length}</strong> paquetes en cinta transportadora
            </p>
          </section>

          {filteredPackages.length > 0 ? (
            <IonList
              className="package-list"
              lines="none"
              aria-label="Listado de paquetes filtrados"
            >
              {filteredPackages.map((pkg) => (
                <IonItemSliding key={pkg.id} className="package-sliding-item">
                  <IonItemOptions side="start">
                    <IonItemOption
                      className="sliding-option sliding-option--inspect"
                      disabled={pkg.status === 'INSPECTED'}
                      aria-label={`Deslizar para marcar paquete ${pkg.trackingCode} como inspeccionado`}
                      onClick={(event) =>
                        handleSlidingAction(event, pkg.id, 'INSPECTED')
                      }
                    >
                      <IonIcon
                        icon={checkmarkCircleOutline}
                        slot="top"
                        aria-hidden="true"
                      />
                      Inspeccionar
                    </IonItemOption>
                  </IonItemOptions>

                  <IonItem className="package-list-item" lines="none">
                    <PackageCard
                      packageData={pkg}
                      onStatusChange={handleStatusChange}
                    />
                  </IonItem>

                  <IonItemOptions side="end">
                    <IonItemOption
                      className="sliding-option sliding-option--reject"
                      disabled={pkg.status === 'REJECTED'}
                      aria-label={`Deslizar para marcar paquete ${pkg.trackingCode} como rechazado`}
                      onClick={(event) =>
                        handleSlidingAction(event, pkg.id, 'REJECTED')
                      }
                    >
                      <IonIcon
                        icon={closeCircleOutline}
                        slot="top"
                        aria-hidden="true"
                      />
                      Rechazar
                    </IonItemOption>
                  </IonItemOptions>
                </IonItemSliding>
              ))}
            </IonList>
          ) : (
            <section className="empty-state" role="status" aria-live="polite">
              <IonIcon
                icon={funnelOutline}
                className="empty-state__icon"
                aria-hidden="true"
              />
              <h2 className="empty-state__title">
                No se encontraron paquetes con los filtros actuales
              </h2>
              <p className="empty-state__description">
                Ajusta el código de seguimiento o cambia la prioridad seleccionada
                para volver a visualizar la cola de clasificación.
              </p>
              <IonButton
                type="button"
                className="empty-state__button"
                onClick={handleResetFilters}
                aria-label="Restablecer filtros de búsqueda y prioridad"
              >
                <IonIcon icon={refreshOutline} slot="start" aria-hidden="true" />
                Restablecer filtros
              </IonButton>
            </section>
          )}
        </main>
      </IonContent>
    </IonPage>
  );
};

export default HomePage;
