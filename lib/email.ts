import { Resend } from "resend"
import { LIMITES_GRATIS } from "@/lib/limites-plan"

// Inicialización perezosa: el constructor de Resend lanza si falta la API key.
// Crearlo al importar el módulo rompía `next build` (page-data collection) sin la
// env var. Lo instanciamos en el primer envío, ya en runtime, donde la clave existe.
let _resend: Resend | null = null
function getResend(): Resend {
  if (!_resend) _resend = new Resend(process.env.RESEND_API_KEY)
  return _resend
}
const FROM = "Gatekeeper <noreply@gatekeeper-app.org>"

function formatHora(date: Date) {
  return date.toLocaleTimeString("es-PE", {
    hour: "2-digit", minute: "2-digit", timeZone: "America/Lima",
  })
}

function formatFecha(date: Date) {
  return date.toLocaleDateString("es-PE", {
    weekday: "long", day: "numeric", month: "long", timeZone: "America/Lima",
  })
}

export async function enviarNotificacionIngreso({
  emailResidente,
  nombreResidente,
  nombreVisitante,
  placa,
  condominioNombre,
  horaIngreso,
}: {
  emailResidente: string
  nombreResidente: string
  nombreVisitante: string
  placa: string
  condominioNombre: string
  horaIngreso: Date
}) {
  try {
    await getResend().emails.send({
      from: FROM,
      to: emailResidente,
      subject: `🚗 ${nombreVisitante} ingresó a ${condominioNombre}`,
      html: `
        <div style="font-family:sans-serif;max-width:520px;margin:0 auto;background:#f9fafb;padding:32px 24px;border-radius:12px">
          <div style="background:#111827;padding:20px 24px;border-radius:8px;margin-bottom:24px">
            <h1 style="color:#fff;font-size:20px;margin:0">🛡️ Gatekeeper</h1>
            <p style="color:#9ca3af;font-size:13px;margin:4px 0 0">Sistema de control de acceso</p>
          </div>

          <h2 style="color:#111827;font-size:18px;margin:0 0 8px">Ingreso registrado</h2>
          <p style="color:#6b7280;font-size:14px;margin:0 0 24px">Hola <strong>${nombreResidente}</strong>, tu visita acaba de ingresar al condominio.</p>

          <div style="background:#fff;border:1px solid #e5e7eb;border-radius:8px;padding:20px;margin-bottom:16px">
            <table style="width:100%;border-collapse:collapse">
              <tr><td style="padding:8px 0;color:#6b7280;font-size:13px;width:40%">Visitante</td><td style="padding:8px 0;font-weight:600;font-size:14px;color:#111827">${nombreVisitante}</td></tr>
              <tr><td style="padding:8px 0;color:#6b7280;font-size:13px">Vehículo</td><td style="padding:8px 0;font-weight:600;font-size:14px;color:#111827;font-family:monospace">${placa}</td></tr>
              <tr><td style="padding:8px 0;color:#6b7280;font-size:13px">Hora de ingreso</td><td style="padding:8px 0;font-weight:600;font-size:14px;color:#111827">${formatHora(horaIngreso)} — ${formatFecha(horaIngreso)}</td></tr>
              <tr><td style="padding:8px 0;color:#6b7280;font-size:13px">Condominio</td><td style="padding:8px 0;font-weight:600;font-size:14px;color:#111827">${condominioNombre}</td></tr>
            </table>
          </div>

          <div style="background:#ecfdf5;border:1px solid #6ee7b7;border-radius:8px;padding:14px 16px">
            <p style="color:#065f46;font-size:13px;margin:0">✅ El ingreso fue verificado y registrado por el vigilante de turno.</p>
          </div>

          <p style="color:#9ca3af;font-size:11px;margin:24px 0 0;text-align:center">Este es un mensaje automático de Gatekeeper — no responder.</p>
        </div>
      `,
    })
  } catch (err) {
    console.error("[email] Error al enviar notificación de ingreso:", err)
  }
}

