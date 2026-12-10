/* b/mejoras.js — «Reportar mejora»: quien prueba la maqueta cuenta dónde se trabó o qué cambiaría.
   Cada reporte guarda solo dónde estaba (pantalla, paso, ventana, sección). Se guarda en este navegador
   (no se borra con «Reiniciar datos») y se junta descargando el Excel o enviándolo por WhatsApp. */

const MJK='riego-maqueta-mejoras',MJQ='riego-maqueta-probador';
let MJ=null;
const mjLoad=()=>{if(MJ)return MJ;try{MJ=JSON.parse(localStorage.getItem(MJK)||'[]')}catch{MJ=[]}if(!Array.isArray(MJ))MJ=[];return MJ};
const mjStore=()=>{try{localStorage.setItem(MJK,JSON.stringify(S.mej))}catch{}};
const mjQuien=()=>{try{return localStorage.getItem(MJQ)||''}catch{return ''}};
const mjQuienSet=v=>{try{localStorage.setItem(MJQ,v)}catch{}};
const MJT=[['ENTENDER','No entendí algo'],['ERROR','Algo no funciona'],['FALTA','Falta algo'],['IDEA','Idea de mejora']];
const MJD={'1':['up','Fácil'],'2':['wait','Me costó un poco'],'3':['down','Me trabé']};
const MJI='<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 11.5a8.4 8.4 0 0 1-12.2 7.5L3 21l2-5.4A8.4 8.4 0 1 1 21 11.5z"/><path d="M12 7.5v4.5"/><path d="M12 15.5h.01"/></svg>';
const VNOM={inicio:'Inicio',productos:'Productos',inventario:'Inventario',compras:'Compras',compraVer:'Compra registrada',provs:'Proveedores',categs:'Categorías',ocs:'Órdenes de compra',cxp:'Cuentas por pagar',mejoras:'Mejoras reportadas'};

/* dónde está la persona: pantalla › pestaña o paso */
function mjDonde(){const v=S.view;let d;
  if(WINV[v]){d=wTitle();const f=S.pf;
    if(v==='prod'&&f){if(!f.id&&f.tipo==='PRODUCTO'){const ps=pasos(f).find(([n])=>n===(f.step||1));if(ps)d+=` › Paso ${ps[0]} · ${ps[1]}`}else if(f.id)d+=' › '+({info:'Información',cant:'Cantidad y lotes',compras:'Compras',precios:'Precios'}[S.ptab]||'')}
    if(v==='rev')d+=' › Paso 4 · Compras'}
  else{d=VNOM[v]||v;if(v==='inventario')d+=' › '+({stock:'Stock',movs:'Movimientos',lotes:'Lotes',lm:'Líneas y marcas'}[S.inv.tab]||'');
    if(v==='compraVer'){const c=S.compras.find(x=>x.id===S.cid);if(c)d+=' '+c.num}}
  return d}
A.mej=t=>{const top=S.modals.filter(m=>m.type!=='mej').at(-1);let mt='';try{mt=top?M[top.type](top).title:''}catch{}
  S.modals.push({type:'mej',d:{donde:mjDonde(),modal:mt,sec:t.dataset.ctx||'',tipo:'',dif:'',txt:'',quien:mjQuien()},err:''});S.focus='#mj-txt'};
const mjLugar=r=>[r.donde,r.modal,r.sec].filter(Boolean).reduce((a,x)=>a.length&&a[a.length-1].endsWith(x)?a:[...a,x],[]).join(' › ');
M.mej=m=>{const i=S.modals.indexOf(m),d=m.d,b=k=>`modals.${i}.d.${k}`;
  return{title:'Reportar mejora',cls:'sm',body:`<p class="hint" style="margin:0 0 10px">Cuéntanos qué te costó o qué cambiarías. Se guarda junto con el lugar donde estabas: no hace falta explicar dónde.</p>
  <div class="mjw"><span class="k">Dónde estabas</span><b>${esc(mjLugar(d))}</b></div>
  <div class="f" role="group" aria-label="Qué pasó"><span>¿Qué pasó?</span>${seg('setv',b('tipo'),MJT,d.tipo)}</div>
  <div class="f" role="group" aria-label="Qué tan difícil fue" style="margin-top:10px"><span>¿Qué tan difícil fue?</span>${seg('setv',b('dif'),Object.entries(MJD).map(([k,v])=>[k,v[1]]),d.dif)}</div>
  <div class="g1" style="margin-top:10px">${F('Cuéntalo con tus palabras',`<textarea id="mj-txt" rows="4" data-b="${b('txt')}" placeholder="Ej. No encontré dónde poner el descuento de la factura…">${esc(d.txt)}</textarea>`,{req:1,err:m.err})}
  ${F('Tu nombre',`<input data-b="${b('quien')}" value="${esc(d.quien)}" placeholder="Opcional">`,{hint:'Se recuerda para el próximo reporte.'})}</div>`,
  foot:'<button class="btn" data-a="close">Cancelar</button><button class="btn pri" data-a="mjSave">Guardar reporte</button>'}};
