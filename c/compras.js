/* Maqueta C · c/compras.js — lista de compras como en SIESAM: cada compra con sus productos debajo (cantidad, costo,
   descuento, importe) y los datos de la compra a la izquierda; arriba los botones sobre la compra marcada y los filtros.
   Mejoras: fecha por botones (hoy, 7 días, mes…), filtros de proveedor/pago/documento, búsqueda que incluye productos,
   estado de pago a la vista (pagada, debe, vencida), compras largas recogidas y total + saldo abajo. Solo la C. */

const CL_PG=15;
const clUn=(p,l)=>{const pr=uniLine(p,l.pres);return pr?' × '+esc(pr.n):' '+esc(uab(p.uni))};
/* líneas iguales para compras registradas y en preparación */
const clLines=c=>c.estado==='BORRADOR'
  ?cc(c).L.filter(x=>x.p).map(x=>({p:x.p,q:x.q,un:clUn(x.p,x.l),co:x.co,dpu:x.dpu,sub:x.sub}))
  :c.lines.map(l=>{const p=P(l.pid);return{p,q:l.q,un:clUn(p,l),co:l.costo,dpu:l.dpu||0,sub:l.sub}});
const clTot=c=>c.estado==='BORRADOR'?cc(c).total:c.total;
const clProx=c=>(c.cuotas||[]).filter(q=>q.estado==='PENDIENTE').sort((a,b)=>a.fecha<b.fecha?-1:1)[0];
const clEst=c=>{
  if(c.estado==='ANULADA')return['m','Anulada'];
  if(c.estado==='BORRADOR')return['info','En preparación'];
  if(c.saldo<=.001)return['up','Pagada'];
  const q=clProx(c);return q&&q.fecha<HOY?['down','Vencida']:['wait','Debe'];
};
/* la última corrección, para el globo de «corregida» */
const clCorr=c=>{const h=c.hist[c.hist.length-1];return `Última: ${fd(h.fecha)}${h.hora?' '+h.hora:''} · ${h.por} · ${h.motivo}`};
const clFecha=c=>c.estado==='BORRADOR'?(c.fecha||c.act||HOY):c.fecha;