export async function enviarNotificacionSalida({
  emailResidente,
  nombreResidente,
  nombreVisitante,
  placa,
  condominioNombre,
  horaIngreso,
  horaSalida,
}: {
  emailResidente: string
  nombreResidente: string
  nombreVisitante: string
  placa: string
  condominioNombre: string
  horaIngreso: Date
  horaSalida: Date
}) {
  const minutos = Math.round((horaSalida.getTime() - horaIngreso.getTime()) / 60000)
  const duracion = minutos < 60
    ? `${minutos} min`
    : `${Math.floor(minutos / 60)}h ${minutos % 60}min`

  try {
    await getResend().emails.send({
      from: FROM,
      to: emailResidente,
      subject: `👋 ${nombreVisitante} salió de ${condominioNombre}`,
      html: `
        <div style="font-family:sans-serif;max-width:520px;margin:0 auto;background:#f9fafb;padding:32px 24px;border-radius:12px">
          <div style="background:#111827;padding:20px 24px;border-radius:8px;margin-bottom:24px">
            <h1 style="color:#fff;font-size:20px;margin:0">🛡️ Gatekeeper</h1>
            <p style="color:#9ca3af;font-size:13px;margin:4px 0 0">Sistema de control de acceso</p>
          </div>

          <h2 style="color:#111827;font-size:18px;margin:0 0 8px">Salida registrada</h2>
          <p style="color:#6b7280;font-size:14px;margin:0 0 24px">Hola <strong>${nombreResidente}</strong>, tu visita ha salido del condominio.</p>

          <div style="background:#fff;border:1px solid #e5e7eb;border-radius:8px;padding:20px;margin-bottom:16px">
            <table style="width:100%;border-collapse:collapse">
              <tr><td style="padding:8px 0;color:#6b7280;font-size:13px;width:40%">Visitante</td><td style="padding:8px 0;font-weight:600;font-size:14px;color:#111827">${nombreVisitante}</td></tr>
              <tr><td style="padding:8px 0;color:#6b7280;font-size:13px">Vehículo</td><td style="padding:8px 0;font-weight:600;font-size:14px;color:#111827;font-family:monospace">${placa}</td></tr>
              <tr><td style="padding:8px 0;color:#6b7280;font-size:13px">Ingresó</td><td style="padding:8px 0;font-size:14px;color:#111827">${formatHora(horaIngreso)}</td></tr>
              <tr><td style="padding:8px 0;color:#6b7280;font-size:13px">Salió</td><td style="padding:8px 0;font-weight:600;font-size:14px;color:#111827">${formatHora(horaSalida)}</td></tr>
              <tr><td style="padding:8px 0;color:#6b7280;font-size:13px">Permanencia</td><td style="padding:8px 0;font-weight:600;font-size:14px;color:#111827">${duracion}</td></tr>
              <tr><td style="padding:8px 0;color:#6b7280;font-size:13px">Condominio</td><td style="padding:8px 0;font-weight:600;font-size:14px;color:#111827">${condominioNombre}</td></tr>
            </table>
          </div>

          <div style="background:#eff6ff;border:1px solid #93c5fd;border-radius:8px;padding:14px 16px">
            <p style="color:#1e40af;font-size:13px;margin:0">📋 La salida fue registrada por el vigilante de turno.</p>
          </div>

          <p style="color:#9ca3af;font-size:11px;margin:24px 0 0;text-align:center">Este es un mensaje automático de Gatekeeper — no responder.</p>
        </div>
      `,
    })
  } catch (err) {
    console.error("[email] Error al enviar notificación de salida:", err)
  }
}

export async function enviarEmailRecuperarContrasena({
  email,
  nombre,
  resetUrl,
}: {
  email: string
  nombre: string
  resetUrl: string
}) {
  // No atrapar el error — dejar que suba para que aparezca en los logs de Vercel
  await getResend().emails.send({
      from: FROM,
      to: email,
      subject: `🔑 Recuperar contraseña — Gatekeeper`,
      html: `
        <div style="font-family:sans-serif;max-width:520px;margin:0 auto;background:#f9fafb;padding:32px 24px;border-radius:12px">
          <div style="background:#111827;padding:20px 24px;border-radius:8px;margin-bottom:24px">
            <h1 style="color:#fff;font-size:20px;margin:0">🛡️ Gatekeeper</h1>
            <p style="color:#9ca3af;font-size:13px;margin:4px 0 0">Sistema de control de acceso</p>
          </div>

          <h2 style="color:#111827;font-size:18px;margin:0 0 8px">Recuperar contraseña</h2>
          <p style="color:#6b7280;font-size:14px;margin:0 0 24px">
            Hola <strong>${nombre}</strong>, recibimos una solicitud para restablecer la contraseña de tu cuenta.
          </p>

          <a href="${resetUrl}"
             style="display:inline-block;background:#111827;color:#fff;padding:14px 28px;border-radius:8px;text-decoration:none;font-size:14px;font-weight:600;margin-bottom:24px">
            Restablecer contraseña
          </a>

          <div style="background:#fff;border:1px solid #e5e7eb;border-radius:8px;padding:16px;margin-bottom:16px">
            <p style="color:#6b7280;font-size:13px;margin:0 0 4px">O copia este enlace en tu navegador:</p>
            <p style="color:#111827;font-size:12px;word-break:break-all;font-family:monospace;margin:0">${resetUrl}</p>
          </div>

          <div style="background:#fef3c7;border:1px solid #f59e0b;border-radius:8px;padding:14px 16px">
            <p style="color:#92400e;font-size:13px;margin:0">⏰ Este enlace expira en <strong>1 hora</strong>. Si no solicitaste este cambio, ignora este correo.</p>
          </div>

          <p style="color:#9ca3af;font-size:11px;margin:24px 0 0;text-align:center">Este es un mensaje automático de Gatekeeper — no responder.</p>
        </div>
      `,
  })
}

