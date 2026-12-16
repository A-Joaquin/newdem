/* Cotizaciones. Solo la confirmación en el punto de venta consume la propuesta. */
VNOM.cotiz='Cotizaciones';
const cotDe=id=>S.cots.find(x=>x.id==id);
const cotEstado=c=>c.estado==='Vigente'&&c.venc<HOY?'Vencida':c.estado;
const cotAbierta=c=>c?.estado==='Vigente';
const cotActual=(id,version)=>cotAbierta(cotDe(id))&&cotDe(id).version===version;
const cotProxima=c=>cotEstado(c)==='Vigente'&&c.venc<=addD(HOY,3);
const cotRol=()=>vDueno()||S.rol==='VENDEDOR';
const cotNueva=()=>({fecha:HOY,validez:vReglas().validez,forma:'Al contado',ref:'',garantia:''});
A.cotModo=()=>{
  const f=S.vf;
  if(f.edit||f.origen||f.cot?.id)return;
  f.cot=f.cot?null:cotNueva();
};
function cotCampos(f,c){
  const d=f.cot,venc=vFecha(d.fecha)&&vPlazo(d.validez)?addD(d.fecha,+d.validez):'';
  return `<section class="sec cot-datos">
    ${c?'':F('Nombre de mostrador',vCampo('vf.contacto',f.contacto),{req:true})}
    ${!c?.cel?F('Celular',vCampo('vf.cel',f.cel,'type="tel"'),{req:true}):''}
    ${F('Fecha',vCampo('vf.cot.fecha',d.fecha,'type="date"'))}
    ${F('Validez (días)',vCampo('vf.cot.validez',d.validez,'inputmode="numeric"'))}
    ${F('Referencia',vCampo('vf.cot.ref',d.ref))}
    ${F('Garantía',vCampo('vf.cot.garantia',d.garantia,'placeholder="Ej. 6 meses"'))}
    ${F('Forma de pago',vCampo('vf.cot.forma',d.forma))}
    <div class="hint">Cotiza ${esc(vNombre(vUsuario()))}<br>Vence ${fd(venc)} · Sin reserva de stock</div>
  </section>`;
}
function cotGuardar(){
  const f=S.vf,d=f.cot,k=vCalcular(f),c=vCliente(f.cliente);
  if(!cotRol()||f.alm!==S.alm||!vDueno()&&f.vendedor!==vUsuario())return;
  if(d.id&&!cotActual(d.id,d.version))return toast('La cotización cambió. Abre la lista.');
  if(k.error)return toast(k.error);
  const nombre=(c?.n||f.contacto||'').trim(),cel=(c?.cel||f.cel||'').trim();
  if(f.cliente&&!c||!nombre||celD(cel).length<7)return toast('Completa el nombre y el celular del cliente.');
  if(!vFecha(d.fecha)||!vPlazo(d.validez)||!d.forma.trim())return toast('Revisa fecha, validez y forma de pago.');
  const id=d.id||++S.seq.id;
  const cot={...d,id,num:d.id?cotDe(d.id).num:'COT-'+pad(S.seq.cot=(S.seq.cot||0)+1),version:(d.version||0)+1,estado:'Vigente',hora:ahora(),
    validez:+d.validez,venc:addD(d.fecha,+d.validez),usuario:d.id?cotDe(d.id).usuario:vUsuario(),vendedor:f.vendedor,alm:f.alm,
    cliente:f.cliente,nombre,cel,factura:f.factura,nit:f.nit,razon:f.razon,obs:f.obs,desc:f.desc,dm:f.dm,
    sub:k.sub,dg:k.dg,recargo:k.recargo,tasa:k.tasa,total:k.total,
    lines:k.lines.map(l=>({...l,lista:vPrecio(P(l.pid),f.alm,l.fac)}))};
  if(d.id)Object.assign(cotDe(id),cot);else S.cots.push(cot);
  S.vf=null;S.cotLista=null;go({view:'cotiz'});cotAbrir(id);
}
function cotCargar(c,modo){
  if(!cotRol()||modo&&!c||c&&modo!=='duplicar'&&!cotAbierta(c))return;
  // Vencida: se vende solo después de renovarla con Editar (toma la fecha de hoy) o de duplicarla.
  if(modo==='vender'&&cotEstado(c)==='Vencida')return toast('La cotización venció. Edítala para renovarla o duplícala.');
  if(S.vf?.lines.length&&!S.vf.edit&&!S.vf.origen&&!S.vf.cot)(S.vCarros||={})[S.vf.alm]=S.vf;
  if(c)S.alm=c.alm;
  const f=S.vf=vNueva();
  if(c){
    const {cliente,nombre,cel,nit,razon,factura,obs,desc,dm,forma,ref,garantia}=c;
    Object.assign(f,{cliente,contacto:cliente?'':nombre,cel,nit,razon,factura,obs,desc,dm,tasa:factura?c.tasa:null,
      vendedor:vDueno()?c.vendedor:vUsuario(),lines:c.lines.map(l=>({pid:l.pid,pres:l.pres,q:inp(l.q),
        pu:inp(l.pu),desc:l.desc,dm:l.dm,nota:l.nota,lista:l.lista,cotizado:l.pu}))});
    if(modo==='vender')Object.assign(f,{origen:c.id,version:c.version});
    else{
      f.cot={...cotNueva(),forma,ref,garantia};
      if(modo==='editar')Object.assign(f.cot,{id:c.id,version:c.version,fecha:cotEstado(c)==='Vencida'?HOY:c.fecha,validez:c.validez});
    }
  }else f.cot=cotNueva();
  go({view:'venta'});
}
A.cotNueva=()=>cotCargar();
A.cotEditar=t=>cotCargar(cotDe(t.dataset.id),'editar');
A.cotDuplicar=t=>cotCargar(cotDe(t.dataset.id),'duplicar');
A.cotVender=t=>cotCargar(cotDe(t.dataset.id),'vender');
A.cotPrecio=t=>{
  const f=S.vf,l=f.lines[t.dataset.id],actual=vPrecio(P(l.pid),f.alm,uniLine(P(l.pid),l.pres)?.factor);
  l.pu=inp(num(l.pu)===actual?l.cotizado:actual);
};
const cotAbrir=id=>S.modals.push({type:'pdf',k:'cot',id});
A.cotVer=t=>cotAbrir(t.dataset.id);
A.cotCerrar=t=>{
  const c=cotDe(t.dataset.id);
  if(cotAbierta(c))S.modals.push({type:'cotCerrar',id:c.id,version:c.version,an:t.dataset.a==='cotAnular',motivo:'',nota:''});
};
A.cotAnular=A.cotCerrar;
M.cotCerrar=m=>{
  const b='modals.'+S.modals.indexOf(m),lista=vReglas().motivos.split(',').map(s=>s.trim()).filter(Boolean);
  return {title:(m.an?'Anular ':'Marcar perdida · ')+cotDe(m.id).num,cls:'sm',body:`<div class="g1">
    ${m.an?'<p>Solo si se registró por error. Se excluye de la conversión.</p>':
      F('Motivo de pérdida',`<select data-b="${b}.motivo">${opts([...lista,'Otro'].map(s=>[s,s]),m.motivo,'Elige el motivo')}</select>`)}
    ${F(m.an?'Motivo de anulación':'Detalle',vCampo(b+'.nota',m.nota),{req:m.an||m.motivo==='Otro'})}${vError(m.err)}</div>`,
    foot:vPie('cotCerrarDo',m.an?'Confirmar anulación':'Confirmar pérdida')};
};
A.cotCerrarDo=()=>{
  const m=vModal(),c=cotDe(m.id);
  if(!cotRol()||!cotActual(m.id,m.version))return toast('Revisa la cotización.');
  if((m.an||m.motivo==='Otro')?!m.nota.trim():!m.motivo){m.err='Indica el motivo.';return}
  Object.assign(c,{estado:m.an?'Anulada':'Perdida',motivo:[m.motivo,m.nota.trim()].filter(Boolean).join(' · '),cierre:HOY,por:vUsuario()});
  A.close();
};

