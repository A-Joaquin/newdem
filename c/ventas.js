/* Ventas al contado y a crédito. El formulario vive en la pestaña. Solo la confirmación toca el kardex. */
ROL.VENDEDOR='Vendedor';
Object.assign(ORIG,{EDIT_VENTA:'Edición de venta',ANU_VENTA:'Anulación de venta'});
const vReglas=()=>({id:'venta',salidaLotes:'FEFO',tasa:13,verCosto:false,dias:15,maximo:30,limite:0,inicial:false,validez:15,motivos:'Precio, Sin stock, Compró en otro lado, Sin respuesta',devDia:false,...S.reglasVenta[0]});
const vDias=c=>c?.dias??vReglas().dias;
const vLimite=c=>c?.limite??vReglas().limite;
const vPlazo=x=>/^\d{1,4}$/.test(String(x))&&+x>0;
const vFecha=x=>/^\d{4}-\d\d-\d\d$/.test(x)&&addD(x,0)===x;
const vDueno=()=>S.rol==='DUENO';
// La maqueta cambia de usuario con un selector. Los nombres se configuran en Reglas.
const vUsuarios=()=>vReglas().nombres?.length?vReglas().nombres.map(n=>'v:'+n):['VENDEDOR'];
const vNombre=k=>k.startsWith('v:')?k.slice(2):ROL[k];
const vUsuario=()=>S.rol!=='VENDEDOR'?S.rol:vUsuarios().includes(S.vOperador)?S.vOperador:vUsuarios()[0];
const vSelector=()=>S.rol==='VENDEDOR'&&vUsuarios()[0]!=='VENDEDOR'?
  `<label>Nombre <select data-b="vOperador" data-on="rol">${opts(vUsuarios().map(k=>[k,vNombre(k)]),vUsuario())}</select></label>`:'';
const vCostoVisible=()=>vDueno()||vReglas().verCosto;
const vRegistro=id=>S.ventas.find(v=>v.id==id);
const vActivos=()=>S.clientes.filter(c=>c.activo!==false);
const vCliente=id=>S.clientes.find(c=>c.id==id&&c.activo!==false);
const vPuedeCorregir=v=>v?.estado==='VIGENTE'&&(vDueno()||S.rol==='VENDEDOR'&&v.vendedor===vUsuario()&&v.fecha===HOY);
const vEdita=v=>vPuedeCorregir(v)&&!v.devols?.length;
const vAnula=v=>vDueno()&&vEdita(v)&&diasEntre(v.fecha,HOY)<=7&&!v.cobros?.length;
const vModal=()=>S.modals.at(-1);
const vCampo=(path,val,attr='')=>`<input data-b="${path}" value="${esc(val)}" ${attr}>`;
const vMonto=(path,val)=>vCampo(path,val,'inputmode="decimal" autocomplete="off"');
const vBoton=(a,t,id='',cls='')=>`<button class="btn sm ${cls}" data-a="${a}" data-id="${id}">${t}</button>`;
const vPie=(a,t)=>vBoton('close','Volver')+vBoton(a,t,'','pri');
const vError=t=>t?`<div class="note v-error" role="alert">${esc(t)}</div>`:'';
const vValido=(x,d=2)=>new RegExp('^\\d+([.,]\\d{1,'+d+'})?$').test(String(x).trim())&&Number.isSafeInteger(Math.round(num(x)*10000));
const vNueva=()=>({alm:S.alm,vendedor:vUsuario(),cliente:'',nit:'',razon:'',factura:false,nf:'',lines:[],desc:'',dm:'BS',obs:'',motivo:'',q:'',cat:'',pago:'EFECTIVO'});

ON.rol=()=>{
  if(S.rol!=='VENDEDOR'&&!['venta','ventas','cotiz','cxc','clientes'].includes(S.view))return;
  S.mopen=null;S.guia=false;S.modals=[];
  if(S.rol==='VENDEDOR'){
    if(S.vf?.edit&&!vEdita(vRegistro(S.vf.edit)))S.vf=null;
    if(S.vf)S.vf.vendedor=vUsuario();
    if(!['venta','ventas','cotiz','cxc','clientes'].includes(S.view))go({view:'venta'});
  }else if(S.rol==='ALMACENERO'&&['venta','ventas','cotiz','cxc','clientes'].includes(S.view))go({view:'inicio'});
};
const vGuia=A.guia;
A.guia=()=>S.rol==='VENDEDOR'?S.modals.push({type:'aviso',title:'Ventas',html:'Busca por nombre o código. Usa F9 para elegir varios productos y F4 para pagar. En Ventas puedes editar tus ventas de hoy.'}):vGuia();

A.vReglas=()=>S.modals.push({type:'vReglas',...vReglas(),lista:vReglas().nombres?.join(', ')||''});
M.vReglas=m=>{
  const b='modals.'+S.modals.indexOf(m);
  return {title:'Reglas de venta',cls:'sm',body:`<div class="g1">${F('Recargo con factura (%)',vMonto(b+'.tasa',m.tasa))}
    ${F("Vendedores (nombres separados por comas)",vCampo(b+".lista",m.lista))}
    <label class="chk"><input type="checkbox" data-b="${b}.verCosto" ${m.verCosto?'checked':''}> Mostrar costo y margen al Vendedor</label>
    ${F('Salida de lotes',`<select data-b="${b}.salidaLotes">${opts([['FEFO','Vence primero'],['PEPS','Entró primero']],m.salidaLotes)}</select>`)}
    ${F('Límite predeterminado (Bs)',vMonto(b+'.limite',m.limite))}
    ${F('Días de crédito por defecto',vCampo(b+'.dias',m.dias,'inputmode="numeric"'))}
    ${F('Plazo máximo (días)',vCampo(b+'.maximo',m.maximo,'inputmode="numeric"'))}
    <label class="chk"><input type="checkbox" data-b="${b}.inicial" ${m.inicial?'checked':''}> Habilitar saldo inicial de SIESAM en Clientes</label>
    ${F('Validez de cotizaciones (días)',vCampo(b+'.validez',m.validez,'inputmode="numeric"'))}
    ${F('Motivos de pérdida separados por comas',vCampo(b+'.motivos',m.motivos))}
    <label class="chk"><input type="checkbox" data-b="${b}.devDia" ${m.devDia?'checked':''}> El Vendedor puede devolver sus ventas de hoy sin autorización</label>
    <p class="hint">El límite y los días rigen para fichas sin valores propios. Con límite cero, solo el dueño puede autorizar crédito.</p>
    <p class="hint">El recargo se aplica una sola vez después de los descuentos. Las ventas facturadas conservan su porcentaje.</p></div>`,foot:vPie('vRegGuardar','Guardar')};
};
A.vRegGuardar=()=>{
  const m=vModal();
  if(!vDueno()||!vValido(m.tasa)||num(m.tasa)>100)return toast('Indica un porcentaje entre 0 y 100.');
  if(!vValido(m.limite)||!vPlazo(m.dias)||!vPlazo(m.maximo)||+m.dias>+m.maximo)return toast('Revisa el límite y los días de crédito. El plazo por defecto debe estar dentro del máximo.');
  if(!vPlazo(m.validez)||!m.motivos.split(',').some(t=>t.trim()))return toast('Indica días de validez y al menos un motivo de pérdida.');
  S.reglasVenta=[{id:'venta',salidaLotes:m.salidaLotes,validez:+m.validez,motivos:m.motivos.trim(),devDia:m.devDia,dias:+m.dias,maximo:+m.maximo,limite:num(m.limite),inicial:m.inicial,tasa:num(m.tasa),verCosto:m.verCosto,nombres:[...new Set(m.lista.split(',').map(n=>n.trim()).filter(Boolean))]}];A.close();
};

/* Listas de Ventas. La selección pertenece a la lista y caduca si la fila desaparece. */
const vlBase=()=>({tab:'vigentes',q:'',per:'TODO',dia:HOY,mes:HOY.slice(0,7),desde:'',hasta:'',det:'1',sel:''});
const vlBot=(a,t,id,ok=id,cls='')=>`<button class="btn ${cls}" data-a="${a}" data-id="${id??''}"${ok?'':' disabled'}>${t}</button>`;
const vlTitulo=(t,marca,excel)=>`<div class="ph" data-marca="${marca}"><div><h1>${t}</h1></div>
  <div class="acts">${vBoton(excel,'Descargar Excel')}${excel==='crExcel'?vBoton('crInforme','Informe de deudores'):''}</div></div>`;
const vlTabs=(p,g,tabs)=>`<div class="tabs">${tabs.map(([k,n,c])=>`<button class="${g.tab===k?'on':''}" data-a="vlTab" data-p="${p}" data-v="${k}">${n}${c==null?'':' ('+c+')'}</button>`).join('')}</div>`;
A.vlTab=t=>{
  const {p,v}=t.dataset,g=S[p];
  if(p==='cr')return A.crTab({dataset:{id:v}});
  g.tab=v;g.sel='';g.proxima=false;
  if(v==='anuladas')g.falta=false;
};
A.vlSel=t=>{
  const {p,id}=t.dataset,g=S[p];
  g.sel=g.sel==id?'':id;
  // render() vuelve a crear la tabla incluso al marcar una línea intermedia.
  const lista=t.closest('.vl-scroll'),x=lista.scrollLeft,y=lista.scrollTop;
  if(x||y)queueMicrotask(()=>{
    const nueva=document.querySelector('#view .vl-scroll');
    if(nueva){nueva.scrollLeft=x;nueva.scrollTop=y}
  });
};
function vlElegida(g,L){
  const x=L.find(x=>(x.c?.id??x.id)==g.sel);
  if(!x)g.sel='';
  return x;
}
A.vlSet=t=>setp(t.dataset.p,t.dataset.v);
const vlBuscar=(p,g,txt,detalle=false)=>`<span class="grow"></span>${detalle?`<span class="cldet">${seg('vlSet',p+'.det',[['1','Con productos'],['0','Resumido']],g.det)}</span>`:''}
  ${vCampo(p+'.q',g.q,`type="search" placeholder="${txt}" aria-label="${txt}"`)}`;
const vlSelect=(p,k,g,t,op,todos)=>`<select data-b="${p}.${k}" aria-label="${t}">${opts(op,g[k],todos)}</select>`;
const vlCheck=(path,val,t)=>`<label class="chk"><input type="checkbox" data-b="${path}" ${val?'checked':''}> ${t}</label>`;
const vlPersonas=(p,g,L,k='vendedor')=>vlSelect(p,k,g,k==='vendedor'?'Vendedor':'Usuario / cajero',
  [...new Set(L.map(x=>x[k]).filter(Boolean))].map(u=>[u,vNombre(u)]),k==='vendedor'?'Todos los vendedores':'Todos los usuarios');
