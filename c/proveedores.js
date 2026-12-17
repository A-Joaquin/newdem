/* Maqueta C · c/proveedores.js — proveedores como en SIESAM (#/inventarios/proveedores, visto el 8-dic-2026):
   lista con Código · Razón social · Documento · Celular y botones sobre el proveedor marcado; formulario con Documento (tipo y N°),
   Razón social y Celular (+591). Lo que se mejora (en Mundo Riego hay LIDERPLAST ×5, «LIDER PLAST», AGRORIEGO(S) ×3 y «SIN NOMBRE»):
   · aviso de proveedores parecidos al escribir (nombre sin S.R.L./LTDA., espacios ni tildes; mismo NIT; mismo celular);
   · no se acepta «SIN NOMBRE» ni parecidos; se pide el NIT/CI o al menos el celular;
   · «Unir proveedores» (solo el dueño): compras, deuda, pagos, órdenes y existencias pasan al que queda y se anota en su ficha;
   · días de crédito (SIESAM no los tiene): de ahí sale la fecha límite de cada compra a crédito.
   Va después de c/cxp.js y antes de b/app.js. La B no carga este archivo. */

const PVS=()=>S.provs.filter(p=>!p.anon);
const NOMBRE_MALO=/^(sin nombre|s\/?n|sin datos|varios|proveedor(es)?( varios)?|ninguno|nn|n\/?a|no se|no sabe|x+|-+|\.+|0+)$/;
const pvKey=s=>norm(s).replace(/\b(s\.?\s?r\.?\s?l|s\.?\s?a|ltda|limitada)\b\.?/g,'').replace(/[^a-z0-9]/g,'');
const pvSim=(a,b)=>{const x=pvKey(a),y=pvKey(b);if(x.length<3||y.length<3)return false;if(x===y)return true;
  if(Math.min(x.length,y.length)>=6&&(x.includes(y)||y.includes(x)))return true;return lev(x,y)<=Math.max(1,Math.floor(Math.max(x.length,y.length)/6))};
/* proveedores que pueden ser el mismo: [{p, por}] */
function pvParecidos(d,skip){const n=String(d.n||'').trim(),nit=String(d.nit||'').trim(),cel=celD(d.cel);
  return PVS().filter(p=>p.id!==skip).map(p=>{const r=[];if(nit&&p.nit===nit)r.push('mismo NIT / CI');if(cel.length>=7&&celD(p.cel)===cel)r.push('mismo celular');if(n.length>=3&&pvSim(n,p.n))r.push('nombre parecido');return r.length?{p,por:r.join(' y ')}:null}).filter(Boolean)}
function paresSim(){const L=PVS(),R=[];L.forEach((b,j)=>pvParecidos(b,b.id).forEach(x=>{const i=L.indexOf(x.p);if(i>-1&&i<j)R.push({a:x.p,b,por:x.por})}));return R}

