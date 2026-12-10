/* Maqueta C · c/compra.js — planilla de compra y compra registrada de la C (usa las reglas de c/reglas.js).
   Planilla: documento por botones, «no tiene número» / «no tengo el documento ahora», aviso de compra duplicada con
   «agregar mis productos a esa compra», plazo y vencimientos que salen solos, y al corregir: proveedor, almacén,
   forma de pago y vencimientos. Compra registrada: quién y cuándo la registró (y si fue tarde), historial de cambios
   y cambiar un vencimiento. Productos y gastos de la planilla vienen de b/compras.js (cfProdsHTML). */

const MPO=()=>opts(Object.entries(MP),S.cf.met);
const venceTxt=f=>{const d=diasA(f);return d<0?`<span class="cx-vx">ya vencida (hace ${sN(-d,'día')})</span>`:d===0?'vence hoy':d===1?'mañana':'en '+d+' días'};
const limChk=(c,k,pv)=>pv&&S.rol==='DUENO'&&k.cred&&deudaProv(pv.id,c.edit||c.id)+k.saldo>pv.limite+.001?`<label class="chk"><input type="checkbox" data-b="cf.okLim" ${c.okLim?'checked':''}> Como dueño, autorizo pasar el límite de crédito</label>`:'';

/* ---------- aviso de compra duplicada ---------- */
function dupBanner(c,k,pv,ed){
  const d=dupDoc(c),s=!d&&dupSuave(c,k);if(!d&&!s)return '';
  const x=d||s.x,vig=x.estado==='VIGENTE',hay=k.L.length>0,mismo=+c.alm===x.alm,puede=!ed&&hay&&mismo&&(!vig||S.rol==='DUENO');
  const ver=`<button class="btn sm" data-a="dupVer" data-id="${x.id}">Ver ${vig?x.num:'esa compra'}</button>`;
  const jun=puede?`<button class="btn sm pri" data-a="dupJuntar" data-id="${x.id}">${vig?'Agregar mis productos a '+x.num:'Juntar con esa compra en preparación'}</button>`:'';
  const nota=!ed&&hay&&vig&&S.rol!=='DUENO'?'<span class="hint">Si son productos que faltaban en esa compra, avisa al dueño: solo él puede agregarlos.</span>':!ed&&hay&&!mismo?`<span class="hint">Esa compra entró a ${esc(almN(x.alm))}.</span>`:'';
  if(d)return `<div class="note down cx-dup" role="alert"><b>${esc(TC[c.tc])} ${esc(c.nc)} de ${esc(pv?.n||'')} ya está registrada</b> ${vig?`en la compra ${x.num} del ${fd(x.fecha)} · Bs ${fm(x.total)} · la registró ${esc(x.por)}`:'en una compra en preparación'}. ¿Es la misma?<div class="bar">${ver}${jun}<button class="btn sm" data-a="dupOtro">Es otro documento: corregir el N°</button>${nota}</div></div>`;
  if(String(c.okDup)===String(x.id))return `<div class="note info cx-dup">Parecida a ${x.num} (${esc(s.por)}): marcaste que es otra compra. <button class="link" data-a="dupOk0">Deshacer</button></div>`;
  return `<div class="note wait cx-dup" role="alert"><b>¿Es la misma compra que ${x.num}?</b> ${esc(s.por[0].toUpperCase()+s.por.slice(1))}.<div class="bar">${ver}${jun}<button class="btn sm" data-a="dupOk" data-id="${x.id}">No, es otra compra</button>${nota}</div></div>`;
}
A.dupVer=t=>{S.modals.push({type:'dupv',cid:+t.dataset.id})};
M.dupv=m=>{const x=S.compras.find(y=>y.id===m.cid),c=S.cf,k=cc(c),vig=x.estado==='VIGENTE',LN=clLines(x),puede=!c.edit&&k.L.length&&+c.alm===x.alm&&(!vig||S.rol==='DUENO');
  return{title:vig?'Compra '+x.num:'Compra en preparación',body:`<p style="margin-bottom:10px"><b>${esc(PV(x.prov)?.n)}</b> · ${esc(docTxt(x))} · ${fd(x.fecha)} · ${esc(almN(x.alm))}${x.por?' · registró '+esc(x.por):''}</p>
  <div class="scroll"><table class="tbl"><thead><tr><th>Producto</th><th class="r">Cantidad</th><th class="r">Costo</th><th class="r">Importe</th></tr></thead><tbody>${LN.map(y=>`<tr><td>${esc(y.p.n)}</td><td class="r">${fq(y.q)}${y.un}</td><td class="r">${fm(y.co)}</td><td class="r">${fm(y.sub)}</td></tr>`).join('')}</tbody><tfoot><tr><td colspan="3">Total</td><td class="r">${fm(clTot(x))}</td></tr></tfoot></table></div>
  <p class="hint" style="margin-top:8px">Tu planilla: ${sN(k.L.length,'fila')} por Bs ${fm(k.total)}.</p>`,
  foot:`<button class="btn" data-a="close">Volver a mi compra</button>${puede?`<button class="btn pri" data-a="dupJuntar" data-id="${x.id}">${vig?'Agregar mis productos a '+x.num:'Juntar con esta compra'}</button>`:''}`}};
