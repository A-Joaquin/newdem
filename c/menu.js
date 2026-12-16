/* Maqueta C · c/menu.js — menú como SIESAM: barra horizontal arriba con submenús desplegables.
   Todo lo demás es la B (b/*.js). Se carga después de b/app.js: reemplaza navHTML (declarada con let en b/piezas.js),
   agrega los eventos del menú y vuelve a pintar. */

const CI={ /* íconos de línea de la barra */
  ven:'<path d="M2 3h3l3 13h11l3-10H6"/><circle cx="9" cy="20" r="1"/><circle cx="18" cy="20" r="1"/>',
  inicio:'<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/><path d="M10 21v-6h4v6"/>',
  inv:'<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
  com:'<path d="M1 4h13v12H1z"/><path d="M14 8h4l3 4v4h-7"/><circle cx="5.5" cy="18.5" r="2"/><circle cx="17.5" cy="18.5" r="2"/>',
  mejoras:'<path d="M21 11.5a8.4 8.4 0 0 1-12.2 7.5L3 21l2-5.4A8.4 8.4 0 1 1 21 11.5z"/>'};
const cIco=k=>`<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${CI[k]}</svg>`;

/* [clave, texto, submenú]; en el submenú: [vista, texto, nuevo?] y '-' para separar, como en SIESAM */
const CNAV=[['inicio','Inicio'],
  ['inv','Inventario',[['productos','Productos'],['prod','Nuevo producto',1],['categs','Categorías'],['inventario:lm','Líneas y marcas'],'-',['inventario:stock','Stock'],['inventario:movs','Movimientos'],['inventario:lotes','Lotes']]],
  ['com','Compras',[['compras','Compras'],['compra','Nueva compra',1],['ocs','Órdenes de compra'],['oc','Nueva orden de compra',1],['cxp','Cuentas por pagar 1'],['cxp2','Cuentas por pagar 2'],['provs','Proveedores']]]];
/* Ventas como Compras: cada lista con su «Nueva…» debajo; cobros y clientes aparte; reglas solo para el dueño */
CNAV.push(['ven','Ventas',[['ventas','Ventas'],['venta','Nueva venta',1],['cotiz','Cotizaciones'],['cotiz:nueva','Nueva cotización',1],'-',
  ['cxc','Cuentas por cobrar'],['cxc:pagos','Cobros'],['clientes','Clientes'],['clientes:nuevo','Nuevo cliente',1],'-',['venta:reglas','Reglas de venta']]]);
/* contadores de Ventas: por entregar, cotizaciones que vencen en 3 días o menos, clientes con deuda vencida */
const cVenCuentas=()=>({
  entregar:S.ventas.filter(v=>v.estado==='VIGENTE'&&v.entrega).length,
  cot:S.cots.filter(c=>cotEstado(c)==='Vigente'&&c.venc<=addD(HOY,3)).length,
  mora:S.clientes.filter(c=>[...(c.iniciales||[]),...S.ventas.filter(v=>v.cliente==c.id&&v.estado==='VIGENTE'&&v.credito)].some(v=>crMora(v)>0)).length});
{const n0=navOn;navOn=k=>{const v=S.view,cot=v==='venta'&&!!S.vf?.cot&&!S.vf.cot.id;
  if(k==='venta')return v==='venta'&&!cot;if(k==='cotiz:nueva')return cot;if(k==='venta:reglas'||k==='clientes:nuevo')return false;
  if(k==='cxp2')return v==='cxp2';
  if(k==='cxc:pagos')return v==='cxc'&&S.cr?.tab==='pagos';if(k==='cxc')return (v==='cxc'&&S.cr?.tab!=='pagos');return n0(k)}}
{const g0=A.navGo;A.navGo=t=>{const[v,tab]=t.dataset.v.split(':');
  if(v==='cxc'){go({view:'cxc'});crFiltros().tab=tab||'cuentas';return}
  if(v==='clientes'&&tab==='nuevo'){go({view:'clientes'});A.vFicha({dataset:{}});return}
  if(v==='venta'){go({view:'venta'});render();const f=S.vf;if(!f)return;
    if(tab==='reglas')return A.vReglas();if(tab==='nueva'?!f.cot:f.cot&&!f.cot.id)A.cotModo();return}
  if(v==='cotiz'&&tab==='nueva'){go({view:'venta'});render();if(S.vf&&!S.vf.cot)A.cotModo();return}
  g0(t)}}
/* demo: «Mejoras reportadas» salió del menú; se abre con la ruta escondida (extras-demo.js) */