/* El período corresponde a la fecha de cotización. No cambian los porcentajes al filtrar por estado. */
function cotConversion(lista){
  const porId=new Map(S.ventas.map(v=>[v.id,v]));
  const grupos=new Map(),L=lista.filter(c=>c.estado!=='Anulada');
  for(const c of L){
    const key=c.fecha.slice(0,7)+' · '+vNombre(c.vendedor);
    if(!grupos.has(key))grupos.set(key,[]);
    grupos.get(key).push(c);
  }
  function resumen(G){
    const ventas=G.map(c=>porId.get(c.venta)).filter(v=>v?.estado==='VIGENTE');
    return `<b>${ventas.length} de ${G.length} · ${G.length?fq(r2(100*ventas.length/G.length))+' %':'—'}</b>
      · Cotizado Bs ${sumF(G,c=>c.total)} · Vendido Bs ${sumF(ventas,v=>v.total-crSuma(v.devols||[],'total'))}`;
  }
  return `<section class="sec g1"><h2>Conversión de cotizaciones</h2><div>${resumen(L)}</div>
    <span class="hint">Por fecha de cotización, sin anuladas. El importe vendido descuenta devoluciones.</span>
    ${L.length?`<details><summary>Por mes y vendedor</summary>${[...grupos].map(([key,G])=>`<p>${esc(key)} · ${resumen(G)}</p>`).join('')}</details>`:''}</section>`;
}
const cotIr=`<button class="btn sm" data-a="go" data-v="cotiz">Ver cotizaciones</button>`;
function cotInicio(){
  const L=S.cots.filter(c=>cotProxima(c)&&(vDueno()||c.vendedor===vUsuario()));
  const mes=HOY.slice(0,7);
  return (vDueno()?devSolicitudes():'<div class="ph"><h1>Ventas</h1>'+cotIr+'</div>')+
    (L.length||!vDueno()?`<section class="sec g1"><div class="v-flex"><h2>Cotizaciones que vencen en los próximos 3 días</h2>${vDueno()?cotIr:''}</div>
      ${L.map(c=>`<div>${vBoton('cotVer',c.num,c.id)} ${esc(c.nombre)} · ${esc(c.cel)} · ${fd(c.venc)}</div>`).join('')||'Sin vencimientos.'}</section>`:'')+
    (vDueno()&&S.cots.length?`<div class="v-flex"><b>Mes ${mes}</b>${cotIr}</div>`+cotConversion(S.cots.filter(c=>c.fecha.startsWith(mes))):'');
}
const cotTabs=[['vigentes','Vigentes','Vigente'],['vencidas','Vencidas','Vencida'],['convertidas','Convertidas','Convertida'],
  ['perdidas','Perdidas','Perdida'],['anuladas','Anuladas','Anulada']];