/* juntar: con una compra en preparación se suman las filas; con una registrada se abre su corrección con mis filas agregadas */
A.dupJuntar=t=>{const c=S.cf,x=S.compras.find(y=>y.id==t.dataset.id);if(!x||c.edit||!c.lines.length)return;
  const mias=clone(c.lines),gs=clone(c.gastos.filter(g=>num(g.monto)>0)),pd=clone(c.pdec||{}),n=mias.length;
  if(x.estado==='BORRADOR'){const bid=c.id;x.lines.push(...mias);x.gastos.push(...gs);x.pdec={...(x.pdec||{}),...pd};x.act=HOY;
    if(bid&&bid!==x.id)S.compras=S.compras.filter(y=>y.id!==bid);
    c.dirty=false;go({view:'compra',cid:x.id,force:1});toast(`Se juntaron ${sN(n,'fila')} con la compra en preparación: revisa y confirma.`);return}
  if(S.rol!=='DUENO'||x.estado!=='VIGENTE')return;
  guardarBorrador();const bid=S.cf.id;
  A.corregir({dataset:{id:x.id}});
  const f=S.cf;f.lines.push(...mias);f.gastos.push(...gs);f.pdec={...pd};f.motivo='Llegaron más productos con el mismo documento';f.juntaDe=bid;f.dirty=true;
  toast(`Tus productos se agregaron a ${x.num}: revisa y guarda la corrección. Tu planilla quedó en preparación por si cancelas.`)};
A.dupOtro=()=>{S.focus='#cf-nc'};
A.dupOk=t=>{S.cf.okDup=t.dataset.id;S.cf.dirty=true};
A.dupOk0=()=>{S.cf.okDup=''};
{const f0=A.cCorrDo;A.cCorrDo=()=>{const j=S.cf.juntaDe;f0();if(j)S.compras=S.compras.filter(y=>!(y.id===j&&y.estado==='BORRADOR'))}}

/* ---------- pago: plazo y vencimientos que salen solos ---------- */
const credUI=(c,k,pv,lbl)=>`<div class="g">${F(lbl,`<input class="num" inputmode="decimal" data-b="cf.anticipo" value="${esc(c.anticipo)}" placeholder="0">`)}${F('Pagado con',`<select data-b="cf.met">${MPO()}</select>`)}${F('Cuotas',`<select data-b="cf.n" data-on="cfPlazo">${opts([1,2,3,4,5,6].map(n=>[n,n===1?'1 cuota':n+' cuotas']),c.n)}</select>`)}${F('Plazo (días)',`<input class="num" inputmode="numeric" data-b="cf.plazo" data-on="cfPlazo" value="${esc(c.plazo??'')}" placeholder="${pv?.dias||30}">`,{hint:parseInt(c.plazo)>0?`<button type="button" class="link" data-a="cfPlazo0">usar el del proveedor (${pv?.dias||30} días)</button>`:pv?.dias?'el del proveedor':'el proveedor no tiene: 30 días'})}</div>
  ${k.cuotas.length?`<div class="scroll" style="margin-top:12px"><table class="tbl"><thead><tr><th>Cuota</th><th>Vence</th><th class="r">Monto</th></tr></thead><tbody>${k.cuotas.map((q,i)=>`<tr><td>${q.n}</td><td><input type="date" data-b="cf.fechas.${i}" value="${esc(q.fecha)}" min="${esc(c.fecha)}" style="width:170px" aria-label="Vence la cuota ${q.n}"> <span class="hint">${venceTxt(q.fecha)}</span></td><td class="r">${fm(q.monto)}</td></tr>`).join('')}</tbody></table></div>
  <p class="hint" style="margin-top:6px">El vencimiento sale solo: fecha de la compra + plazo. Puedes cambiar cada fecha; si la borras, vuelve a la calculada.</p>`:''}${limChk(c,k,pv)}`;
