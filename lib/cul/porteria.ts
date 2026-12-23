import type { EstadoCul, PlanType } from "@prisma/client"

/**
 * Lo que la portería necesita saber del CUL de una visita, sin datos sensibles.
 * null = la visita no necesita CUL (no es huésped temporal o la organización
 * no lo exige).
 */
export type EstadoCulPorteria = "FALTA" | EstadoCul | null

/**
 * El CUL es una opción del plan Pro: hace falta el interruptor de la
 * organización (exigirCul) Y el plan. Única regla para todo el sistema.
 */
export function culActivo(condominio: { exigirCul: boolean; plan: PlanType } | null | undefined): boolean {
  return Boolean(condominio?.exigirCul && condominio.plan === "PRO")
}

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
    // El mismo texto para "pendiente" y "no autorizado": el vigilante no debe
    // poder deducir el motivo. Quien tiene el detalle es el residente anfitrión.
    case "FALTA":
      return "No puede ingresar todavía: falta su certificado (CUL). El residente que lo registró debe subirlo."
    case "EN_REVISION":
    case "RECHAZADO":
      return "No puede ingresar todavía. El residente que lo registró puede ver qué falta."
    default:
      return null
  }
}

/** Selección de Prisma para calcular el estado en las búsquedas de portería. */
export const SELECT_CUL_PORTERIA = { select: { estado: true } } as const

type ConCul = { esHuespedTemporal: boolean; verificacionCul?: { estado: EstadoCul } | null }
type TxCondominio = { condominio: { findUnique: (args: { where: { id: string }; select: { exigirCul: true; plan: true } }) => Promise<{ exigirCul: boolean; plan: PlanType } | null> } }

/**
 * Reemplaza la verificación completa por el estado que ve la portería (`cul`).
 * Así las búsquedas del vigilante nunca devuelven motivos ni fechas del CUL.
 */
export async function anotarCulPorteria<T extends ConCul>(tx: TxCondominio, condominioId: string, visitas: T[]) {
  const condominio = await tx.condominio.findUnique({ where: { id: condominioId }, select: { exigirCul: true, plan: true } })
  const exigir = culActivo(condominio)
  return visitas.map(({ verificacionCul, ...resto }) => ({
    ...resto,
    cul: estadoCulPorteria(exigir, { esHuespedTemporal: resto.esHuespedTemporal, verificacionCul }),
  }))
}