/* ---------- lista ---------- */
V.provs=()=>{const g=S.pv||(S.pv={q:'',sel:null}),q=norm(g.q),dueno=S.rol==='DUENO',PR=dueno?paresSim():[],nA=prodsAnon().length;
  const L=PVS().filter(p=>!q||norm([p.n,p.nit,p.cel,pvCod(p)].join(' ')).includes(q)).sort((a,b)=>a.id-b.id);
  const sel=L.find(p=>p.id===g.sel),id=sel?.id||'',dis=x=>x?'':' disabled',rep=new Set(PR.flatMap(x=>[x.a.id,x.b.id]));
  const tb=`<div class="tbar"><button class="btn pri" data-a="provNew">+ Nuevo</button><button class="btn" data-a="provOpen" data-id="${id}"${dis(sel)}>Editar</button><button class="btn" data-a="cqDet" data-id="${id}"${dis(sel)}>Cuenta por pagar</button><button class="btn" data-a="ectaOpen" data-id="${id}"${dis(sel)}>Estado de cuenta</button>${dueno?`<button class="btn" data-a="pvUnirOpen" data-id="${id}"${dis(sel)}>Unir con otro…</button>`:''}
    <span class="grow"></span><input type="search" id="pv-q" data-b="pv.q" value="${esc(g.q)}" placeholder="Buscar nombre, código, NIT o celular…" aria-label="Buscar proveedor"></div>`;
  const pares=PR.length?`<div class="note wait cq-pares" role="status"><b>${PR.length===1?'Estos dos proveedores parecen el mismo':PR.length+' pares de proveedores parecen el mismo'}.</b> Si lo son, únelos: sus compras y su deuda quedan juntas.<ul>${PR.map(x=>`<li><span><b>${esc(x.a.n)}</b> (${pvCod(x.a)}) y <b>${esc(x.b.n)}</b> (${pvCod(x.b)}) <span class="hint">· ${x.por}</span></span><button class="btn sm" data-a="pvUnirOpen" data-id="${x.a.id}" data-o="${x.b.id}">Revisar y unir</button></li>`).join('')}</ul></div>`:'';
  const rows=L.map(p=>{const on=g.sel===p.id,cu=cuentaDe(p.id);
    return `<tr class="cqr${on?' sel':''}" data-a="pvSel" data-id="${p.id}">${ckTd(on)}<td class="mono">${pvCod(p)}</td><td><b>${esc(p.n)}</b>${rep.has(p.id)?' <span class="ch wait">¿repetido?</span>':''}${p.unidos?.length?` <span class="ch info" title="${esc(p.unidos.map(u=>u.n).join(', '))}">unido ×${p.unidos.length+1}</span>`:''}</td><td>${p.nit?(p.td||'NIT')+' '+esc(p.nit):'<span class="hint">—</span>'}</td><td>${p.cel?'+591 '+esc(p.cel):'<span class="hint">sin celular</span>'}</td><td class="r">${p.limite===0?'contado':p.dias+' días'}</td><td class="r">${p.limite==null?'sin límite':fm(p.limite,0)}</td><td class="r">${cu.deuda>.001?`<b>${fm(cu.deuda)}</b>${cu.venc>.001?'<br><span class="cq-vx hint">vencido '+fm(cu.venc)+'</span>':''}`:'—'}</td><td class="ey"><button class="eye" data-a="provOpen" data-id="${p.id}" aria-label="Abrir ${esc(p.n)}" title="Abrir">${EYE}</button></td></tr>`}).join('');
  return `<div class="ph"><div><h1>Proveedores</h1><p class="sub">Marca un proveedor y usa los botones de arriba; el ojo abre su ficha.</p></div></div>${tb}${pares}
  <div class="scroll"><table class="tbl lcq"><thead><tr><th class="ck"><span class="vh">Marcar</span></th><th>Código</th><th>Razón social</th><th>Documento</th><th>Celular</th><th class="r">Crédito</th><th class="r">Límite Bs</th><th class="r">Saldo</th><th><span class="vh">Abrir</span></th></tr></thead>
  <tbody>${rows||'<tr><td colspan="9" class="empty">No hay proveedores con esa búsqueda.</td></tr>'}<tr class="click" data-a="anonOpen"><td></td><td class="mono">—</td><td colspan="7"><b>Proveedor desconocido</b> <span class="ch wait">${nA} producto${nA===1?'':'s'}</span> <span class="hint">· lo que ya estaba en el almacén y no se sabe de dónde vino; tócalo para completarlo</span></td></tr></tbody>
  <tfoot><tr><td colspan="7" class="ftl">${L.length} registro${L.length===1?'':'s'}</td><td class="r"><b>${fm(L.reduce((a,p)=>a+cuentaDe(p.id).deuda,0))}</b></td><td></td></tr></tfoot></table></div>`};
A.pvSel=t=>{const id=+t.dataset.id;S.pv.sel=S.pv.sel===id?null:id};

