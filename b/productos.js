/* Maqueta B · productos.js — lista de productos, ficha, llegadas (llUI), precio sugerido, guardar.
   Se carga en orden desde b-combinada.html; todos los archivos comparten el ámbito global. */
/* ---------- productos ---------- */
/* lista de productos como en SIESAM: barra de botones sobre la fila marcada, filtro por categoría, buscador y páginas */
V.productos=()=>{
  const f=S.f,q=norm(f.q),al=S.alm,PG=25;
  const L=S.prods.filter(p=>(!q||norm(p.n).includes(q)||String(p.cod).includes(q))&&(!f.categ||String(p.categ)===f.categ)&&(!f.cat||String(p.cat)===f.cat)&&(!f.marca||String(p.marca)===f.marca)&&(!f.tipo||p.tipo===f.tipo)&&(f.est==='TODOS'||(f.est==='INA'?!p.activo:p.activo)));
  const pages=Math.max(1,Math.ceil(L.length/PG)),pg=Math.min(f.pg||1,pages),ini=(pg-1)*PG,VL=L.slice(ini,ini+PG),sel=S.sel&&P(S.sel);
  const rows=VL.map((p,j)=>{const pa=PA(p.id,al),svc=p.tipo==='SERVICIO',kit=p.tipo==='KIT',st=pa?pa.stock:0,on=S.sel===p.id,pd=pendOf(p.id,al),cg=S.categs.find(c=>c.id===p.categ);
    return `<tr class="click${on?' sel':''}${svc?' svcrow':''}" data-a="sel" data-id="${p.id}" aria-selected="${on}"><td class="ck"><span class="cbx${on?' on':''}" aria-hidden="true"></span></td><td class="mono">${p.cod}</td><td class="r mono">${ini+j+1}</td><td><div class="el">${esc(nmOf(S.cats,p.cat))}${p.marca?' – '+esc(nmOf(S.marcas,p.marca)):''}</div></td><td><div class="el">${cg?`<span class="cdot" style="--cc:${cg.color||'var(--mute)'}"></span>${esc(cg.n)}`:'—'}</div></td><td><div class="el w">${svc?`<span class="svc">${esc(p.n)}</span>`:kit?`<b>${esc(p.n)}</b> <span class="ch info">kit</span>`:`<b>${esc(p.n)}</b>`}${pd?' <span class="ch wait">baja a '+fm(pd.pS)+'</span>':''}</div></td><td class="r"><b>${pa&&pa.precio?fm(pa.precio):'—'}</b></td><td class="r">${svc?'<span class="ch svc">SERV.</span>':kit?`<span class="qbx">${fq(comboArma(p,al))}</span>`:`<span class="qbx${st<=0?' cero':''}">${fq(st)}</span>`}</td><td>${esc(nmOf(S.unis,p.uni))}</td><td class="c">${p.img?'<span title="Tiene imagen" aria-label="Tiene imagen">📷</span>':''}</td><td><div class="el">${pa&&pa.ubic?esc(nmOf(S.ubics,pa.ubic)):'<span class="hint">—</span>'}</div></td><td>${p.activo?'<span class="ch up">ACTIVO</span>':'<span class="ch m">INACTIVO</span>'}</td><td>${eyeBtn(p)}</td></tr>`}).join('');
  const pb=(v,l,on,dis)=>`<button data-a="pgGo" data-v="${v}" class="${on?'on':''}" ${dis?'disabled':''} aria-label="Página ${v}">${l}</button>`;
  const pager=`<span class="pager">${pb(1,'«',0,pg===1)}${pb(Math.max(1,pg-1),'‹',0,pg===1)}${Array.from({length:pages},(_,i)=>pb(i+1,i+1,i+1===pg,0)).join('')}${pb(Math.min(pages,pg+1),'›',0,pg===pages)}${pb(pages,'»',0,pg===pages)}</span>`;
  const tb=`<div class="tbar"><div class="nwrap"><button class="btn pri" data-a="nmTog" aria-expanded="${!!S.nm}" aria-haspopup="menu">+ Nuevo ▾</button>${S.nm?`<div class="menu" role="menu"><button role="menuitem" data-a="nuevoProd" data-m="COMPRA"><b>Producto con compra</b><span>llegó de un proveedor: se registra su compra</span></button><button role="menuitem" data-a="nuevoProd" data-m="SIN"><b>Producto sin compra</b><span>ya estaba en el almacén: solo cantidad y costo</span></button><button role="menuitem" data-a="nuevoProd" data-m="SERVICIO"><b>Servicio</b><span>instalación, mantenimiento…</span></button><button role="menuitem" data-a="nuevoProd" data-m="KIT"><b>Kit</b><span>varios productos que se venden juntos</span></button></div>`:''}</div>
    <button class="btn" data-a="go" data-v="prod" data-id="${sel?sel.id:''}" ${sel?'':'disabled'}>✎ Ver / editar</button><button class="btn" data-a="pDup" ${sel?'':'disabled'}>⧉ Duplicar</button><button class="btn" data-a="go" data-v="lleg" data-id="${sel?sel.id:''}" ${sel&&sel.tipo==='PRODUCTO'?'':'disabled'}>+ Agregar cantidad</button><button class="btn" data-a="pAct" ${sel?'':'disabled'}>${sel&&!sel.activo?'Activar':'Desactivar'}</button><span class="grow"></span>
    <select data-b="f.categ" data-on="pg1" style="width:auto" aria-label="Filtro por categoría">${opts(S.categs.map(c=>[c.id,c.n]),f.categ,'Filtro por categoría')}</select><input type="search" id="p-q" data-b="f.q" data-on="pg1" value="${esc(f.q)}" placeholder="Buscar…" style="max-width:240px"></div>
  <div class="bar" style="margin-bottom:10px"><select data-b="f.cat" data-on="pg1" style="width:auto" aria-label="Línea">${opts(S.cats.map(c=>[c.id,c.n]),f.cat,'Todas las líneas')}</select><select data-b="f.marca" data-on="pg1" style="width:auto" aria-label="Marca">${opts(S.marcas.map(c=>[c.id,c.n]),f.marca,'Todas las marcas')}</select><select data-b="f.tipo" data-on="pg1" style="width:auto" aria-label="Producto, servicio o kit">${opts(Object.entries(TIPOS),f.tipo,'Productos, servicios y kits')}</select><select data-b="f.est" data-on="pg1" style="width:auto" aria-label="Estado">${opts([['ACT','Activos'],['INA','Inactivos'],['TODOS','Activos e inactivos']],f.est)}</select></div>`;
  return `<div class="ph"><div><h1>Productos</h1><p class="sub">Toca una fila para marcarla y usa los botones de arriba; el ojo abre su ficha. Precios y stock de ${esc(almN(al))}.</p></div></div>${tb}
  <div class="scroll"><table class="tbl stack"><thead><tr><th class="ck"><span class="vh">Marcar</span></th><th>Código</th><th class="r">N° ítem</th><th>Línea – Marca</th><th>Categoría</th><th>Producto / servicio</th><th class="r">Precio</th><th class="r">Cantidad</th><th>Unidad</th><th class="c"><span aria-hidden="true">📷</span><span class="vh">Imagen</span></th><th>Ubicación</th><th>Estado</th><th><span class="vh">Ver</span></th></tr></thead><tbody>${rows||'<tr><td colspan="13" class="empty">Ningún producto coincide.</td></tr>'}</tbody></table></div>
  <div class="tfoot2"><span>${L.length?`${ini+1} – ${ini+VL.length} de ${L.length} registros`:'0 registros'}</span>${pager}</div>`;
};
A.sel=t=>{const id=+t.dataset.id;S.sel=S.sel===id?null:id};
function loadPf(pid,preset){
  if(!pid){const m=preset?.modo,d=preset?.dup&&P(preset.dup),dpa=d&&PA(d.id);return{id:null,tipo:d?d.tipo:m==='SERVICIO'||m==='KIT'?m:'PRODUCTO',ent:m==='SIN'?'SIN':'COMPRA',n:d?d.n+' (copia)':preset?.n||'',cat:d?String(d.cat||''):'',marca:d?String(d.marca||''):'',categ:d?String(d.categ||''):'1',img:d?.img||'',uni:d?String(d.uni||''):'',ubic:dpa?String(dpa.ubic||''):'',lote:d?d.lote:false,activo:true,desc:'',costo:'',margen:'30',precio:'',modo:'margen',touched:false,min:'',max:'',pres:[],comp:[],lleg:[newLleg()],pref:'PROM',pv:'',tried:false,step:1,reach:1,pxOpen:false,vis:{},dirty:false,err:{}}};
  const p=P(pid),pa=PA(pid);
  return{id:p.id,tipo:p.tipo,n:p.n,categ:String(p.categ||''),img:p.img||'',cat:String(p.cat||''),marca:String(p.marca||''),uni:String(p.uni||''),ubic:String(pa?.ubic||''),lote:p.lote,activo:p.activo,desc:p.desc,costo:inp(costoOf(p)),margen:inp(margenReal(p)),precio:inpm(pa?.precio||0),modo:'precio',touched:false,min:String(pa?.min??p.min),max:String(pa?.max??p.max),pres:p.pres.map(x=>({n:x.n,factor:String(x.factor)})),comp:p.comp.map(x=>({pid:x.pid,q:String(x.q)})),dirty:false,err:{}};
}
const pfCosto=f=>{if(f.tipo==='KIT')return comboCosto(f.comp,S.alm);const pa=f.id&&PA(f.id);return pa&&pa.stock>0?pa.prom:num(f.costo)};
V.prod=()=>{
  const f=S.pf;if(!f.id&&f.tipo==='PRODUCTO'&&(f.step||1)===1&&(f.vis?.[1]||f.tried))f.err=valDatos(f);
  const p=f.id&&P(f.id),pa=p&&PA(p.id),t=f.tipo,e=f.err,nuevo=!p,conLl=nuevo&&t==='PRODUCTO';
  const tabs=nuevo?'':`<div class="tabs" role="tablist">${[['info','Información'],...(t==='SERVICIO'?[]:[['cant',t==='KIT'?'Componentes y stock':'Cantidad y lotes']]),['compras','Compras'],['precios','Precios']].map(([v,l])=>`<button role="tab" class="${S.ptab===v?'on':''}" data-a="ptab" data-v="${v}">${l}</button>`).join('')}</div>`;
  const head=`<div class="ph" style="margin-top:0"><div><h1>${nuevo?'Producto nuevo':esc(p.n)}</h1><p class="sub">${conLl?'Paso a paso: datos, llegadas y precio. A la derecha se arma la ficha; con las pestañas vuelves a cualquier paso.':nuevo?'Todo en una sola ficha: datos y precio.':`<span class="mono">${p.cod}</span> · ${esc(nmOf(S.cats,p.cat))}${p.marca?' · '+esc(nmOf(S.marcas,p.marca)):''} · ${TIPOS[t]} · ${esc(almN(S.alm))} ${estChip(p)}`}</p></div>${!nuevo&&t==='PRODUCTO'?`<div class="acts"><button class="btn" data-a="go" data-v="lleg" data-id="${p.id}">Agregar cantidad</button></div>`:''}</div>${tabs}`;
  if(!nuevo&&S.ptab!=='info')return head+({cant:tabCant,compras:tabCompras,precios:tabPrecios}[S.ptab])(p);

  const costo=pfCosto(f),edCosto=t!=='KIT'&&!(pa&&pa.stock>0),canPrice=nuevo||S.rol==='DUENO';
  const lc=conLl?llSum(llCalc(llDe(f),presDe(f))):null;
  if(conLl)f.precio=inpm(precioDe(f,lc));else sync(f,costo);
  const sim=f.n.trim().length>=4?similares(f.n,f.id):[];
  const errs=Object.values(e).filter(Boolean);
  const pd=p&&pendOf(p.id,S.alm);
  const st=()=>'';
  const datos=`<section class="sec"><h2>${st(1)}${conLl?'Datos del producto':'Datos'}</h2>${nuevo?seg('pfTipo','pf.tipo',Object.entries(TIPOS),t):''}<div class="g">
    ${F('Nombre',`<input id="pf-n" data-b="pf.n" value="${esc(f.n)}" placeholder="Ej. Válvula esférica 1/2&quot;">`,{req:1,err:e.n,cls:'sp2',hint:sim.length?'Ya hay parecidos: '+sim.map(x=>esc(x.n)).join(' · ')+'. Revisa que no sea el mismo.':''})}
    ${F('Código',`<div class="ro">${nuevo?'<span class="hint">se asigna al guardar</span>':p.cod}</div>`)}
    ${F('Categoría',`<select data-b="pf.categ">${actOpts('categs',f.categ,'Elige…')}</select>`,{hint:'<button type="button" class="link" data-a="ctgNew" data-for="pf.categ">+ Nueva categoría</button>'})}
    ${F('Línea',`<select data-b="pf.cat">${actOpts('cats',f.cat,'Elige…')}</select>`,{req:1,err:e.cat,hint:'<button type="button" class="link" data-a="catNew" data-k="cats" data-for="pf.cat">+ Nueva línea</button>'})}
    ${t==='PRODUCTO'?F('Marca',`<select data-b="pf.marca">${actOpts('marcas',f.marca,'Elige…')}</select>`,{req:1,err:e.marca,hint:'<button type="button" class="link" data-a="catNew" data-k="marcas" data-for="pf.marca">+ Nueva marca</button> · sin marca: «Genérico»'}):''}
    ${t==='PRODUCTO'?F('Unidad base',`<select data-b="pf.uni" ${p&&S.movs.some(m=>m.pid===p.id)?'disabled':''}>${opts(S.unis.map(c=>[c.id,c.n]),f.uni,'Elige…')}</select>`,{req:1,err:e.uni,hint:p&&S.movs.some(m=>m.pid===p.id)?'Bloqueada: ya tiene movimientos.':'El stock se cuenta en esta unidad.'}):''}
    ${t==='PRODUCTO'?F('Ubicación en '+esc(almN(S.alm)),`<select data-b="pf.ubic">${opts(S.ubics.map(c=>[c.id,c.n]),f.ubic,'Sin ubicación')}</select>`):''}
    ${!nuevo&&t==='PRODUCTO'?`<div class="f sp2"><span>Proveedores</span><div style="font-weight:700;padding-top:4px">${provsDe(p.id).map(x=>x.anon?'<span class="ch wait">Origen desconocido</span>':esc(x.n)).join(' · ')||'—'}</div><span class="hint">Salen de sus compras y llegadas.</span></div>`:''}
    ${F('Descripción',`<input data-b="pf.desc" value="${esc(f.desc)}">`,{cls:'sp2'})}
    ${imgUp('pf.img',f.img)}
    ${t==='PRODUCTO'?`<label class="chk"><input type="checkbox" data-b="pf.lote" ${f.lote?'checked':''}> Maneja lote y vencimiento</label>`:''}
    <label class="chk"><input type="checkbox" data-b="pf.activo" ${f.activo?'checked':''}> Activo</label></div></section>`;
  const exist=t==='PRODUCTO'?`<section class="sec"><h2>Existencias en ${esc(almN(S.alm))}</h2><div class="g">${F('Stock actual',`<div class="ro">${pa?fq(pa.stock):'0'} ${esc(uab(f.uni))}</div>`)}${F('Mínimo',`<input inputmode="decimal" class="num" data-b="pf.min" value="${esc(f.min)}">`)}${F('Máximo',`<input inputmode="decimal" class="num" data-b="pf.max" value="${esc(f.max)}">`,{err:e.max})}</div>
  <div class="mm"><p><b>Mínimo:</b> es el punto de alerta o reorden. La cantidad más baja que quieres tener en el almacén antes de que el sistema te avise que debes volver a comprar para no quedarte sin stock. Ej.: si pones 10, cuando bajen de 10 válvulas te marcará stock bajo.</p><p><b>Máximo:</b> es el tope ideal de almacenamiento. La cantidad máxima que conviene tener guardada para no ocupar espacio innecesario ni inmovilizar dinero de más. Ej.: si pones 100, te sirve de referencia para saber cuánto pedir sin pasarte de tu capacidad.</p></div></section>`:'';
  const pres=t==='PRODUCTO'?`<section class="sec"><h2>Presentaciones <span class="hint">otras formas de comprar o vender: rollo, bolsa, caja</span></h2>${f.pres.map((x,i)=>`<div class="bar" style="margin-bottom:8px;align-items:end">${F('Nombre',`<input data-b="pf.pres.${i}.n" value="${esc(x.n)}" placeholder="Ej. Rollo 100 m">`)}${F('Trae ('+esc(uab(f.uni))+')',`<input inputmode="decimal" class="num" data-b="pf.pres.${i}.factor" value="${esc(x.factor)}" style="width:110px">`)}<span class="hint" style="padding-bottom:12px">precio ${fm(num(f.precio)*num(x.factor))}</span><button class="x" data-a="presDel" data-i="${i}" aria-label="Quitar presentación" style="margin-bottom:4px">×</button></div>`).join('')}${e.pres?`<p class="err" style="color:var(--down);font-weight:700">${esc(e.pres)}</p>`:''}<button class="btn sm" data-a="presAdd">+ Agregar presentación</button></section>`:'';
  const comp=t==='KIT'?`<section class="sec"><h2>Componentes del kit <span class="hint">al venderlo sale el stock de cada uno</span></h2>${e.comp?`<p class="note down">${esc(e.comp)}</p>`:''}${f.comp.map((c,i)=>{const cp=P(c.pid);return `<div class="bar" style="margin-bottom:8px;align-items:end">${F('Producto',`<select data-b="pf.comp.${i}.pid">${opts(S.prods.filter(x=>x.tipo==='PRODUCTO'&&x.activo).map(x=>[x.id,x.n]),c.pid)}</select>`)}${F('Cantidad ('+esc(uab(cp.uni))+')',`<input inputmode="decimal" class="num" data-b="pf.comp.${i}.q" value="${esc(c.q)}" style="width:110px">`)}<span class="hint" style="padding-bottom:12px">costo ${fm((PA(cp.id)?.prom||0)*num(c.q))}</span><button class="x" data-a="compDel" data-i="${i}" aria-label="Quitar componente" style="margin-bottom:4px">×</button></div>`}).join('')}<button class="btn sm" data-a="compAdd">+ Agregar componente</button></section>`:'';
  const errNote=errs.length?`<div class="note down"><b>Revisa antes de ${conLl?'continuar':'guardar'}:</b><ul>${errs.map(x=>`<li>${esc(x)}</li>`).join('')}</ul></div>`:'';
  if(conLl)return regWiz(f,{head,errNote,datos,exist,pres,lc});
  const precio=`<section class="sec"><h2>Precio en ${esc(almN(S.alm))}</h2>
   <div class="pc">${F(t==='KIT'?'Costo (suma)':edCosto?(t==='SERVICIO'?'Costo (opcional)':'Costo (Bs)'):'Costo promedio',edCosto?`<input class="num" inputmode="decimal" data-b="pf.costo" value="${esc(f.costo)}" placeholder="0,00">`:`<div class="ro">${fm(costo,4)}</div>`,{err:e.costo})}<span class="ar">→</span>
   ${F('Margen %',`<input class="num" inputmode="decimal" data-b="pf.margen" data-on="mg" value="${esc(f.margen)}" ${canPrice?'':'disabled'}>`)}<span class="ar">→</span>
   ${F('Precio final (Bs)',`<input class="num" inputmode="decimal" data-b="pf.precio" data-on="pr" value="${esc(f.precio)}" ${canPrice?'':'disabled'}>`,{err:e.precio,cls:'fin'})}</div>
   <p class="hint" style="margin-top:10px">Escribe el margen o el precio final: el otro se calcula solo. Desde el margen, el precio se redondea hacia arriba a 0,50.${!edCosto&&t==='PRODUCTO'?' El costo promedio cambia solo con compras.':''}</p>
   ${!canPrice?'<p class="note wait" style="margin:10px 0 0">Solo el dueño cambia el precio de un producto que ya existe. Cambia el usuario arriba para probar.</p>':''}
   ${pd?`<div class="note wait" style="margin:10px 0 0">La compra ${esc(pd.doc)} propone bajar de ${fm(pd.pA)} a <b>${fm(pd.pS)}</b>. ${S.rol==='DUENO'?`<span class="bar" style="margin-top:8px"><button class="btn sm pri" data-a="dec" data-id="${pd.id}" data-ok="1">Bajar el precio</button><button class="btn sm" data-a="dec" data-id="${pd.id}">Mantener</button></span>`:'Espera al dueño.'}</div>`:''}</section>`;
  return head+errNote+`<div class="two"><div>${datos}${exist}${pres}${comp}</div><div>${precio}</div></div>
  <div class="sec sbar"><span class="hint" style="flex:1;min-width:200px">${f.dirty?'Hay cambios sin guardar.':nuevo?'Los campos con * son obligatorios.':'Edita cualquier dato aquí mismo. Si no cambias nada, solo cierra.'}</span>${nuevo?'<button class="btn" data-a="winClose">Cancelar</button>':`${f.dirty?'<button class="btn" data-a="pfRevert">Deshacer cambios</button>':''}<button class="btn" data-a="winClose">Cerrar</button>`}<button class="btn pri${f.dirty&&!nuevo?' glow':''}" data-a="pfSave" ${nuevo||f.dirty?'':'disabled'}>${nuevo?'Guardar producto':'Guardar cambios'}</button></div>`;
};
/* llegadas del producto: proveedor, cantidad, costo y descuento por pieza; cada una será una compra */
function llUI(L,base,o){
  const X=o.lc?o.lc.X:llCalc(L,o.pres),s=o.lc||llSum(X),an=ANON(),list=[...S.provs.filter(p=>!p.anon).map(p=>[p.id,p.n]),...(o.anonOk?[[an.id,'No sé de dónde vino (proveedor desconocido)']]:[])];
  const rows=X.map(x=>{const l=x.l,i=x.i,b=`${base}.lleg.${i}`,er=o.tried?llErr(x,o.lote):{};
    return `<tr><td class="mono">${i+1}</td>
    <td style="min-width:230px"><select class="${er.prov?'bad':''}" data-b="${b}.prov" aria-label="Proveedor de la llegada ${i+1}">${opts(list,l.prov,'Elige el proveedor…')}</select><button type="button" class="link" data-a="provNew" data-for="${b}.prov" style="font-size:13px">+ Proveedor nuevo</button>${x.anon?'<br><span class="hint">Entra sin documento ni pago.</span>':''}</td>
    <td><div class="bar" style="flex-wrap:nowrap"><input class="n ${er.q?'bad':''}" inputmode="decimal" data-b="${b}.q" value="${esc(l.q)}" aria-label="Cantidad de la llegada ${i+1}">${o.pres.length?`<select class="mini" data-b="${b}.pres" aria-label="Unidad">${opts([['-1',o.uni],...o.pres.map((pr,j)=>[String(j),pr.n])],l.pres)}</select>`:`<span class="hint">${esc(o.uni)}</span>`}</div></td>
    <td><input class="n ${er.costo?'bad':''}" inputmode="decimal" data-b="${b}.costo" value="${esc(l.costo)}" aria-label="Costo por pieza de la llegada ${i+1}"></td>
    <td><div class="bar" style="flex-wrap:nowrap"><input class="n ${er.desc?'bad':''}" inputmode="decimal" data-b="${b}.desc" value="${esc(l.desc)}" placeholder="0" aria-label="Descuento por pieza de la llegada ${i+1}"><select class="mini" data-b="${b}.dm" aria-label="Descuento en Bs o %">${opts([['BS','Bs'],['PCT','%']],l.dm)}</select></div>${x.dpu>0&&x.co>0?`<span class="hint">neto ${fm(x.cn)}</span>`:''}</td>
    ${o.lote?`<td><input class="${er.lote?'bad':''}" data-b="${b}.lote" value="${esc(l.lote)}" placeholder="Lote" style="width:110px" aria-label="Lote"><input type="date" data-b="${b}.venc" value="${esc(l.venc)}" style="width:160px;margin-top:4px" aria-label="Vencimiento"></td>`:''}
    <td class="r imp">${fm(x.imp)}</td>
    <td>${L.length>1?`<button class="x" data-a="llDel" data-base="${base}" data-i="${i}" aria-label="Quitar la llegada ${i+1}">×</button>`:''}</td></tr>`}).join('');
  const errs=o.tried?llErrList(X,o.lote):[];
  return `${errs.length?`<div class="note down"><b>Falta completar:</b><ul>${errs.map(x=>`<li>${esc(x)}</li>`).join('')}</ul></div>`:''}<div class="scroll"><table class="tbl stack cmp"><thead><tr><th>#</th><th>Proveedor</th><th>Cantidad</th><th>Costo c/u (Bs)</th><th>Desc. por pieza</th>${o.lote?'<th>Lote y vence</th>':''}<th class="r imp">Importe</th><th></th></tr></thead><tbody>${rows}</tbody>${s.qb>0?`<tfoot><tr><td colspan="2">Entran en total</td><td>${fq(s.qb)} ${esc(o.uni)}</td><td colspan="${o.lote?3:2}" class="r">costo promedio ponderado <b>${fm(s.prom,4)}</b> por ${esc(o.uni)}</td><td class="r imp">${fm(s.imp)}</td><td></td></tr></tfoot>`:''}</table></div>
  <div class="bar" style="margin-top:10px"><button class="btn sm" data-a="llAdd" data-base="${base}">+ Otra llegada</button><span class="hint">otro proveedor, otro precio u otro lote</span></div>
  <p class="hint" style="margin-top:8px">Cada llegada se registra como <b>una compra</b> con su documento y pago, en el último paso.${o.anonOk?' Lo que ya está en el almacén y no sabes de dónde vino: elige «No sé de dónde vino»; entra sin documento ni pago y queda anotado como origen desconocido.':''}</p>`;
}
A.llAdd=t=>{const o=t.dataset.base==='pf'?S.pf:S.lg;o.lleg.push(newLleg());o.dirty=true;S.focus=`[data-b="${t.dataset.base}.lleg.${o.lleg.length-1}.prov"]`};
A.llDel=t=>{const o=t.dataset.base==='pf'?S.pf:S.lg;o.lleg.splice(+t.dataset.i,1);o.dirty=true};
/* precio sugerido de un producto nuevo: con varias llegadas se elige con qué costo calcularlo */
function precioNuevo(f,lc){
  const m=num(f.margen),u=esc(uab(f.uni));
  let h=`<div class="g" style="grid-template-columns:repeat(auto-fill,minmax(160px,220px))">${F('Margen %',`<input class="num" inputmode="decimal" data-b="pf.margen" data-on="pnm" value="${esc(f.margen)}">`,{hint:f.pref==='OTRO'?'Sale del otro precio; si lo cambias, cambia el precio.':'Se suma al costo que elijas.'})}</div>`;
  if(!lc.ok)return h+'<p class="hint" style="margin-top:8px">Escribe la cantidad y el costo de las llegadas para ver el precio sugerido.</p>';
  const ch=[['PROM','Costo promedio ponderado',lc.prom,'recomendado: lo que te costó en promedio']];
  if(lc.alto>lc.prom+1e-4)ch.push(['ALTO','Costo más alto',lc.alto,'ninguna pieza deja menos margen']);
  if(lc.V.length>1&&Math.abs(lc.ult-lc.prom)>1e-4&&Math.abs(lc.ult-lc.alto)>1e-4)ch.push(['ULT','Última llegada',lc.ult,'lo que costaría reponerlo']);
  if(f.pref!=='OTRO'&&!ch.some(c=>c[0]===f.pref))f.pref='PROM';
  const precio=precioDe(f,lc),real=lc.prom>0&&precio>0?(precio/lc.prom-1)*100:0;
  h+=`<p style="margin-top:12px;font-weight:700">${ch.length>1?'Las llegadas tienen costos distintos. Elige con qué costo calcular el precio:':'Precio sugerido:'}</p>
  <div class="opts" role="radiogroup" aria-label="Precio sugerido">${ch.map(([k,t,c,d])=>`<button type="button" class="opt ${f.pref===k?'on':''}" role="radio" aria-checked="${f.pref===k}" data-a="setv" data-p="pf.pref" data-v="${k}"><span class="t">${t}</span><span class="hint">${fm(c,4)} por ${u} + ${fq(m)} %</span><b>${fm(r50(c*(1+m/100)))}</b><span class="hint">${d}</span></button>`).join('')}<button type="button" class="opt ${f.pref==='OTRO'?'on':''}" role="radio" aria-checked="${f.pref==='OTRO'}" data-a="setv" data-p="pf.pref" data-v="OTRO"><span class="t">Otro precio</span><span class="hint">lo escribes tú</span><b>${f.pref==='OTRO'&&num(f.pv)>0?fm(num(f.pv)):'…'}</b></button></div>
  ${f.pref==='OTRO'?F('Precio de venta (Bs)',`<input id="pb-v" class="num" inputmode="decimal" data-b="pf.pv" data-on="pnv" value="${esc(f.pv)}" style="max-width:180px">`,{req:1,hint:'El margen de arriba se ajusta solo.'}):''}
  <div class="kv" style="margin-top:12px"><span>Precio de venta</span><b style="font-size:24px;color:var(--up)">${precio>0?fm(precio):'—'}</b><span>Margen real sobre el costo promedio (${fm(lc.prom,4)})</span><b>${precio>0?fm(real)+' %':'—'}</b></div>`;
  if(precio>0&&precio<lc.prom-1e-9)h+='<p class="note down" style="margin:10px 0 0">El precio queda por debajo del costo promedio: perderías en cada venta.</p>';
  else if(precio>0&&precio<lc.alto-1e-9)h+=`<p class="note wait" style="margin:10px 0 0">Las piezas que costaron ${fm(lc.alto,4)} se venderían por debajo de su costo.</p>`;
  return h+'<p class="hint" style="margin-top:8px">Desde el margen, el precio se redondea hacia arriba a 0,50.</p>';
}
/* solo para «Pedir en una compra» (Inicio › Bajo el mínimo): arma una compra en preparación */
function ingUI(o,base,{lote,e={},uni}){
  const bs=borradores();
  let h=`<p class="hint" style="margin-bottom:10px">Para armar un pedido: queda en una compra en preparación y no mueve stock hasta que la confirmes.</p><div class="g">${F('¿A qué compra?',`<select data-b="${base}.dest">${opts([...bs.map(b=>[b.id,'En preparación: '+bTxt(b)]),['NUEVA','Una compra nueva']],o.dest)}</select>`,{cls:'sp2'})}`;
  if(o.dest==='NUEVA')h+=F('Proveedor',`<select data-b="${base}.prov">${provOpts(o.prov)}</select>`,{req:1,err:e.prov,cls:'sp2'})+`<div style="grid-column:1/-1;margin-top:-4px"><button class="link" data-a="provNew" data-for="${base}.prov">+ Registrar un proveedor nuevo</button></div>`;
  h+=F('Cantidad ('+esc(uni)+')',`<input id="ing-q" class="num" inputmode="decimal" data-b="${base}.q" value="${esc(o.q)}">`,{req:1,err:e.q})+F('Costo unitario (Bs)',`<input class="num" inputmode="decimal" data-b="${base}.costo" value="${esc(o.costo)}">`,{req:1,err:e.costo});
  if(lote)h+=F('Lote',`<input data-b="${base}.lote" value="${esc(o.lote)}">`,{req:1,err:e.lote})+F('Vencimiento',`<input type="date" data-b="${base}.venc" value="${esc(o.venc)}">`,{req:1});
  return h+'</div>';
}
A.ptab=t=>{S.ptab=t.dataset.v};
A.setv=t=>{const f0=S.pf,otro=t.dataset.p==='pf.pref'&&t.dataset.v==='OTRO';if(otro&&f0&&!num(f0.pv))f0.pv=f0.precio;setp(t.dataset.p,t.dataset.v);if(otro)ON.pnv();dirtyFor(t.dataset.p);if(t.dataset.v==='OTRO')S.focus='#pb-v'};
A.pfTipo=t=>{const f=S.pf;f.tipo=t.dataset.v;if(f.tipo==='SERVICIO'&&!f.cat)f.cat='8';if(f.tipo==='KIT'&&!f.cat)f.cat='9';f.dirty=true};
A.presAdd=()=>{S.pf.pres.push({n:'',factor:''});S.pf.dirty=true;S.focus=`[data-b="pf.pres.${S.pf.pres.length-1}.n"]`};
A.presDel=t=>{S.pf.pres.splice(+t.dataset.i,1);S.pf.dirty=true};
A.compAdd=()=>{const f=S.pf,first=S.prods.find(x=>x.tipo==='PRODUCTO'&&x.activo&&!f.comp.some(c=>c.pid==x.id));if(first){f.comp.push({pid:first.id,q:'1'});f.dirty=true}};
A.compDel=t=>{S.pf.comp.splice(+t.dataset.i,1);S.pf.dirty=true};
A.pfRevert=()=>{S.pf=loadPf(S.pf.id)};
ON.mg=()=>{S.pf.modo='margen';S.pf.touched=true};
ON.pr=()=>{S.pf.modo='precio';S.pf.touched=true};
const valDatos=f=>{const e={},nm=f.n.trim(),t=f.tipo;
  if(!nm)e.n='Falta el nombre.';else{const d=S.prods.find(p=>p.id!==f.id&&norm(p.n)===norm(nm));if(d)e.n=`Ya existe «${d.n}» (${d.cod}). Si es otra medida, ponla en el nombre.`}
  if(!f.cat)e.cat='Elige la línea.';
  if(t==='PRODUCTO'&&!f.marca)e.marca='Elige la marca (si no tiene, «Genérico (sin marca)»).';
  if(t==='PRODUCTO'&&!f.uni)e.uni='Elige la unidad base.';
  if(t==='PRODUCTO'&&f.min!==''&&f.max!==''&&num(f.max)>0&&num(f.min)>num(f.max))e.max='El máximo no puede ser menor al mínimo.';
  if(f.pres.some(x=>!x.n.trim()||num(x.factor)<=1))e.pres='Cada presentación necesita nombre y cuántas unidades trae (más de 1).';
  return e};
