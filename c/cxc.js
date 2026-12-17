/* Cuentas por cobrar. Cada recibo conserva su reparto y el saldo de ese momento.
   La venta lleva el saldo actual y solo los ids de recibos vigentes. */
VNOM.cxc='Cuentas por cobrar';
const crCobrado=v=>v?.credito&&v.estado!=='ANULADA'?r2(v.credito-v.saldo-devAbono(v)):0;
const crSuma=(L,k='saldo')=>r2(L.reduce((s,x)=>s+x[k],0));
const crOrden=(a,b)=>a.fecha.localeCompare(b.fecha)||(a.hora||'').localeCompare(b.hora||'')||a.id-b.id;
const crRecibo=id=>S.cobros.find(p=>p.id==id);
const crMora=v=>v.saldo&&v.venc<HOY?diasEntre(v.venc,HOY):0;
function crCuenta(c,ventas=S.ventas,cobros=S.cobros){
  const vigentes=ventas.filter(v=>v.cliente==c.id&&v.estado==='VIGENTE'&&v.credito);
  const deudas=[...(c.iniciales||[]),...vigentes].sort(crOrden);
  const pagos=cobros.filter(p=>p.cliente==c.id).sort(crOrden).reverse();
  const vencidas=deudas.filter(crMora);
  return {c,deudas,pagos,saldo:crSuma(deudas),vencido:crSuma(vencidas),
    dias:Math.max(0,...vencidas.map(crMora)),ultimo:pagos.find(p=>p.estado==='VIGENTE')?.fecha};
}
// En listados agrupar una sola vez, sin recorrer todas las ventas por cada cliente.
function crAgrupar(clientes){
  const porCliente=L=>{
    const grupos=new Map();
    for(const x of L){
      const id=String(x.cliente);
      if(!grupos.has(id))grupos.set(id,[]);
      grupos.get(id).push(x);
    }
    return grupos;
  };
  const ventas=porCliente(S.ventas),cobros=porCliente(S.cobros);
  return clientes.map(c=>crCuenta(c,ventas.get(String(c.id))||[],cobros.get(String(c.id))||[]));
}
const crCuentas=()=>crAgrupar(vActivos()).sort((a,b)=>b.dias-a.dias||b.vencido-a.vencido||b.saldo-a.saldo);
function crResumen(c,{saldo,dias}=crCuenta(c)){
  return `Saldo Bs ${fm(saldo)} · Límite Bs ${fm(vLimite(c))} · ${sN(vDias(c),'día')}
    ${dias?`<span class="ch down">${sN(dias,'día')} de mora</span>`:''}`;
}

/* La deuda anterior se carga solo después de revisarla. No genera venta ni movimiento de stock. */
function crFicha(d,b){
  if(!vDueno())return `<span class="hint">Límite Bs ${fm(vLimite(d))} · ${sN(vDias(d),'día')} · Solo el dueño puede cambiar el crédito.</span>`;
  const campo=(k,t,val)=>F(t,vCampo(b+k,d[k],`inputmode="decimal" placeholder="${val}"`),{hint:'Por defecto · '+val});
  return campo('limite','Límite de crédito (Bs)',fm(vReglas().limite))+campo('dias','Días de crédito',vReglas().dias)+
    (vReglas().inicial&&!d.iniciales?.length?F('Saldo inicial de SIESAM (Bs)',vMonto(b+'inicial',d.inicial))+
    F('Vencimiento del saldo inicial',vCampo(b+'venceInicial',d.venceInicial,'type="date"')):'')+
    (d.iniciales||[]).map(v=>`<p>${v.num} · Saldo Bs ${fm(v.saldo)} · Vence ${fd(v.venc)}</p>`).join('');
}
function crGuardarFicha(d){
  for(const k of ['limite','dias']){
    if(d[k]==null||d[k]===''){d[k]=null;continue}
    if(k==='dias'?!vPlazo(d[k]):!vValido(d[k]))return 'Revisa el límite y los días de crédito.';
    d[k]=num(d[k]);
  }
  if(d.inicial&&vReglas().inicial&&!d.iniciales?.length){
    const monto=num(d.inicial),venc=d.venceInicial;
    if(!vValido(d.inicial)||monto<=0||monto>=1e9||!vFecha(venc))return 'Indica saldo inicial positivo y vencimiento.';
    const id=++S.seq.id;
    d.iniciales=[{id,num:'SIESAM-'+pad(id),fecha:venc<HOY?venc:HOY,venc,total:monto,credito:monto,saldo:monto,cobros:[],inicial:true}];
  }
  delete d.inicial;delete d.venceInicial;
}

