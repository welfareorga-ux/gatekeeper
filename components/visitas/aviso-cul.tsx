import { AlertTriangle } from "lucide-react"

export interface AvisoCulDatos {
  mensaje: string
  avisos: string[]
}

/**
 * Aviso fijo de que el huésped todavía no puede ingresar por su certificado.
 * No es un toast: el residente debe poder leerlo con calma y resolverlo.
 */
export function AvisoCul({ aviso, ayuda }: { aviso: AvisoCulDatos; ayuda?: string }) {
  return (
    <div role="alert" className="w-full rounded-lg border border-destructive/50 bg-destructive/10 p-3 text-sm text-destructive">
      <p className="flex items-start gap-2 font-semibold">
        <AlertTriangle className="h-4 w-4 mt-0.5 shrink-0" />
        El huésped todavía no puede ingresar
      </p>
      <p className="mt-1">{aviso.mensaje.replace(/\.$/, "")}.</p>
      {aviso.avisos.length > 0 && (
        <ul className="mt-1 list-disc pl-5 space-y-0.5">
          {aviso.avisos.map((a) => <li key={a}>{a}.</li>)}
        </ul>
      )}
      {ayuda && <p className="mt-2 text-foreground">{ayuda}</p>}
    </div>
  )
}