const mjAhora=()=>{const d=new Date();return new Date(d-d.getTimezoneOffset()*6e4).toISOString().slice(0,16)};
A.mjSave=()=>{const m=S.modals[S.modals.length-1],d=m.d;if(!d.txt.trim()){m.err='Escribe qué pasó, aunque sea una frase.';S.focus='#mj-txt';return}
  const r={id:Date.now(),n:S.mej.reduce((a,x)=>Math.max(a,x.n),0)+1,fecha:mjAhora(),quien:d.quien.trim(),donde:d.donde,modal:d.modal,sec:d.sec,tipo:d.tipo||'IDEA',dif:d.dif,txt:d.txt.trim(),rol:ROL[S.rol],pantalla:(globalThis.innerWidth||0)+'×'+(globalThis.innerHeight||0),rev:false};
  S.mej.push(r);mjStore();mjQuienSet(r.quien);S.modals.pop();toast(`¡Gracias! Reporte N° ${r.n} guardado.`)};

/* un botoncito en cada sección de la pantalla (se agrega después de pintar) */
function mjInject(){document.querySelectorAll('#view section.sec>h2,#win section.sec>h2,#win aside.gside>h3,#view aside.gside>h3,#win .fside>.fh').forEach(h=>{if(h.querySelector('.mj'))return;
  const t=[...h.childNodes].filter(n=>n.nodeType===3||(n.tagName==='B')).map(n=>n.textContent).join(' ').replace(/\s+/g,' ').trim(),b=document.createElement('button');
  b.type='button';b.className='mj';b.dataset.a='mej';b.dataset.ctx=t;b.title='Reportar mejora en: '+t;b.setAttribute('aria-label','Reportar mejora en: '+t);b.innerHTML=MJI;h.appendChild(b)});
  document.querySelectorAll('div.el').forEach(x=>{if(x.scrollWidth>x.clientWidth)x.title=x.textContent.trim()})}