const datosDe=f=>{const t=f.tipo;return{n:f.n.trim(),categ:+f.categ||1,img:f.img||'',cat:+f.cat,marca:t==='PRODUCTO'?+f.marca||null:null,uni:t==='PRODUCTO'?+f.uni:2,lote:t==='PRODUCTO'&&!!f.lote,desc:f.desc,activo:!!f.activo,pres:t==='PRODUCTO'?f.pres.map(x=>({n:x.n.trim(),factor:num(x.factor)})):[],comp:t==='KIT'?f.comp.map(c=>({pid:+c.pid,q:num(c.q)})):[]}};
A.pfNext=()=>{const f=S.pf,e=valDatos(f),lc=llSum(llCalc(llDe(f),presDe(f))),sin=f.ent==='SIN';f.tried=true;
  let to=Object.keys(e).length?1:(sin?sinErr(f).length:llErrList(lc.X,f.lote).length)?2:0;
  if(!to&&!lc.ok)to=2;
  if(!to&&precioDe(f,lc)<=0){e.precio=f.pref==='OTRO'?'Escribe el otro precio.':'Escribe el margen.';to=3}
  f.err=e;if(to){f.step=to;f.reach=Math.max(f.reach||1,to);S.view='prod';window.scrollTo(0,0);return}
  if(sin)return sinDo(f,lc);
  f.step=4;f.reach=4;S.rv='pf';S.view='rev';window.scrollTo(0,0)};