export async function enviarEmailBienvenida({
  email,
  nombre,
  condominioNombre,
  planLabel,
  loginUrl,
}: {
  email: string
  nombre: string
  condominioNombre: string
  planLabel: string
  loginUrl: string
}) {
  try {
    await getResend().emails.send({
      from: FROM,
      to: email,
      subject: `¡Bienvenido a Gatekeeper! Tu cuenta está lista`,
      html: `
        <div style="font-family:sans-serif;max-width:520px;margin:0 auto;background:#f9fafb;padding:32px 24px;border-radius:12px">
          <div style="background:#111827;padding:20px 24px;border-radius:8px;margin-bottom:24px">
            <h1 style="color:#fff;font-size:20px;margin:0">🛡️ Gatekeeper</h1>
            <p style="color:#9ca3af;font-size:13px;margin:4px 0 0">Sistema de control de acceso vehicular</p>
          </div>

          <h2 style="color:#111827;font-size:20px;margin:0 0 8px">¡Bienvenido, ${nombre}!</h2>
          <p style="color:#6b7280;font-size:14px;margin:0 0 24px">
            Tu suscripción fue activada correctamente. Ya puedes acceder a tu panel de administración.
          </p>

          <div style="background:#fff;border:1px solid #e5e7eb;border-radius:8px;padding:20px;margin-bottom:24px">
            <table style="width:100%;border-collapse:collapse">
              <tr><td style="padding:8px 0;color:#6b7280;font-size:13px;width:40%">Condominio</td><td style="padding:8px 0;font-weight:600;font-size:14px;color:#111827">${condominioNombre}</td></tr>
              <tr><td style="padding:8px 0;color:#6b7280;font-size:13px">Plan</td><td style="padding:8px 0;font-weight:600;font-size:14px;color:#111827">${planLabel}</td></tr>
              <tr><td style="padding:8px 0;color:#6b7280;font-size:13px">Email de acceso</td><td style="padding:8px 0;font-size:14px;color:#111827">${email}</td></tr>
            </table>
          </div>

          <a href="${loginUrl}"
             style="display:inline-block;background:#111827;color:#fff;padding:14px 28px;border-radius:8px;text-decoration:none;font-size:14px;font-weight:600;margin-bottom:24px">
            Acceder al panel →
          </a>

          <div style="background:#ecfdf5;border:1px solid #6ee7b7;border-radius:8px;padding:14px 16px;margin-bottom:16px">
            <p style="color:#065f46;font-size:13px;margin:0">
              ✅ Tu primer paso: agregar residentes y vigilantes desde <strong>Usuarios</strong> en el panel.
            </p>
          </div>

          <div style="background:#f0fdf4;border:1px solid #86efac;border-radius:8px;padding:14px 16px;margin-bottom:16px">
            <p style="color:#166534;font-size:13px;margin:0">
              📖 Consulta el manual completo y compártelo con tu equipo:<br/>
              <a href="https://gatekeeper-app.org/manual" style="color:#166534;font-weight:600;">gatekeeper-app.org/manual</a>
            </p>
          </div>

          <p style="color:#9ca3af;font-size:11px;margin:24px 0 0;text-align:center">
            ¿Necesitas ayuda? Escríbenos a soporte@gatekeeper-app.org
          </p>
        </div>
      `,
    })
  } catch (err) {
    console.error("[email] Error al enviar email de bienvenida:", err)
  }
}

/** Alta en el plan GRATIS. No hay prueba con fecha de vencimiento: no caduca. */
export async function enviarEmailBienvenidaGratis({
  email,
  nombre,
  condominioNombre,
  loginUrl,
}: {
  email: string
  nombre: string
  condominioNombre: string
  loginUrl: string
}) {
  try {
    await getResend().emails.send({
      from: FROM,
      to: email,
      subject: `¡Bienvenido a Gatekeeper! Tu cuenta gratuita está lista`,
      html: `
        <div style="font-family:sans-serif;max-width:520px;margin:0 auto;background:#f9fafb;padding:32px 24px;border-radius:12px">
          <div style="background:#111827;padding:20px 24px;border-radius:8px;margin-bottom:24px">
            <h1 style="color:#fff;font-size:20px;margin:0">🛡️ Gatekeeper</h1>
            <p style="color:#9ca3af;font-size:13px;margin:4px 0 0">Sistema de control de acceso vehicular</p>
          </div>

          <h2 style="color:#111827;font-size:20px;margin:0 0 8px">¡Bienvenido, ${nombre}!</h2>
          <p style="color:#6b7280;font-size:14px;margin:0 0 24px">
            Tu cuenta <strong>gratuita</strong> ya está activa. No caduca y no necesitas tarjeta: úsala el tiempo que quieras.
          </p>

          <div style="background:#fff;border:1px solid #e5e7eb;border-radius:8px;padding:20px;margin-bottom:24px">
            <table style="width:100%;border-collapse:collapse">
              <tr><td style="padding:8px 0;color:#6b7280;font-size:13px;width:40%">Organización</td><td style="padding:8px 0;font-weight:600;font-size:14px;color:#111827">${condominioNombre}</td></tr>
              <tr><td style="padding:8px 0;color:#6b7280;font-size:13px">Plan</td><td style="padding:8px 0;font-weight:600;font-size:14px;color:#059669">Gratis · Sin fecha de vencimiento</td></tr>
              <tr><td style="padding:8px 0;color:#6b7280;font-size:13px">Incluye</td><td style="padding:8px 0;font-size:14px;color:#111827">1 administrador · 1 vigilante · 2 residentes · 10 visitas al mes</td></tr>
              <tr><td style="padding:8px 0;color:#6b7280;font-size:13px">Email de acceso</td><td style="padding:8px 0;font-size:14px;color:#111827">${email}</td></tr>
            </table>
          </div>

          <a href="${loginUrl}"
             style="display:inline-block;background:#111827;color:#fff;padding:14px 28px;border-radius:8px;text-decoration:none;font-size:14px;font-weight:600;margin-bottom:24px">
            Acceder al panel →
          </a>

          <div style="background:#eff6ff;border:1px solid #3b82f6;border-radius:8px;padding:14px 16px;margin-bottom:16px">
            <p style="color:#1e40af;font-size:13px;margin:0">
              ¿Necesitas más residentes, más vigilantes, reportes o notificaciones por correo?
              Puedes pasar al plan <strong>Pro</strong> cuando quieras desde <strong>Suscripción</strong> en el panel.
            </p>
          </div>

          <p style="color:#9ca3af;font-size:11px;margin:24px 0 0;text-align:center">
            ¿Necesitas ayuda? Escríbenos a soporte@gatekeeper-app.org
          </p>
        </div>
      `,
    })
  } catch (err) {
    console.error("[email] Error al enviar email de bienvenida gratis:", err)
  }
}

