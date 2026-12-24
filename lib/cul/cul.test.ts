import { describe, it, expect } from "vitest"
import { existsSync, readFileSync } from "node:fs"
import { interpretarTextoCul } from "./leer"
import { evaluarCul, mismoDocumento, avisosParaResidente, noEsCertificado } from "./evaluar"
import { verificarFirmaCul, type ResultadoFirma } from "./firma"
import { normalizarDocumento, errorDocumento, variantesBusqueda, busquedaDocumentoValida } from "../validations/documento"
import { nuevaVisitaSchema } from "../validations/visita"

// Texto con la misma forma que extrae unpdf de un CUL real, con datos inventados.
function textoCul(opciones: {
  tipo?: string
  numero?: string
  policiales?: string | null
  judiciales?: string
  penales?: string
} = {}): string {
  const {
    tipo = "DNI",
    numero = "45678912",
    policiales = "No registra antecedentes.",
    judiciales = "No registra antecedentes.",
    penales = "No registra antecedentes.",
  } = opciones
  return [
    "CERTIFICADO ÚNICO LABORAL",
    "20260000001",
    "El Ministerio de Trabajo y Promoción del Empleo CERTIFICA que en la Plataforma Nacional de Interoperabilidad y el",
    "Sistema de Planillas Electrónicas se registra la siguiente información:",
    "Nombres ANA",
    "PRUEBA EJEMPLO",
    ":",
    "Apellidos :",
    "Fecha de nacimiento : 01/01/1990",
    `Tipo de documento : ${tipo}`,
    `N° de documento : ${numero}`,
    "Diciembre 10, 2026 09:15",
    "Marzo 10, 2027 09:15",
    "Vigencia: 3 meses",
    "IDENTIDAD: Fuente - RENIEC",
    "Fecha de emisión:",
    "Fecha de caducidad:",
    ...(policiales === null ? [] : ["ANTECEDENTES POLICIALES: Fuente - PNP", policiales]),
    "ANTECEDENTES JUDICIALES: Fuente - INPE",
    judiciales,
    "ANTECEDENTES PENALES: Fuente – Poder Judicial",
    penales,
    "EXPERIENCIA LABORAL: Fuente - Planillas Electrónicas",
  ].join("\n")
}

const firmaOk: ResultadoFirma = { valida: true, fechaFirma: new Date("2026-12-10T14:15:00Z") }
const ahora = new Date("2026-12-22T15:00:00Z")
const finVisita = new Date("2026-12-28T23:00:00Z")

describe("interpretarTextoCul", () => {
  it("lee código, documento, fechas y antecedentes", () => {
    const l = interpretarTextoCul(textoCul())
    expect(l.esCul).toBe(true)
    expect(l.codigo).toBe("20260000001")
    expect(l.tipoDocumento).toBe("DNI")
    expect(l.numeroDocumento).toBe("45678912")
    expect(l.fechaEmision?.toISOString()).toBe("2026-12-10T14:15:00.000Z")
    expect(l.fechaCaducidad?.toISOString()).toBe("2027-03-10T14:15:00.000Z")
    expect(l.antecedentes).toEqual({ policiales: "NO_REGISTRA", judiciales: "NO_REGISTRA", penales: "NO_REGISTRA" })
  })

  it("clasifica resultados distintos de «No registra»", () => {
    const l = interpretarTextoCul(textoCul({ penales: "Registra antecedentes.", judiciales: "Se requiere actualizar esta información" }))
    expect(l.antecedentes.penales).toBe("REGISTRA")
    expect(l.antecedentes.judiciales).toBe("ACTUALIZAR")
  })

  it("no confunde otro documento con un CUL", () => {
    expect(interpretarTextoCul("FACTURA ELECTRÓNICA\nRUC 20123456789").esCul).toBe(false)
  })
})

