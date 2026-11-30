# LogiTrack Express (`dam-di-logitrack-express-react`)

Terminal móvil/tablet de clasificación logística desarrollada con **Ionic Framework (`@ionic/react`) + React + TypeScript estricto + Vite**, alineada en funcionalidad, seguridad, accesibilidad, persistencia cloud y DevOps con el proyecto de referencia Angular (`dam-di-logitrack-express-angular`).

---

## Arquitectura MVVM / Component-Driven

La aplicación separa el dominio, la persistencia tipada, la lógica reactiva de estado y la presentación:

```text
├── .github/workflows/ci-cd.yml        # CI/CD: lint, tsc, Vitest, Vite build, Docker y LocalStack S3
├── docs/TAREA5_AUDITORIA_IA.md        # Auditoría crítica de antipatrones IA y refactorización
├── nginx/default.conf                 # Nginx SPA + cabeceras de seguridad HTTP
├── scripts/deploy-localstack.ps1      # Despliegue reproducible ./dist en S3 emulado (puerto 14566)
├── supabase/schema.sql                # Tabla PostgreSQL warehouse_packages, índices, trigger y RLS
├── Dockerfile                         # Build multi-stage Node 22 -> Nginx 1.27 Alpine
├── compose.yaml                       # Servicios logitrack-web-react (8080) y LocalStack 4.4.0 (14566)
├── vercel.json                        # Rewrites SPA + CSP, COOP, XCTO, XFO y Referrer-Policy
├── vite.config.ts                     # Inyección segura de entorno + copia automática de src/robots.txt
└── src/
    ├── models/package.model.ts        # Tipos estrictos e inmutables (PackagePriority, PackageStatus, etc.)
    ├── services/
    │   ├── package.service.ts         # Dataset inicial, actualización inmutable y filtrado puro
    │   └── supabase.service.ts        # Cliente tipado Supabase con validación e interfaz PackageRepository
    ├── hooks/
    │   ├── usePackages.ts             # ViewModel de paquetes: carga cloud, optimismo y fallback local
    │   └── useDebouncedValue.ts       # Debounce genérico con clearTimeout determinista
    ├── components/
    │   ├── PackageCard.tsx            # Componente Hijo presentacional puro (React.memo)
    │   └── PackageCard.css
    ├── pages/
    │   ├── HomePage.tsx               # Componente Padre contenedor (búsqueda, filtro, telemetría, lista)
    │   └── HomePage.css
    ├── theme/variables.css            # Paleta industrial oscura WCAG 2.1 AA / AAA
    ├── global.css                     # Foco visible WCAG 2.4.7 y objetivos táctiles >= 48px
    ├── robots.txt                     # Fuente única copiada a dist/robots.txt en build
    └── App.tsx                        # setupIonicReact(), IonApp e IonReactRouter
```

---

## Contrato de Comunicación Padre-Hijo (`HomePage` ↔ `PackageCard`)

El flujo de datos sigue estrictamente **Props Down, Events Up**:

- **Hijo (`PackageCard`)**:
  - Desacoplado de `usePackages` y de Supabase.
  - Recibe `packageData: WarehousePackage` y `onStatusChange: (event: PackageStatusChangeEvent) => void`.
  - Emite `{ id, newStatus }` mediante botones táctiles (`INSPECTED` / `REJECTED`) deshabilitando el estado ya activo.
- **Padre (`HomePage`)**:
  - Consume `usePackages()` (`packages`, `isLoading`, `errorMessage`, `dataSource`, `updatePackageStatus`, `reloadPackages`, `resetPackages`).
  - Deriva `filteredPackages` y `statusSummary` con `useMemo` sin duplicar estado en `useState` + `useEffect`.
  - Renderiza `<IonList>` + `<IonItemSliding>` con `key={pkg.id}` (UUID) y estado vacío accesible (`role="status"`).

---

## Persistencia Cloud en Supabase y Seguridad

1. **Esquema PostgreSQL (`supabase/schema.sql`)**:
   - Tabla `public.warehouse_packages` con restricciones `CHECK` (`tracking_code ~ '^LTK-[0-9]{4}-ES$'`, `weight_kg > 0`, `priority`, `status`), índice `(priority, timestamp DESC)` y trigger `updated_at`.
   - **Row Level Security (RLS)** activado: políticas `SELECT` y `UPDATE` habilitadas; `INSERT` y `DELETE` bloqueados para la clave pública `anon`.