/* ---------- ficha (nuevo / editar): como el formulario de SIESAM, con aviso de parecidos ---------- */
A.pvCredito=()=>{const m=vModal();m.credito=!m.credito};
M.provf=m=>{const i=S.modals.indexOf(m),d=m.d,e=m.err||{},b=k=>`modals.${i}.d.${k}`,dueno=S.rol==='DUENO',L=pvParecidos(d,d.id);
  const cliente=crPorNit(d.nit),vinculo=d.id&&vActivos().find(c=>c.prov==d.id);
  let top='';
  if(d.id){const p=PV(d.id),cu=cuentaDe(d.id);
    top=`<div class="cq-pva"><span>Código <b>${pvCod(p)}</b> · ${cu.deuda>.001?`se le debe <b>Bs ${fm(cu.deuda)}</b>${cu.venc>.001?` · <span class="cq-vx">vencido ${fm(cu.venc)}</span>`:''}`:'no se le debe nada'}</span><span class="grow"></span><button class="btn sm" data-a="cqDet" data-id="${d.id}">Cuenta por pagar</button><button class="btn sm" data-a="ectaOpen" data-id="${d.id}">Estado de cuenta</button>${dueno?`<button class="btn sm" data-a="pvUnirOpen" data-id="${d.id}">Unir con otro…</button>`:''}</div>
    ${p?.unidos?.length?`<p class="hint cq-un">${p.unidos.map(u=>`Se le unió «${esc(u.n)}» el ${fd(u.fecha)} (${esc(u.por)}): ${sN(u.compras,'compra')}${u.deuda>.001?', Bs '+fm(u.deuda)+' de deuda':''}.`).join('<br>')}</p>`:''}`}
  if(cliente&&cliente!==vinculo)top+=`<p class="note info">Este NIT es del cliente ${esc(cliente.n)}</p>`;
  else if(vinculo)top+=`<p class="note info">También es cliente: ${esc(vinculo.n)}</p>`;
  const sim=L.length?`<div class="note wait cq-sim${e.sim?' bad':''}" role="status"><b>${d.id?'Se parece a otro proveedor':'¿Ya está registrado?'}</b>${d.id?'':' Antes de crear uno nuevo, mira si es alguno de estos:'}<ul>${L.map(({p,por})=>`<li><span><b>${esc(p.n)}</b> <span class="hint">· ${por} · ${pvCod(p)} · ${p.nit?esc(p.nit):'sin NIT'}${p.cel?' · cel. '+esc(p.cel):''}</span></span>${!d.id?`<button class="btn sm pri" data-a="pvUsar" data-id="${p.id}">Es este${m.for?': usarlo':': abrirlo'}</button>`:dueno?`<button class="btn sm" data-a="pvUnirOpen" data-id="${d.id}" data-o="${p.id}">Revisar y unir</button>`:''}</li>`).join('')}</ul>${d.id?'':`<label class="chk cq-chk"><input type="checkbox" data-b="modals.${i}.okSim" ${m.okSim?'checked':''}> No, es otro proveedor distinto</label>${e.sim?`<span class="cq-err" role="alert">${esc(e.sim)}</span>`:''}`}</div>`:'';
  return{title:d.id?'Editar proveedor':'Nuevo proveedor',body:`${top}<div class="cq-form">
    ${cqRow('Documento',`<div class="cq-doc"><select data-b="${b('td')}" aria-label="Tipo de documento">${opts([['NIT','NIT'],['CI','CI']],d.td||'NIT')}</select><input inputmode="numeric" data-b="${b('nit')}" value="${esc(d.nit)}" placeholder="Número" aria-label="Número de documento"></div>`,{err:e.nit,hint:'Si no lo tienes, anota al menos el celular.'})}
    ${cqRow('Razón social',`<input id="pv-n" data-b="${b('n')}" value="${esc(d.n)}" placeholder="Nombre del negocio o de quien vende">`,{req:1,err:e.n})}
    ${cqRow('Celular',`<div class="cq-tel"><span>+591</span><input inputmode="tel" data-b="${b('cel')}" value="${esc(d.cel)}" placeholder="7xxxxxxx" aria-label="Celular"></div>`,{hint:'Para mandarle recibos y su estado de cuenta por WhatsApp.'})}
    </div><button class="btn sm" data-a="pvCredito" aria-expanded="${!!m.credito}">${m.credito?'▾':'▸'} Crédito (opcional)</button>
    ${m.credito?`<div class="cq-form">
    ${cqRow('Días de crédito',`<input class="num" inputmode="numeric" data-b="${b('dias')}" value="${esc(d.dias)}">`,{hint:'La fecha límite de cada compra a crédito sale de aquí.'})}
    ${cqRow('Límite de crédito (Bs)',`<input class="num" inputmode="decimal" data-b="${b('limite')}" value="${esc(d.limite)}">`,{hint:'Vacío = sin límite · 0 = solo al contado',err:e.limite})}</div>`:''}${sim}`,
  foot:'<button class="btn" data-a="close">Cerrar</button><button class="btn pri" data-a="provSave">Guardar</button>'}};