/* Coincidencia exacta o un dígito/letra distinto, de más, de menos o transpuesto. */
function crSimilar(a,b){
  if(!a||!b)return false;
  if(a===b)return true;
  if(Math.min(a.length,b.length)<5||Math.abs(a.length-b.length)>1)return false;
  if(a.length<b.length)return crSimilar(b,a);
  let i=0;
  while(i<b.length&&a[i]===b[i])i++;
  if(a.length!==b.length)return a.slice(i+1)===b.slice(i);
  return a.slice(i+1)===b.slice(i+1)||a[i]===b[i+1]&&a[i+1]===b[i]&&a.slice(i+2)===b.slice(i+2);
}
const crNombre=s=>norm(s).replace(/[^a-z0-9]/g,'');
const crNit=s=>String(s??'').toUpperCase().replace(/[^\p{L}\p{N}]/gu,'');
const crClaves=c=>[crNombre(c.n),crNit(c.nit),celD(c.cel)];
function crCoincide(c,d,a=crClaves(c),b=crClaves(d)){
  return a.some((x,i)=>crSimilar(x,b[i]));
}
const crIdentidad=(c={})=>[c.n,c.nit,c.cel].filter(Boolean).join(' · ');
const crPorNit=(nit,id)=>{
  const k=crNit(nit);
  return k&&vActivos().find(c=>c.id!==id&&crNit(c.nit)===k);
};
const crProveedor=nit=>{
  const k=crNit(nit);
  return k&&PVS().find(p=>crNit(p.nit)===k);
};
function crParecidos(d){
  const claves=crClaves(d);
  return vActivos().filter(c=>c.id!==d.id&&crCoincide(c,d,crClaves(c),claves));
}
function crAviso(m,confirmar=false){
  const {d,rapida}=m,otro=crPorNit(d.nit,d.id);
  if(otro)return `<div class="note v-error" role="alert">Este NIT o CI es de <b>${esc(otro.n)}</b>. ${vBoton('crUsar',rapida?'Usar este cliente':'Abrir su ficha',otro.id)}</div>`;
  const L=crParecidos(d),cel=celD(d.cel);
  return L.length?`<div class="note wait">${confirmar?'':'<b>Clientes parecidos</b>'}${L.map(c=>`<div class="v-flex">
    <span>${cel&&cel===celD(c.cel)?`<b class="cq-vx">Este celular es de ${esc(c.n)}.</b><br>`:''}${esc(crIdentidad(c))}</span>
    ${d.id?'':vBoton('crUsar','Usar este',c.id)}</div>`).join('')}</div>`:'';
}
M.crRevisar=m=>({title:'¿Es alguno de estos?',body:crAviso(m,true),
  foot:vBoton('close','Volver')+(crPorNit(m.d.nit)?'':vBoton('crCrear','Es otra persona, crear igual'))});
A.crCrear=()=>{A.close();vGuardarCliente(true)};
A.crUsar=t=>{
  const c=vCliente(t.dataset.id);
  if(!c)return;
  if(vModal().type==='crRevisar')A.close();
  const m=S.modals.pop();
  if(m.rapida){S.vf.cliente=String(c.id);ON.vCliente()}
  else if(crPorNit(m.d.nit,m.d.id))A.vFicha(t);
  else{S.vCliQ=c.n;S.vClientes={sel:String(c.id)}}
};

