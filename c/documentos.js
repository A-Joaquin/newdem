/* El visor y los cuatro diseños comparten los mismos datos de la operación.
   Todos los textos llegan sin HTML. Cada diseño escapa al insertar en la hoja. */
const DOC_FMT={
  siesam:{n:'Como SIESAM',render:docSiesam},
  chatgpt:{n:'Propuesta de ChatGPT',render:docChatGPT},
  factura:{n:'Estilo factura',render:docFactura}
};
function docFormato(){
  let f=S.docFmt;
  if(!f)try{f=localStorage.getItem('mr.docFmt')}catch{}
  S.docFmt=Object.hasOwn(DOC_FMT,f)?f:'siesam';
  return S.docFmt;
}
ON.docFmt=t=>{
  S.docFmt=t.value;
  try{localStorage.setItem('mr.docFmt',docFormato())}catch{}
};
function docPresentar(d,acciones=''){
  const f=docFormato(),lista=Object.entries(DOC_FMT).map(([k,v])=>[k,v.n]);
  return {html:DOC_FMT[f].render(d),opts:acciones+
    `<label class="pv-formato">Formato <select aria-label="Formato" data-b="docFmt" data-on="docFmt">${opts(lista,f)}</select></label>`};
}

const docTitulos={venta:'NOTA DE VENTA',entrega:'NOTA DE ENTREGA',cot:'COTIZACIÓN',
  dev:'NOTA DE DEVOLUCIÓN',cobro:'RECIBO DE COBRO',cuenta:'ESTADO DE CUENTA'};
const docCol=(k,t,al='l',w='')=>({k,t,al,w});
const docBs=n=>'Bs '+fm(n);
const docTotal=(t,n,fuerte=false)=>[t,docBs(n),fuerte];
const docNombre=k=>k?vNombre(k)||k:'';
const docPagos=x=>Object.entries(x.pagos||{}).map(([met,p])=>[vMetodos[met]||met,docBs(p.monto),
  [p.banco,p.ref&&'Comprobante N.º '+p.ref].filter(Boolean).join(' · ')]);
