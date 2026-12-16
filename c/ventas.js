/* Ventas al contado y a crédito. El formulario vive en la pestaña. Solo la confirmación toca el kardex. */
ROL.VENDEDOR='Vendedor';
Object.assign(ORIG,{EDIT_VENTA:'Edición de venta',ANU_VENTA:'Anulación de venta'});
const vReglas=()=>({id:'venta',tasa:13,verCosto:false,dias:15,maximo:30,limite:0,inicial:false,validez:15,motivos:'Precio, Sin stock, Compró en otro lado, Sin respuesta',devDia:false,...S.reglasVenta[0]});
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
const vCliente=id=>S.clientes.find(c=>c.id==id);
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
const vNueva=()=>({alm:S.alm,vendedor:vUsuario(),cliente:'',nit:'',razon:'',factura:false,nf:'',lines:[],desc:'',dm:'BS',obs:'',motivo:'',q:'',cat:''});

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
  S.reglasVenta=[{id:'venta',validez:+m.validez,motivos:m.motivos.trim(),devDia:m.devDia,dias:+m.dias,maximo:+m.maximo,limite:num(m.limite),inicial:m.inicial,tasa:num(m.tasa),verCosto:m.verCosto,nombres:[...new Set(m.lista.split(',').map(n=>n.trim()).filter(Boolean))]}];A.close();
};