// El código o documento anterior sigue encontrando la ficha, incluso después de otra unión.
function crBusqueda(q){
  const unidos=new Map(),k=crNit(q),nombre=crNombre(q);
  if(k)for(const d of S.clientes){
    if(d.activo!==false||!d.unido||String(d.id)!==k&&crNit(d.nit)!==k)continue;
    let c=d;
    const vistos=new Set();
    while(c?.activo===false&&c.unido&&!vistos.has(c.id)){
      vistos.add(c.id);c=S.clientes.find(x=>x.id==c.unido.a);
    }
    if(c&&c.activo!==false)unidos.set(c.id,'(unido desde Cód. '+d.id+')');
  }
  return {nota:c=>unidos.get(c.id),incluye:c=>unidos.has(c.id)||vlTexto(q,vlDatos(c))||
    !!k&&(crNit(c.nit).includes(k)||celD(c.cel).includes(k))||!!nombre&&crNombre(c.n).includes(nombre)};
}
// Una diferencia o transposición deja una clave común al quitar a lo sumo una letra.
function crGrupos(){
  const grupos=[],indice=new Map(),grupo=new Map();
  for(const c of vActivos()){
    const claves=crClaves(c),candidatos=new Set(),g=new Set([c]);
    grupo.set(c,g);
    claves.forEach((s,i)=>{
      if(!s)return;
      const variantes=new Set([s]);
      if(s.length>=5)for(let j=0;j<s.length;j++)variantes.add(s.slice(0,j)+s.slice(j+1));
      for(const v of variantes){
        const k=i+'|'+v;
        if(!indice.has(k))indice.set(k,[]);
        const lista=indice.get(k);
        for(const d of lista)candidatos.add(d);
        lista.push(c);
      }
    });
    for(const d of candidatos){
      const anterior=grupo.get(d);
      if(anterior===g||!crCoincide(c,d,claves))continue;
      for(const x of anterior){g.add(x);grupo.set(x,g)}
    }
  }
  for(const g of new Set(grupo.values()))if(g.size>1)grupos.push([...g]);
  return grupos;
}
function crNuevos(){
  const desde=addD(HOY,-6),L=vActivos(),recientes=L.filter(c=>c.creado>=desde&&c.creado<=HOY);
  if(!recientes.length)return 0;
  const claves=new Map(L.map(c=>[c,crClaves(c)]));
  return recientes.filter(c=>L.some(d=>d!==c&&crCoincide(c,d,claves.get(c),claves.get(d)))).length;
}
A.crRepetidos=()=>{if(vDueno())S.modals.push({type:'crRepetidos'})};
M.crRepetidos=()=>({title:'Posibles repetidos',body:crGrupos().map(G=>`<section class="sec g1">${G.map(c=>{
  const d=G.find(x=>x!==c&&crCoincide(c,x));
  return `<div class="v-flex"><span>Cód. ${c.id} · ${esc(crIdentidad(c))}</span>
    <button class="btn sm" data-a="crUnir" data-id="${c.id}" data-otro="${d.id}">Unir</button></div>`;
}).join('')}</section>`).join('')||'No hay clientes parecidos.',foot:vBoton('close','Cerrar')});
A.crUnir=t=>{
  const c=vCliente(t.dataset.id);
  if(!c||!vDueno())return;
  const otro=vCliente(t.dataset.otro)||crParecidos(c)[0];
  S.modals.push({type:'crUnir',id:c.id,otro:otro?.id||''});
};
M.crUnir=m=>{
  const c=vCliente(m.id),d=vCliente(m.otro);
  return {title:'Unir clientes',body:`<div class="g1"><b>Se conserva · ${esc(crIdentidad(c))}</b>${crResumen(c)}
    ${F('Ficha que se quitará',`<select data-b="modals.${S.modals.indexOf(m)}.otro">${opts(vActivos().filter(x=>x!==c).map(x=>[x.id,crIdentidad(x)]),m.otro,'Elige el duplicado')}</select>`)}
    ${d?`<p>${crResumen(d)}</p><p>Las ventas, las cotizaciones y los cobros pasarán a ${esc(c.n)}. Se mantienen sus condiciones de crédito. Saldo conjunto <b>Bs ${fm(crCuenta(c).saldo+crCuenta(d).saldo)}</b>.</p>`:''}</div>`,
    foot:vPie('crUnirDo','Confirmar unión')};
};
A.crUnirDo=()=>{
  const m=vModal(),c=vCliente(m.id),d=vCliente(m.otro);
  if(!vDueno()||!c||!d||d===c)return toast('Elige dos clientes distintos.');
  const saldo=crCuenta(d).saldo;
  let ventas=0;
  for(const k of ['cel','tel','dir','correo','razon'])if(!c[k]&&d[k])c[k]=d[k];
  if(!c.nit&&d.nit){c.nit=d.nit;c.tipo=d.tipo}
  if(!c.prov&&d.prov)c.prov=d.prov;
  if(d.iniciales){c.iniciales=[...(c.iniciales||[]),...d.iniciales];delete d.iniciales}
  for(const x of [...S.ventas,...S.cots,...S.cobros])if(x.cliente==d.id){
    x.cliente=String(c.id);ventas++;
  }
  for(const f of [S.vf,...Object.values(S.vCarros||{})])if(f?.cliente==d.id)f.cliente=String(c.id);
  d.activo=false;
  d.unido={a:c.id,fecha:HOY,hora:ahora(),por:vUsuario(),ventas,saldo};
  for(const g of [S.vLista,S.cotLista])if(g?.cliente==d.id)g.cliente=String(c.id);
  S.vCliQ='';S.cr=null;A.close();toast('Clientes unidos.');
};

/* La consulta del cliente siempre incluye su historial completo. */
const crNuevo=tab=>({...vlBase(),tab,situacion:tab==='cuentas'?'con':''});
const crFiltros=()=>S.cr||=crNuevo('cuentas');
A.crTab=t=>{S.cr=crNuevo(t.dataset.id)};
A.crDetalle=t=>{
  Object.assign(crFiltros(),{id:t.dataset.id,venta:'',vista:'todos',sel:''});
  if(S.view!=='cxc')go({view:'cxc'});
};
A.crFiltrar=t=>Object.assign(crFiltros(),{venta:t.dataset.id,sel:''});
A.crVista=t=>Object.assign(crFiltros(),{vista:t.dataset.v,venta:'',sel:''});
const crTabla=(cab,filas,pie='')=>`<div class="scroll"><table class="tbl stack"><thead><tr>${cab.map(h=>`<th>${h}</th>`).join('')}</tr></thead>
  <tbody>${filas.join('')||`<tr><td class="empty" colspan="${cab.length}">Sin registros.</td></tr>`}</tbody>
  ${pie?`<tfoot><tr><td colspan="${cab.length}">${pie}</td></tr></tfoot>`:''}</table></div>`;
