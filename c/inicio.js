/* Maqueta C · c/inicio.js — Inicio propio de la C, en recuadros que se leen de un vistazo:
   1) por pagar (solo el dueño): vencido, vence en 7 días, deuda total;
   2) pendientes: un recuadro por cosa, al tocarlo se abre su lista;
   3) mercadería que entró (referencial, con filtro de mes y categoría): costo, compras y promedio por compra (no suma unidades de productos distintos), 6 meses en Bs o en compras, lo que más entró y más costó.
   Va después de b/inicio.js (reemplaza V.inicio) y antes de b/app.js (SEED_X debe existir cuando arranca seed). */

/* ---------- datos de ejemplo desde julio (solo en la C), para que haya meses que comparar ---------- */
const SEED_X={desde:'2026-07-01',hist:({pv,L})=>{
  const C=o=>{S._ent=[];confirmarCompra(nuevaCf(o))};
  C({prov:pv(1),tc:'FACTURA',nc:'3980',fecha:'2026-07-18',alm:1,cond:'CONTADO',met:'EFECTIVO',lines:[L(1,40,22.8),L(3,150,1.5),L(10,60,1.8)]});
  C({prov:pv(2),tc:'FACTURA',nc:'97120',fecha:'2026-08-09',alm:1,cond:'CONTADO',met:'TRANSFERENCIA',lines:[L(5,2,205,'0'),L(6,5,80,'0'),L(4,8,66)]});
  C({prov:pv(4),tc:'NOTA_VENTA',nc:'1187',fecha:'2026-09-05',alm:1,cond:'CONTADO',met:'EFECTIVO',lines:[L(10,120,1.85),L(3,200,1.52)]});
  C({prov:pv(1),tc:'FACTURA',nc:'4102',fecha:'2026-09-22',alm:1,cond:'CONTADO',met:'EFECTIVO',lines:[L(2,25,45),L(1,50,23)]});
  C({prov:pv(1),tc:'FACTURA',nc:'4050',fecha:'2026-10-03',alm:2,cond:'CONTADO',met:'EFECTIVO',lines:[L(1,30,23),L(10,50,1.85)]});
  C({prov:pv(3),tc:'NOTA_VENTA',nc:'3150',fecha:'2026-10-14',alm:1,cond:'CONTADO',met:'TRANSFERENCIA',lines:[L(7,1,505),L(8,4,84)]});
  /* a crédito: una cuota ya vencida y otra que vence esta semana (fechas según el día de hoy) */
  C({prov:pv(2),tc:'FACTURA',nc:'98110',fecha:'2026-10-20',alm:1,cond:'CREDITO',met:'EFECTIVO',n:'2',fechas:[addD(HOY,-4),addD(HOY,3)],lines:[L(4,10,67),L(5,1,212,'0')]});
},fin:({pv,L})=>{ /* después de las compras de la B: otra de diciembre, para que el mes tenga varios productos */
  S._ent=[];confirmarCompra(nuevaCf({prov:pv(3),tc:'NOTA_VENTA',nc:'3398',fecha:'2026-12-04',alm:1,cond:'CONTADO',met:'EFECTIVO',lines:[L(4,6,68),L(8,2,86),L(6,2,82,'0'),L(2,15,46)]}));
}};

