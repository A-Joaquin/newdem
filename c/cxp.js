/* Maqueta C · c/cxp.js — cuentas por pagar y pagos con la misma estructura que SIESAM (#/pagos/cuentas-por-pagar, visto el 8-dic-2026):
   · pestañas «Cuentas por pagar» (saldo por proveedor, botones sobre el proveedor marcado) y «Pagos» (todos los pagos de un período);
   · detalle del proveedor: «Detalle de transacciones» a la izquierda y «Detalle de pagos» a la derecha; al marcar una compra
     la derecha muestra solo sus pagos; Agregar · Ver · Anular · Pago múltiple;
   · recibo de pago (N° compra · saldo anterior · a cuenta · saldo actual, monto en letras), estado de cuenta del proveedor (KX. PROVE.)
     e informe general, en el visor con número de WhatsApp (+591) e Imprimir, como el de SIESAM.
   Lo que se mejora sobre SIESAM: el pago múltiple se reparte solo, de la deuda más antigua a la más nueva, y se ve antes de guardar;
   la fecha límite nunca queda vacía; columnas de vencido y próximo vencimiento; la lista de pagos muestra fecha, método y comprobante.
   Va después de c/compra.js y antes de c/proveedores.js y b/app.js. La B no carga este archivo. */

VNOM.cxpProv='Cuentas por pagar › proveedor';
const pvCod=p=>String(10000+(+p?.id||0));
const celD=s=>String(s||'').replace(/\D/g,'').replace(/^591(?=\d{8}$)/,'');

/* cada pago guarda el saldo que había antes, quién lo registró y la hora: el recibo y la lista de pagos los muestran */
{const f0=pagar;pagar=function(c,monto,met,cuota,fecha,concepto){const ant=c.saldo;f0(c,monto,met,cuota,fecha,concepto);const p=S.pagos[S.pagos.length-1];p.ant=ant;p.por=ROL[S.rol];p.hora=C_SEED?'':ahora();return p}}
const antDe=p=>{if(p.ant!=null)return p.ant;const c=S.compras.find(x=>x.id===p.compra);return r2(c.total-S.pagos.filter(x=>x.compra===p.compra&&x.estado==='VIGENTE'&&x.id<p.id).reduce((a,x)=>a+x.monto,0))};
/* el menú marca «Cuentas por pagar» también en el detalle de un proveedor */
{const f0=navOn;navOn=k=>(k==='cxp'&&S.view==='cxpProv')||f0(k)}
{const s0=seed;seed=function(){s0();S.cq={tab:'CXP',fil:'CON',q:'',sel:null,desde:HOY.slice(0,4)+'-01-01',hasta:HOY,prov:'',met:'',rsel:null};S.cd={pid:null,fil:'TODOS',csel:null,rsel:null}}}

/* ---------- deuda por proveedor ---------- */
const credDe=pid=>S.compras.filter(c=>c.estado==='VIGENTE'&&c.prov==pid&&(c.cond==='CREDITO'||c.saldo>.001));
const proxQ=c=>(c.cuotas||[]).filter(q=>q.estado==='PENDIENTE'&&q.saldo>.001).sort((a,b)=>a.fecha<b.fecha?-1:1)[0];
const limDe=c=>proxQ(c)?.fecha||(c.cuotas||[]).map(q=>q.fecha).sort().pop()||'';
const vencDe=c=>r2((c.cuotas||[]).filter(q=>q.estado==='PENDIENTE'&&q.fecha<HOY).reduce((a,q)=>a+q.saldo,0));
function cuentaDe(pid){const C=credDe(pid);return{C,deuda:r2(C.reduce((a,c)=>a+c.saldo,0)),venc:r2(C.reduce((a,c)=>a+vencDe(c),0)),prox:C.map(proxQ).filter(Boolean).map(q=>q.fecha).sort()[0]||'',nSal:C.filter(c=>c.saldo>.001).length}}
/* recibos: los pagos agrupados por N° (un pago múltiple es un solo recibo con varias compras); sin los pagos al contado */
function recibos(){const by=new Map();
  S.pagos.forEach((p,ix)=>{const c=S.compras.find(x=>x.id===p.compra);if(!c||c.cond==='CONTADO')return;
    let r=by.get(p.num);if(!r)by.set(p.num,r={num:p.num,fecha:p.fecha,hora:p.hora||'',met:p.met,ref:p.ref||'',por:p.por||'—',prov:c.prov,P:[]});r.P.push({p,c});if(p.foto&&!r.fp)r.fp='pagos.'+ix+'.foto'});
  return [...by.values()].map(r=>({...r,estado:r.P.every(x=>x.p.estado==='ANULADO')?'ANULADO':'VIGENTE',monto:r2(r.P.reduce((a,x)=>a+x.p.monto,0)),ant:r2(r.P.reduce((a,x)=>a+antDe(x.p),0))}))}
const ordRec=(a,b)=>(a.fecha+a.hora)<(b.fecha+b.hora)?-1:(a.fecha+a.hora)>(b.fecha+b.hora)?1:a.num<b.num?-1:1;
const ckTd=on=>`<td class="ck"><span class="cbx${on?' on':''}" aria-hidden="true"></span></td>`;
const fh=(f,h)=>fd(f)+(h?` <span class="hint">${h}</span>`:'');
A.cqSet=t=>{setp(t.dataset.p,t.dataset.v)};

/* ---------- Cuentas por pagar · Pagos ---------- */
V.cxp=()=>{const g=S.cq;
  return `<div class="ph"><div><h1>Cuentas por pagar</h1><p class="sub">${g.tab==='CXP'?'Saldo por proveedor. Marca un proveedor y usa los botones de arriba; el ojo abre su detalle de transacciones y pagos.':'Todos los pagos a proveedores del período. Marca un pago para ver su recibo.'}</p></div></div>
  <div class="tabs">${[['CXP','Cuentas por pagar'],['PAG','Pagos']].map(([k,l])=>`<button class="${g.tab===k?'on':''}" data-a="cqTab" data-v="${k}">${l}</button>`).join('')}</div>${g.tab==='CXP'?cqSaldos():cqPagos()}`};
A.cqTab=t=>{S.cq.tab=t.dataset.v};