export async function enviarNotificacionServicioContratado({
  nombre,
  email,
  servicioNombre,
  precio,
  condominioNombre,
}: {
  nombre: string
  email: string
  servicioNombre: string
  precio: string
  condominioNombre: string
}) {
  const fecha = new Date().toLocaleDateString("es-PE", {
    day: "numeric", month: "long", year: "numeric", timeZone: "America/Lima",
  })
  try {
    await getResend().emails.send({
      from: FROM,
      to: "welfareorga@gmail.com",
      subject: `💼 Nuevo servicio contratado: ${servicioNombre}`,
      html: `
        <div style="font-family:sans-serif;max-width:520px;margin:0 auto;background:#f9fafb;padding:32px 24px;border-radius:12px">
          <div style="background:#111827;padding:20px 24px;border-radius:8px;margin-bottom:24px">
            <h1 style="color:#fff;font-size:20px;margin:0">🛡️ Gatekeeper</h1>
            <p style="color:#9ca3af;font-size:13px;margin:4px 0 0">Notificación interna</p>
          </div>

          <h2 style="color:#111827;font-size:18px;margin:0 0 8px">Nuevo servicio contratado</h2>
          <p style="color:#6b7280;font-size:14px;margin:0 0 24px">
            Un cliente ha contratado un servicio adicional de Gatekeeper.
          </p>

          <div style="background:#fff;border:1px solid #e5e7eb;border-radius:8px;padding:20px;margin-bottom:16px">
            <table style="width:100%;border-collapse:collapse">
              <tr><td style="padding:8px 0;color:#6b7280;font-size:13px;width:40%">Servicio</td><td style="padding:8px 0;font-weight:600;font-size:14px;color:#111827">${servicioNombre}</td></tr>
              <tr><td style="padding:8px 0;color:#6b7280;font-size:13px">Monto cobrado</td><td style="padding:8px 0;font-weight:600;font-size:14px;color:#059669">${precio}</td></tr>
              <tr><td style="padding:8px 0;color:#6b7280;font-size:13px">Cliente</td><td style="padding:8px 0;font-weight:600;font-size:14px;color:#111827">${nombre}</td></tr>
              <tr><td style="padding:8px 0;color:#6b7280;font-size:13px">Email</td><td style="padding:8px 0;font-size:14px;color:#111827">${email}</td></tr>
              <tr><td style="padding:8px 0;color:#6b7280;font-size:13px">Condominio</td><td style="padding:8px 0;font-size:14px;color:#111827">${condominioNombre}</td></tr>
              <tr><td style="padding:8px 0;color:#6b7280;font-size:13px">Fecha</td><td style="padding:8px 0;font-size:14px;color:#111827">${fecha}</td></tr>
            </table>
          </div>

          <div style="background:#ecfdf5;border:1px solid #6ee7b7;border-radius:8px;padding:14px 16px">
            <p style="color:#065f46;font-size:13px;margin:0">✅ El pago fue procesado exitosamente por Culqi. Coordina la sesión de implementación con el cliente.</p>
          </div>
        </div>
      `,
    })
  } catch (err) {
    console.error("[email] Error al enviar notificación de servicio contratado:", err)
  }
}