/* ---------- registro por pasos del producto nuevo ----------
   las pestañas no se bloquean: se marca con «!» lo que falta; a la derecha se arma la ficha en vivo.
   «Con compra»: llegadas → una compra por proveedor. «Sin compra»: ya estaba en el almacén, solo cantidad y costo. */
/* «Todavía no hay» (demo): sin existencia; el costo estimado se usa como si fuera 1 pieza, solo para calcular el precio */
const llDe=f=>f.ent==='SIN'?(f.lleg[0].cero?[{...f.lleg[0],q:'1',pres:'-1',lote:'',venc:''}]:f.lleg.slice(0,1)):f.lleg;
const sinErr=f=>{const l=f.lleg[0],e=[];if(!l.cero&&!(num(l.q)>0))e.push('Escribe la cantidad.');if(!(num(l.costo)>0))e.push(l.cero?'Escribe el costo estimado.':'Escribe el costo por pieza.');if(f.lote&&!l.cero&&(!l.lote||!l.venc))e.push('Lote y vencimiento.');return e};
const pasos=f=>f.ent==='SIN'?[[1,'Datos del producto'],[2,'Cantidad y costo'],[3,'Precio de venta']]:[[1,'Datos del producto'],[2,'Llegadas'],[3,'Precio de venta'],[4,'Compras']];
const pasoOk=(f,n)=>{const X=llCalc(llDe(f),presDe(f));return n===1?!Object.keys(valDatos(f)).length:n===2?(f.ent==='SIN'?!sinErr(f).length:!llErrList(X,f.lote).length):n===3?precioDe(f,llSum(X))>0:false};
const wtabs=(f,cur)=>`<div class="wtabs" role="tablist" aria-label="Pasos del registro">${pasos(f).map(([n,l])=>{const ok=n<4&&pasoOk(f,n),warn=n<4&&!ok&&(f.vis?.[n]||f.tried)&&n!==cur;return `<button class="wtab${n===cur?' on':''}${ok&&n!==cur?' done':''}${warn?' warn':''}" role="tab" aria-selected="${n===cur}" data-a="wStep" data-v="${n}"><span class="nb">${warn?'!':ok&&n!==cur?'✓':n}</span>${l}${warn?'<span class="vh"> (falta completar)</span>':''}</button>`}).join('')}</div>`;
const pxTogHTML=(f,lc)=>`<div class="pxwrap"><button class="btn tog" data-a="pxTog" aria-expanded="${!!f.pxOpen}">${f.pxOpen?'▾ Cerrar precio de venta':'▸ Abrir precio de venta'}</button>${f.pxOpen?`<div class="pxbox"><p class="hint" style="margin-bottom:6px">Cambia la cantidad, el costo o el descuento y mira aquí cómo se mueve el precio.</p>${precioNuevo(f,lc)}</div>`:' <span class="hint">para ver el precio mientras ajustas cantidades y descuentos</span>'}</div>`;
const sinUI=(f,lc)=>{const l=f.lleg[0],b='pf.lleg.0',show=f.tried||!!f.vis?.[2],x=lc.X[0];
  const cero=`<label class="chk" style="margin:0 0 12px"><input type="checkbox" data-b="${b}.cero" ${l.cero?'checked':''}> <b>Todavía no hay en el almacén</b> <span class="hint">· producto nuevo que se va a pedir: queda en 0 y la cantidad entra con su primera compra</span></label>`;
  if(l.cero)return `<section class="sec"><h2>Cantidad y costo <span class="hint">todavía no hay en ${esc(almN(S.alm))}</span></h2>${cero}
  <p class="note info" style="margin-top:0">Queda registrado sin existencia (stock 0). No es una compra: no genera deuda ni pago. Cuando llegue, regístralo con «Nueva compra» o recibe su orden de compra.</p>
  <div class="g">${F('Costo estimado por pieza (Bs)',`<input class="num" inputmode="decimal" data-b="${b}.costo" value="${esc(l.costo)}" placeholder="0,00">`,{req:1,err:show&&!(num(l.costo)>0)?'Escribe el costo estimado.':'',hint:'Lo que más o menos va a costar: sirve para calcular el precio de venta. La primera compra pone el costo real.'})}
  ${F('Proveedor (opcional)',`<select data-b="${b}.prov">${opts(S.provs.filter(p=>!p.anon).map(p=>[p.id,p.n]),l.prov,'Todavía no se sabe')}</select>`,{hint:'A quién se le va a pedir.'})}</div>${pxTogHTML(f,lc)}</section>`;
  return `<section class="sec"><h2>Cantidad y costo <span class="hint">lo que ya está en ${esc(almN(S.alm))}</span></h2>${cero}
  <p class="note info" style="margin-top:0">No es una compra: no genera deuda ni pago. Solo deja la cantidad en el almacén con su costo, para que el costo promedio y el precio salgan bien.</p>
  <div class="g">${F('Cantidad que hay',`<div class="bar" style="flex-wrap:nowrap"><input id="sin-q" class="num" inputmode="decimal" data-b="${b}.q" value="${esc(l.q)}"><span class="hint">${esc(uab(f.uni))}</span></div>`,{req:1,err:show&&!(num(l.q)>0)?'Escribe la cantidad.':''})}
  ${F('Costo por pieza (Bs)',`<input class="num" inputmode="decimal" data-b="${b}.costo" value="${esc(l.costo)}" placeholder="0,00">`,{req:1,err:show&&!(num(l.costo)>0)?'Escribe el costo.':'',hint:'Lo que costó cada una (aproximado si no se sabe exacto).'})}
  ${F('Proveedor (opcional)',`<select data-b="${b}.prov">${opts(S.provs.filter(p=>!p.anon).map(p=>[p.id,p.n]),l.prov,'No sé / sin proveedor')}</select>`,{hint:'Si se sabe de quién se compró.'})}
  ${F('Desde cuándo está',`<input type="date" data-b="${b}.fecha" value="${esc(l.fecha)}">`)}
  ${f.lote?F('Lote',`<input data-b="${b}.lote" value="${esc(l.lote)}">`,{req:1,err:show&&!l.lote?'Escribe el lote.':''})+F('Vence',`<input type="date" data-b="${b}.venc" value="${esc(l.venc)}">`,{req:1}):''}</div>
  ${x&&x.imp>0?`<div class="kv" style="margin-top:12px"><span>Valor a costo</span><b>${fm(x.imp)}</b></div>`:''}${pxTogHTML(f,lc)}</section>`};
