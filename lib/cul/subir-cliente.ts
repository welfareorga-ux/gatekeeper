/** Sube el CUL de una visita desde el navegador y devuelve un mensaje para el residente. */
export async function subirCul(visitaId: string, archivo: File): Promise<{ ok: boolean; estado?: string; mensaje: string; avisos: string[] }> {
  const form = new FormData()
  form.append("cul", archivo)
  form.append("consentimiento", "true")
  try {
    const res = await fetch(`/api/visitas/${visitaId}/cul`, { method: "POST", body: form })
    const data = await res.json().catch(() => ({}))
    if (!res.ok) return { ok: false, mensaje: data.error ?? "No se pudo subir el certificado", avisos: [] }
    const avisos: string[] = data.avisos ?? []
    if (data.estado === "VERIFICADO") return { ok: true, estado: data.estado, mensaje: "Certificado verificado: el huésped puede ingresar", avisos }
    return {
      ok: true,
      estado: data.estado,
      mensaje: data.corregible
        ? "El certificado no pasó la verificación. Puedes subir otro o esperar a la administración"
        : "La administración revisará el certificado antes del ingreso",
      avisos,
    }
  } catch {
    return { ok: false, mensaje: "Error de conexión al subir el certificado", avisos: [] }
  }
}

export const MAX_MB_CUL = 2