function docBase(tipo,x,origen=x,c=vCliente(origen.cliente)){
  const usuario=tipo==='cobro'?x.por:docNombre(tipo==='dev'?x.por:origen.usuario);
  return {tipo,titulo:docTitulos[tipo],num:String(x.num||''),fecha:fd(x.fecha),hora:(x.hora||'').slice(0,5),
    sello:['ANULADA','ANULADO'].includes(x.estado)?x.estado:'',
    emisor:{n:EMP.n,nit:EMP.nit,dir:EMP.dir,tel:EMP.tel||'',cel:EMP.cel,ciudad:EMP.ciu,sucursal:origen.alm?almN(origen.alm):''},
    cliente:{n:origen.nombre||c?.n||'',codigo:String(c?.codigo??c?.id??''),razon:origen.razon||c?.razon||'',
      doc:String(origen.nit||c?.nit||''),dir:c?.dir||'',cel:origen.cel||c?.cel||'',tel:c?.tel||'',correo:c?.correo||''},
    datos:[],cols:[],filas:[],totales:[],son:'',pagos:[],notas:[],firmas:[],pie:usuario?'Atendido por '+usuario:''};
}
function docProductos(tipo,v){
  const d=docBase(tipo,v),entrega=tipo==='entrega',vendedor=docNombre(v.vendedor);
  d.cols=[docCol('item','N.º','c','5%'),docCol('cod','Código','l','12%'),docCol('desc','Descripción'),
    docCol('unidad','Unid.','c',entrega?'16%':'10%'),docCol('q',entrega?'Cantidad':'Cant.','r',entrega?'16%':'10%')];
  d.filas=v.lines.map((l,i)=>({item:String(i+1),cod:String(l.cod??''),
    desc:[l.n,l.marca!=='—'&&l.marca,l.nota].filter(Boolean).join(' · '),unidad:l.unidad,q:fq(l.q)}));
  if(v.obs)d.notas.push(v.obs);
  if(d.sello&&v.motivo)d.notas.push(d.sello+' · '+v.motivo);
  if(entrega){
    d.datos=[['Nota de venta N.º',v.num],['Fecha de entrega',fd(v.entrega||v.entregada?.fecha||v.fecha)],
      ['Almacén',d.emisor.sucursal],['Vendedor',vendedor]];
    d.totales=[['Total de ítems',fq(v.lines.length),false],['Total de unidades',fq(v.lines.reduce((a,l)=>a+Number(l.q),0)),true]];
    d.firmas=['Entregué conforme','Recibí conforme','Encargado de almacén','Vo. Bo.'];
    return d;
  }
  d.cols.push(docCol('pu','P. unit.','r','12%'),docCol('dto','Dto.','r','10%'),docCol('importe','Importe','r','14%'));
  v.lines.forEach((l,i)=>Object.assign(d.filas[i],{pu:fm(l.pu),dto:fm(l.dl),importe:fm(l.sub)}));
  d.totales=[docTotal('Subtotal',v.sub),docTotal('Descuento',-v.dg||0)];
  if(v.factura)d.totales.push(docTotal('Recargo '+fq(v.tasa)+' %',v.recargo));
  d.totales.push(docTotal('TOTAL',v.total,true));
  d.son='SON: '+enLetras(v.total).toUpperCase();
  if(tipo==='cot'){
    const estado=cotEstado(v);
    if(['Anulada','Vencida','Perdida'].includes(estado))d.sello=estado.toUpperCase();
    d.datos=[['Validez',sN(v.validez,'día')],['Vence',fd(v.venc)],['Forma de pago',v.forma],
      ['Precios con factura',v.factura?'Sí':'No'],['Referencia',v.ref],['Garantía',v.garantia],
      ['Cotizó',docNombre(v.usuario)],['Vendedor',vendedor],['Estado',estado]];
    if(v.motivo)d.notas.push(estado+' · '+v.motivo);
    d.notas.push('Gracias por su preferencia. Esta cotización no reserva stock; los precios rigen hasta el '+fd(v.venc)+
      (v.factura?' e incluyen el recargo con factura':'')+'.');
  }else{
    d.datos=[['Forma de pago',v.credito?'Crédito':'Contado'],['Vendedor',vendedor],['Usuario/cajero',docNombre(v.usuario)],
      ['Almacén',d.emisor.sucursal],['Factura',v.factura?'Sí · N.º '+(v.nf||'pendiente'):'No'],
      ['Vence',v.credito&&fd(v.venc)],['Entrega pendiente',!d.sello&&v.entrega&&fd(v.entrega)]];
    d.totales.push(docTotal(v.credito?'Adelanto':'Pagado',r2(v.total-(v.credito||0))));
    if(v.credito)d.totales.push(docTotal('Saldo',v.saldo,true));
    if(v.cambio)d.totales.push(docTotal('Cambio',v.cambio));
    d.pagos=docPagos(v);
    for(const r of v.devols||[])d.notas.push([r.num,fd(r.fecha),devTexto(r)].join(' · '));
    d.firmas=['Entregué conforme','Recibí conforme'];
  }
  return d;
}