function regWiz(f,o){const s=f.step||1,lc=o.lc,sin=f.ent==='SIN';let body;
  const ent=`<div class="entsel"><span class="k">¿Cómo entra este producto?</span>${seg('setv','pf.ent',[['COMPRA','Con compra · llegó de un proveedor'],['SIN','Sin compra · ya estaba en el almacén']],f.ent)}</div>`;
  if(s===1)body=o.datos+o.exist+o.pres;
  else if(s===2)body=sin?sinUI(f,lc):`<section class="sec"><h2>Llegadas <span class="hint">¿de qué proveedor vino, cuánto y a qué costo?</span></h2>${llUI(f.lleg,'pf',{lote:f.lote,uni:uab(f.uni),pres:presDe(f),anonOk:true,tried:f.tried||!!f.vis?.[2],lc})}${pxTogHTML(f,lc)}</section>`;
  else body=`<section class="sec"><h2>Precio de venta <span class="hint">${esc(almN(S.alm))}</span></h2>${precioNuevo(f,lc)}</section>`;
  const sig=s===3?(sin?'✓ Registrar producto':'Siguiente: las compras →'):s===1?(sin?'Siguiente: cantidad y costo →':'Siguiente: llegadas →'):'Siguiente: precio de venta →';
  const falta=pasos(f).filter(([n])=>n<4&&n!==s&&(f.vis?.[n]||f.tried)&&!pasoOk(f,n)).map(([n,l])=>`<button class="link" data-a="wStep" data-v="${n}">${n} · ${l}</button>`);
  return o.head+ent+wtabs(f,s)+`<div class="wiz"><div>${falta.length?`<div class="note wait" style="margin-top:0"><b>Falta completar:</b> ${falta.join(' · ')}</div>`:''}${o.errNote}${body}</div>${fside(f,lc)}</div>
  <div class="sec sbar"><span class="hint" style="flex:1;min-width:200px">Puedes saltar entre pasos; lo que falta se marca con «!». Si cierras, tu avance queda en Inicio.</span><button class="btn" data-a="regDiscard">Descartar</button><button class="btn" data-a="regLater">Guardar y seguir después</button>${s>1?'<button class="btn" data-a="wPrev">← Anterior</button>':''}<button class="btn pri" data-a="wNext">${sig}</button></div>`}
