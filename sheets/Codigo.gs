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
  ${typeof LOGO_PDF === 'string' ? '<img src="data:image/jpeg;base64,' + LOGO_PDF + '" alt="Mundo Riego · Sistemas de riego" style="height:40pt">' : '<b>MUNDO RIEGO</b> · Sistemas de riego'}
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

/* Logo de Mundo Riego para el PDF de WhatsApp (JPEG 420x94 en base64, sacado de c/logo-mundoriego.png). */
const LOGO_PDF = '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';
