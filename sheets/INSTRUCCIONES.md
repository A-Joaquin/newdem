# Conectar el demo con Google Sheets (base de datos provisional)

Mientras `CONFIG.SHEETS_URL` (en `config.js`) esté vacía, el demo trabaja como antes: los datos viven solo en la pestaña y «Reiniciar datos» vuelve a los datos de ejemplo.
Cuando la llenas, todo lo que se registre en cualquier equipo se guarda en un Google Sheets tuyo y los demás equipos lo ven.

## Pasos (una sola vez, unos 10 minutos)

1. **Crea la hoja.** En Google Drive: Nuevo › Hojas de cálculo de Google. Ponle un nombre, por ejemplo «Riego gestión · datos».
2. **Pega el código.** En esa hoja: menú Extensiones › Apps Script. Borra lo que aparece y pega todo el contenido de `sheets/Codigo.gs`. Guarda (icono del disquete).
   Después (recomendado), **las fotos en Drive**: a la izquierda, Configuración del proyecto (engranaje) › marca «Mostrar el archivo de manifiesto "appsscript.json" en el editor». Vuelve al Editor (`< >`), abre `appsscript.json`, borra lo que tiene, pega el contenido de `sheets/appsscript.json` y guarda.
   Con esto las fotos de los documentos se guardan como archivos en una carpeta de tu Drive, y el código solo puede tocar **los archivos que él mismo crea** (esa carpeta), nada más de tu Drive.
   Si te saltas este paso, las fotos se quedan dentro de la hoja y ocupa más espacio.
3. **(Opcional) Pon una clave.** En Apps Script: Configuración del proyecto (engranaje) › Propiedades de la secuencia de comandos › Agregar propiedad: nombre `CLAVE`, valor la que quieras. Escribe la misma en `config.js` (`CLAVE:'...'`).
   Ojo: `config.js` está en GitHub, así que la clave solo evita que alguien escriba en la hoja por casualidad; no es una seguridad fuerte.
4. **Publícalo como aplicación web.** Botón Implementar › Nueva implementación › tipo «Aplicación web».
   - Ejecutar como: **Yo**.
   - Quién tiene acceso: **Cualquier usuario** (si no, los equipos de los trabajadores no pueden guardar).
   - Implementar › Autorizar acceso › tu cuenta. Revisa los permisos para **esta hoja**, para **conectarse a un servicio externo** (WhatsApp) y, si pegaste `appsscript.json`, para **los archivos de Drive que uses con esta app**. Si pide acceso a todo tu Drive o a todas tus hojas, revisa el código y el manifiesto antes de aceptar.
   - Si aparece «Google no verificó esta app»: Configuración avanzada › Ir a … (no seguro). Sale porque el código es tuyo y Google no lo revisó; no es un virus.
   - Nadie más recibe tus permisos: el código corre como tú y solo hace lo que está escrito en `Codigo.gs`. Los trabajadores solo pueden mandarle datos del sistema; no ven tu Drive ni tu cuenta. Google Fotos no entra en ningún permiso.
   - Copia la **URL de la aplicación web** (termina en `/exec`).
5. **Pégala en el demo.** En `config.js`: `SHEETS_URL:'https://script.google.com/macros/s/…/exec'`. Haz commit y push; despliega como siempre.
6. **Abre el demo una vez** en tu equipo. La primera vez sube los datos de ejemplo marcados **DEMO** (sale «Primera vez: subiendo los datos de ejemplo…»). Desde ahí, abajo del menú dice «✓ Guardado en Sheets HH:MM».

Si ya habías aceptado el permiso amplio (todo tu Drive) antes de este paso, quítalo en https://myaccount.google.com/permissions (elige el proyecto › Quitar acceso) y vuelve a autorizar con el manifiesto puesto.

Si cambias `Codigo.gs` más adelante: Implementar › Gestionar implementaciones › lápiz › Versión: «Nueva versión» › Implementar. Así la URL no cambia.

## Conectar WhatsApp

Apps Script arma el PDF y el saludo fijo con la venta y el celular de la hoja para impedir que el pedido de envío incluya otro archivo, texto o destinatario.