/* la ficha del costado: solo lectura, se llena en vivo; cada proveedor con su color */
const PCOL=['#2563eb','#d97706','#7c3aed','#0891b2','#db2777','#4d7c0f'];
function fside(f,lc){const u=esc(uab(f.uni)),pr=presDe(f),sin=f.ent==='SIN',dash=v=>v||'<span class="hint">—</span>',ed=n=>f.step!==n?`<button class="link" data-a="wStep" data-v="${n}">Editar</button>`:'',st=n=>pasoOk(f,n)?'<span class="ok-s" title="Completo">✓</span>':(f.vis?.[n]||f.tried)?'<span class="no-s" title="Falta completar">!</span>':'';
  let h=`<aside class="fside" aria-label="Ficha del producto"><div class="fh"><b>Ficha del producto</b><span class="ch info">${sin?'sin compra':'con compra'}</span></div>${f.img?`<img class="fimg" src="${esc(f.img)}" alt="">`:''}`;
  h+=`<div class="blk"><h3>${st(1)}1 · Datos ${ed(1)}</h3><div class="kv"><span>Nombre</span><b>${dash(esc(f.n.trim()))}</b><span>Categoría</span><b>${dash(f.categ&&esc(nmOf(S.categs,+f.categ)))}</b><span>Línea</span><b>${dash(f.cat&&esc(nmOf(S.cats,+f.cat)))}</b><span>Marca</span><b>${dash(f.marca&&esc(nmOf(S.marcas,+f.marca)))}</b><span>Unidad</span><b>${dash(f.uni&&esc(nmOf(S.unis,+f.uni)))}</b><span>Ubicación</span><b>${dash(f.ubic&&esc(nmOf(S.ubics,+f.ubic)))}</b><span>Mín. / máx.</span><b>${f.min||f.max?esc((f.min||'—')+' / '+(f.max||'—')):dash('')}</b>${pr.length?`<span>Presentaciones</span><b>${pr.map(x=>esc(x.n)).join(', ')}</b>`:''}${f.lote?'<span>Lote y vence</span><b>Sí</b>':''}${f.desc.trim()?`<span>Descripción</span><b>${esc(f.desc)}</b>`:''}</div></div>`;
  const L=llDe(f).map((l,i)=>({l,i,x:lc.X[i]})).filter(o=>o.l.prov||num(o.l.q)>0||num(o.l.costo)>0);
  h+=`<div class="blk"><h3>${st(2)}2 · ${sin?'Cantidad y costo':'Llegadas'} ${ed(2)}</h3>${L.length?`<ul class="fl">${L.map(({l,i,x})=>{const pv=PV(l.prov),nm=pv?(pv.anon?'Proveedor desconocido':pv.n):sin?'Sin proveedor':'Proveedor sin elegir';return `<li class="pc" style="--pc:${PCOL[i%PCOL.length]}"><span><b class="pn">${esc(nm)}</b><br><span class="hint">${num(l.q)>0?fq(num(l.q))+' '+(x?.pr?esc(x.pr.n):u):'sin cantidad'} × ${num(l.costo)>0?fm(num(l.costo)):'sin costo'}${x&&x.dpu>0?' − desc. '+fm(x.dpu):''}${x&&x.g>0?' + gastos '+fm(x.g):''}</span></span><b>${x&&x.imp>0?fm(x.imp):'—'}</b></li>`}).join('')}</ul>${lc.ok?`<div class="kv" style="margin-top:8px"><span>Entran</span><b>${fq(lc.qb)} ${u}</b><span>Costo promedio</span><b>${fm(lc.prom,4)}</b></div>`:''}`:'<p class="hint">Todavía nada.</p>'}</div>`;
  const precio=precioDe(f,lc);
  h+=`<div class="blk"><h3>${st(3)}3 · Precio de venta ${ed(3)}</h3>${precio>0?`<div class="big">Bs ${fm(precio)}</div><span class="hint">margen ${fm(lc.prom>0?(precio/lc.prom-1)*100:0)} % sobre el costo promedio</span>`:'<p class="hint">Sin precio todavía.</p>'}</div>`;
  return h+(sin?'':'<div class="blk pend"><h3>4 · Compras</h3><p class="hint">Al final: documento y pago de cada compra.</p></div>')+'</aside>'}
