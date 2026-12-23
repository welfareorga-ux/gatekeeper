-- Documento del visitante: DNI o carné de extranjería (CE).
-- Las visitas existentes quedan como DNI, que era lo único admitido.
CREATE TYPE "TipoDocumento" AS ENUM ('DNI', 'CE');

ALTER TABLE "Visita" ADD COLUMN "tipoDocumentoVisitante" "TipoDocumento" NOT NULL DEFAULT 'DNI';
