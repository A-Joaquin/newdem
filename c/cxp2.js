/* Cuentas por pagar 2. Los filtros y los desplegables son independientes de S.cq y S.cd. */
VNOM.cxp2='Cuentas por pagar 2';
{const anterior=seed;seed=function(){
  anterior();
  S.p2={tab:'deuda',fil:'CON',q:'',plazo:'',abiertos:{},pagadas:{},pagos:{},
    desde:HOY.slice(0,4)+'-01-01',hasta:HOY,prov:'',met:''};
}}

/* Una compra puede tener cuotas en varios plazos. Cada recuadro suma solo las que le corresponden. */
const p2Plazos={deuda:'Debo en total',venc:'Vencido',sem:'Vence en 7 días',mes:'Vence en 30 días',avisos:'Para pagar pronto'};
function p2Cuentas(){
  const avisos=[],semana=addD(HOY,7),mes=addD(HOY,30);
  const filas=PVS().map(p=>{
    const r={p,...cuentaDe(p.id),sem:0,mes:0,avisos:0};
    for(const c of r.C)for(const q of c.cuotas||[]){
      if(q.estado!=='PENDIENTE'||q.saldo<=.001||q.fecha>mes)continue;
      if(q.fecha>=HOY){
        r.mes+=q.saldo;
        if(q.fecha<=semana)r.sem+=q.saldo;
      }
      if(q.fecha<=semana){avisos.push({p,c,q});r.avisos++}
    }
    return r;
  });
  avisos.sort((a,b)=>a.q.fecha.localeCompare(b.q.fecha)||a.c.id-b.c.id||a.q.n-b.q.n);
  filas.sort((a,b)=>(b.venc>.001)-(a.venc>.001)||(a.prox||'9999-12-31').localeCompare(b.prox||'9999-12-31')||a.p.n.localeCompare(b.p.n));
  return {filas,avisos};
}

function p2Resumen(filas){
  const tarjeta=(k,i,c='')=>{
    const lista=filas.filter(r=>r[k]>.001),total=r2(lista.reduce((s,r)=>s+r[k],0)),on=S.p2.tab==='deuda'&&S.p2.plazo===k;
    return tl({k:p2Plazos[k],i:k==='venc'&&total<=.001?'ok':i,c:(total>.001?c:'zero')+(on?' open':''),a:`data-a="p2Plazo" data-v="${k}" aria-pressed="${on}"`,
      v:'Bs '+fm(total),s:sN(lista.length,'proveedor')});
  };
  return `<div class="tls p2-res">${tarjeta('deuda','m','info')}${tarjeta('venc','down','down')}${tarjeta('sem','wait','wait')}${tarjeta('mes','m')}</div>`;
}
A.p2Plazo=t=>{
  const g=S.p2,k=t.dataset.v;
  g.plazo=g.tab==='deuda'&&g.plazo===k?'':k;
  g.tab='deuda';g.fil='CON';g.q='';
};
A.p2Filtro=t=>{S.p2.fil=t.dataset.v;S.p2.plazo=''};
A.p2Nueva=()=>go({view:'compra',preset:{cond:'CREDITO'}});

