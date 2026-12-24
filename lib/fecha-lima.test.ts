import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { diaLima, finDiaLima, horaLima, inicioDiaLima, instanteLima } from "./fecha-lima"
import { formatFechaHora } from "./utils"

// Debe dar lo mismo en Vercel (UTC) que en una PC en Lima.
describe.each(["UTC", "America/Lima"])("hora de Lima con el servidor en %s", (tz) => {
  beforeEach(() => { vi.stubEnv("TZ", tz) })
  afterEach(() => { vi.unstubAllEnvs() })

  it("una visita de las 15:00 se guarda y se muestra a las 15:00", () => {
    const d = instanteLima("2026-12-23", "15:00")
    expect(d.toISOString()).toBe("2026-12-23T20:00:00.000Z")
    expect(horaLima(d)).toBe("15:00")
    expect(formatFechaHora(d)).toContain("15:00")
    expect(formatFechaHora(d)).toContain("23/12/2026")
  })

  it("después de las 19:00 el día sigue siendo el mismo", () => {
    const noche = new Date("2026-12-24T01:30:00Z") // 23 dic, 20:30 en Lima
    expect(diaLima(noche)).toBe("2026-12-23")
    expect(inicioDiaLima(noche).toISOString()).toBe("2026-12-23T05:00:00.000Z")
    expect(inicioDiaLima(noche, -1).toISOString()).toBe("2026-12-22T05:00:00.000Z")
  })

  it("el fin del día incluye hasta el último instante de Lima", () => {
    expect(finDiaLima("2026-12-23").toISOString()).toBe("2026-12-24T04:59:59.999Z")
  })
})