A.cfPlazo0=()=>{S.cf.plazo='';S.cf.fechas=[];S.cf.dirty=true};
ON.cfPlazo=()=>{S.cf.fechas=[]};
/* al corregir: se puede pasar de contado a crédito o al revés, y cambiar los vencimientos pendientes */
function pagoEdC(c,k,o,pv){
  const PG=S.pagos.filter(p=>p.compra===o.id&&p.estado==='VIGENTE'),h=`<h2>Pago <span class="hint">se registró ${o.cond==='CREDITO'?'a crédito':'al contado'}</span></h2>${seg('cond','cf.cond',[['CONTADO','Al contado'],['CREDITO','A crédito']],c.cond)}`;
  if(k.cambia&&c.cond==='CREDITO')return `<section class="sec">${h}<p class="note wait">Pasa a crédito. ${PG.length?`Se anula${PG.length>1?'n los '+PG.length+' pagos':' el pago'} de Bs ${fm(o.pagado)}: ese dinero no salió.`:'No había pagos.'} Si sí se pagó una parte, escríbela abajo.</p>${credUI(c,k,pv,'¿Cuánto se pagó ya? (Bs)')}</section>`;
  if(k.cambia){const dif=r2(k.total-o.pagado);return `<section class="sec">${h}<p class="note wait">Pasa al contado: ${dif>.001?`se registra el pago de los Bs ${fm(dif)} que faltaban, con la fecha de la compra`:'ya estaba pagada'}${o.cuotas.some(q=>q.estado==='PENDIENTE')?', y se cierran las cuotas pendientes':''}.</p><div class="kv"><span>Ya pagado</span><b>${fm(o.pagado)}</b><span>Total corregido</span><b>${fm(k.total)}</b><span>Se paga ahora</span><b>${fm(Math.max(0,dif))}</b></div>${dif>.001?`<div class="g" style="margin-top:10px">${F('Pagado con',`<select data-b="cf.met">${MPO()}</select>`)}</div>`:''}</section>`}
  if(o.cond==='CONTADO'){const dif=r2(k.total-o.pagado);
    return `<section class="sec">${h}<div class="kv"><span>Ya pagado</span><b>${fm(o.pagado)}</b><span>Total corregido</span><b>${fm(k.total)}</b><span>${dif>.001?'Pagas además':dif<-.001?'El proveedor te devuelve':'Diferencia'}</span><b>${fm(Math.abs(dif))}</b></div>${Math.abs(dif)>.001?`<div class="g" style="margin-top:10px">${F(dif>0?'La diferencia se paga con':'La devolución entra por',`<select data-b="cf.met">${MPO()}</select>`)}</div>`:''}<p class="hint" style="margin-top:8px">${Math.abs(dif)>.001?'Se registra un recibo por la diferencia.':'El total no cambió: los pagos quedan igual.'}</p></section>`}
  const cu=c.cuo||[],n=cu.length,rest=Math.max(0,k.saldo),base=n?Math.floor(rest/n*100)/100:0,dias=pv?.dias||30;
  return `<section class="sec">${h}<div class="kv"><span>Ya pagado (${sN(PG.length,'pago')})</span><b>${fm(o.pagado)}</b><span>Total corregido</span><b>${fm(k.total)}</b><span>Saldo nuevo</span><b>${fm(rest)}</b></div>
  ${n?`<div class="scroll" style="margin-top:10px"><table class="tbl"><thead><tr><th>Cuota</th><th>Vence</th><th class="r">Saldo nuevo</th></tr></thead><tbody>${cu.map((x,i)=>`<tr><td>${x.n}</td><td><input type="date" data-b="cf.cuo.${i}.fecha" value="${esc(x.fecha)}" min="${esc(c.fecha)}" style="width:170px" aria-label="Vence la cuota ${x.n}"> <span class="hint">${x.fecha?venceTxt(x.fecha):''}</span></td><td class="r">${fm(i<n-1?base:r2(rest-base*(n-1)))}</td></tr>`).join('')}</tbody></table></div><p class="hint" style="margin-top:6px">El saldo nuevo se reparte en ${n===1?'la cuota pendiente':'las '+n+' cuotas pendientes'}. Puedes cambiar los vencimientos; si cambias la fecha de la compra, se mueven solos.</p>`
  :`<p class="hint" style="margin-top:8px">${rest>.001?`Todas las cuotas estaban pagadas: se crea una cuota que vence el ${fd(addD(HOY,dias))} (${dias} días del proveedor).`:'No queda saldo.'}</p>`}${limChk(c,k,pv)}</section>`;
}