/* ---------- utilidades de meses ---------- */
const MESN=['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];
const mesL=k=>MESN[+k.slice(5,7)-1]+' '+k.slice(0,4), mesC=k=>MESN[+k.slice(5,7)-1].slice(0,3);
const mesAdd=(k,n)=>{const d=new Date(+k.slice(0,4),+k.slice(5,7)-1+n,1);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')};
const diasA=f=>Math.round((new Date(f+'T00:00')-new Date(HOY+'T00:00'))/864e5);

/* ---------- recuadros: todos iguales (etiqueta, número grande, una línea), para leerlos de un vistazo ---------- */
const AIC={down:'<path d="M12 3 2 20h20L12 3z"/><path d="M12 10v4"/><path d="M12 17h.01"/>',wait:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',m:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',ok:'<circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/>'};
const aIco=k=>`<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${AIC[k]}</svg>`;
const tl=o=>{const b=o.a?'button':'div';return `<${b} class="tl ${o.c||''}"${o.a?` type="button" ${o.a}`:''}><span class="k">${o.i?aIco(o.i):''}${o.k}</span><b class="v">${o.v}</b><span class="s">${o.s||'&nbsp;'}</span></${b}>`};
const sN=(n,w)=>n+' '+w+(n===1?'':(/[aeiou]$/.test(w)?'s':'es'));
A.cioTog=t=>{S.cio=S.cio===t.dataset.k?null:t.dataset.k};

/* ---------- 1) por pagar: solo el dueño ---------- */
/* demo: si lo vencido es de varios proveedores, decirlo (antes nombraba solo al primero) */
const nPv=Q=>new Set(Q.map(x=>x.c.prov)).size;
function porPagar(){
  if(S.rol!=='DUENO')return '';
  const CC=S.compras.filter(c=>c.estado==='VIGENTE'&&c.saldo>.001),Q=[];
  CC.forEach(c=>c.cuotas.filter(q=>q.estado==='PENDIENTE').forEach(q=>Q.push({c,q,d:diasA(q.fecha)})));
  Q.sort((a,b)=>a.d-b.d);
  const V1=Q.filter(x=>x.d<0),W1=Q.filter(x=>x.d>=0&&x.d<=7),sm=a=>a.reduce((s,x)=>s+x.q.saldo,0),deuda=CC.reduce((a,c)=>a+c.saldo,0),np=new Set(CC.map(c=>c.prov)).size,a='data-a="go" data-v="cxp"',v=V1[0],w=W1[0];
  return `<section class="igp" aria-label="Por pagar"><div class="gh"><h2>Por pagar</h2><span class="grow"></span><button class="lnk" ${a}>Ver cuentas por pagar</button></div><div class="tls">
  ${tl({a,c:V1.length?'down':'zero',i:V1.length?'down':'ok',k:'Vencido',v:V1.length?'Bs '+fm(sm(V1),0):'Bs 0',s:v?`${nPv(V1)>1?nPv(V1)+' proveedores · desde':esc(PV(v.c.prov)?.n)+' ·'} hace ${sN(-v.d,'día')}`:'nada vencido'})}
  ${tl({a,c:W1.length?'wait':'zero',i:'wait',k:'Vence en 7 días',v:W1.length?'Bs '+fm(sm(W1),0):'Bs 0',s:w?`${nPv(W1)>1?nPv(W1)+' proveedores · el 1.º':esc(PV(w.c.prov)?.n)+' ·'} ${w.d===0?'hoy':w.d===1?'mañana':'en '+w.d+' días'}`:'nada esta semana'})}
  ${tl({a,c:deuda>0?'':'zero',i:'m',k:'Debes en total',v:'Bs '+fm(deuda,0),s:deuda>0?'a '+sN(np,'proveedor'):'no debes nada'})}</div></section>`;
}

/* ---------- 2) pendientes: un recuadro por cosa; al tocarlo se abre su lista ---------- */
function pendientes(){
  const al=S.alm,dueno=S.rol==='DUENO',pend=S.cps.filter(x=>x.estado==='PENDIENTE'&&x.alm===al),bs=borradores(),D=S.drafts,FD=S.compras.filter(c=>c.estado==='VIGENTE'&&c.faltaDoc&&!c.nc),FF=sinFoto().filter(c=>c.alm==al);
  const bajo=S.prods.filter(p=>p.tipo==='PRODUCTO'&&p.activo&&PA(p.id,al)&&PA(p.id,al).stock<PA(p.id,al).min);
  const T=[D.length&&['sin','Registros sin terminar',D.length,'wait','quedaron a medias'],FD.length&&['doc','Falta N° de documento',FD.length,'wait','compras sin número'],FF.length&&['fot','Falta foto',FF.length,'wait','del documento'],
    ['baj','Bajadas de precio',pend.length,pend.length?'wait':'zero',pend.length?(dueno?'decide si bajar':'esperan al dueño'):'ninguna'],
    ['prep','Compras a medias',bs.length,bs.length?'info':'zero',bs.length?'no mueven stock':'ninguna'],
    ['min','Bajo el mínimo',bajo.length,bajo.length?'down':'zero',bajo.length?'hay que pedir':'todo bien']].filter(Boolean);
  const o=T.some(t=>t[0]===S.cio)?S.cio:null,li=(t,h,b)=>`<li><span><b>${t}</b><br><span class="hint">${h}</span></span><span class="acts">${b}</span></li>`;
  const P1={
    sin:()=>D.map(f=>li(esc(f.n.trim()||'Producto sin nombre'),`quedó en el paso ${f.step||1} de 4`,`<button class="btn sm pri" data-a="regCont" data-id="${f._did}">Continuar</button><button class="btn sm" data-a="regDel" data-id="${f._did}">Descartar</button>`)),
    doc:()=>FD.map(c=>li(`${c.num} · ${esc(PV(c.prov)?.n)}`,`${TC[c.tc]} sin número · ${fd(c.fecha)} · Bs ${fm(c.total)}`,`<button class="btn sm pri" data-a="docOpen" data-id="${c.id}">Completar</button>`)),
    fot:()=>FF.map(c=>li(`${c.num} · ${esc(PV(c.prov)?.n)}`,`${esc(docTxt(c))} · ${fd(c.fecha)} · Bs ${fm(c.total)}`,`<label class="btn sm pri cx-fbtn"><input type="file" accept="image/*" capture="environment" data-foto="compras.${S.compras.indexOf(c)}.foto">📷 Tomar foto</label><button class="btn sm" data-a="go" data-v="compraVer" data-cid="${c.id}">Ver compra</button>`)),
    baj:()=>pend.map(x=>li(esc(P(x.pid).n),`${fm(x.pA)} → ${fm(x.pS)} · por ${esc(x.doc)}`,dueno?`<button class="btn sm pri" data-a="dec" data-id="${x.id}" data-ok="1">Bajar</button><button class="btn sm" data-a="dec" data-id="${x.id}">Mantener</button>`:'<span class="ch wait">Solo el dueño</span>')),
    prep:()=>bs.map(c=>li(esc(PV(c.prov)?.n||'Sin proveedor'),`${TC[c.tc]}${c.nc?' '+esc(c.nc):''} · ${sN(c.lines.length,'producto')} · Bs ${fm(cc(c).total)}`,`<button class="btn sm" data-a="go" data-v="compra" data-cid="${c.id}">Continuar</button>`)),
    min:()=>bajo.map(p=>li(esc(p.n),`hay ${stockTxt(p)} · mínimo ${fq(PA(p.id,al).min)}`,`<button class="btn sm" data-a="addq" data-id="${p.id}">Pedir en una compra</button>`))};
  const pan=o?`<div class="pan"><ul class="lst">${P1[o]().join('')||'<li class="hint">Nada pendiente.</li>'}</ul></div>`:'';
  return `<section class="igp" aria-label="Pendientes"><div class="gh"><h2>Pendientes</h2><span class="hint">${esc(almN(al))}</span></div><div class="tls">
  ${T.map(([k,l,n,c,s])=>tl({a:`data-a="cioTog" data-k="${k}" aria-expanded="${o===k}"`,c:c+(o===k?' open':''),k:l,v:n,s:s+(n?' ▾':'')})).join('')}</div>${pan}</section>`;
}

/* ---------- 3) mercadería que entró: compras vigentes e inventario inicial, en unidad base y Bs ---------- */
function entradasC(alm,cat){
  const R=[],ok=pid=>!cat||String(P(pid)?.categ)===String(cat);
  S.compras.filter(c=>!esSaldoAnt(c)&&c.estado==='VIGENTE'&&c.alm==alm).forEach(c=>c.lines.forEach(l=>{if(ok(l.pid))R.push({pid:l.pid,f:c.fecha,q:l.qb,bs:l.qb*l.neto,doc:c.num,cid:c.id})}));
  S.movs.filter(m=>m.tipo==='INV_INICIAL'&&m.alm==alm).forEach(m=>{if(ok(m.pid))R.push({pid:m.pid,f:m.fecha,q:m.q,bs:m.q*m.costo,doc:m.doc})});
  return R;
}
const resMes=(R,k)=>{const X=R.filter(r=>r.f.slice(0,7)===k);return{X,q:X.reduce((a,r)=>a+r.q,0),bs:X.reduce((a,r)=>a+r.bs,0),np:new Set(X.map(r=>r.pid)).size,nc:new Set(X.filter(r=>r.cid).map(r=>r.doc)).size}};
function indicadores(){
  const g=S.ci||(S.ci={mes:HOY.slice(0,7),cat:'',ver:'BS'}),Q=g.ver==='N',R=entradasC(S.alm,g.cat);
  const hm=HOY.slice(0,7),fin=g.mes<mesAdd(hm,-5)?g.mes:hm,meses=Array.from({length:6},(_,i)=>mesAdd(fin,i-5)),res=meses.map(k=>resMes(R,k)),pk=mesAdd(g.mes,-1),cur=resMes(R,g.mes),prev=resMes(R,pk);
  const dl=(a,b)=>b<=0?(a>0?'▲ '+mesC(pk)+' no hubo':'igual que '+mesC(pk)):Math.round(a)===Math.round(b)?'igual que '+mesC(pk):`${a>b?'▲':'▼'} ${fq(Math.round(Math.abs(a/b-1)*100))} % vs ${mesC(pk)}`;
  const by={};cur.X.forEach(r=>{const b=by[r.pid]||(by[r.pid]={pid:r.pid,q:0,bs:0,docs:new Set(),f:''});b.q+=r.q;b.bs+=r.bs;b.docs.add(r.doc);if(r.f>b.f)b.f=r.f});
  const L=Object.values(by),qU=b=>fq(b.q)+' '+esc(uab(P(b.pid)?.uni)),bsU=b=>'Bs '+fm(b.bs,0);
  /* columnas de 6 meses */
  const val=r=>Q?r.nc:r.bs,mx=Math.max(...res.map(val))||1;
  const chart=`<div class="tl tch"><span class="k">Últimos 6 meses${seg('setv','ci.ver',[['BS','Bs'],['N','Compras']],g.ver)}</span><div class="m6" role="group" aria-label="${Q?'Compras':'Costo'} por mes; toca un mes para verlo">${meses.map((k,i)=>{const r=res[i],v=val(r),on=k===g.mes;
    return `<button type="button" class="mcol${on?' on':''}" data-a="ciMes" data-k="${k}" aria-pressed="${on}" data-tv="${Q?sN(r.nc,'compra'):'Bs '+fm(r.bs)}" data-tl="${mesL(k)} · ${sN(r.nc,'compra')}" aria-label="${mesL(k)}: ${Q?sN(r.nc,'compra'):'Bs '+fm(r.bs,0)}"><span class="pl"><span class="bar" style="height:${v>0?Math.max(3,v/mx*100):0}%"></span></span><span class="ml">${mesC(k)}</span></button>`}).join('')}</div></div>`;
  const top=(k,f,fmt)=>{const T=[...L].sort((a,b)=>f(b)-f(a)).slice(0,3),m=T.length?f(T[0]):1;
    return `<div class="tl ttop"><span class="k">${k}</span>${T.length?`<ol class="rk3">${T.map(b=>`<li tabindex="0" data-tv="${fmt(b)}" data-tl="${esc(P(b.pid)?.n)}"><span class="n">${esc(P(b.pid)?.n)}</span><b>${fmt(b)}</b><i style="width:${Math.max(3,f(b)/m*100)}%"></i></li>`).join('')}</ol>`:'<span class="s">nada este mes</span>'}</div>`};
  const open=S.cio==='lista';
  const lista=open?`<div class="pan sp6">${L.length?`<div class="scroll cil"><table class="tbl stack"><thead><tr><th>Producto</th><th class="r">Cantidad</th><th class="r">Costo Bs</th><th>Documento</th><th>Fecha</th></tr></thead><tbody>${[...L].sort((a,b)=>a.f<b.f?1:a.f>b.f?-1:0).map(b=>`<tr class="click" data-a="go" data-v="prod" data-id="${b.pid}"><td><b>${esc(P(b.pid)?.n)}</b></td><td class="r">${qU(b)}</td><td class="r">${fm(b.bs)}</td><td>${[...b.docs].join(', ')}</td><td>${fd(b.f)}</td></tr>`).join('')}</tbody></table></div>`:`<p class="hint">No entró nada en ${mesL(g.mes)}.</p>`}</div>`:'';
  return `<section class="igp" aria-label="Mercadería que entró"><div class="gh"><h2>Mercadería que entró</h2><select data-b="ci.mes" aria-label="Mes">${opts(Array.from({length:12},(_,i)=>mesAdd(HOY.slice(0,7),-i)).map(k=>[k,mesL(k)]),g.mes)}</select><select data-b="ci.cat" aria-label="Categoría">${opts(S.categs.filter(c=>c.activo).map(c=>[c.id,c.n]),g.cat,'Todas las categorías')}</select><span class="hint">${esc(almN(S.alm))} · referencial</span></div>
  <div class="tgm">${tl({k:'Costo',v:'Bs '+fm(cur.bs,0),s:dl(cur.bs,prev.bs)})}${tl({k:'Promedio por compra',v:'Bs '+fm(cur.nc?cur.bs/cur.nc:0,0),s:dl(cur.nc?cur.bs/cur.nc:0,prev.nc?prev.bs/prev.nc:0)})}${tl({k:'Compras',v:cur.nc,s:dl(cur.nc,prev.nc)})}${tl({a:`data-a="cioTog" data-k="lista" aria-expanded="${open}"`,c:'tlis'+(open?' open':''),k:'Productos que entraron',v:L.length,s:L.length?(open?'ocultar lista ▴':'ver cuáles ▾'):'ninguno'})}${chart}
  ${lista}${top('Lo que más entró',b=>b.q,qU)}${top('Lo que más costó',b=>b.bs,bsU)}</div></section>`;
}
A.ciMes=t=>{S.ci.mes=t.dataset.k};

/* ---------- pantalla Inicio de la C ---------- */
V.inicio=()=>S.rol==='VENDEDOR'?cotInicio():`<div class="ph"><div><h1>Productos y compras</h1><p class="sub">${esc(almN(S.alm))} · ${ROL[S.rol]} · ${fd(HOY)}</p></div><div class="acts"><button class="btn pri" data-a="nuevaCompra">Registrar compra</button><button class="btn" data-a="nuevoProd">Registrar producto</button></div></div>
  ${S.guiaOff?'':`<div class="guide"><p>¿Primera vez aquí? La guía te dice dónde está cada cosa. Quien ya conoce el sistema entra directo por el menú.</p><button class="btn sm pri" data-a="guia">Abrir la guía</button><button class="btn sm" data-a="guiaOff">No mostrar más</button></div>`}
  ${vInicio()}
  ${vDueno()?cotInicio():''}
  ${porCobrar()}
  <div class="igrid">${porPagar()}${pendientes()}</div>
  ${indicadores()}`;

/* ---------- globo con el valor al pasar el mouse o con el teclado (barras por mes y ranking) ---------- */
{const tip=document.createElement('div');tip.id='ctip';tip.setAttribute('role','tooltip');document.body.appendChild(tip);
  const show=el=>{tip.replaceChildren();const b=document.createElement('b');b.textContent=el.dataset.tv;const s=document.createElement('span');s.textContent=el.dataset.tl;tip.append(b,s);
    tip.style.display='block';const r=el.getBoundingClientRect(),w=tip.offsetWidth;tip.style.left=Math.max(8,Math.min(innerWidth-w-8,r.left+r.width/2-w/2))+'px';tip.style.top=Math.max(8,r.top-tip.offsetHeight-8)+'px'};
  const hide=()=>{tip.style.display='none'};
  document.addEventListener('pointerover',e=>{const el=e.target.closest?.('[data-tv]');el?show(el):hide()});
  document.addEventListener('focusin',e=>{const el=e.target.closest?.('[data-tv]');el?show(el):hide()});
  document.addEventListener('scroll',hide,true);
}
