import { NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { withTenant } from "@/lib/tenant"

/** El administrador abre el PDF de un CUL que sigue en revisión. */
export async function GET(_req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions)
  if (!session || session.user.rol !== "ADMIN") return NextResponse.json({ error: "Sin permisos" }, { status: 403 })
  const condominioId = session.user.condominioId
  if (!condominioId) return NextResponse.json({ error: "Sin condominio asociado" }, { status: 403 })

  const v = await withTenant(condominioId, async (tx) => {
    const fila = await tx.verificacionCul.findFirst({ where: { id: params.id }, select: { pdf: true, visitaId: true } })
    if (fila?.pdf) {
      await tx.logActividad.create({ data: { userId: session.user.id, accion: "VER_CUL", detalle: `Visita ${fila.visitaId}` } })
    }
    return fila
  })
  if (!v?.pdf) return NextResponse.json({ error: "El PDF ya no está disponible" }, { status: 404 })

  return new NextResponse(Buffer.from(v.pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename="cul-${params.id}.pdf"`,
      // Dato sensible: que no quede en cachés del navegador ni intermedias.
      "Cache-Control": "no-store, private",
      "X-Content-Type-Options": "nosniff",
    },
  })
}