/* ---------- planilla de compra de la C ---------- */
V.compra=()=>{
  const c=S.cf,k=cc(c),rv=revision(c,k),bloq=rv.some(x=>x.s==='no'),pv=PV(c.prov),ed=k.ed,sinN=c.sinNum||c.faltaDoc,dd=dupDoc(c);
  if(c._f0==null)c._f0=c.fecha;
  c.pdec=c.pdec||{};Object.keys(k.by).forEach(pid=>{if(!c.pdec[pid])c.pdec[pid]={m:'REC',v:''}});
  const tard=!ed&&c.fecha&&c.fecha<HOY?diasEntre(c.fecha,HOY):0;
  const pHint=ed&&String(ed.prov)!==String(c.prov)?'La compra, su deuda y sus pagos pasan a este proveedor.':pv?`Crédito: ${pv.limite?pv.dias+' días, límite Bs '+fm(pv.limite,0):'no da crédito'} · debe Bs ${fm(deudaProv(pv.id,c.edit||c.id))}`:'';
  /* en filas: proveedor · fecha · almacén / documento · N° · casillas del N° / total del documento · observación */
  const doc=`<section class="sec"><h2>Proveedor y documento</h2><div class="cx-doc">
    <div class="f req cx-s3"><span id="cf-prov-l">Proveedor</span><div class="cx-pv"><select id="cf-prov" aria-labelledby="cf-prov-l" data-b="cf.prov" data-on="cfProv">${provOpts(c.prov)}</select><button class="btn" data-a="provNew" data-for="cf.prov">+ Proveedor nuevo</button></div>${pHint?`<span class="hint">${pHint}</span>`:''}</div>
    ${F('Fecha de la compra',`<input type="date" data-b="cf.fecha" data-on="cfFecha" value="${esc(c.fecha)}" max="${HOY}">`,{cls:'cx-s1',hint:tard>=TARDE?`<span class="cx-vx">Se registra ${tard} días después: quedará marcado.</span>`:''})}
    ${F('Entra a',`<select data-b="cf.alm">${opts(S.alms.map(a=>[a.id,a.n]),c.alm)}</select>`,{cls:'cx-s2',hint:ed&&+c.alm!==ed.alm?'La mercadería pasa de '+esc(almN(ed.alm))+' a este almacén.':''})}
    <div class="f cx-s3 cx-tc"><span>Documento</span>${seg('cfTc','cf.tc',Object.entries(TC),c.tc)}</div>
    ${c.tc==='OTRO'?F('N° o referencia',`<input id="cf-nc" data-b="cf.nc" value="${esc(c.nc)}" placeholder="opcional">`,{cls:'cx-s1',hint:'Compra sin documento del proveedor.'})
      :F('N° del documento',`<input id="cf-nc" data-b="cf.nc" value="${sinN?'':esc(c.nc)}" ${sinN?`disabled placeholder="${c.sinNum?'no tiene número':'se anota después'}"`:''}>`,{cls:'cx-s1',req:!sinN,err:dd?'Repetido: mira el aviso de abajo.':''})}
    ${c.tc==='OTRO'?'':`<div class="f cx-s2 cx-nopt"><label class="chk"><input type="checkbox" data-b="cf.sinNum" data-on="cfSinNum" ${c.sinNum?'checked':''}> El documento no tiene número</label><label class="chk"><input type="checkbox" data-b="cf.faltaDoc" data-on="cfFalta" ${c.faltaDoc?'checked':''}> No tengo el documento ahora <span class="hint">· queda pendiente en Inicio</span></label></div>`}
    ${F('Total que dice el documento',`<input class="num" inputmode="decimal" data-b="cf.totalDoc" value="${esc(c.totalDoc)}" placeholder="opcional">`,{cls:'cx-s2',hint:'Para comprobar que la planilla cuadra.'})}
    ${F('Observación',`<input data-b="cf.obs" value="${esc(c.obs)}">`,{cls:'cx-s4'})}
    ${c.tc==='OTRO'?'':`<div class="f cx-s4"><span>Foto del documento</span>${fotoIn('cf.foto',c.foto,'Tomar foto del documento')}<span class="hint">Opcional · con la cámara del celular; si no la tomas ahora, queda pendiente en Inicio.</span></div>`}</div>${dupBanner(c,k,pv,ed)}</section>`;
  const pago=ed?pagoEdC(c,k,ed,pv):`<section class="sec"><h2>Pago</h2>${seg('cond','cf.cond',[['CONTADO','Al contado'],['CREDITO','A crédito']],c.cond)}${k.cred?credUI(c,k,pv,'Anticipo (Bs)'):`<div class="g">${F('Pagado con',`<select data-b="cf.met">${MPO()}</select>`)}</div>`}</section>`;
  const u=k.cuotas[k.cuotas.length-1];
  const kvEd=!ed?`<span>Se paga ${k.cred?'de anticipo':'ahora'}</span><b>${fm(k.ant)}</b><span>Queda debiendo</span><b>${fm(k.saldo)}</b>${u?`<span>Vence</span><b>${fd(u.fecha)}</b>`:''}`
    :k.cambia&&c.cond==='CREDITO'?`<span>Total antes</span><b>${fm(ed.total)}</b><span>Pagos que se anulan</span><b>${fm(ed.pagado)}</b><span>Ya pagado</span><b>${fm(k.ant)}</b><span>Queda debiendo</span><b>${fm(k.saldo)}</b>${u?`<span>Vence</span><b>${fd(u.fecha)}</b>`:''}`
    :k.cambia?`<span>Total antes</span><b>${fm(ed.total)}</b><span>Ya pagado</span><b>${fm(ed.pagado)}</b><span>Se paga ahora</span><b>${fm(Math.max(0,k.total-ed.pagado))}</b>`
    :`<span>Total antes</span><b>${fm(ed.total)}</b><span>Ya pagado</span><b>${fm(ed.pagado)}</b><span>${ed.cond==='CONTADO'?'Diferencia':'Saldo nuevo'}</span><b>${fm(ed.cond==='CONTADO'?k.total-ed.pagado:k.saldo)}</b>`;
  const resumen=`<section class="sec"><h2>Resumen y revisión</h2><div class="cols" style="margin:0"><div class="kv" style="align-self:start"><span>Suma de importes</span><b>${fm(k.sub)}</b><span>Descuento sobre el total</span><b>${fm(k.desc)}</b><span>Total al proveedor</span><b>${fm(k.total)}</b>${k.G?`<span>Gastos (se pagan aparte)</span><b>${fm(k.G)}</b>`:''}${kvEd}</div>
    <ul class="cl">${rv.map(x=>`<li class="${x.s==='ok'?'ok':x.s}"><i>${x.s==='ok'?'✓':x.s==='wa'?'!':'✗'}</i><span>${esc(x.t)}</span></li>`).join('')}</ul></div></section>`;
  const no=rv.filter(x=>x.s==='no');
  const bar=`<div class="sec sbar" role="region" aria-label="Total y confirmar"><div class="tot"><span class="hint">${ed?'Total corregido':'Total a pagar'}</span><b>Bs ${fm(k.total)}</b></div>
    <div class="st ${no.length?'no':'ok'}">${no.length?'✗ '+esc(no[0].t)+(no.length>1?` · y ${no.length-1} más en Revisión`:''):ed?'✓ Todo en orden: al guardar se revierte lo que entró y se registra corregido.':'✓ Todo en orden: al confirmar entra el stock y se registra el pago.'}</div>
    ${ed?`<button class="btn" data-a="go" data-v="compraVer" data-cid="${ed.id}">Cancelar</button><button class="btn pri" data-a="cReview" ${bloq?'disabled':''}>Revisar y guardar corrección</button>`:`${c.id?'<button class="btn" data-a="cDiscard">Descartar</button>':''}<button class="btn" data-a="cSave">Guardar en preparación</button><button class="btn pri" data-a="cReview" ${bloq?'disabled':''}>Revisar y confirmar</button>`}</div>`;
  const top=ed?`<button class="link" data-a="go" data-v="compraVer" data-cid="${ed.id}">← Compra ${ed.num}</button><div class="ph" style="margin-top:6px"><div><h1>Corregir compra ${ed.num}</h1><p class="sub">Cambia lo que esté mal: productos, cantidades, costos, proveedor, almacén, fecha, documento o forma de pago. Al guardar se revierte lo que entró y se registra corregido; se conserva el número y queda anotado quién corrigió, cuándo, por qué y qué cambió.</p></div></div>
  <section class="sec corr"><div class="g">${F('Motivo de la corrección',`<input id="cf-motivo" data-b="cf.motivo" value="${esc(c.motivo||'')}" placeholder="Ej. eran 12 bolsas, no 10">`,{req:1,cls:'sp2'})}</div></section>`
  :`<div class="ph" style="margin-top:0"><div><h1>${c.id?'Compra en preparación':'Nueva compra'}</h1><p class="sub">Una sola planilla: documento, productos, gastos y pago. Nada se mueve hasta confirmar.</p></div></div>`;
  return `${top}${doc}${cfProdsHTML(c,k)}<div class="cols">${pago}${resumen}</div>${bar}`;
};
A.cfTc=t=>{const c=S.cf;c.tc=t.dataset.v;if(c.tc==='OTRO'){c.sinNum=false;c.faltaDoc=false}c.dirty=true;if(!c.sinNum&&!c.faltaDoc)S.focus='#cf-nc'};
ON.cfSinNum=()=>{const c=S.cf;if(c.sinNum){c.faltaDoc=false;c.nc=''}else S.focus='#cf-nc'};
ON.cfFalta=()=>{const c=S.cf;if(c.faltaDoc){c.sinNum=false;c.nc=''}else S.focus='#cf-nc'};
ON.cfProv=()=>{const c=S.cf;c.plazo='';c.fechas=[];c.okDup=''};
/* si cambia la fecha de la compra, los vencimientos que se escribieron a mano se mueven los mismos días */
ON.cfFecha=()=>{const c=S.cf,a=c._f0,b=c.fecha;if(!b)return;if(a&&a!==b){const d=diasEntre(a,b);c.fechas=(c.fechas||[]).map(f=>f?addD(f,d):f);(c.cuo||[]).forEach(x=>{if(x.fecha)x.fecha=addD(x.fecha,d)})}c._f0=b};

