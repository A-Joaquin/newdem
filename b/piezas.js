/* Maqueta B · piezas.js — piezas de interfaz (F, opts, seg, precioBox…) y navegación (go, A.go).
   Se carga en orden desde b-combinada.html; todos los archivos comparten el ámbito global. */
/* ---------- piezas ---------- */
const opts=(arr,sel,ph)=>(ph!=null?`<option value="">${esc(ph)}</option>`:'')+arr.map(([v,t])=>`<option value="${esc(v)}" ${String(v)===String(sel)?'selected':''}>${esc(t)}</option>`).join('');
const F=(lbl,ctl,o={})=>`<label class="f ${o.req?'req':''} ${o.err?'bad':''} ${o.cls||''}"><span>${lbl}</span>${ctl}${o.err?`<span class="err">${esc(o.err)}</span>`:''}${o.hint?`<span class="hint">${o.hint}</span>`:''}</label>`;
const seg=(act,path,list,val)=>`<div class="seg" role="group">${list.map(([v,t])=>`<button type="button" class="${val===v?'on':''}" aria-pressed="${val===v}" data-a="${act}" data-p="${path}" data-v="${v}">${t}</button>`).join('')}</div>`;
const provOpts=sel=>opts(S.provs.filter(p=>!p.anon).map(p=>[p.id,p.n]),sel,'Elige el proveedor…');
const stockTxt=(p,alm=S.alm)=>p.tipo==='SERVICIO'?'—':p.tipo==='KIT'?'arma '+fq(comboArma(p,alm)):PA(p.id,alm)?fq(PA(p.id,alm).stock)+' '+esc(uab(p.uni)):'—';
const estChip=(p,alm=S.alm)=>{if(p.tipo!=='PRODUCTO')return '';const pa=PA(p.id,alm);if(!pa)return '';if(pa.stock<=0)return '<span class="ch down">Sin stock</span>';if(pa.stock<pa.min)return '<span class="ch wait">Bajo mínimo</span>';return ''};
const dirTxt=b=>b.dir==='nuevo'?`<b>${fm(b.sug)}</b> <span class="ch info">nuevo</span>`:b.dir==='igual'?`${fm(b.pA)} <span class="ch m">igual</span>`:b.dir==='sube'?`${fm(b.pA)} → <b>${fm(b.sug)}</b> <span class="ch up">sube</span>`:`${fm(b.pA)} → <b>${fm(b.sug)}</b> <span class="ch wait">espera al dueño</span>`;