function cotFiltradas(g){
  const estado=cotTabs.find(([k])=>k===g.tab)[2];
  const rango=S.cots.filter(c=>vlFecha(g,c.fecha)&&(!g.vendedor||g.vendedor===c.vendedor)).sort(crOrden).reverse();
  const L=rango.filter(c=>cotEstado(c)===estado&&(!g.proxima||cotProxima(c))&&(!g.cliente||g.cliente===cotClave(c))&&
    (!g.q||vlTexto(g.q,[...vlDocumento(c),c.ref,c.garantia,c.forma,vRegistro(c.venta)?.num])));
  return {rango,L};
}
const cotClave=c=>String(c.cliente||'mostrador:'+c.nombre+' '+c.cel);
function cotTiempo(c){
  if(!cotAbierta(c))return '';
  const dias=diasEntre(HOY,c.venc);
  if(dias<0)return 'Vencida hace '+sN(-dias,'día');
  return dias?'Vence en '+sN(dias,'día'):'Vence hoy';
}
function cotFila(c,g){
  const estado=cotEstado(c),v=vRegistro(c.venta),vence=estado==='Vencida';
  const izq=vlTd('<b>'+c.num+'</b>'+vlNota(almN(c.alm)),'nw')+
    vlTd(`<span class="ch ${estado==='Convertida'?'up':estado==='Vigente'?'wait':'down'}">${estado}</span>${vlNota(c.motivo)}`)+
    vlTd(fd(c.fecha)+vlNota('Registro · '+c.hora),'nw')+
    vlTd(`${sN(c.validez,'día')} · <b>${fd(c.venc)}</b><div>${cotTiempo(c)}</div>
      ${vence?'Edítala para renovarla':cotProxima(c)?'<span class="ch wait">Por vencer</span>':''}`,'nw'+(vence?' cq-vx':''))+
    vlTd(v?vBoton('vVer',v.num,v.id)+vlNota(fd(v.fecha))+(v.estado==='ANULADA'?'Anulada':''):'—')+
    vlTd(vlFicha(c),'vl-texto')+vlTd(fm(c.recargo)+vlNota(c.factura?'Con factura':'Sin factura'),'r')+vlTd(esc(c.forma));
  const der=vlBs(c.sub)+vlBs(c.dg)+vlTd('<b>'+fm(c.total)+'</b>','r cto')+vlTd(esc(c.ref))+vlTd(esc(c.garantia))+
    vlTd(esc(vNombre(c.usuario))+vlNota(vNombre(c.vendedor)))+vlOjo('cotVer',c);
  return vlFila('cotLista',g,c,izq,der,vlLineas(g,c));
}
A.cotExcel=()=>vCsv('cotizaciones',['N.º','Almacén','Estado','Motivo','Hora de registro','Fecha','Validez (días)','Vence','Plazo','N.º venta','Fecha venta',
  'Código','Cliente','NIT/CI','Razón social','Celular','Factura','Impuesto','Forma de pago',...vlCabExcel,'Subtotal','Descuento','Total','Referencia','Garantía','Cotizó','Vendedor'],
  cotFiltradas(S.cotLista).L.map(c=>{
    const v=vRegistro(c.venta);
    return [c.num,almN(c.alm),cotEstado(c),c.motivo,c.hora,c.fecha,c.validez,c.venc,cotTiempo(c),v?.num,v?.fecha,...vlIdentidad(c),c.factura?'Sí':'No',
      vNum(c.recargo),c.forma,...vlProdExcel(c),vNum(c.sub),vNum(c.dg),vNum(c.total),c.ref,c.garantia,vNombre(c.usuario),vNombre(c.vendedor)];
  }));