/* corregir: abre la planilla con todo lo de la compra, incluidos proveedor, almacén, pago y cuotas pendientes */
A.corregir=t=>{if(S.rol!=='DUENO')return;const o=S.compras.find(x=>x.id==t.dataset.id);if(!o||o.estado!=='VIGENTE')return;
  S.modals=[];S.guia=false;S.view='compra';S.expOpen=false;
  S.cf={...nuevaCf(),...clone(o.src),id:null,edit:o.id,estado:'BORRADOR',pdec:{},motivo:'',dirty:false,q:'',okDup:'',juntaDe:null,
    prov:String(o.prov),alm:o.alm,tc:o.tc,nc:o.nc||'',sinNum:!!o.sinNum,faltaDoc:!!o.faltaDoc,fecha:o.fecha,cond:o.cond,met:o.met,_f0:o.fecha,
    cuo:o.cuotas.filter(q=>q.estado==='PENDIENTE').map(q=>({n:q.n,fecha:q.fecha}))};
  window.scrollTo(0,0);S.focus='#cf-motivo'};

/* revisar y confirmar: dice cuándo vence, si se registra tarde y qué pasa con los pagos al corregir */
A.cReview=()=>{const c=S.cf,k=cc(c);if(revision(c,k).some(x=>x.s==='no'))return;
  if(k.ed){const o=k.ed,PG=S.pagos.filter(p=>p.compra===o.id&&p.estado==='VIGENTE'),dif=r2(k.total-o.pagado),mov=+c.alm!==o.alm,u=k.cuotas[k.cuotas.length-1];
    const pg=k.cambia&&c.cond==='CREDITO'?`pasa a crédito${PG.length?' · se anula'+(PG.length>1?'n '+PG.length+' pagos':' el pago')+' de '+fm(o.pagado):''}${k.ant>0?' · ya pagado '+fm(k.ant):''}${u?' · '+sN(k.cuotas.length,'cuota')+', vence '+fd(u.fecha):''}`
      :k.cambia?`pasa al contado${dif>.001?' · se pagan '+fm(dif)+' · '+MP[c.met]:''}`
      :o.cond==='CONTADO'?(Math.abs(dif)<.001?'sin cambio':dif>0?'pagas '+fm(dif)+' más · '+MP[c.met]:'el proveedor devuelve '+fm(-dif)):'saldo nuevo '+fm(k.saldo);
    conf('¿Guardar la corrección de '+o.num+'?',`<p><b>Motivo:</b> ${esc(c.motivo.trim())}</p><p style="margin-top:10px"><b>Qué cambia:</b></p><ul>${cambios(o,c,k).map(x=>`<li>${esc(x)}</li>`).join('')}</ul>
    <div class="kv" style="margin:12px 0"><span>Stock</span><b>${mov?'sale de '+esc(almN(o.alm))+' y entra a '+esc(almN(c.alm)):'sale lo que entró y entra lo corregido'}</b><span>Pagos</span><b>${pg}</b><span>Queda anotado</span><b>${ROL[S.rol]} · ${fd(HOY)} ${ahora()}</b></div>${preciosRes(k)}`,'cCorrDo','Guardar corrección');return}
  const t=diasEntre(c.fecha,HOY),nc=c.sinNum||c.faltaDoc?'':c.nc.trim();
  conf('¿Confirmar la compra?',`<p>Compra a <b>${esc(PV(c.prov).n)}</b> · ${esc(docTxt({...c,nc}))} · <b>Bs ${fm(k.total)}</b></p>
  <div class="kv" style="margin:12px 0"><span>Entra a ${esc(almN(c.alm))}</span><b>${sN(k.L.length,'fila')}</b><span>${k.cred?'Anticipo':'Se paga'}</span><b>${fm(k.ant)}${k.ant?' · '+MP[c.met]:''}</b>${k.cuotas.length?`<span>Queda en ${sN(k.cuotas.length,'cuota')}</span><b>${fm(k.saldo)}</b><span>Vence${k.cuotas.length>1?'n':''}</span><b>${k.cuotas.map(q=>fd(q.fecha)).join(' · ')}</b>`:''}${k.G?`<span>Gastos a pagar aparte</span><b>${fm(k.G)}</b>`:''}</div>
  ${t>=TARDE?`<p class="note wait">La compra es del ${fd(c.fecha)} y se registra hoy: quedará marcada «registrada ${t} días después».</p>`:''}${c.faltaDoc?'<p class="note wait">El N° del documento queda pendiente en Inicio.</p>':''}
  ${preciosRes(k)}`,'cConfirm','Confirmar compra');
};