A.provSave=()=>{const m=S.modals[S.modals.length-1],d=m.d,e={},nm=d.n.trim(),nit=d.nit.trim(),cel=d.cel.trim();
  if(!nm)e.n='Falta la razón social.';else if(NOMBRE_MALO.test(norm(nm)))e.n=`«${nm}» no dice quién es: escribe el nombre del negocio o de la persona que vende.`;
  if(!nit&&celD(cel).length<7)e.nit='Escribe el NIT o CI, o al menos el celular.';
  else if(nit&&S.provs.some(p=>p.id!==d.id&&p.nit===nit))e.nit='Ya hay un proveedor con ese NIT o CI.';
  if(!d.id&&!e.n&&!e.nit&&pvParecidos(d,null).length&&!m.okSim)e.sim='Si es uno de la lista, elígelo; si no, marca «No, es otro proveedor distinto».';
  const limite=d.limite.trim();
  if(limite&&!vValido(limite)){e.limite='Indica cero o un importe positivo.';m.credito=true}
  m.err=e;if(Object.keys(e).length)return;
  let p=d.id&&PV(d.id);if(!p){p={id:++S.seq.id};S.provs.push(p)}
  if(crNit(p.nit)!==crNit(nit))for(const c of vActivos())if(c.prov==p.id)delete c.prov;
  const cliente=crPorNit(nit);
  if(cliente)cliente.prov=p.id;
  Object.assign(p,{n:nm.toUpperCase(),td:d.td||'NIT',nit,cel,dias:parseInt(d.dias)||0,limite:limite?num(limite):null});
  S.modals.pop();if(m.for){setp(m.for,String(p.id));dirtyFor(m.for)}toast('Proveedor guardado: '+p.n)};
A.pvUsar=t=>{const m=S.modals.pop(),p=PV(t.dataset.id);if(m.for){setp(m.for,String(p.id));dirtyFor(m.for);toast('Se usa el proveedor que ya estaba: '+p.n)}else A.provOpen(t)};

/* ---------- unir proveedores (solo el dueño) ---------- */
/* cambia el proveedor «a» por «b» en todo lo que lo nombra (compras, borradores, órdenes, existencias, llegadas…) */
function provRemap(o,a,b,seen){if(!o||typeof o!=='object'||seen.has(o))return;seen.add(o);
  for(const k of Object.keys(o)){const v=o[k];if(k==='prov'&&(v===a||v===String(a)))o[k]=typeof v==='string'?String(b):b;else if(v&&typeof v==='object')provRemap(v,a,b,seen)}}
