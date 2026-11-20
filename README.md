# LogiTrack Express (`logitrack-express-react`)

Terminal móvil/tablet de clasificación logística desarrollada con **Ionic Framework + React + TypeScript estricto** para operarios de almacén en entornos industriales de baja luminosidad.

## Arquitectura MVVM / Component-Driven

La aplicación separa estrictamente el dominio, la transformación inmutable de datos, la lógica reactiva de estado y la presentación:

```text
src/
├── models/
│   └── package.model.ts         # Tipos estrictos e inmutables de dominio
├── services/
│   └── package.service.ts       # Dataset inicial LTK-XXXX-ES y funciones puras sin mutación
├── hooks/
│   ├── usePackages.ts           # ViewModel de paquetes (estado + acciones memorizadas)
│   └── useDebouncedValue.ts     # Debounce genérico con limpieza determinista en useEffect
├── components/
│   ├── PackageCard.tsx          # Componente Hijo puramente presentacional (React.memo)
│   └── PackageCard.css
├── pages/
│   ├── HomePage.tsx             # Componente Padre contenedor (filtros, estado derivado, lista)
│   └── HomePage.css
├── theme/
│   └── variables.css            # Paleta industrial oscura de alto contraste
├── global.css                   # Foco visible WCAG 2.4.7 y ergonomía táctil >= 48px
└── App.tsx                      # setupIonicReact(), IonApp y enrutamiento SPA
```

## Contrato de Comunicación Padre-Hijo (`HomePage` ↔ `PackageCard`)

El flujo de datos es estrictamente unidireccional (**Props Down, Events Up**):

- **Aislamiento del Hijo (`PackageCard`)**:
  - No importa `usePackages` ni accede a estado global o contextos.
  - Recibe exclusivamente `packageData: WarehousePackage` y `onStatusChange: (event: PackageStatusChangeEvent) => void`.
  - Emite eventos inmutables `{ id: packageData.id, newStatus: 'INSPECTED' | 'REJECTED' }` mediante botones táctiles (`checkmarkCircleOutline` y `closeCircleOutline`), deshabilitando la acción correspondiente al estado activo.
- **Orquestación en el Padre (`HomePage`)**:
  - Consume `usePackages()` para obtener `packages`, `updatePackageStatus` y `resetPackages`.
  - Gestiona `searchQuery` (con `IonSearchbar` tipado con `IonSearchbarCustomEvent<SearchbarInputEventDetail>`) y `selectedPriority` (con `IonSegment` tipado con `IonSegmentCustomEvent<SegmentChangeEventDetail>`).
  - Renderiza cada elemento dentro de `IonList` + `IonItemSliding` utilizando estrictamente `key={pkg.id}` (UUID) y muestra un estado vacío accesible (`<section className="empty-state" role="status">`) cuando no hay coincidencias.

## Optimizaciones de Renderizado

- **`React.memo`** en `PackageCard`: evita re-renderizados de las tarjetas no modificadas cuando cambia el estado de un paquete concreto.
- **`useCallback`** en `usePackages` (`updatePackageStatus`, `resetPackages`) y en `HomePage` (`handleStatusChange`): mantiene referencias estables de callbacks para que `React.memo` sea efectivo.
- **`useMemo`** en `HomePage`: deriva `filteredPackages` y el resumen de telemetría únicamente a partir de `packages`, `debouncedQuery` y `selectedPriority`, sin duplicar estado derivado en `useState`/`useEffect`.
- **`useDebouncedValue<T>`**: amortigua el filtrado de búsqueda (250 ms) con limpieza determinista mediante `window.clearTimeout` en el cleanup de `useEffect`.
- **Inmutabilidad estricta**: `updatePackageStatusImmutable` genera nuevas colecciones y objetos sin mutar referencias ni usar `.push()`.

## Accesibilidad WCAG 2.1 AA e Interfaz Industrial Oscura

- **Contraste industrial (WCAG 1.4.3 / AAA en badges)**:
  - Fondo principal `#0b1120`, tarjetas `#131c31` y tipografía principal `#f8fafc`.
  - Badges de prioridad y estado con contraste superior a `7:1` (`#7f1d1d`/`#fef2f2`, `#1e3a8a`/`#eff6ff`, `#064e3b`/`#ecfdf5`, `#713f12`/`#fefce8`).
- **Foco visible y ergonomía táctil (WCAG 2.4.7)**:
  - Contorno global `:focus-visible { outline: 3px solid #facc15; outline-offset: 2px; }`.
  - Área táctil mínima de `48px × 48px` en todos los botones interactivos (`IonButton`, `IonSegmentButton`, botón de reinicio y botón de estado vacío).
- **Semántica y lectores de pantalla (WCAG 4.1.2)**:
  - `aria-label` dinámicos y descriptivos en todos los botones de acción y reinicio.
  - `aria-hidden="true"` en todos los `<IonIcon>` decorativos.
  - Contador de resultados y estado vacío con `aria-live="polite"` / `role="status"`.

## Configuración TypeScript Ultra-Estricta

`tsconfig.app.json` activa:
- `"strict": true`
- `"noUnusedLocals": true`
- `"noUnusedParameters": true`
- `"noUncheckedIndexedAccess": true`

El script de compilación ejecuta `tsc -b && vite build` para bloquear cualquier error de tipado antes de empaquetar.

## Comandos

```bash
# Desarrollo local
npm run dev

# Verificación de tipos estricta y compilación de producción
npm run build

# Tests unitarios
npm run test:unit

# Despliegue en Vercel (con soporte SPA en vercel.json)
npx vercel --prod --yes
```
