-- ============================================================================
-- LogiTrack Express · Esquema de base de datos en Supabase (PostgreSQL)
-- Alineado con src/models/package.model.ts (strict types)
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.warehouse_packages (
  id UUID PRIMARY KEY,
  tracking_code TEXT NOT NULL UNIQUE CHECK (tracking_code ~ '^LTK-[0-9]{4}-ES$'),
  destination_hub TEXT NOT NULL CHECK (char_length(trim(destination_hub)) > 0),
  weight_kg NUMERIC(6, 2) NOT NULL CHECK (weight_kg > 0),
  priority TEXT NOT NULL CHECK (priority IN ('CRITICAL', 'STANDARD', 'LOW')),
  status TEXT NOT NULL DEFAULT 'IN_TRANSIT' CHECK (status IN ('IN_TRANSIT', 'INSPECTED', 'REJECTED')),
  timestamp TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_warehouse_packages_priority_timestamp
  ON public.warehouse_packages (priority, timestamp DESC);

CREATE OR REPLACE FUNCTION public.set_warehouse_packages_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_warehouse_packages_updated_at ON public.warehouse_packages;

CREATE TRIGGER trg_warehouse_packages_updated_at
  BEFORE UPDATE ON public.warehouse_packages
  FOR EACH ROW
  EXECUTE FUNCTION public.set_warehouse_packages_updated_at();

-- ============================================================================
-- Row Level Security (RLS) - Principio de mínimo privilegio
-- Nota: INSERT y DELETE permanecen bloqueados para la clave pública anon.
-- En un despliegue productivo con login de operarios, restringe estas políticas
-- únicamente a TO authenticated.
-- ============================================================================

ALTER TABLE public.warehouse_packages ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow read access for conveyor operators" ON public.warehouse_packages;
CREATE POLICY "Allow read access for conveyor operators"
  ON public.warehouse_packages
  FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "Allow status updates for conveyor operators" ON public.warehouse_packages;
CREATE POLICY "Allow status updates for conveyor operators"
  ON public.warehouse_packages
  FOR UPDATE
  TO anon, authenticated
  USING (true)
  WITH CHECK (status IN ('IN_TRANSIT', 'INSPECTED', 'REJECTED'));

-- ============================================================================
-- Semilla inicial idempotente (paquetes de prueba de LogiTrack Express)
-- ============================================================================

INSERT INTO public.warehouse_packages (
  id,
  tracking_code,
  destination_hub,
  weight_kg,
  priority,
  status,
  timestamp
)
VALUES
  (
    '550e8400-e29b-41d4-a716-446655440001',
    'LTK-1042-ES',
    'MAD-HUB-01',
    14.50,
    'CRITICAL',
    'IN_TRANSIT',
    '2026-11-22T08:15:00Z'
  ),
  (
    '550e8400-e29b-41d4-a716-446655440002',
    'LTK-1089-ES',
    'BCN-HUB-02',
    4.20,
    'STANDARD',
    'INSPECTED',
    '2026-11-22T08:40:00Z'
  ),
  (
    '550e8400-e29b-41d4-a716-446655440003',
    'LTK-1104-ES',
    'VLC-HUB-01',
    28.00,
    'LOW',
    'REJECTED',
    '2026-11-22T09:05:00Z'
  )
ON CONFLICT (id) DO NOTHING;