describe("evaluarCul", () => {
  const evaluar = (texto: string, extra: Partial<Parameters<typeof evaluarCul>[0]> = {}) =>
    evaluarCul({ firma: firmaOk, lectura: interpretarTextoCul(texto), documentoVisita: "45678912", vigenteHasta: finVisita, ahora, ...extra })

  it("verifica un CUL limpio, vigente y del mismo DNI", () => {
    const r = evaluar(textoCul())
    expect(r.estado).toBe("VERIFICADO")
    expect(r.motivos).toEqual([])
    expect(r.registraAntecedentes).toBe(false)
  })

  it("manda a revisión si registra antecedentes", () => {
    const r = evaluar(textoCul({ penales: "Registra antecedentes." }))
    expect(r.estado).toBe("EN_REVISION")
    expect(r.motivos).toContain("REGISTRA_ANTECEDENTES")
    expect(r.registraAntecedentes).toBe(true)
  })

  it("manda a revisión si el DNI no coincide", () => {
    expect(evaluar(textoCul(), { documentoVisita: "11111111" }).motivos).toContain("DOCUMENTO_NO_COINCIDE")
  })

  it("manda a revisión si vence antes del fin de la visita", () => {
    expect(evaluar(textoCul(), { vigenteHasta: new Date("2027-04-01T00:00:00Z") }).motivos).toContain("VENCIDO")
  })

  it("manda a revisión si la firma no es válida", () => {
    const r = evaluar(textoCul(), { firma: { valida: false, motivo: "x" } })
    expect(r.estado).toBe("EN_REVISION")
    expect(r.motivos).toContain("FIRMA_INVALIDA")
  })

  it("exige antecedentes policiales al DNI, no al carné de extranjería", () => {
    expect(evaluar(textoCul({ policiales: null })).motivos).toContain("INFORMACION_INCOMPLETA")
    const ce = evaluar(textoCul({ policiales: null, tipo: "CARNE DE EXTRANJERIA", numero: "001234567" }), { documentoVisita: "1234567" })
    expect(ce.estado).toBe("VERIFICADO")
  })

  it("compara el tipo de documento cuando la visita lo indica", () => {
    const ce = textoCul({ policiales: null, tipo: "CARNE DE EXTRANJERIA", numero: "045678912" })
    expect(evaluar(ce, { documentoVisita: "045678912", tipoDocumentoVisita: "CE" }).estado).toBe("VERIFICADO")
    expect(evaluar(ce, { documentoVisita: "045678912", tipoDocumentoVisita: "DNI" }).motivos).toContain("DOCUMENTO_NO_COINCIDE")
    expect(evaluar(textoCul(), { tipoDocumentoVisita: "CE" }).motivos).toContain("DOCUMENTO_NO_COINCIDE")
  })

  it("manda a revisión si pide actualizar información", () => {
    expect(evaluar(textoCul({ judiciales: "Se requiere actualizar esta información" })).motivos).toContain("INFORMACION_INCOMPLETA")
  })
})

describe("noEsCertificado", () => {
  const motivos = (texto: string, firma: ResultadoFirma) =>
    evaluarCul({ firma, lectura: interpretarTextoCul(texto), documentoVisita: "45678912", vigenteHasta: finVisita, ahora }).motivos
  const sinFirma: ResultadoFirma = { valida: false, motivo: "x" }

  it("no recibe un PDF cualquiera", () => {
    expect(noEsCertificado(motivos("Brochure de Gatekeeper", sinFirma))).toBe(true)
    expect(noEsCertificado(motivos("", sinFirma))).toBe(true)
  })
  it("sí recibe un CUL con observaciones: lo revisa la administración", () => {
    expect(noEsCertificado(motivos(textoCul(), sinFirma))).toBe(false)
    expect(noEsCertificado(motivos("formato nuevo", firmaOk))).toBe(false)
    expect(noEsCertificado(motivos(textoCul({ penales: "Registra antecedentes." }), firmaOk))).toBe(false)
  })
})