function cqSaldos(){const g=S.cq,q=norm(g.q);
  const R=S.provs.filter(p=>!p.anon).map(p=>({p,...cuentaDe(p.id)}))
    .filter(r=>(g.fil==='TODOS'||(g.fil==='CON'?r.deuda>.001:r.deuda<=.001))&&(!q||norm([r.p.n,pvCod(r.p),r.p.nit,r.p.cel].join(' ')).includes(q)))
    .sort((a,b)=>b.venc-a.venc||b.deuda-a.deuda||a.p.n.localeCompare(b.p.n));
  const sel=R.find(r=>r.p.id===g.sel),id=sel?sel.p.id:'',dis=x=>x?'':' disabled';
  const tb=`<div class="tbar"><button class="btn" data-a="cqDet" data-id="${id}"${dis(sel)}>Ver detalle</button><button class="btn" data-a="pgProvOpen" data-id="${id}"${dis(sel&&sel.deuda>.001)}>Pago múltiple</button><button class="btn" data-a="ectaOpen" data-id="${id}"${dis(sel)}>Estado de cuenta</button><button class="btn" data-a="infgOpen">Informe general</button>
    <span class="grow"></span><span class="cqseg">${seg('cqSet','cq.fil',[['CON','Con saldo'],['TODOS','Todos'],['SIN','Sin saldo']],g.fil)}</span><input type="search" id="cq-q" data-b="cq.q" value="${esc(g.q)}" placeholder="Buscar proveedor, código o NIT…" aria-label="Buscar proveedor"></div>`;
  const rows=R.map(r=>{const on=g.sel===r.p.id;
    return `<tr class="cqr${on?' sel':''}" data-a="cqSel" data-id="${r.p.id}">${ckTd(on)}<td class="mono">${pvCod(r.p)}</td><td><b>${esc(r.p.n)}</b></td><td>${esc(r.p.nit)||'—'}</td><td>${esc(r.p.cel)||'—'}</td><td class="r">${r.nSal||'—'}</td><td>${r.prox?fd(r.prox)+(r.prox<HOY?' <span class="ch down">vencida</span>':''):'—'}</td><td class="r">${r.venc>.001?`<b class="cq-vx">${fm(r.venc)}</b>`:'—'}</td><td class="r"><b>${fm(r.deuda)}</b></td><td class="ey"><button class="eye" data-a="cqDet" data-id="${r.p.id}" aria-label="Ver detalle de ${esc(r.p.n)}" title="Ver detalle">${EYE}</button></td></tr>`}).join('');
  const T=r2(R.reduce((a,r)=>a+r.deuda,0)),TV=r2(R.reduce((a,r)=>a+r.venc,0));
  return tb+`<div class="scroll"><table class="tbl lcq"><thead><tr><th class="ck"><span class="vh">Marcar</span></th><th>Código</th><th>Razón social</th><th>NIT / CI</th><th>Celular</th><th class="r">Compras con saldo</th><th>Próximo vencimiento</th><th class="r">Vencido</th><th class="r">Saldo</th><th><span class="vh">Ver</span></th></tr></thead>
  <tbody>${rows||'<tr><td colspan="10" class="empty">No hay proveedores con estos filtros.</td></tr>'}</tbody>${R.length?`<tfoot><tr><td colspan="7" class="ftl">${R.length} registro${R.length===1?'':'s'}</td><td class="r">${TV>.001?fm(TV):'—'}</td><td class="r"><span class="hint">Saldo total</span> <b>${fm(T)}</b></td><td></td></tr></tfoot>`:''}</table></div>`}
A.cqSel=t=>{const id=+t.dataset.id;S.cq.sel=S.cq.sel===id?null:id};
A.cqDet=t=>{const pid=+t.dataset.id;if(!pid)return;S.cd={pid,fil:'TODOS',csel:null,rsel:null};go({view:'cxpProv'})};

function cqPagos(){const g=S.cq,dueno=S.rol==='DUENO';
  const R=recibos().filter(r=>(!g.desde||r.fecha>=g.desde)&&(!g.hasta||r.fecha<=g.hasta)&&(!g.prov||String(r.prov)===g.prov)&&(!g.met||r.met===g.met)).sort(ordRec).reverse();
  const sel=R.find(r=>r.num===g.rsel),n=sel?.num||'';
  const tb=`<div class="tbar"><button class="btn" data-a="recOpen" data-n="${n}"${sel?'':' disabled'}>Ver recibo</button>${dueno?`<button class="btn" data-a="recAnular" data-n="${n}"${sel&&sel.estado==='VIGENTE'?'':' disabled'}>Anular</button>`:''}</div>
  <div class="bar clf"><label class="cld"><span>Desde</span><input type="date" data-b="cq.desde" value="${esc(g.desde)}" max="${HOY}"></label><label class="cld"><span>Hasta</span><input type="date" data-b="cq.hasta" value="${esc(g.hasta)}" max="${HOY}"></label>
    <select data-b="cq.prov" aria-label="Proveedor">${opts(S.provs.filter(p=>!p.anon).map(p=>[p.id,p.n]),g.prov,'Todos los proveedores')}</select><select data-b="cq.met" aria-label="Método de pago">${opts(Object.entries(MP),g.met,'Todos los métodos')}</select></div>`;
  const rows=R.map(r=>{const on=g.rsel===r.num,an=r.estado==='ANULADO',pv=PV(r.prov);
    return `<tr class="cqr${on?' sel':''}${an?' cq-an':''}" data-a="cqRsel" data-n="${r.num}">${ckTd(on)}<td>${fh(r.fecha,r.hora)}</td><td class="mono">${r.num}${r.P.length>1?' <span class="ch info">múltiple</span>':''}${an?' <span class="ch m">anulado</span>':''}</td><td>${esc(pv?.n||'—')}</td><td>${r.P.map(x=>`${x.c.num} <span class="hint">${esc(docTxt(x.c))}</span>`).join('<br>')}</td><td>${MP[r.met]}</td><td>${esc(r.ref)||'—'}${fotoMini(r.fp)}</td><td>${esc(r.por)}</td><td class="r">${fm(r.ant)}</td><td class="r"><b>${fm(r.monto)}</b></td><td class="r">${fm(r2(r.ant-r.monto))}</td><td class="ey"><button class="eye" data-a="recOpen" data-n="${r.num}" aria-label="Ver recibo ${r.num}" title="Ver recibo">${EYE}</button></td></tr>`}).join('');
  const VR=R.filter(r=>r.estado!=='ANULADO'),T=r2(VR.reduce((a,r)=>a+r.monto,0)),nA=R.length-VR.length;
  return tb+`<div class="scroll"><table class="tbl lcq"><thead><tr><th class="ck"><span class="vh">Marcar</span></th><th>Fecha hora</th><th>N° recibo</th><th>Razón social</th><th>Compra · documento</th><th>Método</th><th>Comprobante de pago</th><th>Usuario</th><th class="r">Saldo anterior</th><th class="r">Monto</th><th class="r">Saldo</th><th><span class="vh">Ver</span></th></tr></thead>
  <tbody>${rows||'<tr><td colspan="12" class="empty">No hay pagos con estos filtros.</td></tr>'}</tbody>${R.length?`<tfoot><tr><td colspan="9" class="ftl">${VR.length} pago${VR.length===1?'':'s'}${nA?` · ${nA} anulado${nA===1?'':'s'} (no suma${nA===1?'':'n'})`:''}</td><td class="r"><b>${fm(T)}</b></td><td colspan="2"></td></tr></tfoot>`:''}</table></div>`}
A.cqRsel=t=>{const n=t.dataset.n;S.cq.rsel=S.cq.rsel===n?null:n};

