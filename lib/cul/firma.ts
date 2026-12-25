import crypto, { X509Certificate } from "node:crypto"
import { leerNodo, hijos, bytes, contenido, oid, DerError, type NodoDer } from "./der"

/**
 * Verifica la firma digital de un Certificado Único Laboral (CUL).
 *
 * El Ministerio de Trabajo firma cada CUL con un certificado emitido por
 * ECEP-RENIEC CA Class 4 (firma PAdES, CMS separada). Se comprueba que:
 *   1. La firma cubre el archivo entero: nada se añadió después de firmar.
 *   2. El resumen de los bytes firmados coincide con el que va dentro de la firma.
 *   3. La firma es correcta con la clave pública del certificado firmante.
 *   4. Ese certificado es del Ministerio de Trabajo (RUC 20131023414) y lo emitió
 *      la CA Class 4 del RENIEC, identificada por su clave pública (fijada abajo).
 *   5. Se firmó mientras el certificado del Ministerio estaba vigente. La hora
 *      sale del atributo signingTime o, si no viene (el CUL no lo trae), de la
 *      entrada /M del diccionario de firma, que también queda cubierta por la
 *      firma porque está fuera de /Contents.
 *
 * No consulta listas de revocación (CRL/OCSP): un certificado del Ministerio
 * revocado antes de vencer no se detectaría. Es un riesgo bajo y aceptado.
 */

/** RUC del Ministerio de Trabajo y Promoción del Empleo. */
const RUC_MTPE = "20131023414"

/**
 * SHA-256 (base64) de las claves públicas de ECEP-RENIEC CA Class 4, la CA que
 * emite los certificados de firma del Ministerio. El RENIEC tiene más de una
 * con el mismo nombre y el Ministerio firma con certificados de ambas.
 * Si aparece otra, comprobar antes de añadirla que su cadena llega a una raíz
 * ECERNEP de la lista oficial del INDECOPI (iofe.indecopi.gob.pe/TSL/tsl-pe.xml).
 */
export const CLAVES_CA_CONFIABLES = new Set<string>([
  // ECEP-RENIEC CA Class 4 (emitida el 5 ago 2024, vence el 5 ago 2032)
  "GC3icZV0RtlUM2ZHZ3b9MBxMK90TLZPqaSmHReoz8Jc=",
  // ECEP-RENIEC CA Class 4 bajo ROOT 5 (emitida el 30 nov 2023, vence el 28 nov 2031)
  "mETiYPUjSFreOlFJ73YfCZTUY3NXfkvxfeh3ZCT0gOg=",
])

const OID_SIGNED_DATA = "1.2.840.113549.1.7.2"
const OID_MESSAGE_DIGEST = "1.2.840.113549.1.9.4"
const OID_SIGNING_TIME = "1.2.840.113549.1.9.5"

const HASHES: Record<string, string> = {
  "2.16.840.1.101.3.4.2.1": "sha256",
  "2.16.840.1.101.3.4.2.2": "sha384",
  "2.16.840.1.101.3.4.2.3": "sha512",
}

/** Algoritmos de firma admitidos (RSA PKCS#1 v1.5 y ECDSA). */
const ALG_FIRMA = new Set([
  "1.2.840.113549.1.1.1", // rsaEncryption (el hash lo da digestAlgorithm)
  "1.2.840.113549.1.1.11", // sha256WithRSAEncryption
  "1.2.840.113549.1.1.12", // sha384WithRSAEncryption
  "1.2.840.113549.1.1.13", // sha512WithRSAEncryption
  "1.2.840.10045.4.3.2", // ecdsa-with-SHA256
  "1.2.840.10045.4.3.3", // ecdsa-with-SHA384
  "1.2.840.10045.4.3.4", // ecdsa-with-SHA512
])

export interface ResultadoFirma {
  valida: boolean
  /** Por qué no es válida (para registros internos, no para el usuario final). */
  motivo?: string
  /** Momento de la firma, según el propio documento firmado. */
  fechaFirma?: Date
}

