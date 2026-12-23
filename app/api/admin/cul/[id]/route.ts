import { NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { z } from "zod"
import { authOptions } from "@/lib/auth"
import { withTenant } from "@/lib/tenant"

const schema = z.object({ decision: z.enum(["APROBADO", "RECHAZADO"]) })

/**
 * La administración decide sobre un CUL en revisión. Al decidir se borra el
 * PDF: ya no hace falta y es el dato más sensible de todo el proceso.
 */
export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions)
  if (!session || session.user.rol !== "ADMIN") return NextResponse.json({ error: "Sin permisos" }, { status: 403 })
  const condominioId = session.user.condominioId
  if (!condominioId) return NextResponse.json({ error: "Sin condominio asociado" }, { status: 403 })

  let body: unknown
  try { body = await req.json() } catch { return NextResponse.json({ error: "Cuerpo inválido" }, { status: 400 }) }
  const parsed = schema.safeParse(body)
  if (!parsed.success) return NextResponse.json({ error: "Decisión inválida" }, { status: 422 })

  return withTenant(condominioId, async (tx) => {
    const v = await tx.verificacionCul.findFirst({
      where: { id: params.id },
      select: { id: true, estado: true, visitaId: true, visita: { select: { estado: true } } },
    })
    if (!v) return NextResponse.json({ error: "Verificación no encontrada" }, { status: 404 })
    if (v.estado !== "EN_REVISION") return NextResponse.json({ error: "Ya fue decidida" }, { status: 409 })

    await tx.verificacionCul.update({
      where: { id: v.id },
      data: { estado: parsed.data.decision, pdf: null, revisadoPorId: session.user.id, revisadoEn: new Date() },
    })
    await tx.logActividad.create({
      data: {
        userId: session.user.id,
        accion: parsed.data.decision === "APROBADO" ? "CUL_APROBADO" : "CUL_RECHAZADO",
        detalle: `Visita ${v.visitaId}`,
      },
    })
    return NextResponse.json({ ok: true, estado: parsed.data.decision })
  })
}