const decUI=b=>{if(b.dir==='igual'||S.rol!=='DUENO')return dirTxt(b);
  const path='cf.pdec.'+b.p.id,lab=b.dir==='nuevo'?'Usar':b.dir==='sube'?'Subir a':'Bajar a',tt=recExp(b,uab(b.p.uni)).replace(/<[^>]+>/g,'');
  return `<select data-b="${path}.m" aria-label="Precio de venta de ${esc(b.p.n)}" title="${esc(tt)}">${opts([['REC',`${lab} ${fm(b.sug)} (recomendado)`],...(b.pA?[['MANT','Mantener '+fm(b.pA)]]:[]),['OTRO','Otro precio…']],b.dec.m)}</select>${b.dec.m==='OTRO'?`<input class="n" inputmode="decimal" data-b="${path}.v" value="${esc(b.dec.v)}" placeholder="Bs" aria-label="Otro precio de ${esc(b.p.n)}" style="margin-top:4px">`:''}<br><span class="hint">${b.pA?'ahora '+fm(b.pA)+' · ':''}costo prom. ${fm(b.prom)}</span>`;
};
const preciosRes=k=>{const B=Object.values(k.by).filter(b=>b.qb>0),dueno=S.rol==='DUENO';
  const cambia=B.filter(b=>b.dir!=='igual'&&(dueno?Math.abs(b.fin-b.pA)>.001:b.dir!=='baja')),mant=dueno?B.filter(b=>b.dir!=='igual'&&b.pA&&Math.abs(b.fin-b.pA)<.001):[],esp=dueno?[]:B.filter(b=>b.dir==='baja');
  return (cambia.length?`<p><b>Precios de venta que cambian:</b></p><ul>${cambia.map(b=>`<li>${esc(b.p.n)}: ${b.pA?fm(b.pA)+' → ':''}<b>${fm(b.fin)}</b>${!dueno||b.dec.m==='REC'?' <span class="hint">recomendado (promedio ponderado)</span>':' <span class="hint">precio elegido</span>'}</li>`).join('')}</ul>`:'<p>Ningún precio de venta cambia.</p>')
   +(mant.length?`<p style="margin-top:6px"><b>Se mantienen:</b> ${mant.map(b=>esc(b.p.n)+' '+fm(b.pA)+' <span class="hint">(recomendado '+fm(b.sug)+')</span>').join(' · ')}</p>`:'')
   +(esp.length?`<p class="note wait" style="margin-top:8px">${esp.map(b=>esc(b.p.n)+': '+fm(b.pA)+' → '+fm(b.sug)).join(' · ')}. Siguen con el precio actual hasta que el dueño decida.</p>`:'');
};
function precioBox(o,base,p){
  const pa=PA(p.id)||{stock:0,prom:0,margen:p.margen,precio:0},q=num(o.q),cn=num(o.costo);
  if(!(q>0&&cn>0))return `<section class="pbox">${o.noH?'':'<h3>Precio de venta</h3>'}<p class="hint">Escribe la cantidad y el costo para ver el precio recomendado.</p></section>`;
  const t=pa.stock+q,b={p,stock:pa.stock,promAnt:pa.prom,qb:q,cn,margen:pa.margen??p.margen,prom:(pa.stock*pa.prom+q*cn)/t,pA:pa.precio};
  b.sug=r50(b.prom*(1+b.margen/100));b.dir=!b.pA?'nuevo':Math.abs(b.sug-b.pA)<.001?'igual':b.sug>b.pA?'sube':'baja';
  const compra=o.modo==='COMPRA';
  let h=`<section class="pbox"><h3>${o.noH?'':'Precio de venta'}${b.pA?` <span class="hint">ahora ${fm(b.pA)}</span>`:''}</h3><p>${recExp(b,esc(uab(p.uni)))}</p>`;
  if(b.dir==='igual')return h+'<p class="hint" style="margin-top:6px">El precio no cambia.</p></section>';
  if(S.rol!=='DUENO')return h+`<p class="note wait" style="margin:8px 0 0">${b.dir==='baja'?'Es una bajada: espera a que el dueño decida.':'La subida se aplica '+(compra?'al confirmar la compra.':'al agregar.')}</p></section>`;
  const lab=b.dir==='nuevo'?'Usar':b.dir==='sube'?'Subir a':'Bajar a';
  h+=seg('setv',base+'.pm',[['REC',`${lab} ${fm(b.sug)} · recomendado`],...(b.pA?[['MANT','Mantener '+fm(b.pA)]]:[]),['OTRO','Otro precio']],o.pm);
  if(o.pm==='OTRO')h+=F('Precio de venta (Bs)',`<input id="pb-v" class="num" inputmode="decimal" data-b="${base}.pv" value="${esc(o.pv)}" style="max-width:160px">`,{req:1,err:o.epv});
  return h+(compra?'<p class="hint" style="margin-top:8px">Se aplica al confirmar la compra; ahí se vuelve a calcular con el stock de ese momento.</p>':'')+'</section>';
}
function pagoEd(c,k,o){
  if(o.cond==='CONTADO'){const dif=r2(k.total-o.pagado);
    return `<section class="sec"><h2>Pago <span class="hint">al contado · no se cambia al corregir</span></h2><div class="kv"><span>Ya pagado</span><b>${fm(o.pagado)}</b><span>Total corregido</span><b>${fm(k.total)}</b><span>${dif>.001?'Pagas además':dif<-.001?'El proveedor te devuelve':'Diferencia'}</span><b>${fm(Math.abs(dif))}</b></div>${Math.abs(dif)>.001?`<div class="g" style="margin-top:10px">${F(dif>0?'La diferencia se paga con':'La devolución entra por',`<select data-b="cf.met">${opts(Object.entries(MP),c.met)}</select>`)}</div>`:''}<p class="hint" style="margin-top:8px">${Math.abs(dif)>.001?'Se registra un recibo por la diferencia.':'El total no cambió: los pagos quedan igual.'}</p></section>`}
  const n=S.pagos.filter(p=>p.compra===o.id&&p.estado==='VIGENTE').length,pend=o.cuotas.filter(q=>q.estado==='PENDIENTE').length,pv=PV(o.prov),lim=pv&&S.rol==='DUENO'&&deudaProv(pv.id,o.id)+k.saldo>pv.limite+.001;
  return `<section class="sec"><h2>Pago <span class="hint">a crédito · no se cambia al corregir</span></h2><div class="kv"><span>Ya pagado (${n} pago${n===1?'':'s'})</span><b>${fm(o.pagado)}</b><span>Total corregido</span><b>${fm(k.total)}</b><span>Saldo nuevo</span><b>${fm(Math.max(0,k.saldo))}</b></div><p class="hint" style="margin-top:8px">${pend?`El saldo nuevo se reparte en ${pend===1?'la cuota pendiente':'las '+pend+' cuotas pendientes'}; las fechas no cambian.`:'Todas las cuotas estaban pagadas: si queda saldo, se crea una cuota a 30 días.'}</p>${lim?`<label class="chk"><input type="checkbox" data-b="cf.okLim" ${c.okLim?'checked':''}> Como dueño, autorizo pasar el límite de crédito</label>`:''}</section>`;
}

