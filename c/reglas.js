/* Maqueta C · c/reglas.js — reglas de compras propias de la C, con lo que se vio en el SIESAM real (8-dic-2026):
   1) corregir de verdad: también proveedor, almacén, forma de pago y vencimientos; historial de quién, cuándo y qué cambió;
   2) aviso de compra duplicada: mismo documento (bloquea) o mismo proveedor + día + total (pide confirmar), con «juntar»;
   3) vencimiento que sale solo de los días de crédito del proveedor, se puede cambiar y nunca queda vacío;
   5) «El documento no tiene número» (distinto de «no tengo el documento ahora», que queda pendiente en Inicio);
   19) se anota cuándo se registró cada compra y se marca si fue varios días después.
   Va después de b/*.js y c/compras.js, antes de b/app.js: reemplaza cc, revision, corregirCompra y repartirCuotas,
   y envuelve confirmarCompra, cambios, seed y algunas acciones. La B no carga este archivo: no cambia. */

TC.OTRO='Sin documento';
let C_SEED=false;
const TARDE=2; /* días: desde aquí la compra se marca «registrada N días después» */
const ahora=()=>{const d=new Date();return String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0')};
const diasEntre=(a,b)=>Math.round((new Date(b+'T00:00')-new Date(a+'T00:00'))/864e5);
const tardeDe=c=>c.reg?.en&&c.fecha?diasEntre(c.fecha,c.reg.en):0;
const plazoDe=c=>{const v=parseInt(c.plazo);return v>0?v:(PV(c.prov)?.dias||30)};
const docTxt=c=>esSaldoAnt(c)?'Saldo anterior':`${TC[c.tc]||''}${c.nc?' '+c.nc:c.tc==='OTRO'?'':c.sinNum?' sin número':c.faltaDoc?' (N° pendiente)':''}`;
const logC=(c,t,m)=>(c.log=c.log||[]).push({fecha:HOY,hora:ahora(),por:ROL[S.rol],t,m:m||''});

/* ---------- compras duplicadas ---------- */
/* mismo proveedor, mismo tipo y mismo N°: es la misma compra (bloquea) */
const dupDoc=c=>{if(c.tc==='OTRO'||c.sinNum||c.faltaDoc||!c.prov)return null;const nc=norm(c.nc);if(!nc)return null;const self=c.edit||c.id;
  return S.compras.find(x=>x.id!==self&&x.id!==c.juntaDe&&x.estado!=='ANULADA'&&x.prov==c.prov&&x.tc===c.tc&&norm(x.nc)===nc)||null};
/* parecida: el mismo N° con otro tipo de documento, o el mismo día y el mismo total (pide confirmar que es otra) */
const dupSuave=(c,k)=>{if(!c.prov||!c.fecha)return null;const self=c.edit||c.id,nc=c.sinNum||c.faltaDoc?'':norm(c.nc);
  for(const x of S.compras){if(esSaldoAnt(x)||x.id===self||x.estado!=='VIGENTE'||x.prov!=c.prov)continue;
    if(nc&&c.tc!=='OTRO'&&norm(x.nc)===nc&&x.tc!==c.tc)return{x,por:`ya tiene el N° ${x.nc} como ${TC[x.tc]}`};
    if(x.fecha===c.fecha&&k.total>0&&Math.abs(x.total-k.total)<=.05)return{x,por:`es del mismo proveedor, del mismo día y por el mismo total (Bs ${fm(x.total)})`}}
  return null};

/* ---------- cálculo de la planilla: como la B, más el plazo y el cambio de forma de pago al corregir ---------- */
cc=function(c){
  const L=c.lines.map((l,i)=>{const p=P(l.pid),pr=uniLine(p,l.pres),fac=pr?pr.factor:1,q=num(l.q),co=num(l.costo),dv=num(l.desc),dpu=l.dm==='PCT'?co*dv/100:dv,cn=co-dpu,qb=q*fac,sub=r2(q*cn),dl=r2(q*dpu);return{i,l,p,pr,fac,q,co,dpu,cn,qb,sub,dl,cu:fac?co/fac:0}});
  const sub=r2(L.reduce((a,x)=>a+x.sub,0)),dP=r2(L.reduce((a,x)=>a+x.dl,0)),desc=r2(c.dm==='PCT'?sub*num(c.desc)/100:num(c.desc)),total=r2(sub-desc),G=r2(c.gastos.reduce((a,g)=>a+num(g.monto),0)),g=sub>0?total/sub:1;
  L.forEach(x=>{const share=sub>0?x.sub/sub:0;x.neto=x.qb>0?(x.sub*g+G*share)/x.qb:0});
  const by={};
  L.forEach(x=>{const b=by[x.p.id]||(by[x.p.id]={p:x.p,qb:0,v:0,first:x.i});b.qb+=x.qb;b.v+=x.qb*x.neto});
  const pdec=c.pdec||{};
  Object.values(by).forEach(b=>{const pa=paBase(b.p.id,c.alm,c),t=pa.stock+b.qb;b.stock=pa.stock;b.promAnt=pa.prom;b.cn=b.qb>0?b.v/b.qb:0;b.margen=pa.margen??b.p.margen;b.prom=t>0?(pa.stock*pa.prom+b.v)/t:0;b.sug=r50(b.prom*(1+b.margen/100));b.pA=pa.precio;b.dir=!pa.precio?'nuevo':Math.abs(b.sug-pa.precio)<.001?'igual':b.sug>pa.precio?'sube':'baja';b.dec=pdec[b.p.id]||{m:'REC',v:''};b.fin=finDe(b)});
  const ed=c.edit&&S.compras.find(x=>x.id===c.edit),cred=c.cond==='CREDITO',cambia=!!ed&&ed.cond!==c.cond;
  const ant=ed&&!cambia?(cred?ed.pagado:total):cred?Math.min(num(c.anticipo),total):total,saldo=r2(total-ant),n=Math.max(1,Math.min(6,parseInt(c.n)||1)),dias=plazoDe(c),base=Math.floor(saldo/n*100)/100;
  const cuotas=(!ed||cambia)&&cred&&saldo>0?Array.from({length:n},(_,i)=>({n:i+1,fecha:c.fechas[i]||addD(c.fecha||HOY,Math.round(dias*(i+1)/n)),monto:i<n-1?base:r2(saldo-base*(n-1))})):[];
  return{L,sub,dP,desc,total,G,by,ant:r2(ant),saldo,cuotas,cred,ed,cambia,dias};
};

/* ---------- revisión antes de confirmar ---------- */
function stockCorrC(o,k,c){const by={},mov=+c.alm!==o.alm;o.lines.forEach(l=>{by[l.pid]=(by[l.pid]||0)+l.qb});
  return Object.entries(by).map(([pid,q])=>{const n=mov?0:k.L.filter(x=>x.p.id===+pid).reduce((a,x)=>a+x.qb,0),hay=PA(+pid,o.alm)?.stock||0;return{p:P(+pid),q,hay,min:r4(q-hay),mov,ok:hay-q+n>-1e-9}}).filter(x=>!x.ok)}
revision=function(c,k){
  const out=[],pv=PV(c.prov),cred=c.cond==='CREDITO',ed=k.ed;
  out.push(pv?{s:'ok',t:'Proveedor: '+pv.n}:{s:'no',t:'Elige el proveedor'});
  if(!c.fecha)out.push({s:'no',t:'Falta la fecha de la compra'});
  else if(c.fecha>HOY)out.push({s:'no',t:'La fecha de la compra no puede ser de un día que todavía no llega'});
  else if(!ed){const t=diasEntre(c.fecha,HOY);if(t>=TARDE)out.push({s:'wa',t:`Se registra ${t} días después de la compra: quedará marcado para el dueño`})}
  if(c.tc!=='OTRO'){
    const d=dupDoc(c);
    if(c.sinNum)out.push({s:'ok',t:'El documento no tiene número: se guarda «sin número»'});
    else if(c.faltaDoc)out.push({s:'wa',t:'Sin N° por ahora: queda pendiente en Inicio para completarlo'});
    else if(!c.nc.trim())out.push({s:'no',t:'Falta el N° del documento (o marca «No tiene número» o «No tengo el documento ahora»)'});
    else if(d)out.push({s:'no',t:`${TC[c.tc]} ${c.nc} de este proveedor ya está en ${d.estado==='VIGENTE'?'la compra '+d.num:'una compra en preparación'}`});
    else out.push({s:'ok',t:'El documento no está repetido'});
  }
  const sd=!dupDoc(c)&&dupSuave(c,k);
  if(sd)out.push(String(c.okDup)===String(sd.x.id)?{s:'wa',t:`Parecida a ${sd.x.num}: confirmaste que es otra compra`}:{s:'no',t:`¿Es la misma que ${sd.x.num}? ${sd.por[0].toUpperCase()+sd.por.slice(1)}`});
  if(!k.L.length)out.push({s:'no',t:'Agrega al menos un producto'});
  else{
    const vac=k.L.filter(x=>x.q<=0||x.co<=0);out.push(vac.length?{s:'no',t:`${vac.length===1?'Una fila':vac.length+' filas'} sin cantidad o costo`}:{s:'ok',t:k.L.length+(k.L.length===1?' producto con cantidad y costo':' productos con cantidad y costo')});
    k.L.filter(x=>x.p.lote&&(!x.l.lote||!x.l.venc)).forEach(x=>out.push({s:'no',t:'Falta lote o vencimiento: '+x.p.n}));
    k.L.filter(x=>esRaro(x,c.alm,c)&&!x.l.okRaro).forEach(x=>out.push({s:'no',t:'Costo raro sin confirmar: '+x.p.n}));
    k.L.filter(x=>x.dpu>0&&x.dpu>=x.co-1e-9).forEach(x=>out.push({s:'no',t:'El descuento por pieza es igual o mayor al costo: '+x.p.n}));
    if(k.desc>0&&k.desc>=k.sub-1e-9)out.push({s:'no',t:'El descuento sobre el total no puede ser igual o mayor que la suma de importes'});
  }
  if(c.totalDoc!==''&&c.totalDoc!=null){const d=num(c.totalDoc);out.push(Math.abs(d-k.total)<=.05?{s:'ok',t:'Cuadra con el total del documento'}:{s:'no',t:`No cuadra: el documento dice ${fm(d)} y la planilla suma ${fm(k.total)}`})}
  if(cred&&pv){const deuda=deudaProv(pv.id,c.edit||c.id)+k.saldo;if((!ed||k.cambia)&&num(c.anticipo)>k.total)out.push({s:'no',t:'El anticipo pasa el total'});
    if(deuda>pv.limite+.001)out.push(c.okLim&&S.rol==='DUENO'?{s:'wa',t:`Pasa el límite de crédito (${fm(pv.limite)}): autorizado por el dueño`}:{s:'no',t:pv.limite?`Pasa el límite de crédito: quedaría debiendo ${fm(deuda)} de ${fm(pv.limite)}`:'Este proveedor no tiene crédito (límite 0)',lim:1});
    else out.push({s:'ok',t:`Dentro del límite de crédito (${fm(deuda)} de ${fm(pv.limite)})`})}
  /* vencimientos: nunca vacíos ni antes de la compra */
  if(cred&&k.cuotas.length&&c.fecha){const mal=k.cuotas.filter(q=>q.fecha<c.fecha);
    if(mal.length)mal.forEach(q=>out.push({s:'no',t:`La cuota ${q.n} vence (${fd(q.fecha)}) antes de la fecha de compra`}));
    else{const u=k.cuotas[k.cuotas.length-1];out.push({s:'ok',t:`Vence${k.cuotas.length>1?' la última cuota':''} el ${fd(u.fecha)}${parseInt(c.plazo)>0?` (plazo de ${k.dias} días)`:` (${k.dias} días de crédito del proveedor)`}`})}}
  if(ed&&cred&&!k.cambia)(c.cuo||[]).forEach(q=>{if(!q.fecha)out.push({s:'no',t:`Falta la fecha de la cuota ${q.n}`});else if(c.fecha&&q.fecha<c.fecha)out.push({s:'no',t:`La cuota ${q.n} vence antes de la fecha de compra`})});
  if(S.rol==='DUENO')Object.values(k.by).forEach(b=>{if(!b.qb||b.dir==='igual')return;if(b.dec.m==='OTRO'&&!(b.fin>0))out.push({s:'no',t:'Escribe el otro precio de '+b.p.n});else if(b.fin>0&&b.fin<b.prom-.001)out.push({s:'wa',t:`${b.p.n}: el precio (${fm(b.fin)}) queda por debajo del costo (${fm(b.prom)})`})});
  if(ed){
    if((c.motivo||'').trim().length<5)out.push({s:'no',t:'Escribe el motivo de la corrección'});
    if(!cambios(ed,c,k).length)out.push({s:'no',t:'Todavía no cambiaste nada'});
    stockCorrC(ed,k,c).forEach(x=>out.push({s:'no',t:x.mov?`${x.p.n}: ya salió mercadería de ${almN(ed.alm)} (entraron ${fq(x.q)}, quedan ${fq(x.hay)}); no se puede pasar a otro almacén`:`${x.p.n}: no alcanza el stock; la cantidad no puede ser menor a ${fq(x.min)} ${uab(x.p.uni)}`}));
    if(cred&&!k.cambia&&k.total<ed.pagado-.001)out.push({s:'no',t:`Ya se pagaron ${fm(ed.pagado)}: el total no puede quedar por debajo. Anula un pago desde la compra.`});
    else out.push({s:'ok',t:`Se conserva el número ${ed.num}${k.cambia?'':' y sus pagos'}`});
  }
  return out;
};

/* ---------- confirmar: guarda «sin número», «documento pendiente» y cuándo se registró ---------- */
{const f0=confirmarCompra;confirmarCompra=function(c,o){const r=f0(c,o),nc=String(c.nc||'').trim();
  r.sinNum=!!c.sinNum&&c.tc!=='OTRO'&&!nc;if(c.faltaDoc&&!nc&&!r.sinNum)r.faltaDoc=true;
  r.reg={en:C_SEED?r.fecha:HOY,hora:C_SEED?'':ahora(),por:r.por};r.hist=[];r.log=[];
  return r}}

/* ---------- qué cambió (para el historial): la B más proveedor, almacén, documento, forma de pago y vencimientos ---------- */
{const f0=cambios;cambios=function(o,c,k){const out=f0(o,c,k).filter(x=>!x.startsWith('Documento:'));
  const dA=docTxt(o),dB=docTxt({tc:c.tc,nc:c.sinNum||c.faltaDoc?'':c.nc.trim(),sinNum:c.sinNum,faltaDoc:c.faltaDoc});
  if(norm(dA)!==norm(dB))out.unshift(`Documento: ${dA} → ${dB}`);
  if(String(o.prov)!==String(c.prov))out.unshift(`Proveedor: ${PV(o.prov)?.n} → ${PV(c.prov)?.n||'—'}`);
  if(o.alm!==+c.alm)out.push(`Almacén: ${almN(o.alm)} → ${almN(c.alm)}`);
  if(o.cond!==c.cond)out.push(`Pago: ${o.cond==='CREDITO'?'a crédito':'al contado'} → ${c.cond==='CREDITO'?'a crédito':'al contado'}`);
  else if(o.cond==='CREDITO')(c.cuo||[]).forEach(x=>{const q=o.cuotas.find(y=>y.n===x.n);if(q&&x.fecha&&q.fecha!==x.fecha)out.push(`Vence la cuota ${x.n}: ${fd(q.fecha)} → ${fd(x.fecha)}`)});
  return out}}

/* ---------- corregir: revierte lo que entró y lo registra de nuevo; ahora también proveedor, almacén y forma de pago ---------- */
corregirCompra=function(c){
  const o=S.compras.find(x=>x.id===c.edit),k=cc(c),camb=cambios(o,c,k),antes=[...new Set(o.lines.map(l=>l.pid))],a0=o.alm,a1=+c.alm,mov=a0!==a1,nc=c.sinNum||c.faltaDoc?'':c.nc.trim();
  S._ent=[];
  o.lines.forEach(l=>salida(P(l.pid),a0,l.qb,l.neto,{fecha:HOY,tipo:'CORRECCION',doc:o.num}));
  S.lotes=S.lotes.filter(x=>!(x.doc===o.num&&x.alm===a0));
  if(mov)o.ultAnt={};
  k.L.forEach(x=>{if(o.ultAnt[x.p.id]==null)o.ultAnt[x.p.id]=PA(x.p.id,a1)?.ult||0});
  Object.assign(o,{prov:+c.prov,alm:a1,tc:c.tc,nc,sinNum:!!c.sinNum&&c.tc!=='OTRO'&&!nc,faltaDoc:!!c.faltaDoc&&!nc,fecha:c.fecha,obs:c.obs,
    lines:k.L.map(lineRec),
    gastos:c.gastos.filter(g=>num(g.monto)>0).map(g=>({tipo:g.tipo,d:g.d,monto:num(g.monto)})),sub:k.sub,dP:k.dP,desc:k.desc,dm:c.dm||'BS',dv:num(c.desc),total:k.total,G:k.G,
    src:clone({...c,id:null,edit:null,motivo:'',pdec:{},dirty:false,q:'',okDup:'',cuo:null,juntaDe:null,_f0:null,nc})});
  o.lines.forEach(l=>entrada(P(l.pid),a1,l.qb,l.neto,{fecha:o.fecha,tipo:'COMPRA',doc:o.num,lote:l.lote,venc:l.venc,cdoc:l.costo/l.fac,prov:o.prov}));
  Object.values(k.by).forEach(b=>{const r=decidir(b,a1,'CORRECCION',o.num,HOY);if(r)o.cps.push(r.id)});
  (mov?antes:antes.filter(pid=>!k.by[pid])).forEach(pid=>{const r=evaluar(P(pid),a0,'CORRECCION',o.num,HOY);if(r)o.cps.push(r.id)});
  if(k.cambia&&c.cond==='CREDITO'){ /* era al contado y en verdad fue a crédito: el pago no salió de caja */
    S.pagos.filter(p=>p.compra===o.id&&p.estado==='VIGENTE').forEach(p=>Object.assign(p,{estado:'ANULADO',anEn:HOY,anHora:ahora(),anPor:ROL[S.rol],anMot:'Corrección: la compra era a crédito'}));
    Object.assign(o,{cond:'CREDITO',met:c.met,pagado:0,saldo:o.total,anticipo:k.ant,cuotas:k.cuotas.map(q=>({...q,saldo:q.monto,estado:'PENDIENTE'}))});
    if(k.ant>0)pagar(o,k.ant,c.met,null,o.fecha,'Anticipo');
  }else if(k.cambia){ /* era a crédito y en verdad se pagó al contado: se paga el saldo y se cierran las cuotas */
    o.cuotas.forEach(q=>{if(q.estado==='PENDIENTE'){q.estado='CANCELADA';q.saldo=0}});Object.assign(o,{cond:'CONTADO',met:c.met,anticipo:0});
    const dif=r2(o.total-o.pagado);if(dif>.001)pagar(o,dif,c.met,null,o.fecha,'Pago al contado (corrección)');else if(dif<-.001)pagar(o,dif,c.met,null,HOY,'Devolución del proveedor por corrección');
  }else if(o.cond==='CONTADO'){const dif=r2(o.total-o.pagado);if(dif>.001)pagar(o,dif,c.met,null,HOY,'Diferencia por corrección');else if(dif<-.001)pagar(o,dif,c.met,null,HOY,'Devolución del proveedor por corrección')}
  else{o.saldo=r2(o.total-o.pagado);repartirCuotas(o);(c.cuo||[]).forEach(x=>{const q=o.cuotas.find(y=>y.n===x.n&&y.estado==='PENDIENTE');if(q&&x.fecha)q.fecha=x.fecha})}
  (o.hist=o.hist||[]).push({fecha:HOY,hora:ahora(),por:ROL[S.rol],motivo:c.motivo.trim(),cambios:camb});
  return o;
};
/* si todas las cuotas estaban pagadas y queda saldo, la nueva cuota vence con los días de crédito del proveedor */
repartirCuotas=function(o){const pend=o.cuotas.filter(q=>q.estado==='PENDIENTE'),rest=o.saldo;
  if(!pend.length){if(rest>.001)o.cuotas.push({n:o.cuotas.length+1,fecha:addD(HOY,PV(o.prov)?.dias||30),monto:rest,saldo:rest,estado:'PENDIENTE'});return}
  const base=Math.floor(rest/pend.length*100)/100;
  pend.forEach((q,i)=>{const s=i<pend.length-1?base:r2(rest-base*(pend.length-1)),ya=r2(q.monto-q.saldo);q.saldo=s;q.monto=r2(ya+s);if(s<=.001){q.saldo=0;q.estado='PAGADA'}});
};

/* ---------- lo que deja rastro en el historial ---------- */
{const f0=A.pagoAnular;A.pagoAnular=t=>{f0(t);const p=S.pagos.find(x=>x.id==t.dataset.id);if(p&&!p.anEn)Object.assign(p,{anEn:HOY,anHora:ahora(),anPor:ROL[S.rol]})}}
{const f0=A.anularDo;A.anularDo=()=>{const id=S.modals[S.modals.length-1]?.cid;f0();const c=S.compras.find(x=>x.id===id);if(c&&c.estado==='ANULADA'&&!c.anHora)c.anHora=ahora()}}
{const f0=A.docSave;A.docSave=()=>{const m=S.modals[S.modals.length-1],c=S.compras.find(x=>x.id===m.cid);f0();if(c&&S.modals[S.modals.length-1]!==m){c.sinNum=false;logC(c,`Se anotó el N° del documento: ${TC[c.tc]} ${c.nc}`)}}}

/* ---------- datos de ejemplo de la C: una compra anotada tarde y una nota sin número ---------- */
{const s0=seed;seed=function(){C_SEED=true;try{s0()}finally{C_SEED=false}
  const t=S.compras.find(c=>c.estado==='VIGENTE'&&c.nc==='3321');if(t)t.reg={en:addD(t.fecha,4),hora:'18:40',por:t.por};
  const pv=S.provs[3],p=S.prods[9];if(!pv||!p)return;
  S._ent=[];const r=confirmarCompra(nuevaCf({prov:String(pv.id),tc:'NOTA_VENTA',nc:'',sinNum:true,fecha:'2026-12-06',alm:1,cond:'CONTADO',met:'EFECTIVO',lines:[{pid:p.id,pres:'-1',q:'100',costo:'1,9',desc:'',dm:'BS',lote:'',venc:'',okRaro:true}]}));S._ent=[];
  r.reg={en:r.fecha,hora:'',por:r.por};
}}
