# Botón de pánico (Android)

App Android nativa con dos botones, **Policía** y **Serenazgo**. Se mantiene presionado uno durante 1 segundo y llama.

Es independiente de la web de Gatekeeper: no comparte código, sesión ni base de datos, y no envía ningún dato.

- Android 8 o superior (`minSdk 26`, `targetSdk 34`), Java sin dependencias externas.
- Policía viene con el 105. El serenazgo lo configura cada usuario, porque cambia según el distrito.
- Si Android clasifica el número como emergencia, abre el marcador y hay que tocar el botón de llamar.

## Compilar

En Ubuntu, Debian o WSL:

```bash
sudo apt install aapt apksigner zipalign dalvik-exchange android-sdk-platform-23 default-jdk
bash build.sh
```

Genera `Panico.apk`.

## Clave de firma

`firma.jks` y `firma.properties` están excluidos de Git y se guardan en esta misma carpeta, que se sincroniza con OneDrive. Sin ellos no se puede actualizar una app ya instalada. Detalle en `IMPORTANTE-FIRMA-APK.txt`.

## Pruebas

No uses el 105 para probar. Configura temporalmente el número de un familiar.