const pvResumen=pid=>{const cu=cuentaDe(pid);return{n:S.compras.filter(c=>c.estado==='VIGENTE'&&c.prov==pid).length,deuda:cu.deuda,venc:cu.venc,oc:S.ocs.filter(o=>o.estado==='PENDIENTE'&&o.prov==pid).length,bor:S.compras.filter(c=>c.estado==='BORRADOR'&&c.prov==pid).length,ii:new Set(S.movs.filter(x=>x.tipo==='INV_INICIAL'&&x.prov==pid).map(x=>x.doc)).size}};
A.pvUnirOpen=t=>{if(S.rol!=='DUENO'||!t.dataset.id)return;S.modals.push({type:'pvunir',keep:+t.dataset.id,otro:t.dataset.o?String(t.dataset.o):''})};
A.pvSwap=()=>{const m=S.modals[S.modals.length-1];if(!m.otro)return;const k=m.keep;m.keep=+m.otro;m.otro=String(k)};
M.pvunir=m=>{const i=S.modals.indexOf(m),K=PV(m.keep),O=m.otro?PV(m.otro):null,sim=pvParecidos(K,K.id).map(x=>x.p.id);
  const L=PVS().filter(p=>p.id!==K.id).sort((a,b)=>sim.includes(b.id)-sim.includes(a.id)||a.n.localeCompare(b.n));
  let prev='';
  if(O){const a=pvResumen(K.id),b=pvResumen(O.id),fill=[!K.nit&&O.nit?'NIT / CI':'',!K.cel&&O.cel?'celular':'',!K.dias&&O.dias?'días de crédito':''].filter(Boolean);
    const row=(l,f)=>`<tr><th>${l}</th><td>${f(K,a)}</td><td>${f(O,b)}</td></tr>`;
    const dup=S.compras.filter(x=>x.estado==='VIGENTE'&&x.prov==K.id&&x.nc&&x.tc!=='OTRO').flatMap(x=>S.compras.filter(y=>y.estado==='VIGENTE'&&y.prov==O.id&&y.tc===x.tc&&norm(y.nc)===norm(x.nc)).map(y=>[x,y]));
    const deu=r2(a.deuda+b.deuda);
    prev=`<div class="scroll"><table class="tbl cq-cmp"><thead><tr><th></th><th>Se queda</th><th>Repetido · desaparece</th></tr></thead><tbody>
      ${row('Código',p=>pvCod(p))}${row('Razón social',p=>`<b>${esc(p.n)}</b>`)}${row('Documento',p=>p.nit?(p.td||'NIT')+' '+esc(p.nit):'—')}${row('Celular',p=>esc(p.cel)||'—')}${row('Crédito',pvCredito)}
      ${row('Compras',(p,s)=>s.n)}${row('Saldo',(p,s)=>s.deuda>.001?'Bs '+fm(s.deuda)+(s.venc>.001?' · vencido '+fm(s.venc):''):'—')}${row('Órdenes pendientes',(p,s)=>s.oc||'—')}${row('Compras en preparación',(p,s)=>s.bor||'—')}${row('Existencias anotadas',(p,s)=>s.ii||'—')}</tbody></table></div>
    <p class="note info" style="margin-top:10px">Queda <b>${esc(K.n)}</b> con ${sN(a.n+b.n,'compra')}${deu>.001?` y un saldo de <b>Bs ${fm(deu)}</b>`:''}. ${fill.length?'Se completan sus datos vacíos con los del repetido: '+fill.join(', ')+'. ':''}Cada compra que pasa lo deja anotado en su historial.</p>
    ${pvExcede(K,deu)?`<p class="note wait">Juntas, las deudas (Bs ${fm(deu)}) pasan el límite de crédito (Bs ${fm(K.limite,0)}). Revisa el límite después de unir.</p>`:''}
    ${dup.length?`<p class="note wait">Revisa después: ${dup.map(([x,y])=>`${TC[x.tc]} ${esc(x.nc)} está en ${x.num} y en ${y.num}`).join(' · ')}. Puede ser la misma compra registrada dos veces.</p>`:''}`}
  return{title:'Unir proveedores',body:`<p style="margin-bottom:10px">Cuando el mismo proveedor quedó registrado dos veces, únelos: todo lo del repetido (compras, deuda, pagos, órdenes y existencias) pasa al que se queda.</p>
  <div class="cq-form">${cqRow('Se queda',`<b>${esc(K.n)}</b> <small style="color:var(--mute)">· código ${pvCod(K)}</small><br>${O?'<button class="lnk" data-a="pvSwap">↔ quedarme con el otro</button>':''}`)}${cqRow('Repetido',`<select data-b="modals.${i}.otro">${opts(L.map(p=>[p.id,p.n+' · '+pvCod(p)+(sim.includes(p.id)?' · parecido':'')]),m.otro,'Elige el que está repetido…')}</select>`)}</div>${prev}`,
  foot:`<button class="btn" data-a="close">Cerrar</button><button class="btn pri" data-a="pvUnirDo"${O?'':' disabled'}>Unir proveedores</button>`}};