A.wStep=t=>{const f=S.pf,n=+t.dataset.v;(f.vis=f.vis||{})[f.step||1]=true;if(n===4)return A.pfNext();f.step=n;f.reach=Math.max(f.reach||1,n);f.err={};S.view='prod';window.scrollTo(0,0)};
A.wPrev=()=>{const f=S.pf,s=f.step||1;(f.vis=f.vis||{})[s]=true;f.step=Math.max(1,s-1);f.err={};window.scrollTo(0,0)};
A.wNext=()=>{const f=S.pf,s=f.step||1;(f.vis=f.vis||{})[s]=true;f.err={};
  if(s>=3)return A.pfNext();
  f.step=s+1;f.reach=Math.max(f.reach||1,f.step);window.scrollTo(0,0);if(f.step===2)S.focus=f.ent==='SIN'?'#sin-q':'[data-b="pf.lleg.0.prov"]'};
A.pxTog=()=>{S.pf.pxOpen=!S.pf.pxOpen};
function guardarReg(){const f=S.pf;if(!f._did)f._did=++S.seq.id;if(!S.drafts.includes(f))S.drafts.push(f);f.dirty=false}
A.regLater=()=>{guardarReg();go({view:'inicio',force:1});toast('Tu avance quedó guardado en Inicio › Registros sin terminar.')};
A.regDiscard=()=>{const f=S.pf;S.drafts=S.drafts.filter(d=>d!==f);f.dirty=false;go({view:baseV(),force:1});toast('Registro descartado.')};
A.regCont=t=>go({view:'prod',did:+t.dataset.id});
A.regDel=t=>{S.drafts=S.drafts.filter(d=>d._did!==+t.dataset.id);toast('Registro descartado.')};
/* sin compra: entra como existencia (no es compra, no genera deuda) con su costo; el proveedor es opcional */
function sinDo(f,lc){if(f.lleg[0].cero)return ceroDo(f,lc);S._ent=[];const p=crearDesdePf(f),l=f.lleg[0],x=lc.X[0],prov=+l.prov||ANON().id;
  const doc=cargaInicial(p,S.alm,x.qb,x.cu,l.lote,l.venc,prov,l.fecha);
  const precio=precioDe(f,lc),pa=PA(p.id),lt=lotesDe(p,S.alm);pa.precio=precio;pa.margen=pa.prom>0?r2((precio/pa.prom-1)*100):num(f.margen);pa.ref=pa.prom;
  const cp={id:++S.seq.id,fecha:HOY,pid:p.id,alm:S.alm,pA:0,pS:precio,origen:'ALTA',doc,estado:'APLICADO',prom:pa.prom,lotes:lt?.L.map(y=>({...y,m:y.c>0?r2((precio/y.c-1)*100):0}))};S.cps.push(cp);
  f.dirty=false;S.drafts=S.drafts.filter(d=>d!==f);
  S.done={pid:p.id,nuevo:true,sin:true,items:[{anon:true,doc,qb:x.qb,total:x.imp,prov}],cp:cp.id};S.pid=p.id;S.view='listo';window.scrollTo(0,0)}