function docDevolucion(v,r){
  const d=docBase('dev',r,v);
  d.datos=[['Venta N.º',v.num],['Fecha de venta',fd(v.fecha)],['Motivo',r.motivo],
    ['Autorizó',docNombre(r.por)],['Tipo de venta',v.credito?'Crédito':'Contado']];
  d.cols=[docCol('cod','Código','l','13%'),docCol('desc','Descripción'),docCol('unidad','Unid.','c','12%'),
    docCol('q','Cant. devuelta','r','15%'),docCol('pu','P. unit.','r','14%'),docCol('importe','Importe','r','15%')];
  // El importe devuelto ya incorpora el prorrateo de descuento y recargo de devCalcular.
  d.filas=r.lines.map(l=>({cod:String(v.lines[l.i].cod??''),desc:l.n,unidad:l.unidad,q:fq(l.q),
    pu:fm(l.monto/l.q),importe:fm(l.monto)}));
  d.totales=[docTotal('Total devuelto',r.total,true),docTotal('Descuento de deuda',r.abono),
    docTotal('Reembolso'+(r.met?' ('+vMetodos[r.met]+')':''),r.dinero),docTotal('Saldo nuevo',r.saldo,true)];
  d.son='SON: '+enLetras(r.total).toUpperCase();
  d.firmas=['Entregó (cliente)','Recibió (almacén)'];
  return d;
}
function docReciboCliente(p){
  const c=vCliente(p.cliente),d=docBase('cobro',p,p,c),cuenta=c&&crCuenta(c);
  const ventas=new Map(cuenta?.deudas.map(v=>[String(v.id),v]));
  d.pagos=docPagos(p);
  d.datos=[['Método(s)',d.pagos.map(a=>a[0]).join(' + ')],['Banco y comprobante',d.pagos.map(a=>a[2]).filter(Boolean).join(' · ')],['Cobró',p.por]];
  d.cols=[docCol('num','Venta N.º'),docCol('fecha','Fecha de venta','c','16%'),docCol('venc','Vence','c','15%'),
    docCol('ant','Saldo anterior','r','17%'),docCol('monto','A cuenta','r','15%'),docCol('saldo','Saldo actual','r','17%')];
  d.filas=p.reparto.map(l=>{
    const v=ventas.get(String(l.id))||vRegistro(l.id);
    return {num:l.num,fecha:fd(v?.fecha),venc:fd(v?.venc),ant:fm(l.ant),monto:fm(l.monto),saldo:fm(l.saldo)};
  });
  d.totales=[docTotal('Total cobrado',p.monto,true)];
  if(cuenta)d.totales.push(docTotal('Saldo total del cliente',cuenta.saldo));
  d.son='SON: '+enLetras(p.monto).toUpperCase();
  if(d.sello)d.notas.push('Anulado el '+fd(p.anEn)+' '+p.anHora+' · '+p.anPor+' · '+p.motivo);
  d.firmas=['Recibí conforme','Entregué conforme'];
  return d;
}
function docCuentaFiltrada(c,m){
  const x=crCuenta(c);
  return {...x,deudas:x.deudas.filter(v=>m.fil==='TODAS'||v.saldo)};
}
function docEstadoCliente(x,m){
  const {c,deudas:L}=x,d=docBase('cuenta',{fecha:HOY,num:c.codigo||c.id},{},c);
  d.datos=[['Límite de crédito',docBs(vLimite(c))],['Días de crédito',String(vDias(c))],['Saldo',docBs(x.saldo)],['Vencido',docBs(x.vencido)]];
  d.cols=[docCol('fecha','Fecha','c','13%'),docCol('num','Documento','l','15%'),docCol('detalle','Detalle'),
    docCol('venc','Vence','c','13%'),docCol('cargo','Cargo','r','12%'),docCol('abono','Abono','r','12%'),docCol('saldo','Saldo','r','13%')];
  const abonado=v=>r2(crCobrado(v)+devAbono(v));
  for(const v of L){
    const detalle=[v.inicial?'Saldo inicial':'Venta a crédito',v.nf&&'Factura '+v.nf,
      v.total>v.credito&&'Total '+docBs(v.total)+' · Adelanto '+docBs(v.total-v.credito)].filter(Boolean).join(' · ');
    d.filas.push({fecha:fd(v.fecha),num:v.num,detalle,venc:fd(v.venc),cargo:fm(v.credito),
      abono:m.det?'':fm(abonado(v)),saldo:fm(m.det?v.credito:v.saldo)});
    if(!m.det)continue;
    // El saldo de cada movimiento corresponde a su venta. Evitar sumar dos veces los abonos.
    const abonos=(v.devols||[]).filter(r=>r.abono).map(r=>({r,detalle:'Devolución · '+v.num,monto:r.abono,saldo:r.saldo}));
    for(const p of (v.cobros||[]).map(crRecibo).filter(Boolean)){
      const l=p.reparto.find(a=>a.id==v.id);
      if(l)abonos.push({r:p,detalle:[v.num,p.por,vPagoTexto(p)].join(' · '),monto:l.monto,saldo:l.saldo});
    }
    abonos.sort((a,b)=>crOrden(a.r,b.r)||b.saldo-a.saldo);
    for(const a of abonos)d.filas.push({fecha:fd(a.r.fecha),num:a.r.num,detalle:a.detalle,venc:'',cargo:'',abono:fm(a.monto),saldo:fm(a.saldo)});
  }
  d.totales=[docTotal('Total cargos',crSuma(L,'credito')),docTotal('Total abonos',L.reduce((s,v)=>s+abonado(v),0)),docTotal('SALDO',x.saldo,true)];
  d.notas=['Vencido '+docBs(x.vencido)+' · '+sN(x.dias,'día')+' de mora'];
  return d;
}
// Los adaptadores del visor pueden reutilizar el registro que leyeron para WhatsApp.
function docModelo(tipo,m){
  const r=m.registro;
  let d;
  if(tipo==='dev'){
    const v=r||S.ventas.find(v=>v.devols?.some(a=>a.id==m.id));
    d=docDevolucion(v,v.devols.find(a=>a.id==m.id));
  }else if(tipo==='cuenta')d=docEstadoCliente(r||docCuentaFiltrada(vCliente(m.id),m),m);
  else if(tipo==='cobro')d=docReciboCliente(r||crRecibo(m.id));
  else d=docProductos(tipo,r||(tipo==='cot'?cotDe(m.id):vRegistro(m.id)));
  d.datos=d.datos.filter(([,v])=>v);
  return d;
}

