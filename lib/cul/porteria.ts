import type { EstadoCul } from "@prisma/client"

/**
 * Lo que la portería necesita saber del CUL de una visita, sin datos sensibles.
 * null = la visita no necesita CUL (no es huésped temporal o la organización
 * no lo exige).
 */
export type EstadoCulPorteria = "FALTA" | EstadoCul | null

export function estadoCulPorteria(
  exigirCul: boolean,
  visita: { esHuespedTemporal: boolean; verificacionCul?: { estado: EstadoCul } | null },
): EstadoCulPorteria {
  if (!exigirCul || !visita.esHuespedTemporal) return null
  return visita.verificacionCul?.estado ?? "FALTA"
}

export function culPermiteIngreso(estado: EstadoCulPorteria): boolean {
  return estado === null || estado === "VERIFICADO" || estado === "APROBADO"
}

/** Mensaje para el vigilante cuando el CUL impide el ingreso. */
export function mensajeCulPorteria(estado: EstadoCulPorteria): string | null {
  switch (estado) {
    case "FALTA":
      return "Huésped temporal sin certificado (CUL). No autorizar: el residente debe subirlo."
    case "EN_REVISION":
      return "Certificado pendiente: consultar con la administración antes de dejar pasar."
    case "RECHAZADO":
      return "La administración no autorizó el ingreso de este huésped."
    default:
      return null
  }
}

/** Selección de Prisma para calcular el estado en las búsquedas de portería. */
export const SELECT_CUL_PORTERIA = { select: { estado: true } } as const

type ConCul = { esHuespedTemporal: boolean; verificacionCul?: { estado: EstadoCul } | null }
type TxCondominio = { condominio: { findUnique: (args: { where: { id: string }; select: { exigirCul: true } }) => Promise<{ exigirCul: boolean } | null> } }

/**
 * Reemplaza la verificación completa por el estado que ve la portería (`cul`).
 * Así las búsquedas del vigilante nunca devuelven motivos ni fechas del CUL.
 */
export async function anotarCulPorteria<T extends ConCul>(tx: TxCondominio, condominioId: string, visitas: T[]) {
  const condominio = await tx.condominio.findUnique({ where: { id: condominioId }, select: { exigirCul: true } })
  const exigir = Boolean(condominio?.exigirCul)
  return visitas.map(({ verificacionCul, ...resto }) => ({
    ...resto,
    cul: estadoCulPorteria(exigir, { esHuespedTemporal: resto.esHuespedTemporal, verificacionCul }),
  }))
}