/* ---------- detalle del proveedor: transacciones a la izquierda, pagos a la derecha ---------- */
V.cxpProv=()=>{const d=S.cd,pv=PV(d.pid);if(!pv)return '<button class="link" data-a="go" data-v="cxp">← Cuentas por pagar</button><p class="empty">No se encontró el proveedor.</p>';
  const cu=cuentaDe(pv.id),dueno=S.rol==='DUENO';
  const T=cu.C.filter(c=>d.fil==='TODOS'||(d.fil==='CON'?c.saldo>.001:c.saldo<=.001)).sort((a,b)=>a.fecha<b.fecha?-1:a.fecha>b.fecha?1:a.id-b.id),cs=cu.C.find(c=>c.id===d.csel);
  const tl=T.map(c=>{const on=d.csel===c.id,q=proxQ(c),lim=limDe(c),vx=!!q&&q.fecha<HOY,n=c.cuotas?.length||0;
    return `<tr class="cqr${on?' sel':''}${c.saldo<=.001?' cq-ok':''}" data-a="cdSel" data-id="${c.id}">${ckTd(on)}<td>${fh(c.fecha,c.reg?.hora)}</td><td class="${vx?'cq-vx':''}">${lim?fd(lim):'—'}${n>1&&q?` <span class="hint">cuota ${q.n}/${n}</span>`:''}</td><td><b>${c.num}</b> <span class="hint">${esc(docTxt(c))}</span></td><td class="r">${fm(c.total)}</td><td class="r">${fm(c.pagado)}</td><td class="r"><b>${fm(c.saldo)}</b></td></tr>`}).join('');
  const RR=recibos().filter(r=>r.prov==pv.id).sort(ordRec),RV=cs?RR.filter(r=>r.P.some(x=>x.c.id===cs.id)):RR,rs=RR.find(r=>r.num===d.rsel);
  const mDe=r=>cs?r2(r.P.filter(x=>x.c.id===cs.id).reduce((a,x)=>a+x.p.monto,0)):r.monto;
  const tr=RV.map(r=>{const on=d.rsel===r.num,an=r.estado==='ANULADO';
    return `<tr class="cqr${on?' sel':''}${an?' cq-an':''}" data-a="cdRsel" data-n="${r.num}">${ckTd(on)}<td>${fh(r.fecha,r.hora)}</td><td>${esc(r.por)}</td><td>${MP[r.met]}</td><td class="r"><b>${fm(mDe(r))}</b>${cs&&r.P.length>1?`<br><span class="hint">de ${fm(r.monto)}</span>`:''}</td><td>${esc(r.ref)}${fotoMini(r.fp)}</td><td class="mono">${r.num}${r.P.length>1?` <span class="ch info" title="${esc(r.P.map(x=>x.c.num).join(', '))}">múltiple</span>`:''}${an?' <span class="ch m">anulado</span>':''}</td></tr>`}).join('');
  const pagT=r2(RV.filter(r=>r.estado!=='ANULADO').reduce((a,r)=>a+mDe(r),0)),sm=k=>fm(T.reduce((a,c)=>a+c[k],0));
  return `<button class="link no-print" data-a="go" data-v="cxp">← Cuentas por pagar</button>
  <div class="ph" style="margin-top:6px"><div><h1>Cuentas por pagar · Proveedor: ${esc(pv.n)}</h1><p class="sub">Código ${pvCod(pv)} · NIT / CI ${esc(pv.nit)||'—'}${pv.cel?' · cel. '+esc(pv.cel):''} · ${pvCredito(pv)}</p></div><div class="acts"><button class="btn" data-a="ectaOpen" data-id="${pv.id}">Estado de cuenta</button><button class="btn" data-a="provOpen" data-id="${pv.id}">Datos del proveedor</button></div></div>
  <div class="cq-res"><span>Saldo <b>Bs ${fm(cu.deuda)}</b></span><span class="${cu.venc>.001?'cq-vx':''}">Vencido <b>Bs ${fm(cu.venc)}</b></span><span>Próximo vencimiento <b>${cu.prox?fd(cu.prox):'—'}</b></span><span>Compras con saldo <b>${cu.nSal}</b></span></div>
  <div class="cq-2">
    <section class="cq-pn" aria-label="Detalle de transacciones"><h2>Detalle de transacciones</h2>
      <div class="tbar"><button class="btn sm" data-a="go" data-v="compraVer" data-cid="${cs?.id||''}"${cs?'':' disabled'}>Ver</button><span class="grow"></span><span class="cqseg">${seg('cqSet','cd.fil',[['TODOS','Todos'],['CON','Con saldo'],['PAG','Pagados']],d.fil)}</span></div>
      <div class="scroll"><table class="tbl lcq"><thead><tr><th class="ck"><span class="vh">Marcar</span></th><th>Fecha hora</th><th>Fecha límite</th><th>Comprobante</th><th class="r">Total</th><th class="r">Pago</th><th class="r">Saldo</th></tr></thead>
      <tbody>${tl||'<tr><td colspan="7" class="empty">No hay compras a crédito aquí.</td></tr>'}</tbody>${T.length?`<tfoot><tr><td colspan="4" class="ftl">${T.length} compra${T.length===1?'':'s'}</td><td class="r">${sm('total')}</td><td class="r">${sm('pagado')}</td><td class="r"><b>${sm('saldo')}</b></td></tr></tfoot>`:''}</table></div></section>
    <section class="cq-pn" aria-label="Detalle de pagos"><h2>Detalle de pagos${cs?` <span class="hint">· solo ${cs.num}</span> <button class="lnk" data-a="cdTodos">ver todos</button>`:''}</h2>
      <div class="tbar"><button class="btn sm pri" data-a="pagarOpen" data-id="${cs?.id||''}"${cs&&cs.saldo>.001?'':` disabled title="${cs?'Esta compra ya está pagada':'Marca a la izquierda una compra con saldo'}"`}>Agregar</button><button class="btn sm" data-a="recOpen" data-n="${rs?.num||''}"${rs?'':' disabled'}>Ver</button>${dueno?`<button class="btn sm" data-a="recAnular" data-n="${rs?.num||''}"${rs&&rs.estado==='VIGENTE'?'':' disabled'}>Anular</button>`:''}<button class="btn sm" data-a="pgProvOpen" data-id="${pv.id}"${cu.deuda>.001?'':' disabled'}>Pago múltiple</button></div>
      <div class="scroll"><table class="tbl lcq"><thead><tr><th class="ck"><span class="vh">Marcar</span></th><th>Fecha hora</th><th>Usuario</th><th>Método</th><th class="r">Pago</th><th>Comprobante de pago</th><th>N° recibo</th></tr></thead>
      <tbody>${tr||`<tr><td colspan="7" class="empty">${cs?'Esta compra no tiene pagos.':'Sin pagos.'}</td></tr>`}</tbody>${RV.length?`<tfoot><tr><td colspan="4" class="ftl">${RV.filter(r=>r.estado!=='ANULADO').length} pago(s)</td><td class="r"><b>${fm(pagT)}</b></td><td colspan="2"></td></tr></tfoot>`:''}</table></div></section>
  </div>`};
A.cdSel=t=>{const id=+t.dataset.id;S.cd.csel=S.cd.csel===id?null:id;S.cd.rsel=null};
A.cdRsel=t=>{const n=t.dataset.n;S.cd.rsel=S.cd.rsel===n?null:n};
A.cdTodos=()=>{S.cd.csel=null};

