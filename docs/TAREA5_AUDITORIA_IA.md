# Tarea 5 — Auditoría Crítica de Código Generado por IA (`logitrack-express-react`)

Esta auditoría documenta los antipatrones más frecuentes que introducen los modelos generativos al escribir aplicaciones **Ionic + React + TypeScript** (y su paralelismo con **RxJS / Angular**) y justifica las decisiones arquitectónicas aplicadas en `dam-di-logitrack-express-react`.

---

## 1. Antipatrones detectados en propuestas típicas de IA

### 1.1 Fugas de memoria por temporizadores, peticiones asíncronas o suscripciones sin limpieza
* **Antipatrón frecuente:**
  * Lanzar `window.setTimeout` para implementar *debounce* de búsqueda sin devolver la función de limpieza en `useEffect`.
  * Ejecutar `fetch` o consultas de Supabase dentro de `useEffect` y llamar a `setState` tras `await` sin comprobar si el componente sigue montado o si el efecto fue cancelado (condición de carrera cuando cambia el repositorio o se desmonta la vista).
  * En código RxJS equivalente: suscribirse con `.subscribe(...)` sin `takeUntilDestroyed()` / `unsubscribe()` en `ngOnDestroy`.
* **Impacto técnico:** Actualizaciones de estado sobre componentes desmontados, fugas de temporizadores en memoria en terminales de turno largo (8–12 horas en almacén) y resultados obsoletos sobrescribiendo respuestas recientes (*race conditions*).

### 1.2 Evasión del sistema de tipos mediante `any` y aserciones inseguras
* **Antipatrón frecuente:**
  * Tipar eventos de Ionic como `(event: any) => setSearchQuery(event.target.value)` o `(e: CustomEvent) => ...` accediendo sin guardias de tipo a `detail.value`.
  * Usar aserciones no nulas (`container!`) o indexaciones sin verificar bajo `noUncheckedIndexedAccess: true`.
* **Impacto técnico:** Pérdida de detección en tiempo de compilación ante cambios en `@ionic/core`, fallos silenciosos en tiempo de ejecución si `detail.value` es `null` o `undefined` y degradación de la mantenibilidad.

### 1.3 Estado derivado duplicado en `useState` + `useEffect`
* **Antipatrón frecuente:**
  * Mantener `filteredPackages` en un `useState` separado y sincronizarlo con `useEffect(() => { setFilteredPackages(...); }, [packages, search, priority])`.
* **Impacto técnico:**
  * Provoca doble renderizado innecesario en cada pulsación o cambio de estado.
  * Riesgo de desincronización temporal entre la fuente de verdad (`packages`) y la vista filtrada.
  * Dispara advertencias de reglas modernas como `react-hooks/set-state-in-effect`.

### 1.4 Mutación *in-place* de arrays/objetos e invalidación de `React.memo`
* **Antipatrón frecuente:**
  * Modificar directamente `pkg.status = newStatus` o usar `.push()` / `.splice()` antes de llamar a `setPackages([...packages])`.
  * Declarar funciones manejadoras inline sin `useCallback` o utilizar índices de array (`key={index}`) en `.map()`.
* **Impacto técnico:** `React.memo` no detecta cambios o re-renderiza toda la lista innecesariamente; las claves por índice corrompen la reconciliación visual de `IonItemSliding` al filtrar paquetes.

---

## 2. Refactorización limpia implementada en este repositorio

| Problema | Implementación en `dam-di-logitrack-express-react` | Archivo clave |
| :--- | :--- | :--- |
| Fuga de `setTimeout` en debounce | `useDebouncedValue<T>` devuelve `() => window.clearTimeout(timerId)` en `useEffect`. | `src/hooks/useDebouncedValue.ts` |
| Race condition / fuga en carga cloud | Flag `isCancelled` en el cleanup del `useEffect` + `isMountedRef` limpiado al desmontar; inicialización directa de `isLoading` según `repository.isConfigured`. | `src/hooks/usePackages.ts` |
| Estado derivado redundante | Derivación pura y memorizada con `useMemo(() => filterPackages(...))` y contadores de telemetría calculados en una sola pasada. | `src/pages/HomePage.tsx`, `src/services/package.service.ts` |
| Tipado débil en eventos Ionic | Uso de `IonSearchbarCustomEvent<SearchbarInputEventDetail>`, `IonSegmentCustomEvent<SegmentChangeEventDetail>` y type guard `isPriorityFilter(value)`. | `src/pages/HomePage.tsx` |
| Re-renderizados en cascada | `React.memo` en `PackageCard`, `useCallback` en `updatePackageStatus` y `handleStatusChange`, `key={pkg.id}` (UUID) y actualización inmutable con `.map()` + spread. | `src/components/PackageCard.tsx`, `src/services/package.service.ts` |
| Dependencia directa de red/cloud | Repositorio tipado `PackageRepository` inyectable (`createSupabasePackageService`) con fallback automático a memoria ante ausencia de variables o error de red. | `src/services/supabase.service.ts` |

---

## 3. Comparativa arquitectónica: Ionic React Hooks vs Angular Signals + RxJS

| Dimensión | Implementación en Ionic Angular (referencia) | Implementación en Ionic React (este repo) |
| :--- | :--- | :--- |
| **Fuente de verdad** | `signal<WarehousePackage[]>([...INITIAL_PACKAGES])` en `PackageService` | `useState` + `useCallback` encapsulados en `usePackages(repository)` |
| **Estado derivado** | `computed(() => ...)` sobre señales de búsqueda, prioridad y paquetes | `useMemo(() => filterPackages(...), [packages, debouncedQuery, selectedPriority])` |
| **Debouncing y limpieza** | `[debounce]="200"` o operadores RxJS (`debounceTime` + `takeUntilDestroyed`) | Custom hook `useDebouncedValue(searchQuery, 250)` con `clearTimeout` en cleanup |
| **Optimización de tarjetas** | `ChangeDetectionStrategy.OnPush` + `@for (...; track pkg.id)` | `React.memo(PackageCardComponent)` + `useCallback` + `key={pkg.id}` |
| **Contrato Padre-Hijo** | `@Input()` / `input.required()` + `output<PackageStatusChangeEvent>()` | Props estrictamente tipadas (`packageData`, `onStatusChange`) sin acceso a hooks ni servicios |
| **Persistencia Supabase** | `SupabaseService` con `WarehousePackagesDatabase` + fallback en memoria | `createSupabasePackageService()` con `WarehousePackagesDatabase` + fallback en memoria |

---

## 4. Lista de verificación para futuras revisiones de código generado por IA

1. **Cero `any` y cero `// @ts-ignore`**: Verificar compilación estricta con `tsc -b` (`strict`, `noUnusedLocals`, `noUnusedParameters`, `noUncheckedIndexedAccess`).
2. **Cleanup determinista**: Todo `setTimeout`, `setInterval`, suscripción o efecto asíncrono debe tener función de retorno de limpieza o cancelación en `useEffect`.
3. **Derivación pura**: Prohibido copiar props o listas filtradas a un segundo `useState` sincronizado con `useEffect`; usar `useMemo`.
4. **Identidad estable**: Prohibido usar índices de `.map()` como `key`; usar `pkg.id` (UUID).
5. **Secretos fuera del cliente**: Validar siempre que `SUPABASE_SERVICE_ROLE_KEY` jamás aparezca en `.env.example`, `vite.config.ts` ni en `src/`.