/* Piezas de presentación. Solo los rótulos y la distribución varían entre formatos. */
const docSello=d=>d.sello?`<div class="pd-stamp">${esc(d.sello)}</div>`:'';
const docFecha=d=>[d.fecha,d.hora].filter(Boolean).join(' · ');
const docMarca=d=>`<div class="dc-marca">${LOGO}<div><b>${esc(d.emisor.n)}</b><i>Sistemas de riego</i></div></div>`;
const docContacto=e=>[e.tel&&'Tel. '+e.tel,e.cel&&'Cel. '+e.cel].filter(Boolean).join(' · ');
const docSucursal=d=>d.datos.some(([k])=>k==='Almacén')?'':d.emisor.sucursal;
const docLineas=lista=>lista.filter(Boolean).map(esc).join('<br>');
const docPares=lista=>lista.filter(([,v])=>v).map(([k,v])=>`<div><b>${esc(k)}</b> <span>${esc(v)}</span></div>`).join('');
function docClienteInfo(c){
  return [['Cliente',[c.codigo,c.n].filter(Boolean).join(' · ')],['Razón social',c.razon],['NIT/CI',c.doc],
    ['Dirección',c.dir],['Contacto',[docContacto(c),c.correo].filter(Boolean).join(' · ')]];
}
function docTabla(d,cols=d.cols){
  const celda=(tag,c,t)=>`<${tag} class="dc-${c.al}">${esc(t)}</${tag}>`;
  const filas=d.filas.map(f=>'<tr>'+cols.map(c=>celda('td',c,f[c.k])).join('')+'</tr>').join('');
  return `<table class="dc-tabla"><colgroup>${cols.map(c=>c.w?`<col style="width:${esc(c.w)}">`:'<col>').join('')}</colgroup>
    <thead><tr>${cols.map(c=>celda('th',c,c.t)).join('')}</tr></thead>
    <tbody>${filas||`<tr><td colspan="${cols.length}">Sin movimientos.</td></tr>`}</tbody></table>`;
}
function docTotales(d){
  return `<div class="dc-totales">${d.totales.map(([k,v,f])=>
    `<div${f?' class="dc-fuerte"':''}><span>${esc(k)}</span><span>${esc(v)}</span></div>`).join('')}</div>`;
}
const docSon=d=>d.son?`<p class="dc-son">${esc(d.son)}</p>`:'';
const docPagosHtml=d=>d.pagos.length?`<div class="dc-pagos">${d.pagos.map(([k,v,ref])=>
  `<p><b>${esc(k)}</b> · ${esc(v)}${ref?' · '+esc(ref):''}</p>`).join('')}</div>`:'';
const docNotas=d=>d.notas.map(n=>`<p class="dc-nota">${esc(n)}</p>`).join('');
const docFirmas=d=>d.firmas.length?`<div class="dc-firmas">${d.firmas.map(t=>`<span>${esc(t)}</span>`).join('')}</div>`:'';
const docPie=d=>d.pie?`<div class="dc-pie">${esc(d.pie)}</div>`:'';

function docSiesam(d){
  const e=d.emisor,cot=d.tipo==='cot',cuenta=d.tipo==='cuenta',cobro=d.tipo==='cobro';
  const personal=([k])=>cot&&['Cotizó','Vendedor'].includes(k);
  const cliente=`<div class="dc-cliente">${docPares(docClienteInfo(d.cliente))}</div>`;
  const empresa=`<div class="dc-empresa"><b>${esc(e.n)}</b>${docPares([['Dirección',e.dir],['NIT',e.nit],['Teléfono',e.tel],['Celular',e.cel]])}
    ${docLineas([e.ciudad,docSucursal(d)])}</div>`;
  const titulo=`<strong>${esc(d.titulo)}</strong>`;
  const datos=`<div class="dc-datos">${!cot&&!cuenta?titulo:''}
    ${docPares([[cuenta?'Código':'N.º',d.num],[cuenta?'Al':'Fecha',docFecha(d)],...d.datos.filter(a=>!personal(a))])}</div>`;
  const orden=['item','q','unidad','cod','desc','pu','dto','importe'];
  const cols=['venta','entrega','cot'].includes(d.tipo)?orden.map(k=>d.cols.find(c=>c.k===k)).filter(Boolean):d.cols;
  return `<article class="pdf fmt-siesam">${docSello(d)}
    <header class="dc-head dc-${d.tipo}">${docMarca(d)}${empresa}${cot?cliente:cuenta?titulo:''}${datos}</header>
    ${cot?'<div class="dc-centro">'+titulo+'</div>':cliente}
    ${docTabla(d,cols)}
    <div class="dc-resumen"><div>${docSon(d)}${docPagosHtml(d)}</div>${docTotales(d)}</div>
    ${cot?`<div class="dc-personal">${docPares(d.datos.filter(personal))}</div>`:''}
    <div${cot?' class="dc-centro"':''}>${docNotas(d)}</div>
    ${docFirmas(d)}${cot||cobro||d.tipo==='venta'?'':docPie(d)}</article>`;
}