/* ---------- agregar pago (una compra): el formulario de SIESAM, más el comprobante; al guardar se ve el recibo ---------- */
const cqRow=(l,ctl,o={})=>`<div class="cq-fr${o.err?' bad':''}"><span>${l}${o.req?' <i class="cq-rq" aria-hidden="true">*</i>':''}</span><div>${ctl}${o.err?`<span class="cq-err" role="alert">${esc(o.err)}</span>`:''}${o.hint?`<span class="hint">${o.hint}</span>`:''}</div></div>`;
M.pagar=m=>{const i=S.modals.indexOf(m),c=S.compras.find(x=>x.id===m.cid),d=m.d,b=k=>`modals.${i}.d.${k}`,q=c.cuotas.find(x=>String(x.n)===d.cuota),pend=c.cuotas.filter(x=>x.estado==='PENDIENTE');
  return{title:'Agregar pago · '+c.num,cls:'sm',body:`<p class="hint" style="margin-bottom:10px">${esc(PV(c.prov)?.n)} · ${esc(docTxt(c))} · del ${fd(c.fecha)}</p><div class="cq-form">
    ${cqRow('Fecha de emisión',`<input type="date" data-b="${b('fecha')}" value="${esc(d.fecha)}" max="${HOY}">`)}
    ${cqRow('Número de recibo',`<input class="cq-ro" value="R-${pad(S.seq.pago+1)}" readonly aria-label="Número de recibo, automático">`)}
    ${pend.length?cqRow('Cuota',`<select data-b="${b('cuota')}" data-on="cuota">${opts(pend.map(x=>[x.n,'Cuota '+x.n+' · vence '+fd(x.fecha)+' · saldo '+fm(x.saldo)]),d.cuota)}</select>`):''}
    ${cqRow('Método de pago',`<select data-b="${b('met')}">${opts(Object.entries(MP),d.met)}</select>`)}
    ${cqRow('Comprobante de pago',`<input data-b="${b('ref')}" value="${esc(d.ref||'')}" placeholder="N° de cheque, transferencia o QR">`,{hint:'Opcional'})}
    ${cqRow('Foto del comprobante',fotoIn(b('foto'),d.foto),{hint:'Opcional · la foto de la transferencia, del QR o del cheque'})}
    ${cqRow('Monto',`<input id="pg-m" class="num" inputmode="decimal" data-b="${b('monto')}" value="${esc(d.monto)}">`,{req:1,err:m.err})}
    ${cqRow('Saldo',`<input class="cq-ro num" value="Bs ${fm(q?q.saldo:c.saldo)}" readonly aria-label="Saldo">`,{hint:q&&pend.length>1?'De esta cuota · toda la compra debe Bs '+fm(c.saldo):''})}</div>`,
  foot:'<button class="btn" data-a="close">Cerrar</button><button class="btn pri" data-a="pagarSave">Guardar</button>'}};
{const f0=A.pagarSave;A.pagarSave=()=>{const m=S.modals[S.modals.length-1],n0=S.pagos.length;
  if(!m.d.fecha||m.d.fecha>HOY){m.err='Revisa la fecha de emisión: no puede ser de un día que todavía no llega.';return}
  f0();if(S.pagos.length===n0)return;const p=S.pagos[S.pagos.length-1];if(m.d.ref?.trim())p.ref=m.d.ref.trim();if(m.d.foto)p.foto=m.d.foto;
  S.modals.push({type:'pdf',k:'rec',n:p.num})}}

/* ---------- pago múltiple: un solo monto que se reparte solo, primero lo que vence antes ---------- */
function reparto(pid,monto){const I=[];
  credDe(pid).filter(c=>c.saldo>.001).forEach(c=>{const P_=c.cuotas.filter(q=>q.estado==='PENDIENTE'&&q.saldo>.001);if(P_.length)P_.forEach(q=>I.push({c,q,f:q.fecha,s:q.saldo}));else I.push({c,q:null,f:c.fecha,s:c.saldo})});
  I.sort((a,b)=>a.f<b.f?-1:a.f>b.f?1:a.c.fecha<b.c.fecha?-1:a.c.fecha>b.c.fecha?1:a.c.id-b.c.id||(a.q?.n||0)-(b.q?.n||0));
  let r=r2(Math.max(0,monto));I.forEach(x=>{x.p=r2(Math.min(r,x.s));r=r2(r-x.p);x.queda=r2(x.s-x.p)});
  return{I,deuda:r2(I.reduce((a,x)=>a+x.s,0)),venc:r2(I.filter(x=>x.f<HOY).reduce((a,x)=>a+x.s,0)),resto:r}}
A.pgProvOpen=t=>{const pid=+t.dataset.id;if(!pid)return;if(reparto(pid,0).deuda<=.001){toast('No se le debe nada a '+PV(pid).n+'.');return}
  S.modals.push({type:'pgprov',pid,monto:'',met:'EFECTIVO',fecha:HOY,ref:'',err:''});S.focus='#pp-m'};
A.pgMonto=t=>{const m=S.modals[S.modals.length-1];m.monto=inpm(+t.dataset.v);m.err=''};
M.pgprov=m=>{const i=S.modals.indexOf(m),pv=PV(m.pid),v=r2(num(m.monto)),R=reparto(m.pid,v),b=k=>`modals.${i}.${k}`,pag=r2(v-R.resto),nC=new Set(R.I.map(x=>x.c.id)).size;
  const rows=R.I.map(x=>`<tr class="${x.p>0?'':'cq-0'}"><td><b>${x.c.num}</b></td><td>${esc(docTxt(x.c))}</td><td>${x.q?x.q.n+(x.c.cuotas.length>1?'/'+x.c.cuotas.length:''):'—'}</td><td class="${x.f<HOY?'cq-vx':''}">${fd(x.f)}</td><td class="r">${fm(x.s)}</td><td class="r">${x.p>0?'<b>'+fm(x.p)+'</b>':'—'}</td><td class="r">${x.p>0&&x.queda<=.001?'<span class="ch up">pagada</span>':fm(x.queda)}</td></tr>`).join('');
  const quick=[R.venc>.001&&Math.abs(R.venc-R.deuda)>.001?`<button class="btn sm" data-a="pgMonto" data-v="${R.venc}">Lo vencido · Bs ${fm(R.venc)}</button>`:'',`<button class="btn sm" data-a="pgMonto" data-v="${R.deuda}">Todo · Bs ${fm(R.deuda)}</button>`].join('');
  return{title:'Pago múltiple · '+pv.n,body:`<p style="margin-bottom:12px">Un solo pago para varias compras de <b>${esc(pv.n)}</b>. Escribe el monto y se reparte solo: primero lo que vence antes. Abajo ves cómo queda cada compra antes de guardar.</p>
  <div class="cq-form">${cqRow('Fecha de emisión',`<input type="date" data-b="${b('fecha')}" value="${esc(m.fecha)}" max="${HOY}">`)}${cqRow('Número de recibo',`<input class="cq-ro" value="R-${pad(S.seq.pago+1)}" readonly aria-label="Número de recibo, automático">`)}${cqRow('Método de pago',`<select data-b="${b('met')}">${opts(Object.entries(MP),m.met)}</select>`)}${cqRow('Comprobante de pago',`<input data-b="${b('ref')}" value="${esc(m.ref)}" placeholder="N° de cheque, transferencia o QR">`,{hint:'Opcional'})}${cqRow('Foto del comprobante',fotoIn(b('foto'),m.foto),{hint:'Opcional'})}${cqRow('Monto',`<input id="pp-m" class="num" inputmode="decimal" data-b="${b('monto')}" value="${esc(m.monto)}" placeholder="0,00"><span class="cq-quick">${quick}</span>`,{req:1,err:m.err||(v>R.deuda+.001?'Es más de lo que se debe (Bs '+fm(R.deuda)+').':'')})}${cqRow('Saldo',`<input class="cq-ro num" value="Bs ${fm(R.deuda)}" readonly aria-label="Saldo total">`,{hint:`${nC} compra${nC===1?'':'s'} con saldo${R.venc>.001?' · vencido Bs '+fm(R.venc):''}`})}</div>
  <h3 class="cq-h3">Así se reparte</h3>
  <div class="scroll"><table class="tbl"><thead><tr><th>N° compra</th><th>Documento</th><th>Cuota</th><th>Vence</th><th class="r">Saldo anterior</th><th class="r">A cuenta</th><th class="r">Saldo actual</th></tr></thead><tbody>${rows}</tbody>
  <tfoot><tr><td colspan="4">Total</td><td class="r">${fm(R.deuda)}</td><td class="r"><b>${fm(pag)}</b></td><td class="r">${fm(r2(R.deuda-pag))}</td></tr></tfoot></table></div>`,
  foot:`<button class="btn" data-a="close">Cerrar</button><button class="btn pri" data-a="pgProvDo">${pag>0?'Guardar pago de Bs '+fm(pag):'Guardar'}</button>`}};