/* ---------- compra registrada ---------- */
/* historial: registro (y si fue tarde), correcciones con lo que cambió, N° anotado, vencimientos cambiados, pagos anulados, anulación */
function histEv(c){const E=[],t=tardeDe(c);
  E.push({f:c.reg?.en||c.fecha,h:c.reg?.hora||'',por:c.reg?.por||c.por,k:'cx-reg',t:'Registrada'+(t>=TARDE?` ${t} días después de la compra (${fd(c.fecha)})`:''),o:0});
  (c.hist||[]).forEach(h=>E.push({f:h.fecha,h:h.hora||'',por:h.por,k:'cx-cor',t:'Corregida',m:h.motivo,L:h.cambios,o:1}));
  S.pagos.filter(p=>p.compra===c.id&&p.estado==='ANULADO').forEach(p=>E.push({f:p.anEn||p.fecha,h:p.anHora||'',por:p.anPor||'—',k:'cx-pan',t:`Se anuló el pago ${p.num} de Bs ${fm(p.monto)}`,m:p.anMot,o:1}));
  (c.log||[]).forEach(x=>E.push({f:x.fecha,h:x.hora||'',por:x.por,k:'cx-log',t:x.t,m:x.m,o:1}));
  if(c.estado==='ANULADA')E.push({f:c.anEn,h:c.anHora||'',por:c.anPor,k:'cx-anu',t:'Anulada',m:c.motivo,o:2});
  return E.sort((a,b)=>a.f+a.h<b.f+b.h?-1:a.f+a.h>b.f+b.h?1:a.o-b.o)}
