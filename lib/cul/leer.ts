/**
 * Lectura del texto de un Certificado Único Laboral (CUL).
 *
 * `interpretarTextoCul` es pura (recibe el texto de la primera página) para
 * poder probarla sin PDFs reales. Solo extrae lo necesario para decidir: el
 * código, el documento de identidad, las fechas y los resultados de
 * antecedentes. El resto del certificado (domicilio, trayectoria, experiencia
 * laboral) no se lee ni se guarda.
 */

export type ResultadoAntecedente = "NO_REGISTRA" | "REGISTRA" | "ACTUALIZAR" | "DESCONOCIDO"

export interface LecturaCul {
  /** El texto tiene la forma de un CUL. */
  esCul: boolean
  codigo?: string
  tipoDocumento?: string
  numeroDocumento?: string
  fechaEmision?: Date
  fechaCaducidad?: Date
  antecedentes: {
    policiales?: ResultadoAntecedente
    judiciales?: ResultadoAntecedente
    penales?: ResultadoAntecedente
  }
}

const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "setiembre", "octubre", "noviembre", "diciembre"]

/** "Abril 20, 2026 17:30" (hora de Lima, UTC-5) → Date. */
function leerFechaCul(linea: string): Date | undefined {
  const m = linea.trim().match(/^([A-Za-zÁÉÍÓÚáéíóú]+)\s+(\d{1,2}),\s*(\d{4})\s+(\d{1,2}):(\d{2})$/)
  if (!m) return undefined
  const mes = MESES.indexOf(m[1].toLowerCase().replace("septiembre", "setiembre"))
  if (mes < 0) return undefined
  return new Date(Date.UTC(+m[3], mes, +m[2], +m[4] + 5, +m[5]))
}

function clasificar(linea: string | undefined): ResultadoAntecedente {
  const t = (linea ?? "").trim()
  if (/^No registra antecedentes\.?$/i.test(t)) return "NO_REGISTRA"
  if (/requiere actualizar/i.test(t)) return "ACTUALIZAR"
  if (/^Registra antecedentes/i.test(t)) return "REGISTRA"
  return "DESCONOCIDO"
}

export function interpretarTextoCul(texto: string): LecturaCul {
  const lineas = texto.split(/\r?\n/).map((l) => l.trim()).filter(Boolean)
  const lectura: LecturaCul = { esCul: false, antecedentes: {} }

  const iTitulo = lineas.findIndex((l) => /^CERTIFICADO ÚNICO LABORAL$/i.test(l))
  const mencionaMtpe = lineas.some((l) => /Ministerio de Trabajo y Promoción del Empleo CERTIFICA/i.test(l))
  if (iTitulo < 0 || !mencionaMtpe) return lectura

  lectura.codigo = lineas.slice(iTitulo + 1, iTitulo + 4).find((l) => /^\d{8,14}$/.test(l))

  const fechas: Date[] = []
  for (let i = 0; i < lineas.length; i++) {
    const l = lineas[i]
    let m: RegExpMatchArray | null
    if ((m = l.match(/^Tipo de documento\s*:\s*(.+)$/i))) lectura.tipoDocumento = m[1].trim().toUpperCase()
    if ((m = l.match(/^N[°ºo]\.? de documento\s*:\s*([A-Za-z0-9-]+)$/i))) lectura.numeroDocumento = m[1].toUpperCase()
    const f = leerFechaCul(l)
    if (f) fechas.push(f)
    if ((m = l.match(/^ANTECEDENTES (POLICIALES|JUDICIALES|PENALES)\b/i))) {
      const clave = m[1].toLowerCase() as "policiales" | "judiciales" | "penales"
      lectura.antecedentes[clave] = clasificar(lineas[i + 1])
    }
  }
  // El certificado muestra primero la emisión y luego la caducidad.
  ;[lectura.fechaEmision, lectura.fechaCaducidad] = fechas

  lectura.esCul = Boolean(lectura.codigo && lectura.numeroDocumento)
  return lectura
}

/** Texto de la primera página de un PDF. */
export async function textoPrimeraPagina(pdf: Uint8Array): Promise<string> {
  const { getDocumentProxy, extractText } = await import("unpdf")
  const doc = await getDocumentProxy(new Uint8Array(pdf))
  const { text } = await extractText(doc, { mergePages: false })
  return text[0] ?? ""
}