V.cotiz=()=>{
  const g=S.cotLista||=vlBase(),{rango,L}=cotFiltradas(g),p='cotLista';
  const c=vlElegida(g,L),id=c?.id,abierta=cotAbierta(c)&&cotRol(),v=vRegistro(c?.venta);
  const tabs=vlTabs(p,g,cotTabs.map(([k,t,e])=>[k,t,S.cots.filter(c=>cotEstado(c)===e).length]));
  const clientes=new Map(S.cots.map(c=>[cotClave(c),c.nombre+' · '+(c.cliente||c.cel)]));
  const barra=`<div class="tbar vl-bar">${vlBot('cotNueva','+ Nueva cotización','',cotRol(),'pri')}${vlBot('cotVer','Ver',id)}
    ${vlBot('cotEditar','Editar',id,abierta)}${vlBot('cotDuplicar','Duplicar',id,id&&cotRol())}${vlBot('cotVender','Vender',id,abierta&&cotEstado(c)==='Vigente')}
    ${vlBot('vVer','Ver venta',v?.id)}${vlBot('cotCerrar','Marcar perdida',id,abierta)}${vlBot('cotAnular','Anular',id,abierta,'danger')}
    ${vlBuscar(p,g,'Número, cliente, referencia o producto',true)}</div>
    <div class="bar clf">${vlPeriodo(p,g)}${vlPersonas(p,g,S.cots)}${vlSelect(p,'cliente',g,'Cliente',[...clientes],'Todos los clientes')}
    ${g.tab==='vigentes'?vlCheck(p+'.proxima',g.proxima,'Por vencer'):''}</div>`;
  return vlTitulo('Cotizaciones','una cotización','cotExcel')+tabs+barra+(vDueno()?cotConversion(rango):'')+
    vlTabla(['N.º','Estado','Fecha · Registro','Validez · Vence','Venta','Cliente','#Impuesto','Forma de pago',...vlDet(g),
      '#Subtotal','#Descuento','#Total Bs','Referencia','Garantía','Cotizó · Vendedor','Ver'],L.map(c=>cotFila(c,g)));
};
function docCot(m){
  const c=cotDe(m.id),cl=vCliente(c.cliente),title='COTIZACIÓN '+c.num;
  const condiciones=[sN(c.validez,'día')+' de validez · Vence '+fd(c.venc),'Pago · '+c.forma,c.ref&&'Referencia · '+c.ref,
    c.garantia&&'Garantía · '+c.garantia,'Cotizó · '+vNombre(c.usuario),'Vendedor · '+vNombre(c.vendedor)].filter(Boolean);
  const html=`<article class="pdf">${pdfHd(esc(almN(c.alm)),`<b class="pd-t">COTIZACIÓN</b><span>${c.num}</span><span>${fd(c.fecha)}</span><span>${cotEstado(c)}</span>`)}
    <p class="pd-pv"><b>Cliente</b> ${esc(c.nombre)} · Cel. ${esc(c.cel)} ${c.nit?' · NIT/CI '+esc(c.nit):''}${c.factura&&c.razon?' · Razón social '+esc(c.razon):''}
      ${cl?.dir?'<br>Dirección · '+esc(cl.dir):''}${cl?.tel?' · Tel. '+esc(cl.tel):''}</p>
    <p>${condiciones.map(esc).join('<br>')}</p>${vTablaDoc(c)}
    <p class="pd-son">Son ${esc(letrasBs(c.total))}</p><p>${esc(c.obs)}</p>
    <p class="pd-nota">Gracias por su preferencia. Esta cotización no reserva stock; los precios rigen hasta el ${fd(c.venc)}${c.factura?' e incluyen el recargo con factura':''}.</p></article>`;
  const txt=[title+' · Mundo Riego',fd(c.fecha),c.nombre,...condiciones,...c.lines.map(l=>fq(l.q)+' '+l.unidad+' · '+l.n+' · Bs '+fm(l.sub)),
    'Descuento general Bs '+fm(c.dg)+' · Recargo Bs '+fm(c.recargo),'Total Bs '+fm(c.total),c.obs].join('\n');
  return {title,html,txt,cel:c.cel,wa:c.estado!=='Anulada'};
}
A.vEntregar=t=>{
  const v=vRegistro(t.dataset.id);
  if(!cotRol()||v?.estado!=='VIGENTE'||!v.entrega)return;
  v.entregada={fecha:HOY,prevista:v.entrega,por:vUsuario()};
  delete v.entrega;
};

