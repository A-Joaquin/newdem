# Demo · prueba de flujos de Inventario, Compras y Ventas

Las pruebas cargan los ejemplos **usando las pantallas del sistema**. Cada fase usa el resultado de la anterior guardado en `pruebas/resultados/`.

- El demo se abre con `index.html`. La página de prueba se genera aparte en `pruebas/app.html` y usa el día indicado en cada comando.
- **Probar los flujos** desde `pruebas/` con Chrome y sin conectarse a Sheets:

  ```
  node armar.js
  node correr.js 1 2026-10-20 -
  node correr.js 2 2026-11-12 1
  node correr.js 3 2026-11-28 2
  node correr.js 4 2026-12-10 3
  node correr.js 5 2026-12-16 4
  node correr.js 6 2027-01-08 5
  node nube-prueba.js
  ```

  La fase 5 prueba clientes, ventas al contado y a crédito, cobros y unificación de fichas sobre el stock de la fase 4. Los casos V19–V27b agregan cotizaciones, precios, entrega pendiente y devoluciones al contado, a crédito y mixtas. La fase 6 retoma su saldo el 8 de enero para comprobar la mora, el bloqueo al Vendedor y el cobro final. V28–V29 verifican vencimiento y conversión de las cotizaciones de diciembre. La prueba de nube usa una hoja falsa en memoria y dos perfiles de Chrome. **El demo se entrega limpio** con `DEMO_DATOS=null`. No ejecutar `final`, que sobrescribe `datos-demo.js`.

## Casos probados (85 comprobaciones, todas bien)

### Inventario

| Caso | Qué se hizo |
|---|---|
| I1 | Categorías, con una subcategoría (GOTEROS dentro de RIEGO POR GOTEO) |
| I2 | Líneas y marcas |
| I3 | Producto que ya estaba en el almacén (sin compra), con su proveedor |
| I4 | Producto que llegó con su compra (factura al contado) |
| I5 | Producto con presentación (bolsa de 100) |
| I6 | Producto con lote y vencimiento |
| I7 | Producto con mínimo (queda bajo el mínimo) |
| I8 | Producto del otro almacén (Tienda Quillacollo), con presentación por rollo |
| I9 | Servicio |
| I10 | Kit con sus componentes |
| I11 | Registro a medias («Guardar y seguir después») |
| I12 | Proveedor «No sé» (queda en Proveedor desconocido) |
| I13 | Retomar el registro a medias y terminarlo con su compra |
| I14 | **Producto nuevo que todavía no hay** (se va a pedir). Es el arreglo 1. |
| I15 | Cambiar el mínimo; Inicio avisa «Bajo el mínimo» |
| I16 | Cambiar el precio de venta a mano |
| I17 | Duplicar un producto para crear otra medida (también sin existencia) |
| I18 | Desactivar un servicio que ya no se ofrece |
| I19 | «+ Agregar cantidad» desde el producto (registra su compra) |
| I20 | Stock filtrado por «Bajo el mínimo» y movimientos de un producto |

### Compras

| Caso | Qué se hizo |
|---|---|
| C1 | Proveedores con NIT o CI, días y límite de crédito |
| C2 | Compra al contado con factura; el costo sube y el precio también |
| C3 | Compra por bolsa, con descuento por pieza y flete aparte |
| C4 | Compra a crédito en 2 cuotas, con anticipo, para la Tienda |
| C5 | Compra a crédito de un producto con lote |
| C6 | Orden de compra |
| C7 | Pago a cuenta de una cuota (con recibo) |
| C8 | Anular una compra: primero se anula su pago |
| C9 | Recibir la orden de compra cuando llegó incompleta |
| C10 | El almacenero compra más barato; la bajada de precio espera al dueño, que baja una y mantiene otra |
| C11 | Compra registrada tarde («registrada 4 días después») |
| C12 | «No tengo el documento ahora»: queda pendiente en Inicio |
| C13 | Nota de venta sin número, pagada por QR |
| C14 | Descuento en % sobre el total y total del documento |
| C15 | Pago múltiple de lo vencido |
| C16 | Corregir una compra (llegaron menos) |
| C17 | Proveedor repetido: el sistema avisa y abre el que ya existía |
| C18 | Unir dos proveedores que son el mismo |
| C19 | Asignar el proveedor de existencias de origen desconocido |
| C20 | Pedido sugerido → orden de compra → WhatsApp |
| C21 | Orden de compra de un producto nuevo sin existencia |
| C22 | «Copiar sus productos» de la última compra, con foto del documento |
| C23 | Compra sin documento |
| C24 | Compra en preparación (queda en «Compras a medias») |
| C25 | Completar el N° de documento que faltaba |
| C26 | Agregar la foto a una compra que no tenía |
| C27 | Pago registrado por error y anulado |
| C28 | Estado de cuenta e informe general |

## Errores del sistema encontrados y arreglados (solo en el demo)

