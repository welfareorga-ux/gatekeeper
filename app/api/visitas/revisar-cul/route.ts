import { NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { withTenant } from "@/lib/tenant"
import { checkRateLimit } from "@/lib/rate-limit"
import { culActivo } from "@/lib/cul/porteria"
import { noEsCertificado, MENSAJE_NO_ES_CUL } from "@/lib/cul/evaluar"
import { evaluarPdfCul, leerPdfSubido } from "@/lib/cul/procesar"

// unpdf y node:crypto necesitan el runtime de Node, no el Edge.
export const runtime = "nodejs"

/**
 * Revisa, antes de registrar la visita, que el archivo sea un CUL. Así un PDF
 * equivocado se corrige en el formulario y no deja una visita a medias ni gasta
 * cupo. No guarda nada: la verificación completa la hace /api/visitas/[id]/cul.
 */
export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: "No autorizado" }, { status: 401 })
  if (session.user.rol !== "RESIDENTE" && session.user.rol !== "ADMIN") {
    return NextResponse.json({ error: "Sin permisos" }, { status: 403 })
  }
  const condominioId = session.user.condominioId
  if (!condominioId) return NextResponse.json({ error: "Sin condominio asociado" }, { status: 403 })

  const { allowed } = await checkRateLimit(`revisar-cul:${session.user.id}`, 20, 10 * 60_000)
  if (!allowed) return NextResponse.json({ error: "Demasiados intentos. Espera unos minutos." }, { status: 429 })

  const condominio = await withTenant(condominioId, (tx) =>
    tx.condominio.findUnique({ where: { id: condominioId }, select: { exigirCul: true, plan: true } }),
  )
  // Si apagaron la opción con el formulario abierto, no hay nada que revisar.
  if (!culActivo(condominio)) return NextResponse.json({ ok: true })

  const subido = await leerPdfSubido(req)
  if ("error" in subido) return NextResponse.json({ error: subido.error }, { status: subido.status })

  const { motivos } = await evaluarPdfCul(subido.pdf, "", new Date())
  if (noEsCertificado(motivos)) return NextResponse.json({ error: MENSAJE_NO_ES_CUL }, { status: 422 })
  return NextResponse.json({ ok: true })
}
