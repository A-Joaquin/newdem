/** @OnlyCurrentDoc */
/* Riego gestión · base de datos provisional en Google Sheets (Apps Script).
   Cómo instalarlo: sheets/INSTRUCCIONES.md.

   Cada lista del sistema es una hoja (Productos, Compras, Pagos…). Cada fila es un registro:
     clave · origen (DEMO o REAL) · resumen (para leerlo) · actualizado · por · equipo · borrado · ms · datos (JSON)
   El JSON largo sigue en las columnas de la derecha («datos (cont.)»): una celda acepta hasta 50.000 letras.
   Nada se borra de verdad: un registro quitado queda con «borrado = SÍ», así los otros equipos se enteran.
   Las fotos (data:image) se guardan como archivos en la carpeta de Drive «Riego gestión · fotos» y en el JSON queda su enlace.
   Permisos: solo ESTA hoja de cálculo (@OnlyCurrentDoc). Con appsscript.json, además solo los archivos de Drive que este
   código crea (las fotos). Para WhatsApp se permite conectar con el servicio externo. */

const COLS = {
  clientes: 'Clientes', ventas: 'Ventas', cots: 'Cotizaciones', cobros: 'Cobros', reglasVenta: 'Reglas de venta', permisosVenta: 'Permisos de venta',
  provs: 'Proveedores', prods: 'Productos', pa: 'Stock por almacén', lotes: 'Lotes', movs: 'Movimientos',
  cps: 'Cambios de precio', compras: 'Compras', pagos: 'Pagos', ocs: 'Órdenes de compra',
  drafts: 'Registros sin terminar', cats: 'Líneas', categs: 'Categorías', marcas: 'Marcas', mej: 'Mejoras reportadas'
};
const CAB = ['clave', 'origen', 'resumen', 'actualizado', 'por', 'equipo', 'borrado', 'ms', 'datos'];
const N_FIJAS = 8;          // columnas antes de «datos»
const TROZO = 45000;        // letras por celda de datos
const CONFIG_HOJA = '_config';

/* ---------- entrada ---------- */
function doGet(e) {
  return responder(() => {
    const p = (e && e.parameter) || {};
    revisarClave(p.clave);
    if (p.accion === 'todo') return todo(p);
    if (p.accion === 'cambios') return cambios(Number(p.desde) || 0);
    return { ok: true, hola: 'Riego gestión · base de datos provisional' };
  });
}
function doPost(e) {
  return responder(() => {
    const b = JSON.parse(e.postData.contents);
    revisarClave(b.clave);
    if (b.accion === 'guardar') return guardar(b);
    if (b.accion === 'whatsapp_enviar' || b.accion === 'whatsapp_estado') return whatsapp(b);
    throw new Error('Acción desconocida: ' + b.accion);
  });
}
function responder(fn) {
  let out;
  try { out = fn(); } catch (err) { out = { ok: false, error: String((err && err.message) || err) }; }
  return ContentService.createTextOutput(JSON.stringify(out)).setMimeType(ContentService.MimeType.JSON);
}
function revisarClave(c) {
  const clave = PropertiesService.getScriptProperties().getProperty('CLAVE') || '';
  if (clave && c !== clave) throw new Error('Clave incorrecta');
}

/* WhatsApp solo desde Apps Script. No devolver respuestas ni excepciones del servicio al demo. */
function whatsappClaveValida(recibida, esperada) {
  if (typeof recibida !== 'string') return false;
  // Comparar toda la clave, sin detenerse en la primera diferencia.
  let diferencia = recibida.length ^ esperada.length;
  for (let i = 0; i < esperada.length; i++) {
    diferencia |= (recibida.charCodeAt(i) || 0) ^ esperada.charCodeAt(i);
  }
  return diferencia === 0;
}

