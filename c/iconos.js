/* Maqueta C · c/iconos.js (16-dic-2026) — ícono en los botones principales de cada lista (barra de arriba de la tabla y
   botones del título), para distinguirlos de un vistazo. Se elige por el texto del botón; el «+», «✎» o «⧉» que
   algunos traían escrito se reemplaza por el ícono. Colores: verde = entra o sale plata / se concreta; rojo = anula o
   da de baja (en botones blancos; en los de color el ícono toma el color del texto). Estilos en c/iconos.css.
   Va después de c/detalles.js y c/anchos.js. */
const BI={
  mas:'<path d="M12 5v14M5 12h14"/>',
  sumar:'<rect x="3" y="3" width="18" height="18" rx="3"/><path d="M12 8v8M8 12h8"/>',
  ojo:'<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  lapiz:'<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="m13.5 6.5 4 4"/>',
  prohibido:'<circle cx="12" cy="12" r="9"/><path d="m5.7 5.7 12.6 12.6"/>',
  apagar:'<path d="M12 3v9"/><path d="M6.3 7a8 8 0 1 0 11.4 0"/>',
  pagar:'<rect x="2.5" y="11" width="19" height="10" rx="2"/><circle cx="12" cy="16" r="2"/><path d="M12 8V2M9 5l3-3 3 3"/>',
  cobrar:'<rect x="2.5" y="11" width="19" height="10" rx="2"/><circle cx="12" cy="16" r="2"/><path d="M12 2v6M9 5l3 3 3-3"/>',
  billetes:'<rect x="2" y="9" width="16" height="11" rx="2"/><circle cx="10" cy="14.5" r="2"/><path d="M6 6h13a3 3 0 0 1 3 3v7"/>',
  devolver:'<path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/>',
  camion:'<path d="M1 4h13v12H1z"/><path d="M14 8h4l3 4v4h-7"/><circle cx="5.5" cy="18.5" r="2"/><circle cx="17.5" cy="18.5" r="2"/>',
  copiar:'<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1"/>',
  carro:'<path d="M2 3h3l3 13h11l3-10H6"/><circle cx="9" cy="20" r="1"/><circle cx="18" cy="20" r="1"/>',
  perdida:'<circle cx="12" cy="12" r="9"/><path d="m15 9-6 6M9 9l6 6"/>',
  hoja:'<path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><path d="M14 3v6h6M8 13h8M8 17h6"/>',
  grafico:'<path d="M3 21h18M7 17v-5M12 17V7M17 17v-8"/>',
  bajar:'<path d="M12 3v12M7 10l5 5 5-5M4 21h16"/>',
  billetera:'<path d="M3 7h15a3 3 0 0 1 3 3v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M3 7l12-4v4"/><circle cx="16.5" cy="14" r="1.2"/>',
  nota:'<path d="M6 2h12v20l-3-2-3 2-3-2-3 2z"/><path d="M9 7h6M9 11h6M9 15h4"/>',
  caja:'<path d="m3 7 9-4 9 4-9 4z"/><path d="M3 7v10l9 4 9-4V7M12 11v10"/>',
  unir:'<path d="M7 3v5c0 3 5 4 5 8v5M17 3v5c0 3-5 4-5 8"/>',
  historial:'<path d="M3 12a9 9 0 1 0 3-6.7"/><path d="M3 4v5h5M12 7v5l3 2"/>',
  seguir:'<path d="M5 12h14M13 6l6 6-6 6"/>'};
/* el primero que calce gana; el texto llega en minúsculas, sin el «+», «✎» o «⧉» del principio */
const BI_REG=[[/^filtros/,null],[/^(nuev|crear)/,'mas'],[/^agregar cantidad/,'sumar'],[/^(ver venta|ventas$)/,'nota'],
  [/^ver sus productos/,'caja'],[/^(ver \/ editar|editar|corregir)/,'lapiz'],[/^ver/,'ojo'],[/^anular/,'prohibido','mal'],
  [/^(desactivar|activar)/,'apagar','mal'],[/^pago m/,'billetes','ok'],[/^(pagar|registrar pago)/,'pagar','ok'],[/^cobrar/,'cobrar','ok'],
  [/^(devolver|solicitar devol)/,'devolver'],[/^marcar entregada/,'camion','ok'],[/^(duplicar|copiar)/,'copiar'],[/^vender/,'carro','ok'],
  [/^marcar perdida/,'perdida','mal'],[/^estado de cuenta/,'hoja'],[/^informe/,'grafico'],[/^descargar/,'bajar'],
  [/^cuenta/,'billetera'],[/^unir/,'unir'],[/^cargar saldo/,'historial'],[/^continuar/,'seguir']];
const BI_SVG=(k,c)=>`<svg class="bi${c?' bi-'+c:''}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${BI[k]}</svg>`;
function ponIconos(){
  for(const b of document.querySelectorAll('#view :is(.tbar,.ph .acts,.p2-cab) .btn')){
    if(b.querySelector('svg'))continue;
    const t=b.textContent.trim().replace(/^[+✎⧉]\s*/,'').toLowerCase(),r=BI_REG.find(([re])=>re.test(t));
    if(!r||!r[1])continue;
    const n=[...b.childNodes].find(x=>x.nodeType===3&&x.textContent.trim());
    if(n)n.textContent=n.textContent.replace(/^\s*[+✎⧉]\s*/,'');
    b.insertAdjacentHTML('afterbegin',BI_SVG(r[1],r[2]));b.classList.add('con-bi');
  }
}
{const r0=render;render=function(){r0.apply(this,arguments);ponIconos()}}
ponIconos();
