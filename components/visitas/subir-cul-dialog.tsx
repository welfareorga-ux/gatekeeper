"use client"

import { useState } from "react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Checkbox } from "@/components/ui/checkbox"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Loader2 } from "lucide-react"
import { AvisoCul, type AvisoCulDatos } from "@/components/visitas/aviso-cul"
import { subirCul, MAX_MB_CUL } from "@/lib/cul/subir-cliente"

interface Props {
  visita: { id: string; nombreVisitante: string } | null
  onClose: () => void
  onSubido: () => void
}

/** Subir (o reemplazar) el CUL de un huésped temporal desde el historial. */
export function SubirCulDialog({ visita, onClose, onSubido }: Props) {
  const [archivo, setArchivo] = useState<File | null>(null)
  const [consentimiento, setConsentimiento] = useState(false)
  const [subiendo, setSubiendo] = useState(false)
  const [aviso, setAviso] = useState<AvisoCulDatos | null>(null)

  function cerrar() {
    setArchivo(null)
    setConsentimiento(false)
    setAviso(null)
    onClose()
  }

  async function enviar() {
    if (!visita || !archivo) return
    if (archivo.size > MAX_MB_CUL * 1024 * 1024) {
      toast.error(`El archivo pesa más de ${MAX_MB_CUL} MB`)
      return
    }
    setAviso(null)
    setSubiendo(true)
    const r = await subirCul(visita.id, archivo)
    setSubiendo(false)
    if (!r.ok) {
      setAviso({ mensaje: r.mensaje, avisos: [] })
      return
    }
    onSubido()
    if (r.estado === "VERIFICADO") {
      toast.success(r.mensaje)
      cerrar()
      return
    }
    // No pasó: la ventana queda abierta con el motivo para poder subir otro.
    setAviso({ mensaje: r.mensaje, avisos: r.avisos })
  }

  return (
    <Dialog open={visita !== null} onOpenChange={(o) => !o && cerrar()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Certificado de {visita?.nombreVisitante}</DialogTitle>
          <DialogDescription>
            Sube el Certificado Único Laboral (PDF) del huésped. Si ya habías subido uno, lo reemplaza.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          {aviso && <AvisoCul aviso={aviso} />}
          <div className="space-y-1.5">
            <Label htmlFor="cul-historial">Certificado (PDF)</Label>
            <Input id="cul-historial" type="file" accept="application/pdf,.pdf" onChange={(e) => setArchivo(e.target.files?.[0] ?? null)} />
          </div>
          <div className="flex items-start space-x-2">
            <Checkbox id="consentimiento-historial" checked={consentimiento} onCheckedChange={(v) => setConsentimiento(v === true)} />
            <Label htmlFor="consentimiento-historial" className="cursor-pointer text-sm leading-snug">
              El huésped me entregó su certificado y autorizó que el edificio lo use para verificar su ingreso y que yo, como su anfitrión, conozca el resultado, incluso si registra antecedentes (Ley 29733).
            </Label>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={cerrar} disabled={subiendo}>{aviso ? "Cerrar" : "Cancelar"}</Button>
          <Button onClick={enviar} disabled={!archivo || !consentimiento || subiendo}>
            {subiendo ? <><Loader2 className="h-4 w-4 mr-2 animate-spin" /> Verificando...</> : "Subir y verificar"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