1. Actualiza `Codigo.gs` y `appsscript.json` en Apps Script. El permiso de conexión externa permite enviar el PDF y consultar si llegó.
2. En Configuración del proyecto › Propiedades de la secuencia de comandos, guarda `GATEWAY_URL` (dirección HTTPS accesible desde Google, por ejemplo `https://tu-gateway.ejemplo`) y `GATEWAY_TOKEN` (solo el valor secreto). Conserva `CLAVE`. Nunca pongas la dirección ni el token en el demo o en la hoja.
3. En las mismas propiedades, el dueño debe crear `WHATSAPP_CLAVE` con una contraseña nueva y aleatoria de **al menos 16 caracteres**, distinta de `CLAVE` y de `GATEWAY_TOKEN`. Dásela en privado solo a quienes tengan permiso para enviar notas y consultar su entrega. Nunca la escribas en el código, en la hoja ni en un mensaje al cliente.
4. Ve a Implementar › Gestionar implementaciones › lápiz › Nueva versión › Implementar. Autoriza la conexión y comprueba que el WhatsApp del negocio esté vinculado.
5. Prueba con una venta de un cliente de prueba y tu celular en Ventas › Ver › Enviar por WhatsApp. La primera vez, escribe la clave de WhatsApp cuando la pida el demo. **Si corriges el número se guarda en la ficha antes del envío.** Usa **Actualizar** para comprobar la entrega.

El navegador recuerda la clave en ese equipo. Si lo compartes, abre la ventana de envío y pulsa **Olvidar la clave en este equipo** al terminar. Si alguien deja de tener permiso, cambia `WHATSAPP_CLAVE` en las propiedades. Al intentar enviar o consultar, el demo borra la clave rechazada y pide la nueva.

El límite es de 3 envíos por venta, incluidos los reenvíos, y 40 en total en los últimos 60 minutos. Las propiedades `WA_VENTA_…` y `WA_HORA` llevan la cuenta. No las borres.

La `CLAVE` pública del demo por sí sola no permite enviar ni consultar mensajes de WhatsApp. Sigue permitiendo cambios en ventas y clientes, así que revisa el celular antes de enviar. Para las pruebas, permite solo números autorizados.

## Qué vas a ver en la hoja

Una pestaña por lista: Productos, Stock por almacén, Lotes, Movimientos, Cambios de precio, Compras, Pagos, Órdenes de compra, Proveedores, Líneas, Categorías, Marcas, Registros sin terminar y **Mejoras reportadas**. La pestaña `_config` es del sistema (números de documento, equipos, carpeta de fotos): no la edites.

| columna | qué es |
|---|---|
| clave | el id del registro |
| origen | **DEMO** = dato de ejemplo · **REAL** = registrado por alguien en el sistema |
| resumen | el registro en una línea, para leerlo |
| actualizado · por · equipo | cuándo, con qué usuario (Dueño/Almacenero) y desde qué equipo |
| borrado | «SÍ» si se quitó (no se borra la fila, para que los demás equipos se enteren) |
| datos | el registro completo (lo usa el sistema; si es largo sigue en «datos (cont.)») |

Para ver solo lo real: Datos › Crear un filtro › columna origen › solo REAL. Un registro de ejemplo que después se usó (por ejemplo, un producto de ejemplo al que se le compró de verdad) sigue diciendo DEMO; lo que dice REAL es lo que se creó en el sistema.

**No edites la hoja a mano**: el sistema guarda cada registro completo en «datos» y lo que cambies en otras columnas no vuelve al sistema.

## La página escondida de mejoras

«Mejoras reportadas» ya no está en el menú. Ábrela agregando `#/panel-mejoras-4821` al final del enlace del demo, por ejemplo `…/index.html#/panel-mejoras-4821`. Para cambiar la ruta, edita `RUTA_MEJORAS` en `config.js`.
Es una ruta escondida, no una clave: el código está en GitHub y alguien que lo lea la encontraría. Lo que es privado de verdad es la pestaña «Mejoras reportadas» de tu hoja, que solo ves tú.

## Límites (es provisional)

- Cada equipo guarda ~1 s después de cada acción y trae lo de los demás cada 15 s (y al volver a la pestaña). Si dos personas cambian **el mismo registro** a la vez, queda el último que guardó. El stock no se pierde: se vuelve a sacar de los movimientos.
- Los ids internos no chocan entre equipos (cada equipo tiene su número). Los números visibles (C-0018, recibos) se sincronizan en cada vuelta; si dos equipos confirman en el mismo segundo podría repetirse uno.
- Sin internet no se guarda: abajo del menú sale «⚠ Sin guardar · reintentando» y lo intenta de nuevo; si cierras la pestaña con algo sin guardar, el navegador avisa.
- «Reiniciar datos» desaparece mientras está conectado (borraría lo real). Para empezar de cero: crea otra hoja con los pasos de arriba y cambia la URL.
- Google limita las aplicaciones web gratuitas; para unos pocos equipos alcanza de sobra.

## Prueba sin Google

`node pruebas/nube-prueba.js` corre el mismo `Codigo.gs` con una hoja falsa en memoria y abre el demo en dos equipos simulados: A sube los datos de ejemplo y registra una compra, B la ve y registra otra, A vuelve y ve la de B, llega un movimiento de un tercer equipo y se abre la ruta escondida.