const crSituacion=(g,x)=>!g.situacion||!!x.saldo===(g.situacion==='con');
const crFiltroSaldo=g=>vlSelect('cr','situacion',g,'Saldo',[['con','Con saldo'],['sin','Sin saldo']],'Todos');
const crVence=v=>crMora(v)?`<span class="cq-vx">${fd(v.venc)}<br>${sN(crMora(v),'día')} de mora</span>`:fd(v.venc);
const crNota=v=>v.inicial?esc(v.num):vBoton('vVer',v.num,v.id);
const crNumFact=v=>v?.nf||(v?.factura?'Pendiente':'—');
const crEstadoVenta=v=>!v.saldo?'Pagada':crMora(v)?'Vencida':'Pendiente';
const crFuncionarios=(g,v)=>v&&(!g.vendedor||v.vendedor===g.vendedor)&&(!g.alm||v.alm==g.alm);
function crFiltradas(g){
  if(g.tab==='cuentas'){
    const b=crBusqueda(g.q);
    return crCuentas().filter(x=>crSituacion(g,x)&&b.incluye(x.c)).map(x=>({...x,nota:b.nota(x.c)}));
  }
  if(g.tab==='trans')return S.ventas.filter(v=>v.estado==='VIGENTE'&&v.credito&&vlFecha(g,v.fecha)&&crSituacion(g,v)&&
    crFuncionarios(g,v)&&(!g.usuario||g.usuario===v.usuario)&&(!g.cliente||v.cliente==g.cliente)&&
    (!g.q||vlTexto(g.q,[...vlDocumento(v),v.nf,fd(v.venc),crEstadoVenta(v)]))).sort(crOrden).reverse();
  const ventas=new Map(S.ventas.map(v=>[v.id,v]));
  return S.cobros.filter(p=>vlFecha(g,p.fecha)&&(!g.usuario||p.por===g.usuario)&&(!g.cliente||p.cliente==g.cliente)&&(!g.met||p.pagos[g.met]))
    .map(p=>({...p,docs:p.reparto.map(l=>ventas.get(l.id))}))
    .filter(p=>(!g.vendedor&&!g.alm||p.docs.some(v=>crFuncionarios(g,v)))&&
      (!g.q||vlTexto(g.q,[...vlDatos(vCliente(p.cliente)),p.num,p.nombre,p.por,p.motivo,p.estado,fd(p.fecha),vPagoTexto(p),
        ...p.reparto.map(l=>l.num),...p.docs.flatMap(v=>v?[v.nf,vNombre(v.vendedor),almN(v.alm)]:[])])))
    .sort(crOrden).reverse();
}
V.cxc=()=>{
  const g=crFiltros(),c=vCliente(g.id);
  if(c)return crDetalle(crCuenta(c),g);
  const L=crFiltradas(g),cuentas=g.tab==='cuentas',trans=g.tab==='trans',sel=vlElegida(g,L);
  const id=cuentas?sel?.c.id:sel?.cliente;
  const acciones=cuentas?crAcciones(id,sel?.saldo):trans?vlBot('crDetalle','Ver detalle',id)+vlBot('vVer','Ver venta',sel?.id)+vlBot('crVenta','Cobrar',sel?.id,sel?.saldo):crAccionesPago(sel);
  const filtros=cuentas?crFiltroSaldo(g):vlPeriodo('cr',g)+vlPersonas('cr',g,S.ventas)+vlCliente('cr',g)+vlAlm('cr',g)+
    (trans?vlPersonas('cr',g,S.ventas,'usuario')+crFiltroSaldo(g):
      vlSelect('cr','usuario',g,'Usuario / cajero',[...new Set(S.cobros.map(p=>p.por))].map(n=>[n,n]),'Todos los usuarios')+
      vlSelect('cr','met',g,'Método',Object.entries(vMetodos),'Todos los métodos'));
  return vlTitulo('Cuentas por cobrar',cuentas?'un cliente':trans?'una venta':'un cobro','crExcel')+
    vlTabs('cr',g,[['cuentas','Cuentas'],['trans','Transacciones'],['pagos','Cobros']])+
    `<div class="tbar vl-bar">${acciones}${vlBuscar('cr',g,cuentas?'Código, cliente, NIT o celular':'Cliente, venta o comprobante…')}</div>
    <div class="bar clf">${filtros}</div>`+(cuentas?crLista(g,L):trans?crTrans(g,L):crPagos(g,L));
};
const crAcciones=(id,saldo)=>vlBot('crDetalle','Ver detalle',id)+vlBot('crEstado','Estado de cuenta',id)+vlBot('crCobrar','Cobrar',id,saldo,'pri');
const crAccionesPago=p=>vlBot('crVer','Ver recibo',p?.id)+vlBot('crAnular','Anular',p?.id,vDueno()&&p?.estado==='VIGENTE','danger');
function crLista(g,L){
  return `<div class="cq-res">Saldo <b>Bs ${fm(crSuma(L))}</b><span class="cq-vx">Vencido <b>Bs ${fm(crSuma(L,'vencido'))}</b></span></div>`+
    vlTabla(['Código','Cliente','Razón social','NIT/CI','Dirección','Celular','#Límite Bs · plazo','#Saldo Bs','#Vencido Bs','Días de mora','Último cobro','Ver'],
      L.map(({c,saldo,vencido,dias,ultimo,nota})=>vlFila('cr',g,c,vlTd(c.id+vlNota(nota))+vlTd('<b>'+esc(c.n)+'</b>')+vlTd(esc(c.razon))+vlTd(esc(c.nit))+
        vlTd(esc(c.dir))+vlTd(esc(c.cel))+vlLimite(c)+vlTd('<b>'+fm(saldo)+'</b>','r')+vlBs(vencido)+
        vlTd(dias?`<span class="ch down">${sN(dias,'día')}</span>`:'—')+vlTd(fd(ultimo))+vlOjo('crDetalle',c))));
}
function crTrans(g,L){
  return vlTabla(['Fecha','N.º venta','N.º factura','Usuario','Vendedor','Código','Cliente','Razón social','Dirección','Celular',
    '#Total','#Adelanto','#Cobrado','#Devuelto','#Saldo Bs','Vence','Estado'],L.map(v=>{
    const c=vCliente(v.cliente);
    return vlFila('cr',g,v,vlTd(fd(v.fecha))+vlTd(crNota(v))+vlTd(esc(crNumFact(v)))+vlTd(esc(vNombre(v.usuario)))+vlTd(esc(vNombre(v.vendedor)))+
      vlTd(esc(v.cliente))+vlTd(esc(v.nombre))+vlTd(esc(v.razon||c?.razon))+vlTd(esc(c?.dir))+vlTd(esc(v.cel||c?.cel))+
      vlBs(v.total)+vlBs(vAdelanto(v))+vlBs(crCobrado(v))+vlBs(vDevuelto(v))+vlTd('<b>'+fm(v.saldo)+'</b>','r')+vlTd(crVence(v),'nw')+
      vlTd(`<span class="ch ${!v.saldo?'up':crMora(v)?'down':'wait'}">${crEstadoVenta(v)}</span>`));
  }),`Saldo total Bs ${fm(crSuma(L))}`);
}
const crMetodos=p=>Object.entries(p.pagos).map(([k,x])=>vMetodos[k]+' '+fm(x.monto)).join(' + ');
const crVendedores=p=>[...new Set(p.docs.filter(Boolean).map(v=>vNombre(v.vendedor)))].join(' · ');
const crComprobante=p=>esc(vlBanco(p))+vlFotos(p,'crFoto');
const crEstadoPago=p=>p.estado==='ANULADO'?'<span class="ch down">Anulado</span>'+vlNota(p.motivo):'<span class="ch up">Vigente</span>';
const crNotas=(p,docs)=>p.reparto.map((l,i)=>docs[i]?crNota(docs[i]):esc(l.num)).join(' ');
const crTotalPagos=L=>crSuma(L.filter(p=>p.estado==='VIGENTE'),'monto');
function crPagos(g,L){
  const vig=L.filter(p=>p.estado==='VIGENTE');
  return `<div class="cq-res"><b>Total Bs ${fm(crTotalPagos(L))}</b>${Object.entries(vMetodos).map(([k,t])=>
    `<span>${t} Bs ${sumF(vig,p=>p.pagos[k]?.monto)}</span>`).join('')}</div>`+
    vlTabla(['N.º recibo','Fecha emisión','Fecha y hora','Ventas','Cliente','Razón social','Usuario','Vendedor','Método','Banco y comprobante',
      '#Saldo anterior','#Pago Bs','#Saldo actual','Estado'],L.map(p=>{
      const c=vCliente(p.cliente);
      return vlFila('cr',g,p,vlTd('<b>'+p.num+'</b>','nw')+vlTd(fd(p.fecha))+vlTd(vRegistroLista(p),'nw')+vlTd(crNotas(p,p.docs))+
        vlTd(vBoton('crDetalle',esc(p.nombre),p.cliente))+vlTd(esc(c?.razon))+vlTd(esc(p.por))+vlTd(esc(crVendedores(p)))+
        vlTd(crMetodos(p))+vlTd(crComprobante(p))+vlBs(crSuma(p.reparto,'ant'))+vlTd('<b>'+fm(p.monto)+'</b>','r')+vlBs(crSuma(p.reparto))+vlTd(crEstadoPago(p)));
    }));
}
A.crExcel=()=>{
  const g=crFiltros(),L=crFiltradas(g);
  if(g.tab==='cuentas')return vCsv('cuentas-por-cobrar',['Código','Cliente','Razón social','NIT/CI','Dirección','Celular','Límite','Días','Saldo','Vencido','Días de mora','Último cobro'],
    L.map(({c,saldo,vencido,dias,ultimo})=>[c.id,c.n,c.razon,c.nit,c.dir,c.cel,vNum(vLimite(c)),vDias(c),vNum(saldo),vNum(vencido),dias,ultimo]));
  if(g.tab==='trans')return vCsv('transacciones',['Fecha','N.º venta','N.º factura','Usuario','Vendedor','Código','Cliente','Razón social','Dirección','Celular',
    'Total','Adelanto','Cobrado','Devuelto','Saldo','Vence','Días de mora','Estado'],L.map(v=>{
      const c=vCliente(v.cliente);
      return [v.fecha,v.num,crNumFact(v),vNombre(v.usuario),vNombre(v.vendedor),v.cliente,v.nombre,v.razon||c?.razon,c?.dir,v.cel||c?.cel,
        vNum(v.total),vNum(vAdelanto(v)),vNum(crCobrado(v)),vNum(vDevuelto(v)),vNum(v.saldo),v.venc,crMora(v),crEstadoVenta(v)];
    }));
  vCsv('cobros',['N.º recibo','Fecha emisión','Fecha y hora','Ventas','Cliente','Razón social','Usuario','Vendedor','Método','Banco y comprobante',
    'Saldo anterior','Pago','Saldo actual','Estado','Motivo'],L.map(p=>[p.num,p.fecha,vRegistroLista(p),p.reparto.map(l=>l.num).join(' · '),p.nombre,
    vCliente(p.cliente)?.razon,p.por,crVendedores(p),crMetodos(p),vlBanco(p),vNum(crSuma(p.reparto,'ant')),vNum(p.monto),vNum(crSuma(p.reparto)),p.estado,p.motivo]));
};
function crDetalle(x,g){
  const c=x.c,D=x.deudas.filter(v=>g.vista==='todos'||!!v.saldo===(g.vista==='con'));
  const L=x.pagos.filter(p=>!g.venta||p.reparto.some(l=>l.id==g.venta)),sel=vlElegida(g,L);
  const ventas=crTabla(['Fecha y hora','Vence','Venta','N.º factura','Total','Pagado','Devuelto','Saldo','Acciones'],D.map(v=>
    `<tr>${vlTd(vRegistroLista(v))}${vlTd(crVence(v))}${vlTd(crNota(v))}${vlTd(esc(crNumFact(v)))}
      ${vlBs(v.total)}${vlBs(r2(vAdelanto(v)+crCobrado(v)))}${vlBs(vDevuelto(v))}${vlBs(v.saldo)}
      <td>${v.saldo?crBotonVenta(c,v):''} ${vBoton('crFiltrar','Ver cobros',v.id,g.venta==v.id?'pri':'')}</td></tr>`),`Saldo total Bs ${fm(crSuma(D))}`);
  const cobros=vlTabla(['N.º recibo','Fecha y hora','N.º factura','Ventas','Método','#Pago Bs','Comprobante','Usuario','Estado'],L.map(p=>{
    const docs=p.reparto.map(l=>vRegistro(l.id)),parte=p.reparto.find(l=>l.id==g.venta);
    return vlFila('cr',g,p,vlTd(p.num,'nw')+vlTd(vRegistroLista(p))+vlTd(docs.map(v=>esc(crNumFact(v))).join('<br>'))+
      vlTd(crNotas(p,docs))+vlTd(crMetodos(p))+vlTd(fm(parte?.monto??p.monto)+(parte&&parte.monto!==p.monto?vlNota('Recibo '+fm(p.monto)) :''),'r')+
      vlTd(crComprobante(p))+vlTd(esc(p.por))+vlTd(crEstadoPago(p)));
  }),`Total cobrado Bs ${fm(g.venta?crSuma(L.filter(p=>p.estado==='VIGENTE').map(p=>p.reparto.find(l=>l.id==g.venta)),'monto'):crTotalPagos(L))}`);
  return `<div class="ph"><div><h1>Cliente ${c.id} · ${esc(c.n)} · ${esc(c.tipo||'Documento')} ${esc(c.nit||'—')}</h1>${esc(c.cel)} · ${crResumen(c,x)}</div>
    <div class="acts">${vBoton('crTab','Volver a cuentas','cuentas')}${vlBot('crEstado','Estado de cuenta',c.id)}${vlBot('crCobrar','Cobrar',c.id,x.saldo,'pri')}</div></div>
    <div class="cq-2 vl-det"><section class="cq-pn"><h2>Detalle de ventas</h2>
    <div class="tbar clf">${seg('crVista','cr.vista',[['todos','Todos'],['con','Con saldo'],['sin','Pagados']],g.vista)}</div>
    ${ventas}</section>
    <section class="cq-pn"><h2>Detalle de cobros ${g.venta?' · '+esc(x.deudas.find(v=>v.id==g.venta)?.num):''}</h2>
    <div class="tbar vl-bar">${crAccionesPago(sel)}${g.venta?vBoton('crFiltrar','Ver todos'):''}</div>${cobros}</section></div>`;
}
/* Cobro directo por cliente (más antiguo primero) o por una sola venta. */
const crBotonVenta=(c,v)=>`<button class="btn sm pri" data-a="crVenta" data-id="${v.id}" data-cliente="${c.id}">Cobrar</button>`;
const crPendientes=m=>{
  const c=vCliente(m.cliente);
  return c?crCuenta(c).deudas.filter(v=>v.saldo&&(!m.venta||v.id==m.venta)):[];
};
A.crCobrar=t=>crAbrir(t.dataset.id);
A.crVenta=t=>crAbrir(t.dataset.cliente||vRegistro(t.dataset.id)?.cliente,t.dataset.id);
function crAbrir(cliente,venta){
  const L=crPendientes({cliente,venta}),total=crSuma(L);
  if(!total)return toast('Sin saldo pendiente.');
  const pagos=Object.fromEntries(Object.keys(vMetodos).map(k=>[k,{monto:k==='EFECTIVO'?inp(total):''}]));
  S.modals.push({type:'crCobro',cliente,venta,total,pagos});
}
function crRepartir(m){
  const {recibido}=vImportes(m),L=crPendientes(m),reparto=[];
  if(!vMontosValidos(m)||recibido<=0||recibido>=1e9)return {err:'Revisa el monto a cobrar.'};
  if(crSuma(L)!==m.total)return {err:'El saldo cambió. Vuelve a abrir el cobro.'};
  if(recibido>m.total)return {err:'El cobro supera el saldo pendiente.'};
  let resto=recibido;
  for(const v of L){
    if(!resto)break;
    const monto=Math.min(resto,v.saldo);
    reparto.push({id:v.id,num:v.num,ant:v.saldo,monto,saldo:r2(v.saldo-monto)});
    resto=r2(resto-monto);
  }
  return {reparto,recibido,L};
}
M.crCobro=m=>{
  const r=crRepartir(m),b='modals.'+S.modals.indexOf(m);
  return {title:'Cobrar · '+(vCliente(m.cliente)?.n||''),body:`<div class="g1">
    <div class="v-flex v-total">Saldo pendiente <strong>Bs ${fm(m.total)}</strong></div>
    <p class="hint">Cambia el importe para un cobro parcial o reparte entre varios métodos.</p>
    ${vFormas(m,b)}
    ${r.err?vError(r.err):`<b>A cobrar Bs ${fm(r.recibido)} · Queda Bs ${fm(m.total-r.recibido)}</b>
      ${crTabla(['Documento','Anterior','A cuenta','Saldo'],r.reparto.map(l=>`<tr>${crCeldas(l)}</tr>`))}`}</div>`,
    foot:vPie('crConfirmar','Confirmar cobro')};
};
A.crConfirmar=()=>{
  const m=vModal(),c=vCliente(m.cliente),r=crRepartir(m);
  if(r.err||!c||!['DUENO','VENDEDOR'].includes(S.rol))return;
  const id=++S.seq.id,pagos={};
  for(const [k,p] of Object.entries(m.pagos))if(num(p.monto))pagos[k]={...p,monto:num(p.monto)};
  S.cobros.push({id,num:'RC-'+pad(S.seq.rc=(S.seq.rc||0)+1),cliente:String(c.id),nombre:c.n,cel:c.cel||'',fecha:HOY,hora:ahora(),por:vNombre(vUsuario()),
    monto:r.recibido,pagos,reparto:r.reparto,estado:'VIGENTE'});
  r.reparto.forEach((l,i)=>{const v=r.L[i];v.saldo=l.saldo;v.cobros.push(id)});
  A.close();A.crVer({dataset:{id}});
};
A.crAnular=t=>{
  if(vDueno()&&crRecibo(t.dataset.id)?.estado==='VIGENTE')S.modals.push({type:'crAnular',id:t.dataset.id,motivo:''});
};
M.crAnular=m=>{
  const p=crRecibo(m.id);
  return {title:'Anular cobro '+p.num,cls:'sm',body:`<p>${esc(p.nombre)} volverá a deber Bs ${fm(p.monto)}.</p>
    ${F('Motivo de anulación',vCampo('modals.'+S.modals.indexOf(m)+'.motivo',m.motivo),{req:true})}${vError(m.err)}`,
    foot:vPie('crAnularDo','Confirmar anulación')};
};
A.crAnularDo=()=>{
  const m=vModal(),p=crRecibo(m.id);
  if(!vDueno()||p?.estado!=='VIGENTE')return;
  if(!m.motivo.trim()){m.err='Escribe el motivo.';return}
  const L=crCuenta(vCliente(p.cliente)).deudas;
  const ventas=p.reparto.map(l=>L.find(v=>v.id===l.id&&v.cobros.includes(p.id)));
  if(ventas.some(v=>!v)){m.err='Revisa las ventas del recibo antes de anular.';return}
  ventas.forEach((v,i)=>{
    v.saldo=r2(v.saldo+p.reparto[i].monto);
    v.cobros=v.cobros.filter(id=>id!==p.id);
  });
  Object.assign(p,{estado:'ANULADO',motivo:m.motivo.trim(),anEn:HOY,anHora:ahora(),anPor:ROL[S.rol]});
  A.close();toast('Cobro anulado. Saldos actualizados.');
};