A.pgProvDo=()=>{const m=S.modals[S.modals.length-1],v=r2(num(m.monto)),R=reparto(m.pid,v),ref=m.ref.trim();
  if(v<=0){m.err='Escribe el monto.';S.focus='#pp-m';return}if(v>R.deuda+.001){m.err='Es más de lo que se debe (Bs '+fm(R.deuda)+').';return}
  if(!m.fecha||m.fecha>HOY){m.err='Revisa la fecha de emisión.';return}
  const first=S.seq.pago+1,rn='R-'+pad(first);
  R.I.filter(x=>x.p>0).forEach(x=>{const p=pagar(x.c,x.p,m.met,x.q?x.q.n:null,m.fecha,(x.q?'Cuota '+x.q.n:'Pago')+' · pago múltiple');p.num=rn;p.mult=1;if(ref)p.ref=ref;if(m.foto)p.foto=m.foto});
  S.seq.pago=first;S.modals.pop();S.modals.push({type:'pdf',k:'rec',n:rn});
  toast(`Pago ${rn} guardado: Bs ${fm(v)} a ${PV(m.pid).n}.`)};

/* ---------- anular un recibo (solo el dueño): las compras vuelven a deber ese monto ---------- */
A.recAnular=t=>{const n=t.dataset.n;if(S.rol!=='DUENO'||!n)return;S.modals.push({type:'recan',n,mot:'',err:''});S.focus='#ra-m'};
M.recan=m=>{const i=S.modals.indexOf(m),P_=S.pagos.filter(p=>p.num===m.n&&p.estado==='VIGENTE'),tot=r2(P_.reduce((a,p)=>a+p.monto,0)),cs=[...new Set(P_.map(p=>S.compras.find(c=>c.id===p.compra)?.num))];
  return{title:'Anular recibo '+m.n,cls:'sm',body:`<p style="margin-bottom:10px">Se anula el pago de <b>Bs ${fm(tot)}</b>. ${cs.length>1?'Las compras '+cs.join(', ')+' vuelven':'La compra '+cs[0]+' vuelve'} a deber ese monto. El recibo queda en la lista marcado como anulado.</p>${F('¿Por qué se anula?',`<input id="ra-m" data-b="modals.${i}.mot" value="${esc(m.mot)}" placeholder="Ej. el cheque fue rechazado">`,{req:1,err:m.err})}`,
  foot:'<button class="btn" data-a="close">Volver</button><button class="btn danger" data-a="recAnularDo">Anular recibo</button>'}};
A.recAnularDo=()=>{const m=S.modals[S.modals.length-1];if(m.mot.trim().length<5){m.err='Escribe el motivo (al menos 5 letras).';return}
  S.pagos.filter(p=>p.num===m.n&&p.estado==='VIGENTE').forEach(p=>{A.pagoAnular({dataset:{id:String(p.id)}});p.anMot=m.mot.trim()});
  S.modals.pop();S.cd.rsel=null;S.cq.rsel=null;toast(`Recibo ${m.n} anulado: las compras vuelven a deber ese monto.`)};

/* ---------- documentos como los PDF de SIESAM (vistos el 8-dic: recibo de pago, KX. PROVE., informe general e histórico, compra):
   hoja blanca con letra de imprenta y tablas con líneas, sobre el fondo gris de un visor de PDF con acercar/alejar,
   WhatsApp (591 + número), Imprimir y Descargar PDF (abre la ventana de impresión: «Guardar como PDF»). ---------- */