V.compraVer=()=>{
  const c=S.compras.find(x=>x.id===S.cid);if(!c)return '<p class="empty">No se encontró la compra.</p>';
  const pg=S.pagos.filter(p=>p.compra===c.id),dueno=S.rol==='DUENO',an=c.estado==='ANULADA',pv=PV(c.prov),gx=r2(c.gastos.reduce((a,g)=>a+num(g.monto),0)),falta=!an&&c.faltaDoc&&!c.nc,t=tardeDe(c);
  const acts=`<div class="acts no-print">${!an&&c.saldo>0?`<button class="btn pri" data-a="pagarOpen" data-id="${c.id}">Pagar</button>`:''}${!an?`<button class="btn edit" data-a="corregir" data-id="${c.id}" ${dueno?'':'disabled title="Solo el dueño"'}>✎ Corregir compra</button><button class="btn danger" data-a="anularOpen" data-id="${c.id}" ${dueno?'':'disabled title="Solo el dueño"'}>Anular</button>`:`<button class="btn pri" data-a="copiar" data-id="${c.id}">Copiar para corregir</button>`}<button class="btn" data-a="print">Imprimir</button></div>`;
  const rows=c.lines.map((l,i)=>{const p=P(l.pid),pr=uniLine(p,l.pres);return `<tr><td class="r">${i+1}</td><td class="mono">${p.cod}</td><td><b>${esc(p.n)}</b>${l.lote?'<br><span class="hint">Lote '+esc(l.lote)+' · vence '+fd(l.venc)+'</span>':''}</td><td class="r">${pr?fq(l.q)+' × '+esc(pr.n):fq(l.q)+' '+esc(uab(p.uni))}</td><td class="r">${fm(l.costo)}</td><td class="r">${l.desc?(l.dm==='PCT'?fq(l.desc)+' %':fm(l.desc)):'—'}</td><td class="r"><b>${fm(l.sub)}</b></td><td class="r">${fm(l.neto,4)}<span class="hint"> /${esc(uab(p.uni))}</span></td></tr>`}).join('');
  const docB=c.nc?esc(c.nc):c.tc==='OTRO'?'':c.sinNum?'<span class="ch m">no tiene número</span>':'<span class="ch wait">N° pendiente</span>';
  const cuo=q=>`<tr><td>${q.n}</td><td>${fd(q.fecha)}${q.estado==='PENDIENTE'&&q.fecha<HOY?' <span class="ch down">vencida</span>':''}${q.estado==='PENDIENTE'&&dueno&&!an?` <button class="link no-print" data-a="vencOpen" data-id="${c.id}" data-n="${q.n}">cambiar fecha</button>`:''}</td><td class="r">${fm(q.monto)}</td><td class="r">${q.estado==='PAGADA'?'<span class="ch up">pagada</span>':q.estado==='CANCELADA'?'<span class="ch m">cerrada</span>':fm(q.saldo)}</td></tr>`;
  const ev=histEv(c);
  return `<button class="link no-print" data-a="go" data-v="compras">← Compras</button><div class="ph" style="margin-top:6px"><div><h1>Compra ${c.num}</h1><p class="sub">${an?'Esta compra está anulada.':dueno?'Si algo está mal, usa «Corregir compra»: conserva el número y deja anotado qué cambió. Anula solo si la compra no existió.':'Solo el dueño puede corregir o anular.'}</p></div>${acts}</div>
  ${an?`<div class="note down">Anulada por ${esc(c.anPor)} el ${fd(c.anEn)}. Motivo: ${esc(c.motivo)}</div>`:''}
  ${falta?`<div class="note wait no-print">Falta el N° del documento del proveedor. <button class="btn sm pri" data-a="docOpen" data-id="${c.id}">Completar</button></div>`:''}
  <article class="paper" aria-label="Compra ${c.num}">${an?'<div class="stamp" aria-hidden="true">ANULADA</div>':''}
  <header class="phd"><div class="logo">${LOGO}<div><b>Riego · gestión</b><span>Comprobante interno de compra</span></div></div><div class="doc"><div class="t">COMPRA</div><div class="n">${c.num}</div><div>${fd(c.fecha)}</div>${c.hist?.length?`<span class="ch info">Corregida${c.hist.length>1?' ×'+c.hist.length:''}</span>`:''}</div></header>
  <div class="boxes"><div class="box"><div class="k">Proveedor</div><b>${esc(pv?.n||'—')}</b><span>NIT / CI ${esc(pv?.nit||'—')}${pv?.cel?' · cel. '+esc(pv.cel):''}</span></div><div class="box"><div class="k">Documento del proveedor</div><b>${TC[c.tc]} ${docB}</b><span>del ${fd(c.fecha)}</span></div><div class="box"><div class="k">Entró a</div><b>${esc(almN(c.alm))}</b><span>registró ${esc(c.reg?.por||c.por)}${c.reg?.en?' el '+fd(c.reg.en)+(c.reg.hora?' '+c.reg.hora:''):''}</span>${t>=TARDE?`<span class="ch wait">${t} días después de la compra</span>`:''}</div><div class="box"><div class="k">Pago</div><b>${c.cond==='CREDITO'?'A crédito':'Al contado'}</b><span>${an?'—':c.saldo>0?'debe Bs '+fm(c.saldo):'pagada'}</span></div></div>
  <div class="scroll"><table class="it"><thead><tr><th class="r">#</th><th>Código</th><th>Producto</th><th class="r">Cantidad</th><th class="r">Costo c/u</th><th class="r">Desc. por pieza</th><th class="r">Importe</th><th class="r">Costo real</th></tr></thead><tbody>${rows}</tbody></table></div>
  <div class="sum"><div class="kv"><span>Suma de importes</span><b>${fm(c.sub)}</b>${c.dP?`<span>Incluye descuentos por pieza de</span><b>${fm(c.dP)}</b>`:''}<span>Descuento sobre el total${c.dm==='PCT'&&c.dv?' ('+fq(c.dv)+' %)':''}</span><b>${c.desc?'− '+fm(c.desc):'—'}</b><span class="tt">Total de la compra</span><b class="tt">Bs ${fm(c.total)}</b><span>Pagado</span><b>${fm(c.pagado)}</b><span>Saldo</span><b>${fm(c.saldo)}</b>${gx?`<span>Gastos externos (aparte)</span><b>${fm(gx)}</b>`:''}</div></div>
  ${c.gastos.length?`<h3>Gastos externos</h3><table class="it"><thead><tr><th>Detalle</th><th class="r">Monto</th></tr></thead><tbody>${c.gastos.map(g=>`<tr><td>${esc(g.d||TG[g.tipo])}${g.d&&g.tipo!=='OTRO'?' <span class="hint">· '+TG[g.tipo]+'</span>':''}</td><td class="r">${fm(g.monto)}</td></tr>`).join('')}</tbody></table><p class="hint" style="margin-top:6px">Se reparten en el costo real de cada producto según su valor.</p>`:''}
  <h3>${c.cuotas.length?'Cuotas y pagos':'Pagos'}</h3>
  ${c.cuotas.length?`<table class="it"><thead><tr><th>Cuota</th><th>Vence</th><th class="r">Monto</th><th class="r">Saldo</th></tr></thead><tbody>${c.cuotas.map(cuo).join('')}</tbody></table>`:''}
  ${pg.length?`<table class="it" style="margin-top:8px"><thead><tr><th>Pago</th><th>Fecha</th><th>Forma</th><th>Concepto</th><th class="r">Monto</th></tr></thead><tbody>${pg.map(p=>`<tr${p.estado==='ANULADO'?' class="cx-anu"':''}><td>${p.num}${p.estado==='ANULADO'?' <span class="ch m">anulado</span>':''}</td><td>${fd(p.fecha)}</td><td>${MP[p.met]}</td><td>${esc(p.concepto)}</td><td class="r">${fm(p.monto)}</td></tr>`).join('')}</tbody></table>`:'<p class="hint">Sin pagos.</p>'}
  <h3>Historial</h3><ol class="cx-tl">${ev.map(e=>`<li class="${e.k}"><span class="cx-when">${fd(e.f)}${e.h?' · '+e.h:''}</span> <b>${esc(e.t)}</b> <span class="hint">· ${esc(e.por||'—')}</span>${e.m?`<div class="cx-mot">Motivo: ${esc(e.m)}</div>`:''}${e.L?.length?`<ul>${e.L.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>`:''}</li>`).join('')}</ol>
  <footer class="foot"><span>Registrado por ${esc(c.reg?.por||c.por)} · ${fd(c.reg?.en||c.fecha)}</span><span>Documento interno: no reemplaza la factura del proveedor.</span></footer></article>`;
};

