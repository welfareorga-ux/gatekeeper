"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { FileCheck2, FileText, Check, X, Loader2 } from "lucide-react"
import { formatFechaHora } from "@/lib/utils"

export type CulPendiente = {
  id: string; visitante: string; dni: string; departamento: string; residente: string
  llegada: string; subido: string; motivos: string[]; tienePdf: boolean
}
export type CulDecidido = {
  id: string; visitante: string; departamento: string
  estado: "VERIFICADO" | "APROBADO" | "RECHAZADO"; quien: string; fecha: string
}

const ESTILO: Record<CulDecidido["estado"], { texto: string; clase: string }> = {
  VERIFICADO: { texto: "Verificado", clase: "bg-green-500/10 text-green-500 border-green-500/30" },
  APROBADO: { texto: "Aprobado", clase: "bg-blue-500/10 text-blue-500 border-blue-500/30" },
  RECHAZADO: { texto: "Rechazado", clase: "bg-red-500/10 text-red-500 border-red-500/30" },
}

export function CulCliente({ pendientes, decididos }: { pendientes: CulPendiente[]; decididos: CulDecidido[] }) {
  const router = useRouter()
  const [enCurso, setEnCurso] = useState<string | null>(null)

  async function decidir(id: string, decision: "APROBADO" | "RECHAZADO") {
    setEnCurso(id)
    try {
      const res = await fetch(`/api/admin/cul/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ decision }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        toast.error(data.error ?? "No se pudo guardar la decisión")
        return
      }
      toast.success(decision === "APROBADO" ? "Huésped autorizado" : "Ingreso no autorizado")
      router.refresh()
    } catch {
      toast.error("Error de conexión")
    } finally {
      setEnCurso(null)
    }
  }

  return (
    <div className="space-y-8">
      <section className="space-y-3">
        <h2 className="text-lg font-semibold">Por revisar ({pendientes.length})</h2>
        {pendientes.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-12">
              <FileCheck2 className="h-10 w-10 text-muted-foreground/30 mb-3" />
              <p className="text-sm text-muted-foreground">No hay certificados pendientes</p>
            </CardContent>
          </Card>
        ) : (
          pendientes.map((p) => (
            <Card key={p.id} className="border-amber-500/40">
              <CardHeader className="pb-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <CardTitle className="text-base">{p.visitante} <span className="font-normal text-muted-foreground">· DNI {p.dni}</span></CardTitle>
                  <span className="text-xs text-muted-foreground">Llega: {formatFechaHora(p.llegada)}</span>
                </div>
                <p className="text-sm text-muted-foreground">{p.departamento} · registrado por {p.residente}</p>
              </CardHeader>
              <CardContent className="space-y-4">
                <ul className="list-disc pl-5 text-sm space-y-1">
                  {p.motivos.map((m) => <li key={m}>{m}</li>)}
                </ul>
                <div className="flex flex-wrap gap-2">
                  {p.tienePdf ? (
                    <Button variant="outline" size="sm" asChild>
                      <a href={`/api/admin/cul/${p.id}/pdf`} target="_blank" rel="noopener noreferrer">
                        <FileText className="h-4 w-4 mr-1.5" /> Ver certificado
                      </a>
                    </Button>
                  ) : (
                    <span className="text-xs text-muted-foreground self-center">El PDF ya se borró por antigüedad</span>
                  )}
                  <Button size="sm" className="bg-green-600 hover:bg-green-700 text-white" disabled={enCurso === p.id} onClick={() => decidir(p.id, "APROBADO")}>
                    {enCurso === p.id ? <Loader2 className="h-4 w-4 mr-1.5 animate-spin" /> : <Check className="h-4 w-4 mr-1.5" />} Autorizar ingreso
                  </Button>
                  <Button size="sm" variant="destructive" disabled={enCurso === p.id} onClick={() => decidir(p.id, "RECHAZADO")}>
                    <X className="h-4 w-4 mr-1.5" /> No autorizar
                  </Button>
                </div>
                <p className="text-xs text-muted-foreground">Al decidir, el PDF se borra de la plataforma.</p>
              </CardContent>
            </Card>
          ))
        )}
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">Últimos 30 días</h2>
        {decididos.length === 0 ? (
          <p className="text-sm text-muted-foreground">Sin certificados verificados o decididos.</p>
        ) : (
          <Card>
            <CardContent className="divide-y p-0">
              {decididos.map((d) => (
                <div key={d.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-sm">
                  <div>
                    <p className="font-medium">{d.visitante}</p>
                    <p className="text-xs text-muted-foreground">{d.departamento} · {d.quien}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-xs text-muted-foreground">{formatFechaHora(d.fecha)}</span>
                    <Badge variant="outline" className={ESTILO[d.estado].clase}>{ESTILO[d.estado].texto}</Badge>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        )}
      </section>
    </div>
  )
}
