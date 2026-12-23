/**
 * Documento de identidad del visitante: DNI (peruanos) o carné de extranjería
 * (extranjeros residentes). El pasaporte no se admite: con él no se puede
 * sacar el Certificado Único Laboral.
 */

export const TIPOS_DOCUMENTO = ["DNI", "CE"] as const
export type TipoDocumentoVisitante = (typeof TIPOS_DOCUMENTO)[number]

/** Etiqueta corta para tarjetas y listas: "DNI 12345678" / "CE 001234567". */
export const ETIQUETA_DOCUMENTO: Record<TipoDocumentoVisitante, string> = { DNI: "DNI", CE: "CE" }

/** Nombre completo para formularios. */
export const NOMBRE_DOCUMENTO: Record<TipoDocumentoVisitante, string> = {
  DNI: "DNI",
  CE: "Carné de extranjería",
}

/** El carné de extranjería tiene 9 dígitos (con ceros a la izquierda). */
const LARGO_CE = 9

/** Deja solo dígitos y completa los ceros a la izquierda que se omiten en el CE. */
export function normalizarDocumento(tipo: TipoDocumentoVisitante, numero: string): string {
  const d = numero.replace(/\D/g, "")
  return tipo === "CE" && d.length > 0 && d.length < LARGO_CE ? d.padStart(LARGO_CE, "0") : d
}

/** Mensaje de error, o null si el número es válido para su tipo. */
export function errorDocumento(tipo: TipoDocumentoVisitante, numero: string): string | null {
  const d = numero.replace(/\D/g, "")
  if (tipo === "DNI") return /^\d{8}$/.test(d) ? null : "El DNI debe tener exactamente 8 dígitos"
  return /^\d{6,12}$/.test(d) ? null : "El carné de extranjería tiene 9 dígitos"
}

/**
 * Números a buscar en portería. El vigilante no elige el tipo: escribe lo que
 * ve en el documento. Si omite los ceros iniciales de un CE, se buscan también.
 */
export function variantesBusqueda(numero: string): string[] {
  const d = numero.replace(/\D/g, "")
  const variantes = new Set([d])
  if (d.length < LARGO_CE) variantes.add(d.padStart(LARGO_CE, "0"))
  return Array.from(variantes)
}

/** Lo que escribe el vigilante: DNI (8) o CE (6 a 12 dígitos). */
export function busquedaDocumentoValida(numero: string): boolean {
  return /^\d{6,12}$/.test(numero)
}
