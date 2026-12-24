/**
 * Fechas en hora de Lima.
 *
 * El servidor (Vercel) corre en UTC. `new Date(año, mes, día, hora)`,
 * `setHours` o `toLocaleString` sin `timeZone` usan esa zona: una visita de las
 * 15:00 se guardaba como 15:00 UTC y el celular la mostraba a las 10:00. En el
 * servidor, usar siempre estas funciones.
 */
export const ZONA_LIMA = "America/Lima"

/** Perú no tiene horario de verano: Lima es UTC-5 todo el año. */
const OFFSET_MS = 5 * 3_600_000
const DIA_MS = 24 * 3_600_000

/** Día del calendario de Lima, "2026-12-23". */
export function diaLima(fecha: Date = new Date()): string {
  return new Date(fecha.getTime() - OFFSET_MS).toISOString().slice(0, 10)
}

/** Instante de una fecha "AAAA-MM-DD" y hora "HH:MM" de Lima. */
export function instanteLima(dia: string, hora = "00:00"): Date {
  return new Date(`${dia}T${hora}:00-05:00`)
}

/** Medianoche de Lima del día de `fecha`, desplazada `dias` días. */
export function inicioDiaLima(fecha: Date = new Date(), dias = 0): Date {
  return new Date(instanteLima(diaLima(fecha)).getTime() + dias * DIA_MS)
}

/** Último instante, en Lima, de un día "AAAA-MM-DD". */
export function finDiaLima(dia: string): Date {
  return new Date(instanteLima(dia).getTime() + DIA_MS - 1)
}

/** "15:00" en hora de Lima. */
export function horaLima(fecha: Date | string): string {
  return new Date(fecha).toLocaleTimeString("es-PE", {
    timeZone: ZONA_LIMA, hour: "2-digit", minute: "2-digit", hour12: false,
  })
}