const p2Pagar=(c,q)=>`<button class="btn sm pri" data-a="pagarOpen" data-id="${c.id}"${q?` data-cuota="${q.n}"`:''}>Pagar</button>`;
const p2Nombre=c=>(esSaldoAnt(c)?'Saldo anterior ':'')+esc(c.num);
function p2Avisos(avisos){
  if(!avisos.length)return '';
  const items=avisos.slice(0,5).map(({c,p,q})=>{
    const d=diasEntre(HOY,q.fecha),cuando=d<0?'Vencida hace '+sN(-d,'día'):d===0?'Vence hoy':d===1?'Vence mañana':'Vence en '+sN(d,'día');
    return `<li><span><b class="${d<0?'cq-vx':'p2-ambar'}">${cuando}</b> · <b>Bs ${fm(q.saldo)}</b> · ${esc(p.n)} · ${esSaldoAnt(c)?'':'compra '}${p2Nombre(c)}${c.cuotas.length>1?' · cuota '+q.n+'/'+c.cuotas.length:''}</span>${p2Pagar(c,q)}</li>`;
  });
  return `<section class="igp p2-avisos"><div class="gh"><h2>Para pagar pronto</h2><span class="grow"></span>
    ${avisos.length>5?`<button class="lnk" data-a="p2Plazo" data-v="avisos">Ver todas (${avisos.length})</button>`:''}</div>
    <ul class="lst">${items.join('')}</ul></section>`;
}
function p2Estado(debe,vence){
  const [clase,texto]=debe<=.001?['up','Pagada']:vence&&vence<HOY?['down','Vencida']:
    vence&&vence<=addD(HOY,7)?['wait','Vence pronto']:['m','Al día'];
  return `<span class="ch ${clase}">${texto}</span>`;
}

