import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { culActivo } from "@/lib/cul/porteria"
import { NuevaVisitaForm } from "./nueva-visita-form"

export const metadata = { title: "Nueva Visita — Gatekeeper" }

export default async function NuevaVisitaPage() {
  const session = await getServerSession(authOptions)
  const condominioId = session?.user.condominioId
  const condo = condominioId
    ? await prisma.condominio.findUnique({ where: { id: condominioId }, select: { exigirCul: true, plan: true } })
    : null

  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <h1 className="text-2xl font-bold">Registrar nueva visita</h1>
        <p className="text-muted-foreground text-sm mt-1">
          Pre-registra a tu visitante para agilizar el ingreso por la portería.
        </p>
      </div>
      <NuevaVisitaForm exigirCul={culActivo(condo)} />
    </div>
  )
}