2. **Resiliencia automática (*Graceful Fallback*)**:
   - Si no existen `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY` (o `SUPABASE_URL` / `SUPABASE_ANON_KEY`) válidas, la app opera automáticamente con datos en memoria (`Modo local`).
   - Si Supabase responde con error de red, muestra un aviso accesible (`role="status"`, `aria-live="polite"`) y conserva el cambio en memoria local sin bloquear la línea.
3. **Higiene de secretos**:
   - Copia `.env.example` a `.env` o `.env.local` (ambos ignorados en `.gitignore`).
   - **Nunca** uses `SUPABASE_SERVICE_ROLE_KEY` en el frontend ni en `.env.example`.

---

## Accesibilidad WCAG 2.1 AA, SEO y Cabeceras HTTP

- **Contraste y ergonomía industrial**: fondo `#0b1120`, tarjetas `#131c31`, badges con contraste > 7:1, foco visible `:focus-visible` (`3px solid #facc15`) y áreas táctiles mínimas de `48px × 48px`.
- **Semántica y lectores de pantalla**: `<html lang="es">`, jerarquía `<h1>` en cabecera → `<h2>` en tarjetas/estado vacío, `aria-label` descriptivos, `aria-hidden="true"` en `<IonIcon>` decorativos y `aria-live="polite"` en resultados y alertas.
- **SEO y rendimiento**: `<meta name="description">`, `<link rel="preconnect" href="https://sasojtszldxkmwftejhc.supabase.co" crossorigin />`, `public/manifest.json` configurado y `src/robots.txt` copiado automáticamente a `dist/robots.txt`.
- **Cabeceras de seguridad** (`vercel.json` y `nginx/default.conf`):
  - `Content-Security-Policy` (permitiendo `connect-src 'self' data: https://*.supabase.co wss://*.supabase.co`)
  - `Cross-Origin-Opener-Policy: same-origin`
  - `X-Content-Type-Options: nosniff`
  - `X-Frame-Options: DENY`
  - `Referrer-Policy: strict-origin-when-cross-origin`

---

## Comandos de Verificación y Desarrollo

```bash
# 1. Instalar dependencias
npm ci

# 2. Servidor de desarrollo local
npm run dev

# 3. Linter, typecheck E2E y formato
npm run lint

# 4. Comprobación estricta de tipos (app + node)
npx tsc -p tsconfig.app.json --noEmit
npx tsc -p tsconfig.node.json --noEmit

# 5. Pruebas unitarias (Vitest)
npm run test:unit

# 6. Compilación de producción (dist/ + dist/robots.txt)
npm run build
```

---

## Docker, LocalStack S3 (Windows) y CI/CD

```powershell
# Levantar Nginx + LocalStack 4.4.0 (puerto 14566 en Windows)
docker compose up -d --build

# Publicar ./dist en el bucket S3 emulado de LocalStack
powershell -ExecutionPolicy Bypass -File .\scripts\deploy-localstack.ps1
```

El flujo `.github/workflows/ci-cd.yml` valida en cada `push` y `pull_request` sobre `main` y `develop`: `npm run lint`, `tsc`, `npm run test:unit`, `npm run build`, construcción de imagen Docker *multi-stage* y publicación/verificación de `./dist` en LocalStack S3.

---

## Despliegue en Vercel y Auditoría Lighthouse

1. En Vercel, configura las variables de entorno `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY` (clave pública `anon`).
2. Despliega con:
   ```bash
   npx vercel --prod --yes
   ```
3. Verifica en producción con Chrome DevTools **Lighthouse** (modo móvil y escritorio):
   - **Performance**: `preconnect` a Supabase y `React.memo` / `useMemo`.
   - **Accessibility**: contraste ≥ 4.5:1, foco visible, `lang="es"`, encabezados `h1` → `h2` y `aria-label`.
   - **Best Practices**: cabeceras CSP, COOP, XCTO, XFO y cero claves secretas en cliente.
   - **SEO**: `<title>`, `<meta name="description">` y `/robots.txt` accesible.