const vlAlm=(p,g)=>vlSelect(p,'alm',g,'Almacén',S.alms.map(a=>[a.id,a.n]),'Todos los almacenes');
const vlCliente=(p,g)=>vlSelect(p,'cliente',g,'Cliente',vActivos().map(c=>[c.id,c.n+' · '+c.id]),'Todos los clientes');
/* Fechas como en Compras: una sola lista (CL_PER de c/compras.js); «Elegir mes», «Un día» e «Intervalo» muestran su campo al lado. */
function vlPeriodo(p,g){
  const f=(k,t,tipo='date')=>vCampo(p+'.'+k,g[k],`id="${p}-${k}" type="${tipo}" max="${tipo==='month'?HOY.slice(0,7):HOY}" aria-label="${t}"`);
  return `<select class="cl-per" data-b="${p}.per" data-on="vlPer" aria-label="Fechas">${opts(CL_PER,g.per)}</select>`
    +(g.per==='DIA'?`<label class="cld on">${f('dia','Día')}</label>`:'')
    +(g.per==='MESX'?`<label class="cld on">${f('mes','Mes','month')}</label>`:'')
    +(g.per==='RANGO'?`<label class="cld on"><span>Del</span>${f('desde','Desde')}<span>al</span>${f('hasta','Hasta')}</label>`:'');
}
ON.vlPer=t=>{const p=t.dataset.b.split('.')[0],g=S[p];g.dia||=HOY;g.mes||=HOY.slice(0,7);g.desde||=HOY.slice(0,8)+'01';g.hasta||=HOY;
  const k={DIA:'dia',MESX:'mes',RANGO:'desde'}[g.per];
  if(k){S.focus='#'+p+'-'+k;setTimeout(()=>{try{document.getElementById(p+'-'+k)?.showPicker()}catch(e){}},0)}};
function vlFecha(g,d){
  switch(g.per){
    case 'HOY':return d===HOY;
    case 'SEM':return d>=addD(HOY,-6)&&d<=HOY;
    case 'MES':return d.startsWith(HOY.slice(0,7));
    case 'MESA':return d.startsWith(mesAdd(HOY.slice(0,7),-1));
    case 'DIA':return d===g.dia;
    case 'MESX':case 'OTRO':return !!g.mes&&d.startsWith(g.mes);
    case 'RANGO':return d>=clDesde(g)&&d<=clHasta(g);
    default:return true;
  }
}
const vlDatos=c=>[c?.id,c?.n,c?.razon,c?.nit,c?.tipo,c?.cel,c?.tel,c?.correo,c?.dir];
const vlTexto=(q,datos)=>!q||norm(datos.join(' ')).includes(norm(q));
const vlDocumento=x=>[x.num,fd(x.fecha),x.nombre,x.cel,x.nit,x.razon,x.obs,x.motivo,vNombre(x.usuario),vNombre(x.vendedor),
  almN(x.alm),...vlDatos(vCliente(x.cliente)),...x.lines.flatMap(l=>[l.cod,l.n,l.unidad,l.nota])];