/* La misma cabecera da el rótulo de cada dato en la tarjeta de celular. */
function p2Tabla(cab,filas,vacio,clase){
  const celda=(tag,h,v)=>`<${tag}${h.startsWith('#')?' class="r"':''}${tag==='td'?` data-l="${h.replace(/^#/,'')}"`:''}>${v}</${tag}>`;
  const head=cab.map(h=>celda('th',h,h.replace(/^#/,'')||'<span class="vh">Acciones</span>')).join('');
  const body=filas.map(({attrs='',datos,detalle})=>`<tr ${attrs}>${datos.map((v,i)=>celda('td',cab[i],v)).join('')}</tr>
    ${detalle?`<tr class="p2-det"><td colspan="${cab.length}">${detalle}</td></tr>`:''}`).join('');
  return `<div class="${clase==='p2-interna'?'p2-interior':'scroll'}"><table class="tbl stack p2-tab ${clase}"><thead><tr>${head}</tr></thead>
    <tbody>${body||`<tr><td class="empty" colspan="${cab.length}">${vacio}</td></tr>`}</tbody></table></div>`;
}
const p2Tog=(k,id,on,txt)=>`<button class="lnk" data-a="p2Tog" data-k="${k}" data-id="${id}" aria-expanded="${!!on}">${txt} <span aria-hidden="true">${on?'▴':'▾'}</span></button>`;
A.p2Tog=t=>{const {k,id}=t.dataset,g=S.p2[k];g[id]=!g[id]};

/* Un recibo puede cubrir varias cuotas de una compra. Mostrarlo una sola vez con el importe aplicado aquí. */
function p2Recibos(lista,c){
  const cab=['Fecha del pago','Recibo n.º',...(!c?['Proveedor','Compras']:[]),'Método','N.º de transferencia o cheque','#Monto (Bs)','Registró',''];
  const filas=lista.map(r=>{
    const an=r.estado==='ANULADO',compras=[...new Set(r.P.map(x=>x.c))];
    const monto=c?r2(r.P.reduce((s,x)=>s+(x.c===c?x.p.monto:0),0)):r.monto;
    const enlace=`<button class="lnk" data-a="recOpen" data-n="${r.num}">${esc(r.num)}</button>`;
    return {attrs:an?'class="p2-an"':'',datos:[
      fh(r.fecha,r.hora),enlace+(an?' <span class="ch m">anulado</span>':''),
      ...(!c?[esc(PV(r.prov)?.n),compras.map(x=>p2Nombre(x)+(esSaldoAnt(x)?'':' · '+esc(docTxt(x)))).join('<br>')]:[]),
      MP[r.met],(esc(r.ref)||'—')+fotoMini(r.fp),
      `<b>${fm(monto)}</b>${c&&compras.length>1?`<br><span class="hint">de ${fm(r.monto)}</span>`:''}`,
      esc(r.por),S.rol==='DUENO'&&!an?`<button class="btn sm danger" data-a="recAnular" data-n="${r.num}">Anular</button>`:''
    ]};
  });
  return p2Tabla(cab,filas,'No hay pagos con estos filtros.',c?'p2-interna':'p2-hechos');
}
function p2Hechos(){
  const g=S.p2,lista=recibos().filter(r=>(!g.desde||r.fecha>=g.desde)&&(!g.hasta||r.fecha<=g.hasta)&&
    (!g.prov||r.prov==g.prov)&&(!g.met||r.met===g.met)).sort(ordRec).reverse();
  const vigentes=lista.filter(r=>r.estado==='VIGENTE');
  return `<div class="bar clf">
    <label class="cld"><span>Desde</span><input type="date" data-b="p2.desde" value="${esc(g.desde)}" max="${HOY}"></label>
    <label class="cld"><span>Hasta</span><input type="date" data-b="p2.hasta" value="${esc(g.hasta)}" max="${HOY}"></label>
    <select data-b="p2.prov" aria-label="Proveedor">${opts(PVS().map(p=>[p.id,p.n]),g.prov,'Todos los proveedores')}</select>
    <select data-b="p2.met" aria-label="Método de pago">${opts(Object.entries(MP),g.met,'Todos los métodos')}</select>
  </div><p class="p2-total">${sN(vigentes.length,'pago')} · <b>Bs ${fm(vigentes.reduce((s,r)=>s+r.monto,0))}</b>${lista.length>vigentes.length?' · Los anulados no suman.':''}</p>${p2Recibos(lista)}`;
}

function p2Compras(r,rec){
  const id=r.p.id,g=S.p2,ver=g.pagadas[id],cab=['Fecha','Compra','Vence','Estado','#Importe','#Pagado','#Debe',''];
  const lista=r.C.filter(c=>ver||c.saldo>.001).sort((a,b)=>(a.saldo<=.001)-(b.saldo<=.001)||limDe(a).localeCompare(limDe(b))||a.id-b.id);
  const filas=lista.map(c=>{
    const q=proxQ(c),pagos=rec.filter(x=>x.P.some(y=>y.c===c)),on=g.pagos[c.id],sa=esSaldoAnt(c);
    const link=`<button class="lnk" data-a="go" data-v="compraVer" data-cid="${c.id}">${p2Nombre(c)}</button>`;
    return {attrs:`class="p2-compra" data-id="${c.id}"`,datos:[
      fd(c.fecha),`${link}${sa?'':`<br><span class="hint">${esc(docTxt(c))}</span>`}
        ${pagos.length?'<br>'+p2Tog('pagos',c.id,on,sN(pagos.length,'pago')):''}`,
      fd(limDe(c))+(q&&c.cuotas.length>1?`<br><span class="hint">cuota ${q.n}/${c.cuotas.length}</span>`:''),
      p2Estado(c.saldo,q?.fecha),fm(c.total),fm(c.pagado),`<b>${fm(c.saldo)}</b>`,
      `<div class="acts">${c.saldo>.001?p2Pagar(c,q):''}${sa?p2AnularBtn(c):''}</div>`
    ],detalle:on&&pagos.length?p2Recibos(pagos,c):''};
  });
  return `<div class="gh"><h2>Compras · ${esc(r.p.n)}</h2><span class="grow"></span>
    <label class="chk"><input type="checkbox" data-b="p2.pagadas.${id}" ${ver?'checked':''}> Ver también las pagadas</label></div>
    ${p2Tabla(cab,filas,ver?'Sin compras a crédito.':'No hay compras pendientes.','p2-interna')}`;
}

function p2Lista(filas){
  const g=S.p2,q=norm(g.q),sinDeuda=!filas.some(r=>r.deuda>.001);
  const lista=filas.filter(r=>(g.fil==='TODOS'||(g.fil==='CON'?r.deuda>.001:r.deuda<=.001))&&(!g.plazo||r[g.plazo]>.001)&&
    (!q||norm([r.p.n,r.p.nit,r.p.cel,celD(r.p.cel)].join(' ')).includes(q)||r.C.some(c=>norm(c.num+' '+docTxt(c)).includes(q))));
  const rec=lista.some(r=>g.abiertos[r.p.id])?recibos().sort(ordRec).reverse():[];
  const filasProv=lista.map(r=>{
    const {p}=r,on=g.abiertos[p.id],sa=r.C.filter(c=>esSaldoAnt(c)&&(c.saldo>.001||g.pagadas[p.id]||!r.nSal));
    const contacto=`${esc(p.td||'NIT')} ${esc(p.nit)||'—'} · Cel. ${esc(p.cel)||'—'}`;
    return {attrs:`class="click p2-prov${on?' p2-abierto':''}" data-a="p2Tog" data-k="abiertos" data-id="${p.id}"`,
      datos:[
        `${p2Tog('abiertos',p.id,on,esc(p.n))}<br><span class="hint">${contacto}</span>${sa.map(c=>`<br><span class="hint">${p2Nombre(c)}</span>`).join('')}`,
        r.nSal,`${fd(r.prox)} ${r.C.length?p2Estado(r.deuda,r.prox):''}`,
        r.venc>.001?`<b class="cq-vx">${fm(r.venc)}</b>`:'—',`<b>${fm(r.deuda)}</b>`,
        `<div class="acts">${r.nSal?`<button class="btn pri" data-a="p2Proveedor" data-id="${p.id}">Pagar</button>`:''}
        <button class="btn" data-a="ectaOpen" data-id="${p.id}">Estado de cuenta</button></div>`
      ],detalle:on?p2Compras(r,rec):''};
  });
  const barra=`<div class="tbar p2-filtros">${seg('p2Filtro','',[['CON','Con deuda'],['TODOS','Todos'],['SIN','Sin deuda']],g.fil)}
    <input type="search" id="p2-q" data-b="p2.q" value="${esc(g.q)}" placeholder="Proveedor, NIT, celular, compra o factura…" aria-label="Buscar proveedor, NIT, celular, compra o factura">
    ${g.plazo?`<span class="p2-filtro">${p2Plazos[g.plazo]} · <button class="lnk" data-a="p2Plazo" data-v="">Quitar filtro</button></span>`:''}</div>`;
  if(sinDeuda&&g.fil==='CON')return barra+`<div class="empty"><p>Aquí aparecen las compras que registras a crédito. Hoy no le debes a ningún proveedor.</p>
    <button class="btn pri" data-a="p2Nueva">Registrar compra a crédito</button></div>`;
  return barra+p2Tabla(['Proveedor','#Compras pendientes','Próximo vencimiento','#Vencido (Bs)','#Debe (Bs)',''],filasProv,
    'No hay proveedores con estos filtros.','p2-lista');
}
V.cxp2=()=>{
  const {filas,avisos}=p2Cuentas(),tab=S.p2.tab;
  return `<div class="ph p2-cab"><h1>Cuentas por pagar</h1><div class="acts">
    <button class="btn" data-a="infgOpen">Informe general</button>
    ${S.rol==='DUENO'?'<button class="btn" data-a="p2Saldo">Cargar saldo anterior</button>':''}</div></div>
    ${p2Resumen(filas)}${tab==='deuda'?p2Avisos(avisos):''}
    <div class="tabs">${[['deuda','Por pagar'],['hechos','Pagos hechos']].map(([v,l])=>`<button class="${tab===v?'on':''}" data-a="cqSet" data-p="p2.tab" data-v="${v}">${l}</button>`).join('')}</div>
    ${tab==='deuda'?p2Lista(filas):p2Hechos()}`;
};

/* Los mismos formularios y acciones de pago. El aviso puede apuntar a una cuota concreta. */
A.p2Proveedor=t=>{
  const pendientes=credDe(+t.dataset.id).filter(c=>c.saldo>.001);
  if(pendientes.length===1)A.pagarOpen({dataset:{id:pendientes[0].id}});
  else A.pgProvOpen(t);
};
{const abrir=A.pagarOpen;A.pagarOpen=t=>{
  if(S.view!=='cxp2')return abrir(t);
  const c=S.compras.find(x=>x.id==t.dataset.id);
  if(!c||c.estado!=='VIGENTE'||c.saldo<=.001)return;
  const q=c.cuotas.find(x=>x.n==t.dataset.cuota&&x.estado==='PENDIENTE')||proxQ(c);
  abrir(t);
  const m=S.modals.at(-1);m.v2=true;
  if(q){m.d.cuota=String(q.n);ON.cuota()}
}}

/* El tipo SA se puede leer en los documentos existentes sin ofrecerlo en las listas de tipos de compra. */
Object.defineProperty(TC,'SA',{value:'Saldo anterior',enumerable:false});
A.p2Saldo=()=>{
  if(S.rol!=='DUENO')return;
  S.modals.push({type:'p2Saldo',prov:'',monto:'',fecha:HOY,vence:'',nota:'',err:{}});
  S.focus='#p2-prov';
};
M.p2Saldo=m=>{
  const b=k=>`modals.${S.modals.indexOf(m)}.${k}`,e=m.err;
  return {title:'Cargar saldo anterior',cls:'sm',body:`<p class="hint">Para deudas de antes de usar el sistema. No se agrega mercadería.</p>
    <div class="cq-form">
      ${cqRow('Proveedor',`<select id="p2-prov" aria-label="Proveedor" data-b="${b('prov')}">${provOpts(m.prov)}</select>
        <button class="link" data-a="provNew" data-for="${b('prov')}">+ Nuevo proveedor</button>`,{req:1,err:e.prov})}
      ${cqRow('Monto (Bs)',`<input class="num" aria-label="Monto (Bs)" inputmode="decimal" data-b="${b('monto')}" value="${esc(m.monto)}" placeholder="0,00">`,{req:1,err:e.monto})}
      ${cqRow('Fecha de la deuda',`<input type="date" aria-label="Fecha de la deuda" data-b="${b('fecha')}" value="${esc(m.fecha)}" max="${HOY}">`,{req:1,err:e.fecha})}
      ${cqRow('Vence',`<input type="date" aria-label="Vence" data-b="${b('vence')}" value="${esc(m.vence)}" min="${esc(m.fecha)}">`,{req:1,err:e.vence})}
      ${cqRow('Nota',`<input aria-label="Nota" data-b="${b('nota')}" value="${esc(m.nota)}" placeholder="Deuda de antes del sistema">`,{hint:'Opcional'})}
    </div>`,foot:'<button class="btn" data-a="close">Cancelar</button><button class="btn pri" data-a="p2Guardar">Guardar saldo anterior</button>'};
};
A.p2Guardar=()=>{
  const m=S.modals.at(-1);
  if(S.rol!=='DUENO'||m?.type!=='p2Saldo')return;
  const e=m.err={},p=PV(m.prov),total=r2(num(m.monto)),fecha=m.fecha;
  if(!p||p.anon)e.prov='Elige el proveedor.';
  if(!/^(?:\d+([.,]\d{1,2})?|\d{1,3}(?:\.\d{3})+,\d{1,2})$/.test(m.monto.trim())||!Number.isSafeInteger(Math.round(total*100))||total<=0)
    e.monto='Escribe un monto mayor que cero, por ejemplo 125,50.';
  if(!fecha||fecha>HOY)e.fecha='Elige hoy o una fecha anterior.';
  if(!m.vence)e.vence='Elige la fecha de vencimiento.';
  else if(m.vence<fecha)e.vence='El vencimiento no puede ser anterior a la deuda.';
  if(Object.keys(e).length)return;
  const por=ROL[S.rol],n=(S.seq.sa||0)+1;
  S.seq.sa=n;
  const c={id:++S.seq.id,ini:true,num:'SA-'+pad(n),estado:'VIGENTE',prov:p.id,tc:'SA',nc:'',fecha,
    obs:m.nota.trim(),por,reg:{por,en:HOY,hora:ahora()},cond:'CREDITO',lines:[],gastos:[],cps:[],
    sub:total,desc:0,total,pagado:0,saldo:total,cuotas:[{n:1,fecha:m.vence,monto:total,saldo:total,estado:'PENDIENTE'}]};
  S.compras.push(c);
  S.modals.pop();
  Object.assign(S.p2,{tab:'deuda',fil:'CON',q:'',plazo:''});
  S.p2.abiertos[p.id]=true;
  toast('Saldo anterior '+c.num+' guardado · Bs '+fm(total));
};

const p2ConPagos=c=>S.pagos.some(p=>p.compra===c.id&&p.estado==='VIGENTE');
const p2AnularBtn=c=>S.rol!=='DUENO'?'':p2ConPagos(c)?'<span class="hint">Para anular, primero anula los pagos.</span>':
  `<button class="btn sm danger" data-a="p2Anular" data-id="${c.id}">Anular</button>`;
/* «Ver» de la versión 1 y el enlace de la 2 abren la deuda sin acciones de inventario. */
{const anterior=A.go;A.go=t=>{
  if(t.dataset.v==='compraVer'){
    const c=S.compras.find(x=>x.id==t.dataset.cid);
    if(esSaldoAnt(c)){S.modals.push({type:'p2Ver',cid:c.id});return}
  }
  anterior(t);
}}
M.p2Ver=m=>{
  const c=S.compras.find(x=>x.id===m.cid);
  return {title:'Saldo anterior '+c.num,cls:'sm',body:`<div class="cq-form">
    ${cqRow('Proveedor',esc(PV(c.prov)?.n))}${cqRow('Fecha de la deuda',fd(c.fecha))}
    ${cqRow('Vence',fd(limDe(c))+' '+p2Estado(c.saldo,limDe(c)))}
    ${cqRow('Importe','Bs '+fm(c.total))}${cqRow('Pagado','Bs '+fm(c.pagado))}${cqRow('Debe','Bs '+fm(c.saldo))}
    ${c.obs?cqRow('Nota',esc(c.obs)):''}</div>`,
    foot:`<button class="btn" data-a="close">Cerrar</button>${p2AnularBtn(c)}${c.saldo>.001?p2Pagar(c):''}`};
};
A.p2Anular=t=>{
  const c=S.compras.find(x=>x.id==t.dataset.id);
  if(S.rol!=='DUENO'||!esSaldoAnt(c)||c.estado!=='VIGENTE'||p2ConPagos(c))return;
  if(S.modals.at(-1)?.type==='p2Ver')S.modals.pop();
  S.modals.push({type:'p2Anular',cid:c.id,motivo:'',err:''});S.focus='#p2-mot';
};
M.p2Anular=m=>{
  const c=S.compras.find(x=>x.id===m.cid);
  return {title:'Anular saldo anterior '+c.num,cls:'sm',
    body:`<p>Se quitarán Bs ${fm(c.saldo)} de la deuda con ${esc(PV(c.prov)?.n)}.</p>
      ${F('¿Por qué se anula?',`<input id="p2-mot" data-b="modals.${S.modals.indexOf(m)}.motivo" value="${esc(m.motivo)}">`,{req:1,err:m.err})}`,
    foot:'<button class="btn" data-a="close">Volver</button><button class="btn danger" data-a="p2AnularDo">Anular saldo anterior</button>'};
};
A.p2AnularDo=()=>{
  const m=S.modals.at(-1),c=S.compras.find(x=>x.id===m?.cid);
  if(S.rol!=='DUENO'||m?.type!=='p2Anular'||!esSaldoAnt(c)||c.estado!=='VIGENTE')return;
  if(p2ConPagos(c)){m.err='Primero anula los pagos.';return}
  A.anularDo();
};