/* Devoluciones. Se conserva el importe original de la venta y se reduce su salida pendiente por lote. */
ORIG.DEV_VENTA='Devolución de venta';
const devAbono=v=>crSuma(v.devols||[],'abono');
const devTexto=d=>[d.abono?'Descuento de deuda Bs '+fm(d.abono)+' · Saldo Bs '+fm(d.saldo):'',
  d.dinero?'Reembolso Bs '+fm(d.dinero)+' · '+vMetodos[d.met]:''].filter(Boolean).join(' · ');
const devResumen=v=>v.devols?.length?`<div class="v-hist"><b>Devoluciones</b>
  ${v.devols.map(d=>`<div>${vBoton('devVer',d.num,d.id)} ${fd(d.fecha)} · ${esc(d.motivo)} · ${esc(devTexto(d))}</div>`).join('')}
  <span class="hint">Con devoluciones no se puede editar ni anular.</span>
  ${v.factura&&vPuedeCorregir(v)?vBoton('devFactura','N.º de factura',v.id):''}</div>`:'';
// La corrección del número de factura no modifica importes ni cantidades devueltas.
A.devFactura=t=>{
  const v=vRegistro(t.dataset.id);
  if(vPuedeCorregir(v)&&v.factura)S.modals.push({type:'devFactura',id:v.id,nf:v.nf,motivo:''});
};
M.devFactura=m=>{
  const b='modals.'+S.modals.indexOf(m);
  return {title:'Factura · '+vRegistro(m.id).num,cls:'sm',body:F('N.º de factura',vCampo(b+'.nf',m.nf))+
    F('Motivo de edición',vCampo(b+'.motivo',m.motivo)),foot:vPie('devFacturaDo','Guardar')};
};
A.devFacturaDo=()=>{
  const m=vModal(),v=vRegistro(m.id);
  if(!vPuedeCorregir(v)||!v.factura)return;
  if(!m.nf.trim()||!m.motivo.trim())return toast('Indica el número y el motivo.');
  const antes=vResumen(v);
  v.nf=m.nf.trim();
  v.hist.push({fecha:HOY,hora:ahora(),por:vNombre(vUsuario()),motivo:m.motivo.trim(),antes,despues:vResumen(v)});
  A.close();
};
const devDirecta=v=>vDueno()||S.rol==='VENDEDOR'&&vReglas().devDia&&v.fecha===HOY&&v.vendedor===vUsuario();
const devVersion=v=>JSON.stringify([v.id,v.cliente,v.hist.length,v.saldo,v.devols?.length]);
const devCantidad=(v,i)=>r4((v.devols||[]).reduce((s,d)=>s+(d.lines.find(l=>l.i===i)?.q||0),0));
const devResto=(v,i)=>P(v.lines[i].pid)?.tipo==='SERVICIO'?0:r4(v.lines[i].q-devCantidad(v,i));
const devDisponible=v=>v?.estado==='VIGENTE'&&v.lines.some((l,i)=>devResto(v,i)>0);
function devAccion(v){
  if(!devDisponible(v))return '';
  const p=S.permisosVenta.find(x=>x.dev?.id===v.id&&x.estado==='PENDIENTE'&&x.fecha===HOY&&x.dev.version===devVersion(v));
  if(p)return vDueno()?vBoton('devRevisar','Revisar devolución',p.id):'<span class="hint">Devolución pendiente de autorización</span>';
  return vBoton('devAbrir',devDirecta(v)?'Devolver':'Solicitar devolución',v.id);
}
A.devAbrir=t=>{
  const v=vRegistro(t.dataset.id);
  if(!cotRol()||!devDisponible(v))return;
  S.modals.push({type:'devolver',id:v.id,version:devVersion(v),qs:v.lines.map(()=>''),motivo:'',met:'EFECTIVO'});
};
function devCalcular(v,m){
  if(v?.estado!=='VIGENTE'||devVersion(v)!==m.version)return {err:'La venta cambió. Abre de nuevo la devolución.'};
  const lines=[],demanda={};
  for(const x of v.salidas)demanda[x.pid]=r4((demanda[x.pid]||0)+x.q);
  // Repartir descuento general y recargo por acumulados para que la última fracción cierre al centavo.
  let sub=0,asignado=0;
  for(const [i,l] of v.lines.entries()){
    sub=r2(sub+l.sub);
    const hasta=r2(v.total*sub/v.sub),neto=r2(hasta-asignado);
    asignado=hasta;
    if(!m.qs[i])continue;
    const q=num(m.qs[i]),resto=devResto(v,i);
    if(!vValido(m.qs[i],3)||q>resto)return {err:'Revisa la cantidad de '+l.n+'. Máximo '+fq(resto)+' '+l.unidad+'.'};
    if(!q)continue;
    const antes=r4(l.q-resto),ahora=r4(antes+q);
    const monto=r2(r2(neto*ahora/l.q)-r2(neto*antes/l.q));
    lines.push({i,n:l.n,unidad:l.unidad,q,monto});
    const p=P(l.pid),comp=l.componentes||(p.tipo==='KIT'?p.comp:[{pid:p.id,q:1}]);
    for(const x of comp){
      const parte=a=>r4(r4(a*l.fac)*num(x.q));
      const vuelve=r4(parte(ahora)-parte(antes));
      demanda[x.pid]=r4((demanda[x.pid]||0)-vuelve);
      if(demanda[x.pid]<0)return {err:'Revisa los componentes y las salidas de la venta.'};
    }
  }
  const total=crSuma(lines,'monto'),abono=Math.min(v.saldo||0,total);
  return {lines,demanda,total,abono,dinero:r2(total-abono),saldo:r2((v.saldo||0)-abono)};
}
M.devolver=m=>{
  const v=vRegistro(m.id),b='modals.'+S.modals.indexOf(m),r=devCalcular(v,m);
  return {title:'Devolución · '+v.num,body:`<div class="g1"><b>${esc(v.nombre)} · ${esc(almN(v.alm))}</b>
    ${v.lines.map((l,i)=>devResto(v,i)>0?`<div class="v-flex">
      <span class="hint"><b>${esc(l.n)}</b><br>Vendidos ${fq(l.q)} · Disponible ${fq(devResto(v,i))} ${esc(l.unidad)}</span>
      ${F('Cantidad a devolver',vMonto(b+'.qs.'+i,m.qs[i]))}</div>`:'').join('')}
    ${F('Motivo de devolución',vCampo(b+'.motivo',m.motivo),{req:true})}
    ${r.err?vError(r.err):`<div class="v-flex v-total">Total a devolver <strong>Bs ${fm(r.total)}</strong></div>
      ${v.credito?`<p>Descuento de deuda Bs ${fm(r.abono)} · Saldo Bs ${fm(r.saldo)}</p>`:''}
      ${r.dinero?F('Reembolso Bs '+fm(r.dinero),`<select data-b="${b}.met">${opts(Object.entries(vMetodos),m.met)}</select>`):''}`}
    ${vError(m.err)}</div>`,foot:vPie('devConfirmar',devDirecta(v)?'Confirmar devolución':'Pedir autorización al dueño')};
};
A.devConfirmar=()=>{
  const m=vModal(),v=vRegistro(m.id),r=devCalcular(v,m);
  if(!cotRol()||r.err)return;
  if(!r.lines.length){m.err='Indica cuánto se devuelve.';return}
  if(!m.motivo.trim()){m.err='Escribe el motivo.';return}
  delete m.err;
  if(devDirecta(v))return devRegistrar(v,m,r);
  S.permisosVenta.push({id:++S.seq.id,dev:clone(m),fecha:HOY,hora:ahora(),vendedor:vUsuario(),alm:v.alm,estado:'PENDIENTE'});
  A.close();toast('Solicitud registrada. El dueño puede revisarla en Inicio.');
};
function devRegistrar(v,m,r,permiso){
  const plan=vStock(v.alm,r.demanda,v.salidas);
  if(plan.error||plan.cambios.some(x=>x.q>0))return toast('Revisa las salidas de la venta.');
  // Sheets reconstruye el contador global solo con filas principales. Numerar dentro de la venta.
  const n=(v.devols?.length||0)+1,id=pad(v.id)+'-'+n,d={id,num:'DEV-'+v.num.replace(/^V-/,'')+'-'+n,fecha:HOY,hora:ahora(),por:vUsuario(),solicito:permiso?.vendedor,
    motivo:m.motivo.trim(),lines:r.lines,total:r.total,abono:r.abono,saldo:r.saldo,dinero:r.dinero,met:r.dinero?m.met:''};
  vMover(v,plan,'DEV_VENTA',d.num);
  if(v.credito)v.saldo=r.saldo;
  (v.devols||=[]).push(d);
  if(v.entrega&&v.lines.every((l,i)=>devCantidad(v,i)===l.q))delete v.entrega;
  if(permiso)Object.assign(permiso,{estado:'USADO',resuelto:ahora(),devolucion:id});
  A.close();A.devVer({dataset:{id}});
}
const devPendiente=p=>p.dev&&p.estado==='PENDIENTE'&&p.fecha===HOY;
function devSolicitudes(){
  const L=S.permisosVenta.filter(devPendiente);
  return L.length?`<section class="sec g1"><h2>Devoluciones por autorizar</h2>
    ${L.map(p=>`<div>${esc(vNombre(p.vendedor))} · ${p.hora} · ${vRegistro(p.dev.id)?.num} ${vBoton('devRevisar','Revisar devolución',p.id)}</div>`).join('')}</section>`:'';
}
const devPermiso=id=>S.permisosVenta.find(p=>p.id==id&&devPendiente(p));
A.devRevisar=t=>{
  if(vDueno()&&devPermiso(t.dataset.id))S.modals.push({type:'devRevisar',id:t.dataset.id});
};
M.devRevisar=m=>{
  const p=devPermiso(m.id);
  if(!p)return {title:'Solicitud cerrada',body:'Ya se resolvió.',foot:vBoton('close','Cerrar')};
  const v=vRegistro(p.dev.id),r=devCalcular(v,p.dev);
  return {title:'Autorizar devolución · '+v.num,body:`<div class="g1">
    <p>${esc(vNombre(p.vendedor))} · ${esc(v.nombre)} · ${esc(almN(v.alm))}</p><b>${esc(p.dev.motivo)}</b>
    ${r.err?vError(r.err):devDetalle({...r,met:p.dev.met})}</div>`,
    foot:vBoton('close','Volver')+vBoton('devRechazar','Rechazar')+(r.err?'':vBoton('devAutorizar','Autorizar y registrar','','pri'))};
};
A.devRechazar=()=>{
  const p=devPermiso(vModal().id);
  if(!vDueno()||!p)return;
  Object.assign(p,{estado:'RECHAZADO',resuelto:ahora()});A.close();
};
A.devAutorizar=()=>{
  const p=devPermiso(vModal().id);
  if(!vDueno()||!p)return;
  const v=vRegistro(p.dev.id),r=devCalcular(v,p.dev);
  if(!r.err&&r.lines.length)devRegistrar(v,p.dev,r,p);
};
const devDetalle=d=>`<table class="pd-tb pd-c"><thead><tr><th>Producto</th><th>Unidad</th><th>Cant.</th><th>Importe Bs</th></tr></thead>
  <tbody>${d.lines.map(l=>`<tr><td>${esc(l.n)}</td><td>${esc(l.unidad)}</td><td>${fq(l.q)}</td><td>${fm(l.monto)}</td></tr>`).join('')}</tbody>
  <tfoot><tr><td colspan="3">TOTAL Bs</td><td>${fm(d.total)}</td></tr></tfoot></table><p>${esc(devTexto(d))}</p>`;
A.devVer=t=>S.modals.push({type:'pdf',k:'dev',id:t.dataset.id});
function docDev(m){
  const v=S.ventas.find(v=>v.devols?.some(d=>d.id==m.id)),d=v.devols.find(d=>d.id==m.id);
  const title='NOTA DE DEVOLUCIÓN '+d.num;
  const html=`<article class="pdf">${pdfHd(esc(almN(v.alm)),`<b class="pd-t">NOTA DE DEVOLUCIÓN</b><span>${d.num} · Venta ${v.num}</span><span>${fd(d.fecha)} ${d.hora}</span><span>Registró · ${esc(vNombre(d.por))}</span>`)}
    <p class="pd-pv"><b>Cliente</b> ${esc(v.nombre)} · Motivo · ${esc(d.motivo)}</p>${devDetalle(d)}
    <p class="pd-son">Son ${esc(letrasBs(d.total))}</p><div class="pd-firmas"><span>Entregué conforme</span><span>Recibí conforme</span></div></article>`;
  return {title,html,cel:v.cel,wa:true,txt:[title+' · Mundo Riego',fd(d.fecha),v.nombre,v.num,d.motivo,devTexto(d)].join('\n')};
}