A.pvUnirDo=()=>{const m=S.modals[S.modals.length-1],K=PV(m.keep),O=PV(m.otro);if(S.rol!=='DUENO'||!K||!O||K.id===O.id||O.anon)return;
  const b=pvResumen(O.id),mov=S.compras.filter(c=>c.prov==O.id&&c.estado!=='BORRADOR'),seen=new Set();
  for(const k of Object.keys(S))if(k!=='provs'&&k!=='mej')provRemap(S[k],O.id,K.id,seen);
  mov.forEach(c=>logC(c,`Proveedor unido: ${O.n} (${pvCod(O)}) → ${K.n} (${pvCod(K)})`));
  if(!K.nit&&O.nit){K.nit=O.nit;K.td=O.td}if(!K.cel&&O.cel)K.cel=O.cel;if(!K.dias&&O.dias)K.dias=O.dias;
  (K.unidos=K.unidos||[]).push({n:O.n,cod:pvCod(O),nit:O.nit,cel:O.cel,fecha:HOY,hora:ahora(),por:ROL[S.rol],compras:b.n,deuda:b.deuda});
  S.provs=S.provs.filter(p=>p.id!==O.id);
  S.modals.pop();S.modals=S.modals.filter(x=>!(x.type==='provf'&&x.d.id===O.id));
  S.modals.forEach(x=>{if(x.type==='provf'&&x.d.id===K.id)Object.assign(x.d,{td:K.td,nit:K.nit,cel:K.cel,dias:String(K.dias),limite:String(K.limite??'')})});
  if(S.pv?.sel===O.id)S.pv.sel=K.id;if(S.cq?.sel===O.id)S.cq.sel=K.id;if(S.cd?.pid===O.id)S.cd.pid=K.id;
  toast(`Unidos: ${O.n} → ${K.n}. ${sN(b.n,'compra')}${b.deuda>.001?' y Bs '+fm(b.deuda)+' de deuda':''} pasaron.`)};

/* ---------- datos de ejemplo: el mismo proveedor registrado dos veces (como LIDERPLAST en SIESAM), con una compra a crédito vencida ---------- */
{const s0=seed;seed=function(){s0();const p1=S.prods[0],p3=S.prods[2];if(!p1||!p3)return;
  const pv={id:++S.seq.id,n:'PLASTICOS DEL VALLE',td:'NIT',nit:'',cel:'70755881',dias:30,limite:5000};S.provs.push(pv);
  C_SEED=true;try{S._ent=[];const r=confirmarCompra(nuevaCf({prov:String(pv.id),tc:'NOTA_VENTA',nc:'4589',fecha:'2026-11-05',alm:1,cond:'CREDITO',met:'EFECTIVO',n:'1',lines:[{pid:p1.id,pres:'-1',q:'20',costo:'24',desc:'',dm:'BS',lote:'',venc:'',okRaro:true},{pid:p3.id,pres:'-1',q:'300',costo:'1,6',desc:'',dm:'BS',lote:'',venc:'',okRaro:true}]}),{sinPrecio:true});
    r.reg={en:r.fecha,hora:'16:20',por:'Almacenero'};r.por='Almacenero';
    const pg=pagar(r,300,'EFECTIVO',1,'2026-11-20','Cuota 1');pg.por='Dueño';pg.hora='10:05'}
  finally{C_SEED=false;S._ent=[]}}}