export async function enviarManualUso({
  email,
  nombre,
  condominioNombre,
  loginUrl,
}: {
  email: string
  nombre: string
  condominioNombre: string
  loginUrl: string
}) {
  try {
    await getResend().emails.send({
      from: FROM,
      to: email,
      subject: `📋 Manual de uso de Gatekeeper — ${condominioNombre}`,
      html: `
        <div style="font-family:sans-serif;max-width:560px;margin:0 auto;background:#f9fafb;padding:32px 24px;border-radius:12px">
          <div style="background:#111827;padding:20px 24px;border-radius:8px;margin-bottom:24px">
            <h1 style="color:#fff;font-size:20px;margin:0">🛡️ Gatekeeper</h1>
            <p style="color:#9ca3af;font-size:13px;margin:4px 0 0">Manual de uso — ${condominioNombre}</p>
          </div>

          <h2 style="color:#111827;font-size:18px;margin:0 0 6px">Hola, ${nombre}</h2>
          <p style="color:#6b7280;font-size:14px;margin:0 0 24px">
            Aquí tienes el manual básico de Gatekeeper para que tú y tu equipo comiencen a usar la plataforma de inmediato.
          </p>

          <!-- ADMINISTRADOR -->
          <div style="background:#fff;border:1px solid #e5e7eb;border-radius:8px;padding:20px;margin-bottom:16px">
            <h3 style="color:#111827;font-size:15px;margin:0 0 12px;border-bottom:1px solid #f3f4f6;padding-bottom:8px">
              🏢 Guía del Administrador
            </h3>

            <p style="color:#374151;font-size:13px;font-weight:600;margin:12px 0 6px">Agregar residentes y vigilantes</p>
            <ol style="color:#6b7280;font-size:13px;margin:0;padding-left:20px;line-height:1.8">
              <li>Accede al panel → <strong>Usuarios</strong> en el menú lateral.</li>
              <li>Haz clic en <strong>"Nuevo usuario"</strong>.</li>
              <li>Ingresa nombre, email y asigna el rol (RESIDENTE o VIGILANTE).</li>
              <li>Copia y comparte las credenciales con cada usuario.</li>
            </ol>

            <p style="color:#374151;font-size:13px;font-weight:600;margin:14px 0 6px">Reportes y exportación</p>
            <ol style="color:#6b7280;font-size:13px;margin:0;padding-left:20px;line-height:1.8">
              <li>Ve a <strong>Reportes</strong>: visitas por día, por residente, vehículos frecuentes.</li>
              <li>Exporta a <strong>Excel o PDF</strong> con un clic.</li>
            </ol>

            <p style="color:#374151;font-size:13px;font-weight:600;margin:14px 0 6px">Auditoría y alertas</p>
            <ol style="color:#6b7280;font-size:13px;margin:0;padding-left:20px;line-height:1.8">
              <li><strong>Auditoría</strong>: historial completo de acciones de todos los usuarios.</li>
              <li><strong>Alertas</strong>: marca vehículos o personas que requieran seguimiento especial.</li>
            </ol>

            <p style="color:#374151;font-size:13px;font-weight:600;margin:14px 0 6px">Gestión de suscripción</p>
            <ol style="color:#6b7280;font-size:13px;margin:0;padding-left:20px;line-height:1.8">
              <li>Ve a <strong>Suscripción</strong> para cambiar de plan o cancelar.</li>
            </ol>
          </div>

          <!-- VIGILANTE -->
          <div style="background:#fff;border:1px solid #e5e7eb;border-radius:8px;padding:20px;margin-bottom:16px">
            <h3 style="color:#111827;font-size:15px;margin:0 0 12px;border-bottom:1px solid #f3f4f6;padding-bottom:8px">
              👮 Guía del Vigilante
            </h3>

            <p style="color:#374151;font-size:13px;font-weight:600;margin:12px 0 6px">Iniciar turno</p>
            <ol style="color:#6b7280;font-size:13px;margin:0;padding-left:20px;line-height:1.8">
              <li>Inicia sesión en <strong>gatekeeper-app.org</strong>.</li>
              <li>Pulsa <strong>"Iniciar turno"</strong> para activar el registro de accesos.</li>
            </ol>

            <p style="color:#374151;font-size:13px;font-weight:600;margin:14px 0 6px">Registrar ingreso</p>
            <ol style="color:#6b7280;font-size:13px;margin:0;padding-left:20px;line-height:1.8">
              <li>Escribe la placa en el buscador (funciona en celular).</li>
              <li>Confirma los datos del visitante y del residente.</li>
              <li>Pulsa <strong>"Registrar ingreso"</strong>. El residente recibe una notificación automática.</li>
            </ol>

            <p style="color:#374151;font-size:13px;font-weight:600;margin:14px 0 6px">Registrar salida</p>
            <ol style="color:#6b7280;font-size:13px;margin:0;padding-left:20px;line-height:1.8">
              <li>Ve a <strong>"Dentro"</strong>.</li>
              <li>Busca el vehículo y pulsa <strong>"Registrar salida"</strong>.</li>
            </ol>
          </div>

          <!-- RESIDENTE -->
          <div style="background:#fff;border:1px solid #e5e7eb;border-radius:8px;padding:20px;margin-bottom:24px">
            <h3 style="color:#111827;font-size:15px;margin:0 0 12px;border-bottom:1px solid #f3f4f6;padding-bottom:8px">
              🏠 Guía del Residente
            </h3>

            <p style="color:#374151;font-size:13px;font-weight:600;margin:12px 0 6px">Registrar una visita</p>
            <ol style="color:#6b7280;font-size:13px;margin:0;padding-left:20px;line-height:1.8">
              <li>Ve a <strong>Nueva Visita</strong>.</li>
              <li>Ingresa nombre del visitante, placa y fecha/hora esperada.</li>
              <li>Comparte el <strong>código QR</strong> generado por WhatsApp o email.</li>
            </ol>

            <p style="color:#374151;font-size:13px;font-weight:600;margin:14px 0 6px">Plantillas de visitas frecuentes</p>
            <ol style="color:#6b7280;font-size:13px;margin:0;padding-left:20px;line-height:1.8">
              <li>En <strong>Plantillas</strong>, guarda datos de visitantes recurrentes.</li>
              <li>Úsalas para crear nuevas visitas en segundos.</li>
            </ol>

            <p style="color:#374151;font-size:13px;font-weight:600;margin:14px 0 6px">Historial</p>
            <ol style="color:#6b7280;font-size:13px;margin:0;padding-left:20px;line-height:1.8">
              <li>En <strong>Historial</strong>, revisa todas las visitas pasadas con horarios de ingreso y salida.</li>
            </ol>
          </div>

          <a href="${loginUrl}"
             style="display:inline-block;background:#111827;color:#fff;padding:14px 28px;border-radius:8px;text-decoration:none;font-size:14px;font-weight:600;margin-bottom:24px">
            Ir al panel →
          </a>

          <div style="background:#eff6ff;border:1px solid #93c5fd;border-radius:8px;padding:14px 16px;margin-bottom:16px">
            <p style="color:#1e40af;font-size:13px;margin:0">
              💡 <strong>Tip inicial:</strong> Lo primero es crear tus vigilantes y residentes desde
              <strong>Usuarios</strong> en el panel de administración.
            </p>
          </div>

          <div style="background:#f0fdf4;border:1px solid #86efac;border-radius:8px;padding:14px 16px;margin-bottom:16px">
            <p style="color:#166534;font-size:13px;margin:0">
              📖 También puedes consultar el manual completo en línea y compartirlo con tu equipo:<br/>
              <a href="https://gatekeeper-app.org/manual" style="color:#166534;font-weight:600;">gatekeeper-app.org/manual</a>
            </p>
          </div>

          <p style="color:#9ca3af;font-size:11px;margin:24px 0 0;text-align:center">
            ¿Necesitas ayuda? Escríbenos a soporte@gatekeeper-app.org o al +51 964 462 645.
          </p>
        </div>
      `,
    })
  } catch (err) {
    console.error("[email] Error al enviar manual de uso:", err)
  }
}

