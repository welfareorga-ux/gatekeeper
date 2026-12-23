import { getServerSession } from "next-auth"
import { redirect } from "next/navigation"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { culActivo } from "@/lib/cul/porteria"
import { withTenant } from "@/lib/tenant"
import { TEXTO_MOTIVO, type MotivoCul } from "@/lib/cul/evaluar"
import { CulCliente, type CulPendiente, type CulDecidido } from "./cul-cliente"

export const metadata = { title: "Certificados (CUL) — Gatekeeper Admin" }

export default async function CulPage() {
  const session = await getServerSession(authOptions)
  const condominioId = session?.user.condominioId
  if (!condominioId) redirect("/no-autorizado")

  const condo = await prisma.condominio.findUnique({ where: { id: condominioId }, select: { exigirCul: true, plan: true } })

  const hace30 = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)
  const visita = {
    select: {
      nombreVisitante: true, dniVisitante: true, tipoDocumentoVisitante: true, fechaProgramada: true, horaInicio: true,
      residente: { select: { nombre: true, direccion: true } },
    },
  } as const

  const [pendientes, conPdf, decididos] = await withTenant(condominioId, (tx) => Promise.all([
    tx.verificacionCul.findMany({
      where: { estado: "EN_REVISION" },
      select: { id: true, motivos: true, fechaCaducidad: true, createdAt: true, visita },
      orderBy: { createdAt: "asc" },
    }),
    tx.verificacionCul.findMany({ where: { estado: "EN_REVISION", pdf: { not: null } }, select: { id: true } }),
    tx.verificacionCul.findMany({
      where: { estado: { not: "EN_REVISION" }, updatedAt: { gte: hace30 } },
      select: { id: true, estado: true, revisadoEn: true, updatedAt: true, revisadoPor: { select: { nombre: true } }, visita },
      orderBy: { updatedAt: "desc" },
      take: 50,
    }),
  ]))

  const idsConPdf = new Set(conPdf.map((p) => p.id))
  const listaPendientes: CulPendiente[] = pendientes.map((p) => ({
    id: p.id,
    visitante: p.visita.nombreVisitante,
    dni: `${p.visita.tipoDocumentoVisitante} ${p.visita.dniVisitante}`,
    departamento: p.visita.residente.direccion ?? "Sin dirección",
    residente: p.visita.residente.nombre,
    llegada: p.visita.horaInicio.toISOString(),
    subido: p.createdAt.toISOString(),
    motivos: p.motivos.map((m) => TEXTO_MOTIVO[m as MotivoCul] ?? m),
    tienePdf: idsConPdf.has(p.id),
  }))
  const listaDecididos: CulDecidido[] = decididos.map((d) => ({
    id: d.id,
    visitante: d.visita.nombreVisitante,
    departamento: d.visita.residente.direccion ?? "Sin dirección",
    estado: d.estado as CulDecidido["estado"],
    quien: d.estado === "VERIFICADO" ? "Verificación automática" : d.revisadoPor?.nombre ?? "—",
    fecha: (d.revisadoEn ?? d.updatedAt).toISOString(),
  }))

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Certificados de huéspedes (CUL)</h1>
        <p className="text-muted-foreground text-sm mt-1">
          Los huéspedes de alquiler temporal presentan su Certificado Único Laboral. Si la plataforma no puede
          verificarlo sola, queda aquí para que decidas. El vigilante no ve el motivo: solo que debe consultar
          con la administración.
        </p>
      </div>
      {!culActivo(condo) && (
        <p className="rounded-lg border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-sm">
          Esta función no está activada para tu edificio. Es una opción del plan Pro: escríbenos si quieres usarla.
        </p>
      )}
      <CulCliente pendientes={listaPendientes} decididos={listaDecididos} />
    </div>
  )
}
