"use client"

import { diaLima } from "@/lib/fecha-lima"
import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import { z } from "zod"
import { nuevaVisitaSchema } from "@/lib/validations/visita"
import { normalizarPlacaInput, validarPlaca } from "@/lib/validations/placa"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Checkbox } from "@/components/ui/checkbox"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { NOMBRE_DOCUMENTO, type TipoDocumentoVisitante } from "@/lib/validations/documento"
import { VisitaQrDialog } from "@/components/visitas/visita-qr-dialog"
import type { AvisoCulDatos } from "@/components/visitas/aviso-cul"
import {
  PlusCircle, Trash2, Loader2, Car, User, Calendar, FileText, ShieldCheck
} from "lucide-react"
import { revisarCul, subirCul, MAX_MB_CUL } from "@/lib/cul/subir-cliente"

type VehiculoForm = { placa: string; marca: string; modelo: string; color: string }

const vehVacio = (): VehiculoForm => ({ placa: "", marca: "", modelo: "", color: "" })

export function NuevaVisitaForm({ exigirCul = false }: { exigirCul?: boolean }) {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [visitaCreada, setVisitaCreada] = useState<{
    id: string; codigoQR: string; nombreVisitante: string;
    horaInicio: string; horaFin: string; vehiculos: VehiculoForm[]
    avisoCul?: AvisoCulDatos
  } | null>(null)

  // Cargar plantilla si viene desde /plantillas
  useEffect(() => {
    const raw = sessionStorage.getItem("gatekeeper_plantilla")
    if (raw) {
      try {
        const p = JSON.parse(raw) as { nombreVisitante: string; dniVisitante: string; tipoDocumentoVisitante?: TipoDocumentoVisitante; motivoVisita: string; vehiculos: VehiculoForm[] }
        setNombreVisitante(p.nombreVisitante ?? "")
        setDniVisitante(p.dniVisitante ?? "")
        setTipoDocumento(p.tipoDocumentoVisitante === "CE" ? "CE" : "DNI")
        setMotivoVisita(p.motivoVisita ?? "")
        if (Array.isArray(p.vehiculos) && p.vehiculos.length > 0) {
          setVehiculos(p.vehiculos.slice(0, 3).map((v) => ({
            placa: v.placa ?? "", marca: v.marca ?? "", modelo: v.modelo ?? "", color: v.color ?? "",
          })))
        }
        sessionStorage.removeItem("gatekeeper_plantilla")
        toast.info("Plantilla cargada. Verifica los datos.")
      } catch { /* sin plantilla */ }
    }
  }, [])

  // Campos
  const [nombreVisitante, setNombreVisitante] = useState("")
  const [dniVisitante, setDniVisitante] = useState("")
  const [tipoDocumento, setTipoDocumento] = useState<TipoDocumentoVisitante>("DNI")
  const [motivoVisita, setMotivoVisita] = useState("")
  const [fechaProgramada, setFechaProgramada] = useState(() => diaLima())
  const [horaInicio, setHoraInicio] = useState("09:00")
  const [horaFin, setHoraFin] = useState("11:00")
  const [vehiculos, setVehiculos] = useState<VehiculoForm[]>([])
  const [esRecurrente, setEsRecurrente] = useState(false)
  const [guardarComoPlantilla, setGuardarComoPlantilla] = useState(false)
  const [nombreAlias, setNombreAlias] = useState("")
  const [errors, setErrors] = useState<Record<string, string>>({})
  // Huésped de alquiler temporal (solo si el edificio exige CUL)
  const [esHuespedTemporal, setEsHuespedTemporal] = useState(false)
  const [archivoCul, setArchivoCul] = useState<File | null>(null)
  const [consentimientoCul, setConsentimientoCul] = useState(false)

  // ─── Vehículos ──────────────────────────────────────────────────────────────
  function agregarVehiculo() {
    if (vehiculos.length < 3) setVehiculos([...vehiculos, vehVacio()])
  }

  function eliminarVehiculo(i: number) {
    setVehiculos(vehiculos.filter((_, idx) => idx !== i))
  }

  function actualizarVehiculo(i: number, field: keyof VehiculoForm, value: string) {
    const copia = [...vehiculos]
    if (field === "placa") {
      copia[i][field] = normalizarPlacaInput(value)
    } else {
      copia[i][field] = value
    }
    setVehiculos(copia)

    // Limpiar error de placa en tiempo real
    if (field === "placa") {
      const k = `vehiculos.${i}.placa`
      if (errors[k]) setErrors((e) => { const copy = { ...e }; delete copy[k]; return copy })
    }
  }

  function placaValida(placa: string) {
    if (!placa) return null
    return validarPlaca(placa)
  }

  // ─── Submit ──────────────────────────────────────────────────────────────────
  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setErrors({})

    const data = {
      nombreVisitante, dniVisitante, tipoDocumentoVisitante: tipoDocumento, motivoVisita,
      fechaProgramada, horaInicio, horaFin, vehiculos,
      esRecurrente, guardarComoPlantilla,
      esHuespedTemporal: exigirCul && esHuespedTemporal,
      ...(guardarComoPlantilla ? { nombreAlias } : {}),
    }

    if (exigirCul && esHuespedTemporal) {
      const errCul: Record<string, string> = {}
      if (!archivoCul) errCul.archivoCul = "Adjunta el Certificado Único Laboral (PDF) del huésped"
      else if (archivoCul.size > MAX_MB_CUL * 1024 * 1024) errCul.archivoCul = `El archivo pesa más de ${MAX_MB_CUL} MB`
      if (!consentimientoCul) errCul.consentimientoCul = "Confirma que el huésped autorizó el uso de su certificado"
      if (Object.keys(errCul).length) {
        setErrors(errCul)
        toast.error("Falta el certificado del huésped")
        return
      }
    }

    const parsed = nuevaVisitaSchema.safeParse(data)
    if (!parsed.success) {
      const errMap: Record<string, string> = {}
      parsed.error.issues.forEach((issue) => {
        const key = issue.path.join(".")
        errMap[key] = issue.message
      })
      setErrors(errMap)
      toast.error("Revisa los campos marcados en rojo")
      return
    }

    setLoading(true)
    try {
      // Antes de crear nada: si el archivo no es un CUL, se corrige aquí mismo.
      if (parsed.data.esHuespedTemporal && archivoCul) {
        const error = await revisarCul(archivoCul)
        if (error) {
          setErrors({ archivoCul: error })
          toast.error("No se registró la visita: revisa el certificado")
          document.getElementById("cul")?.scrollIntoView({ block: "center" })
          return
        }
      }

      const res = await fetch("/api/visitas", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      })

      if (!res.ok) {
        const err = await res.json()
        toast.error(err.error ?? "Error al crear la visita")
        return
      }

      const visita = await res.json()
      toast.success("Visita registrada exitosamente")
      let avisoCul: AvisoCulDatos | undefined
      if (visita.esHuespedTemporal && archivoCul) {
        const r = await subirCul(visita.id, archivoCul)
        if (r.ok && r.estado === "VERIFICADO") toast.success(r.mensaje)
        else avisoCul = { mensaje: r.mensaje, avisos: r.avisos }
      }
      setVisitaCreada({
        id: visita.id,
        codigoQR: visita.codigoQR,
        nombreVisitante: visita.nombreVisitante,
        horaInicio: visita.horaInicio,
        horaFin: visita.horaFin,
        vehiculos: visita.vehiculos,
        avisoCul,
      })
    } catch {
      toast.error("Error de conexión")
    } finally {
      setLoading(false)
    }
  }

  // ─── Render ──────────────────────────────────────────────────────────────────
  return (
    <>
      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Visitante */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <User className="h-4 w-4" /> Datos del visitante
            </CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="nombre">Nombre completo *</Label>
              <Input
                id="nombre"
                placeholder="Ej. Juan Pérez García"
                value={nombreVisitante}
                onChange={(e) => setNombreVisitante(e.target.value)}
              />
              {errors.nombreVisitante && <p className="text-xs text-destructive">{errors.nombreVisitante}</p>}
            </div>

            <div className="space-y-2">
              <Label htmlFor="dni">Documento de identidad *</Label>
              <div className="flex gap-2">
                <Select value={tipoDocumento} onValueChange={(v) => setTipoDocumento(v as TipoDocumentoVisitante)}>
                  <SelectTrigger className="w-[9.5rem] shrink-0" aria-label="Tipo de documento">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="DNI">{NOMBRE_DOCUMENTO.DNI}</SelectItem>
                    <SelectItem value="CE">{NOMBRE_DOCUMENTO.CE}</SelectItem>
                  </SelectContent>
                </Select>
                <Input
                  id="dni"
                  inputMode="numeric"
                  placeholder={tipoDocumento === "DNI" ? "12345678" : "001234567"}
                  maxLength={tipoDocumento === "DNI" ? 8 : 12}
                  value={dniVisitante}
                  onChange={(e) => setDniVisitante(e.target.value.replace(/\D/g, ""))}
                />
              </div>
              {errors.dniVisitante && <p className="text-xs text-destructive">{errors.dniVisitante}</p>}
            </div>

            <div className="space-y-2 sm:col-span-2">
              <Label htmlFor="motivo">Motivo de la visita *</Label>
              <Input
                id="motivo"
                placeholder="Ej. Visita familiar, técnico, entrega de paquete..."
                value={motivoVisita}
                onChange={(e) => setMotivoVisita(e.target.value)}
              />
              {errors.motivoVisita && <p className="text-xs text-destructive">{errors.motivoVisita}</p>}
            </div>
          </CardContent>
        </Card>

        {/* Fecha y hora */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <Calendar className="h-4 w-4" /> Fecha y horario esperado
            </CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="space-y-2">
              <Label htmlFor="fecha">Fecha *</Label>
              <Input
                id="fecha"
                type="date"
                value={fechaProgramada}
                min={diaLima()}
                onChange={(e) => setFechaProgramada(e.target.value)}
              />
              {errors.fechaProgramada && <p className="text-xs text-destructive">{errors.fechaProgramada}</p>}
            </div>

            <div className="space-y-2">
              <Label htmlFor="horaInicio">Hora de llegada *</Label>
              <Input
                id="horaInicio"
                type="time"
                value={horaInicio}
                onChange={(e) => setHoraInicio(e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="horaFin">Hora de salida estimada *</Label>
              <Input
                id="horaFin"
                type="time"
                value={horaFin}
                onChange={(e) => setHoraFin(e.target.value)}
              />
              {errors.horaFin && <p className="text-xs text-destructive">{errors.horaFin}</p>}
            </div>
          </CardContent>
        </Card>

        {/* Vehículos */}
        <Card>
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-base flex items-center gap-2">
                <Car className="h-4 w-4" /> Vehículo(s)
                <span className="text-xs font-normal text-muted-foreground ml-1">
                  {vehiculos.length === 0 ? "(opcional)" : `(${vehiculos.length}/3)`}
                </span>
              </CardTitle>
              {vehiculos.length < 3 && (
                <Button type="button" variant="outline" size="sm" onClick={agregarVehiculo}>
                  <PlusCircle className="h-4 w-4 mr-1" />
                  Agregar vehículo
                </Button>
              )}
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            {errors.vehiculos && (
              <p className="text-sm text-destructive">{errors.vehiculos}</p>
            )}
            {vehiculos.length === 0 ? (
              <div className="rounded-xl border border-dashed border-muted-foreground/25 bg-muted/10 p-6 text-center">
                <Car className="h-8 w-8 mx-auto text-muted-foreground/30 mb-2" />
                <p className="text-sm text-muted-foreground">Sin vehículo</p>
                <p className="text-xs text-muted-foreground/60 mt-1">
                  Si el visitante llega en auto, moto u otro vehículo, usa el botón de arriba
                </p>
              </div>
            ) : (
              vehiculos.map((veh, i) => (
                <div key={i} className="space-y-3">
                  {i > 0 && <Separator />}
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-medium text-muted-foreground">
                      Vehículo {i + 1}
                    </p>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="text-destructive h-7 px-2"
                      onClick={() => eliminarVehiculo(i)}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <div className="col-span-2 sm:col-span-1 space-y-1.5">
                      <Label className="text-xs">Placa <span className="text-muted-foreground font-normal">(opcional)</span></Label>
                      <div className="relative">
                        <Input
                          placeholder="A1B-234"
                          value={veh.placa}
                          onChange={(e) => actualizarVehiculo(i, "placa", e.target.value)}
                          className={`font-mono uppercase ${
                            veh.placa && !placaValida(veh.placa)
                              ? "border-destructive focus-visible:ring-destructive"
                              : veh.placa && placaValida(veh.placa)
                              ? "border-green-500 focus-visible:ring-green-500"
                              : ""
                          }`}
                          maxLength={9}
                        />
                      </div>
                      {errors[`vehiculos.${i}.placa`] && (
                        <p className="text-xs text-destructive">{errors[`vehiculos.${i}.placa`]}</p>
                      )}
                      {veh.placa && !validarPlaca(veh.placa) && (
                        <p className="text-xs text-muted-foreground">
                          Formatos válidos: A1B-234 / ABC-123 / A1-2345
                        </p>
                      )}
                    </div>

                    <div className="space-y-1.5">
                      <Label className="text-xs">Marca</Label>
                      <Input
                        placeholder="Toyota"
                        value={veh.marca}
                        onChange={(e) => actualizarVehiculo(i, "marca", e.target.value)}
                      />
                    </div>

                    <div className="space-y-1.5">
                      <Label className="text-xs">Modelo</Label>
                      <Input
                        placeholder="Yaris"
                        value={veh.modelo}
                        onChange={(e) => actualizarVehiculo(i, "modelo", e.target.value)}
                      />
                    </div>

                    <div className="space-y-1.5">
                      <Label className="text-xs">Color</Label>
                      <Input
                        placeholder="Blanco"
                        value={veh.color}
                        onChange={(e) => actualizarVehiculo(i, "color", e.target.value)}
                      />
                    </div>
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        {/* Opciones */}
        {exigirCul && (
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <ShieldCheck className="h-4 w-4" /> Huésped de alquiler temporal
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-start space-x-2">
                <Checkbox
                  id="huesped"
                  checked={esHuespedTemporal}
                  onCheckedChange={(v) => setEsHuespedTemporal(v === true)}
                />
                <Label htmlFor="huesped" className="cursor-pointer leading-snug">
                  Es huésped de Airbnb u otra aplicación de alquiler temporal
                </Label>
              </div>
              {esHuespedTemporal && (
                <div className="ml-6 space-y-3">
                  <p className="text-sm text-muted-foreground">
                    Tu edificio pide el Certificado Único Laboral (CUL) del huésped. Lo saca gratis en
                    gob.pe con su DNI o carné de extranjería (no con pasaporte) y dura 3 meses. La plataforma lo verifica sola; si hay alguna observación,
                    lo revisa la administración. El vigilante no ve el contenido del certificado.
                  </p>
                  <div className="space-y-1.5">
                    <Label htmlFor="cul" className="text-sm">Certificado Único Laboral (PDF) *</Label>
                    <Input
                      id="cul"
                      type="file"
                      accept="application/pdf,.pdf"
                      onChange={(e) => {
                        setArchivoCul(e.target.files?.[0] ?? null)
                        setErrors(({ archivoCul: _, ...resto }) => resto)
                      }}
                      className="max-w-sm"
                    />
                    {errors.archivoCul && <p role="alert" className="text-sm font-medium text-destructive">{errors.archivoCul}.</p>}
                  </div>
                  <div className="flex items-start space-x-2">
                    <Checkbox
                      id="consentimiento-cul"
                      checked={consentimientoCul}
                      onCheckedChange={(v) => setConsentimientoCul(v === true)}
                    />
                    <Label htmlFor="consentimiento-cul" className="cursor-pointer text-sm leading-snug">
                      El huésped me entregó su certificado y autorizó que el edificio lo use para
                      verificar su ingreso y que yo, como su anfitrión, conozca el resultado, incluso si registra
                      antecedentes (Ley 29733). La plataforma guarda el resultado; el documento, solo mientras la
                      administración lo revisa.
                    </Label>
                  </div>
                  {errors.consentimientoCul && <p className="text-xs text-destructive">{errors.consentimientoCul}</p>}
                </div>
              )}
            </CardContent>
          </Card>
        )}

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <FileText className="h-4 w-4" /> Opciones adicionales
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center space-x-2">
              <Checkbox
                id="recurrente"
                checked={esRecurrente}
                onCheckedChange={(v) => setEsRecurrente(v === true)}
              />
              <Label htmlFor="recurrente" className="cursor-pointer">
                Visita recurrente (el visitante viene regularmente)
              </Label>
            </div>

            <div className="flex items-center space-x-2">
              <Checkbox
                id="plantilla"
                checked={guardarComoPlantilla}
                onCheckedChange={(v) => setGuardarComoPlantilla(v === true)}
              />
              <Label htmlFor="plantilla" className="cursor-pointer">
                Guardar como visita frecuente (plantilla)
              </Label>
            </div>

            {guardarComoPlantilla && (
              <div className="ml-6 space-y-1.5">
                <Label htmlFor="alias" className="text-sm">Nombre de la plantilla *</Label>
                <Input
                  id="alias"
                  placeholder="Ej. Gasero, Empleada del hogar, Doctor García..."
                  value={nombreAlias}
                  onChange={(e) => setNombreAlias(e.target.value)}
                  className="max-w-sm"
                />
                {errors.nombreAlias && <p className="text-xs text-destructive">{errors.nombreAlias}</p>}
              </div>
            )}
          </CardContent>
        </Card>

        <div className="flex gap-3">
          <Button type="submit" disabled={loading} className="flex-1 sm:flex-none sm:min-w-40">
            {loading ? (
              <><Loader2 className="h-4 w-4 mr-2 animate-spin" /> Registrando...</>
            ) : (
              "Registrar visita"
            )}
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={() => router.push("/residente/dashboard")}
            disabled={loading}
          >
            Cancelar
          </Button>
        </div>
      </form>

      {/* Modal QR post-creación */}
      {visitaCreada && (
        <VisitaQrDialog
          open={true}
          onClose={() => {
            setVisitaCreada(null)
            router.push("/residente/historial")
          }}
          visita={visitaCreada}
          avisoCul={visitaCreada.avisoCul}
        />
      )}
    </>
  )
}
