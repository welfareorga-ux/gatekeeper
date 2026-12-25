import Link from "next/link"
import { Shield } from "lucide-react"

export const metadata = {
  title: "Términos y Condiciones — Gatekeeper",
}

export default function TerminosPage() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="border-b">
        <div className="container max-w-4xl mx-auto px-4 h-16 flex items-center gap-2">
          <Link href="/" className="flex items-center gap-2">
            <div className="flex items-center justify-center w-8 h-8 bg-primary rounded-lg">
              <Shield className="w-4 h-4 text-primary-foreground" />
            </div>
            <span className="font-bold text-lg">Gatekeeper</span>
          </Link>
        </div>
      </header>

      <main className="container max-w-4xl mx-auto px-4 py-12 space-y-8">
        <div className="space-y-2">
          <h1 className="text-3xl font-bold">Términos y Condiciones</h1>
          <p className="text-muted-foreground text-sm">Última actualización: 24 de diciembre de 2026</p>
        </div>

        <div className="prose prose-neutral dark:prose-invert max-w-none space-y-8 text-sm leading-relaxed">

          <section className="space-y-3">
            <h2 className="text-xl font-semibold">1. Identificación del proveedor</h2>
            <p>
              El presente servicio es prestado por <strong>Josue Antonio Medina Bocanegra</strong>,
              con RUC <strong>10460632027</strong>, con domicilio en Calle 39 Nº 111, Lima, Perú.
              Correo de contacto: <a href="mailto:welfareorga@gmail.com" className="text-primary underline">welfareorga@gmail.com</a>.
              Teléfono: +51 964 462 645.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-xl font-semibold">2. Descripción del servicio</h2>
            <p>
              Gatekeeper es una plataforma web SaaS (Software como Servicio) para la gestión de accesos vehiculares
              en condominios y urbanizaciones cerradas. El servicio incluye:
            </p>
            <ul className="list-disc pl-6 space-y-1">
              <li>Portal web para residentes: registro y programación de visitas, generación de códigos QR.</li>
              <li>Módulo de vigilante: control de ingreso y salida de vehículos en tiempo real.</li>
              <li>Panel administrativo: reportes, auditoría, exportación de datos, gestión de usuarios.</li>
              <li>Notificaciones automáticas por correo electrónico al residente.</li>
              <li>Acceso multidispositivo (PC, tablet, móvil) sin necesidad de instalar software.</li>
            </ul>
            <p>
              El acceso al servicio se realiza a través de <strong>https://gatekeeper-phi.vercel.app</strong>.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-xl font-semibold">3. Planes y precios</h2>
            <p>Los planes disponibles y sus tarifas mensuales son:</p>
            <ul className="list-disc pl-6 space-y-1">
              <li><strong>Plan Gratis:</strong> S/ 0.00 — 1 administrador, 1 vigilante, hasta 2 residentes, 10 visitas al mes, historial de 30 días. Sin fecha de vencimiento. Los cupos de vigilante y residentes son acumulativos: cada alta cuenta aunque después se elimine o desactive a esa persona, y el correo de un usuario ya creado no se puede cambiar. Las visitas se cuentan por mes calendario (hora de Lima) e incluyen las canceladas. Las visitas, turnos y registros de actividad con más de 30 días se eliminan de forma permanente y no se pueden recuperar.</li>
              <li><strong>Plan Pro:</strong> residentes y vigilantes ilimitados, historial completo, reportes, notificaciones por correo, empresas y, a pedido, verificación de certificados de huéspedes (sección 10). Se paga en uno de estos periodos, que se renuevan al mismo precio: S/ 89.00 al mes; S/ 254.00 cada 3 meses (5% de descuento); S/ 480.00 cada 6 meses (10% de descuento); o S/ 890.00 al año (equivale a 2 meses gratis). En los periodos de 3, 6 y 12 meses, si se cancela, el acceso sigue hasta el final del periodo pagado y no se devuelven los meses restantes.</li>
              <li><strong>Paquete de 20 visitas extra (solo plan Gratis):</strong> S/ 19.00 (pago único) — se usa solo cuando se agotan las visitas incluidas del mes y vence a los 20 días de la compra, al terminar ese día (hora de Lima). Si compras otro paquete antes de que venza, el saldo se suma y todo pasa a vencer a los 20 días de la última compra. Las visitas no usadas se pierden y no se reembolsan.</li>
              <li><strong>Onboarding y Configuración:</strong> S/ 59.00 (pago único) — implementación inicial del sistema.</li>
              <li><strong>Capacitación del Personal:</strong> S/ 29.00 (pago único) — sesión de capacitación para vigilantes y administradores.</li>
            </ul>
            <p>Todos los precios incluyen IGV. Los precios pueden modificarse con previo aviso de 30 días.</p>
          </section>

          <section className="space-y-3">
            <h2 className="text-xl font-semibold">4. Registro y cuenta</h2>
            <p>
              Para acceder al servicio, el condominio debe registrarse proporcionando información veraz.
              El administrador es responsable de mantener la confidencialidad de las credenciales de acceso.
              Se prohíbe compartir el acceso con terceros no autorizados.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-xl font-semibold">5. Pagos</h2>
            <p>
              Los pagos se procesan a través de <strong>Culqi</strong>, plataforma de pagos segura certificada PCI DSS.
              Se aceptan tarjetas de débito y crédito Visa, Mastercard y American Express emitidas en Perú.
              La suscripción se renueva automáticamente al final de cada periodo contratado (mensual,
              trimestral, semestral o anual), por el mismo monto, hasta que el cliente la cancele.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-xl font-semibold">6. Cancelación y devoluciones</h2>
            <p>
              El cliente puede cancelar su suscripción en cualquier momento desde su panel de administración
              o comunicándose con soporte. Ver la{" "}
              <Link href="/politica-devoluciones" className="text-primary underline">
                Política de Cambios y Devoluciones
              </Link>{" "}
              para más detalles.
            </p>
            <p>
              <strong>Fin del plan Pro.</strong> Si la suscripción Pro termina (por cancelación al final del
              periodo pagado o por falta de pago), la organización no se bloquea: pasa al plan Gratis. Si
              falla un cobro, la cuenta se mantiene en Pro durante 5 días para regularizar el pago y se
              avisa al administrador por correo; si no paga en ese plazo, pasa al plan Gratis. Se
              mantiene el administrador y se conservan los vigilantes y residentes más antiguos hasta el
              límite del plan Gratis; los demás usuarios se eliminan de forma permanente junto con sus
              visitas. Las empresas configuradas dejan de aplicarse y se conservan durante 30 días: si
              la organización vuelve a Pro en ese plazo se recuperan; después se eliminan. La verificación de certificados de huéspedes se desactiva. Antes de que termine el plan Pro recomendamos
              <strong> exportar la información</strong> y <strong>eliminar desde el panel los vigilantes y
              residentes que no necesites</strong>, para que se queden exactamente los que tú elijas dentro
              del límite del plan Gratis.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-xl font-semibold">7. Plan Gratis</h2>
            <p>
              El plan Gratis no es un período de prueba: no caduca, no requiere ingresar datos de pago y
              el servicio no se suspende con el paso del tiempo. Al alcanzar sus límites (usuarios o
              visitas del mes), la plataforma impide registrar más hasta el mes siguiente, hasta comprar
              un paquete de visitas extra o hasta contratar el plan Pro. El aviso por correo al residente,
              los reportes con exportación, la gestión de Empresas (coworking y oficinas) y la verificación
              de certificados de huéspedes (sección 10) son exclusivos del plan Pro.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-xl font-semibold">8. Disponibilidad del servicio</h2>
            <p>
              Nos comprometemos a una disponibilidad del 99% mensual. El mantenimiento programado se
              notificará con al menos 24 horas de anticipación. No somos responsables de interrupciones
              causadas por terceros (proveedores de internet, fuerza mayor).
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-xl font-semibold">9. Privacidad de datos</h2>
            <p>
              Los datos personales registrados en la plataforma (nombres, DNI, placas, direcciones y
              registros de visitas) son tratados conforme a la Ley N° 29733, Ley de Protección de Datos
              Personales del Perú. <strong>No compartimos esos datos con terceros</strong> salvo obligación
              legal. Los datos de la organización son propiedad del cliente y pueden ser exportados o
              eliminados a solicitud.
            </p>
            <p>
              <strong>Sin publicidad de terceros.</strong> La plataforma no muestra anuncios de redes
              publicitarias ni carga scripts de publicidad. En el plan Gratis pueden aparecer avisos
              propios de Gatekeeper sobre el plan Pro o sobre el paquete de visitas extra, que no usan
              cookies publicitarias ni envían tus datos a nadie.
            </p>
            <p>
              <strong>Certificado Único Laboral (CUL) de huéspedes.</strong> Solo en las organizaciones que
              activan el servicio descrito en la sección 10. Del certificado se leen únicamente el código,
              el tipo y número de documento, las fechas de emisión y caducidad, y si registra o no
              antecedentes; no se leen ni se guardan el domicilio, la trayectoria educativa ni la
              experiencia laboral. Se conserva el resultado de la verificación junto con la visita. El
              archivo PDF se guarda solo mientras la administración lo revisa: se borra al verificarse,
              al decidir la administración o, a más tardar, siete días después de la visita. Los
              administradores de la organización pueden ver el motivo y el PDF. El residente que registró
              al huésped ve el resultado y el motivo (por ejemplo, que el certificado venció o que registra
              antecedentes), para que pueda informarle; el huésped lo autoriza al dar su consentimiento. El
              personal de vigilancia y los demás residentes no ven el motivo: la vigilancia ve únicamente si
              el huésped puede ingresar. Estos datos no se usan con ningún otro fin ni se comparten con
              terceros.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-xl font-semibold">10. Verificación de certificados de huéspedes (servicio opcional)</h2>
            <p>
              Gatekeeper ofrece, dentro del plan Pro y solo a pedido de la organización, la verificación automática del
              Certificado Único Laboral (CUL) que emite el Ministerio de Trabajo y Promoción del Empleo,
              para huéspedes de alquiler temporal. Al activarlo, la organización acepta lo siguiente:
            </p>
            <ul className="list-disc pl-6 space-y-2">
              <li>
                <strong>Criterios propios de cada organización.</strong> Cada edificio o condominio define
                y se reserva sus propios mecanismos y criterios de admisión, conforme a su reglamento
                interno y a los acuerdos de su junta de propietarios. Gatekeeper no establece, recomienda
                ni valida criterios de admisión, y no califica la conducta ni la reputación de ninguna
                persona.
              </li>
              <li>
                <strong>Verificación técnica, no decisión.</strong> La plataforma comprueba la firma
                digital del certificado, que el documento coincida con el de la visita, su vigencia y lo
                que el propio certificado declara. No consulta otras fuentes. Si el archivo no es un
                Certificado Único Laboral, no se recibe y se pide adjuntar el original. Cuando el
                certificado tiene alguna observación, la visita pasa a revisión de la administración: Gatekeeper nunca niega por sí
                misma el ingreso de una persona. La decisión final es siempre de la organización.
              </li>
              <li>
                <strong>Origen de la información.</strong> El contenido del certificado proviene del
                Ministerio de Trabajo y de las entidades públicas que lo alimentan. Gatekeeper no
                garantiza su exactitud, integridad ni actualización, ni la detección de documentos
                alterados por medios que no afecten la firma digital.
              </li>
              <li>
                <strong>Roles en el tratamiento de datos.</strong> La organización es la titular del banco
                de datos y responsable del tratamiento de los datos de sus visitantes y huéspedes.
                Gatekeeper actúa como encargado del tratamiento: trata esos datos por cuenta de la
                organización, siguiendo sus instrucciones y solo para controlar el acceso.
              </li>
              <li>
                <strong>Obligaciones de la organización.</strong> Contar con una base legal para exigir el
                certificado (por ejemplo, su reglamento interno o un acuerdo de junta); obtener, por sí o
                mediante el residente que registra al huésped, el consentimiento previo, informado, expreso
                e inequívoco del titular, incluido que su anfitrión conozca el resultado; informarle la finalidad; atender sus derechos de acceso,
                rectificación, cancelación y oposición; usar el resultado solo para controlar el ingreso;
                mantenerlo en reserva, y no aplicar criterios discriminatorios. El residente que sube un
                certificado declara contar con el consentimiento de su titular.
              </li>
              <li>
                <strong>Indemnidad.</strong> La organización mantendrá indemne a Gatekeeper frente a
                reclamos, denuncias, sanciones administrativas o demandas de terceros que se originen en
                sus criterios de admisión, en las decisiones de ingreso que tome, en la falta de
                consentimiento del titular o en el uso que haga del resultado de la verificación.
              </li>
              <li>
                <strong>Límite de responsabilidad.</strong> Gatekeeper no responde por daños derivados de
                admitir o negar el ingreso a una persona, por errores u omisiones del certificado, por la
                falta de disponibilidad de los servicios del Estado ni por cambios en el formato del
                certificado. En todo caso, la responsabilidad de Gatekeeper por este servicio no
                superará el monto pagado por la organización en los doce meses anteriores al hecho que
                origine el reclamo.
              </li>
              <li>
                <strong>Cambios y suspensión.</strong> Gatekeeper puede modificar o suspender este servicio
                si cambia la normativa aplicable, el formato o la firma del certificado, o si lo ordena una
                autoridad competente, avisando a la organización.
              </li>
            </ul>
          </section>

          <section className="space-y-3">
            <h2 className="text-xl font-semibold">11. Limitación de responsabilidad</h2>
            <p>
              Gatekeeper no se responsabiliza por daños derivados del uso indebido del sistema, errores
              en los datos ingresados por los usuarios, ni por hechos de seguridad física ocurridos en
              el condominio. El sistema es una herramienta de apoyo, no reemplaza la responsabilidad del
              personal de seguridad.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-xl font-semibold">12. Resolución de controversias</h2>
            <p>
              Ante cualquier controversia, las partes se someten a los órganos competentes del Perú.
              El cliente puede presentar reclamos ante INDECOPI a través de nuestro{" "}
              <Link href="/libro-reclamaciones" className="text-primary underline">
                Libro de Reclamaciones
              </Link>.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-xl font-semibold">13. Modificaciones</h2>
            <p>
              Nos reservamos el derecho de modificar estos términos. Los cambios serán notificados por
              correo electrónico con al menos 15 días de anticipación. El uso continuado del servicio
              tras la modificación implica aceptación de los nuevos términos.
            </p>
          </section>

        </div>

        <div className="border-t pt-6 flex gap-4 text-sm">
          <Link href="/" className="text-primary hover:underline">← Volver al inicio</Link>
          <Link href="/politica-devoluciones" className="text-primary hover:underline">Política de devoluciones</Link>
          <Link href="/libro-reclamaciones" className="text-primary hover:underline">Libro de reclamaciones</Link>
        </div>
      </main>
    </div>
  )
}
