import type { TenantTx } from "@/lib/tenant"
import { LIMITES_GRATIS, filtroPaqueteVigente, inicioMesLima, limiteUsuarios } from "@/lib/limites-plan"

/**
 * Reserva de cupos del plan contra los contadores acumulativos de `Condominio`.
 *
 * Cada reserva es UN `updateMany` con la condición del límite en el `WHERE`:
 * Postgres bloquea la fila y reevalúa la condición, así que dos altas
 * simultáneas no pueden pasar ambas el último cupo. Se llaman dentro de la misma
 * transacción que crea el usuario o la visita: si esa creación falla, el cupo
 * vuelve con el rollback.
 *
 * En Pro los contadores también suben (sin condición), para que una cuenta que
 * vuelva a Gratis no arranque de cero.
 */

/** Devuelve `false` si el plan ya no admite otro usuario de ese rol. */
export async function reservarCupoUsuario(
  tx: TenantTx,
  condominioId: string,
  plan: string,
  rol: "RESIDENTE" | "VIGILANTE",
): Promise<boolean> {
  const limite = limiteUsuarios(plan, rol)
  const conLimite = limite !== Infinity

  const { count } = rol === "RESIDENTE"
    ? await tx.condominio.updateMany({
        where: { id: condominioId, ...(conLimite ? { residentesCreados: { lt: limite } } : {}) },
        data: { residentesCreados: { increment: 1 } },
      })
    : await tx.condominio.updateMany({
        where: { id: condominioId, ...(conLimite ? { vigilantesCreados: { lt: limite } } : {}) },
        data: { vigilantesCreados: { increment: 1 } },
      })

  return count === 1
}

/**
 * Devuelve `false` si el plan Gratis ya agotó las visitas del mes Y no le queda
 * saldo extra vigente. El saldo extra solo se toca cuando se acabaron las
 * visitas del mes, y solo mientras no haya vencido.
 */
export async function reservarCupoVisita(
  tx: TenantTx,
  condominioId: string,
  plan: string,
  ahora: Date = new Date(),
): Promise<boolean> {
  const inicio = inicioMesLima(ahora)

  // Primer registro del mes: reinicia el contador. Si dos peticiones llegan a
  // la vez, la segunda ya no cumple el WHERE y no vuelve a ponerlo en cero.
  await tx.condominio.updateMany({
    where: { id: condominioId, OR: [{ visitasMesInicio: null }, { visitasMesInicio: { lt: inicio } }] },
    data: { visitasMesInicio: inicio, visitasMes: 0 },
  })

  const { count } = await tx.condominio.updateMany({
    where: {
      id: condominioId,
      ...(plan === "GRATIS" ? { visitasMes: { lt: LIMITES_GRATIS.visitasPorMes } } : {}),
    },
    data: { visitasMes: { increment: 1 } },
  })
  if (count === 1) return true

  const extra = await tx.condominio.updateMany({
    where: { id: condominioId, visitasExtra: { gt: 0 }, ...filtroPaqueteVigente(ahora) },
    data: { visitasExtra: { decrement: 1 } },
  })
  return extra.count === 1
}

/**
 * Abona un paquete de visitas extra. Si el saldo que había ya venció, primero lo
 * pone en cero; si sigue vigente, se suma y todo el saldo toma el plazo nuevo.
 * Devuelve el saldo resultante.
 */
export async function abonarPaqueteVisitas(
  tx: TenantTx,
  condominioId: string,
  visitas: number,
  ahora: Date = new Date(),
): Promise<number> {
  // `NOT` no alcanza a las filas con la fecha en NULL: van aparte.
  await tx.condominio.updateMany({
    where: { id: condominioId, OR: [{ visitasExtraInicio: null }, { NOT: filtroPaqueteVigente(ahora) }] },
    data: { visitasExtra: 0 },
  })

  const actualizado = await tx.condominio.update({
    where: { id: condominioId },
    data: { visitasExtra: { increment: visitas }, visitasExtraInicio: ahora },
    select: { visitasExtra: true },
  })
  return actualizado.visitasExtra
}
