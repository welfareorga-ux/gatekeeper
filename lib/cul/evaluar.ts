import type { ResultadoFirma } from "./firma"
import type { LecturaCul } from "./leer"

/**
 * Decide si un CUL deja pasar al huésped sin intervención o si lo revisa la
 * administración. Es pura: no toca la base de datos ni lee archivos.
 *
 * Solo hay dos salidas automáticas:
 *   - VERIFICADO: firma válida, es un CUL, el documento coincide con la visita,
 *     está vigente durante la visita y no registra antecedentes.
 *   - EN_REVISION: cualquier otra cosa. Nunca se rechaza solo: decide una
 *     persona de la administración, que ve el motivo y el PDF.
 */

export type MotivoCul =
  | "FIRMA_INVALIDA"
  | "NO_ES_CUL"
  | "DOCUMENTO_NO_COINCIDE"
  | "VENCIDO"
  | "REGISTRA_ANTECEDENTES"
  | "INFORMACION_INCOMPLETA"

export const TEXTO_MOTIVO: Record<MotivoCul, string> = {
  FIRMA_INVALIDA: "La firma digital del Ministerio de Trabajo no es válida o el archivo fue modificado",
  NO_ES_CUL: "El archivo no parece un Certificado Único Laboral",
  DOCUMENTO_NO_COINCIDE: "El documento de identidad del certificado no coincide con el de la visita",
  VENCIDO: "El certificado vence antes de la visita (dura 3 meses)",
  REGISTRA_ANTECEDENTES: "El certificado registra antecedentes",
  INFORMACION_INCOMPLETA: "Falta algún resultado de antecedentes o pide actualizar información",
}

/**
 * Motivos que el residente puede corregir subiendo otro archivo. Los demás
 * (registra antecedentes, información incompleta) solo los ve la administración.
 */
export const MOTIVOS_CORREGIBLES: readonly MotivoCul[] = ["FIRMA_INVALIDA", "NO_ES_CUL", "DOCUMENTO_NO_COINCIDE", "VENCIDO"]

/** Textos que puede ver el residente: solo lo que él puede arreglar. */
export function avisosParaResidente(motivos: readonly string[]): string[] {
  return MOTIVOS_CORREGIBLES.filter((m) => motivos.includes(m)).map((m) => TEXTO_MOTIVO[m])
}

export interface ResultadoEvaluacion {
  estado: "VERIFICADO" | "EN_REVISION"
  motivos: MotivoCul[]
  codigo?: string
  fechaEmision?: Date
  fechaCaducidad?: Date
  /** null si no se pudo determinar. */
  registraAntecedentes: boolean | null
}

/** Mismo número aunque cambien guiones, espacios o ceros a la izquierda. */
export function mismoDocumento(a: string, b: string): boolean {
  const n = (s: string) => s.toUpperCase().replace(/[^A-Z0-9]/g, "").replace(/^0+/, "")
  return n(a) !== "" && n(a) === n(b)
}

function sumarMeses(fecha: Date, meses: number): Date {
  const d = new Date(fecha)
  d.setUTCMonth(d.getUTCMonth() + meses)
  return d
}

export function evaluarCul(params: {
  firma: ResultadoFirma
  lectura: LecturaCul
  documentoVisita: string
  /** Hasta cuándo debe estar vigente: el fin de la visita. */
  vigenteHasta: Date
  ahora?: Date
}): ResultadoEvaluacion {
  const { firma, lectura, documentoVisita, vigenteHasta } = params
  const ahora = params.ahora ?? new Date()
  const motivos: MotivoCul[] = []

  if (!firma.valida) motivos.push("FIRMA_INVALIDA")
  if (!lectura.esCul) motivos.push("NO_ES_CUL")

  if (lectura.numeroDocumento && !mismoDocumento(lectura.numeroDocumento, documentoVisita)) {
    motivos.push("DOCUMENTO_NO_COINCIDE")
  }

  // La fecha de la firma es la confiable; la del texto sirve si no hay firma.
  const fechaEmision = firma.valida && firma.fechaFirma ? firma.fechaFirma : lectura.fechaEmision
  const fechaCaducidad = fechaEmision ? sumarMeses(fechaEmision, 3) : lectura.fechaCaducidad
  if (!fechaCaducidad || fechaCaducidad < vigenteHasta || fechaCaducidad < ahora) motivos.push("VENCIDO")

  const { policiales, judiciales, penales } = lectura.antecedentes
  // La PNP no informa a extranjeros: solo se exige a quien tiene DNI.
  const exigePolicial = !lectura.tipoDocumento || /\bDNI\b|IDENTIDAD/.test(lectura.tipoDocumento)
  const exigidos = [judiciales, penales, ...(exigePolicial || policiales ? [policiales] : [])]

  let registraAntecedentes: boolean | null = false
  if (exigidos.some((r) => r === "REGISTRA")) {
    registraAntecedentes = true
    motivos.push("REGISTRA_ANTECEDENTES")
  }
  if (exigidos.some((r) => r !== "NO_REGISTRA" && r !== "REGISTRA")) {
    if (!registraAntecedentes) registraAntecedentes = null
    if (lectura.esCul) motivos.push("INFORMACION_INCOMPLETA")
  }

  return {
    estado: motivos.length === 0 ? "VERIFICADO" : "EN_REVISION",
    motivos,
    codigo: lectura.codigo,
    fechaEmision,
    fechaCaducidad,
    registraAntecedentes,
  }
}