/* Clientes */
V.clientes=()=>{
  const q=norm(S.vCliQ);
  const L=S.clientes.filter(c=>norm([c.n,c.nit,c.razon,c.cel,c.tel].join(' ')).includes(q));
  return `<div class="ph"><h1>Clientes</h1>${vBoton('vFicha','+ Nuevo cliente','','pri')}</div>
    <div class="bar">${vCampo('vCliQ',S.vCliQ,'type="search" placeholder="Nombre, documento o celular"')}</div>
    <div class="scroll"><table class="tbl stack"><thead><tr><th>Nombre</th><th>Documento</th><th>Razón social</th><th>Celular / teléfono</th><th>Dirección y correo</th><th>Crédito</th><th>Acciones</th></tr></thead>
    <tbody>${crAgrupar(L).map(x=>{const c=x.c;return `<tr><td><b>${esc(c.n)}</b></td><td>${c.nit?esc(c.tipo+' '+c.nit):'—'}</td><td>${esc(c.razon)}</td><td>${esc([c.cel,c.tel].filter(Boolean).join(' · '))}</td><td>${esc(c.dir)}<br>${esc(c.correo)}</td><td>${crResumen(c,x)}</td>
      <td><div class="bar">${vBoton('vFicha','Editar',c.id)}${vBoton('vDeCliente','Ventas',c.id)}${vBoton('crDetalle','Cuenta',c.id)}
      ${x.saldo?vBoton('crCobrar','Cobrar',c.id,'pri'):''}${vDueno()&&S.clientes.length>1?vBoton('crUnir','Unir',c.id):''}</div></td></tr>`}).join('')||'<tr><td colspan="7" class="empty">Sin clientes para mostrar.</td></tr>'}</tbody></table></div>`;
};
A.vFicha=t=>S.modals.push({type:'vFicha',rapida:S.view==='venta',d:clone(vCliente(t.dataset.id)||{tipo:S.view==='venta'?'NIT/CI':'CI'})});
M.vFicha=m=>{
  const d=m.d,b='modals.'+S.modals.indexOf(m)+'.d.';
  const campo=(k,t)=>F(t,vCampo(b+k,d[k],k==='cel'?'type="tel"':''),{req:k==='n'});
  return {title:d.id?'Editar cliente':'Nuevo cliente',body:`<div class="g">${campo('n','Nombre')}${campo('cel','Celular')}
    ${m.rapida?'':F('Tipo de documento',`<select data-b="${b}tipo">${opts(['CI','NIT','NIT/CI','Pasaporte'].map(x=>[x,x]),d.tipo)}</select>`)}
    ${campo('nit',m.rapida?'NIT o CI (opcional)':'Documento')}
    ${m.rapida?'':campo('razon','Razón social')+campo('dir','Dirección')+campo('correo','Correo')+campo('tel','Teléfono')}
    ${m.rapida?'':crFicha(d,b)}</div>${crParecidos(d)}`,foot:vPie('vCliGuardar','Guardar cliente')};
};
A.vCliGuardar=()=>{
  const {d,rapida}=vModal();
  if(!d.n?.trim())return toast('Escribe el nombre del cliente.');
  d.n=d.n.trim();
  if(d.id&&!vCliente(d.id))return toast('La ficha cambió. Vuelve a abrir Clientes.');
  if(!rapida&&vDueno()){
    const err=crGuardarFicha(d);
    if(err)return toast(err);
  }
  if(d.id){
    const actual=vCliente(d.id);
    if(!vDueno()){delete d.limite;delete d.dias}
    if(actual.iniciales)delete d.iniciales;
    Object.assign(actual,d);
  }
  else{d.id=++S.seq.id;S.clientes.push(d)}
  if(rapida){S.vf.cliente=String(d.id);ON.vCliente()}
  else S.vCliQ='';
  A.close();toast('Cliente guardado.');
};
ON.vCliente=()=>{
  const f=S.vf,c=vCliente(f.cliente);
  f.contacto='';f.cel='';f.nit=c?.nit||'';f.razon=c?.razon||c?.n||'';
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
  const lines=f.lines.map(l=>{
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

/* Agrupar antes de validar permite mezclar rollos, metros y kits del mismo producto.
   Guardamos cada salida con su costo y lote para poder deshacer exactamente la parte que vuelve. */
function vStock(alm,demanda,anterior=[]){
  const salidas=clone(anterior),cambios=[];
  for(const pid of new Set([...Object.keys(demanda),...anterior.map(x=>String(x.pid))])){
    const p=P(pid),pa=PA(pid,alm),prev=salidas.filter(x=>x.pid===p.id);
    let dif=r4((demanda[pid]||0)-prev.reduce((s,x)=>s+x.q,0));
    if(dif>0){
      const lotes=p.lote?S.lotes.filter(x=>x.pid===p.id&&x.alm===alm&&x.disp>0).sort((a,b)=>a.fecha.localeCompare(b.fecha)):[{disp:pa?.stock||0}];
      if(dif<=r4(pa?.stock||0))for(const l of lotes){
        const q=Math.min(dif,l.disp);
        const x={pid:p.id,q,costo:pa.prom,lote:l.num,docOrig:l.doc};
        salidas.push(x);cambios.push(x);
        dif=r4(dif-q);if(!dif)break;
      }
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
  S.vf.lines.push({pid:p.id,pres:'-1',q:'1',pu:inp(vPrecio(p,S.vf.alm)),desc:'',dm:'BS',nota:''});
  S.vf.q='';S.vf.pg=1;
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
function vCatalogo(f){
  const L=vProductos(f.q,f.cat),pg=Math.min(f.pg||1,Math.ceil(L.length/12)||1);
  const cats=[{id:'',n:'Todas'},...S.categs.filter(x=>x.activo)];
  return `<div class="v-catalogo">
    <div class="v-flex">${vCampo('vf.q',f.q,'type="search" id="v-q" placeholder="Buscar o escanear código" data-on="vPagina"')}${vBoton('vBuscar','Buscar (F9)')}</div>
    <div class="v-productos"><div class="v-cats">${cats.map(c=>vBoton('vCat',esc(c.n),c.id,String(c.id)===f.cat?'pri':'')).join('')}</div>
    <div><div class="v-cards">${L.slice((pg-1)*12,pg*12).map(p=>`<button class="v-card" data-a="vAgregar" data-id="${p.id}">
      <span class="hint">${p.cod} · ${esc(nmOf(S.marcas,p.marca))}</span><b>${esc(p.n)}</b>
      <span>${stockTxt(p,f.alm)} · ${esc(vUbic(p))}</span><strong>Bs ${fm(vPrecio(p,f.alm))} / ${esc(uab(p.uni))}</strong></button>`).join('')||'<p class="empty">Sin productos.</p>'}</div>
      ${L.length>12?`<div class="v-flex">${pg>1?vBoton('vPagina','Anterior',pg-1):''}${pg} de ${Math.ceil(L.length/12)} ${pg*12<L.length?vBoton('vPagina','Siguiente',pg+1):''}</div>`:''}</div></div>
  </div>`;
}
A.vBuscar=()=>{S.modals.push({type:'vBuscar',q:S.vf.q,sel:{},pg:1});S.focus='#v-f9'};
ON.vFiltro=()=>vModal().pg=1;
A.vPagBuscar=t=>vModal().pg=+t.dataset.id;
M.vBuscar=m=>{
  const b='modals.'+S.modals.indexOf(m),L=vProductos(m.q),n=Object.values(m.sel).filter(Boolean).length;
  return {title:'Buscar productos',cls:'lg',body:`<div class="g1">${vCampo(b+'.q',m.q,'id="v-f9" type="search" placeholder="Nombre, marca o código" data-on="vFiltro"')}
    <table class="tbl stack"><thead><tr><th>Producto</th><th>Marca</th><th>Stock</th><th>Unidad</th><th>Precio (Bs)</th><th>Ubicación</th></tr></thead><tbody>
    ${L.slice((m.pg-1)*40,m.pg*40).map(p=>`<tr><td><label class="chk"><input type="checkbox" data-b="${b}.sel.${p.id}" ${m.sel[p.id]?'checked':''}>${p.cod} · ${esc(p.n)}</label></td><td>${esc(nmOf(S.marcas,p.marca))}</td><td>${stockTxt(p,S.vf.alm)}</td><td>${esc(uab(p.uni))}</td><td>${fm(vPrecio(p,S.vf.alm))}</td><td>${esc(vUbic(p))}</td></tr>`).join('')||'<tr><td colspan="6">Sin coincidencias.</td></tr>'}</tbody></table></div>`,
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

const vDescuento=(path,l,t)=>`<div class="v-desc">${F(t,vMonto(path+'.desc',l.desc))}
  <select aria-label="Tipo de ${t}" data-b="${path}.dm">${opts([['BS','Bs'],['PCT','%']],l.dm)}</select></div>`;
function vLinea(l,i){
  const p=P(l.pid),b='vf.lines.'+i,x=S.vf.lines[i],sug=vPrecio(p,S.vf.alm,l.fac);
  const bajo=l.margen<(PA(p.id,S.vf.alm)?.margen??p.margen)-.001;
  const sem=l.bajo?['down','Bajo el costo']:bajo&&l.costo?['wait','Margen bajo']:['up','Bien'];
  return `<div class="v-linea">
    <div class="v-flex"><b>${esc(l.n)}</b>${vBoton('vQuitar','Quitar',i)}</div>
    ${x.cotizado!=null&&sug!==x.lista?`<div class="note">Cambió el precio de lista de Bs ${fm(x.lista)} a Bs ${fm(sug)}. Cotizado en Bs ${fm(x.cotizado)}.
      ${vBoton('cotPrecio',num(x.pu)===sug?'Volver al cotizado':'Usar precio actual',i)}</div>`:''}
    <div class="v-cant">
    ${F('Presentación',`<select data-b="${b}.pres" data-on="vPres" data-i="${i}">${opts([[-1,nmOf(S.unis,p.uni)],...p.pres.map((r,j)=>[j,r.n])],l.pres)}</select>`)}
    ${F('Cant.',vMonto(b+'.q',x.q))}${F('P.U.',vMonto(b+'.pu',x.pu))}${vDescuento(b,x,'Desc.')}</div>
    <div class="v-flex"><span class="ch ${sem[0]}">${sem[1]}</span><span class="hint">Sugerido Bs ${fm(sug)}${vCostoVisible()?` · Costo Bs ${fm(l.costo)} · Margen ${fm(l.margen)} %`:''}</span></div>
    <div class="v-flex">${vCampo(b+'.nota',l.nota,'placeholder="Nota del ítem"')}<b>Bs ${fm(l.sub)}</b></div></div>`;
}
/* Cotizar y vender una cotización: una fila por producto para corregir cantidades de corrido. */
function vCorta(l,i){
  const p=P(l.pid),b='vf.lines.'+i,x=S.vf.lines[i],sug=vPrecio(p,S.vf.alm,l.fac),n=esc(l.n);
  const bajo=l.margen<(PA(p.id,S.vf.alm)?.margen??p.margen)-.001;
  const sem=l.bajo?['down','Bajo el costo']:bajo&&l.costo?['wait','Margen bajo']:null;
  const ctl=(k,t,attr='')=>`<input data-b="${b}.${k}" value="${esc(x[k])}" aria-label="${t} · ${n}" inputmode="decimal" autocomplete="off" ${attr}>`;
  const info=[num(x.pu)!==sug&&'Sugerido Bs '+fm(sug),vCostoVisible()&&`Costo Bs ${fm(l.costo)} · Margen ${fm(l.margen)} %`].filter(Boolean).join(' · ');
  return `<tr><td><span class="hint">${l.cod}</span> <b>${n}</b>${sem?` <span class="ch ${sem[0]}">${sem[1]}</span>`:''}
      ${info?`<span class="hint v-info">${info}</span>`:''}
      <input class="v-nota" data-b="${b}.nota" value="${esc(x.nota)}" aria-label="Nota del ítem · ${n}" placeholder="+ Nota del ítem"></td>
    <td data-t="Unidad"><select data-b="${b}.pres" data-on="vPres" data-i="${i}" aria-label="Presentación · ${n}">${opts([[-1,nmOf(S.unis,p.uni)],...p.pres.map((r,j)=>[j,r.n])],l.pres)}</select></td>
    <td data-t="Cant.">${ctl('q','Cant.',`class="r" id="vq-${i}"`)}</td>
    <td data-t="P.U.">${ctl('pu','P.U.','class="r"')}</td>
    <td data-t="Desc."><div class="v-dsc">${ctl('desc','Desc.','class="r"')}<select data-b="${b}.dm" aria-label="Tipo de descuento · ${n}">${opts([['BS','Bs'],['PCT','%']],x.dm)}</select></div></td>
    <td data-t="Total" class="r"><b>${fm(l.sub)}</b></td>
    <td><button class="btn sm v-x" data-a="vQuitar" data-id="${i}" title="Quitar" aria-label="Quitar ${n}">×</button></td></tr>
    ${x.cotizado!=null&&sug!==x.lista?`<tr class="v-aviso"><td colspan="7"><div class="note">Cambió el precio de lista de ${n}: de Bs ${fm(x.lista)} a Bs ${fm(sug)}. Cotizado en Bs ${fm(x.cotizado)}.
      ${vBoton('cotPrecio',num(x.pu)===sug?'Volver al cotizado':'Usar precio actual',i)}</div></td></tr>`:''}`;
}
const vTablaCorta=k=>`<div class="v-tab-w"><table class="v-tab"><colgroup><col><col class="c-u"><col class="c-q"><col class="c-p"><col class="c-d"><col class="c-t"><col class="c-x"></colgroup>
  <thead><tr><th>Producto</th><th>Unidad</th><th class="r">Cant.</th><th class="r">P.U.</th><th>Desc.</th><th class="r">Total</th><th aria-label="Quitar"></th></tr></thead>
  <tbody>${k.lines.map(vCorta).join('')}</tbody></table></div>
  <p class="hint">Enter en la cantidad pasa al producto siguiente.</p>`;
function vCarrito(f,k){
  const perm=vPermiso(f,k),corta=f.cot||f.origen;
  return `<section class="sec g1 v-carrito">
    <div class="v-flex"><b>${corta?'Productos':'Carrito'} · ${k.lines.length}</b>${vBoton('vReset',f.edit?'Cancelar edición':'Restablecer')}</div>
    ${k.lines.length?corta?vTablaCorta(k):k.lines.map(vLinea).join(''):'<p class="empty">Elige productos o búscalos con F9.</p>'}
    <div class="v-cant v-dos">${vDescuento('vf',f,'Descuento general')}${F('Observaciones',vCampo('vf.obs',f.obs))}</div>
    <label class="chk"><input type="checkbox" data-b="vf.factura" ${f.factura?'checked':''}> Con factura (+${fq(f.tasa??vReglas().tasa)} %)</label>
    ${f.factura?`<div class="g">${F('NIT o CI',vCampo('vf.nit',f.nit),{req:true})}${F('Razón social',vCampo('vf.razon',f.razon),{req:true})}${f.cot?'':F('N.º de factura',vCampo('vf.nf',f.nf,'placeholder="Puede llenarse después"'))}</div>`:''}
    ${f.cot?'':`<label class="chk"><input type="checkbox" data-b="vf.pendiente" ${f.pendiente?'checked':''}> Entrega pendiente</label>
    ${f.pendiente?F('Fecha de entrega',vCampo('vf.entrega',f.entrega,'type="date"'),{req:true}):''}`}
    ${f.edit?F('Motivo de edición',vCampo('vf.motivo',f.motivo),{req:true}):''}
    ${f.factura||k.dg?`<div class="hint">Subtotal Bs ${fm(k.sub)} · Descuento Bs ${fm(k.dg)} · Recargo Bs ${fm(k.recargo)}</div>`:''}
    ${!f.cot&&k.bajo&&!vDueno()?perm?`<span class="ch ${perm.estado==='AUTORIZADO'?'up':'wait'}">Precio · ${perm.estado}</span>`:vBoton('vPedir','Pedir autorización al dueño'):''}
    <div class="v-flex v-total"><strong>Bs ${fm(k.total)}</strong><button class="btn pri" data-a="vPagar">${f.cot?'Guardar cotización':f.edit?'Guardar cambios':'Realizar venta'} (F4)</button></div>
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
    <div class="sec v-cliente">${F('Cliente',`<select data-b="vf.cliente" data-on="vCliente">${opts(S.clientes.map(x=>[x.id,x.n+(x.nit?' · '+x.nit:'')]),f.cliente,'Cliente de mostrador')}</select>`)}
    ${vBoton('vFicha','+ Nuevo cliente')}<span class="hint">${c?(c.cel?'Cel. '+esc(c.cel)+'<br>':'')+crResumen(c):f.cot?'Nombre y celular requeridos':f.contacto?esc(f.contacto)+' · '+esc(f.cel):'Al contado'}</span>
    ${F('Vendedor',`<select data-b="vf.vendedor" ${vDueno()?'':'disabled'}>${opts([...new Set(['DUENO',...vUsuarios(),f.vendedor])].map(k=>[k,vNombre(k)]),f.vendedor)}</select>`)}</div>
    ${f.cot?cotCampos(f,c):f.origen?vError(k.error||vStock(f.alm,k.demanda).error):''}
    <div class="v-pos${f.cot||f.origen?' v-ancho':''}">${vCatalogo(f)}${vCarrito(f,k)}</div>`;
};
A.vReset=()=>{const {edit,cot,origen}=S.vf;S.vf=null;if(cot||origen)go({view:'cotiz'});else if(edit)go({view:'ventas'})};


/* Permiso de un solo uso para este carrito, día, cliente, almacén y costos. */
const vFirma=(f,k)=>JSON.stringify([HOY,f.edit,f.origen,f.version,f.contacto,f.cel,f.alm,f.vendedor,f.cliente,f.nit,f.razon,f.factura,k.tasa,k.dg,k.total,
  k.lines.map(l=>[l.pid,l.fac,l.q,l.pu,l.dl,r4(l.costo)])]);
const vPermiso=(f,k)=>S.permisosVenta.find(x=>x.id===f.permiso&&x.firma===vFirma(f,k));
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
  const p=S.permisosVenta.find(x=>x.id==t.dataset.id);
  if(!vDueno()||p?.dev||p?.estado!=='PENDIENTE')return;
  p.estado=t.dataset.estado;p.resuelto=ahora();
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
  const pagos=clone(v?.pagos||{EFECTIVO:{monto:k.total}});
  if(v?.total===k.total&&v.cambio)pagos.EFECTIVO={monto:r2((pagos.EFECTIVO?.monto||0)+v.cambio)};
  else if(v&&!v.credito&&Object.keys(pagos).length===1)Object.values(pagos)[0].monto=k.total;
  for(const met in vMetodos)pagos[met]||={monto:''};
  const fecha=v?.fecha||HOY,cliente=vCliente(f.cliente),mismo=v&&v.cliente==f.cliente;
  S.modals.push({type:'vPago',pagos,total:k.total,firma:vFirma(f,k),credito:!!v?.credito,
    venc:mismo&&v.venc||addD(fecha,vDias(cliente)),fecha,cobrado:crCobrado(v)});
};
ON.vCredito=()=>{
  const m=vModal();
  ON.vImporte();
  if(m.credito){
    // Conservar un adelanto que el vendedor ya escribió.
    if(num(m.pagos.EFECTIVO.monto)===m.total)m.pagos.EFECTIVO.monto='';
  }else if(!vImportes(m).recibido)m.pagos.EFECTIVO.monto=inp(m.total);
};
A.vTodo=t=>{
  const m=vModal(),met=t.dataset.id;
  ON.vImporte();
  for(const p of Object.values(m.pagos))p.monto='';
  (m.pagos[met]||={}).monto=inp(m.total);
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
  return {title:m.credito?'Venta a crédito':'Pagar al contado',body:`<div class="g1">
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
  if(k.bajo&&!vDueno()){v.permiso=f.permiso;vPermiso(f,k).estado='USADO'}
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
  A.close();toast('Venta anulada. Stock actualizado.');
};


/* Lista, comprobantes e historial */
const vAbrir=id=>S.modals.push({type:'pdf',k:'venta',id});
A.vVer=t=>vAbrir(t.dataset.id);
A.vVerFotoPago=t=>S.modals.push({type:'pdf',k:'venta',preview:t.dataset.p});
A.vFoto=t=>S.modals.push({type:'pdf',k:'venta',id:t.dataset.id,met:t.dataset.met});
A.vFormato=()=>{const m=vModal();m.entrega=!m.entrega};
const vHistoria=v=>v.hist.map(h=>`<details class="v-hist"><summary>${fd(h.fecha)} ${h.hora} · ${esc(h.por)} · ${esc(h.motivo)}</summary>
  <p><b>Antes</b> ${esc(h.antes)}</p><p><b>Después</b> ${esc(h.despues)}</p></details>`).join('');
function vFila(v){
  const an=v.estado==='ANULADA';
  return `<tr class="${an?'v-an':''}"><td><b>${esc(v.num)}</b><br>${fd(v.fecha)} ${v.hora}<br>${esc(almN(v.alm))}
    ${v.cotId?'<br>'+vBoton('cotVer',cotDe(v.cotId)?.num||'Cotización',v.cotId):''}
    ${!an&&v.entrega?`<br><b class="ch wait">Por entregar · ${fd(v.entrega)}</b> ${vBoton('vEntregar','Marcar entregada',v.id)}`:v.entregada?' · Entregada '+fd(v.entregada.fecha):''}
    ${an?`<br><b>Anulada</b> · ${fd(v.anEn)} ${v.anHora} · ${esc(v.anPor)} · ${esc(v.motivo)}`:''}</td>
    <td>${esc(v.nombre)}<br>${esc(vPagoTexto(v))}
    ${v.excepcion?`<br><span class="hint">${esc(vConstancia(v))}</span>`:''}
    ${Object.entries(v.pagos).filter(([,p])=>p.foto).map(([met])=>`<button class="link" data-a="vFoto" data-id="${v.id}" data-met="${met}">Comprobante ${vMetodos[met]}</button>`).join('')}</td>
    <td>${v.lines.map(l=>`<div>${esc(l.n)} · ${fq(l.q)} ${esc(l.unidad)} × ${fm(l.pu)}${l.dl?' − '+fm(l.dl):''} = <b>${fm(l.sub)}</b></div>`).join('')}
    ${devResumen(v)}
    ${v.hist.length?`<details><summary>Ediciones (${v.hist.length})</summary>${vHistoria(v)}</details>`:''}</td>
    <td>${esc(vNombre(v.usuario))}</td><td>${esc(vNombre(v.vendedor))}</td><td>${v.factura?'Sí · '+(esc(v.nf)||'Falta N.º'):'No'}</td>
    <td class="r"><b>${fm(v.total)}</b></td><td><div class="bar">${vBoton('vVer','Ver',v.id)}${devAccion(v)}${!an&&v.saldo?vBoton('crVenta','Cobrar',v.id,'pri'):''}${vEdita(v)?vBoton('vEditar','Editar',v.id,'edit'):''}${vAnula(v)?vBoton('vAnular','Anular',v.id,'danger'):''}</div></td></tr>`;
}
const vListaNueva=(x={})=>({q:'',per:'Todo',desde:HOY,hasta:HOY,mes:HOY.slice(0,7),vendedor:'',cliente:'',...x});
function vFiltradas(g){
  const fecha=d=>g.per==='Todo'||(g.per==='Mes'?d.startsWith(g.mes):g.per==='Fecha'?d===g.desde:d>=g.desde&&d<=g.hasta);
  return S.ventas.filter(v=>(!g.pendientes||v.entrega&&v.estado==='VIGENTE')&&fecha(v.fecha)&&(!g.falta||v.factura&&!v.nf&&v.estado==='VIGENTE')&&
    (!g.vendedor||v.vendedor===g.vendedor)&&(!g.cliente||v.cliente==g.cliente)&&
    norm([v.num,v.nombre,v.nit,v.nf,vNombre(v.vendedor),almN(v.alm),...v.lines.map(l=>l.n)].join(' ')).includes(norm(g.q)))
    .sort((a,b)=>b.fecha.localeCompare(a.fecha)||b.id-a.id);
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
  vCsv('ventas',['N.º','Fecha','Hora','Almacén','Estado','Cliente','Celular','Factura','NIT/CI','Razón social','Vendedor','Usuario','Productos',
    'Subtotal','Descuento','Recargo','Total','Devoluciones','Pagos','Crédito','Saldo',...(ver?['Costo','Utilidad bruta']:[])],
    vFiltradas(S.vLista||vListaNueva()).map(v=>{
      const u=v.estado==='VIGENTE'?vUtil(v):null;
      return [v.num,v.fecha,v.hora,almN(v.alm),v.estado,v.nombre,v.cel,v.factura?v.nf||'Pendiente':'No',v.nit,v.razon,vNombre(v.vendedor),vNombre(v.usuario),
        v.lines.map(l=>`${fq(l.q)} ${l.unidad} ${l.n}`).join(' | '),vNum(v.sub),vNum(v.dg),vNum(v.recargo),vNum(v.total),vNum(vDevuelto(v)),
        Object.entries(v.pagos).map(([k,p])=>vMetodos[k]+' '+fm(p.monto)).join(' + '),vNum(v.credito),vNum(v.saldo),...(ver?[u?vNum(u.costo):'',u?vNum(u.util):'']:[])];
    }));
};
A.vDeCliente=t=>{S.vLista=vListaNueva({cliente:t.dataset.id});go({view:'ventas'})};
A.vSinCliente=()=>{S.vLista.cliente=''};
V.ventas=()=>{
  const g=S.vLista||(S.vLista=vListaNueva()),L=vFiltradas(g),cl=g.cliente&&vCliente(g.cliente);
  const dia=(k,t)=>`<label class="cld">${t}${vCampo('vLista.'+k,g[k],'type="'+(k==='mes'?'month':'date')+'"')}</label>`;
  return `<div class="ph"><h1>Ventas</h1><div class="acts">${vBoton('vExcel','Descargar Excel')}<button class="btn pri" data-a="go" data-v="venta">Punto de venta</button></div></div>
    <div class="bar v-filtros">${vCampo('vLista.q',g.q,'type="search" placeholder="Venta, cliente, producto, vendedor o almacén"')}
    <select data-b="vLista.per" aria-label="Período">${opts(['Todo','Fecha','Rango','Mes'].map(t=>[t,t]),g.per)}</select>
    ${g.per==='Mes'?dia('mes','Mes'):g.per==='Fecha'?dia('desde','Fecha'):g.per==='Rango'?dia('desde','Desde')+dia('hasta','Hasta'):''}
    <select data-b="vLista.vendedor" aria-label="Vendedor">${opts([...new Set(S.ventas.map(v=>v.vendedor))].map(k=>[k,vNombre(k)]),g.vendedor,'Todos los vendedores')}</select>
    ${cl?`<span class="ch">Cliente · ${esc(cl.n)}</span>${vBoton('vSinCliente','Ver todos los clientes')}`:''}
    <label class="chk"><input type="checkbox" data-b="vLista.pendientes" ${g.pendientes?'checked':''}> Por entregar</label>
    <label class="chk"><input type="checkbox" data-b="vLista.falta" ${g.falta?'checked':''}> Falta N.º de factura</label></div>
    ${vResumenVentas(L)}
    <div class="scroll"><table class="tbl stack"><thead><tr><th>Venta</th><th>Cliente y pago</th><th>Productos</th><th>Usuario</th><th>Vendedor</th><th>Apl. fact.</th><th class="r">Total Bs</th><th>Acciones</th></tr></thead>
    <tbody>${L.map(vFila).join('')||'<tr><td colspan="8" class="empty">Sin ventas para mostrar.</td></tr>'}</tbody></table></div>`;
};
function vInicio(){
  if(!vDueno())return '';
  const P=S.permisosVenta.filter(p=>!p.dev&&p.estado==='PENDIENTE'&&p.fecha===HOY);
  const E=S.ventas.filter(v=>v.hist.length);
  if(!P.length&&!E.length)return '';
  return `<section class="sec g1"><h2>Ventas</h2>
    ${P.map(p=>`<div><b>Precio bajo el costo · ${esc(vNombre(p.vendedor))} · ${esc(p.nombre)}</b> · ${p.hora} · ${esc(almN(p.alm))}
      ${p.lines.map(l=>`<p>${esc(l.n)} · ${fq(l.q)} ${esc(l.unidad)} · Costo unitario Bs ${fm(l.costo)} · Margen ${fm(l.margen)} %</p>`).join('')}
      <div class="bar">Total Bs ${fm(p.total)}
      <button class="btn pri" data-a="vPermiso" data-id="${p.id}" data-estado="AUTORIZADO">Autorizar precio</button>
      <button class="btn" data-a="vPermiso" data-id="${p.id}" data-estado="RECHAZADO">Rechazar</button></div></div>`).join('')}
    ${E.length?`<details><summary>Ventas editadas (${E.length})</summary>${E.reverse().map(v=>`<div>${vBoton('vVer',v.num,v.id)} ${esc(v.nombre)}${vHistoria(v)}</div>`).join('')}</details>`:''}</section>`;
}

/* M.pdf aporta zoom, impresión, descarga y el envío manual por WhatsApp. */
const vTablaDoc=v=>`<table class="pd-tb pd-c"><thead><tr><th>CÓDIGO</th><th>PRODUCTO</th><th>MARCA</th><th>UNIDAD</th><th>CANT.</th><th>P.U.</th><th>DESC.</th><th>TOTAL</th></tr></thead>
    <tbody>${v.lines.map(l=>`<tr><td>${l.cod}</td><td>${esc(l.n)}${l.nota?'<br>'+esc(l.nota):''}</td><td>${esc(l.marca)}</td><td>${esc(l.unidad)}</td><td>${fq(l.q)}</td><td>${fm(l.pu)}</td><td>${fm(l.dl)}</td><td>${fm(l.sub)}</td></tr>`).join('')}</tbody>
    <tfoot>${[['Subtotal',v.sub],['Descuento general',-v.dg],['Recargo con factura '+fq(v.tasa)+' %',v.recargo],['TOTAL Bs',v.total]].filter(([,n])=>n).map(([t,n])=>`<tr><td colspan="7">${t}</td><td>${fm(n)}</td></tr>`).join('')}</tfoot></table>`;
function docVenta(m){
  const v=vRegistro(m.id),an=v?.estado==='ANULADA';
  if(m.met||m.preview)return {title:m.preview?'Comprobante':'Comprobante '+vMetodos[m.met]+' · '+v.num,html:`<article class="pdf"><img class="v-foto" src="${esc(m.preview?getp(m.preview):v.pagos[m.met]?.foto)}" alt="Comprobante"></article>`};
  const titulo=m.entrega?'NOTA DE ENTREGA':'NOTA DE VENTA',title=titulo+' '+v.num;
  const html=`<article class="pdf">${an?'<div class="pd-stamp">ANULADA</div>':''}
    ${pdfHd(esc(almN(v.alm)),`<b class="pd-t">${titulo}</b><span>${v.num}</span><span>${fd(v.fecha)} ${v.hora}</span><span>Vendedor · ${esc(vNombre(v.vendedor))}</span>`)}
    <p class="pd-pv"><b>Cliente</b> ${esc(v.nombre)} ${v.cel?' · Cel. '+esc(v.cel):''}
    ${v.factura?`<br>${esc(v.razon)} · NIT/CI ${esc(v.nit)} · Factura ${esc(v.nf)||'pendiente de número'}`:''}</p>
    ${vTablaDoc(v)}
    <p class="pd-son"><b>Son:</b> ${esc(letrasBs(v.total))}</p><p>${esc(vPagoTexto(v))}${v.cambio?' · Cambio Bs '+fm(v.cambio):''}</p>
    ${v.entrega&&!an?`<p>Entrega pendiente · ${fd(v.entrega)}</p>`:''}
    ${(v.devols||[]).map(d=>`<p>${d.num} · ${fd(d.fecha)} · ${esc(devTexto(d))}</p>`).join('')}
    <p>${esc(v.obs)}</p>${an?`<p class="pd-an">ANULADA · ${esc(v.motivo)}</p>`:''}
    <div class="pd-firmas"><span>Entregué conforme</span><span>Recibí conforme</span></div></article>`;
  const txt=[title+' · Mundo Riego',fd(v.fecha),v.nombre,...v.lines.map(l=>`${fq(l.q)} ${l.unidad} · ${l.n} · Bs ${fm(l.sub)}`),
    'Descuento Bs '+fm(v.dg)+' · Recargo Bs '+fm(v.recargo),'Total Bs '+fm(v.total),v.credito?vPagoTexto(v):'',v.obs].filter(Boolean).join('\n');
  return {title,html,txt,cel:v.cel,wa:!an,opts:vBoton('vFormato',m.entrega?'Nota de venta':'Nota de entrega')};
}
