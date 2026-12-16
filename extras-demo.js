/* Demo · extras-demo.js
   1. «Mejoras reportadas» ya no está en el menú: solo se abre con el enlace del demo + CONFIG.RUTA_MEJORAS.
      Ojo: es una ruta escondida, no una clave. Quien vea el código del demo podría encontrarla; lo privado de verdad
      es la hoja «Mejoras reportadas» del Google Sheets, que solo ve su dueño.
   2. Etiqueta «demo» en las listas (productos, compras, proveedores, órdenes, cuentas por pagar) para distinguir los datos de
      ejemplo de los reales. Los datos de ejemplo llevan «demo: true» (lo pone demo.js al cargarlos). */
const RM=()=>typeof CONFIG==='object'&&CONFIG.RUTA_MEJORAS?CONFIG.RUTA_MEJORAS:'';
function rmRevisar(){const en=!!RM()&&location.hash===RM();
  if(en&&S.view!=='mejoras'){S.modals=[];S.view='mejoras';render()}
  else if(!en&&S.view==='mejoras'){S.view='inicio';render()}}
addEventListener('hashchange',rmRevisar);
/* al ir a otra pantalla se quita la ruta del enlace (sin recargar) */
{const g0=go;go=function(to){if(to&&to.view&&to.view!=='mejoras'&&RM()&&location.hash===RM())history.replaceState(null,'',location.pathname+location.search);return g0.apply(this,arguments)}}
{const v0=V.mejoras;V.mejoras=()=>v0()
  .replace(/Se guarda en este navegador[^<]*/,typeof NUBE==='object'&&NUBE.on?'Llegan de todos los equipos: se guardan en Google Sheets, hoja «Mejoras reportadas».':'Se guardan en este navegador: para juntarlos, descarga el Excel o envíalos por WhatsApp.')
  .replace('<h1>Mejoras reportadas</h1>','<h1>Mejoras reportadas</h1><p class="note info" style="margin:6px 0 0">Página escondida: no está en el menú y solo se abre con su enlace.</p>')}

/* etiqueta «demo» */
const DM_VISTAS={
  productos:[['tr[data-a="sel"][data-id]','id',id=>P(+id)]],
  compras:[['tr[data-a="cSel"][data-id]','id',id=>S.compras.find(c=>c.id===+id)],['tr[data-v="compraVer"][data-cid]','cid',id=>S.compras.find(c=>c.id===+id)]],
  provs:[['tr[data-a="pvSel"][data-id]','id',id=>PV(+id)]],
  ocs:[['tr[data-v="oc"][data-cid]','cid',id=>S.ocs.find(o=>o.id===+id)]],
  cxp:[['tr[data-a="cqSel"][data-id]','id',id=>PV(+id)]],
  cxpProv:[['tr[data-a="cdSel"][data-id]','id',id=>S.compras.find(c=>c.id===+id)]]};
/* Solo la primera fila de cada registro (las demás son sus productos) y siempre dentro de una celda:
   un span suelto en la fila se vuelve una columna extra. */
function dmMarcar(){(DM_VISTAS[S.view]||[]).forEach(([sel,k,f])=>{const vistos=new Set();document.querySelectorAll(sel).forEach(tr=>{
  const id=tr.dataset[k];if(vistos.has(id))return;vistos.add(id);
  if(tr.querySelector('.dmc'))return;const r=f(id);if(!r||!r.demo)return;
  const et=' <span class="dmc" title="Dato de ejemplo del demo: no es un dato real">demo</span>',b=tr.querySelector('td b'),td=tr.cells[1]||tr.cells[0];
  if(b)b.insertAdjacentHTML('afterend',et);else if(td)td.insertAdjacentHTML('beforeend',et)})})}
{const r0=render;render=function(){r0.apply(this,arguments);dmMarcar()}}
rmRevisar();dmMarcar();
