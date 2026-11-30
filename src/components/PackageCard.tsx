import { IonBadge, IonButton, IonIcon, IonItem, IonLabel } from '@ionic/react';
import { checkmarkCircleOutline, closeCircleOutline } from 'ionicons/icons';
import React from 'react';

import type { PackageStatus, PackageStatusChangeEvent, WarehousePackage } from '../models/package.model';

import './PackageCard.css';

export interface PackageCardProps {
  readonly packageData: WarehousePackage;
  readonly onStatusChange: (event: PackageStatusChangeEvent) => void;
}

const STATUS_LABELS: Readonly<Record<PackageStatus, string>> = {
  IN_TRANSIT: 'En tránsito',
  INSPECTED: 'Inspeccionado',
  REJECTED: 'Rechazado',
};

const STATUS_CLASS_MAP: Readonly<Record<PackageStatus, string>> = {
  IN_TRANSIT: 'status-in-transit',
  INSPECTED: 'status-inspected',
  REJECTED: 'status-rejected',
};

const PackageCardComponent: React.FC<PackageCardProps> = ({ packageData, onStatusChange }) => {
  const isInspected = packageData.status === 'INSPECTED';
  const isRejected = packageData.status === 'REJECTED';
  const statusLabel = STATUS_LABELS[packageData.status];
  const statusClass = STATUS_CLASS_MAP[packageData.status];

  const handleInspect = (): void => {
    onStatusChange({
      id: packageData.id,
      newStatus: 'INSPECTED',
    });
  };

  const handleReject = (): void => {
    onStatusChange({
      id: packageData.id,
      newStatus: 'REJECTED',
    });
  };

  return (
    <IonItem className={`package-card ${statusClass}`}>
      <IonLabel>
        <h2>
          {packageData.trackingCode} · {packageData.destinationHub}
        </h2>
        <p>Peso: {packageData.weightKg.toFixed(1)} kg</p>
      </IonLabel>

      <IonBadge
        slot="end"
        className="priority-badge"
        data-priority={packageData.priority}
        aria-label={`Prioridad ${packageData.priority}`}
      >
        {packageData.priority}
      </IonBadge>

      <IonBadge
        slot="end"
        className="status-badge"
        data-status={packageData.status}
        aria-label={`Estado ${statusLabel}`}
      >
        {statusLabel}
      </IonBadge>

      <div slot="end" className="action-buttons" role="group" aria-label="Acciones rápidas de paquete">
        <IonButton
          type="button"
          fill="solid"
          className="action-btn action-btn--inspect"
          disabled={isInspected}
          aria-label={`Marcar paquete ${packageData.trackingCode} como inspeccionado`}
          onClick={handleInspect}
        >
          <IonIcon slot="icon-only" icon={checkmarkCircleOutline} aria-hidden="true" />
        </IonButton>

        <IonButton
          type="button"
          fill="solid"
          className="action-btn action-btn--reject"
          disabled={isRejected}
          aria-label={`Marcar paquete ${packageData.trackingCode} como rechazado`}
          onClick={handleReject}
        >
          <IonIcon slot="icon-only" icon={closeCircleOutline} aria-hidden="true" />
        </IonButton>
      </div>
    </IonItem>
  );
};

PackageCardComponent.displayName = 'PackageCard';

export const PackageCard = React.memo(PackageCardComponent);
