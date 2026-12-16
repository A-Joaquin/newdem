/* Riego gestión · Limpiar.gs — deja la hoja VACÍA para entregar el demo limpio (14-dic-2026).
   Se ejecuta UNA vez, a mano, desde el editor de Apps Script. No se puede llamar desde el link del demo: doGet/doPost no la usan.

   Qué hace:
   - Borra todas las filas de datos de las hojas del sistema (Productos, Compras, Pagos, Proveedores, Stock, etc.).
     Los títulos de la fila 1 se quedan.
   - NO toca «Mejoras reportadas».
   - En _config: «iniciado» queda vacío, así el primer equipo que abra el demo sube el arranque limpio. «seq» vuelve a {}
     y la numeración empieza en 1. «cambios» queda vacío y se vuelve a armar solo. «dispositivos» queda igual, así cada
     equipo conserva su número.

   Antes de ejecutarla: cerrar el demo en TODOS los equipos (celulares incluidos). Una pestaña que quede abierta tiene
   los datos viejos en memoria y, si alguien guarda algo ahí, lo vuelve a subir.
   Si algo sale mal, Archivo → Historial de versiones de la hoja permite volver a como estaba.

   Pasos: Extensiones → Apps Script → «+» Archivos → Secuencia de comandos → nombre «Limpiar» → pegar esto → Guardar →
   elegir limpiarTodo arriba → Ejecutar. No hace falta volver a implementar: el link /exec sigue igual. */
function limpiarTodo() {
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    const ss = SpreadsheetApp.getActive(), hechos = [];
    // COLS de Codigo.gs incluye clientes, ventas, cots, cobros, reglasVenta y permisosVenta.
    Object.keys(COLS).forEach(col => {
      if (col === 'mej') return;
      const sh = ss.getSheetByName(COLS[col]);
      if (!sh) return;
      const n = sh.getLastRow();
      if (n < 2) { hechos.push(COLS[col] + ': ya estaba vacía'); return; }
      /* primero se vacía la fila 2 y después se borran las demás: Sheets no deja borrar todas las filas no fijas */
      sh.getRange(2, 1, n - 1, sh.getMaxColumns()).clearContent();
      if (n > 2) sh.deleteRows(3, n - 2);
      hechos.push(COLS[col] + ': ' + (n - 1) + ' filas borradas');
    });
    const cfg = config(ss);
    cfg.set('iniciado', '');
    cfg.set('seq', '{}');
    cfg.set('cambios', '');
    SpreadsheetApp.flush();
    Logger.log('Hoja limpia.\n' + hechos.join('\n') + '\n_config: iniciado, seq y cambios reiniciados.');
  } finally {
    lock.releaseLock();
  }
}
