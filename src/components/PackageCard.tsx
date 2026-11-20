import { IonBadge, IonButton, IonIcon } from '@ionic/react';
import {
  checkmarkCircleOutline,
  closeCircleOutline,
  locationOutline,
  scaleOutline,
  timeOutline,
} from 'ionicons/icons';
import React from 'react';

import type {
  PackagePriority,
  PackageStatus,
  PackageStatusChangeEvent,
  WarehousePackage,
} from '../models/package.model';

import './PackageCard.css';

export interface PackageCardProps {
  readonly packageData: WarehousePackage;
  readonly onStatusChange: (event: PackageStatusChangeEvent) => void;
}

const PRIORITY_LABELS: Readonly<Record<PackagePriority, string>> = {
  CRITICAL: 'Crítica',
  STANDARD: 'Estándar',
  LOW: 'Baja',
};

const STATUS_LABELS: Readonly<Record<PackageStatus, string>> = {
  IN_TRANSIT: 'En tránsito',
  INSPECTED: 'Inspeccionado',
  REJECTED: 'Rechazado',
};

const TIME_FORMATTER = new Intl.DateTimeFormat('es-ES', {
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
});

const PackageCardComponent: React.FC<PackageCardProps> = ({
  packageData,
  onStatusChange,
}) => {
  const isInspected = packageData.status === 'INSPECTED';
  const isRejected = packageData.status === 'REJECTED';
  const formattedTime = TIME_FORMATTER.format(packageData.timestamp);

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
    <article
      className={`package-card package-card--${packageData.status.toLowerCase()}`}
      aria-label={`Paquete ${packageData.trackingCode}, destino ${packageData.destinationHub}`}
    >
      <header className="package-card__header">
        <div className="package-card__identity">
          <span className="package-card__eyebrow">Código de seguimiento</span>
          <h2 className="package-card__tracking">{packageData.trackingCode}</h2>
        </div>

        <div className="package-card__badges">
          <IonBadge
            className={`package-badge package-badge--priority-${packageData.priority.toLowerCase()}`}
          >
            Prioridad: {PRIORITY_LABELS[packageData.priority]}
          </IonBadge>
          <IonBadge
            className={`package-badge package-badge--status-${packageData.status.toLowerCase()}`}
          >
            {STATUS_LABELS[packageData.status]}
          </IonBadge>
        </div>
      </header>

      <dl className="package-card__meta">
        <div className="package-card__meta-item">
          <dt className="package-card__meta-label">
            <IonIcon icon={locationOutline} aria-hidden="true" />
            <span>Destino</span>
          </dt>
          <dd className="package-card__meta-value">{packageData.destinationHub}</dd>
        </div>

        <div className="package-card__meta-item">
          <dt className="package-card__meta-label">
            <IonIcon icon={scaleOutline} aria-hidden="true" />
            <span>Peso</span>
          </dt>
          <dd className="package-card__meta-value">
            {packageData.weightKg.toFixed(1)} kg
          </dd>
        </div>

        <div className="package-card__meta-item">
          <dt className="package-card__meta-label">
            <IonIcon icon={timeOutline} aria-hidden="true" />
            <span>Registro</span>
          </dt>
          <dd className="package-card__meta-value">
            <time dateTime={packageData.timestamp.toISOString()}>
              {formattedTime}
            </time>
          </dd>
        </div>
      </dl>

      <div className="package-card__actions" role="group" aria-label={`Acciones de inspección para ${packageData.trackingCode}`}>
        <IonButton
          type="button"
          expand="block"
          className="package-action-btn package-action-btn--inspect"
          disabled={isInspected}
          onClick={handleInspect}
          aria-label={`Marcar paquete ${packageData.trackingCode} como inspeccionado`}
        >
          <IonIcon icon={checkmarkCircleOutline} slot="start" aria-hidden="true" />
          Inspeccionar
        </IonButton>

        <IonButton
          type="button"
          expand="block"
          className="package-action-btn package-action-btn--reject"
          disabled={isRejected}
          onClick={handleReject}
          aria-label={`Marcar paquete ${packageData.trackingCode} como rechazado`}
        >
          <IonIcon icon={closeCircleOutline} slot="start" aria-hidden="true" />
          Rechazar
        </IonButton>
      </div>
    </article>
  );
};

PackageCardComponent.displayName = 'PackageCard';

export const PackageCard = React.memo(PackageCardComponent);