/* «Todavía no hay» (demo): el producto queda con stock 0, su costo estimado como referencia y su precio de venta */
function ceroDo(f,lc){S._ent=[];const p=crearDesdePf(f),l=f.lleg[0],cu=lc.X[0]?.cu||num(l.costo),precio=precioDe(f,lc),pa=ensurePA(p,S.alm);
  pa.precio=precio;pa.margen=num(f.margen)||(cu>0?r2((precio/cu-1)*100):0);pa.ref=cu;
  const cp={id:++S.seq.id,fecha:HOY,pid:p.id,alm:S.alm,pA:0,pS:precio,origen:'ALTA',doc:'Sin existencia',estado:'APLICADO',prom:0};S.cps.push(cp);
  f.dirty=false;S.drafts=S.drafts.filter(d=>d!==f);
  S.done={pid:p.id,nuevo:true,sin:true,cero:true,items:[],cp:cp.id};S.pid=p.id;S.view='listo';window.scrollTo(0,0)}
/* «Otro precio» y margen se mueven juntos */
ON.pnv=()=>{const f=S.pf,lc=llSum(llCalc(llDe(f),presDe(f)));if(lc.prom>0&&num(f.pv)>0)f.margen=inp(r2((num(f.pv)/lc.prom-1)*100))};
ON.pnm=()=>{const f=S.pf;if(f.pref!=='OTRO')return;const lc=llSum(llCalc(llDe(f),presDe(f)));if(lc.prom>0)f.pv=inp(r2(lc.prom*(1+num(f.margen)/100)))};
/* el producto que ya existe se edita directo en su ventana (como en SIESAM): Guardar se activa solo si algo cambió */
A.pfSave=()=>{
  const f=S.pf,t=f.tipo,nuevo=!f.id;if(nuevo&&t==='PRODUCTO')return A.pfNext();
  const e=valDatos(f),precio=num(f.precio);
  if(t!=='PRODUCTO'&&precio<=0)e.precio='Escribe el precio final o el margen.';
  if(t==='KIT'&&!f.comp.length)e.comp='Agrega los componentes del kit.';
  f.err=e;if(Object.keys(e).length){window.scrollTo(0,0);return}
  const datos=datosDe(f);let p,msg;
  if(nuevo){
    p=crearProducto({...datos,tipo:t,margen:num(f.margen),min:num(f.min),max:num(f.max)});
    S.alms.forEach(a=>{const pa=ensurePA(p,a.id);pa.ubic=f.ubic;pa.min=num(f.min);pa.max=num(f.max);pa.margen=num(f.margen);pa.ref=t==='KIT'?0:num(f.costo);if(precio>0){pa.precio=precio;S.cps.push({id:++S.seq.id,fecha:HOY,pid:p.id,alm:a.id,pA:0,pS:precio,origen:'ALTA',doc:ROL[S.rol],estado:'APLICADO'})}});
    msg='Producto creado: '+p.cod+' · '+p.n;
  }else{
    p=P(f.id);Object.assign(p,datos);
    const pa=PA(p.id);if(pa){pa.ubic=f.ubic;pa.min=num(f.min);pa.max=num(f.max);if(!(pa.stock>0)&&t!=='KIT')pa.ref=num(f.costo)}
    if(f.touched&&S.rol==='DUENO'){if(t==='PRODUCTO'&&!pa)ensurePA(p,S.alm);precioManual(p,S.alm,precio,num(f.margen))}
    msg='Cambios guardados: '+p.n;
  }
  S.pf=loadPf(p.id);S.pid=p.id;toast(msg);
};
const tabCant=p=>{
  if(p.tipo==='KIT')return `<section class="sec"><h2>Componentes y stock</h2><div class="scroll"><table class="tbl"><thead><tr><th>Componente</th><th class="r">Por kit</th>${S.alms.map(a=>`<th class="r">${esc(a.n)}</th>`).join('')}</tr></thead><tbody>${p.comp.map(c=>{const x=P(c.pid);return `<tr><td>${esc(x.n)}</td><td class="r">${fq(c.q)}</td>${S.alms.map(a=>`<td class="r">${PA(x.id,a.id)?fq(PA(x.id,a.id).stock):'—'}</td>`).join('')}</tr>`}).join('')}</tbody><tfoot><tr><td colspan="2">Se pueden armar</td>${S.alms.map(a=>`<td class="r">${fq(comboArma(p,a.id))}</td>`).join('')}</tr></tfoot></table></div></section>`;
  const lts=S.lotes.filter(l=>l.pid===p.id);
  return `<section class="sec"><h2>Stock por almacén</h2><div class="scroll"><table class="tbl stack"><thead><tr><th>Almacén</th><th class="r">Stock</th><th class="r">Costo prom.</th><th class="r">Último costo</th><th class="r">Precio</th><th class="r">Mín.</th></tr></thead><tbody>${S.alms.map(a=>{const pa=PA(p.id,a.id);return pa?`<tr><td><b>${esc(a.n)}</b>${pa.ubic?' <span class="hint">· '+esc(nmOf(S.ubics,pa.ubic))+'</span>':''}</td><td class="r">${fq(pa.stock)} ${esc(uab(p.uni))}</td><td class="r">${pa.prom>0?fm(pa.prom,4):'—'}</td><td class="r">${pa.ult?fm(pa.ult,4):'—'}</td><td class="r"><b>${pa.precio?fm(pa.precio):'—'}</b></td><td class="r">${fq(pa.min)}</td></tr>`:`<tr><td><b>${esc(a.n)}</b> <span class="hint">· todavía no se maneja aquí</span></td><td></td><td></td><td></td><td></td><td></td></tr>`}).join('')}</tbody></table></div><div class="bar" style="margin-top:12px"><button class="btn" data-a="go" data-v="lleg" data-id="${p.id}">Agregar cantidad en ${esc(almN(S.alm))}</button></div></section>
  ${p.lote?`<section class="sec"><h2>Lotes</h2>${lts.length?`<div class="scroll"><table class="tbl stack"><thead><tr><th>Lote</th><th>Almacén</th><th>Vence</th><th>Documento</th><th class="r">Quedan</th></tr></thead><tbody>${lts.map(l=>`<tr><td><b>${esc(l.num)}</b></td><td>${esc(almN(l.alm))}</td><td>${fd(l.venc)}</td><td>${esc(l.doc)}</td><td class="r">${fq(l.disp)} de ${fq(l.cant)}</td></tr>`).join('')}</tbody></table></div>`:'<p class="hint">Sin lotes todavía.</p>'}</section>`:''}`;
};
const tabCompras=p=>{const mv=S.movs.filter(m=>m.pid===p.id).slice().reverse();
  return `<section class="sec"><h2>Entradas y compras <span class="hint">como «Precios compra» de SIESAM, con el costo real</span></h2>${mv.length?`<div class="scroll"><table class="tbl stack"><thead><tr><th>Fecha</th><th>Documento</th><th>Origen</th><th>Almacén</th><th class="r">Cantidad</th><th class="r">Costo real</th></tr></thead><tbody>${mv.map(m=>{const c=m.tipo==='COMPRA'||m.tipo==='ANULACION'||m.tipo==='CORRECCION'?S.compras.find(x=>x.num===m.doc):null;return `<tr ${c?`class="click" data-a="go" data-v="compraVer" data-cid="${c.id}"`:''}><td>${fd(m.fecha)}</td><td><b>${esc(m.doc)}</b></td><td>${ORIG[m.tipo]}${c?' · '+esc(PV(c.prov)?.n):m.prov?' · '+(PV(m.prov)?.anon?'<span class="ch wait">proveedor desconocido</span>'+(S.rol==='DUENO'&&m.q>0?` <button class="btn sm" data-a="asigOpen" data-id="${m.id}">Asignar</button>`:''):esc(PV(m.prov)?.n)):''}</td><td>${esc(almN(m.alm))}</td><td class="r">${m.q>0?'+':''}${fq(m.q)} ${esc(uab(p.uni))}</td><td class="r">${fm(m.costo,4)}</td></tr>`}).join('')}</tbody></table></div>`:'<p class="hint">Todavía no entró nada.</p>'}</section>`};