/* Documentos del visor compartido. */
A.crVer=t=>S.modals.push({type:'pdf',k:'cobro',id:t.dataset.id});
A.crFoto=t=>S.modals.push({type:'pdf',k:'cobro',id:t.dataset.id,met:t.dataset.met});
A.crEstado=t=>S.modals.push({type:'pdf',k:'cliente',id:t.dataset.id,fil:'TODAS',det:true});
A.crInforme=()=>S.modals.push({type:'pdf',k:'deudores'});
const crCeldas=l=>`<td>${l.num}</td><td>${fm(l.ant)}</td><td>${fm(l.monto)}</td><td>${fm(l.saldo)}</td>`;
function docCobro(m){
  const p=crRecibo(m.id),an=p.estado==='ANULADO',title='Recibo de cobro '+p.num;
  if(m.met)return {title:'Comprobante · '+p.num,html:`<article class="pdf"><img class="v-foto" src="${esc(p.pagos[m.met].foto)}" alt="Comprobante"></article>`};
  const txt=[title+' · Mundo Riego',p.nombre,fd(p.fecha),vPagoTexto(p),
    ...p.reparto.map(l=>l.num+' · A cuenta Bs '+fm(l.monto)+' · Saldo Bs '+fm(l.saldo)),'Total Bs '+fm(p.monto),enLetras(p.monto)].join('\n');
  return {title,...docPresentar(docModelo('cobro',{...m,registro:p})),wa:!an,cel:p.cel,txt};
}
function docCliente(m){
  const c=vCliente(m.id),i=S.modals.indexOf(m);
  if(!c)return {title:'Estado de cuenta',html:'Cliente no disponible.'};
  const x=docCuentaFiltrada(c,m),L=x.deudas;
  const txt=['Estado de cuenta · Mundo Riego',c.n,fd(HOY),...L.map(v=>v.num+' · Vence '+fd(v.venc)+' · Saldo Bs '+fm(v.saldo)),'Total Bs '+fm(x.saldo)].join('\n');
  const controles=seg('cqSet','modals.'+i+'.fil',[['CON','Con saldo'],['TODAS','Todas']],m.fil)+conPagos(i,m,'Con pagos');
  return {title:'Estado de cuenta · '+c.n,txt,wa:true,cel:c.cel,...docPresentar(docModelo('cuenta',{...m,registro:x}),controles)};
}
function docDeudores(){
  const L=crCuentas().filter(x=>x.saldo);
  return {title:'Informe de deudores',html:`<article class="pdf">
    ${pdfHd('CUENTAS POR COBRAR',`<b class="pd-t">INFORME DE DEUDORES</b><span>Al ${fd(HOY)}</span>`)}
    <table class="pd-tb"><thead><tr><th>CLIENTE</th><th>CELULAR</th><th>LÍMITE</th><th>ÚLTIMO COBRO</th><th>DÍAS MORA</th><th>VENCIDO</th><th>SALDO</th></tr></thead>
    <tbody>${L.map(x=>`<tr><td>${esc(x.c.n)}</td><td>${esc(x.c.cel)}</td><td>${fm(vLimite(x.c))}</td><td>${fd(x.ultimo)}</td><td>${x.dias}</td><td>${fm(x.vencido)}</td><td>${fm(x.saldo)}</td></tr>`).join('')}</tbody>
    <tfoot><tr><td colspan="5">TOTALES Bs</td><td>${fm(crSuma(L,'vencido'))}</td><td>${fm(crSuma(L))}</td></tr></tfoot></table></article>`};
}