/* ---------- lista de reportes ---------- */
const mjTxt=r=>`Mejora N° ${r.n} · ${fd(r.fecha.slice(0,10))} ${r.fecha.slice(11,16)}${r.quien?' · '+r.quien:''}\nDónde: ${mjLugar(r)}\nQué pasó: ${(MJT.find(x=>x[0]===r.tipo)||['',''])[1]}${r.dif?' · '+MJD[r.dif][1]:''}\n${r.txt}`;
const mjFil=()=>{const g=S.mejf,q=norm(g.q);return S.mej.filter(r=>(!g.tipo||r.tipo===g.tipo)&&(!g.dif||r.dif===g.dif)&&(!g.est||(g.est==='NUE'?!r.rev:r.rev))&&(!q||norm(r.txt+' '+mjLugar(r)+' '+r.quien).includes(q))).slice().reverse()};
V.mejoras=()=>{const g=S.mejf,L=mjFil(),T=S.mej,by={};T.forEach(r=>{by[r.donde]=(by[r.donde]||0)+1});const top=Object.entries(by).sort((a,b)=>b[1]-a[1]).slice(0,5);
  const wa='https://wa.me/?text='+encodeURIComponent(L.slice(0,15).map(mjTxt).join('\n\n')||'Sin reportes');
  const rows=L.map(r=>`<tr class="${r.rev?'':'nuevo'}"><td class="r mono">${r.n}</td><td class="mono nw">${fd(r.fecha.slice(0,10)).slice(0,5)} ${r.fecha.slice(11,16)}</td><td><div class="el">${esc(r.quien)||'<span class="hint">—</span>'}</div></td><td><div class="el w2">${esc(mjLugar(r))}</div></td><td><span class="ch info">${esc((MJT.find(x=>x[0]===r.tipo)||['',''])[1])}</span></td><td>${r.dif?`<span class="ch ${MJD[r.dif][0]}">${MJD[r.dif][1]}</span>`:'<span class="hint">—</span>'}</td><td class="mjt">${esc(r.txt)}</td><td class="r nw"><button class="btn sm${r.rev?'':' pri'}" data-a="mjRev" data-id="${r.id}" title="${r.rev?'Ya revisado: toca para volver a «nuevo»':'Marcar como revisado'}">${r.rev?'Revisado ✓':'Marcar revisado'}</button> <a class="btn sm" href="https://wa.me/?text=${encodeURIComponent(mjTxt(r))}" target="_blank" rel="noopener" aria-label="Enviar el reporte ${r.n} por WhatsApp">WhatsApp</a> <button class="x" data-a="mjDel" data-id="${r.id}" aria-label="Borrar el reporte ${r.n}">×</button></td></tr>`).join('');
  return `<div class="ph"><div><h1>Mejoras reportadas</h1><p class="sub">Lo que reportan quienes prueban la maqueta con el botón <b>«Reportar mejora»</b> (arriba, en cada ventana y en cada sección). Se guarda en este navegador: para juntarlos, descarga el Excel o envíalos por WhatsApp.</p></div></div>
  <div class="kpis"><div><span class="k">Reportes</span><b>${T.length}</b></div><div><span class="k">Sin revisar</span><b>${T.filter(r=>!r.rev).length}</b></div><div class="${T.some(r=>r.dif==='3')?'bad':''}"><span class="k">«Me trabé»</span><b>${T.filter(r=>r.dif==='3').length}</b></div><div><span class="k">Dónde más reportan</span>${top.length?`<ol class="mjtop">${top.map(([d,n])=>`<li><span>${esc(d)}</span><b>${n}</b></li>`).join('')}</ol>`:'<b>—</b>'}</div></div>
  <div class="tbar"><button class="btn pri" data-a="mjCsv" ${L.length?'':'disabled'}>Descargar Excel</button><a class="btn" href="${wa}" target="_blank" rel="noopener">Enviar por WhatsApp${L.length>15?' (15 últimos)':''}</a><button class="btn" data-a="mjCopy" ${L.length?'':'disabled'}>Copiar texto</button><span class="grow"></span>
  <select data-b="mejf.tipo" style="width:auto" aria-label="Qué pasó">${opts(MJT,g.tipo,'Todo tipo')}</select><select data-b="mejf.dif" style="width:auto" aria-label="Dificultad">${opts(Object.entries(MJD).map(([k,v])=>[k,v[1]]),g.dif,'Toda dificultad')}</select><select data-b="mejf.est" style="width:auto" aria-label="Estado">${opts([['NUE','Sin revisar'],['REV','Revisados']],g.est,'Nuevos y revisados')}</select><input type="search" id="mj-q" data-b="mejf.q" value="${esc(g.q)}" placeholder="Buscar…" style="max-width:220px"></div>
  <div class="scroll"><table class="tbl stack"><thead><tr><th class="r">N°</th><th>Fecha</th><th>Quién</th><th>Dónde (pantalla › paso › sección)</th><th>Qué pasó</th><th>Dificultad</th><th>Lo que contó</th><th><span class="vh">Acciones</span></th></tr></thead><tbody>${rows||'<tr><td colspan="8" class="empty">Todavía no hay reportes. Prueba el botón «Reportar mejora» en cualquier pantalla.</td></tr>'}</tbody></table></div>
  <div class="tfoot2"><span>${L.length} de ${T.length} registros</span></div>`};
A.mjRev=t=>{const r=S.mej.find(x=>x.id==t.dataset.id);if(r){r.rev=!r.rev;mjStore()}};
A.mjDel=t=>{S._mjDel=+t.dataset.id;const r=S.mej.find(x=>x.id===S._mjDel);conf(`¿Borrar el reporte N° ${r.n}?`,`<p>${esc(r.txt)}</p>`,'mjDelDo','Sí, borrar')};
A.mjDelDo=()=>{const i=S.mej.findIndex(x=>x.id===S._mjDel);if(i>=0)S.mej.splice(i,1);mjStore();toast('Reporte borrado.')};
const mjCsvTxt=L=>{const q=v=>'"'+String(v??'').replace(/"/g,'""')+'"',H=['N°','Fecha','Hora','Quién','Pantalla / paso','Ventana','Sección','Qué pasó','Dificultad','Lo que contó','Usuario','Tamaño de pantalla','Estado'];
  return '﻿'+[H,...L.map(r=>[r.n,r.fecha.slice(0,10),r.fecha.slice(11,16),r.quien,r.donde,r.modal,r.sec,(MJT.find(x=>x[0]===r.tipo)||['',''])[1],r.dif?MJD[r.dif][1]:'',r.txt,r.rol,r.pantalla,r.rev?'Revisado':'Nuevo'])].map(row=>row.map(q).join(';')).join('\r\n')};
A.mjCsv=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([mjCsvTxt(mjFil())],{type:'text/csv;charset=utf-8'}));a.download='mejoras-maqueta-'+HOY+'.csv';document.body.appendChild(a);a.click();a.remove();toast('Excel descargado (se abre con Excel).')};
A.mjCopy=()=>{const txt=mjFil().map(mjTxt).join('\n\n');(navigator.clipboard?.writeText(txt)||Promise.reject()).then(()=>toast('Copiado: pégalo en un mensaje o correo.'),()=>toast('No se pudo copiar aquí: usa «Descargar Excel».'))};