export async function enviarCredencialesUsuario({
  email,
  nombre,
  password,
  rol,
  condominioNombre,
}: {
  email: string
  nombre: string
  password: string
  rol: "RESIDENTE" | "VIGILANTE" | "ADMIN"
  condominioNombre: string
}) {
  const rolLabel = rol === "RESIDENTE" ? "Residente" : rol === "VIGILANTE" ? "Vigilante" : "Administrador"
  const loginUrl = "https://gatekeeper-app.org"

  try {
    await getResend().emails.send({
      from: FROM,
      to: email,
      subject: `🛡️ Tu cuenta en Gatekeeper está lista — ${condominioNombre}`,
      html: `
        <div style="font-family:sans-serif;max-width:520px;margin:0 auto;background:#f9fafb;padding:32px 24px;border-radius:12px">
          <div style="background:#111827;padding:20px 24px;border-radius:8px;margin-bottom:24px">
            <h1 style="color:#fff;font-size:20px;margin:0">🛡️ Gatekeeper</h1>
            <p style="color:#9ca3af;font-size:13px;margin:4px 0 0">Sistema de control de acceso</p>
          </div>

          <h2 style="color:#111827;font-size:18px;margin:0 0 8px">¡Hola, ${nombre}!</h2>
          <p style="color:#6b7280;font-size:14px;margin:0 0 24px">
            El administrador de <strong>${condominioNombre}</strong> creó tu cuenta en Gatekeeper.
            Usa las credenciales de abajo para ingresar a la plataforma.
          </p>

          <div style="background:#fff;border:1px solid #e5e7eb;border-radius:8px;padding:20px;margin-bottom:24px">
            <table style="width:100%;border-collapse:collapse">
              <tr><td style="padding:8px 0;color:#6b7280;font-size:13px;width:35%">Condominio</td><td style="padding:8px 0;font-weight:600;font-size:14px;color:#111827">${condominioNombre}</td></tr>
              <tr><td style="padding:8px 0;color:#6b7280;font-size:13px">Rol</td><td style="padding:8px 0;font-weight:600;font-size:14px;color:#111827">${rolLabel}</td></tr>
              <tr><td style="padding:8px 0;color:#6b7280;font-size:13px">Usuario</td><td style="padding:8px 0;font-size:14px;color:#111827;font-family:monospace">${email}</td></tr>
              <tr>
                <td style="padding:8px 0;color:#6b7280;font-size:13px">Contraseña</td>
                <td style="padding:8px 0">
                  <span style="background:#f3f4f6;border:1px solid #d1d5db;padding:4px 10px;border-radius:6px;font-family:monospace;font-size:14px;font-weight:600;color:#111827;letter-spacing:0.05em">${password}</span>
                </td>
              </tr>
            </table>
          </div>

          <a href="${loginUrl}"
             style="display:inline-block;background:#111827;color:#fff;padding:14px 28px;border-radius:8px;text-decoration:none;font-size:14px;font-weight:600;margin-bottom:24px">
            Ingresar a Gatekeeper →
          </a>

          <div style="background:#fef3c7;border:1px solid #f59e0b;border-radius:8px;padding:14px 16px;margin-bottom:16px">
            <p style="color:#92400e;font-size:13px;margin:0">
              🔒 Por seguridad, cambia tu contraseña una vez que ingreses por primera vez.
            </p>
          </div>

          <div style="background:#eff6ff;border:1px solid #93c5fd;border-radius:8px;padding:14px 16px">
            <p style="color:#1e40af;font-size:13px;margin:0">
              📖 Consulta la guía de uso en
              <a href="https://gatekeeper-app.org/manual" style="color:#1e40af;font-weight:600;">gatekeeper-app.org/manual</a>
            </p>
          </div>

          <p style="color:#9ca3af;font-size:11px;margin:24px 0 0;text-align:center">Este es un mensaje automático de Gatekeeper — no responder.</p>
        </div>
      `,
    })
  } catch (err) {
    console.error("[email] Error al enviar credenciales de usuario:", err)
  }
}