navHTML=()=>{
  const bs=S.compras.filter(c=>c.estado==='BORRADOR').length,dr=S.drafts.length,mj=S.mej.filter(r=>!r.rev).length;
  const bd=(n,t)=>n?`<span class="bd" title="${t}">${n}</span>`:'';
  const vc=cVenCuentas(),bdV={ventas:bd(vc.entregar,'ventas por entregar'),cotiz:bd(vc.cot,'cotizaciones que vencen en 3 días o menos'),cxc:bd(vc.mora,'clientes con deuda vencida')};
  const bdSub=x=>x==='cxp2'?bd(PVS().filter(p=>cuentaDe(p.id).venc>.001).length,'proveedores con deuda vencida'):x==='compras'?bd(bs,'compras en preparación'):x==='prod'?bd(dr,'registros sin terminar'):bdV[x]||'';
  return CNAV.map(([k,t,sub])=>{
    if(S.rol==='VENDEDOR'&&k!=='ven'&&k!=='inicio'||S.rol==='ALMACENERO'&&k==='ven')return '';
    if(!sub){const on=navOn(k);return `<a href="#" id="mb-${k}" class="mi${on?' on':''}"${on?' aria-current="page"':''} data-a="mGo" data-v="${k}">${cIco(k)}<span>${t}</span>${k==='mejoras'?bd(mj,'sin revisar'):''}</a>`}
    if(k==='ven'&&!vDueno())sub=sub.filter(x=>x[0]!=='venta:reglas').filter((x,i,L)=>!(x==='-'&&(i===L.length-1||L[i+1]==='-')));
    const open=S.mopen===k,on=sub.some(x=>x!=='-'&&navOn(x[0])),n=k==='inv'?bd(dr,'registros sin terminar'):k==='com'?bd(bs,'compras en preparación'):k==='ven'?bd(vc.mora,'clientes con deuda vencida'):'';
    return `<div class="dd"><button type="button" id="mb-${k}" class="mi${on?' on':''}${open?' open':''}" data-a="mTog" data-k="${k}" aria-haspopup="true" aria-expanded="${open}">${cIco(k)}<span>${t}</span>${n}<span class="car" aria-hidden="true">▾</span></button>${open?`<div class="dmenu" aria-label="${t}">${sub.map(x=>x==='-'?'<hr>':`<a href="#" class="${x[2]?'nw':''}${navOn(x[0])?' on':''}"${navOn(x[0])?' aria-current="page"':''} data-a="mGo" data-v="${x[0]}">${x[2]?'<span class="pl" aria-hidden="true">+</span>':''}<span>${x[1]}</span>${bdSub(x[0])}</a>`).join('')}</div>`:''}</div>`}).join('')};

S.mopen=null;
A.mTog=t=>{const k=t.dataset.k;S.mopen=S.mopen===k?null:k;S.focus='#mb-'+k};
A.mGo=t=>{S.mopen=null;A.navGo(t)};
const cClose=()=>{if(!S.mopen)return false;S.mopen=null;return true};

/* se cierra al tocar fuera, con Esc o al salir con Tab; con uno abierto, pasar el mouse por otro lo abre (como en SIESAM) */
document.addEventListener('click',e=>{if(S.mopen&&!e.target.closest('.dd')&&cClose())render()});
document.addEventListener('focusin',e=>{if(!S._rf&&S.mopen&&!e.target.closest('.dd')&&cClose())render()});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&S.mopen){const k=S.mopen;e.stopPropagation();cClose();S.focus='#mb-'+k;render()}},true);
document.addEventListener('mouseover',e=>{if(!S.mopen)return;const b=e.target.closest('.mbar .dd>.mi');if(b&&b.dataset.k!==S.mopen){S.mopen=b.dataset.k;render()}});
/* flechas dentro del submenú */
document.addEventListener('keydown',e=>{const m=e.target.closest?.('.dd');if(!m||!S.mopen||!['ArrowDown','ArrowUp'].includes(e.key))return;
  const it=[...m.querySelectorAll('.dmenu a')];if(!it.length)return;e.preventDefault();const i=it.indexOf(e.target);
  it[e.key==='ArrowDown'?(i+1)%it.length:(i<=0?it.length-1:i-1)].focus()});

/* los reportes de mejora dicen que vienen de la C */
{const d0=mjDonde;mjDonde=()=>'C › '+d0()}

/* alto de la cabecera fija, para que lo pegajoso de la página quede debajo */
{const h=document.getElementById('chd');new ResizeObserver(()=>document.documentElement.style.setProperty('--chh',h.offsetHeight+'px')).observe(h)}

render();
