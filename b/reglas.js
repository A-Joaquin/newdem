/* Maqueta B · reglas.js — reglas del modelo: costo promedio, entradas, compras, precios.
   Se carga en orden desde b-combinada.html; todos los archivos comparten el ámbito global. */
/* ---------- reglas del modelo ---------- */
const P=id=>S.prods.find(p=>p.id==id);
const pvCredito=p=>p.limite===0?'solo al contado':p.dias+' días · '+(p.limite==null?'sin límite':'límite Bs '+fm(p.limite,0));
const pvExcede=(p,deuda)=>p.limite!=null&&deuda>p.limite+.001;
const PV=id=>S.provs.find(p=>p.id==id);
const K=(pid,alm)=>pid+'-'+alm;
const PA=(pid,alm=S.alm)=>S.pa[K(pid,alm)];
const almN=id=>S.alms.find(a=>a.id==id)?.n||'—';
const nmOf=(arr,id)=>arr.find(x=>x.id==id)?.n||'—';
const uab=id=>S.unis.find(u=>u.id==id)?.ab||'u';
const ANON=()=>S.provs.find(p=>p.anon);
const actOpts=(k,sel,ph)=>opts(S[k].filter(x=>x.activo||String(x.id)===String(sel)).map(x=>[x.id,x.n]),sel,ph);
const provsDe=pid=>{const s=new Set();S.compras.forEach(c=>{if(c.estado==='VIGENTE'&&c.lines.some(l=>l.pid===pid))s.add(+c.prov)});S.movs.forEach(m=>{if(m.pid===pid&&m.tipo==='INV_INICIAL'&&m.prov)s.add(+m.prov)});return[...s].map(PV).filter(Boolean)};
const prodsAnon=()=>S.prods.filter(p=>S.movs.some(m=>m.pid===p.id&&m.tipo==='INV_INICIAL'&&PV(m.prov)?.anon));
const lineRec=x=>({pid:x.p.id,pres:x.l.pres,q:x.q,fac:x.fac,qb:x.qb,costo:x.co,desc:num(x.l.desc),dm:x.l.dm||'BS',dpu:x.dpu,dl:x.dl,sub:x.sub,neto:x.neto,lote:x.l.lote,venc:x.l.venc});
const dirtyFor=p=>{if(p.startsWith('of.')&&S.of)S.of.dirty=true;if(p.startsWith('cf.')&&S.cf)S.cf.dirty=true;if(p.startsWith('pf.')&&S.pf)S.pf.dirty=true;if(p.startsWith('lg.')&&S.lg)S.lg.dirty=true};
/* llegadas: cada una se registra como una compra (o como existencia de origen desconocido) */
const newLleg=(o={})=>({prov:'',q:'',costo:'',desc:'',dm:'BS',pres:'-1',lote:'',venc:'',tc:'FACTURA',nc:'',fecha:HOY,cond:'CONTADO',met:'EFECTIVO',anticipo:'',n:'1',fechas:[],okLim:false,gastos:[],adj:false,sinDoc:false,mg:'',...o});
const llCalc=(L,pres)=>L.map((l,i)=>{const pr=+l.pres>=0&&pres[+l.pres]?pres[+l.pres]:null,fac=pr?num(pr.factor):1,q=num(l.q),co=num(l.costo),dv=num(l.desc),dpu=l.dm==='PCT'?co*dv/100:dv,cn=co-dpu,qb=q*fac,imp=r2(q*cn),anon=!!PV(l.prov)?.anon,g=anon?0:r2((l.gastos||[]).reduce((a,x)=>a+num(x.monto),0));return{i,l,pr,fac,q,co,dpu,cn,qb,imp,g,cu:qb>0&&cn>0?(imp+g)/qb:0,anon}});
const llSum=X=>{const V=X.filter(x=>x.qb>0&&x.cu>0),qb=V.reduce((a,x)=>a+x.qb,0),v=V.reduce((a,x)=>a+x.qb*x.cu,0);return{X,V,qb,v,imp:r2(X.reduce((a,x)=>a+x.imp,0)),prom:qb>0?v/qb:0,alto:V.length?Math.max(...V.map(x=>x.cu)):0,ult:V.length?V[V.length-1].cu:0,ok:V.length>0}};
const llErr=(x,lote)=>({prov:!x.l.prov,q:!(x.q>0),costo:!(x.co>0),desc:x.dpu>0&&x.dpu>=x.co-1e-9,lote:!!lote&&(!x.l.lote||!x.l.venc)});
const llErrList=(X,lote)=>X.flatMap(x=>{const e=llErr(x,lote),f=[e.prov&&'proveedor',e.q&&'cantidad',e.costo&&'costo',e.desc&&'el descuento es igual o mayor al costo',e.lote&&'lote y vencimiento'].filter(Boolean);return f.length?['Llegada '+(x.i+1)+': '+f.join(', ')]:[]});
const presDe=f=>f.pres.filter(x=>x.n.trim()&&num(x.factor)>1).map(x=>({n:x.n.trim(),factor:num(x.factor)}));
const precioDe=(f,lc)=>{if(!lc.ok)return 0;if(f.pref==='OTRO')return r2(num(f.pv));const ref={ALTO:lc.alto,ULT:lc.ult}[f.pref]||lc.prom;return r50(ref*(1+num(f.margen)/100))};
const lev=(a,b)=>{const d=Array.from({length:a.length+1},(_,i)=>[i]);for(let j=1;j<=b.length;j++)d[0][j]=j;for(let i=1;i<=a.length;i++)for(let j=1;j<=b.length;j++)d[i][j]=Math.min(d[i-1][j]+1,d[i][j-1]+1,d[i-1][j-1]+(a[i-1]===b[j-1]?0:1));return d[a.length][b.length]};
const parecidos=(k,n,skip)=>{const a=norm(n);if(a.length<2)return[];return S[k].filter(x=>{if(x.id===skip)return false;const b=norm(x.n),m=Math.min(a.length,b.length);return b===a||(m>=2&&(b.startsWith(a)||a.startsWith(b)))||(m>=4&&lev(a,b)<=2)})};
function crearProducto(d){const p={id:++S.seq.id,cod:++S.seq.cod,n:d.n,tipo:d.tipo||'PRODUCTO',cat:+d.cat||null,marca:+d.marca||null,uni:+d.uni||2,lote:!!d.lote,categ:+d.categ||1,img:d.img||'',desc:d.desc||'',activo:d.activo!==false,pres:d.pres||[],comp:d.comp||[],margen:d.margen??30,min:d.min||0,max:d.max||0};S.prods.push(p);return p}
function ensurePA(p,alm){return S.pa[K(p.id,alm)]||(S.pa[K(p.id,alm)]={stock:0,prom:0,ult:0,ref:0,margen:p.margen,precio:0,min:p.min||0,max:p.max||0,ubic:''})}
function entrada(p,alm,q,costo,info){
  const pa=ensurePA(p,alm),t=pa.stock+q;(S._ent||(S._ent=[])).push({pid:p.id,alm,q0:pa.stock,c0:pa.prom,q,c:costo,doc:info.doc,prov:info.prov});
  pa.prom=pa.stock>0?(pa.stock*pa.prom+q*costo)/t:costo;pa.stock=t;pa.ult=info.cdoc??costo;
  S.movs.push({id:++S.seq.mov,fecha:info.fecha,pid:p.id,alm,tipo:info.tipo,doc:info.doc,q,costo,saldo:t,prom:pa.prom,prov:info.prov});
  if(p.lote&&info.lote)S.lotes.push({pid:p.id,alm,num:info.lote,venc:info.venc||'',cant:q,disp:q,doc:info.doc,fecha:info.fecha});
}
function salida(p,alm,q,costo,info){
  const pa=ensurePA(p,alm),t=r4(pa.stock-q);
  if(t>0)pa.prom=Math.max(0,(pa.stock*pa.prom-q*costo)/t);pa.stock=t;
  S.movs.push({id:++S.seq.mov,fecha:info.fecha,pid:p.id,alm,tipo:info.tipo,doc:info.doc,q:-q,costo,saldo:t,prom:pa.prom});
  if(p.lote&&info.lote){const l=S.lotes.find(x=>x.pid===p.id&&x.alm===alm&&x.doc===info.docOrig&&x.num===info.lote);if(l)l.disp=Math.max(0,r4(l.disp-q))}
}
function evaluar(p,alm,origen,doc,fecha){
  const pa=ensurePA(p,alm),lt=lotesDe(p,alm),sug=lt?lt.sug:r50(pa.prom*(1+pa.margen/100));
  if(!(sug>0)||Math.abs(sug-pa.precio)<.001)return null;
  S.cps.forEach(x=>{if(x.pid===p.id&&x.alm===alm&&x.estado==='PENDIENTE')x.estado='REEMPLAZADO'});
  const c={id:++S.seq.id,fecha,pid:p.id,alm,pA:pa.precio,pS:sug,origen,doc,estado:'APLICADO',prom:pa.prom,lotes:lt?.L};
  if(sug<pa.precio)c.estado='PENDIENTE';else pa.precio=sug;
  S.cps.push(c);return c;
}
function precioManual(p,alm,precio,margen){
  const pa=ensurePA(p,alm);
  S.cps.forEach(x=>{if(x.pid===p.id&&x.alm===alm&&x.estado==='PENDIENTE')x.estado='REEMPLAZADO'});
  if(Math.abs(precio-pa.precio)>=.001)S.cps.push({id:++S.seq.id,fecha:HOY,pid:p.id,alm,pA:pa.precio,pS:precio,origen:'MANUAL',doc:ROL[S.rol],estado:'APLICADO',prom:pa.prom});
  pa.precio=precio;pa.margen=margen;
}
/* precio al entrar un lote: el dueño elige recomendado (promedio ponderado), mantener u otro; el almacenero no decide */
function decidir(b,alm,origen,doc,fecha){
  if(S.rol!=='DUENO')return evaluar(b.p,alm,origen,doc,fecha);
  const pa=ensurePA(b.p,alm),d=b.dec||{m:'REC'},lt=lotesDe(b.p,alm,d),sug=lt?lt.sug:r50(pa.prom*(1+pa.margen/100));
  if(lt&&d.m==='REC'&&d.mN?.some(v=>v!==''&&v!=null))pa.margen=lt.L[lt.L.length-1].m;
  const fin=d.m==='MANT'&&pa.precio?pa.precio:d.m==='OTRO'&&num(d.v)>0?r2(num(d.v)):sug;
  if(!(fin>0))return null;
  S.cps.forEach(x=>{if(x.pid===b.p.id&&x.alm===alm&&x.estado==='PENDIENTE')x.estado='REEMPLAZADO'});
  if(Math.abs(fin-pa.precio)<.001){if(Math.abs(sug-pa.precio)<.001)return null;const c={id:++S.seq.id,fecha,pid:b.p.id,alm,pA:pa.precio,pS:sug,origen,doc,estado:'MANTENIDO',prom:pa.prom,lotes:lt?.L};S.cps.push(c);return c}
  const c={id:++S.seq.id,fecha,pid:b.p.id,alm,pA:pa.precio,pS:fin,origen,doc,estado:'APLICADO',prom:pa.prom,lotes:lt?.L};pa.precio=fin;S.cps.push(c);return c;
}
const comboArma=(p,alm,disponible=(pid,a)=>PA(pid,a)?.stock||0)=>p.comp.length?Math.min(...p.comp.map(c=>Math.floor(disponible(c.pid,alm)/Math.max(num(c.q),1e-9)))):0;
const comboCosto=(comp,alm)=>comp.reduce((a,c)=>a+(PA(c.pid,alm)?.prom||0)*num(c.q),0);
const costoOf=(p,alm=S.alm)=>p.tipo==='KIT'?comboCosto(p.comp,alm):(PA(p.id,alm)?.prom||PA(p.id,alm)?.ref||0);
const margenReal=(p,alm=S.alm)=>{const pa=PA(p.id,alm),c=costoOf(p,alm);return pa&&c>0&&pa.precio>0?r2((pa.precio/c-1)*100):(pa?.margen??p.margen)};
const cpTxt=x=>x.estado==='MANTENIDO'?`<b>${fm(x.pA)}</b> <span class="hint">recomendado ${fm(x.pS)}</span>`:`${x.pA?fm(x.pA)+' → ':''}<b>${fm(x.pS)}</b>`;
const pendOf=(pid,alm)=>S.cps.find(x=>x.pid===pid&&x.alm===alm&&x.estado==='PENDIENTE');
const deudaProv=(pid,skip)=>S.compras.filter(c=>c.estado==='VIGENTE'&&c.prov==pid&&c.id!==skip).reduce((a,c)=>a+c.saldo,0);
const uniLine=(p,pres)=>+pres>=0&&p.pres[+pres]?p.pres[+pres]:null;
function paBase(pid,alm,c){
  const p=P(pid),pa=PA(pid,alm)||{stock:0,prom:0,margen:p.margen,precio:0,ult:0},o=c.edit&&S.compras.find(x=>x.id===c.edit);
  if(!o||o.alm!=alm)return pa;
  let q=0,v=0;o.lines.forEach(l=>{if(l.pid===pid){q+=l.qb;v+=l.qb*l.neto}});
  const ult=(o.ultAnt||{})[pid]??pa.ult;if(!q)return{...pa,ult};
  const s=r4(pa.stock-q);
  return{...pa,stock:Math.max(0,s),prom:s>0?Math.max(0,(pa.stock*pa.prom-v)/s):0,ult};
}
const finDe=b=>{if(b.dir==='igual')return b.pA;if(S.rol!=='DUENO')return b.dir==='baja'?b.pA:b.sug;if(b.dec.m==='MANT'&&b.pA)return b.pA;if(b.dec.m==='OTRO')return r2(num(b.dec.v));return b.sug};
const recExp=(b,u)=>b.stock>0?`Hay ${fq(b.stock)} ${u} a costo ${fm(b.promAnt)} y entran ${fq(b.qb)} ${u} a ${fm(b.cn)}. Costo promedio ponderado: <b>${fm(b.prom)}</b>; con margen ${fq(b.margen)} % da ${fm(b.prom*(1+b.margen/100))} → redondeado <b>${fm(b.sug)}</b>.`:`No hay stock: cuenta solo el costo de lo que entra, ${fm(b.cn)}; con margen ${fq(b.margen)} % → <b>${fm(b.sug)}</b>.`;
function cc(c){
  const L=c.lines.map((l,i)=>{const p=P(l.pid),pr=uniLine(p,l.pres),fac=pr?pr.factor:1,q=num(l.q),co=num(l.costo),dv=num(l.desc),dpu=l.dm==='PCT'?co*dv/100:dv,cn=co-dpu,qb=q*fac,sub=r2(q*cn),dl=r2(q*dpu);return{i,l,p,pr,fac,q,co,dpu,cn,qb,sub,dl,cu:fac?co/fac:0}});
  const sub=r2(L.reduce((a,x)=>a+x.sub,0)),dP=r2(L.reduce((a,x)=>a+x.dl,0)),desc=r2(c.dm==='PCT'?sub*num(c.desc)/100:num(c.desc)),total=r2(sub-desc),G=r2(c.gastos.reduce((a,g)=>a+num(g.monto),0)),g=sub>0?total/sub:1;
  L.forEach(x=>{const share=sub>0?x.sub/sub:0;x.neto=x.qb>0?(x.sub*g+G*share)/x.qb:0});
  const by={};
  L.forEach(x=>{const b=by[x.p.id]||(by[x.p.id]={p:x.p,qb:0,v:0,first:x.i});b.qb+=x.qb;b.v+=x.qb*x.neto});
  const pdec=c.pdec||{};
  Object.values(by).forEach(b=>{const pa=paBase(b.p.id,c.alm,c),t=pa.stock+b.qb;b.stock=pa.stock;b.promAnt=pa.prom;b.cn=b.qb>0?b.v/b.qb:0;b.margen=pa.margen??b.p.margen;b.prom=t>0?(pa.stock*pa.prom+b.v)/t:0;b.sug=r50(b.prom*(1+b.margen/100));b.pA=pa.precio;b.dir=!pa.precio?'nuevo':Math.abs(b.sug-pa.precio)<.001?'igual':b.sug>pa.precio?'sube':'baja';b.dec=pdec[b.p.id]||{m:'REC',v:''};b.fin=finDe(b)});
  const ed=c.edit&&S.compras.find(x=>x.id===c.edit),cred=c.cond==='CREDITO',ant=ed?(cred?ed.pagado:total):cred?Math.min(num(c.anticipo),total):total,saldo=r2(total-ant),n=Math.max(1,Math.min(6,parseInt(c.n)||1)),dias=PV(c.prov)?.dias||30,base=Math.floor(saldo/n*100)/100;
  const cuotas=!ed&&cred&&saldo>0?Array.from({length:n},(_,i)=>({n:i+1,fecha:c.fechas[i]||addD(c.fecha,Math.round(dias*(i+1)/n)),monto:i<n-1?base:r2(saldo-base*(n-1))})):[];
  return{L,sub,dP,desc,total,G,by,ant:r2(ant),saldo,cuotas,cred,ed};
}
function revision(c,k){
  const out=[],pv=PV(c.prov),cred=c.cond==='CREDITO',self=c.edit||c.id,ed=k.ed;
  out.push(pv?{s:'ok',t:'Proveedor: '+pv.n}:{s:'no',t:'Elige el proveedor'});
  if(c.tc!=='OTRO'){if(!c.nc.trim())out.push({s:'no',t:'Falta el N° del documento'});else{const d=S.compras.find(x=>x.id!==self&&x.estado!=='ANULADA'&&x.prov==c.prov&&x.tc===c.tc&&norm(x.nc)===norm(c.nc));out.push(d?{s:'no',t:`${TC[c.tc]} ${c.nc} ya está en ${d.estado==='VIGENTE'?'la compra '+d.num:'una compra en preparación'}`}:{s:'ok',t:'El documento no está repetido'})}}
  if(!k.L.length)out.push({s:'no',t:'Agrega al menos un producto'});
  else{
    const vac=k.L.filter(x=>x.q<=0||x.co<=0);out.push(vac.length?{s:'no',t:`${vac.length===1?'Una fila':vac.length+' filas'} sin cantidad o costo`}:{s:'ok',t:k.L.length+(k.L.length===1?' producto con cantidad y costo':' productos con cantidad y costo')});
    k.L.filter(x=>x.p.lote&&(!x.l.lote||!x.l.venc)).forEach(x=>out.push({s:'no',t:'Falta lote o vencimiento: '+x.p.n}));
    k.L.filter(x=>esRaro(x,c.alm,c)&&!x.l.okRaro).forEach(x=>out.push({s:'no',t:'Costo raro sin confirmar: '+x.p.n}));
    k.L.filter(x=>x.dpu>0&&x.dpu>=x.co-1e-9).forEach(x=>out.push({s:'no',t:'El descuento por pieza es igual o mayor al costo: '+x.p.n}));
    if(k.desc>0&&k.desc>=k.sub-1e-9)out.push({s:'no',t:'El descuento sobre el total no puede ser igual o mayor que la suma de importes'});
  }
  if(c.totalDoc!==''&&c.totalDoc!=null){const d=num(c.totalDoc);out.push(Math.abs(d-k.total)<=.05?{s:'ok',t:'Cuadra con el total del documento'}:{s:'no',t:`No cuadra: el documento dice ${fm(d)} y la planilla suma ${fm(k.total)}`})}
  if(cred&&pv){const deuda=deudaProv(pv.id,self)+k.saldo;if(!ed&&num(c.anticipo)>k.total)out.push({s:'no',t:'El anticipo pasa el total'});
    if(pvExcede(pv,deuda))out.push(c.okLim&&S.rol==='DUENO'?{s:'wa',t:`Pasa el límite de crédito (${fm(pv.limite)}): autorizado por el dueño`}:{s:'no',t:pv.limite?`Pasa el límite de crédito: quedaría debiendo ${fm(deuda)} de ${fm(pv.limite)}`:'Este proveedor no tiene crédito (límite 0)',lim:1});
    else if(pv.limite!=null)out.push({s:'ok',t:`Dentro del límite de crédito (${fm(deuda)} de ${fm(pv.limite)})`})}
  if(S.rol==='DUENO')Object.values(k.by).forEach(b=>{if(!b.qb||b.dir==='igual')return;if(b.dec.m==='OTRO'&&!(b.fin>0))out.push({s:'no',t:'Escribe el otro precio de '+b.p.n});else if(b.fin>0&&b.fin<b.prom-.001)out.push({s:'wa',t:`${b.p.n}: el precio (${fm(b.fin)}) queda por debajo del costo (${fm(b.prom)})`})});
  if(ed){
    if((c.motivo||'').trim().length<5)out.push({s:'no',t:'Escribe el motivo de la corrección'});
    if(!cambios(ed,c,k).length)out.push({s:'no',t:'Todavía no cambiaste nada'});
    stockCorr(ed,k).forEach(x=>out.push({s:'no',t:`${x.p.n}: no alcanza el stock; la cantidad no puede ser menor a ${fq(x.min)} ${uab(x.p.uni)}`}));
    if(cred&&k.total<ed.pagado-.001)out.push({s:'no',t:`Ya se pagaron ${fm(ed.pagado)}: el total no puede quedar por debajo. Anula un pago desde la compra.`});
    else out.push({s:'ok',t:`Se conservan el número ${ed.num} y sus pagos`});
  }
  return out;
}
const esRaro=(x,alm,c)=>{const u=c?paBase(x.p.id,alm,c).ult:PA(x.p.id,alm)?.ult;return u>0&&x.cu>0&&Math.abs(x.cu-u)/u>.3};
function confirmarCompra(c,o={}){
  const k=cc(c),old=c.id&&S.compras.find(x=>x.id===c.id),rec=old||{id:++S.seq.id};
  if(!old)S.compras.push(rec);
  for(const key of Object.keys(rec))if(key!=='id')delete rec[key];
  Object.assign(rec,{num:'C-'+pad(++S.seq.c),estado:'VIGENTE',prov:+c.prov,tc:c.tc,nc:c.nc,fecha:c.fecha,alm:+c.alm,obs:c.obs,cond:c.cond,met:c.met,por:ROL[S.rol],
    lines:k.L.map(lineRec),
    gastos:c.gastos.filter(g=>num(g.monto)>0).map(g=>({tipo:g.tipo,d:g.d,monto:num(g.monto)})),sub:k.sub,dP:k.dP,desc:k.desc,dm:c.dm||'BS',dv:num(c.desc),total:k.total,G:k.G,anticipo:k.cred?k.ant:0,pagado:0,saldo:k.total,
    cuotas:k.cuotas.map(q=>({...q,saldo:q.monto,estado:'PENDIENTE'})),cps:[],src:clone({...c,id:null,dirty:false,q:''})});
  rec.ultAnt=Object.fromEntries(Object.keys(k.by).map(pid=>[pid,PA(+pid,rec.alm)?.ult||0]));
  rec.lines.forEach(l=>entrada(P(l.pid),rec.alm,l.qb,l.neto,{fecha:rec.fecha,tipo:'COMPRA',doc:rec.num,lote:l.lote,venc:l.venc,cdoc:l.costo/l.fac,prov:rec.prov}));
  if(!o.sinPrecio)Object.values(k.by).forEach(b=>{const r=decidir(b,rec.alm,'COMPRA',rec.num,rec.fecha);if(r)rec.cps.push(r.id)});
  if(rec.cond==='CONTADO')pagar(rec,rec.total,rec.met,null,rec.fecha,'Pago al contado');
  else if(rec.anticipo>0)pagar(rec,rec.anticipo,rec.met,null,rec.fecha,'Anticipo');
  return rec;
}
/* corregir: revierte lo que entró, lo registra de nuevo con los datos corregidos y conserva número y pagos */
function cambios(o,c,k){
  const out=[],agg=L=>{const m={};L.forEach(x=>{const a=m[x.pid]||(m[x.pid]={qb:0,v:0,lt:[]});a.qb+=x.qb;a.v+=x.qb*x.cu;if(x.lote||x.venc)a.lt.push(x.lote+'/'+x.venc)});return m};
  const X=agg(o.lines.map(l=>({pid:l.pid,qb:l.qb,cu:l.costo/l.fac,lote:l.lote,venc:l.venc}))),Y=agg(k.L.map(x=>({pid:x.p.id,qb:x.qb,cu:x.cu,lote:x.l.lote,venc:x.l.venc})));
  if(o.tc!==c.tc||norm(o.nc)!==norm(c.nc))out.push(`Documento: ${TC[o.tc]} ${o.nc} → ${TC[c.tc]} ${c.nc}`);
  if(o.fecha!==c.fecha)out.push(`Fecha: ${fd(o.fecha)} → ${fd(c.fecha)}`);
  [...new Set([...Object.keys(X),...Object.keys(Y)])].forEach(pid=>{const a=X[pid],b=Y[pid],p=P(+pid),u=uab(p.uni);
    if(!a)out.push(`Se agregó ${p.n}: ${fq(b.qb)} ${u}`);else if(!b)out.push(`Se quitó ${p.n} (${fq(a.qb)} ${u})`);
    else{if(Math.abs(a.qb-b.qb)>1e-9)out.push(`${p.n}: ${fq(a.qb)} → ${fq(b.qb)} ${u}`);const ca=a.qb?a.v/a.qb:0,cb=b.qb?b.v/b.qb:0;if(Math.abs(ca-cb)>1e-4)out.push(`${p.n}: costo ${fm(ca,4)} → ${fm(cb,4)} por ${u}`);if(a.lt.join()!==b.lt.join())out.push(`${p.n}: lote o vencimiento`)}});
  if(Math.abs(o.G-k.G)>.001)out.push(`Gastos: ${fm(o.G)} → ${fm(k.G)}`);
  if(Math.abs(o.desc-k.desc)>.001)out.push(`Descuento: ${fm(o.desc)} → ${fm(k.desc)}`);
  if(Math.abs(o.total-k.total)>.001)out.push(`Total: ${fm(o.total)} → ${fm(k.total)}`);
  if((o.obs||'')!==(c.obs||''))out.push('Observación');
  return out;
}
function stockCorr(o,k){const by={};o.lines.forEach(l=>{by[l.pid]=(by[l.pid]||0)+l.qb});
  return Object.entries(by).map(([pid,q])=>{const n=k.L.filter(x=>x.p.id===+pid).reduce((a,x)=>a+x.qb,0),hay=PA(+pid,o.alm)?.stock||0;return{p:P(+pid),min:r4(q-hay),ok:hay-q+n>-1e-9}}).filter(x=>!x.ok)}
