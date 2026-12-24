"use client"

import { useEffect, useState } from "react"
import { toast } from "sonner"
import QRCode from "react-qr-code"
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { Share2, CheckCircle2 } from "lucide-react"
import { formatFechaHora } from "@/lib/utils"
import { crearImagenPase } from "@/lib/pase-qr"
import { AvisoCul, type AvisoCulDatos } from "@/components/visitas/aviso-cul"

interface VisitaQrDialogProps {
  open: boolean
  onClose: () => void
  visita: {
    codigoQR: string
    nombreVisitante: string
    horaInicio: string
    horaFin: string
    vehiculos: Array<{ placa: string | null; marca?: string; color?: string }>
  }
  residenteNombre?: string
  residenteDireccion?: string
  /** Si el certificado del huésped no pasó, se muestra fijo sobre el QR. */
  avisoCul?: AvisoCulDatos
}

export function VisitaQrDialog({
  open, onClose, visita, residenteNombre, residenteDireccion, avisoCul,
}: VisitaQrDialogProps) {
  const { codigoQR, nombreVisitante, horaInicio, horaFin } = visita
  const placas = visita.vehiculos.flatMap((v) => (v.placa ? [v.placa] : [])).join(", ")
  const [contenedorQr, setContenedorQr] = useState<HTMLDivElement | null>(null)
  const [imagen, setImagen] = useState<File | null>(null)

  // La imagen se prepara al abrir y no al pulsar: el celular solo deja abrir el
  // menú de compartir justo después del toque, y dibujarla ahí llegaría tarde.
  useEffect(() => {
    const svg = contenedorQr?.querySelector("svg")
    if (!svg) return
    let vigente = true
    setImagen(null)
    crearImagenPase(svg, {
      codigoQR, nombreVisitante, horaInicio, horaFin, residenteDireccion,
      placas: placas ? placas.split(", ") : [],
    })
      .then((f) => { if (vigente) setImagen(f) })
      .catch((e) => console.error("[pase-qr]", e))
    return () => { vigente = false }
  }, [contenedorQr, codigoQR, nombreVisitante, horaInicio, horaFin, placas, residenteDireccion])

  async function compartirWhatsApp() {
    const texto = [
      "🏠 *Visita autorizada — Gatekeeper*",
      "",
      ...(residenteNombre ? [`👤 Residente: ${residenteNombre}`] : []),
      ...(residenteDireccion ? [`📍 Dirección: ${residenteDireccion}`] : []),
      "",
      `🙋 Visitante: ${visita.nombreVisitante}`,
      ...(placas ? [`🚗 Vehículo(s): ${placas}`] : []),
      `🕐 Ingreso: ${formatFechaHora(visita.horaInicio)}`,
      `🕐 Salida est.: ${formatFechaHora(visita.horaFin)}`,
      "",
      `🔑 Código de visita: ${visita.codigoQR}`,
      "",
      "_Presenta este mensaje o código QR al vigilante de portería._",
    ].join("\n")

    // Celular: menú de compartir con la imagen del QR y el texto.
    if (imagen && navigator.canShare?.({ files: [imagen] })) {
      try {
        await navigator.share({ files: [imagen], text: texto })
        return
      } catch (e) {
        // El usuario cerró el menú: no hay nada que hacer.
        if (e instanceof DOMException && e.name === "AbortError") return
      }
    }

    // Computadora o navegador sin esa función: se descarga la imagen y se abre
    // WhatsApp con el texto, porque un enlace wa.me no admite adjuntos.
    if (imagen) {
      const enlace = document.createElement("a")
      enlace.href = URL.createObjectURL(imagen)
      enlace.download = imagen.name
      enlace.click()
      setTimeout(() => URL.revokeObjectURL(enlace.href), 10_000)
      toast.info("Descargamos la imagen del QR. Adjúntala en el chat de WhatsApp.")
    }
    const url = `https://wa.me/?text=${encodeURIComponent(texto)}`
    window.open(url, "_blank", "noopener,noreferrer")
  }

  return (
    <Dialog open={open} onOpenChange={(v) => { if (!v) onClose() }}>
      <DialogContent className="sm:max-w-md max-h-[90dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <CheckCircle2 className="h-5 w-5 text-green-600" />
            Visita registrada
          </DialogTitle>
          <DialogDescription>
            Comparte este código QR con tu visitante para agilizar el ingreso.
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col items-center gap-4 py-2">
          {avisoCul && (
            <AvisoCul
              aviso={avisoCul}
              ayuda="Para subir otro certificado, cierra esta ventana y toca el ícono de la hoja con flecha en tu Historial."
            />
          )}

          {/* QR Code */}
          <div ref={setContenedorQr} className="bg-white p-4 rounded-xl border">
            <QRCode value={visita.codigoQR} size={180} />
          </div>

          <p className="font-mono text-xs text-muted-foreground tracking-widest">
            {visita.codigoQR}
          </p>

          <Separator />

          <div className="w-full space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Visitante:</span>
              <span className="font-medium">{visita.nombreVisitante}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Ingreso:</span>
              <span>{formatFechaHora(visita.horaInicio)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Salida est.:</span>
              <span>{formatFechaHora(visita.horaFin)}</span>
            </div>
            {placas && <div className="flex justify-between items-center">
              <span className="text-muted-foreground">Vehículo(s):</span>
              <div className="flex gap-1 flex-wrap justify-end">
                {placas.split(", ").map((placa) => (
                  <Badge key={placa} variant="outline" className="font-mono text-xs">
                    {placa}
                  </Badge>
                ))}
              </div>
            </div>}
          </div>
        </div>

        <DialogFooter className="gap-2">
          <Button variant="outline" onClick={onClose} className="flex-1">
            Cerrar
          </Button>
          <Button onClick={compartirWhatsApp} className="flex-1 bg-green-600 hover:bg-green-700 text-white">
            <Share2 className="h-4 w-4 mr-2" />
            Compartir WhatsApp
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
