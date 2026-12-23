import type { TenantTx } from "@/lib/tenant"
import { verificarFirmaCul } from "./firma"
import { interpretarTextoCul, textoPrimeraPagina } from "./leer"
import { evaluarCul, type ResultadoEvaluacion } from "./evaluar"

/** Tamaño máximo del PDF. Un CUL real pesa unos 240 KB. */
export const MAX_BYTES_CUL = 2 * 1024 * 1024

export async function evaluarPdfCul(
  pdf: Buffer,
  documentoVisita: string,
  vigenteHasta: Date,
  tipoDocumentoVisita?: "DNI" | "CE",
): Promise<ResultadoEvaluacion> {
  const firma = verificarFirmaCul(pdf)
  let texto = ""
  try {
    texto = await textoPrimeraPagina(pdf)
  } catch {
    // PDF ilegible: interpretarTextoCul("") marca NO_ES_CUL y va a revisión.
  }
  if (!firma.valida) console.warn("[cul] firma no válida:", firma.motivo)
  return evaluarCul({ firma, lectura: interpretarTextoCul(texto), documentoVisita, vigenteHasta, tipoDocumentoVisita })
}

/**
 * Guarda (o reemplaza) la verificación de una visita. El PDF se conserva solo
 * si queda EN_REVISION, para que la administración pueda abrirlo.
 */
export async function guardarVerificacion(
  tx: TenantTx,
  params: { visitaId: string; condominioId: string; pdf: Buffer; resultado: ResultadoEvaluacion },
) {
  const { visitaId, condominioId, pdf, resultado } = params
  const datos = {
    estado: resultado.estado,
    motivos: resultado.motivos,
    codigoCertificado: resultado.codigo ?? null,
    fechaEmision: resultado.fechaEmision ?? null,
    fechaCaducidad: resultado.fechaCaducidad ?? null,
    registraAntecedentes: resultado.registraAntecedentes,
    pdf: resultado.estado === "EN_REVISION" ? new Uint8Array(pdf) : null,
    revisadoPorId: null,
    revisadoEn: null,
  }
  return tx.verificacionCul.upsert({
    where: { visitaId },
    create: { visitaId, condominioId, ...datos },
    update: datos,
    select: { id: true, estado: true },
  })
}
