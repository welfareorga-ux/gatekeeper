import { describe, it, expect } from "vitest"
import { anotarCulPorteria, culActivo } from "./porteria"

describe("culActivo: el CUL es una opción del plan Pro", () => {
  it("solo se activa con plan Pro y el interruptor encendido", () => {
    expect(culActivo({ plan: "PRO", exigirCul: true })).toBe(true)
    expect(culActivo({ plan: "PRO", exigirCul: false })).toBe(false)
    expect(culActivo({ plan: "GRATIS", exigirCul: true })).toBe(false)
    expect(culActivo(null)).toBe(false)
  })

  it("en la portería, un huésped sin CUL solo queda bloqueado en Pro", async () => {
    const visitas = [{ esHuespedTemporal: true, verificacionCul: null }]
    const tx = (plan: "PRO" | "GRATIS") => ({ condominio: { findUnique: async () => ({ exigirCul: true, plan }) } })
    expect((await anotarCulPorteria(tx("PRO"), "c", visitas))[0].cul).toBe("FALTA")
    expect((await anotarCulPorteria(tx("GRATIS"), "c", visitas))[0].cul).toBeNull()
  })
})