V.compras=()=>{
  const g=S.cl||(S.cl={per:'TODO',dia:HOY,mes:HOY.slice(0,7),desde:HOY.slice(0,8)+'01',hasta:HOY,q:'',prov:'',pago:'',tc:'',det:'1',pg:1}),tab=S.ctab||'reg',dueno=S.rol==='DUENO';
  const est={reg:'VIGENTE',prep:'BORRADOR',anu:'ANULADA'}[tab],q=norm(g.q),mes=HOY.slice(0,7);
  const enPer=f=>g.per==='TODO'||(g.per==='HOY'?f===HOY:g.per==='SEM'?f>=addD(HOY,-6)&&f<=HOY:g.per==='MES'?f.slice(0,7)===mes:g.per==='MESA'?f.slice(0,7)===mesAdd(mes,-1):g.per==='MESX'?f.slice(0,7)===(g.mes||mes):g.per==='RANGO'?f>=clDesde(g)&&f<=clHasta(g):f===g.dia);
  const compras=S.compras.filter(c=>!esSaldoAnt(c));
  const L=compras.filter(c=>c.estado===est&&enPer(clFecha(c))
    &&(!g.prov||String(c.prov)===g.prov)&&(!g.tc||c.tc===g.tc)
    &&(!g.pago||(g.pago==='CONT'?c.cond==='CONTADO':g.pago==='CRED'?c.cond==='CREDITO':g.pago==='DEBE'?c.saldo>.001:clEst(c)[0]==='down'))
    &&(!q||norm([c.num,c.nc,TC[c.tc],PV(c.prov)?.n,c.obs,...c.lines.map(l=>P(l.pid)?.n)].join(' ')).includes(q)))
    .sort((a,b)=>clFecha(a)<clFecha(b)?1:clFecha(a)>clFecha(b)?-1:b.id-a.id);
  const pages=Math.max(1,Math.ceil(L.length/CL_PG)),pg=Math.min(g.pg||1,pages),VL=L.slice((pg-1)*CL_PG,pg*CL_PG);
  const sel=compras.find(c=>c.id===S.csel&&c.estado===est),vig=sel&&sel.estado==='VIGENTE',det=g.det==='1';
  const n=k=>compras.filter(c=>c.estado===k).length;

  const tabs=`<div class="tabs">${[['reg','Registradas',n('VIGENTE')],['prep','En preparación',n('BORRADOR')],['anu','Anuladas',n('ANULADA')]].map(([k,l,c])=>`<button class="${tab===k?'on':''}" data-a="clTab" data-v="${k}">${l} (${c})</button>`).join('')}</div>`;
  const id=sel?sel.id:'',dis=x=>x?'':' disabled';
  const tb=`<div class="tbar"><button class="btn pri" data-a="nuevaCompra">+ Nueva compra</button>
    ${tab==='prep'?`<button class="btn" data-a="go" data-v="compra" data-cid="${id}"${dis(sel)}>Continuar</button>`
    :`<button class="btn" data-a="go" data-v="compraVer" data-cid="${id}"${dis(sel)}>Ver</button><button class="btn" data-a="pagarOpen" data-id="${id}"${dis(vig&&sel.saldo>.001)}>Pagar</button>${dueno?`<button class="btn" data-a="corregir" data-id="${id}"${dis(vig)}>Corregir</button><button class="btn" data-a="anularOpen" data-id="${id}"${dis(vig)}>Anular</button>`:''}`}
    <span class="grow"></span><span class="cldet">${seg('clSet','cl.det',[['1','Con productos'],['0','Resumido']],g.det)}</span><input type="search" id="cl-q" data-b="cl.q" data-on="cl1" value="${esc(g.q)}" placeholder="Buscar proveedor, documento o producto…" aria-label="Buscar compras"></div>
  <div class="bar clf"><select class="cl-per" data-b="cl.per" data-on="clPer" aria-label="Fechas">${opts(CL_PER,g.per)}</select>
    ${g.per==='DIA'?`<label class="cld on"><input type="date" id="cl-dia" data-b="cl.dia" data-on="cl1" value="${g.dia}" max="${HOY}" aria-label="Día"></label>`:''}
    ${g.per==='MESX'?`<label class="cld on"><input type="month" id="cl-mes" data-b="cl.mes" data-on="cl1" value="${g.mes}" max="${HOY.slice(0,7)}" aria-label="Mes"></label>`:''}
    ${g.per==='RANGO'?`<label class="cld on"><span>Del</span><input type="date" id="cl-desde" data-b="cl.desde" data-on="cl1" value="${g.desde}" max="${HOY}" aria-label="Desde"><span>al</span><input type="date" data-b="cl.hasta" data-on="cl1" value="${g.hasta}" max="${HOY}" aria-label="Hasta"></label>`:''}
    <select data-b="cl.prov" data-on="cl1" aria-label="Proveedor">${opts(S.provs.filter(p=>!p.anon).map(p=>[p.id,p.n]),g.prov,'Todos los proveedores')}</select>
    ${tab==='reg'?`<select data-b="cl.pago" data-on="cl1" aria-label="Pago">${opts([['CONT','Al contado'],['CRED','A crédito'],['DEBE','Con saldo por pagar'],['VENC','Con cuota vencida']],g.pago,'Contado y crédito')}</select>`:''}
    <select data-b="cl.tc" data-on="cl1" aria-label="Documento">${opts(Object.entries(TC),g.tc,'Todos los documentos')}</select></div>`;

  const ck=on=>`<td class="ck"><span class="cbx${on?' on':''}" aria-hidden="true"></span></td>`;
  const body=VL.map(c=>{
    const on=S.csel===c.id,LN=clLines(c),largo=det&&LN.length>4&&!S.clx?.[c.id],sh=largo?LN.slice(0,3):LN,[ek,et]=clEst(c),pv=PV(c.prov),qx=clProx(c);
    const tr=`<tr data-a="cSel" data-id="${c.id}">`;
    const td=c.estado==='VIGENTE'?tardeDe(c):0,nDoc=c.nc?esc(c.nc):c.tc==='OTRO'||c.estado!=='VIGENTE'?'':c.sinNum?' <span class="ch m" title="El documento del proveedor no tiene número">sin número</span>':' <span class="ch wait" title="Falta anotar el N° del documento">falta N°</span>';
    const izq=`${ck(on)}<td class="cfe"><b>${fd(clFecha(c))}</b><br><span class="hint">${c.num||'—'}${c.por?' · '+esc(c.por):''}</span>${td>=TARDE?`<br><span class="ch wait" title="La compra es del ${fd(c.fecha)} y se registró el ${fd(c.reg.en)}">registrada ${td} días después</span>`:''}</td>
      <td class="cpr"><b>${esc(pv?.n||'Sin proveedor')}</b><br><span class="hint">${TC[c.tc]||''} ${nDoc}${S.alms.length>1?' · '+esc(almN(c.alm)):''}</span></td>`;
    const tot=clTot(c),d=c.estado==='BORRADOR'?0:(c.desc||0)+(c.dP||0),G=c.G||0;
    const der=`<td class="r cto"><b>${fm(tot)}</b>${d>.001?`<br><span class="hint">desc. −${fm(d)}</span>`:''}${G>.001?`<br><span class="hint">gastos ${fm(G)} aparte</span>`:''}</td>
      <td class="cpa">${c.cond==='CREDITO'?`Crédito${c.cuotas?.length>1?' · '+c.cuotas.length+' cuotas':''}${qx?`<br><span class="hint${qx.fecha<HOY&&c.estado==='VIGENTE'?' vx':''}">vence ${fd(qx.fecha)}</span>`:''}`:`Contado<br><span class="hint">${MP[c.met]||''}</span>`}</td>
      <td class="ces"><span class="ch ${ek}">${et}</span>${ek==='wait'||ek==='down'?`<br><b class="sal">${fm(c.saldo)}</b>`:''}${c.hist?.length?`<br><span class="ch info" title="${esc(clCorr(c))}">corregida${c.hist.length>1?' ×'+c.hist.length:''}</span>`:''}</td>
      <td class="ey">${c.estado==='BORRADOR'?`<button class="btn sm" data-a="go" data-v="compra" data-cid="${c.id}">Continuar</button>`:`<button class="eye" data-a="go" data-v="compraVer" data-cid="${c.id}" aria-label="Ver ${c.num}">${EYE}</button>`}</td>`;
    if(!det){const nm=LN.map(x=>x.p.n);
      return `<tbody class="cg${on?' sel':''}">${tr}${izq}<td class="pres" colspan="5"><b>${LN.length} producto${LN.length===1?'':'s'}</b> <span class="hint">${esc(nm.slice(0,3).join(' · '))}${nm.length>3?' …':''}</span></td>${der}</tr></tbody>`}
    const rs=Math.max(1,sh.length)+(largo?1:0),row=x=>`<td class="ln"><span class="el" title="${esc(x.p.n)}">${esc(x.p.n)}</span><span class="mq">${fq(x.q)}${x.un} · ${fm(x.co)}</span></td><td class="r lq">${fq(x.q)}<span class="hint">${x.un}</span></td><td class="r lc">${fm(x.co)}</td><td class="r ld">${x.dpu>.001?fm(x.dpu):''}</td><td class="r lm">${fm(x.sub)}</td>`;
    const izqR=izq.replace(/<td class="/g,`<td rowspan="${rs}" class="`),derR=der.replace(/<td class="/g,`<td rowspan="${rs}" class="`);
    const first=sh.length?row(sh[0]):'<td class="ln hint" colspan="5">Sin productos todavía</td>';
    return `<tbody class="cg${on?' sel':''}">${tr}${izqR}${first}${derR}</tr>${sh.slice(1).map(x=>tr+row(x)+'</tr>').join('')}${largo?`${tr}<td class="more" colspan="5"><button class="lnk" data-a="clMas" data-id="${c.id}">+ ${LN.length-3} productos más</button></td></tr>`:''}</tbody>`;
  }).join('');

  const sT=L.reduce((a,c)=>a+clTot(c),0),sS=L.reduce((a,c)=>a+(c.estado==='VIGENTE'?c.saldo:0),0);
  const head=`<thead><tr><th class="ck"><span class="vh">Marcar</span></th><th>Fecha · N°</th><th>Proveedor · documento</th>${det?'<th>Producto</th><th class="r">Cant.</th><th class="r">Costo</th><th class="r">Dto.</th><th class="r">Importe</th>':'<th colspan="5">Productos</th>'}<th class="r">Total Bs</th><th>Pago</th><th>Estado</th><th><span class="vh">Ver</span></th></tr></thead>`;
  const foot=L.length?`<tfoot><tr><td colspan="8" class="ftl">${L.length} compra${L.length===1?'':'s'}${pages>1?` · se ven ${VL.length}`:''}</td><td class="r"><b>${fm(sT)}</b></td><td colspan="3">${tab==='reg'&&sS>.001?`por pagar <b>${fm(sS)}</b>`:''}</td></tr></tfoot>`:'';
  const perTxt={HOY:'hoy',SEM:'en los últimos 7 días',MES:'este mes',MESA:'el mes pasado',MESX:'en '+mesNom(g.mes),TODO:'',DIA:'el '+fd(g.dia),RANGO:'del '+fd(clDesde(g))+' al '+fd(clHasta(g))}[g.per];
  const vacio=`<tbody><tr><td colspan="12" class="empty">No hay compras ${tab==='prep'?'en preparación':tab==='anu'?'anuladas':'registradas'} ${perTxt}${g.prov||g.pago||g.tc||g.q?' con estos filtros':''}.${g.per!=='TODO'?' <button class="lnk" data-a="clSet" data-p="cl.per" data-v="TODO">Ver todas las fechas</button>':''}</td></tr></tbody>`;
  const pb=(v,l,on,d)=>`<button data-a="clPg" data-v="${v}" class="${on?'on':''}" ${d?'disabled':''} aria-label="Página ${v}">${l}</button>`;
  const pager=pages>1?`<div class="tfoot2"><span>Página ${pg} de ${pages}</span><span class="pager">${pb(Math.max(1,pg-1),'‹',0,pg===1)}${Array.from({length:pages},(_,i)=>pb(i+1,i+1,i+1===pg,0)).join('')}${pb(Math.min(pages,pg+1),'›',0,pg===pages)}</span></div>`:'';

  return `<div class="ph"><div><h1>Compras</h1></div></div>${tabs}${tb}
  <div class="scroll"><table class="tbl lcp${det?'':' res'}">${head}${body||vacio}${foot}</table></div>${pager}`;
};
A.clTab=t=>{S.ctab=t.dataset.v;S.csel=null;S.cl.pg=1};
A.clSet=t=>{setp(t.dataset.p,t.dataset.v);S.cl.pg=1};
A.clPg=t=>{S.cl.pg=+t.dataset.v};
A.cSel=t=>{const id=+t.dataset.id;S.csel=S.csel===id?null:id};
A.clMas=t=>{(S.clx||(S.clx={}))[t.dataset.id]=1};
ON.cl1=()=>{S.cl.pg=1};
ON.clDia=()=>{S.cl.per='DIA';S.cl.pg=1};
/* Fechas en una sola lista. «Un día» e «Intervalo» muestran sus fechas al lado y abren el calendario. */
const CL_PER=[['TODO','Todas las fechas'],['HOY','Hoy'],['SEM','Últimos 7 días'],['MES','Este mes'],['MESA','Mes pasado'],['MESX','Elegir mes…'],['DIA','Un día…'],['RANGO','Intervalo de fechas…']];
const clDesde=g=>(g.desde||HOY)<=(g.hasta||HOY)?g.desde||HOY:g.hasta||HOY;
const clHasta=g=>(g.desde||HOY)<=(g.hasta||HOY)?g.hasta||HOY:g.desde||HOY;
const mesNom=m=>m?MESN[+m.slice(5,7)-1]+' de '+m.slice(0,4):'';
ON.clPer=()=>{const g=S.cl;g.pg=1;g.dia||=HOY;g.mes||=HOY.slice(0,7);g.hasta||=HOY;g.desde||=HOY.slice(0,8)+'01';
  const id={DIA:'#cl-dia',MESX:'#cl-mes',RANGO:'#cl-desde'}[g.per];
  if(id){S.focus=id;setTimeout(()=>{try{document.querySelector(id)?.showPicker()}catch(e){}},0)}};
