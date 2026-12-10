/* Maqueta B · inicio.js — pantalla Inicio.
   Se carga en orden desde b-combinada.html; todos los archivos comparten el ámbito global. */
/* ---------- inicio ---------- */
V.inicio=()=>{
  const al=S.alm,pend=S.cps.filter(x=>x.estado==='PENDIENTE'&&x.alm===al),bs=borradores(),dueno=S.rol==='DUENO';
  const cuotas=[];S.compras.filter(c=>c.estado==='VIGENTE').forEach(c=>c.cuotas.filter(q=>q.estado==='PENDIENTE').forEach(q=>cuotas.push({c,q})));cuotas.sort((a,b)=>a.q.fecha<b.q.fecha?-1:1);
  const bajo=S.prods.filter(p=>p.tipo==='PRODUCTO'&&p.activo&&PA(p.id,al)&&PA(p.id,al).stock<PA(p.id,al).min);
  return `<div class="ph"><div><h1>Productos y compras</h1><p class="sub">${esc(almN(al))} · ${ROL[S.rol]} · ${fd(HOY)}</p></div><div class="acts"><button class="btn pri" data-a="nuevaCompra">Registrar compra</button><button class="btn" data-a="nuevoProd">Registrar producto</button></div></div>
  ${S.guiaOff?'':`<div class="guide"><p>¿Primera vez aquí? La guía te dice dónde está cada cosa. Quien ya conoce el sistema entra directo por el menú.</p><button class="btn sm pri" data-a="guia">Abrir la guía</button><button class="btn sm" data-a="guiaOff">No mostrar más</button></div>`}
  <div class="cols">${pendReg()}
  <section class="sec"><h2>Bajadas de precio <span class="hint">${pend.length?'esperan al dueño':'ninguna pendiente'}</span></h2>${pend.length?`<ul class="lst">${pend.map(x=>{const p=P(x.pid);return `<li><span><b>${esc(p.n)}</b><br><span class="hint">${fm(x.pA)} → ${fm(x.pS)} · por ${esc(x.doc)}</span></span><span class="acts">${dueno?`<button class="btn sm pri" data-a="dec" data-id="${x.id}" data-ok="1">Bajar</button><button class="btn sm" data-a="dec" data-id="${x.id}">Mantener</button>`:'<span class="ch wait">Solo el dueño</span>'}</span></li>`}).join('')}</ul>`:'<p class="hint">Las subidas se aplican solas; las bajadas aparecen aquí para que el dueño decida.</p>'}</section>
  <section class="sec"><h2>Compras en preparación <span class="hint">no mueven stock</span></h2>${bs.length?`<ul class="lst">${bs.map(c=>`<li><span><b>${esc(PV(c.prov)?.n||'Sin proveedor')}</b><br><span class="hint">${TC[c.tc]}${c.nc?' '+esc(c.nc):''} · ${c.lines.length} producto${c.lines.length===1?'':'s'} · Bs ${fm(cc(c).total)}</span></span><button class="btn sm" data-a="go" data-v="compra" data-cid="${c.id}">Continuar</button></li>`).join('')}</ul>`:'<p class="hint">Ninguna. Una compra se guarda aquí si la dejas a medias.</p>'}</section>
  <section class="sec"><h2>Cuotas por pagar</h2>${cuotas.length?`<ul class="lst">${cuotas.slice(0,5).map(({c,q})=>`<li><span><b>${esc(PV(c.prov).n)}</b><br><span class="hint">${c.num} · cuota ${q.n} · vence ${fd(q.fecha)}${q.fecha<HOY?' <span class="ch down">vencida</span>':''}</span></span><span class="acts"><b class="num">${fm(q.saldo)}</b><button class="btn sm" data-a="go" data-v="compraVer" data-cid="${c.id}">Ver</button></span></li>`).join('')}</ul>`:'<p class="hint">No hay cuotas pendientes.</p>'}</section>
  <section class="sec"><h2>Bajo el mínimo <span class="hint">${esc(almN(al))}</span></h2>${bajo.length?`<ul class="lst">${bajo.map(p=>`<li><span><b>${esc(p.n)}</b><br><span class="hint">hay ${stockTxt(p)} · mínimo ${fq(PA(p.id,al).min)}</span></span><button class="btn sm" data-a="addq" data-id="${p.id}">Pedir en una compra</button></li>`).join('')}</ul>`:'<p class="hint">Todo está sobre el mínimo.</p>'}</section>
  </div>`;
};
A.dec=t=>{const c=S.cps.find(x=>x.id==t.dataset.id);if(S.rol!=='DUENO'||!c)return;if(t.dataset.ok){ensurePA(P(c.pid),c.alm).precio=c.pS;c.estado='APLICADO';toast('Precio bajado a '+fm(c.pS)+': '+P(c.pid).n)}else{c.estado='RECHAZADO';toast('Se mantiene el precio de '+P(c.pid).n)}if(S.view==='prod'&&S.pf&&!S.pf.dirty)S.pf=loadPf(S.pid)};
A.guia=()=>{S.guia=!S.guia};
A.guiaOff=()=>{S.guiaOff=true};
const GUIA=[
 ['Llegó mercadería con su factura o nota','Compras › Registrar compra. Los productos que no existen se crean ahí mismo con «+ Producto nuevo».',{view:'compra'}],
 ['Registrar un producto nuevo','Inventario › Nuevo producto: pasos 1 Datos, 2 Llegadas, 3 Precio y 4 Compras. A la derecha se arma la ficha y puedes volver a cualquier paso. Si te vas, queda guardado en Inicio.',{view:'prod'}],
 ['Cargar lo que ya hay en el almacén','Registrar producto › en la llegada elige el proveedor; si no sabes de dónde vino, «No sé de dónde vino».',{view:'prod'}],
 ['Cambiar el precio o el margen','Inventario › Productos › el ojo abre la ficha › ✎ Editar › recuadro Precio. Solo el dueño.',{view:'productos'}],
 ['Ver el stock por línea o marca','Inventario: filtra o agrupa por línea y marca. La pestaña «Líneas y marcas» las crea y corrige.',{view:'inventario'}],
 ['Pagar a un proveedor','Inicio › Cuotas por pagar, o Compras › abre la compra › Pagar.',{view:'compras'}],
 ['Me equivoqué en una compra','Compras › abre la compra › Corregir compra (dueño). Si no debía existir, Anular.',{view:'compras'}]];