const vlIdentidad=x=>{
  const c=vCliente(x.cliente);
  return [x.cliente,x.nombre,x.nit||c?.nit,x.razon||c?.razon,x.cel||c?.cel];
};
const vlFicha=x=>{
  const [id,n,nit,razon,cel]=vlIdentidad(x);
  return `<b>${esc([id,n].filter(Boolean).join(' · '))}</b>${vlNota([nit,razon].filter(Boolean).join(' · '))}${vlNota(cel)}`;
};
const vlNota=t=>t?`<div class="hint">${esc(t)}</div>`:'';
const vlTd=(html,cls='')=>`<td class="${cls}">${html??''}</td>`;
const vlBs=n=>vlTd(fm(n),'r');
const vlOjo=(a,x)=>vlTd(`<button class="eye" data-a="${a}" data-id="${x.id}" aria-label="Ver ${esc(x.num||x.n)}">${EYE}</button>`,'ey');
const vlFila=(p,g,x,izq,der='',productos=null)=>{
  const on=g.sel==x.id,rs=productos?.length||1;
  const tr=`<tr data-a="vlSel" data-p="${p}" data-id="${x.id}">`;
  const ck=vlTd(`<input type="checkbox" aria-label="Marcar ${esc(x.num||x.n)}" ${on?'checked':''}>`,'ck');
  const unir=s=>rs>1?s.replaceAll('<td ',`<td rowspan="${rs}" `):s;
  return `<tbody class="cg${on?' sel':''}">${tr}${unir(ck+izq)}${productos?.[0]||''}${unir(der)}</tr>${productos?.slice(1).map(r=>tr+r+'</tr>').join('')||''}</tbody>`;
};
function vlTabla(H,rows,pie=''){
  const cab=['Marcar',...H];
  return `<div class="scroll vl-scroll"><table class="tbl lcp stack vl-tabla"><thead><tr>${cab.map(h=>`<th${h.startsWith('#')?' class="r"':''}>${h==='Marcar'||h==='Ver'?'<span class="vh">'+h+'</span>':h.replace(/^#/,'')}</th>`).join('')}</tr></thead>
    ${rows.join('')||`<tbody><tr><td class="empty" colspan="${cab.length}">Sin registros con estos filtros.</td></tr></tbody>`}
    ${pie?`<tfoot><tr><td colspan="${cab.length}">${pie}</td></tr></tfoot>`:''}</table></div>`;
}
const vlDet=g=>g.det==='1'?['Producto','#Cant.','#Precio','#Dto.','#Importe']:['Productos'];
const vlProducto=l=>[l.cod,l.n,+l.pres>=0?l.unidad:''].filter(Boolean).join(' · ');
function vlLineas(g,x){
  if(g.det!=='1')return [vlTd(sN(x.lines.length,'producto'),'nw')];
  return x.lines.map(l=>vlTd(`${esc(vlProducto(l))}${vlNota(l.nota)}<span class="mq">${fq(l.q)} ${esc(l.unidad)} × ${fm(l.pu)}${l.dl?' − '+fm(l.dl):''}</span>`,'ln')
    +vlTd(fq(l.q)+' '+esc(l.unidad),'r lq')+vlTd(fm(l.pu),'r lc')+vlTd(fm(l.dl),'r ld')+vlTd(fm(l.sub),'r lm'));
}
// Una fila por documento también en Excel. Cada salto de línea corresponde al mismo artículo.
const vlCabExcel=['N.º de productos','Código de producto','Producto','Presentación','Cantidad','Unidad','Precio','Dto.','Importe'];
const vlProdExcel=x=>[x.lines.length,...[l=>l.cod,l=>l.n,l=>+l.pres>=0?l.unidad:'',l=>fq(l.q),l=>l.unidad,l=>vNum(l.pu),l=>vNum(l.dl),l=>vNum(l.sub)]
  .map(f=>x.lines.map(f).join('\n'))];
const vlFotos=(x,a)=>Object.entries(x.pagos).filter(([,p])=>p.foto).map(([met])=>
  `<button class="eye" data-a="${a}" data-id="${x.id}" data-met="${met}" title="Comprobante ${vMetodos[met]}" aria-label="Ver comprobante ${vMetodos[met]}">📷</button>`).join('');
const vlBanco=x=>Object.entries(x.pagos).filter(([,p])=>p.banco||p.ref).map(([k,p])=>[vMetodos[k],p.banco,p.ref].filter(Boolean).join(' · ')).join(' / ');
const vlLimite=c=>vlTd(fm(vLimite(c))+' · '+sN(vDias(c),'día'),'r');

function vClientesFiltrados(g){
  const compras=new Map();
  for(const v of S.ventas)if(v.estado==='VIGENTE'&&v.cliente){
    const id=String(v.cliente),r=compras.get(id)||{n:0,ultima:''};
    r.n++;if(v.fecha>r.ultima)r.ultima=v.fecha;
    compras.set(id,r);
  }
  const b=crBusqueda(S.vCliQ);
  return crAgrupar(vActivos().filter(b.incluye))
    .filter(x=>!g.saldo||x.saldo).map(x=>({...x,nota:b.nota(x.c),...compras.get(String(x.c.id))}));
}
V.clientes=()=>{
  const g=S.vClientes||={sel:''},L=vClientesFiltrados(g),c=vlElegida(g,L),id=c?.c.id;
  return vlTitulo('Clientes','un cliente','vCliExcel')+
    `<div class="tbar vl-bar">${vlBot('vFicha','+ Nuevo cliente','',true,'pri')}${vlBot('vFicha','Editar',id)}${vlBot('vDeCliente','Ventas',id)}
    ${vlBot('crDetalle','Cuenta',id)}${vlBot('crCobrar','Cobrar',id,c?.saldo)}${vDueno()?vlBot('crUnir','Unir',id,id&&vActivos().length>1)+vlBot('crRepetidos','Posibles repetidos','',true):''}
    <span class="grow"></span>${vlCheck('vClientes.saldo',g.saldo,'Con saldo')}
    ${vCampo('vCliQ',S.vCliQ,'type="search" placeholder="Código, cliente, documento o contacto" aria-label="Buscar clientes"')}</div>`+
    vlTabla(['Código','Cliente','Razón social','Documento','Contacto y dirección','#Crédito Bs · plazo','#Saldo Bs','Última compra','#N.º de compras'],
    L.map(({c,saldo,dias,ultima,n,nota})=>vlFila('vClientes',g,c,vlTd(c.id+vlNota(nota))+vlTd('<b>'+esc(c.n)+'</b>')+vlTd(esc(c.razon))
      +vlTd(esc(c.nit||'—')+vlNota(c.tipo))+vlTd(esc([c.cel,c.tel].filter(Boolean).join(' · '))+vlNota(c.correo)+vlNota(c.dir),'vl-texto')
      +vlLimite(c)+vlTd(fm(saldo)+(dias?`<br><span class="ch down">${sN(dias,'día')} de mora</span>`:''),'r')+vlTd(fd(ultima))+vlTd(n||0,'r'))));
};
A.vCliExcel=()=>vCsv('clientes',['Código','Cliente','Razón social','Documento','Tipo','Celular','Teléfono','Correo','Dirección','Límite','Días','Saldo','Días de mora','Última compra','N.º de compras'],
  vClientesFiltrados(S.vClientes).map(({c,saldo,dias,ultima,n})=>[...vlDatos(c),vNum(vLimite(c)),vDias(c),vNum(saldo),dias,ultima,n||0]));
A.vFicha=t=>{
  const rapida=S.view==='venta',q=rapida?S.vf.buscarCliente?.trim():'';
  const d=clone(vCliente(t.dataset.id)||{tipo:rapida?'NIT/CI':'CI'});
  if(!d.id&&q){
    const digitos=q.replace(/\D/g,'');
    if(/^[\d. +\-]+$/.test(q))d[digitos.length===8?'cel':'nit']=digitos;
    else d.n=q;
  }
  S.modals.push({type:'vFicha',rapida,d});
  if(!d.id&&d.nit)ON.vNit();
};
function vCompletarProveedor(d,p){
  const relleno={};
  for(const [k,v] of Object.entries({n:p.n,razon:p.n,cel:p.cel}))
    if(!String(d[k]||'').trim()&&v)d[k]=relleno[k]=v;
  return relleno;
}
ON.vNit=()=>{
  const m=vModal(),d=m.d,p=crProveedor(d.nit);
  // Quitar solo lo autocompletado si se corrige el documento.
  for(const [k,v] of Object.entries(m.relleno||{}))if(d[k]===v)d[k]='';
  m.relleno=p?vCompletarProveedor(d,p):{};
};
M.vFicha=m=>{
  const d=m.d,b='modals.'+S.modals.indexOf(m)+'.d.';
  const campo=(k,t)=>F(t,vCampo(b+k,d[k],k==='cel'?'type="tel"':k==='nit'?'data-on="vNit"':''),{req:k==='n'});
  const p=crProveedor(d.nit),vinculo=d.prov&&crNit(d.nit)===crNit(vCliente(d.id)?.nit)&&PV(d.prov);
  const aviso=p?`<p class="note info">Este NIT es del proveedor ${esc(p.n)}</p>`:'';
  const ficha=vinculo?`<p class="note info">También es proveedor: ${esc(vinculo.n)}</p>`:'';
  return {title:d.id?'Editar cliente':'Nuevo cliente',body:`<div class="g">${campo('n','Nombre')}${campo('cel','Celular')}
    ${m.rapida?'':F('Tipo de documento',`<select data-b="${b}tipo">${opts(['CI','NIT','NIT/CI','Pasaporte'].map(x=>[x,x]),d.tipo)}</select>`)}
    ${campo('nit',m.rapida?'NIT o CI (opcional)':'Documento')}
    ${m.rapida?'':campo('razon','Razón social')+campo('dir','Dirección')+campo('correo','Correo')+campo('tel','Teléfono')}
    ${m.rapida?'':crFicha(d,b)}</div>${ficha||aviso}${crAviso(m)}`,foot:vPie('vCliGuardar','Guardar cliente')};
};
A.vCliGuardar=()=>vGuardarCliente(false);
function vGuardarCliente(confirmado){
  const {d,rapida}=vModal(),otro=crPorNit(d.nit,d.id);
  if(otro)return toast('Este NIT o CI es de '+otro.n+'.');
  const p=crProveedor(d.nit);
  if(p)vCompletarProveedor(d,p);
  if(!d.n?.trim())return toast('Escribe el nombre del cliente.');
  if(!crNit(d.nit)&&!celD(d.cel))return toast('Escribe el celular o el NIT/CI: sin eso no se puede reconocer al cliente. Para una sola compra usa Cliente de mostrador.');
  d.n=d.n.trim();
  if(d.id&&!vCliente(d.id))return toast('La ficha cambió. Vuelve a abrir Clientes.');
  if(!d.id&&!confirmado&&crParecidos(d).length)return S.modals.push({type:'crRevisar',d,rapida});
  if(!rapida&&vDueno()){
    const err=crGuardarFicha(d);
    if(err)return toast(err);
  }
  if(p){d.prov=p.id;d.tipo=p.td||'NIT'}
  if(d.id){
    const actual=vCliente(d.id);
    if(!vDueno()){delete d.limite;delete d.dias}
    if(actual.iniciales)delete d.iniciales;
    if(!p&&crNit(actual.nit)!==crNit(d.nit))d.prov=null;
    Object.assign(actual,d);
  }
  else{
    d.id=++S.seq.id;d.creado=HOY;d.por=vUsuario();S.clientes.push(d);
  }
  if(rapida){S.vf.cliente=String(d.id);ON.vCliente()}
  else S.vCliQ='';
  A.close();toast('Cliente guardado.');
};
function vBuscaCliente(f){
  const q=f.buscarCliente?.trim(),b=crBusqueda(q),L=vActivos(),coinciden=[],otros=[];
  if(q)for(const c of L){
    if(b.nota(c))coinciden.unshift(c);
    else if(b.incluye(c))coinciden.push(c);
    else otros.push(c);
  }
  const lista=q?[...coinciden,...otros]:L;
  const resultados=q?coinciden.slice(0,6).map(c=>vBoton('vElegirCliente',esc(crIdentidad(c)+' '+(b.nota(c)||'')),c.id)).join('')||'<span class="hint">Sin coincidencias</span>':'';
  return `<div class="g1" style="min-width:0">${vCampo('vf.buscarCliente',f.buscarCliente,'type="search" placeholder="Nombre, celular o NIT" aria-label="Buscar cliente"')}
    ${resultados}${F('Cliente',`<select data-b="vf.cliente" data-on="vCliente">${opts(lista.map(x=>[x.id,x.n+(x.nit?' · '+x.nit:'')]),f.cliente,'Cliente de mostrador')}</select>`)}</div>`;
}
A.vElegirCliente=t=>{S.vf.cliente=t.dataset.id;ON.vCliente()};
ON.vCliente=()=>{
  const f=S.vf,c=vCliente(f.cliente);
  f.buscarCliente='';f.contacto='';f.cel='';f.nit=c?.nit||'';f.razon=c?.razon||c?.n||'';
};

/* Cálculo por presentación y descuento real de cada línea, antes del recargo. */
const vPrecio=(p,alm,fac=1)=>{
  const pa=PA(p.id,alm);
  return r2((pa?.precio||r50(costoOf(p,alm)*(1+(pa?.margen??p.margen)/100)))*fac);
};
const vDesc=(l,base)=>r2(l.dm==='PCT'?base*num(l.desc)/100:num(l.desc));
function vCalcular(f){
  const demanda={},alm=f.alm;
  let error='';
  const pedir=(pid,q)=>demanda[pid]=r4((demanda[pid]||0)+q);
  const lines=f.lines.map(({verNota,...l})=>{
    const p=P(l.pid),pr=uniLine(p,l.pres),fac=pr?.factor||1,q=num(l.q),qb=r4(q*fac),pu=num(l.pu);
    const bruto=r2(q*pu),dl=vDesc(l,bruto),sub=r2(bruto-dl);
    if(!p.activo||(+l.pres>=0&&!pr))error='Revisa el producto o la presentación de '+p.n;
    if(!vValido(l.q,3)||!vValido(l.pu)||!qb||!pu||sub<=0||l.desc&&!vValido(l.desc))error='Revisa cantidad, precio y descuento de '+p.n;
    if(p.tipo==='KIT')p.comp.forEach(c=>pedir(c.pid,qb*num(c.q)));
    if(p.tipo==='PRODUCTO')pedir(p.id,qb);
    return {...l,componentes:p.tipo==='KIT'?clone(p.comp):undefined,n:p.n,cod:p.cod,marca:nmOf(S.marcas,p.marca),unidad:pr?.n||uab(p.uni),fac,q,qb,pu,dl,sub,costo:costoOf(p,alm)*fac};
  });
  const sub=r2(lines.reduce((s,l)=>s+l.sub,0)),dg=vDesc(f,sub),base=r2(sub-dg);
  const tasa=f.factura?(f.tasa??vReglas().tasa):0,recargo=r2(base*tasa/100),total=r2(base+recargo);
  for(const l of lines){
    const neto=sub&&l.q?l.sub*base/sub/l.q:0;
    l.bajo=neto<l.costo-1e-7;l.margen=l.costo?(neto/l.costo-1)*100:0;
  }
  if(!lines.length)error='Agrega un producto.';
  else if(f.desc&&!vValido(f.desc)||base<=0||total>=1e9)error='Revisa el descuento general y los importes.';
  return {lines,demanda,sub,dg,recargo,tasa,total,error,bajo:lines.some(l=>l.bajo)};
}

const vVencido=l=>!!l?.venc&&l.venc<HOY;
const vOrdenLotes=(modo=vReglas().salidaLotes)=>(a,b)=>
  (modo==='PEPS'?0:Number(!a.venc)-Number(!b.venc)||(a.venc||'').localeCompare(b.venc||''))||a.fecha.localeCompare(b.fecha);
const vLotes=(pid,alm)=>S.lotes.filter(l=>l.pid===pid&&l.alm===alm&&l.disp>0);
function vDisponible(pid,alm){
  const p=P(pid),stock=PA(pid,alm)?.stock||0;
  if(!p?.lote)return stock;
  return Math.min(stock,r4(vLotes(p.id,alm).reduce((s,l)=>vVencido(l)?s:s+l.disp,0)));
}
function vStockTxt(p,alm){
  if(p.tipo==='KIT')return 'arma '+fq(comboArma(p,alm,vDisponible));
  return p.lote&&PA(p.id,alm)?fq(vDisponible(p.id,alm))+' '+esc(uab(p.uni)):stockTxt(p,alm);
}

/* Agrupar antes de validar permite mezclar rollos, metros y kits del mismo producto.
   Guardamos cada salida con su costo y lote para poder deshacer exactamente la parte que vuelve. */
function vStock(alm,demanda,anterior=[]){
  const salidas=clone(anterior),cambios=[];
  for(const pid of new Set([...Object.keys(demanda),...anterior.map(x=>String(x.pid))])){
    const p=P(pid),pa=PA(pid,alm),prev=salidas.filter(x=>x.pid===p.id);
    let dif=r4((demanda[pid]||0)-prev.reduce((s,x)=>s+x.q,0));
    if(dif>0){
      const lotes=p.lote?vLotes(p.id,alm).sort(vOrdenLotes()):[{disp:pa?.stock||0}];
      if(dif<=r4(pa?.stock||0))for(const l of lotes){
        if(vVencido(l))continue;
        const q=Math.min(dif,l.disp);
        const x={pid:p.id,q,costo:pa.prom,lote:l.num,docOrig:l.doc};
        salidas.push(x);cambios.push(x);
        dif=r4(dif-q);if(!dif)break;
      }
      const vencido=dif&&lotes.find(vVencido);
      if(vencido)return {error:`${lotes.every(vVencido)?'Solo queda stock vencido':'No alcanza el stock vigente'} de ${p.n}: lote ${vencido.num} venció el ${fd(vencido.venc)}. Haz un ajuste o revisa el lote.`};
      if(dif)return {error:'Stock insuficiente de '+p.n+' en '+almN(alm)+'.'};
    }else if(dif<0){
      for(const x of prev.reverse()){
        const q=Math.min(-dif,x.q);
        cambios.push({...x,q:-q});x.q=r4(x.q-q);dif=r4(dif+q);if(!dif)break;
      }
    }
  }
  return {salidas:salidas.filter(x=>x.q),cambios};
}
// Lo que vuelve al almacén sale en un solo movimiento por producto y lote, aunque la venta se haya editado varias veces.
function vJuntar(c){
  const R=[];
  for(const x of c){
    const y=x.q<0&&R.find(r=>r.q<0&&r.pid===x.pid&&r.lote===x.lote&&r.docOrig===x.docOrig);
    if(y){y.costo=(y.costo*y.q+x.costo*x.q)/(y.q+x.q);y.q=r4(y.q+x.q)}else R.push({...x});
  }
  return R;
}
function vMover(v,plan,tipo,doc=v.num){
  const alm=v.alm,info={fecha:HOY,doc,tipo};
  for(const x of vJuntar(plan.cambios)){
    const p=P(x.pid);
    if(x.q>0)salida(p,alm,x.q,x.costo,{...info,lote:x.lote,docOrig:x.docOrig});
    else{
      // No es una compra nueva. Mantener el último costo de compra y su lote original.
      const pa=PA(x.pid,alm),lt=x.lote&&S.lotes.find(l=>l.pid===x.pid&&l.alm===alm&&l.doc===x.docOrig&&l.num===x.lote);
      entrada(p,alm,-x.q,x.costo,{...info,cdoc:pa.ult,lote:lt?'':x.lote});
      S._ent.pop();
      if(lt)lt.disp=r4(lt.disp-x.q);
    }
  }
  v.salidas=plan.salidas;
}


/* Catálogo y búsqueda múltiple. Los lectores que actúan como teclado terminan en Enter. */
Object.assign(VNOM,{venta:'Punto de venta',ventas:'Ventas',clientes:'Clientes'});
const vUbic=p=>nmOf(S.ubics,PA(p.id,S.vf.alm)?.ubic);
const vProductos=(q,cat='')=>{
  const palabras=norm(q).split(/\s+/);
  return S.prods.filter(p=>p.activo&&(!cat||p.categ==cat)&&palabras.every(w=>norm([p.cod,p.n,nmOf(S.marcas,p.marca)].join(' ')).includes(w)));
};
function vAgregar(p){
  const f=S.vf,l=f.lines.find(l=>l.pid==p.id&&String(l.pres)==='-1'&&!l.desc&&!l.nota&&l.cotizado==null&&vValido(l.q,3));
  if(l){l.q=inp(r4(num(l.q)+1));toast(p.n+' · cantidad '+l.q)}
  else f.lines.push({pid:p.id,pres:'-1',q:'1',pu:inp(vPrecio(p,f.alm)),desc:'',dm:'BS',nota:''});
  f.q='';f.pg=1;
}
A.vAgregar=t=>vAgregar(P(t.dataset.id));
A.vQuitar=t=>S.vf.lines.splice(+t.dataset.id,1);
ON.vPres=t=>{
  const l=S.vf.lines[t.dataset.i],p=P(l.pid);
  delete l.cotizado;delete l.lista;
  l.pu=inp(vPrecio(p,S.vf.alm,uniLine(p,l.pres)?.factor));
};
ON.vPagina=()=>S.vf.pg=1;
A.vCat=t=>{S.vf.cat=t.dataset.id;ON.vPagina()};
A.vPagina=t=>S.vf.pg=+t.dataset.id;
/* Catálogo en tarjetas o en filas; la elección queda en este navegador. */
const vCatModo=()=>S.vCatModo||(S.vCatModo=(()=>{try{return localStorage.getItem('mr.vCat')}catch(e){}})()||'tarjetas');
A.vCatModo=t=>{S.vCatModo=t.dataset.id;try{localStorage.setItem('mr.vCat',S.vCatModo)}catch(e){}S.vf.pg=1};
function vEnCarrito(f){
  const m={};
  for(const l of f.lines){const p=P(l.pid);if(p)m[p.id]=r4((m[p.id]||0)+num(l.q)*(uniLine(p,l.pres)?.factor||1))}
  return m;
}
function vCatalogo(f){
  const filas=vCatModo()==='filas',por=filas?15:12,L=vProductos(f.q,f.cat),pags=Math.ceil(L.length/por)||1,pg=Math.min(f.pg||1,pags);
  const cats=[{id:'',n:'Todas'},...S.categs.filter(x=>x.activo)],ya=vEnCarrito(f),hoja=L.slice((pg-1)*por,pg*por);
  const enC=p=>ya[p.id]?`<span class="v-ya">✓ En carrito · ${fq(ya[p.id])} ${esc(uab(p.uni))}</span>`:'';
  const marca=p=>esc(nmOf(S.marcas,p.marca));
  const lista=filas?`<div class="v-lista-w"><table class="v-lista"><thead><tr><th class="v-cod">Código</th><th>Producto</th><th class="r">Stock</th><th class="v-ub">Ubicación</th><th class="r">Precio Bs</th><th aria-label="Agregar"></th></tr></thead><tbody>
      ${hoja.map(p=>`<tr data-a="vAgregar" data-id="${p.id}" class="${ya[p.id]?'ya':''}"><td class="v-cod">${p.cod}</td><td><b>${esc(p.n)}</b> <span class="hint">${marca(p)}</span>${enC(p)}</td>
        <td class="r">${vStockTxt(p,f.alm)}</td><td class="v-ub">${esc(vUbic(p))}</td><td class="r"><b>${fm(vPrecio(p,f.alm))}</b> <span class="hint">/ ${esc(uab(p.uni))}</span></td>
        <td><button class="btn sm v-add" data-a="vAgregar" data-id="${p.id}" aria-label="Agregar ${esc(p.n)}">+</button></td></tr>`).join('')||'<tr><td colspan="6" class="empty">Sin productos.</td></tr>'}</tbody></table></div>`
    :`<div class="v-cards">${hoja.map(p=>`<button class="v-card${ya[p.id]?' ya':''}" data-a="vAgregar" data-id="${p.id}">
      <span class="hint">${p.cod} · ${marca(p)}</span><b>${esc(p.n)}</b>
      <span>${vStockTxt(p,f.alm)} · ${esc(vUbic(p))}</span><strong>Bs ${fm(vPrecio(p,f.alm))} / ${esc(uab(p.uni))}</strong>${enC(p)}</button>`).join('')||'<p class="empty">Sin productos.</p>'}</div>`;
  return `<div class="v-catalogo">
    <div class="v-flex">${vCampo('vf.q',f.q,'type="search" id="v-q" placeholder="Buscar o escanear código" data-on="vPagina"')}${vBoton('vBuscar','Buscar (F9)')}
      <div class="v-seg" role="group" aria-label="Ver catálogo">${[['tarjetas','Tarjetas'],['filas','Filas']].map(([k,t])=>`<button class="btn sm${vCatModo()===k?' pri':''}" data-a="vCatModo" data-id="${k}" aria-pressed="${vCatModo()===k}">${t}</button>`).join('')}</div></div>
    <div class="v-cats">${cats.map(c=>vBoton('vCat',esc(c.n),c.id,String(c.id)===f.cat?'pri':'')).join('')}</div>
    ${lista}
    <div class="v-flex v-pag"><span class="hint">${sN(L.length,'producto')}</span>${L.length>por?`<span>${pg>1?vBoton('vPagina','Anterior',pg-1):''} ${pg} de ${pags} ${pg<pags?vBoton('vPagina','Siguiente',pg+1):''}</span>`:''}</div>
  </div>`;
}
A.vBuscar=()=>{S.modals.push({type:'vBuscar',q:S.vf.q,sel:{},pg:1});S.focus='#v-f9'};
ON.vFiltro=()=>vModal().pg=1;
A.vPagBuscar=t=>vModal().pg=+t.dataset.id;
M.vBuscar=m=>{
  const b='modals.'+S.modals.indexOf(m),L=vProductos(m.q),n=Object.values(m.sel).filter(Boolean).length;
  return {title:'Buscar productos',cls:'lg',body:`<div class="g1">${vCampo(b+'.q',m.q,'id="v-f9" type="search" placeholder="Nombre, marca o código" data-on="vFiltro"')}
    <table class="tbl stack"><thead><tr><th>Producto</th><th>Marca</th><th>Stock</th><th>Unidad</th><th>Precio (Bs)</th><th>Ubicación</th></tr></thead><tbody>
    ${L.slice((m.pg-1)*40,m.pg*40).map(p=>`<tr><td><label class="chk"><input type="checkbox" data-b="${b}.sel.${p.id}" ${m.sel[p.id]?'checked':''}>${p.cod} · ${esc(p.n)}</label></td><td>${esc(nmOf(S.marcas,p.marca))}</td><td>${vStockTxt(p,S.vf.alm)}</td><td>${esc(uab(p.uni))}</td><td>${fm(vPrecio(p,S.vf.alm))}</td><td>${esc(vUbic(p))}</td></tr>`).join('')||'<tr><td colspan="6">Sin coincidencias.</td></tr>'}</tbody></table></div>`,
    foot:(m.pg>1?vBoton('vPagBuscar','Anterior',m.pg-1):'')+(m.pg*40<L.length?vBoton('vPagBuscar','Siguiente',m.pg+1):'')+vPie('vSeleccion','Agregar ('+n+')')};
};
A.vSeleccion=()=>{
  const m=vModal();
  for(const id in m.sel)if(m.sel[id])vAgregar(P(id));
  A.close();
};
document.addEventListener('keydown',e=>{
  if(S.view!=='venta'||e.repeat)return;
  const m=vModal();
  if(!m&&['F4','F9'].includes(e.key)){
    e.preventDefault();if(e.key==='F4')A.vPagar();else A.vBuscar();render();
  }
  const vq=/^vq-(\d+)$/.exec(e.target.id||'');
  if(e.key==='Enter'&&vq){
    e.preventDefault();
    const sig=document.getElementById('vq-'+(+vq[1]+1));
    if(sig){sig.focus();sig.select()}
    return;
  }
  if(e.key!=='Enter'||!['v-q','v-f9'].includes(e.target.id))return;
  e.preventDefault();
  const f=m||S.vf,L=vProductos(f.q),p=L.find(x=>String(x.cod)===f.q.trim())||(L.length===1&&L[0]);
  if(!p)toast('Busca por el código exacto o elige un producto.');
  else if(m){m.sel[p.id]=true;m.q='';m.pg=1}
  else vAgregar(p);
  render();
});

/* Una fila por producto: nombre arriba, datos de apoyo en una línea chica; la nota se abre solo si hace falta. */
A.vNota=t=>{S.vf.lines[+t.dataset.id].verNota=true;S.focus='#vn-'+t.dataset.id};
function vRenglon(l,i){
  const p=P(l.pid),b='vf.lines.'+i,x=S.vf.lines[i],sug=vPrecio(p,S.vf.alm,l.fac),n=esc(l.n);
  const bajo=l.margen<(PA(p.id,S.vf.alm)?.margen??p.margen)-.001;
  const sem=l.bajo?['down','Bajo el costo']:bajo&&l.costo?['wait','Margen bajo']:null;
  const ctl=(k,t,attr='')=>`<input data-b="${b}.${k}" value="${esc(x[k])}" aria-label="${t} · ${n}" inputmode="decimal" autocomplete="off" ${attr}>`;
  const info=[l.cod,num(x.pu)!==sug&&'Sugerido '+fm(sug),vCostoVisible()&&l.costo&&`Costo ${fm(l.costo)} · Margen ${fm(l.margen)} %`].filter(Boolean).join(' · ');
  const nota=x.nota||x.verNota;
  return `<tr class="v-linea"><td><b class="v-pn">${n}</b>
      <div class="v-sub"><span>${info}</span>${sem?`<span class="ch ${sem[0]}">${sem[1]}</span>`:''}${nota?'':`<button class="v-mas" data-a="vNota" data-id="${i}">+ nota</button>`}</div>
      ${nota?`<input class="v-nota" id="vn-${i}" data-b="${b}.nota" value="${esc(x.nota)}" aria-label="Nota del ítem · ${n}" placeholder="Nota del ítem">`:''}</td>
    <td data-t="Unidad">${p.pres.length?`<select data-b="${b}.pres" data-on="vPres" data-i="${i}" aria-label="Presentación · ${n}">${opts([[-1,uab(p.uni)],...p.pres.map((r,j)=>[j,r.n])],l.pres)}</select>`:`<span class="v-u">${esc(l.unidad)}</span>`}</td>
    <td data-t="Cant.">${ctl('q','Cant.',`class="r" id="vq-${i}"`)}</td>
    <td data-t="P.U.">${ctl('pu','P.U.','class="r"')}</td>
    <td data-t="Desc."><div class="v-dsc">${ctl('desc','Desc.','class="r" placeholder="0"')}<select data-b="${b}.dm" aria-label="Tipo de descuento · ${n}">${opts([['BS','Bs'],['PCT','%']],x.dm)}</select></div></td>
    <td data-t="Total" class="r"><b>${fm(l.sub)}</b></td>
    <td><button class="btn sm v-x" data-a="vQuitar" data-id="${i}" title="Quitar" aria-label="Quitar ${n}">×</button></td></tr>
    ${x.cotizado!=null&&sug!==x.lista?`<tr class="v-aviso"><td colspan="7"><div class="note">Cambió el precio de lista de ${n}: de Bs ${fm(x.lista)} a Bs ${fm(sug)}. Cotizado en Bs ${fm(x.cotizado)}.
      ${vBoton('cotPrecio',num(x.pu)===sug?'Volver al cotizado':'Usar precio actual',i)}</div></td></tr>`:''}`;
}
const vTabla=k=>`<div class="v-tab-w"><table class="v-tab"><colgroup><col><col class="c-u"><col class="c-q"><col class="c-p"><col class="c-d"><col class="c-t"><col class="c-x"></colgroup>
  <thead><tr><th>Producto</th><th>Unidad</th><th class="r">Cant.</th><th class="r">P.U.</th><th>Desc.</th><th class="r">Total</th><th aria-label="Quitar"></th></tr></thead>
  <tbody>${k.lines.map(vRenglon).join('')}</tbody></table></div>`;
const vDescuento=(path,l,t)=>`<div class="v-desc">${F(t,vMonto(path+'.desc',l.desc))}
  <select aria-label="Tipo de ${t}" data-b="${path}.dm">${opts([['BS','Bs'],['PCT','%']],l.dm)}</select></div>`;

/* Ficha de venta: lo que el vendedor revisa antes de cobrar. */
A.vFoco=t=>{S.focus=t.dataset.id};
const vPagosFicha=[['EFECTIVO','Efectivo'],['QR','QR'],['TRANSFERENCIA','Transferencia'],['TARJETA','Tarjeta'],['CREDITO','Crédito']];
A.vMetodo=t=>{S.vf.pago=t.dataset.id;S.vf.pagoCambio=true};
const vFr=(t,html,cls='')=>`<div class="v-fr ${cls}"><div class="v-et">${t}</div><div class="v-fv">${html}</div></div>`;
function vPartes(f){
  const c=vCliente(f.cliente),cu=c&&crCuenta(c);
  const cambiar=(sel,t)=>`<button class="v-mas" data-a="vFoco" data-id="${esc(sel)}" aria-label="${t}">Cambiar</button>`;
  const cli=c?`<b>${esc(c.n)}</b><span>Cód. ${c.id}${c.nit?' · '+esc(c.tipo||'NIT/CI')+' '+esc(c.nit):' · Sin NIT/CI'}</span>
      <span>${c.cel?'Cel. '+esc(c.cel):'Sin celular'}</span>
      <span>Debe Bs ${fm(cu.saldo)} · Límite Bs ${fm(vLimite(c))}${cu.dias?` <span class="ch down">${sN(cu.dias,'día')} de mora</span>`:''}</span>`
    :`<b>${esc(f.contacto||'Cliente de mostrador')}</b><span>${f.cel?'Cel. '+esc(f.cel):'Sin nombre ni celular'}</span>`;
  return `<div class="v-partes">
    <div class="v-parte"><div class="v-et">Cliente ${cambiar('[data-b="vf.cliente"]','Cambiar cliente')}</div>${cli}</div>
    <div class="v-parte"><div class="v-et">Vendedor ${vDueno()?cambiar('[data-b="vf.vendedor"]','Cambiar vendedor'):''}</div><b>${esc(vNombre(f.vendedor))}</b>
      <span>${esc(almN(f.alm))}</span><span>${fd(f.edit?vRegistro(f.edit)?.fecha:HOY)}</span></div></div>`;
}
function vPagoFicha(f,k){
  const v=vRegistro(f.edit),fijo=crCobrado(v)>0,c=vCliente(f.cliente);
  const pago=f.edit&&!f.pagoCambio?(v.credito?'CREDITO':Object.keys(v.pagos).length>1?'MIXTO':Object.keys(v.pagos)[0]||'EFECTIVO'):f.pago||'EFECTIVO';
  const chips=`<div class="v-seg v-pagos" role="group" aria-label="Forma de pago">${vPagosFicha.map(([m,t])=>`<button class="btn sm${pago===m?' pri':''}" data-a="vMetodo" data-id="${m}" aria-pressed="${pago===m}" ${fijo?'disabled':''}>${t}</button>`).join('')}</div>`;
  let det;
  if(fijo)det=`<span class="hint">Tiene cobros registrados: la forma de pago no cambia. ${esc(vPagoTexto(v))}</span>`;
  else if(pago==='MIXTO')det=`<span class="hint">Pago repartido · ${esc(vPagoTexto(v))}</span>`;
  else if(pago==='CREDITO'){
    if(!c?.n||celD(c.cel).length<7)det=`<span class="ch down">Para dar crédito elige un cliente con nombre y celular</span>`;
    else{
      const cu=crCuenta(c),prev=v?.cliente==c.id?v.saldo||0:0,nuevo=r2(cu.saldo-prev+k.total);
      det=`<span class="hint">Vence ${fd(addD(v?.fecha||HOY,vDias(c)))} · ${sN(vDias(c),'día')} · Deberá hasta Bs ${fm(nuevo)} de Bs ${fm(vLimite(c))}</span>
        ${nuevo>vLimite(c)?'<span class="ch down">Supera el límite</span>':''}${cu.vencido?'<span class="ch down">Cliente en mora</span>':''}`;
    }
  }else det=`<span class="hint">${pago==='EFECTIVO'?'El cambio se calcula al cobrar.':'Banco y N.º de comprobante al cobrar.'} Al cobrar puedes repartir entre métodos.</span>`;
  return vFr('Pago',chips+`<div class="v-det">${det}</div>`);
}
function vCarrito(f,k){
  const perm=vPermiso(f,k);
  const titulo=f.edit?'Editar venta '+esc(vRegistro(f.edit)?.num):f.cot?'Ficha de cotización':f.origen?'Ficha de venta · '+esc(cotDe(f.origen)?.num):'Ficha de venta';
  return `<section class="sec g1 v-carrito v-ficha">
    <div class="v-flex v-fhead"><div><b>${titulo}</b><span class="hint">${esc(almN(f.alm))} · ${fd(HOY)}</span></div>${vBoton('vReset',f.edit?'Cancelar edición':'Restablecer')}</div>
    ${vPartes(f)}
    <div class="v-flex v-ptit"><b>Productos · ${k.lines.length}</b>${k.lines.length?'<span class="hint">Enter en la cantidad pasa al siguiente</span>':''}</div>
    ${k.lines.length?vTabla(k):'<p class="empty">Elige productos del catálogo o búscalos con F9.</p>'}
    <div class="v-cant v-dos">${vDescuento('vf',f,'Descuento general')}${F('Observaciones',vCampo('vf.obs',f.obs))}</div>
    <div class="v-filas">
    ${f.cot?'':vPagoFicha(f,k)}
    ${vFr('Comprobante',`<label class="chk"><input type="checkbox" data-b="vf.factura" ${f.factura?'checked':''}> Con factura (+${fq(f.tasa??vReglas().tasa)} %)</label>
      ${f.factura?`<div class="g">${F('NIT o CI',vCampo('vf.nit',f.nit),{req:true})}${F('Razón social',vCampo('vf.razon',f.razon),{req:true})}${f.cot?'':F('N.º de factura',vCampo('vf.nf',f.nf,'placeholder="Puede llenarse después"'))}</div>`:`<span class="hint">${f.cot?'Precios sin factura':'Nota de venta'}</span>`}`)}
    ${f.cot?'':vFr('Entrega',`<label class="chk"><input type="checkbox" data-b="vf.pendiente" ${f.pendiente?'checked':''}> Entrega pendiente</label>
      ${f.pendiente?F('Fecha de entrega',vCampo('vf.entrega',f.entrega,'type="date"'),{req:true}):'<span class="hint">Se lleva ahora</span>'}`)}
    ${f.edit?vFr('Motivo',F('Motivo de edición',vCampo('vf.motivo',f.motivo),{req:true})):''}
    </div>
    ${!f.cot&&k.bajo&&!vDueno()?perm?`<span class="ch ${perm.estado==='AUTORIZADO'?'up':'wait'}">Precio · ${perm.estado}</span>`:vBoton('vPedir','Pedir autorización al dueño'):''}
    <div class="v-tot"><div><span>Subtotal</span><b>Bs ${fm(k.sub)}</b></div>
      ${k.dg?`<div><span>Descuento general</span><b>− Bs ${fm(k.dg)}</b></div>`:''}
      ${f.factura?`<div><span>Recargo factura ${fq(k.tasa)} %</span><b>Bs ${fm(k.recargo)}</b></div>`:''}</div>
    <div class="v-flex v-total"><span>Total</span><strong>Bs ${fm(k.total)}</strong><button class="btn pri" data-a="vPagar">${f.cot?'Guardar cotización':f.edit?'Guardar cambios':'Realizar venta'} (F4)</button></div>
  </section>`;
}
V.venta=()=>{
  // Una venta en curso por almacén. Nunca trasladar un precio de otra sucursal.
  const porAlm=S.vCarros||(S.vCarros={});
  if(S.vf&&S.vf.alm!==S.alm){porAlm[S.vf.alm]=S.vf;S.vf=null}
  const f=S.vf||(S.vf=porAlm[S.alm]||vNueva());
  if(porAlm[S.alm]===f||!f.edit&&!f.cot&&!f.origen)delete porAlm[S.alm];
  if(S.rol==='VENDEDOR'&&f.edit&&!vEdita(vRegistro(f.edit))){delete porAlm[S.alm];S.vf=null;return V.venta()}
  if(!vDueno())f.vendedor=vUsuario();
  const c=vCliente(f.cliente),k=vCalcular(f);
  return `<div class="ph"><div><h1>${f.edit?'Editar venta '+esc(vRegistro(f.edit)?.num):f.cot?'Cotizar'+(f.cot.id?' · '+cotDe(f.cot.id)?.num:''):f.origen?'Vender · '+cotDe(f.origen)?.num:'Punto de venta'}</h1><p class="sub">${esc(almN(f.alm))} · ${fd(HOY)}</p></div>
    <div class="acts">${!f.edit&&!f.origen&&!f.cot?.id?vBoton('cotModo',f.cot?'Vender':'Cotizar','','pri'):''}
    <button class="btn" data-a="go" data-v="cotiz">Cotizaciones</button>${vDueno()?vBoton('vReglas','Reglas de venta'):''}<button class="btn" data-a="go" data-v="ventas">Lista de ventas</button></div></div>
    <div class="sec v-cliente">${vBuscaCliente(f)}
    ${vBoton('vFicha','+ Nuevo cliente')}<span class="hint">${c?(c.cel?'Cel. '+esc(c.cel)+'<br>':'')+crResumen(c):f.cot?'Nombre y celular requeridos':f.contacto?esc(f.contacto)+' · '+esc(f.cel):'Al contado'}</span>
    ${F('Vendedor',`<select data-b="vf.vendedor" ${vDueno()?'':'disabled'}>${opts([...new Set(['DUENO',...vUsuarios(),f.vendedor])].map(k=>[k,vNombre(k)]),f.vendedor)}</select>`)}</div>
    ${f.cot?cotCampos(f,c):f.origen?vError(k.error||vStock(f.alm,k.demanda).error):''}
    <div class="v-pos">${vCatalogo(f)}${vCarrito(f,k)}</div>`;
};
A.vReset=()=>{const {edit,cot,origen}=S.vf;S.vf=null;if(cot||origen)go({view:'cotiz'});else if(edit)go({view:'ventas'})};


/* Permiso de un solo uso para este carrito, día, cliente, almacén y costos. */
const vFirma=(f,k)=>JSON.stringify([HOY,f.edit,f.origen,f.version,f.contacto,f.cel,f.alm,f.vendedor,f.cliente,f.nit,f.razon,f.factura,k.tasa,k.dg,k.total,
  k.lines.map(l=>[l.pid,l.fac,l.q,l.pu,l.dl,r4(l.costo)])]);
function vResolver(p,estado){
  Object.assign(p,{estado,resuelto:ahora(),resFecha:HOY,resPor:estado==='VENCIDO'?'':vUsuario()});
}
function vSolicitudes(){
  for(const p of S.permisosVenta)if(p.estado==='PENDIENTE'&&p.fecha<HOY)vResolver(p,'VENCIDO');
  return S.permisosVenta;
}
const vPermiso=(f,k)=>vSolicitudes().find(x=>x.id===f.permiso&&x.fecha===HOY&&x.firma===vFirma(f,k));
A.vPedir=()=>{
  const f=S.vf,k=vCalcular(f);
  if(k.error)return toast(k.error);
  if(!k.bajo||vPermiso(f,k))return;
  f.permiso=++S.seq.id;
  S.permisosVenta.push({id:f.permiso,firma:vFirma(f,k),estado:'PENDIENTE',fecha:HOY,hora:ahora(),alm:f.alm,vendedor:f.vendedor,
    nombre:vCliente(f.cliente)?.n||f.contacto||'Cliente de mostrador',lines:k.lines.filter(l=>l.bajo),total:k.total});
  toast('Solicitud registrada. Espera la autorización del dueño antes de pagar.');
};
A.vPermiso=t=>{
  const p=vSolicitudes().find(x=>x.id==t.dataset.id);
  if(!vDueno()||p?.dev||p?.estado!=='PENDIENTE'||p.fecha!==HOY)return;
  vResolver(p,t.dataset.estado);
};
function vValidar(f,k){
  const v=vRegistro(f.edit);
  if(!['DUENO','VENDEDOR'].includes(S.rol)||S.alm!==f.alm||!vDueno()&&f.vendedor!==vUsuario())return 'Revisa el usuario y el almacén.';
  if(f.edit&&(!vEdita(v)||v.hist.length!==f.version))return 'La venta cambió o ya no puedes editarla. Abre la lista de ventas.';
  if(f.origen&&!cotActual(f.origen,f.version))return 'La cotización cambió o ya está cerrada. Revisa la lista.';
  if(f.origen&&cotEstado(cotDe(f.origen))==='Vencida')return 'La cotización venció. Edítala para renovarla.';
  if(f.pendiente&&(!vFecha(f.entrega)||f.entrega<(v?.fecha||HOY)))return 'Indica una fecha de entrega desde la fecha de venta.';
  if(k.error)return k.error;
  if(f.cliente&&!vCliente(f.cliente))return 'Selecciona de nuevo el cliente.';
  if(v?.cobros?.length&&v.cliente!=f.cliente)return 'Anula los cobros antes de cambiar de cliente.';
  if(v?.credito&&k.total<r2(v.total-v.saldo))return 'El total no puede ser menor que lo ya cobrado.';
  if(f.factura&&(!f.nit.trim()||!f.razon.trim()))return 'Completa NIT o CI y razón social para la factura.';
  if(v&&!f.motivo.trim())return 'Escribe el motivo de edición.';
  if(k.bajo&&!vDueno()&&vPermiso(f,k)?.estado!=='AUTORIZADO')return 'Precio por debajo del costo. Se necesita autorización del dueño.';
}

/* Pago y adelanto. El cambio solo puede salir del efectivo recibido. */
const vMetodos={EFECTIVO:'Efectivo',QR:'QR',TRANSFERENCIA:'Transferencia',TARJETA:'Tarjeta'};
A.vPagar=()=>{
  if(S.vf.cot)return cotGuardar();
  const f=S.vf,k=vCalcular(f),v=vRegistro(f.edit);
  const err=vValidar(f,k)||vStock(f.alm,k.demanda,v?.salidas).error;
  if(err)return toast(err);
  const elegido=f.pago||'EFECTIVO',propio=!v||f.pagoCambio&&!crCobrado(v);
  const credito=propio?elegido==='CREDITO':!!v.credito;
  const pagos=propio?(credito?{}:{[elegido]:{monto:k.total}}):clone(v.pagos);
  if(!propio&&v.total===k.total&&v.cambio)pagos.EFECTIVO={monto:r2((pagos.EFECTIVO?.monto||0)+v.cambio)};
  else if(!propio&&!v.credito&&Object.keys(pagos).length===1)Object.values(pagos)[0].monto=k.total;
  for(const met in vMetodos)pagos[met]||={monto:''};
  const fecha=v?.fecha||HOY,cliente=vCliente(f.cliente),mismo=v&&v.cliente==f.cliente;
  S.modals.push({type:'vPago',pagos,total:k.total,firma:vFirma(f,k),credito,
    venc:mismo&&v.venc||addD(fecha,vDias(cliente)),fecha,cobrado:crCobrado(v)});
};
ON.vCredito=()=>{
  const m=vModal();
  ON.vImporte();
  if(m.credito){
    // Conservar un adelanto que el vendedor ya escribió.
    if(num(m.pagos.EFECTIVO.monto)===m.total)m.pagos.EFECTIVO.monto='';
  }else if(!vImportes(m).recibido)m.pagos.EFECTIVO.monto=inp(m.total);
  if(!S.vf.edit)S.vf.pago=m.credito?'CREDITO':S.vf.pago==='CREDITO'?'EFECTIVO':S.vf.pago;
};
A.vTodo=t=>{
  const m=vModal(),met=t.dataset.id;
  ON.vImporte();
  for(const p of Object.values(m.pagos))p.monto='';
  (m.pagos[met]||={}).monto=inp(m.total);
  if(!S.vf.edit)S.vf.pago=met;
};
ON.vImporte=()=>{vModal().err='';vModal().autCredito=false};
const vMontosValidos=m=>Object.values(m.pagos).every(p=>p.monto===''||vValido(p.monto));
function vImportes(m){
  const recibido=r2(Object.values(m.pagos).reduce((a,p)=>a+num(p.monto),0));
  const dif=r2(recibido+(m.cobrado||0)-m.total);
  let err='';
  if(!vMontosValidos(m))err='Revisa los montos.';
  else if(m.credito){
    if(dif>0||(!dif&&!m.cobrado))err='El adelanto debe ser menor que el total pendiente.';
  }else if(dif<0)err='Faltan Bs '+fm(-dif);
  else if(dif>num(m.pagos.EFECTIVO?.monto))err='El pago sin efectivo supera el total.';
  return {recibido,cambio:Math.max(0,dif),saldo:Math.max(0,-dif),err};
}
function vFormas(m,b){
  return Object.entries(vMetodos).map(([met,t])=>{
    const p=m.pagos[met],path=b+'.pagos.'+met;
    return `<div class="v-flex"><label class="v-flex"><b>${t}</b>${vCampo(path+'.monto',p.monto,'aria-label="'+t+'" inputmode="decimal" data-on="vImporte"')}</label>
      ${m.credito?'':vBoton('vTodo','Todo',met)}</div>
      ${met!=='EFECTIVO'&&num(p.monto)>0?`<div class="g">${F('Banco · '+t,vCampo(path+'.banco',p.banco))}${F('N.º comprobante '+t,vCampo(path+'.ref',p.ref))}<div>${fotoIn(path+'.foto',p.foto,'Tomar foto','vVerFotoPago')}</div></div>`:''}`;
  }).join('');
}
function vRiesgo(m,r){
  if(!m.credito)return {};
  const f=S.vf,c=vCliente(f.cliente),v=vRegistro(f.edit);
  if(!c?.n||celD(c.cel).length<7)return {err:'Para dar crédito elige un cliente con nombre y celular.'};
  if(!vFecha(m.venc)||m.venc<=m.fecha)return {err:'Indica un vencimiento posterior a la venta.'};
  const cuenta=crCuenta(c),prev=v?.cliente==c.id?v.saldo||0:0;
  const nuevo=r2(cuenta.saldo-prev+r.saldo),avisos=[];
  if(cuenta.vencido)avisos.push('Cliente en mora por Bs '+fm(cuenta.vencido));
  if(nuevo>vLimite(c))avisos.push('Supera el límite de Bs '+fm(vLimite(c)));
  if(diasEntre(m.fecha,m.venc)>vReglas().maximo)avisos.push('Supera el plazo máximo de '+vReglas().maximo+' días');
  const aviso=avisos.join(' · ');
  return {aviso,nuevo,err:aviso&&!vDueno()?'Solo el dueño puede autorizar este crédito.':''};
}
M.vPago=m=>{
  const b='modals.'+S.modals.indexOf(m),k=vCalcular(S.vf),r=vImportes(m);
  const riesgo=vRiesgo(m,r);
  const f=S.vf,c=vCliente(f.cliente);
  return {title:m.credito?'Venta a crédito':'Pagar al contado',body:`<div class="g1">
    <div class="v-confirma"><span>Cliente <b>${esc(c?.n||f.contacto||'Cliente de mostrador')}</b>${c?.nit?' · '+esc(c.nit):''}</span>
      <span>Vendedor <b>${esc(vNombre(f.vendedor))}</b></span><span>${f.factura?'Factura · NIT '+esc(f.nit):'Nota de venta'}${f.pendiente?' · Entrega '+fd(f.entrega):''}</span></div>
    <div class="v-flex v-total">Total de venta <strong>Bs ${fm(m.total)}</strong></div>
    <label class="chk"><input type="checkbox" data-b="${b}.credito" data-on="vCredito" ${m.credito?'checked':''} ${m.cobrado?'disabled':''}> Pago posterior (crédito)</label>
    ${m.credito?`${F('Vencimiento',vCampo(b+'.venc',m.venc,'type="date" data-on="vImporte" '+(vDueno()?'':'readonly')))}
      <p class="hint">${m.cobrado?'Cobros registrados Bs '+fm(m.cobrado)+' · Adelanto original':'Adelanto opcional. Deja los montos vacíos para financiar todo.'}</p>`:
      '<p class="hint">Elige «Todo» junto a un método o reparte el total entre varios.</p>'}
    ${m.cobrado?esc(vPagoTexto(vRegistro(S.vf.edit),false))||'Sin adelanto':vFormas(m,b)}
    <div class="v-flex">Recibido Bs ${fm(r.recibido)} <b>${m.credito?'Saldo Bs '+fm(r.saldo):'Cambio Bs '+fm(Math.max(0,r.cambio))}</b></div>
    ${riesgo.nuevo!=null?`<span>Saldo del cliente con esta venta <b>Bs ${fm(riesgo.nuevo)}</b></span>`:''}
    ${vError(riesgo.aviso)}
    ${riesgo.aviso&&vDueno()?`<label class="chk"><input type="checkbox" data-b="${b}.autCredito" ${m.autCredito?'checked':''}> Autorizo esta excepción de crédito</label>`:''}
    ${k.bajo&&vDueno()?`<label class="chk"><input type="checkbox" data-b="${b}.autoriza" ${m.autoriza?'checked':''}> Autorizo vender por debajo del costo</label>`:''}
    ${vError(r.err||riesgo.err||m.err)}</div>`,foot:vPie('vConfirmar',S.vf.edit?'Confirmar edición':'Confirmar venta')};
};
function vResumen(v){
  return [v.nombre,vNombre(v.vendedor),...v.lines.map(l=>`${l.n} · ${fq(l.q)} ${l.unidad} × ${fm(l.pu)} − ${fm(l.dl)} ${l.nota||''}`),
    'Descuento general Bs '+fm(v.dg),v.factura?`Factura ${v.nf||'pendiente'} · ${v.nit} ${v.razon} (+${fq(v.tasa)} %)`:'Sin factura',
    v.obs,v.entrega&&'Por entregar '+fd(v.entrega),vPagoTexto(v),v.excepcion&&vConstancia(v),'Total Bs '+fm(v.total)].filter(Boolean).join(' · ');
}
const vConstancia=({excepcion:x})=>`Crédito autorizado por ${x.por} · ${fd(x.fecha)} ${x.hora} · ${x.motivo} · Saldo del cliente Bs ${fm(x.saldo)}`;
const vPagoTexto=(v,credito=true)=>[
  ...Object.entries(v.pagos).map(([met,p])=>vMetodos[met]+' Bs '+fm(p.monto)+(p.banco?' · '+p.banco:'')+(p.ref?' · N.º '+p.ref:'')),
  credito&&v.credito?'Crédito Bs '+fm(v.credito)+' · Vence '+fd(v.venc)+' · Saldo Bs '+fm(v.saldo):''
].filter(Boolean).join(' + ');
A.vConfirmar=()=>{
  const m=vModal(),f=S.vf,k=vCalcular(f),r=vImportes(m),o=vRegistro(f.edit);
  const riesgo=vRiesgo(m,r);
  m.err=vValidar(f,k)||r.err||riesgo.err;
  if(!m.err&&riesgo.aviso&&!m.autCredito)m.err='Marca la autorización de crédito.';
  if(m.cobrado!==crCobrado(o))m.err='Cambiaron los cobros. Vuelve a abrir el pago.';
  if(m.err)return;
  if(m.firma!==vFirma(f,k)){A.close();return toast('Cambiaron los importes. Revisa y vuelve a pagar.')}
  if(k.bajo&&vDueno()&&!m.autoriza){m.err='Marca la autorización de precio bajo.';return}
  const plan=vStock(f.alm,k.demanda,o?.salidas);
  if(plan.error){m.err=plan.error;return}
  const pagos={};
  for(const [met,p] of Object.entries(m.pagos)){
    const monto=r2(num(p.monto)-(met==='EFECTIVO'?r.cambio:0));
    if(monto>0)pagos[met]={...p,monto};
  }
  const id=o?.id||++S.seq.id,c=vCliente(f.cliente);
  const v={id,num:o?.num||'V-'+pad(S.seq.v=(S.seq.v||0)+1),fecha:o?.fecha||HOY,hora:o?.hora||ahora(),usuario:o?.usuario||vUsuario(),
    vendedor:f.vendedor,alm:f.alm,estado:'VIGENTE',cliente:f.cliente,nombre:c?.n||f.contacto||'Cliente de mostrador',cel:c?.cel||f.cel||'',
    factura:f.factura,nit:f.factura?f.nit.trim():'',razon:f.factura?f.razon.trim():'',nf:f.factura?f.nf.trim():'',
    obs:f.obs,desc:f.desc,dm:f.dm,lines:k.lines,sub:k.sub,dg:k.dg,tasa:k.tasa,recargo:k.recargo,total:k.total,
    pagos,cambio:r.cambio,hist:o?.hist||[],autorizado:k.bajo?'Dueño':''};
  if(m.credito){
    Object.assign(v,{credito:r2(k.total-r.recibido),venc:m.venc,saldo:r.saldo,cobros:o?.cobros||[]});
    if(riesgo.aviso)v.excepcion={fecha:HOY,hora:ahora(),por:ROL[S.rol],motivo:riesgo.aviso,saldo:riesgo.nuevo};
  }
  if(f.pendiente)v.entrega=f.entrega;
  if(o?.entregada&&!f.pendiente)v.entregada=o.entregada;
  if(o?.cotId||f.origen)v.cotId=o?.cotId||f.origen;
  if(o?.demo)v.demo=true;
  if(k.bajo&&!vDueno()){v.permiso=f.permiso;vResolver(vPermiso(f,k),'USADO')}
  if(o)v.hist.push({fecha:HOY,hora:ahora(),por:vNombre(vUsuario()),motivo:f.motivo.trim(),antes:vResumen(o),despues:vResumen(v)});
  vMover(v,plan,o?'EDIT_VENTA':'VENTA');
  if(o)S.ventas[S.ventas.indexOf(o)]=v;else S.ventas.push(v);
  if(f.origen)Object.assign(cotDe(f.origen),{venta:id,estado:'Convertida'});
  S.vf=null;S.modals=[];
  if(o)go({view:'ventas'});
  vAbrir(id);
};

A.vEditar=t=>{
  const v=vRegistro(t.dataset.id);
  if(!vEdita(v))return toast('No puedes editar esta venta.');
  if(S.vf?.lines.length&&!S.vf.edit){
    (S.vCarros||={})[S.vf.alm]=S.vf;
  }
  S.alm=v.alm;
  S.vf={...vNueva(),edit:v.id,version:v.hist.length,vendedor:v.vendedor,cliente:v.cliente,nit:v.nit,razon:v.razon,
    pendiente:!!v.entrega,entrega:v.entrega,contacto:v.cliente?'':v.nombre,cel:v.cel,
    factura:v.factura,nf:v.nf,tasa:v.factura?v.tasa:null,obs:v.obs,desc:v.desc,dm:v.dm,
    lines:v.lines.map(l=>({pid:l.pid,pres:l.pres,q:inp(l.q),pu:inp(l.pu),desc:l.desc,dm:l.dm,nota:l.nota}))};
  go({view:'venta'});
};
A.vAnular=t=>{
  if(vAnula(vRegistro(t.dataset.id)))S.modals.push({type:'vAnular',id:t.dataset.id,motivo:''});
};
M.vAnular=m=>({title:'Anular '+vRegistro(m.id).num,cls:'sm',body:`<p>Solo si la venta no se hizo. Los productos volverán al almacén.</p>
  ${F('Motivo de anulación',vCampo('modals.'+S.modals.indexOf(m)+'.motivo',m.motivo),{req:true})}${vError(m.err)}`,foot:vPie('vAnularDo','Confirmar anulación')});
A.vAnularDo=()=>{
  const m=vModal(),v=vRegistro(m.id);
  if(!vAnula(v)){m.err='Esta venta ya no se puede anular.';return}
  if(!m.motivo.trim()){m.err='Escribe el motivo.';return}
  vMover(v,vStock(v.alm,{},v.salidas),'ANU_VENTA');
  if(v.credito)v.saldo=0;
  Object.assign(v,{estado:'ANULADA',motivo:m.motivo.trim(),anEn:HOY,anHora:ahora(),anPor:ROL[S.rol]});
  /* la cotización de origen vuelve a quedar abierta (vigente, o vencida si ya pasó su fecha) para venderla de nuevo */
  const c=v.cotId&&cotDe(v.cotId);
  if(c&&c.venta===v.id)Object.assign(c,{estado:'Vigente',venta:null,motivo:'Su venta '+v.num+' se anuló'});
  A.close();toast('Venta anulada. Stock actualizado.'+(c&&!c.venta?' La cotización '+c.num+' vuelve a estar abierta.':''));
};


/* Lista, comprobantes e historial */
const vAbrir=id=>S.modals.push({type:'pdf',k:'venta',id});
A.vVer=t=>vAbrir(t.dataset.id);
A.vVerFotoPago=t=>S.modals.push({type:'pdf',k:'venta',preview:t.dataset.p});
A.vFoto=t=>S.modals.push({type:'pdf',k:'venta',id:t.dataset.id,met:t.dataset.met});
A.vFormato=()=>{const m=vModal();m.entrega=!m.entrega};
const vHistoria=v=>v.hist.map(h=>`<details class="v-hist"><summary>${fd(h.fecha)} ${h.hora} · ${esc(h.por)} · ${esc(h.motivo)}</summary>
  <p><b>Antes</b> ${esc(h.antes)}</p><p><b>Después</b> ${esc(h.despues)}</p></details>`).join('');
const vListaNueva=(x={})=>({...vlBase(),cliente:'',...x});
const vTabs=[['vigentes','Vigentes',v=>v.estado==='VIGENTE'],['entregar','Por entregar',v=>v.estado==='VIGENTE'&&v.entrega],
  ['anuladas','Anuladas',v=>v.estado==='ANULADA']];
function vFiltradas(g){
  const enTab=vTabs.find(([k])=>k===g.tab)[2];
  return S.ventas.filter(v=>enTab(v)&&vlFecha(g,v.fecha)&&(!g.falta||v.factura&&!v.nf&&v.estado==='VIGENTE')&&
    (!g.vendedor||v.vendedor===g.vendedor)&&(!g.usuario||v.usuario===g.usuario)&&(!g.cliente||v.cliente==g.cliente)&&
    (!g.alm||v.alm==g.alm)&&(!g.met||v.pagos[g.met])&&(!g.pago||!!v.credito===(g.pago==='cred'))&&
    (!g.factura||!!v.factura===(g.factura==='si'))&&(!g.q||vlTexto(g.q,[...vlDocumento(v),v.nf,vPagoTexto(v),vEstadoLista(v),...(v.devols||[]).map(d=>d.num)])))
    .sort((a,b)=>b.fecha.localeCompare(a.fecha)||b.id-a.id);
}
const vEstadoLista=v=>v.estado==='ANULADA'?'Anulada':v.devols?.length?'Con devolución':v.saldo?'Crédito pendiente':v.entrega?'Vigente':'Pagada';
const vAdelanto=v=>v.credito?r2(v.total-v.credito):0;
const vEntregaLista=v=>v.entregada?'Entregada · '+fd(v.entregada.fecha):v.entrega&&v.estado==='VIGENTE'?'Por entregar · '+fd(v.entrega):'';
const vRegistroLista=v=>fd(v.fecha)+' '+(v.hora||'');
function vFila(v,g){
  const an=v.estado==='ANULADA',dev=vDevuelto(v),e=vEstadoLista(v),ent=vEntregaLista(v);
  const izq=vlTd(`<b>${fd(v.fecha)} · ${v.num}</b>${vlNota('Registro · '+vRegistroLista(v))}${vlNota(almN(v.alm))}
    ${v.cotId?vBoton('cotVer',cotDe(v.cotId)?.num||'Cotización',v.cotId):''}`,'nw')+vlTd(vlFicha(v),'vl-texto');
  const pago=esc(vPagoTexto(v,false))+vlFotos(v,'vFoto')+(v.cambio?vlNota('Cambio Bs '+fm(v.cambio)):'')+
    (v.credito?`<div>Crédito · Adelanto ${fm(vAdelanto(v))}</div><b>Saldo ${fm(v.saldo)}</b><br>Vence ${crVence(v)}`:'')+
    (v.excepcion?vlNota(vConstancia(v)):'');
  const der=vlBs(v.sub)+vlBs(v.dg)+vlTd(v.factura?fm(v.recargo)+vlNota(v.tasa!=null?v.tasa+' %':''):'—','r')+
    vlTd(`<b>${fm(v.total)}</b>${dev?vlNota('Devuelto '+fm(dev))+'Neto '+fm(r2(v.total-dev)):''}`,'r cto')+
    vlTd(pago,'vl-texto')+vlTd(v.factura?'Sí · '+(esc(v.nf)||'<span class="ch wait">N.º pendiente</span>'):'No','nw')+
    vlTd(esc(vNombre(v.vendedor))+vlNota(vNombre(v.usuario)))+
    vlTd(`${esc(v.obs)}${ent?`<div><span class="ch ${v.entrega?'wait':'up'}">${ent}</span></div>`:''}
      ${devResumen(v)}${v.hist.length?`<details data-a=""><summary>Ediciones (${v.hist.length})</summary>${vHistoria(v)}</details>`:''}`,'vl-texto')+
    vlTd(`<span class="ch ${an?'down':dev?'info':v.saldo?'wait':'up'}" title="${esc(v.motivo)}">${e}</span>${an?vlNota([fd(v.anEn),v.anHora,v.anPor,v.motivo].join(' · ')):''}`)+vlOjo('vVer',v);
  return vlFila('vLista',g,v,izq,der,vlLineas(g,v));
}
/* Como «Ventas Generales» y «Util. Bruta» de SIESAM: sin anuladas y descontando devoluciones.
   La utilidad se calcula sin el recargo con factura y con el costo guardado al vender. */
const vDevuelto=v=>crSuma(v.devols||[],'total');
function vUtil(v){
  const k=v.total?(v.total-v.recargo)/v.total:0;
  let ing=v.total*k,costo=v.lines.reduce((s,l)=>s+(l.costo||0)*l.q,0);
  for(const d of v.devols||[])for(const x of d.lines){ing-=x.monto*k;costo-=(v.lines[x.i].costo||0)*x.q}
  return {ing:r2(ing),costo:r2(costo),util:r2(ing-costo)};
}
function vResumenVentas(L){
  const V=L.filter(v=>v.estado==='VIGENTE');
  if(!V.length)return '';
  const suma=f=>r2(V.reduce((s,v)=>s+(+f(v)||0),0)),dev=suma(vDevuelto),cred=suma(v=>v.credito);
  const met=Object.entries(vMetodos).map(([k,t])=>[t,suma(v=>v.pagos[k]?.monto)]).filter(([,n])=>n);
  const u=V.map(vUtil),ing=crSuma(u,'ing'),util=crSuma(u,'util');
  const bruto=suma(v=>v.total),al=[...met.map(([t,n])=>t+' Bs '+fm(n)),cred&&'Crédito Bs '+fm(cred)].filter(Boolean);
  return `<div class="cq-res"><b>${sN(V.length,'venta')} · Neto Bs ${fm(r2(bruto-dev))}</b>
    ${dev?`<span>Vendido Bs ${fm(bruto)}</span><span>Devoluciones −Bs ${fm(dev)}</span>`:''}
    <span>Al vender · ${al.join(' · ')}</span>
    ${vCostoVisible()?`<span>Utilidad bruta <b>Bs ${fm(util)}</b>${ing?' · '+fm(r2(100*util/ing))+' % de lo vendido sin impuesto':''}</span>`:''}</div>`;
}
const vNum=n=>(+n||0).toFixed(2).replace('.',',');
function vCsv(nombre,H,filas){
  const q=v=>'"'+String(v??'').replace(/"/g,'""')+'"';
  const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob(['﻿'+[H,...filas].map(r=>r.map(q).join(';')).join('\r\n')],{type:'text/csv;charset=utf-8'}));
  a.download=nombre+'-'+HOY+'.csv';document.body.appendChild(a);a.click();a.remove();
  toast('Excel descargado (se abre con Excel).');
}
A.vExcel=()=>{
  const ver=vCostoVisible();
  vCsv('ventas',['N.º','Fecha','Registro','Almacén','Estado','Motivo de anulación','Código','Cliente','NIT/CI','Razón social','Celular','Factura','N.º factura','Vendedor','Usuario',
    ...vlCabExcel,'Subtotal','Descuento','Recargo %','Recargo','Total','Devuelto','Neto','Devoluciones','Pagos','Banco y comprobante','Cambio','Crédito','Adelanto','Saldo','Vence','Observaciones','Entrega',...(ver?['Costo','Utilidad bruta']:[])],
    vFiltradas(S.vLista).map(v=>{
      const u=ver&&v.estado==='VIGENTE'?vUtil(v):null;
      return [v.num,v.fecha,vRegistroLista(v),almN(v.alm),vEstadoLista(v),v.motivo,...vlIdentidad(v),v.factura?'Sí':'No',v.factura?v.nf||'N.º pendiente':'',vNombre(v.vendedor),vNombre(v.usuario),
        ...vlProdExcel(v),vNum(v.sub),vNum(v.dg),v.tasa,vNum(v.recargo),vNum(v.total),vNum(vDevuelto(v)),vNum(r2(v.total-vDevuelto(v))),
        v.devols?.map(d=>d.num).join(' · '),vPagoTexto(v,false),vlBanco(v),vNum(v.cambio),vNum(v.credito),vNum(vAdelanto(v)),vNum(v.saldo),v.venc,v.obs,vEntregaLista(v),
        ...(ver?[u?vNum(u.costo):'',u?vNum(u.util):'']:[])];
    }));
};
A.vDeCliente=t=>{S.vLista=vListaNueva({cliente:t.dataset.id});go({view:'ventas'})};
A.vSinCliente=()=>{S.vLista.cliente=''};
V.ventas=()=>{
  const g=S.vLista||=vListaNueva(),L=vFiltradas(g),cl=g.cliente&&vCliente(g.cliente);
  const v=vlElegida(g,L),id=v?.id,vig=v?.estado==='VIGENTE',p='vLista';
  const tabs=vlTabs(p,g,vTabs.map(([k,t,f])=>[k,t,S.ventas.filter(f).length]));
  const barra=`<div class="tbar vl-bar"><button class="btn pri" data-a="go" data-v="venta">+ Nueva venta</button>
    ${vlBot('vVer','Ver',id)}${vlBot('vEditar','Editar',id,vEdita(v))}
    ${v&&devAccion(v)||vlBot('devAbrir',vDueno()?'Devolver':'Solicitar devolución',id,false)}
    ${vlBot('crVenta','Cobrar',id,!!(vig&&v.credito&&v.saldo))}${vlBot('vEntregar','Marcar entregada',id,!!(vig&&v.entrega&&cotRol()))}
    ${vlBot('vAnular','Anular',id,vAnula(v),'danger')}${vlBuscar(p,g,'Buscar venta, cliente o producto…',true)}</div>
    <div class="bar clf">${vlPeriodo(p,g)}${vlPersonas(p,g,S.ventas)}${vlPersonas(p,g,S.ventas,'usuario')}
    ${vlCliente(p,g)}${vlSelect(p,'met',g,'Método',Object.entries(vMetodos),'Todos los métodos')}
    ${vlSelect(p,'pago',g,'Pago',[['cont','Al contado'],['cred','A crédito']],'Contado y crédito')}${vlAlm(p,g)}
    ${vlSelect(p,'factura',g,'Factura',[['si','Con factura'],['no','Sin factura']],'Con y sin factura')}
    ${g.tab!=='anuladas'?vlCheck('vLista.falta',g.falta,'Falta N.º de factura'):''}</div>
    ${cl?`<div class="bar"><span class="ch info">Cliente · ${esc(cl.n)}</span>${vBoton('vSinCliente','Ver todos los clientes')}</div>`:''}`;
  return vlTitulo('Ventas','una venta','vExcel')+tabs+barra+vResumenVentas(L)+
    vlTabla(['Fecha · N.º','Cliente',...vlDet(g),'#Subtotal','#Descuento','#Recargo','#Total Bs','Pago','Factura','Vendedor · Usuario','Observaciones','Estado','Ver'],L.map(v=>vFila(v,g)));
};
function vInicio(){
  if(!vDueno())return '';
  const vencidas=vSolicitudes().filter(p=>p.estado==='VENCIDO');
  const P=S.permisosVenta.filter(p=>!p.dev&&p.estado==='PENDIENTE'&&p.fecha===HOY);
  const E=S.ventas.filter(v=>v.hist.length);
  const nuevos=crNuevos();
  if(!P.length&&!E.length&&!vencidas.length&&!nuevos)return '';
  return `<section class="sec g1"><h2>Ventas</h2>
    ${nuevos?vBoton('crRepetidos','Clientes nuevos parecidos a otros ('+nuevos+')'):''}
    ${P.map(p=>`<div><b>Precio bajo el costo · ${esc(vNombre(p.vendedor))} · ${esc(p.nombre)}</b> · ${p.hora} · ${esc(almN(p.alm))}
      ${p.lines.map(l=>`<p>${esc(l.n)} · ${fq(l.q)} ${esc(l.unidad)} · Costo unitario Bs ${fm(l.costo)} · Margen ${fm(l.margen)} %</p>`).join('')}
      <div class="bar">Total Bs ${fm(p.total)}
      <button class="btn pri" data-a="vPermiso" data-id="${p.id}" data-estado="AUTORIZADO">Autorizar precio</button>
      <button class="btn" data-a="vPermiso" data-id="${p.id}" data-estado="RECHAZADO">Rechazar</button></div></div>`).join('')}
    ${vencidas.length?`<details><summary>Solicitudes vencidas (${vencidas.length})</summary>${vencidas.map(p=>`<p>Vencida · ${fd(p.fecha)} · ${esc(vNombre(p.vendedor))} · ${p.dev?'Devolución '+esc(vRegistro(p.dev.id)?.num):'Precio · '+esc(p.nombre)}</p>`).join('')}</details>`:''}
    ${E.length?`<details><summary>Ventas editadas (${E.length})</summary>${E.reverse().map(v=>`<div>${vBoton('vVer',v.num,v.id)} ${esc(v.nombre)}${vHistoria(v)}</div>`).join('')}</details>`:''}</section>`;
}

/* M.pdf aporta zoom, impresión, descarga y el envío manual por WhatsApp. */
function docVenta(m){
  const v=vRegistro(m.id),an=v?.estado==='ANULADA';
  if(m.met||m.preview)return {title:m.preview?'Comprobante':'Comprobante '+vMetodos[m.met]+' · '+v.num,html:`<article class="pdf"><img class="v-foto" src="${esc(m.preview?getp(m.preview):v.pagos[m.met]?.foto)}" alt="Comprobante"></article>`};
  const d=docModelo(m.entrega?'entrega':'venta',{...m,registro:v}),title=d.titulo+' '+d.num;
  const boton=vBoton('vFormato',m.entrega?'Nota de venta':'Nota de entrega');
  /* la nota de entrega va sin precios, también por WhatsApp */
  const txt=(m.entrega?[title+' · Mundo Riego',fd(v.fecha),v.nombre,...v.lines.map(l=>`${fq(l.q)} ${l.unidad} · ${l.n}`),v.obs]
    :[title+' · Mundo Riego',fd(v.fecha),v.nombre,...v.lines.map(l=>`${fq(l.q)} ${l.unidad} · ${l.n} · Bs ${fm(l.sub)}`),
    'Descuento Bs '+fm(v.dg)+' · Recargo Bs '+fm(v.recargo),'Total Bs '+fm(v.total),v.credito?vPagoTexto(v):'',v.obs]).filter(Boolean).join('\n');
  return {title,txt,cel:v.cel,wa:!an,...docPresentar(d,boton)};
}