function docChatGPT(d){
  const e=d.emisor,c=d.cliente;
  const [rotulo,importe]=d.tipo==='venta'&&d.totales.find(a=>a[0]==='Saldo')||d.totales.find(a=>a[2])||d.totales[0];
  return `<article class="pdf fmt-chatgpt">${docSello(d)}
    <header class="dc-head">${docMarca(d)}<div>${docLineas(['NIT '+e.nit+' · '+docContacto(e),[e.dir,e.ciudad].filter(Boolean).join(' · '),docSucursal(d)])}</div></header>
    <div class="dc-portada"><div><strong>${esc(d.titulo)}</strong>
      <div>${d.tipo==='cuenta'?'Cliente ':''}<b>${esc(d.num)}</b> <span>${esc(docFecha(d))}</span></div></div>
      <div class="dc-cifra">${esc(rotulo)}<strong>${esc(importe)}</strong></div></div>
    <div class="dc-cliente"><div><b>Cliente${c.codigo?' · '+esc(c.codigo):''}</b><strong>${esc(c.n)}</strong></div>
      <div>${docLineas([[c.razon!==c.n&&c.razon,c.doc&&'NIT/CI '+c.doc].filter(Boolean).join(' · '),c.dir,[docContacto(c),c.correo].filter(Boolean).join(' · ')])}</div></div>
    <div class="dc-datos">${docPares(d.datos)}</div>
    ${docTabla(d)}
    <div class="dc-resumen"><div>${docPagosHtml(d)}${docSon(d)}</div>${docTotales(d)}</div>
    ${docNotas(d)}${docFirmas(d)}
    <footer>${docPie(d)}<span>${esc(d.titulo)} · ${esc(d.num)}</span></footer></article>`;
}

function docFactura(d){
  const e=d.emisor,entrega=d.tipo==='entrega';
  const claves={venta:['Forma de pago','Vence','Almacén'],entrega:['Nota de venta N.º','Fecha de entrega','Almacén'],
    cot:['Forma de pago','Vence'],dev:['Tipo de venta','Venta N.º'],cobro:['Método(s)','Cobró'],cuenta:['Días de crédito','Vencido']}[d.tipo];
  const destacados=claves.map(k=>d.datos.find(a=>a[0]===k)).filter(Boolean).slice(0,entrega?3:2);
  const fila=[[d.tipo==='cuenta'?'Fecha de corte':'Fecha de emisión',docFecha(d)],destacados[0],
    !entrega&&['Moneda','Bolivianos (Bs)'],...destacados.slice(1)].filter(Boolean);
  const otros=d.datos.filter(a=>!destacados.includes(a));
  const etiquetas={item:'Item',pu:'P. unitario',q:'Cantidad',importe:'Total'};
  const cols=d.cols.map(c=>({...c,t:d.tipo==='dev'&&c.k==='q'?c.t:etiquetas[c.k]||c.t}));
  return `<article class="pdf fmt-factura">${docSello(d)}
    <header class="dc-head"><div>${docMarca(d)}${docLineas([e.dir,e.ciudad,docContacto(e),docSucursal(d)])}</div>
      <div class="dc-folio"><b>NIT ${esc(e.nit)}</b><strong>${esc(d.titulo)}</strong>
        <span>${d.tipo==='cuenta'?'Código de cliente':'N.º'} ${esc(d.num)}</span></div></header>
    <div class="dc-fila">${docPares(fila)}</div>
    <div class="dc-cliente">${docPares(docClienteInfo(d.cliente))}</div>
    ${otros.length?`<div class="dc-datos">${docPares(otros)}</div>`:''}
    ${docTabla(d,cols)}
    <div class="dc-cierre">${docSon(d)}${docTotales(d)}</div>
    <footer>${docPagosHtml(d)}${docNotas(d)}${docPie(d)}</footer>${docFirmas(d)}</article>`;
}