/* ---------- navegación ---------- */
/* menú: Inicio y dos grupos desplegables; «inventario:tab» abre esa pestaña de Inventario */
const NAV=[['inicio','Inicio'],['inv','Inventario',[['productos','Productos'],['prod','Nuevo producto'],['categs','Categorías'],['inventario:stock','Stock'],['inventario:movs','Movimientos'],['inventario:lotes','Lotes'],['inventario:lm','Líneas y marcas']]],['com','Compras',[['compras','Compras'],['compra','Nueva compra'],['ocs','Órdenes de compra'],['oc','Nueva orden de compra'],['cxp','Cuentas por pagar'],['provs','Proveedores']]],['mejoras','Mejoras reportadas']];
function navOn(k){const v=S.view,[a,tab]=k.split(':'),nuevo=(v==='prod'&&!S.pf?.id)||(v==='rev'&&S.rv==='pf')||(v==='listo'&&!!S.done?.nuevo);
  if(a==='oc')return v==='oc'&&!S.of?.id;if(a==='ocs')return v==='ocs'||(v==='oc'&&!!S.of?.id);
  if(a==='inventario')return v==='inventario'&&S.inv.tab===tab;if(a==='prod')return nuevo;
  if(a==='productos')return !nuevo&&['productos','prod','lleg','rev','listo'].includes(v);if(a==='compras')return v==='compras'||v==='compraVer';return v===a}
let navHTML=()=>{ /* let: la alternativa C (c/menu.js) la reemplaza por su barra de arriba */ const bs=S.compras.filter(c=>c.estado==='BORRADOR').length,dr=S.drafts.length,bd=n=>n?`<span class="bd">${n}</span>`:'';
  return NAV.map(([k,t,sub])=>{if(!sub)return `<a href="#" class="${navOn(k)?'on':''}" data-a="go" data-v="${k}">${t}${k==='mejoras'?bd(S.mej.filter(r=>!r.rev).length):''}</a>`;const open=!S.navc[k];
    return `<button class="grp ${sub.some(([x])=>navOn(x))?'on':''}" data-a="navTog" data-k="${k}" aria-expanded="${open}"><span>${t}</span><span class="car" aria-hidden="true">▾</span></button>${open?`<div class="sub">${sub.map(([x,l])=>`<a href="#" class="${navOn(x)?'on':''}" data-a="navGo" data-v="${x}">${l}${x==='compras'?bd(bs):x==='prod'?bd(dr):''}</a>`).join('')}</div>`:''}`}).join('')};