describe("mismoDocumento", () => {
  it("ignora ceros a la izquierda y separadores", () => {
    expect(mismoDocumento("001234567", "1234567")).toBe(true)
    expect(mismoDocumento("4567-8912", "45678912")).toBe(true)
    expect(mismoDocumento("45678912", "45678913")).toBe(false)
    expect(mismoDocumento("", "")).toBe(false)
  })
})

describe("verificarFirmaCul", () => {
  it("rechaza un PDF sin firma", () => {
    expect(verificarFirmaCul(Buffer.from("%PDF-1.4\n%%EOF")).valida).toBe(false)
  })

  // Con un CUL real (no se versiona: tiene datos personales).
  // CUL_MUESTRA=ruta/al.pdf npx vitest run lib/cul
  const muestra = process.env.CUL_MUESTRA
  it.runIf(muestra && existsSync(muestra))("valida la firma de un CUL real y detecta un cambio de un byte", () => {
    const pdf = readFileSync(muestra!)
    expect(verificarFirmaCul(pdf).valida).toBe(true)
    const alterado = Buffer.from(pdf)
    alterado[1000] ^= 1
    expect(verificarFirmaCul(alterado).valida).toBe(false)
  })
})

describe("avisosParaResidente", () => {
  it("en revisión explica qué hacer y marca si se puede corregir", () => {
    const r = avisosParaResidente("EN_REVISION", ["VENCIDO", "REGISTRA_ANTECEDENTES"])
    expect(r.corregible).toBe(true)
    expect(r.avisos).toHaveLength(2)
    expect(r.avisos[0]).toMatch(/súbelo/)
    expect(r.avisos[1]).toMatch(/registra antecedentes.*administración decidirá/)
  })
  it("solo antecedentes no es corregible", () => {
    expect(avisosParaResidente("EN_REVISION", ["REGISTRA_ANTECEDENTES"]).corregible).toBe(false)
  })
  it("ya decidido muestra el motivo sin instrucciones", () => {
    expect(avisosParaResidente("RECHAZADO", ["REGISTRA_ANTECEDENTES"]).avisos).toEqual(["El certificado registra antecedentes"])
  })
  it("verificado no muestra avisos", () => {
    expect(avisosParaResidente("VERIFICADO", []).avisos).toEqual([])
  })
})

describe("documento del visitante", () => {
  it("normaliza el carné de extranjería a 9 dígitos y deja el DNI igual", () => {
    expect(normalizarDocumento("CE", "1234567")).toBe("001234567")
    expect(normalizarDocumento("CE", "001234567")).toBe("001234567")
    expect(normalizarDocumento("DNI", "45678912")).toBe("45678912")
  })
  it("valida según el tipo", () => {
    expect(errorDocumento("DNI", "45678912")).toBeNull()
    expect(errorDocumento("DNI", "001234567")).not.toBeNull()
    expect(errorDocumento("CE", "001234567")).toBeNull()
    expect(errorDocumento("CE", "12345")).not.toBeNull()
  })
  it("en portería busca también con los ceros que se omitieron", () => {
    expect(variantesBusqueda("1234567")).toEqual(["1234567", "001234567"])
    expect(variantesBusqueda("45678912")).toEqual(["45678912", "045678912"])
    expect(variantesBusqueda("001234567")).toEqual(["001234567"])
    expect(busquedaDocumentoValida("12345")).toBe(false)
  })
  it("el formulario acepta CE y sigue exigiendo 8 dígitos al DNI", () => {
    const base = { nombreVisitante: "Ana Prueba", motivoVisita: "Visita", fechaProgramada: "2026-12-23", horaInicio: "08:00", horaFin: "10:00" }
    expect(nuevaVisitaSchema.safeParse({ ...base, dniVisitante: "001234567", tipoDocumentoVisitante: "CE" }).success).toBe(true)
    expect(nuevaVisitaSchema.safeParse({ ...base, dniVisitante: "001234567" }).success).toBe(false)
    expect(nuevaVisitaSchema.safeParse({ ...base, dniVisitante: "45678912" }).success).toBe(true)
  })
})