const EMP={n:'MUNDO RIEGO',dir:'Av. Ejemplo #123',nit:'1000000019',cel:'70000000',ciu:'COCHABAMBA - Cochabamba Bolivia'}; // datos de ejemplo: en el ERP real salen de la configuración de la empresa
A.recOpen=t=>{const n=t.dataset.n;if(n)S.modals.push({type:'pdf',k:'rec',n})};
A.ectaOpen=t=>{const pid=+t.dataset.id;if(pid)S.modals.push({type:'pdf',k:'ecta',pid,fil:'CON',det:false})};
A.infgOpen=()=>{S.modals.push({type:'pdf',k:'infg',det:false})};
A.cmpPdf=t=>{const cid=+t.dataset.id;if(cid)S.modals.push({type:'pdf',k:'cmp',cid})};
const docDe=m=>({rec:docRec,ecta:docEcta,infg:docInfg,cmp:docCmp,cv:docCv,venta:docVenta,cot:docCot,dev:docDev,cobro:docCobro,cliente:docCliente,deudores:docDeudores})[m.k](m);
const ZS=[.5,.6,.75,.9,1,1.1,1.25,1.5];
const zDe=m=>m.z||(innerWidth<900?Math.max(.38,Math.floor((innerWidth-40)/880*100)/100):1);
const IC={wa:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 11 21 3l-7 18-3-7z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>',
  pr:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 9V3h10v6M7 17H4v-8h16v8h-3M7 14h10v7H7z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>',
  dl:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v12m-5-5 5 5 5-5M4 20h16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>'};
M.pdf=m=>{const i=S.modals.indexOf(m),D=docDe(m),cel=m.cel!=null?m.cel:(D.cel||''),ok=celD(cel).length>=7,z=zDe(m);
  const bar=`<div class="pv-bar no-print"><span class="pv-z"><button class="pv-ib" data-a="docZoom" data-v="-1" aria-label="Alejar"${z<=ZS[0]?' disabled':''}>−</button><span>${Math.round(z*100)} %</span><button class="pv-ib" data-a="docZoom" data-v="1" aria-label="Acercar"${z>=ZS[ZS.length-1]?' disabled':''}>+</button></span>${D.opts||''}<span class="grow"></span>
  ${D.wa?`<span class="pv-wa"><span>591</span><input inputmode="tel" data-b="modals.${i}.cel" value="${esc(cel)}" placeholder="WhatsApp: 7xxxxxxx" aria-label="Número de WhatsApp"></span><button class="pv-ib" data-a="docWa" title="Enviar por WhatsApp" aria-label="Enviar por WhatsApp"${ok?'':' disabled'}>${IC.wa}</button>`:''}<button class="pv-ib" data-a="docPrint" title="Imprimir" aria-label="Imprimir">${IC.pr}</button><button class="pv-ib" data-a="docPdf" title="Descargar PDF" aria-label="Descargar PDF">${IC.dl}</button></div>`;
  return{title:D.title,cls:'lg cq-pvdlg',body:`${bar}${D.pre||''}<div class="pv-area"><div class="pv-page" style="zoom:${z}">${D.html}</div></div>`,foot:'<button class="btn" data-a="docPdf">Descargar PDF</button><button class="btn" data-a="close">Cerrar</button>'}};
A.docZoom=t=>{const m=S.modals[S.modals.length-1],z=zDe(m);m.z=+t.dataset.v>0?ZS.find(x=>x>z+.001)||ZS[ZS.length-1]:[...ZS].reverse().find(x=>x<z-.001)||ZS[0]};
A.docWa=()=>{const m=S.modals[S.modals.length-1],D=docDe(m),cel=celD(m.cel!=null?m.cel:D.cel);if(cel.length<7)return;
  window.open('https://wa.me/591'+cel+'?text='+encodeURIComponent(docTexto(D.txt)),'_blank','noopener');toast('Se abrió WhatsApp con el mensaje: revísalo y envíalo.')};
// WhatsApp manual conserva los datos destinados al cliente o proveedor, sin copiar campos internos de la hoja.
function docTexto(txt){
  const f=docFormato();
  if(f==='siesam')return txt;
  const [titulo,...lineas]=txt.split('\n'),nombre=titulo.replace(/ · Mundo Riego$/i,'').replaceAll('*','');
  if(f==='factura')return ['*MUNDO RIEGO*',nombre.toUpperCase(),'',...lineas].join('\n');
  if(f==='claude')return ['*'+nombre+'*',...lineas,'','_Mundo Riego_'].join('\n');
  return ['*'+nombre+'* · Mundo Riego','',...lineas].join('\n');
}
// Imprimir y Guardar como PDF usan la misma hoja visible, con el formato y los filtros elegidos.
const imprimir=nom=>{const t0=document.title;if(nom)document.title=nom;document.body.classList.add('cq-pr');window.print();document.body.classList.remove('cq-pr');document.title=t0};
A.docPrint=()=>imprimir();
A.docPdf=()=>{const D=docDe(S.modals[S.modals.length-1]);toast('En la ventana que se abre, en «Destino» elige «Guardar como PDF».');setTimeout(()=>imprimir(D.title),120)};

/* monto en letras, como SIESAM («Son: Cuatro Mil Cuatrocientos Ochenta 00/100 Bs.») */
function enLetras(n){
  const U=['','uno','dos','tres','cuatro','cinco','seis','siete','ocho','nueve','diez','once','doce','trece','catorce','quince','dieciséis','diecisiete','dieciocho','diecinueve','veinte','veintiuno','veintidós','veintitrés','veinticuatro','veinticinco','veintiséis','veintisiete','veintiocho','veintinueve'];
  const D=['','','','treinta','cuarenta','cincuenta','sesenta','setenta','ochenta','noventa'],C=['','ciento','doscientos','trescientos','cuatrocientos','quinientos','seiscientos','setecientos','ochocientos','novecientos'];
  const c3=x=>{if(x===100)return 'cien';const r=x%100;return [C[Math.floor(x/100)],r<30?U[r]:D[Math.floor(r/10)]+(r%10?' y '+U[r%10]:'')].filter(Boolean).join(' ')};
  const ap=s=>s.replace(/veintiuno$/,'veintiún').replace(/uno$/,'un');
  const a=Math.abs(+n||0),e=Math.floor(a+1e-9),cs=Math.round((a-e)*100),mi=Math.floor(e/1e6),k=Math.floor(e/1e3)%1e3,u=e%1e3;
  const t=[mi?(mi===1?'un millón':ap(c3(mi))+' millones'):'',k?(k===1?'mil':ap(c3(k))+' mil'):'',u?c3(u):''].filter(Boolean).join(' ')||'cero';
  return t[0].toUpperCase()+t.slice(1)+' '+String(cs).padStart(2,'0')+'/100 Bolivianos'}
const letrasBs=v=>enLetras(v).replace(/ Bolivianos$/,'').split(' ').map(w=>w==='y'||/^\d/.test(w)?w:w[0].toUpperCase()+w.slice(1)).join(' ')+' Bs.';

/* piezas comunes: cabecera con logo y datos de la empresa a la izquierda, datos del documento a la derecha */
const pdfHd=(sub,der)=>`<header class="pd-hd"><div class="pd-logo">${LOGO}</div><div class="pd-emp"><b class="pd-en">${EMP.n}</b>${sub?`<b>${sub}</b>`:''}<span><b>Dirección:</b> ${EMP.dir}</span><span><b>NIT:</b> ${EMP.nit}</span><span><b>Celular:</b> ${EMP.cel}</span><b>${EMP.ciu}</b></div><div class="pd-der">${der}</div></header>`;
const docN=c=>c.nc||(c.sinNum?'s/n':c.faltaDoc?'pendiente':'');
const nVenta=c=>c.tc==='FACTURA'?'':(c.tc==='NOTA_VENTA'?'':TC[c.tc]+' ')+docN(c);
const nFact=c=>c.tc==='FACTURA'?docN(c):'';
const ultQ=c=>(c.cuotas||[]).map(x=>x.fecha).sort().pop();
const sumF=(C,f)=>fm(C.reduce((a,c)=>a+(+f(c)||0),0));
const subDe=c=>c.sub!=null?c.sub:r2(c.total+(+c.desc||0));
/* «histórico»: debajo de cada compra, sus pagos con fecha, recibo, usuario, método, comprobante y saldos (como el Inf. histórico de SIESAM) */
const pagosCompra=c=>S.pagos.filter(p=>p.compra===c.id&&p.estado==='VIGENTE').sort(ordRec);
const pgBloque=(c,ncol)=>{const P_=pagosCompra(c);if(!P_.length)return '';
  return `<tr class="pd-sh"><td class="pd-lb" rowspan="${P_.length+1}" colspan="${ncol-8}">${esc(TC[c.tc].toUpperCase())} - ${esc(docN(c)||c.num)}</td><th>FECHA</th><th>RECIBO</th><th>USUARIO/CAJERO</th><th>M. PAGO</th><th>CBTE.</th><th>SALDO ANT.</th><th>PAGADO</th><th>SALDO ACT.</th></tr>${P_.map(p=>`<tr class="pd-pg"><td>${fd(p.fecha)}${p.hora?' '+p.hora:''}</td><td>${p.num}</td><td>${esc(p.por||'—')}</td><td>${MP[p.met].toUpperCase()}</td><td>${esc(p.ref||'')}</td><td class="n">${fm(antDe(p))}</td><td class="n">${fm(p.monto)}</td><td class="n">${fm(r2(antDe(p)-p.monto))}</td></tr>`).join('')}`};
const conPagos=(i,m,l)=>`<label class="chk pv-chk"><input type="checkbox" data-b="modals.${i}.det" ${m.det?'checked':''}> ${l}</label>`;

/* recibo de pago: N°, método, fechas y usuario; proveedor; una fila por compra (saldo anterior · a cuenta · saldo actual); datos del pago; «Son:» */
function docRec(m){const P_=S.pagos.filter(p=>p.num===m.n);if(!P_.length)return{title:'Recibo',html:'<p class="empty">No se encontró el recibo.</p>'};
  const p0=P_[0],pv=PV(S.compras.find(c=>c.id===p0.compra)?.prov),an=P_.every(p=>p.estado==='ANULADO'),tot=r2(P_.reduce((a,p)=>a+p.monto,0)),met=MP[p0.met].toUpperCase();
  const L=[];P_.forEach(p=>{let x=L.find(y=>y.c.id===p.compra);if(!x)L.push(x={c:S.compras.find(c=>c.id===p.compra),a:antDe(p),v:0,q:[]});x.v=r2(x.v+p.monto);if(p.cuota)x.q.push(p.cuota)});L.forEach(x=>x.s=r2(x.a-x.v));
  const html=()=>`<article class="pdf" aria-label="Recibo de pago ${m.n}">${an?'<div class="pd-stamp" aria-hidden="true">ANULADO</div>':''}
  ${pdfHd('',`<b class="pd-t">RECIBO DE PAGO</b><span><b>N°:</b> ${m.n}</span><span><b>Método de pago:</b> ${met}</span><span><b>Fecha:</b> ${fd(p0.fecha)}${p0.hora?' '+p0.hora:''}</span><span><b>Fecha de emisión/pago:</b> ${fd(p0.fecha)}</span><span><b>Usuario/Cajero:</b> ${esc(p0.por||'—')}</span>`)}
  <p class="pd-pv"><b>Proveedor:</b> ${pvCod(pv)} - ${esc(pv?.n||'—')}${pv?.nit?` &nbsp; <b>NIT/CI:</b> ${esc(pv.nit)}`:''}</p>
  <table class="pd-tb pd-c"><thead><tr><th>Nº COMPRA</th><th>DOCUMENTO</th><th>CUOTA</th><th>SALDO ANTERIOR</th><th>A CUENTA</th><th>SALDO ACTUAL</th></tr></thead>
  <tbody>${L.map(x=>`<tr><td>${x.c.num}</td><td>${esc(docTxt(x.c))}</td><td>${x.q.join(', ')||'—'}</td><td>${fm(x.a)}</td><td>${fm(x.v)}</td><td>${fm(x.s)}</td></tr>`).join('')}</tbody>
  ${L.length>1?`<tfoot><tr><td colspan="4" class="l">TOTAL</td><td>${fm(tot)}</td><td></td></tr></tfoot>`:''}</table>
  <div class="pd-dat"><b class="pd-dk">${p0.met==='EFECTIVO'?'DATOS DEL PAGO':'DATOS DE '+met}</b><span><b>Comprobante:</b> ${esc(p0.ref)||'—'}</span><span><b>Fecha emisión:</b> ${fd(p0.fecha)}</span>${L.length>1?'<span><b>Pago múltiple</b></span>':''}</div>
  <p class="pd-son"><b>Son:</b> ${esc(letrasBs(tot))}</p>
  ${an?`<p class="pd-an"><b>ANULADO</b>${p0.anEn?' el '+fd(p0.anEn):''}${p0.anPor?' por '+esc(p0.anPor):''}${p0.anMot?'. Motivo: '+esc(p0.anMot):''}</p>`:''}
  <div class="pd-firmas"><span>Entregué conforme</span><span>Recibí conforme</span></div></article>`;
  const txt=[`*Recibo de pago ${m.n}* · Mundo Riego`,`Proveedor: ${pv?.n||''}`,`Fecha: ${fd(p0.fecha)} · ${MP[p0.met]}${p0.ref?' · comprobante '+p0.ref:''}`,'',...L.map(x=>`• ${x.c.num} (${docTxt(x.c)}): saldo anterior Bs ${fm(x.a)} · a cuenta Bs ${fm(x.v)} · saldo actual Bs ${fm(x.s)}`),'',`*Total pagado: Bs ${fm(tot)}*`,`Son: ${letrasBs(tot)}`].join('\n');
  return{title:'Recibo de pago '+m.n,...docPresentar(()=>docPagoProveedor(p0,pv,L,tot,an),'',html),txt,wa:!an,cel:pv?.cel||''}}

/* estado de cuenta (KX. PROVE. de SIESAM): fecha · N° compra · N. venta · factura · vencim. · días cred. · imp. ori. · deber · haber · saldo; con pagos = histórico */
function docEcta(m){const i=S.modals.indexOf(m),pv=PV(m.pid);if(!pv)return{title:'Estado de cuenta',html:'<p class="empty">No se encontró el proveedor.</p>'};
  const cu=cuentaDe(pv.id),C=cu.C.filter(c=>m.fil==='TODAS'||c.saldo>.001).sort((a,b)=>a.fecha<b.fecha?-1:a.fecha>b.fecha?1:a.id-b.id);
  const fila=c=>{const lim=limDe(c),u=ultQ(c),q=proxQ(c),vx=!!q&&q.fecha<HOY;return `<tr><td>${fd(c.fecha)}</td><td>${c.num}</td><td>${esc(nVenta(c))}</td><td>${esc(nFact(c))}</td><td${vx?' class="pd-vx"':''}>${lim?fd(lim):''}</td><td>${u?diasEntre(c.fecha,u):''}</td><td class="n">${fm(c.total)}</td><td class="n">${fm(c.total)}</td><td class="n">${fm(c.pagado)}</td><td class="n">${fm(c.saldo)}</td></tr>${m.det?pgBloque(c,10):''}`};
  const html=()=>`<article class="pdf" aria-label="Estado de cuenta de ${esc(pv.n)}">
  ${pdfHd('CUENTAS POR PAGAR',`<b class="pd-t">ESTADO DE CUENTA</b><span><b>AL:</b> ${fd(HOY)} ${ahora()}</span><span><b>Razón social:</b> ${esc(pv.n)}</span><span><b>Código:</b> ${pvCod(pv)} &nbsp; <b>NIT/CI:</b> ${esc(pv.nit)||'0'}</span><span><b>Crédito:</b> ${pvCredito(pv)}</span>`)}
  <table class="pd-tb"><thead><tr><th>FECHA</th><th>Nº COMPRA</th><th>N. VENTA</th><th>FACTURA</th><th>VENCIM.</th><th>DÍAS CRED.</th><th>IMP. ORI.</th><th>DEBER</th><th>HABER</th><th>SALDO</th></tr></thead>
  <tbody>${C.map(fila).join('')||`<tr><td colspan="10">${m.fil==='TODAS'?'Sin compras a crédito.':'No se le debe nada.'}</td></tr>`}</tbody>
  <tfoot><tr><td colspan="6" class="l">TOTALES</td><td class="n">${sumF(C,c=>c.total)}</td><td class="n">${sumF(C,c=>c.total)}</td><td class="n">${sumF(C,c=>c.pagado)}</td><td class="n">${sumF(C,c=>c.saldo)}</td></tr></tfoot></table>
  ${cu.venc>.001?`<p class="pd-nota"><b>Vencido al ${fd(HOY)}:</b> ${fm(cu.venc)} Bs.</p>`:''}</article>`;
  const Q=C.filter(c=>c.saldo>.001);
  const txt=[`*Estado de cuenta* · Mundo Riego`,`Proveedor: ${pv.n}${pv.nit?' (NIT/CI '+pv.nit+')':''}`,`Al ${fd(HOY)}`,'',...(Q.length?Q.map(c=>`• ${c.num} · ${docTxt(c)} · del ${fd(c.fecha)} · vence ${fd(limDe(c))} · importe Bs ${fm(c.total)} · pagado Bs ${fm(c.pagado)} · saldo Bs ${fm(c.saldo)}`):['No tenemos saldo pendiente.']),'',`*Saldo: Bs ${fm(cu.deuda)}*${cu.venc>.001?` (vencido Bs ${fm(cu.venc)})`:''}`,'¿Nos confirman si coincide con sus registros? Gracias.'].join('\n');
  const opts_=`<span class="cqseg">${seg('cqSet',`modals.${i}.fil`,[['CON','Con saldo'],['TODAS','Todas']],m.fil)}</span>${conPagos(i,m,'Con pagos')}`;
  return{title:'Estado de cuenta · '+pv.n,txt,wa:1,cel:pv.cel||'',...docPresentar(()=>docDeudaProveedor(m,[{p:pv,C,venc:cu.venc}],C),opts_,html)}}

/* informe general (y, con pagos, el histórico) de SIESAM: compras con saldo agrupadas por proveedor, con su total en la fila del proveedor */
function docInfg(m){const i=S.modals.indexOf(m),G=S.provs.filter(p=>!p.anon).map(p=>({p,...cuentaDe(p.id)})).filter(g=>g.deuda>.001).sort((a,b)=>a.p.n.localeCompare(b.p.n));
  const grupos=G.map(g=>({p:g.p,C:g.C.filter(c=>c.saldo>.001).sort((a,b)=>a.fecha<b.fecha?-1:1)}));
  const all=grupos.flatMap(g=>g.C),nums=C=>[sumF(C,subDe),sumF(C,c=>c.desc),sumF(C,c=>c.total),sumF(C,c=>c.total),sumF(C,c=>c.pagado),sumF(C,c=>c.saldo)].map(v=>`<td class="n">${v}</td>`).join('');
  const body=()=>grupos.map(g=>{const C=g.C;
    return `<tr class="pd-gp"><td colspan="5" class="l">${pvCod(g.p)} - ${esc(g.p.n)}</td>${nums(C)}</tr>${C.map(c=>{const lim=limDe(c),q=proxQ(c),vx=!!q&&q.fecha<HOY;return `<tr><td class="pd-in">${fd(c.fecha)}</td><td>${c.num}</td><td${vx?' class="pd-vx"':''}>${lim?fd(lim):''}</td><td>${esc(nVenta(c))}</td><td>${esc(nFact(c))}</td><td class="n">${fm(subDe(c))}</td><td class="n">${fm(c.desc||0)}</td><td class="n">${fm(c.total)}</td><td class="n">${fm(c.total)}</td><td class="n">${fm(c.pagado)}</td><td class="n">${fm(c.saldo)}</td></tr>${m.det?pgBloque(c,11):''}`}).join('')}`}).join('');
  const nom=m.det?'INFORME HISTÓRICO':'INFORME GENERAL';
  const html=()=>`<article class="pdf" aria-label="${nom} de cuentas por pagar">
  ${pdfHd('CUENTAS POR PAGAR',`<b class="pd-t">CUENTAS POR PAGAR</b><span>${nom}</span><span><b>AL:</b> ${fd(HOY)} ${ahora()}</span><span><b>Proveedores:</b> ${G.length}</span>`)}
  <table class="pd-tb pd-sm"><thead><tr><th>FECHA</th><th>Nº COMPRA</th><th>VENC.</th><th>N. VENTA</th><th>FACTURA</th><th>TOTAL</th><th>DESC.</th><th>IMP. ORI.</th><th>DEBER</th><th>HABER</th><th>SALDO</th></tr></thead>
  <tbody>${body()||'<tr><td colspan="11">No se debe nada.</td></tr>'}</tbody><tfoot><tr><td colspan="5" class="l">TOTALES</td>${nums(all)}</tr></tfoot></table></article>`;
  return{title:(m.det?'Informe histórico':'Informe general')+' · cuentas por pagar',
    ...docPresentar(()=>docDeudaProveedor(m,grupos,all,nom),conPagos(i,m,'Con pagos (histórico)'),html)}}

/* compra (el «Ver» de SIESAM): cabecera con documento, método, fechas y usuario; productos con cantidad, unidad, factor, marca, lote y costo; totales a la derecha */
function docCmp(m){const c=S.compras.find(x=>x.id===m.cid);if(!c)return{title:'Compra',html:'<p class="empty">No se encontró la compra.</p>'};
  const pv=PV(c.prov),an=c.estado==='ANULADA',doc=TC[c.tc].toUpperCase(),gx=r2(c.gastos.reduce((a,g)=>a+num(g.monto),0));
  const fil=()=>c.lines.map(l=>{const p=P(l.pid),pr=uniLine(p,l.pres),mk=S.marcas.find(x=>x.id==p.marca)?.n||'';
    return `<tr><td class="n">${fq(l.q)}</td><td>${esc(pr?pr.n:uab(p.uni))}</td><td class="n">${fq(pr?pr.factor:1)}</td><td>${esc(mk)}</td><td class="l">${esc(p.cod)} - ${esc(p.n)}</td><td>${esc(l.lote||'')}</td><td>${l.venc?fd(l.venc):'-'}</td><td class="n">${fm(l.costo)}</td><td class="n">${l.desc?(l.dm==='PCT'?fq(l.desc)+' %':fm(l.desc)):fm(0)}</td><td class="n">${fm(l.sub!=null?l.sub:r2(num(l.q)*num(l.costo)))}</td></tr>`}).join('');
  const T=[['SUBTOTAL',subDe(c)],['DESCUENTO',c.desc||0],['TOTAL',c.total],...(c.tc==='FACTURA'?[['CRÉDITO FISCAL IVA 13 %',ivaDe(c.total).cf],['COSTO SIN IVA',ivaDe(c.total).neto]]:[]),['TOTAL PAGADO',c.pagado],[c.cond==='CREDITO'?'CRÉDITO (SALDO)':'SALDO',c.saldo]];
  const html=()=>`<article class="pdf" aria-label="Compra ${c.num}">${an?'<div class="pd-stamp" aria-hidden="true">ANULADA</div>':''}
  ${pdfHd('COMPRA - '+doc,`<b class="pd-t">${doc}: ${esc(docN(c)||'—')}</b><span><b>Compra:</b> ${c.num}</span><span><b>Método pago:</b> ${c.cond==='CREDITO'?'PAGO POSTERIOR':MP[c.met].toUpperCase()}</span><span><b>Fecha:</b> ${fd(c.reg?.en||c.fecha)}${c.reg?.hora?' '+c.reg.hora:''}</span><span><b>Fecha compra:</b> ${fd(c.fecha)}</span><span><b>Usuario/Cajero:</b> ${esc(c.reg?.por||c.por||'—')}</span><span><b>Almacén:</b> ${esc(almN(c.alm))}</span>`)}
  <p class="pd-pv pd-ln"><b>Proveedor:</b> ${pvCod(pv)} - ${esc(pv?.n||'—')}${pv?.nit?` &nbsp; <b>NIT/CI:</b> ${esc(pv.nit)}`:''}</p>
  <table class="pd-tb pd-sm"><thead><tr><th>CANT.</th><th>UNIDAD</th><th>FACTOR</th><th>MARCA</th><th class="l">PRODUCTO</th><th>LOTE</th><th>VENC.</th><th>COSTO</th><th>DESC.</th><th>SUBTOTAL</th></tr></thead><tbody>${fil()}</tbody></table>
  <table class="pd-tot">${T.map(([k,v])=>`<tr><th>${k}:</th><td>${fm(v)}</td></tr>`).join('')}</table>
  ${c.cuotas?.length?`<p class="pd-nota"><b>Vencimientos:</b> ${c.cuotas.map(q=>`${q.n}) ${fd(q.fecha)} · ${fm(q.monto)}${q.estado==='PAGADA'?' (pagada)':''}`).join(' &nbsp; ')}</p>`:''}
  ${gx?`<p class="pd-nota"><b>Gastos externos</b> (van al costo de los productos, no al total): ${c.gastos.map(g=>esc(g.d||TG[g.tipo])+' '+fm(g.monto)).join(' · ')}</p>`:''}
  ${an?`<p class="pd-an"><b>ANULADA</b>${c.anEn?' el '+fd(c.anEn):''}${c.anPor?' por '+esc(c.anPor):''}${c.motivo?'. Motivo: '+esc(c.motivo):''}</p>`:''}</article>`;
  return{title:`Compra ${c.num} · ${pv?.n||''}`,...docPresentar(()=>docCompra(c,pv,T,gx),'',html)}}
/* la compra registrada se ve en el visor (go() la abre así): «Comprobante» = la hoja de siempre, con cuotas, pagos e historial;
   «Documento» = docCmp con el formato del visor. Arriba de la hoja quedan las acciones (pagar, corregir, anular, foto…), que no se imprimen. */
function docCv(m){const c=S.compras.find(x=>x.id===m.cid);if(!c)return{title:'Compra',html:'<p class="empty">No se encontró la compra.</p>'};
  S.cid=c.id;const h=V.compraVer(),k=h.indexOf('<article class="paper"');
  const doc=m.fmt==='DOC'?docCmp(m):{title:`Compra ${c.num} · ${PV(c.prov)?.n||''}`,html:h.slice(k)};
  return{...doc,pre:`<div class="cv-pre no-print">${h.slice(0,k)}</div>`,
    opts:seg('cvFmt','',[['INT','Comprobante'],['DOC','Documento']],m.fmt||'INT')+(doc.opts||'')}}
A.cvFmt=t=>{const m=S.modals.findLast(x=>x.type==='pdf'&&x.k==='cv');if(m)m.fmt=t.dataset.v};