const drawer=()=>S.guia?`<aside class="drawer" aria-label="Guía para principiantes"><div class="dh"><h2>Guía rápida</h2><button class="x" data-a="guia" aria-label="Cerrar">×</button></div><div class="dbd"><p class="hint" style="margin-bottom:12px">Elige lo que necesitas y te llevamos. Todo también está en el menú.</p>${GUIA.map(([t,d],i)=>`<div class="sc"><b>${t}</b><p>${d}</p><button class="btn sm pri" data-a="guiaGo" data-i="${i}">Llévame</button></div>`).join('')}</div></aside>`:'';
A.guiaGo=t=>{go({...GUIA[+t.dataset.i][2]})};
/* pendientes que evitan perder trabajo: registros a medias y compras sin N° de documento */
const pendReg=()=>{const D=S.drafts,FD=S.compras.filter(c=>c.estado==='VIGENTE'&&c.faltaDoc&&!c.nc);let h='';
  if(D.length)h+=`<section class="sec" style="border-color:var(--wait)"><h2>Registros sin terminar <span class="hint">todavía no se guardó nada</span></h2><ul class="lst">${D.map(f=>`<li><span><b>${esc(f.n.trim()||'Producto sin nombre')}</b><br><span class="hint">quedó en el paso ${f.step||1} de 4 · ${f.lleg.filter(l=>l.prov).length} llegada${f.lleg.filter(l=>l.prov).length===1?'':'s'}</span></span><span class="acts"><button class="btn sm pri" data-a="regCont" data-id="${f._did}">Continuar</button><button class="btn sm" data-a="regDel" data-id="${f._did}">Descartar</button></span></li>`).join('')}</ul></section>`;
  if(FD.length)h+=`<section class="sec" style="border-color:var(--wait)"><h2>Falta el N° de documento <span class="hint">la compra ya está registrada</span></h2><ul class="lst">${FD.map(c=>`<li><span><b>${c.num}</b> · ${esc(PV(c.prov)?.n)}<br><span class="hint">${TC[c.tc]} sin número · ${fd(c.fecha)} · Bs ${fm(c.total)}</span></span><button class="btn sm pri" data-a="docOpen" data-id="${c.id}">Completar</button></li>`).join('')}</ul></section>`;
  return h};
A.docOpen=t=>{const c=S.compras.find(x=>x.id==t.dataset.id);S.modals.push({type:'doc',cid:c.id,tc:c.tc,nc:'',err:''});S.focus='#doc-n'};
M.doc=m=>{const i=S.modals.indexOf(m),c=S.compras.find(x=>x.id===m.cid);return{title:'Completar documento · '+c.num,cls:'sm',body:`<p style="margin-bottom:10px">${esc(PV(c.prov)?.n)} · ${fd(c.fecha)} · Bs ${fm(c.total)}</p><div class="g">${F('Documento',`<select data-b="modals.${i}.tc">${opts(Object.entries(TC),m.tc)}</select>`)}${F('N° del documento',`<input id="doc-n" data-b="modals.${i}.nc" value="${esc(m.nc)}">`,{req:1,err:m.err})}</div>`,foot:'<button class="btn" data-a="close">Cancelar</button><button class="btn pri" data-a="docSave">Guardar</button>'}};
A.docSave=()=>{const m=S.modals[S.modals.length-1],c=S.compras.find(x=>x.id===m.cid),nc=m.nc.trim();if(!nc){m.err='Escribe el N° del documento.';return}
  const d=S.compras.find(x=>x.id!==c.id&&x.estado!=='ANULADA'&&x.prov==c.prov&&x.tc===m.tc&&norm(x.nc)===norm(nc));if(d){m.err='Ese documento ya está en '+(d.num||'una compra en preparación')+'.';return}
  c.tc=m.tc;c.nc=nc;c.faltaDoc=false;if(c.src){c.src.tc=m.tc;c.src.nc=nc}S.modals.pop();toast('Documento anotado en '+c.num+'.')};

