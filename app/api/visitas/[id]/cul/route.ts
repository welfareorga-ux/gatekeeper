import { culActivo } from "@/lib/cul/porteria"
import { NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { withTenant } from "@/lib/tenant"
import { checkRateLimit } from "@/lib/rate-limit"
import { EstadoVisita } from "@prisma/client"
import { evaluarPdfCul, guardarVerificacion, leerPdfSubido } from "@/lib/cul/procesar"
import { avisosParaResidente, noEsCertificado, MENSAJE_NO_ES_CUL } from "@/lib/cul/evaluar"
import { enviarEmailCulEnRevision } from "@/lib/email"

// unpdf y node:crypto necesitan el runtime de Node, no el Edge.
export const runtime = "nodejs"

/**
 * Sube el Certificado Único Laboral de un huésped temporal y lo verifica.
 * Lo hace el residente que registró la visita (o un administrador), con el
 * consentimiento del huésped.
 */
export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: "No autorizado" }, { status: 401 })
  if (session.user.rol !== "RESIDENTE" && session.user.rol !== "ADMIN") {
    return NextResponse.json({ error: "Sin permisos" }, { status: 403 })
  }
  const condominioId = session.user.condominioId
  if (!condominioId) return NextResponse.json({ error: "Sin condominio asociado" }, { status: 403 })

  const { allowed } = await checkRateLimit(`cul:${session.user.id}`, 10, 10 * 60_000)
  if (!allowed) return NextResponse.json({ error: "Demasiados intentos. Espera unos minutos." }, { status: 429 })

  const subido = await leerPdfSubido(req)
  if ("error" in subido) return NextResponse.json({ error: subido.error }, { status: subido.status })
  const { pdf } = subido

  // 1. La visita: debe ser propia (o admin), pendiente y de huésped temporal.
  const visita = await withTenant(condominioId, (tx) =>
    tx.visita.findFirst({
      where: { id: params.id },
      select: {
        id: true, residenteId: true, estado: true, esHuespedTemporal: true, dniVisitante: true, tipoDocumentoVisitante: true, horaFin: true,
        residente: { select: { direccion: true, nombre: true } },
        condominio: { select: { exigirCul: true, plan: true, nombre: true } },
        verificacionCul: { select: { estado: true } },
      },
    }),
  )
  if (!visita) return NextResponse.json({ error: "Visita no encontrada" }, { status: 404 })
  if (session.user.rol !== "ADMIN" && visita.residenteId !== session.user.id) {
    return NextResponse.json({ error: "Sin permisos" }, { status: 403 })
  }
  if (!culActivo(visita.condominio) || !visita.esHuespedTemporal) {
    return NextResponse.json({ error: "Esta visita no requiere certificado" }, { status: 409 })
  }
  if (visita.estado !== EstadoVisita.PENDIENTE) {
    return NextResponse.json({ error: "Solo se puede subir el certificado antes del ingreso" }, { status: 409 })
  }
  // Se puede reemplazar mientras está en revisión. Una vez verificado o decidido
  // por la administración, no: otro PDF no debe poder anular su decisión.
  const previo = visita.verificacionCul?.estado
  if (previo && previo !== "EN_REVISION") {
    const motivo = previo === "RECHAZADO"
      ? "La administración no autorizó a este huésped. Si crees que es un error, habla con ella."
      : "El certificado de esta visita ya está aprobado."
    return NextResponse.json({ error: motivo }, { status: 409 })
  }

  // 2. Verificación (fuera de la transacción: leer el PDF toma un momento).
  const resultado = await evaluarPdfCul(pdf, visita.dniVisitante, visita.horaFin, visita.tipoDocumentoVisitante)

  // Un archivo que no es un CUL no se recibe: no hay nada que revisar.
  if (noEsCertificado(resultado.motivos)) return NextResponse.json({ error: MENSAJE_NO_ES_CUL }, { status: 422 })

  // 3. Guardar y dejar constancia.
  const admins = await withTenant(condominioId, async (tx) => {
    await guardarVerificacion(tx, { visitaId: visita.id, condominioId, pdf, resultado })
    await tx.logActividad.create({
      data: { userId: session.user.id, accion: "SUBIR_CUL", detalle: `Visita ${visita.id}: ${resultado.estado}` },
    })
    if (resultado.estado !== "EN_REVISION" || visita.condominio?.plan !== "PRO") return []
    return tx.user.findMany({ where: { rol: "ADMIN", activo: true }, select: { email: true, nombre: true } })
  })

  for (const admin of admins) {
    await enviarEmailCulEnRevision({
      emailAdmin: admin.email,
      nombreAdmin: admin.nombre,
      condominioNombre: visita.condominio?.nombre ?? "tu edificio",
      departamento: visita.residente.direccion ?? visita.residente.nombre,
    })
  }

  return NextResponse.json({
    estado: resultado.estado,
    ...avisosParaResidente(resultado.estado, resultado.motivos),
  })
}
