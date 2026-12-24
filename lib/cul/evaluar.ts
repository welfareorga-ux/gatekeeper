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
 *
 * Aparte, `noEsCertificado` detecta los archivos que ni siquiera son un CUL (un
 * PDF equivocado): esos no se reciben y el residente adjunta el correcto.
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
 * El archivo no es un CUL: ni lleva la firma del Ministerio ni se lee como tal.
 * Se exigen las dos cosas para no bloquear un certificado auténtico si algún día
 * cambia el formato (firma válida) o la firma (texto válido): esos van a revisión.
 */
export function noEsCertificado(motivos: readonly string[]): boolean {
  return motivos.includes("NO_ES_CUL") && motivos.includes("FIRMA_INVALIDA")
}

export const MENSAJE_NO_ES_CUL =
  "Este archivo no es un Certificado Único Laboral. Adjunta el PDF original que el huésped descargó de gob.pe (no sirve una foto ni un escaneo)"

/** Motivos que el residente puede corregir subiendo otro archivo. */
export const MOTIVOS_CORREGIBLES: readonly MotivoCul[] = ["FIRMA_INVALIDA", "NO_ES_CUL", "DOCUMENTO_NO_COINCIDE", "VENCIDO"]

/** Motivos que solo puede resolver la administración. */
const MOTIVOS_ADMINISTRACION: readonly MotivoCul[] = ["REGISTRA_ANTECEDENTES", "INFORMACION_INCOMPLETA"]

const QUE_HACER_ADMINISTRACION: Partial<Record<MotivoCul, string>> = {
  REGISTRA_ANTECEDENTES: "La administración decidirá si autoriza el ingreso",
  INFORMACION_INCOMPLETA: "La administración debe revisarlo; no hay nada que corregir por tu parte",
}

/**
 * Lo que ve el residente que registró al huésped. El huésped autoriza en el
 * consentimiento que su anfitrión conozca el resultado, incluso si registra
 * antecedentes; nadie más lo ve (ni vigilancia ni otros residentes).
 *
 * - En revisión: cada motivo con lo que toca hacer.
 * - Ya decidido: solo los motivos, para que se distinga por qué se revisó.
 */
export function avisosParaResidente(estado: string, motivos: readonly string[]): { avisos: string[]; corregible: boolean } {
  const corregibles = MOTIVOS_CORREGIBLES.filter((m) => motivos.includes(m))
  const deAdministracion = MOTIVOS_ADMINISTRACION.filter((m) => motivos.includes(m))
  if (estado === "EN_REVISION") {
    return {
      avisos: [
        ...corregibles.map((m) => `${TEXTO_MOTIVO[m]}. Pide al huésped uno nuevo y súbelo`),
        ...deAdministracion.map((m) => `${TEXTO_MOTIVO[m]}. ${QUE_HACER_ADMINISTRACION[m]}`),
      ],
      corregible: corregibles.length > 0,
    }
  }
  if (estado === "APROBADO" || estado === "RECHAZADO") {
    return { avisos: [...corregibles, ...deAdministracion].map((m) => TEXTO_MOTIVO[m]), corregible: false }
  }
  return { avisos: [], corregible: false }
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

/** Tipo de documento que declara el certificado, si se reconoce. */
function tipoDocumentoCul(texto: string | undefined): "DNI" | "CE" | undefined {
  if (!texto) return undefined
  if (/EXTRANJER/.test(texto)) return "CE"
  if (/\bDNI\b|IDENTIDAD/.test(texto)) return "DNI"
  return undefined
}

export function evaluarCul(params: {
  firma: ResultadoFirma
  lectura: LecturaCul
  documentoVisita: string
  /** Tipo registrado en la visita; si no se indica, solo se compara el número. */
  tipoDocumentoVisita?: "DNI" | "CE"
  /** Hasta cuándo debe estar vigente: el fin de la visita. */
  vigenteHasta: Date
  ahora?: Date
}): ResultadoEvaluacion {
  const { firma, lectura, documentoVisita, vigenteHasta } = params
  const ahora = params.ahora ?? new Date()
  const motivos: MotivoCul[] = []

  if (!firma.valida) motivos.push("FIRMA_INVALIDA")
  if (!lectura.esCul) motivos.push("NO_ES_CUL")

  const tipoCul = tipoDocumentoCul(lectura.tipoDocumento)
  const otroTipo = Boolean(params.tipoDocumentoVisita && tipoCul && tipoCul !== params.tipoDocumentoVisita)
  if (otroTipo || (lectura.numeroDocumento && !mismoDocumento(lectura.numeroDocumento, documentoVisita))) {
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