/**
 * Primer cobro fallido de Pro. La cuenta sigue en Pro durante el periodo de
 * gracia; el correo deja claro qué se pierde si no paga antes de la fecha.
 */
export async function enviarEmailCobroFallido({
  emailAdmin,
  nombreAdmin,
  condominioNombre,
  fechaLimite,
}: {
  emailAdmin: string
  nombreAdmin: string
  condominioNombre: string
  /** Fecha en texto: "20 de setiembre". */
  fechaLimite: string
}) {
  const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!)
  const urlSuscripcion = `${process.env.NEXTAUTH_URL ?? "https://www.gatekeeper-app.org"}/admin/suscripcion`
  try {
    await getResend().emails.send({
      from: FROM,
      to: emailAdmin,
      subject: `⚠️ Tu pago falló: tienes hasta el ${fechaLimite} para no perder el plan Pro`,
      html: `
        <div style="font-family:sans-serif;max-width:520px;margin:0 auto;background:#f9fafb;padding:32px 24px;border-radius:12px">
          <div style="background:#111827;padding:20px 24px;border-radius:8px;margin-bottom:24px">
            <h1 style="color:#fff;font-size:20px;margin:0">🛡️ Gatekeeper</h1>
            <p style="color:#9ca3af;font-size:13px;margin:4px 0 0">Sistema de control de acceso</p>
          </div>

          <div style="background:#fef3c7;border:1px solid #f59e0b;border-radius:8px;padding:14px 16px;margin-bottom:24px">
            <p style="color:#92400e;font-size:14px;margin:0;font-weight:600">
              No pudimos cobrar tu plan Pro. Tienes hasta el ${esc(fechaLimite)} para pagar.
            </p>
          </div>

          <p style="color:#6b7280;font-size:14px;margin:0 0 16px">
            Hola <strong>${esc(nombreAdmin)}</strong>, el cobro de la suscripción Pro de
            <strong>${esc(condominioNombre)}</strong> no pudo procesarse (por ejemplo, tarjeta sin saldo o vencida).
            Por ahora <strong>todo sigue funcionando igual</strong>.
          </p>

          <p style="color:#111827;font-size:14px;margin:0 0 8px;font-weight:600">
            Si no pagas antes del ${esc(fechaLimite)}, tu organización pasará al plan Gratis y:
          </p>
          <ul style="color:#6b7280;font-size:14px;margin:0 0 16px;padding-left:20px">
            <li>Solo se conservarán el administrador, el vigilante más antiguo y los ${LIMITES_GRATIS.residentes} residentes más antiguos.</li>
            <li><strong>Los demás vigilantes y residentes se eliminarán de forma permanente, junto con sus visitas y registros.</strong></li>
            <li>El historial con más de 30 días se borrará y no se podrá recuperar.</li>
            <li>Perderás los reportes, los avisos por correo a residentes y las empresas (coworking).</li>
          </ul>

          <p style="color:#6b7280;font-size:14px;margin:0 0 16px">
            Si no piensas volver a pagar, exporta tus reportes y elimina desde el panel a los usuarios que
            no necesites, para que se queden los que tú elijas.
          </p>

          <a href="${urlSuscripcion}"
             style="display:inline-block;background:#111827;color:#fff;padding:12px 24px;border-radius:8px;text-decoration:none;font-size:14px;font-weight:600">
            Pagar ahora
          </a>

          <p style="color:#9ca3af;font-size:11px;margin:24px 0 0;text-align:center">
            ¿Dudas? Escríbenos a soporte@gatekeeper-app.org
          </p>
        </div>
      `,
    })
  } catch (err) {
    console.error("[email] Error al enviar email de cobro fallido:", err)
  }
}

/**
 * La organización dejó de pagar Pro y pasó a Gratis. Si hubo que retirar
 * usuarios por los límites del plan, se listan para que el admin lo sepa.
 */