const tabPrecios=p=>{const L=S.cps.filter(x=>x.pid===p.id).slice().reverse(),dueno=S.rol==='DUENO',u=esc(uab(p.uni));
  return `<section class="sec"><h2>Historial de precios <span class="hint">costo, margen y de qué lotes salió cada precio</span></h2>${L.length?`<div class="scroll"><table class="tbl"><thead><tr><th>Fecha</th><th>Almacén</th><th>Por</th><th class="r">Costo prom.</th><th class="r">Antes</th><th class="r">Precio</th><th class="r">Margen</th><th>Lotes</th><th>Estado</th></tr></thead><tbody>${L.map(x=>{const n=x.lotes?.length||0,op=!!S.cpo[x.id];return `<tr><td>${fd(x.fecha)}</td><td>${esc(almN(x.alm))}</td><td>${ORIG[x.origen]} · ${esc(x.doc)}</td><td class="r">${x.prom?fm(x.prom,4):'—'}</td><td class="r">${x.pA?fm(x.pA):'—'}</td><td class="r"><b class="pv">${fm(x.pS)}</b></td><td class="r">${x.prom?fm((x.pS/x.prom-1)*100)+' %':'—'}</td><td>${n?`<button class="btn sm tgl" data-a="cpTog" data-id="${x.id}" aria-expanded="${op}">${op?'▾':'▸'} ${n>1?'se consideraron '+n+' lotes':'1 lote'}</button>`:'<span class="hint">—</span>'}</td><td><span class="ch ${EST[x.estado][0]}">${EST[x.estado][1]}</span>${x.estado==='PENDIENTE'&&dueno?` <button class="btn sm pri" data-a="dec" data-id="${x.id}" data-ok="1">Bajar</button> <button class="btn sm" data-a="dec" data-id="${x.id}">Mantener</button>`:''}</td></tr>${op?`<tr class="sub"><td colspan="9">${lotesHTML(x,u)}</td></tr>`:''}`}).join('')}</tbody></table></div>`:'<p class="hint">Sin cambios de precio.</p>'}</section>`};
A.cpTog=t=>{const id=+t.dataset.id;S.cpo[id]=!S.cpo[id]};