1. **No se podía registrar un producto que todavía no hay.** El asistente de «Nuevo producto» siempre pedía una cantidad mayor que 0, y lo mismo pasaba al duplicar un producto. Esto impedía, por ejemplo, registrar un producto nuevo para pedirlo con una orden de compra.
   - **Arreglo:** en el paso «Cantidad y costo» hay una casilla nueva, «Todavía no hay en el almacén».
     - Con ella se pide solo un costo estimado (para el precio de venta) y el proveedor es opcional.
     - El producto queda con stock 0, sin documento y sin aparecer en «Proveedor desconocido».
   - **Archivos:** `b/productos.js` (`llDe`, `sinErr`, `sinUI`, `ceroDo`) y el texto de la pantalla final en `b/llegadas.js`.
2. **Inicio › «Vencido» nombraba a un solo proveedor**, aunque la suma incluía a varios. Por ejemplo, Bs 237 = RIEGO ANDINO 65 + FERRETERÍA 172.
   - **Arreglo:** ahora dice «2 proveedores · desde hace 5 días». «Vence en 7 días» se cambió igual.
   - **Archivo:** `c/inicio.js`.

## Observaciones que no se arreglaron

- **Movimientos de un producto:** una compra corregida vuelve a entrar con la fecha de su documento, pero se lista en el orden en que se registró. El saldo cuadra, aunque las fechas se ven desordenadas.
- **Vencimiento de un lote:** no hay dónde corregirlo si el lote entró como existencia, sin compra. Si entró con una compra, se corrige con «Corregir compra».
- **Pedido sugerido por proveedor:** solo muestra lo que ya se le compró a ese proveedor. Un producto nuevo, sin compras, se agrega a mano en la orden (caso C21).

## Google Sheets, marca DEMO y página escondida (10-dic)

- **Google Sheets como base de datos provisional:** `config.js` (dirección), `nube.js` (lo que hace el demo) y `sheets/Codigo.gs` (lo que corre en Google). Cómo instalarlo y sus límites: `sheets/INSTRUCCIONES.md`. Con la dirección vacía, el demo funciona igual que antes.
- **Marca DEMO:** todo lo que viene de `datos-demo.js` lleva `demo: true` (lo pone `demo.js` al cargarlo). En la hoja va en la columna «origen» (DEMO o REAL) y en las listas de productos, compras, proveedores, órdenes y cuentas por pagar sale la etiqueta «demo» (`extras-demo.js`, `demo.css`).
- **«Mejoras reportadas»** salió del menú (`c/menu.js`); se abre con el enlace del demo + `#/panel-mejoras-4821` (`CONFIG.RUTA_MEJORAS`).
- **Prueba con dos equipos** (`node pruebas/nube-prueba.js`, hoja falsa en memoria con el mismo `Codigo.gs`): 31 comprobaciones, todas bien.
  - A abre por primera vez y sube los datos de ejemplo; desaparece «Reiniciar datos»; las listas muestran «demo».
  - A registra una compra (queda REAL, sin etiqueta) y reporta una mejora.
  - B abre en otro perfil, ve la compra y el reporte de A y registra otra compra; los ids no chocan y no se repite el número.
  - A vuelve, ve la compra de B; el stock y el costo promedio de los 14 productos por almacén salen igual de los movimientos.
  - Llega un movimiento de un tercer equipo: el stock y el promedio se recalculan, y al quitarlo vuelven.
  - La ruta escondida abre la página con el reporte, y al ir a otra pantalla se cierra.
- Las fases 1–4 siguen dando 85 bien sin Sheets.

## Guardar en Sheets era lento (11-dic)

- **Síntoma:** al registrar un producto nuevo «no aparecía o tardaba mucho». Sí se guardaba, pero el servidor de Google tardaba: revisar si había algo nuevo, aunque no hubiera nada, tomaba 5 a 7 s (abría las 14 hojas), y guardar un producto con su compra tomaba unos 12 s (5 llamadas de formato por cada fila). Mientras tanto el candado frenaba a los demás equipos.
- **Arreglo en `sheets/Codigo.gs`:** `_config` guarda en «cambios» la hora del último cambio de cada lista. Si nada cambió, responde con solo 4 llamadas, sin candado y sin abrir las hojas. Si algo cambió, lee solo esas hojas. Al guardar, el formato va en una sola llamada y solo se lee la columna de claves. Con los datos reales de la hoja: revisar sin cambios bajó de 45 a 4 llamadas y guardar un producto con su compra de 113 a 50. Si se borra la fila «cambios» de `_config`, se vuelve a armar sola.
- **`nube.js`:** revisa cada 5 s (antes 15) y no pide una revisión nueva si la anterior todavía no volvió.
- **`b/piezas.js`:** un producto nuevo que se abre y se deja sin nombre ni llegada ya no queda en «Registros sin terminar».
- **Hay que actualizar Apps Script:** pegar el `Codigo.gs` nuevo y crear una versión nueva (Implementar › Gestionar implementaciones › lápiz › Nueva versión). La URL no cambia.