A.navTog=t=>{S.navc[t.dataset.k]=!S.navc[t.dataset.k]};
A.navGo=t=>{const[v,tab]=t.dataset.v.split(':');if(v==='inventario')S.inv.tab=tab;go({view:v})};
const EYE='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>';
const eyeBtn=p=>`<button class="eye" data-a="go" data-v="prod" data-id="${p.id}" aria-label="Ver la ficha de ${esc(p.n)}" title="Ver la ficha">${EYE}</button>`;
const viewGroup=v=>({prod:'productos',lleg:'productos',rev:'productos',listo:'productos',compra:'compras',compraVer:'compras'}[v]||v);
/* demo: un producto nuevo sin nombre ni llegada no se guarda en «Registros sin terminar» (quedaban registros vacíos) */
const regVacio=f=>!String(f.n||'').trim()&&!(f.lleg||[]).some(l=>num(l.q)>0||num(l.costo)>0);
function go(to){
  if(S.pf&&!S.pf.id&&S.pf.tipo==='PRODUCTO'&&S.pf.dirty&&!S.pf._did&&regVacio(S.pf))S.pf.dirty=false;
  const reg=!!S.pf&&!S.pf.id&&S.pf.tipo==='PRODUCTO'&&S.pf.dirty&&(S.view==='prod'||S.view==='rev'&&S.rv==='pf');
  const dirty=!reg&&(((S.view==='prod'||S.view==='rev'&&S.rv==='pf')&&S.pf?.dirty)||((S.view==='lleg'||S.view==='rev'&&S.rv==='lg')&&S.lg?.dirty)||(S.view==='compra'&&S.cf?.dirty&&(S.cf.lines.length||S.cf.prov))||(S.view==='oc'&&S.of?.dirty));
  if(reg&&!to.force){guardarReg();toast('Tu avance quedó guardado: lo retomas desde Inicio › Registros sin terminar.')}
  if(dirty&&!to.force){S.modals.push({type:'leave',to});return}
  S.modals=[];S.guia=false;S.nm=false;S.dropOpen=null;
  /* la compra registrada es un documento: se abre en el visor (como el estado de cuenta), encima de donde estabas;
     si venías de la ventana de la compra (confirmar, corregir o cancelar), esa ventana se cierra primero */
  if(to.view==='compraVer'){const v=S.view==='compra'||S.view==='compraVer'||!V[S.view]?baseV():S.view;
    if(v!==S.view){if(!WINV[v])S.base=null;S.view=v;window.scrollTo(0,0)}
    S.cid=+to.cid;S.modals=[{type:'pdf',k:'cv',cid:+to.cid,fmt:'INT'}];return}
  if(to.view==='prod'){S.pf=to.did?S.drafts.find(d=>d._did===to.did):loadPf(to.pid,to.preset);S.pid=to.pid||null;S.ptab='info'}
  else if(to.view==='compra'){const b=to.cid&&S.compras.find(x=>x.id==to.cid);S.cf=b?{...clone(b),dirty:false,q:''}:nuevaCf(to.preset||{});if(!b)S.focus='#cf-prov'}
  else if(to.view==='lleg'){const p=P(to.pid),pa=PA(p.id);S.lg={pid:p.id,lleg:[newLleg({costo:pa?.ult?inp(pa.ult):'',mg:inp(r2(pa?.margen??p.margen))})],pm:'REC',pv:'',epv:'',mEx:pa&&pa.precio>0&&pa.prom>0?inp(r2((pa.precio/pa.prom-1)*100)):'',dirty:false,tried:false};S.focus='[data-b="lg.lleg.0.prov"]'}
  else if(to.view==='oc'){const o=to.cid&&S.ocs.find(x=>x.id==to.cid);S.of=o?{...clone(o),lines:o.lines.map(l=>({pid:l.pid,q:inp(num(l.q)),costo:num(l.costo)?inp(num(l.costo)):''})),q:'',dirty:false,err:''}:{id:null,num:'',estado:'',prov:'',fecha:HOY,entrega:addD(HOY,7),obs:'',lines:[],q:'',dirty:false,err:''};if(!o)S.focus='#of-prov'}
  if(WINV[to.view]){if(!WINV[S.view])S.base=S.view}else S.base=null;
  S.view=to.view;window.scrollTo(0,0);
}
A.go=t=>{go({view:t.dataset.v,pid:t.dataset.id?+t.dataset.id:null,cid:t.dataset.cid?+t.dataset.cid:null,preset:t.dataset.m?{modo:t.dataset.m}:null})};
A.nuevaCompra=()=>go({view:'compra'});
A.nuevoProd=t=>go({view:'prod',preset:t.dataset.m?{modo:t.dataset.m}:null});
M.leave=m=>{const corr=S.view==='compra'&&!!S.cf?.edit,comp=S.view==='compra'&&!corr;return{title:corr?'¿Salir sin guardar la corrección?':comp?'¿Qué hacemos con esta compra?':'Tienes cambios sin guardar',cls:'sm',body:`<p>${corr?'Si sales, la corrección se pierde y la compra queda como estaba.':comp?'Si la guardas en preparación, la puedes terminar después desde Inicio o Compras. No mueve stock ni dinero.':'Si sales ahora, se pierden los cambios de esta ficha.'}</p>`,foot:`<button class="btn" data-a="close">Seguir aquí</button><button class="btn" data-a="leaveDiscard">Descartar cambios</button>${comp?'<button class="btn pri" data-a="leaveSave">Guardar en preparación</button>':''}`}};
A.leaveDiscard=()=>{const m=S.modals.pop();go({...m.to,force:1})};
A.leaveSave=()=>{const m=S.modals.pop();guardarBorrador();go({...m.to,force:1})};
/* ---------- ventanas sobrepuestas (como en SIESAM): registrar o ver un producto, una compra o una orden ---------- */
const WINV={prod:'productos',lleg:'productos',rev:'productos',listo:'productos',compra:'compras',oc:'ocs'};
const baseV=()=>S.base&&!WINV[S.base]&&V[S.base]?S.base:WINV[S.view]||'inicio';
A.winClose=()=>go({view:baseV()});
const wTitle=()=>{const v=S.view,f=S.pf;
  if(v==='prod')return f&&f.id?'Inventario › Producto · '+P(f.id).n:'Inventario › Nuevo '+({SERVICIO:'servicio',KIT:'kit'}[f?.tipo]||'producto');
  if(v==='lleg')return 'Inventario › Agregar cantidad · '+P(S.lg.pid).n;
  if(v==='rev')return S.rv==='pf'?'Inventario › Nuevo producto · sus compras':'Inventario › Agregar cantidad · sus compras';
  if(v==='listo')return 'Inventario › Registro terminado';
  if(v==='compra')return 'Compras › '+(S.cf?.edit?'Corregir compra':S.cf?.id?'Compra en preparación':'Nueva compra');
  if(v==='oc')return 'Compras › '+(S.of?.id?'Orden '+S.of.num:'Nueva orden de compra');return ''};
