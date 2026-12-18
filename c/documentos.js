/* El visor y los cuatro diseños comparten los mismos datos de la operación.
   Todos los textos llegan sin HTML. Cada diseño escapa al insertar en la hoja. */
const DOC_FMT={
  siesam:{n:'Opción SIESAM',render:docSiesam},
  chatgpt:{n:'Opción 1',render:docChatGPT},
  factura:{n:'Opción 2',render:docFactura}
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
// Las hojas validadas de compras e informes conservan su HTML en Opción SIESAM.
function docPresentar(d,acciones='',original=null){
  const f=docFormato(),lista=Object.entries(DOC_FMT).map(([k,v])=>[k,v.n]);
  const html=original&&f==='siesam'?original():DOC_FMT[f].render(typeof d==='function'?d():d);
  return {html,opts:acciones+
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
/* Compras y cuentas. El visor entrega los mismos registros, filtros y totales
   que usó en la hoja original. Los informes no tienen folio ni un único titular. */
function docProveedor(tipo,titulo,x,pv){
  const d=docBase(tipo,x,{},null);
  d.titulo=titulo;
  d.hora=x.hora||'';
  d.rol='Proveedor';
  d.cliente={codigo:pvCod(pv),n:pv?.n||'—',doc:pv?.nit||''};
  return d;
}
function docAnulacion(d,x,motivo){
  if(d.sello)d.notas.push(d.sello+(x.anEn?' el '+fd(x.anEn):'')+(x.anPor?' por '+x.anPor:'')+(motivo?'. Motivo: '+motivo:''));
}
function docPagoProveedor(p,pv,L,tot,an){
  const d=docProveedor('rec','RECIBO DE PAGO',p,pv);
  d.sello=an?'ANULADO':'';
  d.datos=[['Método de pago',MP[p.met]],['Comprobante',p.ref||'—'],['Usuario/Cajero',p.por||'—'],['Fecha de emisión/pago',fd(p.fecha)]];
  if(L.length>1)d.datos.push(['Tipo','Pago múltiple']);
  d.cols=[docCol('num','Compra','l','14%'),docCol('doc','Documento'),docCol('q','Cuota','c','11%'),
    docCol('ant','Saldo anterior','r','17%'),docCol('pago','A cuenta','r','14%'),docCol('saldo','Saldo actual','r','16%')];
  d.filas=L.map(x=>({num:x.c.num,doc:docTxt(x.c),q:x.q.join(', ')||'—',ant:fm(x.a),pago:fm(x.v),saldo:fm(x.s)}));
  d.totales=[docTotal('Total pagado',tot,true)];
  d.son='Son: '+letrasBs(tot);
  docAnulacion(d,p,p.anMot);
  d.firmas=['Entregué conforme','Recibí conforme'];
  return d;
}
function docCompra(c,pv,T,gx){
  const d=docProveedor('cmp','COMPRA',c,pv);
  d.fecha=fd(c.reg?.en||c.fecha);
  d.hora=c.reg?.hora||'';
  d.datos=[['Documento',TC[c.tc]+' '+(docN(c)||'—')],['Fecha de compra',fd(c.fecha)],
    ['Método de pago',c.cond==='CREDITO'?'Pago posterior':MP[c.met]],['Usuario/Cajero',c.reg?.por||c.por||'—'],['Almacén',almN(c.alm)]];
  d.cols=[docCol('q','Cant.','r','8%'),docCol('unidad','Unidad','l','10%'),docCol('factor','Factor','r','8%'),
    docCol('desc','Producto y marca'),docCol('lote','Lote / venc.','l','13%'),docCol('costo','Costo','r','11%'),
    docCol('dto','Desc.','r','10%'),docCol('sub','Subtotal','r','12%')];
  d.filas=c.lines.map(l=>{
    const p=P(l.pid),pr=uniLine(p,l.pres),mk=S.marcas.find(x=>x.id==p.marca)?.n;
    return {q:fq(l.q),unidad:pr?pr.n:uab(p.uni),factor:fq(pr?pr.factor:1),desc:[p.cod+' - '+p.n,mk].filter(Boolean).join(' · '),
      lote:[l.lote,l.venc&&fd(l.venc)].filter(Boolean).join(' · ')||'—',costo:fm(l.costo),
      dto:l.desc&&l.dm==='PCT'?fq(l.desc)+' %':fm(l.desc||0),sub:fm(l.sub??r2(num(l.q)*num(l.costo)))};
  });
  d.totales=T.map(([k,v])=>docTotal(k,v,k==='TOTAL'));
  if(c.cuotas?.length)d.notas.push('Vencimientos: '+c.cuotas.map(q=>q.n+') '+fd(q.fecha)+' · '+docBs(q.monto)+(q.estado==='PAGADA'?' (pagada)':'')).join('   '));
  if(gx)d.notas.push('Gastos externos (van al costo de los productos, no al total): '+c.gastos.map(g=>(g.d||TG[g.tipo])+' '+docBs(g.monto)).join(' · '));
  if(c.obs)d.notas.push(c.obs);
  docAnulacion(d,c,c.motivo);
  return d;
}
function docInforme(tipo,titulo,area){
  const d=docBase(tipo,{fecha:HOY},{},null);
  d.titulo=titulo;
  d.area=area;
  d.cliente=null;
  return d;
}
function docListaDeudores(L){
  const d=docInforme('deudores','INFORME DE DEUDORES','Cuentas por cobrar');
  d.cols=[docCol('n','Cliente'),docCol('cel','Celular','l','14%'),docCol('lim','Límite','r','13%'),
    docCol('ultimo','Último cobro','c','15%'),docCol('dias','Días mora','r','9%'),docCol('venc','Vencido','r','13%'),docCol('saldo','Saldo','r','13%')];
  d.filas=L.map(x=>({n:x.c.n,cel:x.c.cel,lim:fm(vLimite(x.c)),ultimo:fd(x.ultimo),dias:x.dias,venc:fm(x.vencido),saldo:fm(x.saldo)}));
  d.totales=[docTotal('Vencido',crSuma(L,'vencido')),docTotal('Saldo',crSuma(L),true)];
  return d;
}
// En el histórico, los pagos detallan el haber de cada compra sin volver a sumarlo.
function docDeudaProveedor(m,G,all,nom){
  const informe=m.k==='infg',g=G[0],d=informe?docInforme('infg',nom,'Cuentas por pagar'):
    docProveedor('ecta','ESTADO DE CUENTA',{fecha:HOY,num:pvCod(g.p)},g.p);
  d.hora=ahora();
  if(informe){
    d.datos=[['Proveedores',String(G.length)]];
    d.vacio='No se debe nada.';
  }else{
    d.cliente.doc||='0';
    d.datos=[['Cuenta','Cuentas por pagar'],['Crédito',pvCredito(g.p)]];
    d.vacio=m.fil==='TODAS'?'Sin compras a crédito.':'No se le debe nada.';
    if(g.venc>.001)d.notas.push('Vencido al '+fd(HOY)+': '+docBs(g.venc));
  }
  const importes=[['ori','Imp. orig.',c=>c.total],['debe','Deber',c=>c.total],['haber','Haber',c=>c.pagado],['saldo','Saldo',c=>c.saldo]];
  if(informe)importes.unshift(['total','Total',subDe],['dto','Desc.',c=>c.desc]);
  const cifras=C=>Object.fromEntries(importes.map(([k,,f])=>[k,sumF(C,f)]));
  d.cols=[docCol('compra','Compra / fecha','l',informe?'13%':'16%'),docCol('doc','Documento'),docCol('vence','Vence','c','13%')];
  if(!informe)d.cols.push(docCol('dias','Días créd.','r','8%'));
  d.cols.push(...importes.map(([k,t])=>docCol(k,t,'r',informe?'10%':'12%')));
  for(const {p,C} of G){
    if(informe)d.filas.push({grupo:pvCod(p)+' - '+p.n,...cifras(C)});
    for(const c of C){
      const u=ultQ(c),q=proxQ(c);
      const fila={compra:c.num+'\n'+fd(c.fecha),doc:TC[c.tc]+' '+(docN(c)||'—'),vence:fd(limDe(c)),vencida:q&&q.fecha<HOY,
        dias:u?diasEntre(c.fecha,u):'',...cifras([c])};
      if(m.det)fila.abonos=pagosCompra(c).map(p=>[fd(p.fecha),p.hora,p.num,p.por||'—',MP[p.met],p.ref&&'Cbte. '+p.ref,
        'Saldo ant. '+fm(antDe(p)),'Pagado '+fm(p.monto),'Saldo act. '+fm(r2(antDe(p)-p.monto))].filter(Boolean).join(' · '));
      d.filas.push(fila);
    }
  }
  const total=cifras(all);
  d.totales=importes.map(([k,t])=>[t,'Bs '+total[k],k==='saldo']);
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
// El comprobante adjunto puede abrirse incluso antes de registrar la operación.
const docImagen=src=>`<img class="v-foto" src="${esc(src)}" alt="Comprobante">`;
function docFoto(title,src,x,met){
  return {title,...docPresentar(()=>{
    const d=docInforme('foto','COMPROBANTE',x?.num||'Vista previa');
    d.foto=src;
    if(met){
      const p=x.pagos[met];
      d.fecha=fd(x.fecha);
      d.datos=[['Método',vMetodos[met]],['Banco',p.banco],['Comprobante',p.ref]].filter(([,v])=>v);
      d.totales=[docTotal('Pago',p.monto,true)];
    }
    return d;
  },'',()=>`<article class="pdf">${docImagen(src)}</article>`)};
}
const docSello=d=>d.sello?`<div class="pd-stamp">${esc(d.sello)}</div>`:'';
const docFecha=d=>[d.fecha,d.hora].filter(Boolean).join(' · ');
const docMarca=d=>`<div class="dc-marca">${LOGO}</div>`;
const docContacto=e=>[e.tel&&'Tel. '+e.tel,e.cel&&'Cel. '+e.cel].filter(Boolean).join(' · ');
const docSucursal=d=>d.datos.some(([k])=>k==='Almacén')?'':d.emisor.sucursal;
const docLineas=lista=>lista.filter(Boolean).map(esc).join('<br>');
const docPares=lista=>lista.filter(([,v])=>v).map(([k,v])=>`<div><b>${esc(k)}</b> <span>${esc(v)}</span></div>`).join('');
function docClienteInfo(c,rol='Cliente'){
  return [[rol,[c.codigo,c.n].filter(Boolean).join(' · ')],['Razón social',c.razon],['NIT/CI',c.doc],
    ['Dirección',c.dir],['Contacto',[docContacto(c),c.correo].filter(Boolean).join(' · ')]];
}
function docTabla(d,cols=d.cols,clase='dc-tabla'){
  if(d.tipo==='foto')return docImagen(d.foto);
  const pref=clase==='dc-items'?'':'dc-';
  const celda=(tag,c,t,vx=false)=>`<${tag} class="${pref+c.al}${vx?' dc-vencida':''}">${esc(t)}</${tag}>`;
  const filas=d.filas.map(f=>{
    const ini=f.grupo?`<td colspan="3">${esc(f.grupo)}</td>`:'';
    const fila=cols.slice(ini?3:0).map(c=>celda('td',c,f[c.k],f.vencida&&c.k==='vence')).join('');
    const detalle=(f.abonos||[]).map(t=>`<tr class="dc-abono"><td colspan="${cols.length}">${esc(t)}</td></tr>`).join('');
    return `<tr${ini?' class="dc-grupo"':''}>${ini}${fila}</tr>${detalle}`;
  }).join('');
  return `<table class="${clase}${['cmp','ecta','infg'].includes(d.tipo)?' dc-compacta':''}"><colgroup>${cols.map(c=>c.w?`<col style="width:${esc(c.w)}">`:'<col>').join('')}</colgroup>
    <thead><tr>${cols.map(c=>celda('th',c,c.t)).join('')}</tr></thead>
    <tbody>${filas||`<tr><td colspan="${cols.length}">${esc(d.vacio||'Sin movimientos.')}</td></tr>`}</tbody></table>`;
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
  const [rotulo,importe]=d.tipo==='venta'&&d.totales.find(a=>a[0]==='Saldo')||d.totales.find(a=>a[2])||d.totales[0]||[];
  return `<article class="pdf fmt-chatgpt">${docSello(d)}
    <header class="dc-head">${docMarca(d)}<div>${docLineas(['NIT '+e.nit+' · '+docContacto(e),[e.dir,e.ciudad].filter(Boolean).join(' · '),docSucursal(d)])}</div></header>
    <div class="dc-portada"><div><strong>${esc(d.titulo)}</strong>
      <div>${d.tipo==='cuenta'?'Cliente ':d.tipo==='ecta'?'Proveedor ':''}<b>${esc(d.area||d.num)}</b> <span>${esc(docFecha(d))}</span></div></div>
      ${importe?`<div class="dc-cifra">${esc(rotulo)}<strong>${esc(importe)}</strong></div>`:''}</div>
    ${c?`<div class="dc-cliente"><div><b>${d.rol||'Cliente'}${c.codigo?' · '+esc(c.codigo):''}</b><strong>${esc(c.n)}</strong></div>
      <div>${docLineas([[c.razon!==c.n&&c.razon,c.doc&&'NIT/CI '+c.doc].filter(Boolean).join(' · '),c.dir,[docContacto(c),c.correo].filter(Boolean).join(' · ')])}</div></div>`:''}
    ${d.datos.length?`<div class="dc-datos">${docPares(d.datos)}</div>`:''}
    ${docTabla(d)}
    <div class="dc-resumen"><div>${docPagosHtml(d)}${docSon(d)}</div>${docTotales(d)}</div>
    ${docNotas(d)}${docFirmas(d)}
    <footer>${docPie(d)}<span>${esc(d.titulo)} · ${esc(d.area||d.num)}</span></footer></article>`;
}

function docFactura(d){
  const e=d.emisor,entrega=d.tipo==='entrega';
  const claves={venta:['Forma de pago','Vence','Almacén'],entrega:['Nota de venta N.º','Fecha de entrega','Almacén'],
    cot:['Forma de pago','Vence'],dev:['Tipo de venta','Venta N.º'],cobro:['Método(s)','Cobró'],cuenta:['Días de crédito','Vencido'],
    cmp:['Documento','Método de pago'],rec:['Método de pago','Comprobante'],ecta:['Crédito'],infg:['Proveedores']}[d.tipo]||[];
  const destacados=claves.map(k=>d.datos.find(a=>a[0]===k)).filter(Boolean).slice(0,entrega?3:2);
  const corte=['cuenta','ecta','infg','deudores'].includes(d.tipo);
  const fila=[[corte?'Fecha de corte':'Fecha de emisión',docFecha(d)],destacados[0],
    !entrega&&['Moneda','Bolivianos (Bs)'],...destacados.slice(1)].filter(Boolean);
  const otros=d.datos.filter(a=>!destacados.includes(a));
  const etiquetas={item:'Item',pu:'P. unitario',q:'Cantidad',importe:'Total'};
  const cols=d.cols.map(c=>({...c,t:['dev','rec','cmp'].includes(d.tipo)&&c.k==='q'?c.t:etiquetas[c.k]||c.t}));
  return `<article class="pdf fmt-factura">${docSello(d)}
    <header class="dc-head"><div>${docMarca(d)}${docLineas([e.dir,e.ciudad,docContacto(e),docSucursal(d)])}</div>
      <div class="dc-folio"><b>NIT ${esc(e.nit)}</b><strong>${esc(d.titulo)}</strong>
        <span>${d.area?esc(d.area):(d.tipo==='cuenta'?'Código de cliente':d.tipo==='ecta'?'Código de proveedor':'N.º')+' '+esc(d.num)}</span></div></header>
    <div class="dc-fila">${docPares(fila)}</div>
    ${d.cliente?`<div class="dc-cliente">${docPares(docClienteInfo(d.cliente,d.rol))}</div>`:''}
    ${otros.length?`<div class="dc-datos">${docPares(otros)}</div>`:''}
    ${docTabla(d,cols)}
    <div class="dc-cierre">${docSon(d)}${docTotales(d)}</div>
    <footer>${docPagosHtml(d)}${docNotas(d)}${docPie(d)}</footer>${docFirmas(d)}</article>`;
}
