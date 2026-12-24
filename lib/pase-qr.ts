import { diaLima, horaLima } from "@/lib/fecha-lima"

export interface DatosPase {
  codigoQR: string
  nombreVisitante: string
  horaInicio: string
  horaFin: string
  placas: string[]
  residenteDireccion?: string
}

const ANCHO = 1080
const ALTO = 1500
const FUENTE = "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif"

function cargarImagen(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = () => reject(new Error("No se pudo dibujar el código QR"))
    img.src = src
  })
}

/** Escribe centrado; reduce la letra y, si aún no cabe, corta con «…». */
function textoCentrado(
  ctx: CanvasRenderingContext2D, texto: string, y: number, tamano: number, color: string, peso = 400,
) {
  const max = ANCHO - 140
  let t = tamano
  const fijar = () => { ctx.font = `${peso} ${t}px ${FUENTE}` }
  fijar()
  while (ctx.measureText(texto).width > max && t > tamano * 0.6) { t -= 2; fijar() }
  let salida = texto
  while (ctx.measureText(salida).width > max && salida.length > 1) salida = salida.slice(0, -2).trimEnd() + "…"
  ctx.fillStyle = color
  ctx.fillText(salida, ANCHO / 2, y)
}

/**
 * Dibuja el pase del visitante como PNG, a partir del QR que ya está en
 * pantalla. Se arma en el navegador: la imagen no pasa por el servidor.
 *
 * Los datos importantes van dentro de la imagen porque algunos celulares
 * descartan el texto cuando se comparte un archivo.
 */
export async function crearImagenPase(svgQr: SVGSVGElement, datos: DatosPase): Promise<File> {
  const copia = svgQr.cloneNode(true) as SVGSVGElement
  copia.setAttribute("xmlns", "http://www.w3.org/2000/svg")
  copia.setAttribute("width", "640")
  copia.setAttribute("height", "640")
  const svg = new XMLSerializer().serializeToString(copia)
  const [qr, logo] = await Promise.all([
    cargarImagen(`data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`),
    // Sin logo el pase sigue sirviendo: no se bloquea por eso.
    cargarImagen("/icons/icon-192.png").catch(() => null),
  ])

  const canvas = document.createElement("canvas")
  canvas.width = ANCHO
  canvas.height = ALTO
  const ctx = canvas.getContext("2d")
  if (!ctx) throw new Error("El navegador no permite crear la imagen")

  ctx.fillStyle = "#FFFFFF"
  ctx.fillRect(0, 0, ANCHO, ALTO)
  ctx.fillStyle = "#0F172A"
  ctx.fillRect(0, 0, ANCHO, 200)
  ctx.fillStyle = "#EA580C"
  ctx.fillRect(0, 200, ANCHO, 10)

  ctx.textAlign = "left"
  ctx.fillStyle = "#FFFFFF"
  if (logo) ctx.drawImage(logo, 70, 45, 110, 110)
  ctx.font = `700 54px ${FUENTE}`
  ctx.fillText("Gatekeeper", logo ? 210 : 70, 95)
  ctx.font = `400 36px ${FUENTE}`
  ctx.fillText("Pase de visita", logo ? 210 : 70, 148)

  // Fondo blanco alrededor del QR: sin ese margen las cámaras no lo leen bien.
  ctx.imageSmoothingEnabled = false
  ctx.drawImage(qr, (ANCHO - 640) / 2, 270, 640, 640)

  ctx.textAlign = "center"
  const [anio, mes, dia] = diaLima(new Date(datos.horaInicio)).split("-")
  textoCentrado(ctx, datos.nombreVisitante, 1010, 58, "#0F172A", 700)
  textoCentrado(ctx, `${dia}/${mes}/${anio}, de ${horaLima(datos.horaInicio)} a ${horaLima(datos.horaFin)}`, 1080, 42, "#334155")
  let y = 1145
  if (datos.residenteDireccion) { textoCentrado(ctx, datos.residenteDireccion, y, 42, "#334155"); y += 65 }
  if (datos.placas.length > 0) textoCentrado(ctx, `Placa: ${datos.placas.join(", ")}`, y, 42, "#334155")
  textoCentrado(ctx, "Muestra este código al vigilante en la entrada.", 1360, 38, "#C2410C", 600)
  textoCentrado(ctx, datos.codigoQR, 1430, 28, "#64748B")

  const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/png"))
  if (!blob) throw new Error("No se pudo crear la imagen")
  return new File([blob], "pase-gatekeeper.png", { type: "image/png" })
}
