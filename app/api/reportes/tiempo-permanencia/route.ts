import { diaLima, inicioDiaLima } from "@/lib/fecha-lima"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { withTenant } from "@/lib/tenant"
import { esPlanGratis, MENSAJE_SOLO_PRO_REPORTES } from "@/lib/plan"
import { NextResponse } from "next/server"

export async function GET(req: Request) {
  const session = await getServerSession(authOptions)
  if (!session || session.user.rol !== "ADMIN") {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 })
  }
  const condominioId = session.user.condominioId
  if (!condominioId) return NextResponse.json({ error: "Sin condominio asociado" }, { status: 403 })
  if (await esPlanGratis(condominioId)) return NextResponse.json({ error: MENSAJE_SOLO_PRO_REPORTES }, { status: 403 })

  const { searchParams } = new URL(req.url)
  const dias = Math.min(90, Math.max(7, parseInt(searchParams.get("dias") ?? "30")))

  const fechaDesde = inicioDiaLima(new Date(), -(dias - 1))

  const registros = await withTenant(condominioId, (tx) => tx.registroIngreso.findMany({
    where: {
      fechaHoraSalida: { not: null },
      fechaHoraIngreso: { gte: fechaDesde },
      visita: { condominioId },
    },
    select: { fechaHoraIngreso: true, fechaHoraSalida: true },
  }))

  const buckets: { fecha: string; promedio: number; cantidad: number }[] = []

  for (let i = 0; i < dias; i++) {
    const dia = diaLima(inicioDiaLima(fechaDesde, i))
    const dStr = `${dia.slice(8, 10)}/${dia.slice(5, 7)}`

    const del_dia = registros.filter((r) => diaLima(r.fechaHoraIngreso) === dia)

    const promedio =
      del_dia.length === 0
        ? 0
        : Math.round(
            del_dia.reduce((acc, r) => {
              const ms = new Date(r.fechaHoraSalida!).getTime() - new Date(r.fechaHoraIngreso).getTime()
              return acc + ms / 60000
            }, 0) / del_dia.length
          )

    buckets.push({ fecha: dStr, promedio, cantidad: del_dia.length })
  }

  return NextResponse.json(buckets)
}