const invalida = (motivo: string): ResultadoFirma => ({ valida: false, motivo })

export function huellaClave(cert: X509Certificate): string {
  const spki = cert.publicKey.export({ type: "spki", format: "der" })
  return crypto.createHash("sha256").update(spki).digest("base64")
}

/** Localiza la firma (/ByteRange y /Contents) en el PDF. */
function ubicarFirma(pdf: Buffer): { rangos: [number, number, number, number]; cms: Buffer; fechaM?: Date } | null {
  const texto = pdf.toString("latin1")
  const coincidencias = Array.from(texto.matchAll(/\/ByteRange\s*\[\s*(\d+)\s+(\d+)\s+(\d+)\s+(\d+)\s*\]/g))
  // Un CUL lleva una sola firma; varias indican un documento modificado.
  if (coincidencias.length !== 1) return null
  const r = coincidencias[0].slice(1).map(Number) as [number, number, number, number]
  const [a, b, c, d] = r
  if (a !== 0 || b <= 0 || c <= a + b || c + d !== pdf.length) return null
  const hex = texto.slice(a + b, c)
  if (!/^<[0-9a-fA-F]+>$/.test(hex)) return null
  return { rangos: r, cms: Buffer.from(hex.slice(1, -1), "hex"), fechaM: leerFechaPdf(texto) }
}

/** Lee la entrada /M (D:AAAAMMDDHHmmSS-05'00') del diccionario de firma. */
function leerFechaPdf(texto: string): Date | undefined {
  const fechas = Array.from(texto.matchAll(/\/M\s*\(D:(\d{4})(\d{2})(\d{2})(\d{2})(\d{2})(\d{2})(Z|([+-])(\d{2})'?(\d{2})?'?)?\)/g))
  if (fechas.length !== 1) return undefined
  const m = fechas[0]
  const utc = Date.UTC(+m[1], Number(m[2]) - 1, +m[3], +m[4], +m[5], +m[6])
  if (!m[8]) return new Date(utc)
  const desfase = (Number(m[9]) * 60 + Number(m[10] ?? 0)) * (m[8] === "-" ? -1 : 1)
  return new Date(utc - desfase * 60_000)
}

function leerFecha(buf: Uint8Array, nodo: NodoDer): Date | undefined {
  const s = Buffer.from(contenido(buf, nodo)).toString("latin1")
  let m: RegExpMatchArray | null
  if (nodo.tag === 0x17 && (m = s.match(/^(\d{2})(\d{2})(\d{2})(\d{2})(\d{2})(\d{2})Z$/))) {
    const anio = Number(m[1]) + (Number(m[1]) < 50 ? 2000 : 1900)
    return new Date(Date.UTC(anio, Number(m[2]) - 1, +m[3], +m[4], +m[5], +m[6]))
  }
  if (nodo.tag === 0x18 && (m = s.match(/^(\d{4})(\d{2})(\d{2})(\d{2})(\d{2})(\d{2})(?:\.\d+)?Z$/))) {
    return new Date(Date.UTC(+m[1], Number(m[2]) - 1, +m[3], +m[4], +m[5], +m[6]))
  }
  return undefined
}

