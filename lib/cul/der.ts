/**
 * Lector mínimo de DER (ASN.1) para recorrer la firma CMS de un PDF.
 *
 * Solo lo necesario para la verificación del CUL: ubica nodos y devuelve sus
 * bytes ORIGINALES, que es lo que exige la verificación de una firma (volver a
 * codificar puede cambiar un byte y romperla). No admite longitud indefinida
 * (BER): una firma que la use se trata como no verificable.
 */

export interface NodoDer {
  /** Primer byte de la etiqueta (clase + constructed + número). */
  tag: number
  constructed: boolean
  /** Inicio del nodo (incluye etiqueta y longitud). */
  inicio: number
  /** Inicio del contenido. */
  contenido: number
  /** Fin del nodo (exclusivo). */
  fin: number
}

export class DerError extends Error {}

export function leerNodo(buf: Uint8Array, offset: number): NodoDer {
  if (offset + 2 > buf.length) throw new DerError("DER truncado")
  const tag = buf[offset]
  if ((tag & 0x1f) === 0x1f) throw new DerError("Etiquetas de varios bytes no soportadas")
  let pos = offset + 1
  let len = buf[pos++]
  if (len === 0x80) throw new DerError("Longitud indefinida no soportada")
  if (len & 0x80) {
    const n = len & 0x7f
    if (n > 4 || pos + n > buf.length) throw new DerError("Longitud inválida")
    len = 0
    for (let i = 0; i < n; i++) len = len * 256 + buf[pos++]
  }
  const fin = pos + len
  if (fin > buf.length) throw new DerError("DER truncado")
  return { tag, constructed: (tag & 0x20) !== 0, inicio: offset, contenido: pos, fin }
}

export function hijos(buf: Uint8Array, nodo: NodoDer): NodoDer[] {
  if (!nodo.constructed) throw new DerError("El nodo no es compuesto")
  const out: NodoDer[] = []
  let pos = nodo.contenido
  while (pos < nodo.fin) {
    const h = leerNodo(buf, pos)
    out.push(h)
    pos = h.fin
  }
  return out
}

export function bytes(buf: Uint8Array, nodo: NodoDer): Uint8Array {
  return buf.subarray(nodo.inicio, nodo.fin)
}

export function contenido(buf: Uint8Array, nodo: NodoDer): Uint8Array {
  return buf.subarray(nodo.contenido, nodo.fin)
}

/** Decodifica un OBJECT IDENTIFIER (contenido sin cabecera) a "1.2.840...". */
export function oid(buf: Uint8Array, nodo: NodoDer): string {
  if (nodo.tag !== 0x06) throw new DerError("Se esperaba un OID")
  const c = contenido(buf, nodo)
  const partes: number[] = [Math.floor(c[0] / 40), c[0] % 40]
  let valor = 0
  for (let i = 1; i < c.length; i++) {
    valor = valor * 128 + (c[i] & 0x7f)
    if (!(c[i] & 0x80)) {
      partes.push(valor)
      valor = 0
    }
  }
  return partes.join(".")
}