/* cambiar el vencimiento de una cuota (ej. el proveedor dio más días): solo el dueño, queda en el historial */
A.vencOpen=t=>{if(S.rol!=='DUENO')return;const c=S.compras.find(x=>x.id==t.dataset.id),q=c.cuotas.find(x=>x.n==t.dataset.n);S.modals.push({type:'venc',cid:c.id,n:q.n,f:q.fecha,mot:'',err:''});S.focus='#vc-f'};
M.venc=m=>{const i=S.modals.indexOf(m),c=S.compras.find(x=>x.id===m.cid),q=c.cuotas.find(x=>x.n===m.n);
  return{title:`Cambiar vencimiento · ${c.num}`,cls:'sm',body:`<p style="margin-bottom:10px">${esc(PV(c.prov)?.n)} · cuota ${q.n} · vence ${fd(q.fecha)} · saldo Bs ${fm(q.saldo)}</p><div class="g" style="grid-template-columns:1fr">${F('Nueva fecha de vencimiento',`<input id="vc-f" type="date" data-b="modals.${i}.f" value="${esc(m.f)}" min="${esc(c.fecha)}">`,{req:1,err:m.err})}${F('¿Por qué? (opcional)',`<input data-b="modals.${i}.mot" value="${esc(m.mot)}" placeholder="Ej. el proveedor nos dio 15 días más">`)}</div><p class="hint" style="margin-top:8px">Queda anotado en el historial de la compra.</p>`,
  foot:'<button class="btn" data-a="close">Cancelar</button><button class="btn pri" data-a="vencSave">Guardar</button>'}};
A.vencSave=()=>{const m=S.modals[S.modals.length-1],c=S.compras.find(x=>x.id===m.cid),q=c.cuotas.find(x=>x.n===m.n);
  if(!m.f){m.err='Elige la fecha.';return}if(m.f<c.fecha){m.err='No puede vencer antes de la compra ('+fd(c.fecha)+').';return}
  if(m.f!==q.fecha){logC(c,`Vencimiento de la cuota ${q.n}: ${fd(q.fecha)} → ${fd(m.f)}`,m.mot.trim());q.fecha=m.f;toast(`Cuota ${q.n} de ${c.num}: ahora vence el ${fd(m.f)}.`)}S.modals.pop()};

/* anular: queda solo para una compra que no existió; desde ahí se puede ir a corregir */
{const f0=M.anular;M.anular=m=>{const r=f0(m);r.body=r.body.replace(/<p class="note info">[\s\S]*?<\/p>/,'<p class="note info">Anular es solo para una compra que <b>no existió</b> (se registró por error o dos veces). Si algo está mal —productos, cantidades, costos, proveedor, almacén, fecha, documento o forma de pago— usa <b>Corregir compra</b>: conserva el número y los pagos, y deja anotado qué cambió.</p>');
  r.foot=`<button class="btn" data-a="corregir" data-id="${m.cid}">Mejor corregir</button>`+r.foot;return r}}