function whatsappCelular(valor) {
  const n = String(valor || '').replace(/[\s-]/g, '').replace(/^\+?591/, '');
  return /^[67]\d{7}$/.test(n) ? '591' + n : '';
}
function whatsappId(id) {
  return typeof id === 'string' && /^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i.test(id);
}
function whatsappResultado(datos, envio) {
  const fechas = { QUEUED: 'createdAt', SENDING: 'createdAt', SUBMITTED: 'submittedAt',
    SERVER_ACK: 'serverAckAt', DELIVERED: 'deliveredAt', READ: 'readAt', FAILED: 'createdAt', UNKNOWN: 'createdAt' };
  const estado = typeof datos.status === 'string' && Object.prototype.hasOwnProperty.call(fechas, datos.status) ? datos.status :
    (envio && !datos.status ? 'QUEUED' : 'UNKNOWN');
  const ms = Date.parse(datos[fechas[estado]] || datos.createdAt);
  const r = { ok: true, messageId: datos.messageId, estado, cuando: isFinite(ms) ? new Date(ms).toISOString() : '' };
  if (estado === 'FAILED') {
    const codigo = String(datos.errorCode || '');
    r.motivo = /RECIPIENT|NUMBER|NOT_REGISTERED/.test(codigo) ? 'revisa el celular del cliente' :
      /SESSION|DISCONNECT/.test(codigo) ? 'vuelve a vincular el WhatsApp del negocio' :
      /PDF|DOCUMENT|FILE/.test(codigo) ? 'no se pudo abrir el PDF' : 'revisa la conexión de WhatsApp';
  }
  return r;
}
function whatsappEscapar(valor) {
  const signos = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  return String(valor == null ? '' : valor).replace(/[&<>"']/g, s => signos[s]);
}

function whatsappNota(v, cliente) {
  const esc = whatsappEscapar;
  const bs = n => Number(n || 0).toFixed(2).replace('.', ',');
  const nit = v.nit || cliente.nit;
  const metodos = { EFECTIVO: 'Efectivo', QR: 'QR', TARJETA: 'Tarjeta', TRANSFERENCIA: 'Transferencia' };
  const pagos = Object.keys(metodos).filter(k => (v.pagos || {})[k]).map(k => metodos[k]);
  const descuento = v.lines.some(l => Number(l.dl) > 0);
  const filas = v.lines.map(l => `<tr><td>${esc(l.n)} ${esc(l.unidad)}</td>
    <td>${esc(l.q)}</td><td>${bs(l.pu)}</td>${descuento ? '<td>' + bs(l.dl) + '</td>' : ''}
    <td>${bs(l.sub)}</td></tr>`).join('');
  return `<!doctype html><html lang="es"><head><meta charset="utf-8"><style>
    @page{size:A4;margin:16mm}body{font:11pt Arial,sans-serif;color:#173844}
    h1{color:#116358;font-size:18pt}table{border-collapse:collapse;width:100%}
    th,td{padding:6pt;border:1px solid #bbcbce;text-align:right;overflow-wrap:anywhere}
    th{background:#e4f2ef}th:first-child,td:first-child{text-align:left}
    tr,.total{page-break-inside:avoid}.total{text-align:right;line-height:1.6}
  </style></head><body>
  <b>RIEGO · GESTIÓN</b> · Sistemas de riego
  <h1>NOTA DE VENTA ${esc(v.num)}</h1>
  <p>Fecha: ${esc(v.fecha)}<br>Cliente: ${esc(cliente.n)}${nit ? '<br>NIT/CI: ' + esc(nit) : ''}</p>
  <table><thead><tr><th>Producto</th><th>Cantidad</th><th>Precio Bs</th>
  ${descuento ? '<th>Descuento Bs</th>' : ''}<th>Subtotal Bs</th></tr></thead>
  <tbody>${filas}</tbody></table>
  <p class="total">${Number(v.dg) > 0 ? 'Descuento general: Bs ' + bs(v.dg) + '<br>' : ''}
  ${Number(v.recargo) > 0 ? 'Recargo: Bs ' + bs(v.recargo) + '<br>' : ''}
  <strong>Total: Bs ${bs(v.total)}</strong></p>
  <p>Forma de pago: ${v.credito ? 'Crédito' : 'Contado'}${pagos.length ? ' · ' + pagos.join(', ') : ''}</p>
  </body></html>`;
}

/* Leer solo la fila elegida, incluyendo todas sus columnas de continuación. */
function whatsappFila(ss, col, id) {
  const sh = hoja(ss, col), i = leerClaves(sh).idx[id];
  if (!Number.isInteger(i)) return null;
  const ancho = Math.max(CAB.length, sh.getLastColumn());
  const fila = sh.getRange(i, 1, 1, ancho).getValues()[0];
  if (fila[6] === 'SÍ') return null;
  const datos = JSON.parse(fila.slice(N_FIJAS).join(''));
  return String(datos.id) === id ? { sh, i, ancho, datos } : null;
}

/* El candado protege los cupos aun con varios equipos. Se suelta antes de convertir o enviar. */
function whatsappPreparar(props, id, b, envio) {
  const ss = SpreadsheetApp.getActive();
  const fila = whatsappFila(ss, 'ventas', id);
  if (!fila) return { error: 'No se encontró la venta' };
  const v = fila.datos;
  if (!envio) {
    if (!whatsappId(b.messageId) || !v.whatsapp || v.whatsapp.messageId !== b.messageId)
      return { error: 'Envío no encontrado' };
    return { celular: v.whatsapp.celular };
  }
  if (v.estado === 'ANULADA') return { error: 'La venta está anulada' };
  if (!Array.isArray(v.lines) || !v.lines.length || !v.num) return { error: 'Revisa los datos de la venta' };
  const ficha = v.cliente && whatsappFila(ss, 'clientes', String(v.cliente));
  if (!ficha || ficha.datos.activo === false) return { error: 'La venta necesita un cliente registrado' };
  const cliente = ficha.datos, celular = whatsappCelular(cliente.cel);
  if (!celular) return { error: 'Corrige el celular del cliente' };
  const clave = b.idempotencyKey;
  if (typeof clave !== 'string' || !/^[a-zA-Z0-9._:-]{1,128}$/.test(clave) ||
      !clave.startsWith('venta-' + id + '-') || clave.length <= id.length + 7)
    return { error: 'Vuelve a abrir la nota' };

  const ahora = Date.now(), nombre = 'WA_VENTA_' + id;
  const reserva = JSON.parse(props.getProperty(nombre) || '{"claves":[]}');
  const hora = JSON.parse(props.getProperty('WA_HORA') || '[]').filter(t => t > ahora - 3600000);
  if (reserva.pendiente > ahora - 600000) return { error: 'WhatsApp está ocupado' };
  if (reserva.claves.includes(clave)) {
    if (reserva.ultima === clave && v.whatsapp && v.whatsapp.messageId === reserva.mensaje)
      return { anterior: v.whatsapp };
    return { error: 'Envío sin confirmar' };
  }
  if (reserva.claves.length >= 3 || hora.length >= 40)
    return { error: 'Llegaste al límite de envíos, intenta más tarde' };
  reserva.claves.push(clave);
  reserva.pendiente = ahora;
  hora.push(ahora);
  props.setProperties({ [nombre]: JSON.stringify(reserva), WA_HORA: JSON.stringify(hora) });
  return { v, cliente, celular, clave, nombre, ahora };
}

/* Volver a leer antes de guardar para conservar cambios de otros equipos. Solo el servidor
   establece el identificador que autoriza las consultas. */
function whatsappRegistrar(props, id, pedido, resultado) {
  const ss = SpreadsheetApp.getActive(), envio = !!pedido.clave;
  if (envio) {
    const reserva = JSON.parse(props.getProperty(pedido.nombre));
    if (reserva.pendiente !== pedido.ahora) return;
    delete reserva.pendiente;
    if (resultado.ok) {
      reserva.ultima = pedido.clave;
      reserva.mensaje = resultado.messageId;
    }
    else if (resultado.error !== 'Envío sin confirmar') {
      // Un rechazo confirmado no consume un envío. Las respuestas perdidas sí cuentan.
      reserva.claves.pop();
      const hora = JSON.parse(props.getProperty('WA_HORA')), i = hora.indexOf(pedido.ahora);
      if (i >= 0) hora.splice(i, 1);
      props.setProperty('WA_HORA', JSON.stringify(hora));
    }
    props.setProperty(pedido.nombre, JSON.stringify(reserva));
  }
  if (!resultado.ok && (!envio || resultado.error !== 'Envío sin confirmar')) return;
  const fila = whatsappFila(ss, 'ventas', id);
  if (!fila) return { ok: false, error: 'No se encontró la venta' };
  const v = fila.datos, anterior = v.whatsapp || {};
  if (!envio && anterior.messageId !== resultado.messageId) return { ok: false, error: 'Envío no encontrado' };
  const w = { messageId: resultado.messageId, celular: pedido.celular,
    cuando: resultado.cuando || (envio ? new Date(pedido.ahora).toISOString() : anterior.cuando),
    estado: resultado.estado || 'UNKNOWN' };
  if (resultado.motivo) w.motivo = resultado.motivo;
  if (JSON.stringify(w) === JSON.stringify(anterior)) return;
  v.whatsapp = w;
  const ms = Date.now(), partes = trozos(JSON.stringify(v));
  const ancho = Math.max(fila.ancho, N_FIJAS + partes.length);
  if (ancho > fila.ancho) asegurarAncho(fila.sh, ancho);
  const datos = partes.concat(Array(ancho - N_FIJAS - partes.length).fill(''));
  fila.sh.getRange(fila.i, N_FIJAS + 1, 1, datos.length).setNumberFormat('@').setValues([datos]);
  fila.sh.getRange(fila.i, 4, 1, 5).setValues([[new Date(ms), 'WhatsApp', '', '', ms]]);
  const cfg = config(ss), m = mapa(cfg);
  if (m) { m.ventas = ms; cfg.set('cambios', JSON.stringify(m)); }
  SpreadsheetApp.flush();
}

function whatsapp(b) {
  const envio = b.accion === 'whatsapp_enviar';
  const sinConfig = { ok: false, error: 'WhatsApp no está configurado' };
  const incierto = { ok: false, error: envio ? 'Envío sin confirmar' : 'No se pudo consultar WhatsApp' };
  try {
    const props = PropertiesService.getScriptProperties();
    const url = (props.getProperty('GATEWAY_URL') || '').trim().replace(/\/+$/, '');
    const token = (props.getProperty('GATEWAY_TOKEN') || '').trim();
    const clave = props.getProperty('WHATSAPP_CLAVE') || '';
    if (!/^https:\/\/[^\s?#]+$/i.test(url) || !token || Array.from(clave.trim()).length < 16) return sinConfig;
    if (!whatsappClaveValida(b.whatsappClave, clave)) return { ok: false, error: 'Clave de WhatsApp incorrecta' };
    const id = String(b.ventaId || '');
    if (!/^[a-zA-Z0-9_-]{1,80}$/.test(id)) return { ok: false, error: 'No se encontró la venta' };
    const pedido = conCandado(() => whatsappPreparar(props, id, b, envio));
    if (pedido.error) return { ok: false, error: pedido.error };
    if (pedido.anterior) return { ok: true, ...pedido.anterior };
    let r;
    try {
      r = whatsappSolicitar(url, token, id, pedido, b.messageId, sinConfig, incierto);
    } catch (e) { r = incierto; }
    if (r.ok) r.celular = pedido.celular;
    if (envio || r.ok) return conCandado(() => whatsappRegistrar(props, id, pedido, r)) || r;
    return r;
  } catch (e) { return incierto; }
}

function whatsappSolicitar(url, token, id, pedido, messageId, sinConfig, incierto) {
  const envio = !!pedido.clave, headers = { Authorization: 'Bearer ' + token };
  const opciones = { method: envio ? 'post' : 'get', headers, muteHttpExceptions: true, followRedirects: false };
  if (envio) {
    const { v, cliente } = pedido;
    let pdf;
    try {
      const html = whatsappNota(v, cliente);
      pdf = Utilities.newBlob(html, 'text/html', 'nota.html').getAs('application/pdf');
    } catch (e) { return { ok: false, error: 'No se pudo preparar el PDF' }; }
    headers['Idempotency-Key'] = pedido.clave;
    const caption = `Hola ${cliente.n}, te enviamos tu nota de venta ${v.num}. Gracias por tu compra.`;
    opciones.payload = { recipient: '+' + pedido.celular, caption, externalReference: id, file: pdf };
  }
  const ruta = url + '/api/v1/messages/' + (envio ? 'document' : messageId);
  let resp = UrlFetchApp.fetch(ruta, opciones);
  if (envio && resp.getResponseCode() === 429) {
    Utilities.sleep(2000);
    resp = UrlFetchApp.fetch(ruta, opciones); // mismo PDF y misma clave
  }
  const codigo = resp.getResponseCode();
  if (codigo === 401 || codigo === 403) return sinConfig;
  if (codigo === 429) return { ok: false, error: 'WhatsApp está ocupado' };
  if (codigo === 413) return { ok: false, error: 'El PDF es muy grande' };
  if (codigo === 400 || codigo === 422) return { ok: false, error: 'Revisa los datos de la venta' };
  if (codigo !== (envio ? 202 : 200)) return incierto;
  const datos = JSON.parse(resp.getContentText());
  if (!whatsappId(datos.messageId) || (!envio && datos.messageId !== messageId)) return incierto;
  return whatsappResultado(datos, envio);
}
function conCandado(fn) {
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try { return fn(); } finally { lock.releaseLock(); }
}

/* ---------- leer ---------- */
/* todo: lo que no está borrado, para abrir el sistema. Si el equipo no tiene número, se le da uno (sirve para que dos
   equipos nunca usen el mismo id al crear registros a la vez). */
function todo(p) {
  return conCandado(() => {
    const ss = SpreadsheetApp.getActive(), cfg = config(ss);
    let equipo = Number(p.dispositivo) || 0;
    if (!equipo) { equipo = (Number(cfg.get('dispositivos')) || 0) + 1; cfg.set('dispositivos', equipo); equipo = ((equipo - 1) % 999) + 1; }
    const filas = [], m = {};
    Object.keys(COLS).forEach(col => { m[col] = 0; leer(hoja(ss, col)).filas.forEach(f => { if (f.ms > m[col]) m[col] = f.ms; if (!f.borrado) filas.push({ col, clave: f.clave, datos: f.datos }); }); });
    cfg.set('cambios', JSON.stringify(m));
    return { ok: true, iniciado: cfg.get('iniciado') === 'SÍ', dispositivo: equipo, seq: JSON.parse(cfg.get('seq') || '{}'), ahora: Date.now(), filas };
  });
}
/* cambios: lo que se guardó desde «desde» (también lo borrado), para que cada equipo vea lo de los demás.
   Rápido: _config guarda en «cambios» el ms del último cambio de cada lista. Si ninguna cambió, responde solo con
   _config (sin candado y sin abrir las 14 hojas) y devuelve el mismo «desde», así nada se salta. Si alguna cambió,
   con el candado lee solo esas hojas. Sin «cambios» en _config (o si se borra esa fila) lee todas y lo vuelve a armar. */
function cambios(desde) {
  const ss = SpreadsheetApp.getActive(), cfg0 = config(ss), m0 = mapa(cfg0);
  if (m0 && desde > 0 && Object.keys(COLS).every(col => (m0[col] || 0) < desde))
    return { ok: true, ahora: desde, seq: JSON.parse(cfg0.get('seq') || '{}'), filas: [] };
  return conCandado(() => {
    const cfg = config(ss), m = mapa(cfg), nuevo = {}, filas = [];
    Object.keys(COLS).forEach(col => {
      if (m && (m[col] || 0) < desde) { nuevo[col] = m[col] || 0; return; }
      const r = leerDesde(hoja(ss, col), desde);
      nuevo[col] = m ? Math.max(m[col] || 0, r.max) : r.max;
      r.filas.forEach(f => filas.push({ col, clave: f.clave, datos: f.datos, borrado: f.borrado, equipo: f.equipo }));
    });
    if (!m) cfg.set('cambios', JSON.stringify(nuevo));
    return { ok: true, ahora: Date.now(), seq: JSON.parse(cfg.get('seq') || '{}'), filas };
  });
}
function mapa(cfg) { try { const m = JSON.parse(cfg.get('cambios') || 'null'); return m && typeof m === 'object' ? m : null; } catch (e) { return null; } }

/* ---------- guardar ---------- */
function guardar(b) {
  return conCandado(() => {
    const ss = SpreadsheetApp.getActive(), cfg = config(ss), ahora = Date.now(), reemplazos = [], porCol = {};
    (b.cambios || []).forEach(c => { if (COLS[c.col]) (porCol[c.col] = porCol[c.col] || []).push(c); });
    Object.keys(porCol).forEach(col => {
      const sh = hoja(ss, col), L = leerClaves(sh), nuevas = [];
      porCol[col].forEach(c => {
        let json = c.datos || '';
        // Una edición normal no puede asignar, borrar ni cambiar el mensaje de una venta.
        const i = L.idx[c.clave];
        if (col === 'ventas' && !c.borrado) {
          const v = JSON.parse(json);
          delete v.whatsapp;
          if (i) {
            const ancho = Math.max(CAB.length, sh.getLastColumn());
            const anterior = sh.getRange(i, N_FIJAS + 1, 1, ancho - N_FIJAS).getValues()[0].join('');
            const w = anterior && JSON.parse(anterior).whatsapp;
            if (w) v.whatsapp = w;
          }
          json = JSON.stringify(v);
        }
        if (!c.borrado && json.indexOf('data:image/') >= 0) {
          const r = JSON.parse(json); guardarFotos(r, cfg, col + ' ' + c.clave); const j2 = JSON.stringify(r);
          if (j2 !== json) { json = j2; reemplazos.push({ col, clave: c.clave, datos: json }); }
        }
        const fila = [c.clave, c.origen || '', texto(c.resumen || ''), new Date(ahora), b.por || '', b.dispositivo || '', c.borrado ? 'SÍ' : '', ahora].concat(trozos(json));
        if (i) { escribirFila(sh, i, fila, L); } else nuevas.push(fila);
      });
      if (nuevas.length) {
        const ancho = Math.max.apply(null, nuevas.map(f => f.length).concat([CAB.length]));
        if (ancho > CAB.length) asegurarAncho(sh, ancho);
        sh.getRange(L.ultima + 1, 1, nuevas.length, ancho).setNumberFormats(formatos(nuevas.length, ancho))
          .setValues(nuevas.map(f => f.concat(Array(ancho - f.length).fill(''))));
      }
    });
    const seq = JSON.parse(cfg.get('seq') || '{}');
    let subio = false;
    Object.keys(b.seq || {}).forEach(k => { const v = Number(b.seq[k]); if (!(Number(seq[k]) >= v)) { seq[k] = v; subio = true; } });
    if (subio) cfg.set('seq', JSON.stringify(seq));
    if (b.inicial) cfg.set('iniciado', 'SÍ');
    const m = mapa(cfg);
    if (m && Object.keys(porCol).length) { Object.keys(porCol).forEach(col => { m[col] = ahora; }); cfg.set('cambios', JSON.stringify(m)); }
    return { ok: true, ahora, reemplazos, seq };
  });
}
/* fila que ya existe: ya tiene sus formatos desde que se creó; solo se le dan si ahora usa columnas de continuación.
   Se escribe a lo ancho de la hoja para limpiar trozos viejos si el registro se achicó. */
function escribirFila(sh, i, fila, L) {
  if (L.ancho == null) L.ancho = Math.max(sh.getLastColumn(), CAB.length);
  const w = Math.max(fila.length, L.ancho);
  if (w > L.ancho) { asegurarAncho(sh, w); L.ancho = w; }
  const r = sh.getRange(i, 1, 1, w);
  if (fila.length > CAB.length) r.setNumberFormats(formatos(1, w));
  r.setValues([fila.concat(Array(w - fila.length).fill(''))]);
}
/* texto en todo, salvo la fecha (columna 4) y los milisegundos (columna 8): así «6-1» no se vuelve una fecha.
   Todo en una sola llamada (antes eran cinco por fila). */
function formatos(n, ancho) {
  const f = [];
  for (let j = 0; j < ancho; j++) f.push(j === 3 ? 'dd/mm/yyyy hh:mm:ss' : j === 7 ? '0' : '@');
  const out = [];
  for (let i = 0; i < n; i++) out.push(f.slice());
  return out;
}

/* ---------- hojas ---------- */
function hoja(ss, col) {
  let sh = ss.getSheetByName(COLS[col]);
  if (!sh) {
    sh = ss.insertSheet(COLS[col]);
    sh.getRange(1, 1, 1, CAB.length).setValues([CAB]).setFontWeight('bold').setBackground('#eef2f7');
    sh.setFrozenRows(1);
    sh.setColumnWidth(3, 380);
    sh.getRange('A:C').setNumberFormat('@');
  }
  return sh;
}
function asegurarAncho(sh, ancho) {
  const tiene = sh.getLastColumn();
  if (tiene < ancho) {
    if (sh.getMaxColumns() < ancho) sh.insertColumnsAfter(sh.getMaxColumns(), ancho - sh.getMaxColumns());
    for (let c = Math.max(tiene, CAB.length) + 1; c <= ancho; c++) sh.getRange(1, c).setValue('datos (cont.)').setFontWeight('bold').setBackground('#eef2f7');
  }
}
function leer(sh) {
  const n = sh.getLastRow() - 1, ancho = Math.max(sh.getLastColumn(), CAB.length), idx = {}, filas = [];
  if (n < 1) return { idx, filas, ancho };
  const V = sh.getRange(2, 1, n, ancho).getValues();
  V.forEach((v, k) => {
    const clave = String(v[0]); if (!clave) return;
    idx[clave] = k + 2;
    filas.push({ clave, origen: v[1], borrado: v[6] === 'SÍ', equipo: Number(v[5]) || 0, ms: Number(v[7]) || 0, datos: v.slice(N_FIJAS).join('') });
  });
  return { idx, filas, ancho };
}
/* para «cambios»: primero solo las columnas cortas y los datos solo de las filas que cambiaron,
   así revisar cada 15 s es liviano aunque la hoja crezca */
function leerDesde(sh, desde) {
  const n = sh.getLastRow() - 1;
  if (n < 1) return { filas: [], max: 0 };
  const H = sh.getRange(2, 1, n, N_FIJAS).getValues(), k = [];
  let max = 0;
  H.forEach((v, i) => { const ms = Number(v[7]) || 0; if (ms > max) max = ms; if (String(v[0]) && ms >= desde) k.push(i); });
  if (!k.length) return { filas: [], max };
  const ancho = Math.max(sh.getLastColumn(), CAB.length), a = k[0], b = k[k.length - 1];
  const D = sh.getRange(2 + a, N_FIJAS + 1, b - a + 1, ancho - N_FIJAS).getValues();
  return { max, filas: k.map(i => { const v = H[i]; return { clave: String(v[0]), borrado: v[6] === 'SÍ', equipo: Number(v[5]) || 0, datos: D[i - a].join('') }; }) };
}
/* para guardar: solo la columna de claves (en qué fila está cada registro); el ancho se pide solo si hace falta */
function leerClaves(sh) {
  const ultima = Math.max(sh.getLastRow(), 1), idx = {};
  if (ultima > 1) sh.getRange(2, 1, ultima - 1, 1).getValues().forEach((v, k) => { const c = String(v[0]); if (c) idx[c] = k + 2; });
  return { idx, ultima, ancho: null };
}
/* el JSON en trozos; ningún trozo empieza con = + - @ (Sheets lo tomaría como fórmula) */
function trozos(s) {
  const out = [];
  let i = 0;
  while (i < s.length) {
    let j = Math.min(s.length, i + TROZO);
    while (j > i + 1 && j < s.length && '=+-@'.indexOf(s.charAt(j)) >= 0) j--;
    out.push(s.slice(i, j)); i = j;
  }
  return out.length ? out : [''];
}
function texto(s) { s = String(s); return /^[=+\-@]/.test(s) ? ' ' + s : s; }

/* ---------- configuración (hoja _config: clave | valor) ---------- */
function config(ss) {
  let sh = ss.getSheetByName(CONFIG_HOJA);
  if (!sh) { sh = ss.insertSheet(CONFIG_HOJA); sh.getRange(1, 1, 1, 2).setValues([['clave', 'valor']]).setFontWeight('bold'); sh.getRange('A:B').setNumberFormat('@'); }
  const n = Math.max(sh.getLastRow() - 1, 0), V = n ? sh.getRange(2, 1, n, 2).getValues() : [], m = {};
  V.forEach((v, k) => { m[String(v[0])] = { fila: k + 2, valor: String(v[1]) }; });
  return {
    get: k => (m[k] ? m[k].valor : ''),
    set: (k, v) => {
      if (m[k]) { sh.getRange(m[k].fila, 2).setValue(String(v)); m[k].valor = String(v); }
      else { const f = sh.getLastRow() + 1; sh.getRange(f, 1, 1, 2).setValues([[k, String(v)]]); m[k] = { fila: f, valor: String(v) }; }
    }
  };
}

/* ---------- fotos a Drive ----------
   Se usa el servicio avanzado «Drive» (lo activa appsscript.json) con el permiso drive.file: el código solo puede ver y
   tocar los archivos que él mismo crea (la carpeta «Riego gestión · fotos» y las fotos de adentro), nada más de tu Drive. */
function carpetaFotos(cfg) {
  const id = cfg.get('carpeta_fotos');
  if (id) { try { if (!Drive.Files.get(id, { fields: 'id,trashed' }).trashed) return id; } catch (e) { /* se borró: se crea otra */ } }
  const f = Drive.Files.create({ name: 'Riego gestión · fotos', mimeType: 'application/vnd.google-apps.folder' });
  cfg.set('carpeta_fotos', f.id);
  return f.id;
}
function guardarFotos(r, cfg, nombre) {
  if (typeof Drive === 'undefined') return;  /* sin el servicio Drive (no se pegó appsscript.json): la foto queda en la hoja */
  let carpeta = null, n = 0;
  const ver = o => {
    Object.keys(o).forEach(k => {
      const v = o[k];
      if (typeof v === 'string' && v.indexOf('data:image/') === 0) {
        const m = /^data:(image\/[a-z+]+);base64,(.*)$/.exec(v);
        if (!m) return;
        try {
          carpeta = carpeta || carpetaFotos(cfg);
          const ext = m[1].split('/')[1].replace('jpeg', 'jpg').replace('svg+xml', 'svg');
          const nom = nombre + ' ' + (++n) + '.' + ext;
          const file = Drive.Files.create({ name: nom, parents: [carpeta] }, Utilities.newBlob(Utilities.base64Decode(m[2]), m[1], nom));
          Drive.Permissions.create({ role: 'reader', type: 'anyone' }, file.id);  /* la foto se ve con su enlace (solo esa foto) */
          o[k] = 'https://drive.google.com/thumbnail?id=' + file.id + '&sz=w1600';
        } catch (e) { console.warn('Foto no subida a Drive (queda en la hoja): ' + e); }
      } else if (v && typeof v === 'object') ver(v);
    });
  };
  ver(r);
}
