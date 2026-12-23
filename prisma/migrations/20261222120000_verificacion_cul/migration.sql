-- Verificación del Certificado Único Laboral (CUL) de huéspedes temporales.
--
-- Es una adecuación a pedido: solo actúa si el superadmin activa
-- Condominio.exigirCul. Por defecto no cambia nada para ninguna organización.
--
-- El PDF se guarda en la propia tabla (bytea) solo mientras la administración
-- lo revisa, para que quede bajo el mismo aislamiento RLS que el resto de los
-- datos del edificio; se borra al verificarse o al decidir.

CREATE TYPE "EstadoCul" AS ENUM ('VERIFICADO', 'EN_REVISION', 'APROBADO', 'RECHAZADO');

ALTER TABLE "Condominio" ADD COLUMN "exigirCul" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "Visita" ADD COLUMN "esHuespedTemporal" BOOLEAN NOT NULL DEFAULT false;

CREATE TABLE "VerificacionCul" (
    "id" TEXT NOT NULL,
    "visitaId" TEXT NOT NULL,
    "condominioId" TEXT NOT NULL,
    "estado" "EstadoCul" NOT NULL,
    "motivos" TEXT[],
    "codigoCertificado" TEXT,
    "fechaEmision" TIMESTAMP(3),
    "fechaCaducidad" TIMESTAMP(3),
    "registraAntecedentes" BOOLEAN,
    "pdf" BYTEA,
    "revisadoPorId" TEXT,
    "revisadoEn" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "VerificacionCul_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "VerificacionCul_visitaId_key" ON "VerificacionCul"("visitaId");
CREATE INDEX "VerificacionCul_condominioId_estado_idx" ON "VerificacionCul"("condominioId", "estado");

ALTER TABLE "VerificacionCul" ADD CONSTRAINT "VerificacionCul_visitaId_fkey"
    FOREIGN KEY ("visitaId") REFERENCES "Visita"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "VerificacionCul" ADD CONSTRAINT "VerificacionCul_condominioId_fkey"
    FOREIGN KEY ("condominioId") REFERENCES "Condominio"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "VerificacionCul" ADD CONSTRAINT "VerificacionCul_revisadoPorId_fkey"
    FOREIGN KEY ("revisadoPorId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- ── Row-Level Security (mismo patrón fail-closed que el resto) ──────────────
ALTER TABLE "VerificacionCul" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "VerificacionCul" FORCE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS tenant_isolation ON "VerificacionCul";
CREATE POLICY tenant_isolation ON "VerificacionCul"
  USING (
    coalesce(current_setting('app.bypass_rls', true), 'off') = 'on'
    OR "condominioId" = current_setting('app.condominio_id', true)
  )
  WITH CHECK (
    coalesce(current_setting('app.bypass_rls', true), 'off') = 'on'
    OR "condominioId" = current_setting('app.condominio_id', true)
  );

-- Los GRANT ON ALL TABLES previos no cubren tablas creadas después.
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'app_tenant') THEN
    GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE "VerificacionCul" TO app_tenant;
  END IF;
END
$$;