function corregirCompra(c){
  const o=S.compras.find(x=>x.id===c.edit),k=cc(c),camb=cambios(o,c,k),antes=[...new Set(o.lines.map(l=>l.pid))];
  o.lines.forEach(l=>salida(P(l.pid),o.alm,l.qb,l.neto,{fecha:HOY,tipo:'CORRECCION',doc:o.num}));
  S.lotes=S.lotes.filter(x=>!(x.doc===o.num&&x.alm===o.alm));
  k.L.forEach(x=>{if(o.ultAnt[x.p.id]==null)o.ultAnt[x.p.id]=PA(x.p.id,o.alm)?.ult||0});
  Object.assign(o,{tc:c.tc,nc:c.nc,fecha:c.fecha,obs:c.obs,
    lines:k.L.map(lineRec),
    gastos:c.gastos.filter(g=>num(g.monto)>0).map(g=>({tipo:g.tipo,d:g.d,monto:num(g.monto)})),sub:k.sub,dP:k.dP,desc:k.desc,dm:c.dm||'BS',dv:num(c.desc),total:k.total,G:k.G,
    src:clone({...c,id:null,edit:null,motivo:'',pdec:{},dirty:false,q:''})});
  o.lines.forEach(l=>entrada(P(l.pid),o.alm,l.qb,l.neto,{fecha:o.fecha,tipo:'COMPRA',doc:o.num,lote:l.lote,venc:l.venc,cdoc:l.costo/l.fac,prov:o.prov}));
  Object.values(k.by).forEach(b=>{const r=decidir(b,o.alm,'CORRECCION',o.num,HOY);if(r)o.cps.push(r.id)});
  antes.filter(pid=>!k.by[pid]).forEach(pid=>{const r=evaluar(P(pid),o.alm,'CORRECCION',o.num,HOY);if(r)o.cps.push(r.id)});
  if(o.cond==='CONTADO'){const dif=r2(o.total-o.pagado);if(dif>.001)pagar(o,dif,c.met,null,HOY,'Diferencia por corrección');else if(dif<-.001)pagar(o,dif,c.met,null,HOY,'Devolución del proveedor por corrección')}
  else{o.saldo=r2(o.total-o.pagado);repartirCuotas(o)}
  (o.hist=o.hist||[]).push({fecha:HOY,por:ROL[S.rol],motivo:c.motivo.trim(),cambios:camb});
  return o;
}
function repartirCuotas(o){const pend=o.cuotas.filter(q=>q.estado==='PENDIENTE'),rest=o.saldo;
  if(!pend.length){if(rest>.001)o.cuotas.push({n:o.cuotas.length+1,fecha:addD(HOY,30),monto:rest,saldo:rest,estado:'PENDIENTE'});return}
  const base=Math.floor(rest/pend.length*100)/100;
  pend.forEach((q,i)=>{const s=i<pend.length-1?base:r2(rest-base*(pend.length-1)),ya=r2(q.monto-q.saldo);q.saldo=s;q.monto=r2(ya+s);if(s<=.001){q.saldo=0;q.estado='PAGADA'}});
}
function pagar(c,monto,met,cuota,fecha,concepto){
  S.pagos.push({id:++S.seq.id,num:'R-'+pad(++S.seq.pago),compra:c.id,fecha,met,monto:r2(monto),cuota,concepto,estado:'VIGENTE'});
  c.pagado=r2(c.pagado+monto);c.saldo=r2(c.total-c.pagado);
  if(cuota){const q=c.cuotas.find(x=>x.n===cuota);q.saldo=r2(q.saldo-monto);if(q.saldo<=.001){q.saldo=0;q.estado='PAGADA'}}
}
function cargaInicial(p,alm,q,costo,lote,venc,prov,fecha=HOY){const doc='II-'+pad(++S.seq.ii);entrada(p,alm,q,costo,{fecha,tipo:'INV_INICIAL',doc,lote,venc,prov});return doc}
function agregarACompra(p,ing,costo){
  let c=ing.dest!=='NUEVA'&&S.compras.find(x=>x.id==ing.dest&&x.estado==='BORRADOR');
  if(!c){c=nuevaCf({id:++S.seq.id,prov:String(ing.prov),alm:S.alm,cond:(PV(ing.prov)?.limite||0)>0?'CREDITO':'CONTADO'});S.compras.push(c)}
  c.lines.push({pid:p.id,pres:'-1',q:String(ing.q),costo:inp(costo),desc:'',dm:'BS',lote:ing.lote||'',venc:ing.venc||'',okRaro:false});c.act=HOY;
  if(ing.pm){c.pdec=c.pdec||{};c.pdec[p.id]={m:ing.pm,v:ing.pv||''}}
  return c;
}
const borradores=(alm=S.alm)=>S.compras.filter(c=>c.estado==='BORRADOR'&&c.alm==alm);
const bTxt=c=>`${PV(c.prov)?.n||'Sin proveedor'} · ${TC[c.tc]}${c.nc?' '+c.nc:''} · ${c.lines.length} producto${c.lines.length===1?'':'s'}`;
function sync(o,costo){
  if(o.modo==='precio'){if(costo>0&&num(o.precio)>0)o.margen=inp(r2((num(o.precio)/costo-1)*100))}
  else if(costo>0)o.precio=inpm(r50(costo*(1+num(o.margen)/100)));
}
function similares(nm,skip){const w=norm(nm).split(/[^a-z0-9]+/).filter(x=>x.length>=3);if(w.length<1)return[];return S.prods.filter(p=>p.id!==skip&&w.filter(x=>norm(p.n).includes(x)).length>=Math.min(2,w.length)).slice(0,4)}
/* ---------- lotes que forman un precio ----------
   lote = cada entrada (compra o existencia) + lo que ya había. Precio de cada lote = costo × (1 + su margen);
   el recomendado es el promedio de esos precios según la cantidad de cada lote, redondeado a 0,50. */
const sugCalc=L=>{const V=L.filter(x=>x.q>0&&x.c>0),Q=V.reduce((a,x)=>a+x.q,0);return Q>0?r50(V.reduce((a,x)=>a+x.q*x.c*(1+x.m/100),0)/Q):0};
const mDef=(v,d)=>v===''||v==null?d:num(v);
function lotesDe(p,alm,d={}){const pa=ensurePA(p,alm),E=(S._ent||[]).filter(e=>e.pid===p.id&&e.alm===alm&&e.q>0);if(!E.length)return null;
  S._ent=S._ent.filter(e=>!(e.pid===p.id&&e.alm===alm));const b=E[0],mE=mDef(d.mEx,pa.precio>0&&b.c0>0?(pa.precio/b.c0-1)*100:pa.margen);
  const L=[...(b.q0>0?[{t:'Lote existente',q:b.q0,c:b.c0,m:r2(mE)}]:[]),...E.map((e,i)=>({t:e.doc,prov:e.prov,q:e.q,c:e.c,m:r2(mDef(d.mN?.[i],pa.margen))}))];
  return{L,sug:sugCalc(L)}}
