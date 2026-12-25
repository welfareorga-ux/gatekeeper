import { describe, it, expect } from "vitest"
import {
  corteConservarEmpresas, fechaCorteHistorial, fechaLimaTexto, finGraciaCobro, inicioMesLima, limiteUsuarios,
  filtroPaqueteVigente, saldoExtraVigente, vencimientoPaquete, visitasUsadasEsteMes, LIMITES_GRATIS,
} from "./limites-plan"

describe("inicioMesLima", () => {
  it("devuelve el día 1 a las 00:00 de Lima (05:00 UTC)", () => {
    expect(inicioMesLima(new Date("2026-09-14T15:00:00Z")).toISOString()).toBe("2026-09-01T05:00:00.000Z")
  })

  it("la noche del último día en Lima sigue siendo el mes anterior aunque en UTC ya sea el siguiente", () => {
    // 30 sep 22:00 en Lima = 1 oct 03:00 UTC
    expect(inicioMesLima(new Date("2026-10-01T03:00:00Z")).toISOString()).toBe("2026-09-01T05:00:00.000Z")
  })

  it("a medianoche del día 1 en Lima ya empieza el mes nuevo", () => {
    expect(inicioMesLima(new Date("2026-10-01T05:00:00Z")).toISOString()).toBe("2026-10-01T05:00:00.000Z")
  })

  it("cruza el cambio de año", () => {
    // 31 dic 23:30 en Lima = 1 ene 04:30 UTC
    expect(inicioMesLima(new Date("2027-01-01T04:30:00Z")).toISOString()).toBe("2026-12-01T05:00:00.000Z")
    expect(inicioMesLima(new Date("2027-01-01T05:00:00Z")).toISOString()).toBe("2027-01-01T05:00:00.000Z")
  })
})

describe("plazos de gracia y conservación de empresas", () => {
  it("la gracia de un cobro fallido dura 5 días", () => {
    expect(finGraciaCobro(new Date("2026-09-15T18:00:00Z")).toISOString()).toBe("2026-09-20T18:00:00.000Z")
  })

  it("las empresas se conservan 30 días tras pasar a Gratis", () => {
    expect(corteConservarEmpresas(new Date("2026-10-15T12:00:00Z")).toISOString()).toBe("2026-09-15T12:00:00.000Z")
  })

  it("la fecha para correos va en hora de Lima", () => {
    // 21 set 02:00 UTC = 20 set 21:00 en Lima
    expect(fechaLimaTexto(new Date("2026-09-21T02:00:00Z"))).toBe("20 de setiembre")
  })
})

describe("fechaCorteHistorial", () => {
  it("conserva exactamente los últimos 30 días", () => {
    expect(fechaCorteHistorial(new Date("2026-09-14T15:00:00Z")).toISOString()).toBe("2026-08-15T15:00:00.000Z")
  })
})

describe("visitasUsadasEsteMes", () => {
  const ahora = new Date("2026-09-14T15:00:00Z")

  it("usa el contador si es del mes en curso", () => {
    expect(visitasUsadasEsteMes({ visitasMes: 7, visitasMesInicio: new Date("2026-09-01T05:00:00Z") }, ahora)).toBe(7)
  })

  it("un contador de un mes anterior cuenta como cero", () => {
    expect(visitasUsadasEsteMes({ visitasMes: 12, visitasMesInicio: new Date("2026-08-01T05:00:00Z") }, ahora)).toBe(0)
  })

  it("sin contador iniciado cuenta como cero", () => {
    expect(visitasUsadasEsteMes({ visitasMes: 0, visitasMesInicio: null }, ahora)).toBe(0)
  })
})

describe("paquete de visitas extra", () => {
  // 24 dic 2026, 15:00 en Lima: sirve hasta terminar el 13 de enero.
  const compra = new Date("2026-12-24T20:00:00Z")
  const saldo = (inicio: Date | null, ahora: string) =>
    saldoExtraVigente({ visitasExtra: 20, visitasExtraInicio: inicio }, new Date(ahora))

  it("dura 20 días desde la compra aunque cambie el mes", () => {
    expect(fechaLimaTexto(vencimientoPaquete(compra))).toBe("13 de enero")
    expect(saldo(compra, "2026-12-24T20:00:01Z")).toBe(20)
    expect(saldo(compra, "2027-01-14T04:59:59Z")).toBe(20)
    expect(saldo(compra, "2027-01-14T05:00:00Z")).toBe(0)
  })

  it("cuenta el día de Lima en compras de noche", () => {
    // 24 dic 22:00 en Lima = 25 dic 03:00 UTC
    expect(fechaLimaTexto(vencimientoPaquete(new Date("2026-12-25T03:00:00Z")))).toBe("13 de enero")
  })

  it("sin compra no hay saldo", () => {
    expect(saldo(null, "2026-12-24T20:00:00Z")).toBe(0)
  })

  it("un paquete vendido con la regla anterior vence a fin de mes", () => {
    const antiguo = new Date("2026-12-01T05:00:00Z")
    expect(fechaLimaTexto(vencimientoPaquete(antiguo))).toBe("31 de diciembre")
    expect(saldo(antiguo, "2027-01-01T04:59:59Z")).toBe(20)
    expect(saldo(antiguo, "2027-01-01T05:00:00Z")).toBe(0)
  })

  it("la condición SQL coincide con el vencimiento mostrado", () => {
    const cumple = (inicio: Date, ahora: Date) => filtroPaqueteVigente(ahora).OR.some(({ visitasExtraInicio: c }) =>
      c instanceof Date ? c.getTime() === inicio.getTime() : inicio >= c.gte)
    for (const inicio of [compra, new Date("2026-12-25T03:00:00Z"), new Date("2026-12-01T05:00:00Z")]) {
      for (let h = 0; h < 24 * 45; h++) {
        const ahora = new Date(inicio.getTime() + h * 3_600_000)
        expect(cumple(inicio, ahora)).toBe(vencimientoPaquete(inicio) >= ahora)
      }
    }
  })
})

describe("limiteUsuarios", () => {
  it("aplica los límites del plan Gratis", () => {
    expect(limiteUsuarios("GRATIS", "RESIDENTE")).toBe(LIMITES_GRATIS.residentes)
    expect(limiteUsuarios("GRATIS", "VIGILANTE")).toBe(LIMITES_GRATIS.vigilantes)
  })

  it("Pro no tiene límite comercial", () => {
    expect(limiteUsuarios("PRO", "RESIDENTE")).toBe(Infinity)
    expect(limiteUsuarios("PRO", "VIGILANTE")).toBe(Infinity)
  })
})
