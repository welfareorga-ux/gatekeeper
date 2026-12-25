/**
 * Formulario de pago de Culqi (script v4) en el navegador. Lo comparten el alta
 * de Pro, el panel de suscripción y los servicios.
 *
 * Cómo avisa Culqi:
 *   - `window.culqi()`: hay token (tarjeta o Yape) o un error de la tarjeta. NO
 *     cierra la ventana: hay que llamar a `Culqi.close()`.
 *   - `window.closeCheckout()`: el usuario cerró con la X. En ese caso no se
 *     llama a `culqi()`.
 */

declare global {
  interface Window {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    Culqi: any
    culqi: () => void
    closeCheckout: () => void
  }
}

export interface PedidoCulqi {
  description: string
  /** En céntimos. */
  amount: number
  /** Las suscripciones guardan la tarjeta para renovar: ahí no se ofrece Yape. */
  soloTarjeta?: boolean
  /** Error de la tarjeta: la ventana sigue abierta para que se corrija. */
  onError: (mensaje: string) => void
}

/** Abre el formulario. Devuelve el token, o `null` si el usuario lo cerró. */
export function pedirTokenCulqi({ description, amount, soloTarjeta = false, onError }: PedidoCulqi): Promise<string | null> {
  return new Promise((resolve, reject) => {
    const pk = process.env.NEXT_PUBLIC_CULQI_PUBLIC_KEY
    const Culqi = window.Culqi
    if (!pk || !Culqi) {
      reject(new Error("Pasarela de pago no disponible. Recarga la página."))
      return
    }

    window.culqi = () => {
      if (Culqi.token) {
        const id: string = Culqi.token.id
        Culqi.close()
        resolve(id)
      } else if (Culqi.error) {
        onError(Culqi.error.user_message ?? "Error al procesar la tarjeta.")
      }
    }
    window.closeCheckout = () => resolve(null)

    // Sin restos de un intento anterior: un token ya usado no debe reenviarse.
    Culqi.token = null
    Culqi.error = null
    Culqi.publicKey = pk
    Culqi.settings({ title: "Gatekeeper", currency: "PEN", description, amount })
    // Sin `lang`, Culqi usa el idioma del navegador.
    Culqi.options({
      lang: "ES",
      paymentMethods: { tarjeta: true, yape: !soloTarjeta, billetera: false, bancaMovil: false, agente: false, cuotealo: false },
    })
    Culqi.open()
  })
}