/* buscador de productos con «recientes» al tocarlo */
const recientes=(alm,skip=[])=>{const ids=[];S.movs.slice().reverse().forEach(m=>{if(m.alm==alm&&m.q>0&&!ids.includes(m.pid)&&!skip.includes(m.pid))ids.push(m.pid)});S.prods.forEach(p=>{if(!ids.includes(p.id)&&!skip.includes(p.id))ids.push(p.id)});return ids.map(P).filter(p=>p&&p.tipo==='PRODUCTO'&&p.activo).slice(0,6)};
const dropList=(res,q,raw,alm,act,nw)=>`<div class="dropl" role="listbox"><div class="dlh">${q?(res.length?'Coincidencias':'Sin coincidencias'):'Recientes · escribe para buscar'}</div>${res.map(p=>{const pa=PA(p.id,alm);return `<button data-a="${act}" data-id="${p.id}"><span><b>${esc(p.n)}</b> <span class="mono">${p.cod}</span><br><span class="hint">${esc(nmOf(S.categs,p.categ))} · ${esc(nmOf(S.marcas,p.marca))}</span></span><span class="hint r">hay ${pa?fq(pa.stock):0} ${esc(uab(p.uni))}${pa?.ult?'<br>últ. costo '+fm(pa.ult):''}</span></button>`}).join('')}${nw?`<button class="new" data-a="${nw}">+ ${q?`Crear «${esc(raw.trim())}» como producto nuevo`:'Producto nuevo'}</button>`:''}</div>`;
/* lotes que formaron un precio (historial y resumen) */
const lotesHTML=(cp,u='')=>{const L=cp.lotes||[],Q=L.reduce((a,x)=>a+x.q,0);return `<div class="scroll"><table class="tbl lt"><thead><tr><th>Lote</th><th>Proveedor</th><th class="r">Cantidad</th><th class="r">Costo c/u</th><th class="r">Margen</th><th class="r">Precio del lote</th></tr></thead><tbody>${L.map(x=>`<tr class="${x.t==='Lote existente'?'lex':''}"><td><b>${esc(x.t)}</b></td><td>${x.prov?(PV(x.prov)?.anon?'<span class="ch wait">desconocido</span>':esc(PV(x.prov)?.n||'—')):'—'}</td><td class="r">${fq(x.q)} ${u}</td><td class="r">${fm(x.c,4)}</td><td class="r">${fm(x.m)} %</td><td class="r">${fm(x.c*(1+x.m/100))}</td></tr>`).join('')}</tbody><tfoot><tr><td colspan="2">Promedio ponderado de ${L.length} lote${L.length===1?'':'s'}</td><td class="r">${fq(Q)} ${u}</td><td class="r">${cp.prom?fm(cp.prom,4):'—'}</td><td class="r">${cp.prom?fm((cp.pS/cp.prom-1)*100)+' %':''}</td><td class="r"><b>${fm(cp.pS)}</b></td></tr></tfoot></table></div><p class="hint" style="margin-top:6px">Precio de cada lote = costo × (1 + margen). El recomendado es el promedio de esos precios según la cantidad de cada lote, redondeado a 0,50.</p>`};
/* imagen del producto: se sube desde la PC (app.js la lee) */
const imgMini=p=>p.img?`<img class="pimg" src="${esc(p.img)}" alt="">`:`<span class="pimg" aria-hidden="true">${esc((p.n||'?').trim().charAt(0)||'?')}</span>`;
const imgUp=(path,val)=>`<div class="f sp2"><span>Imagen</span><div class="imgup">${val?`<img src="${esc(val)}" alt="Imagen del producto">`:'<span class="iph" aria-hidden="true">📷</span>'}<div><label class="btn sm">${val?'Cambiar imagen':'Subir imagen desde la PC'}<input type="file" accept="image/*" data-img="${path}" hidden></label>${val?` <button type="button" class="btn sm" data-a="imgDel" data-p="${path}">Quitar</button>`:''}<br><span class="hint">JPG o PNG. Se ve en la lista y en la ficha.</span></div></div></div>`;
A.imgDel=t=>{setp(t.dataset.p,'');dirtyFor(t.dataset.p)};
/* barra de la lista de productos */
A.nmTog=()=>{S.nm=!S.nm};
A.pDup=()=>{if(S.sel)go({view:'prod',preset:{dup:S.sel}})};
A.pAct=()=>{const p=P(S.sel);if(!p)return;p.activo=!p.activo;toast((p.activo?'Activado: ':'Desactivado: ')+p.n)};
A.pgGo=t=>{S.f.pg=+t.dataset.v};
ON.pg1=()=>{S.f.pg=1};