/* Inicio del dueño. Permiso a pedido y un aviso por día y navegador. */
A.crAvisos=async()=>{
  if(!vDueno())return;
  try{
    if(await Notification.requestPermission()!=='granted')toast('Activa las notificaciones en el navegador para recibir avisos.');
  }catch{toast('Este navegador no permite notificaciones.')}
  render();
};
function crAvisar(L){
  if(!vDueno()||!L.length||typeof Notification==='undefined'||Notification.permission!=='granted')return;
  try{
    if(localStorage.getItem('mr.avisoCobros')===HOY)return;
    new Notification('Mundo Riego · Por cobrar',{body:`${sN(L.length,'cuenta')} con vencimiento hasta hoy · Bs ${fm(crSuma(L))}`,tag:'mr-cobros'});
    localStorage.setItem('mr.avisoCobros',HOY);
  }catch{/* Si el navegador lo impide, los avisos siguen en Inicio. */}
}
A.crGrupo=t=>S.crGrupo=+t.dataset.k;
A.crIr=()=>{S.cr=null;go({view:'cxc'})};
function porCobrar(){
  if(!vDueno())return '';
  const L=crCuentas().flatMap(x=>x.deudas.filter(v=>v.saldo).map(({id,num,venc,saldo})=>({id,num,venc,saldo,c:x.c,d:diasA(venc)}))).sort((a,b)=>a.d-b.d);
  const grupos=[L.filter(v=>v.d<0),L.filter(v=>v.d>=0&&v.d<=7),L.filter(v=>v.d>7)];
  const sel=S.crGrupo??Math.max(0,grupos.findIndex(g=>g.length));
  crAvisar(L.filter(v=>v.d<=0));
  return `<div class="igrid"><section class="igp" aria-label="Por cobrar"><div class="gh"><h2>Por cobrar</h2><b>Bs ${fm(crSuma(L))}</b><span class="grow"></span>
    ${typeof Notification!=='undefined'&&Notification.permission==='default'?vBoton('crAvisos','Activar avisos'):''}
    <button class="lnk" data-a="crIr">Ver cuentas por cobrar</button></div><div class="tls">
    ${grupos.map((g,i)=>tl({a:`data-a="crGrupo" data-k="${i}" aria-pressed="${sel===i}"`,k:['Vencido','Esta semana','Próximas'][i],
      c:(g.length?['down','wait',''][i]:'zero')+(sel===i?' open':''),i:['down','wait','m'][i],v:'Bs '+fm(crSuma(g)),
      s:g.length?sN(g.length,'cuenta')+' · '+fd(g[0].venc):'Sin pendientes'})).join('')}</div>
    ${grupos[sel].length?`<div class="pan"><ul class="lst">${grupos[sel].map(v=>`<li><span><b>${esc(v.c.n)}</b> · Cel. ${esc(v.c.cel)||'—'}
      <br>${v.num} · ${fd(v.venc)} · ${v.d<0?sN(-v.d,'día')+' de mora · ':v.d===0?'Vence hoy · ':''}<b>Bs ${fm(v.saldo)}</b></span>
      <span class="acts">${crBotonVenta(v.c,v)}</span></li>`).join('')}</ul></div>`:''}</section></div>`;
}