export async function enviarEmailPasoAGratis({
  emailAdmin,
  nombreAdmin,
  condominioNombre,
  residentesEliminados,
  vigilantesEliminados,
  conservaEmpresasHasta,
}: {
  emailAdmin: string
  nombreAdmin: string
  condominioNombre: string
  residentesEliminados: string[]
  vigilantesEliminados: string[]
  /** Fecha en texto hasta la que se guardan sus empresas, o null si no tenía. */
  conservaEmpresasHasta: string | null
}) {
  const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!)
  const lista = (titulo: string, nombres: string[]) =>
    nombres.length === 0 ? "" : `
      <p style="color:#111827;font-size:14px;margin:16px 0 6px;font-weight:600">${titulo}</p>
      <ul style="color:#6b7280;font-size:14px;margin:0;padding-left:20px">${nombres.map((n) => `<li>${esc(n)}</li>`).join("")}</ul>`
  const huboRetiro = residentesEliminados.length + vigilantesEliminados.length > 0

  try {
    await getResend().emails.send({
      from: FROM,
      to: emailAdmin,
      subject: `Tu organización pasó al plan Gratis — Gatekeeper`,
      html: `
        <div style="font-family:sans-serif;max-width:520px;margin:0 auto;background:#f9fafb;padding:32px 24px;border-radius:12px">
          <div style="background:#111827;padding:20px 24px;border-radius:8px;margin-bottom:24px">
            <h1 style="color:#fff;font-size:20px;margin:0">🛡️ Gatekeeper</h1>
            <p style="color:#9ca3af;font-size:13px;margin:4px 0 0">Sistema de control de acceso</p>
          </div>
          <h2 style="color:#111827;font-size:18px;margin:0 0 8px">Tu plan Pro terminó</h2>
          <p style="color:#6b7280;font-size:14px;margin:0 0 16px">
            Hola <strong>${esc(nombreAdmin)}</strong>, no recibimos el pago de la suscripción Pro de
            <strong>${esc(condominioNombre)}</strong>, así que la organización pasó al <strong>plan Gratis</strong>.
            Puedes seguir usando Gatekeeper sin costo.
          </p>
          ${huboRetiro ? `
          <p style="color:#6b7280;font-size:14px;margin:0">
            El plan Gratis admite ${LIMITES_GRATIS.vigilantes} vigilante y ${LIMITES_GRATIS.residentes} residentes. Se conservaron los usuarios
            más antiguos y se eliminaron los siguientes, junto con sus visitas:
          </p>
          ${lista("Residentes eliminados", residentesEliminados)}
          ${lista("Vigilantes eliminados", vigilantesEliminados)}` : ""}
          ${conservaEmpresasHasta ? `
          <p style="color:#6b7280;font-size:14px;margin:16px 0 0">
            Las <strong>empresas</strong> que configuraste dejan de aplicarse en el plan Gratis. Las guardaremos
            hasta el <strong>${esc(conservaEmpresasHasta)}</strong>: si vuelves a Pro antes, se recuperan tal cual;
            después se eliminarán.
          </p>` : ""}
          <p style="color:#6b7280;font-size:14px;margin:24px 0 16px">
            Si quieres volver a Pro, entra a <strong>Suscripción</strong> en tu panel o escríbenos.
          </p>
          <a href="mailto:soporte@gatekeeper-app.org?subject=Volver a Pro — ${esc(condominioNombre)}"
             style="display:inline-block;background:#111827;color:#fff;padding:12px 24px;border-radius:8px;text-decoration:none;font-size:14px;font-weight:600">
            Contactar soporte
          </a>
          <p style="color:#9ca3af;font-size:11px;margin:24px 0 0;text-align:center">
            Este es un mensaje automático de Gatekeeper — soporte@gatekeeper-app.org
          </p>
        </div>
      `,
    })
  } catch (err) {
    console.error("[email] Error al enviar email de paso a Gratis:", err)
  }
}


/**
 * Un CUL de huésped quedó en revisión. El correo NO dice el motivo (podría
 * revelar antecedentes en una bandeja compartida): solo invita a revisarlo.
 */
export async function enviarEmailCulEnRevision({
  emailAdmin,
  nombreAdmin,
  condominioNombre,
  departamento,
}: {
  emailAdmin: string
  nombreAdmin: string
  condominioNombre: string
  departamento: string
}) {
  const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!)
  const url = `${process.env.NEXTAUTH_URL ?? "https://www.gatekeeper-app.org"}/admin/cul`
  try {
    await getResend().emails.send({
      from: FROM,
      to: emailAdmin,
      subject: `Un certificado de huésped espera tu revisión — ${condominioNombre}`,
      html: `
        <div style="font-family:sans-serif;max-width:520px;margin:0 auto;background:#f9fafb;padding:32px 24px;border-radius:12px">
          <div style="background:#111827;padding:20px 24px;border-radius:8px;margin-bottom:24px">
            <h1 style="color:#fff;font-size:20px;margin:0">🛡️ Gatekeeper</h1>
            <p style="color:#9ca3af;font-size:13px;margin:4px 0 0">Sistema de control de acceso</p>
          </div>
          <p style="color:#6b7280;font-size:14px;margin:0 0 16px">
            Hola <strong>${esc(nombreAdmin)}</strong>, el Certificado Único Laboral de un huésped de
            <strong>${esc(departamento)}</strong> no pasó la verificación automática.
            Hasta que lo apruebes, el vigilante verá que debe consultar con la administración.
          </p>
          <a href="${url}"
             style="display:inline-block;background:#111827;color:#fff;padding:12px 24px;border-radius:8px;text-decoration:none;font-size:14px;font-weight:600">
            Revisar certificado
          </a>
          <p style="color:#9ca3af;font-size:11px;margin:24px 0 0;text-align:center">
            Por privacidad, el motivo solo se muestra dentro del panel.
          </p>
        </div>
      `,
    })
  } catch (err) {
    console.error("[email] Error al enviar aviso de CUL en revisión:", err)
  }
}