export function verificarFirmaCul(pdf: Buffer, clavesConfiables = CLAVES_CA_CONFIABLES): ResultadoFirma {
  const firma = ubicarFirma(pdf)
  if (!firma) return invalida("Sin firma única que cubra todo el archivo")
  const { rangos, cms } = firma

  try {
    // ContentInfo → [0] → SignedData
    const raiz = leerNodo(cms, 0)
    const [tipo, envoltura] = hijos(cms, raiz)
    if (oid(cms, tipo) !== OID_SIGNED_DATA) return invalida("La firma no es SignedData")
    const signedData = hijos(cms, envoltura)[0]
    const partes = hijos(cms, signedData)

    const certsNodo = partes.find((n) => n.tag === 0xa0)
    const signerInfos = partes[partes.length - 1]
    if (!certsNodo || signerInfos.tag !== 0x31) return invalida("Estructura de firma inesperada")

    const certs = hijos(cms, certsNodo).map((n) => new X509Certificate(Buffer.from(bytes(cms, n))))
    const infos = hijos(cms, signerInfos)
    if (infos.length !== 1) return invalida("Se esperaba un solo firmante")
    const si = hijos(cms, infos[0])
    // version, sid, digestAlgorithm, [0] signedAttrs, signatureAlgorithm, signature
    const [, , algResumen, atributos, algFirma, valorFirma] = si
    if (!atributos || atributos.tag !== 0xa0 || !valorFirma || valorFirma.tag !== 0x04) {
      return invalida("La firma no trae atributos firmados")
    }

    const hash = HASHES[oid(cms, hijos(cms, algResumen)[0])]
    if (!hash) return invalida("Algoritmo de resumen no admitido")
    const oidFirma = oid(cms, hijos(cms, algFirma)[0])
    if (!ALG_FIRMA.has(oidFirma)) return invalida("Algoritmo de firma no admitido")

    // Atributos firmados: resumen del documento y hora de la firma.
    let resumenFirmado: Buffer | undefined
    let fechaFirma: Date | undefined
    for (const attr of hijos(cms, atributos)) {
      const [tipoAttr, valores] = hijos(cms, attr)
      const id = oid(cms, tipoAttr)
      const valor = hijos(cms, valores)[0]
      if (id === OID_MESSAGE_DIGEST) resumenFirmado = Buffer.from(contenido(cms, valor))
      if (id === OID_SIGNING_TIME) fechaFirma = leerFecha(cms, valor)
    }
    if (!resumenFirmado) return invalida("Falta el resumen firmado")

    // 1-2. El resumen de los bytes del PDF (sin la firma) debe coincidir.
    const [a, b, c, d] = rangos
    const resumen = crypto
      .createHash(hash)
      .update(pdf.subarray(a, a + b))
      .update(pdf.subarray(c, c + d))
      .digest()
    if (resumen.length !== resumenFirmado.length || !crypto.timingSafeEqual(resumen, resumenFirmado)) return invalida("El documento cambió después de firmarse")

    // 3. La firma se calcula sobre los atributos con etiqueta SET (0x31), no [0].
    const atributosDer = Buffer.from(bytes(cms, atributos))
    atributosDer[0] = 0x31
    const sig = Buffer.from(contenido(cms, valorFirma))
    const firmante = certs.find((cert) => {
      try {
        return crypto.verify(hash, atributosDer, cert.publicKey, sig)
      } catch {
        return false
      }
    })
    if (!firmante) return invalida("La firma no corresponde a ningún certificado incluido")

    // 4. Firmante = Ministerio de Trabajo, emitido por una CA confiable.
    if (!firmante.subject.includes(RUC_MTPE) || !/TRABAJO/i.test(firmante.subject)) {
      return invalida("El firmante no es el Ministerio de Trabajo")
    }
    const emisora = certs.find(
      (cert) => clavesConfiables.has(huellaClave(cert)) && firmante.checkIssued(cert) && firmante.verify(cert.publicKey),
    )
    if (!emisora) return invalida("El certificado del firmante no viene de la CA del RENIEC")

    // 5. Firmado dentro de la vigencia del certificado del Ministerio.
    fechaFirma ??= firma.fechaM
    if (!fechaFirma) return invalida("La firma no indica cuándo se firmó")
    if (fechaFirma < new Date(firmante.validFrom) || fechaFirma > new Date(firmante.validTo)) {
      return invalida("Se firmó fuera de la vigencia del certificado")
    }

    return { valida: true, fechaFirma }
  } catch (e) {
    if (e instanceof DerError) return invalida(`Firma ilegible: ${e.message}`)
    return invalida("No se pudo verificar la firma")
  }
}
