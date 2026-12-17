/* Demo · nube.js — Google Sheets como base de datos provisional (el servidor es sheets/Codigo.gs).
   Sin CONFIG.SHEETS_URL no hace nada.
   Cómo funciona:
   - Al abrir: trae todo de Sheets. Si la hoja está vacía (primera vez), sube los datos de ejemplo marcados DEMO.
   - Después de cada acción compara cada registro con lo último guardado y sube solo lo que cambió (o se quitó).
   - Cada 5 s (y al volver a la pestaña) trae lo que guardaron los otros equipos (si nada cambió, Sheets responde rápido).
   - Origen: lo que vino de los datos de ejemplo tiene «demo: true» y se guarda como DEMO; todo lo nuevo es REAL.
   - Ids: cada equipo recibe un número (1…999) y sus ids terminan en ese número (1007, 2007…), así dos equipos
     que registran a la vez nunca usan el mismo id. Los números de documento (C-0001, R-0001…) se juntan con los de
     Sheets en cada vuelta; si dos equipos confirman en el mismo instante podrían repetir un número.
   - Stock: si llegan movimientos de otro equipo, el stock y el costo promedio se vuelven a sacar de los movimientos. */
const NB_COLS=['provs','prods','pa','lotes','movs','cps','compras','pagos','ocs','drafts','cats','categs','marcas','mej','clientes','ventas','cots','cobros','reglasVenta','permisosVenta'];
const NB_SH=['id','mov'];                       /* contadores repartidos por equipo */
const NUBE={on:typeof CONFIG==='object'&&!!CONFIG.SHEETS_URL,listo:false,baj:false,ult:{},desde:0,dev:0,estado:'',hora:'',err:'',sub:false,t:null,porRender:false};
const nbClave=(col,r,k)=>col==='pa'?k:col==='lotes'?[r.pid,r.alm,r.num,r.doc].join('|'):col==='drafts'?String(r._did):String(r.id);
const nbLista=col=>col==='pa'?Object.entries(S.pa||{}):(S[col]||[]).map(r=>[nbClave(col,r),r]);
const nbReg=(col,k)=>col==='pa'?S.pa[k]:(S[col]||[]).find(r=>nbClave(col,r)===k);
const nbNom=id=>P(+id)?.n||('producto '+id);
const NB_RES={
  clientes:r=>r.n,
  ventas:r=>`${r.num} · ${r.fecha} · ${r.nombre} · Bs ${r.total} · ${r.estado}`,
  cots:r=>`${r.num} · ${r.fecha} · ${r.nombre} · Bs ${r.total} · ${cotEstado(r)}`,
  cobros:r=>`${r.num} · ${r.fecha} · ${r.nombre} · Bs ${r.monto} · ${r.estado}`,
  reglasVenta:r=>`Factura +${r.tasa} %`,
  permisosVenta:r=>`${r.fecha} · ${r.estado}`,
  provs:r=>r.n,prods:r=>`${r.cod} · ${r.n}${r.activo===false?' · inactivo':''}`,
  pa:(r,k)=>{const [pid,alm]=k.split('-');return `${nbNom(pid)} · ${almN(+alm)} · stock ${r.stock} · precio ${r.precio}`},
  lotes:r=>`${nbNom(r.pid)} · lote ${r.num} · vence ${r.venc} · quedan ${r.disp}`,
  movs:r=>`${r.fecha} · ${nbNom(r.pid)} · ${r.tipo} ${r.doc||''} · ${r.q>0?'+':''}${r.q}`,
  cps:r=>`${r.fecha} · ${nbNom(r.pid)} · ${r.pA} → ${r.pS} · ${r.estado}`,
  compras:r=>`${r.num} · ${r.fecha} · ${PV(r.prov)?.n||''} · Bs ${r.total} · ${r.estado}${r.saldo>0?' · debe '+r.saldo:''}`,
  pagos:r=>`${r.num} · ${r.fecha} · Bs ${r.monto} · ${r.estado||''}`,
  ocs:r=>`${r.num} · ${PV(r.prov)?.n||''} · ${r.estado}`,
  drafts:r=>`${r.n||'(sin nombre)'} · registro sin terminar`,cats:r=>r.n,categs:r=>r.n,marcas:r=>r.n,
  mej:r=>`N° ${r.n} · ${r.quien||'—'} · ${(r.txt||'').slice(0,100)}`};
const nbResumen=(col,r,k)=>{try{return String(NB_RES[col](r,k))}catch{return ''}};

/* ---------- servidor ---------- */
async function nbGet(q){const u=CONFIG.SHEETS_URL+(CONFIG.SHEETS_URL.includes('?')?'&':'?')+new URLSearchParams({...q,clave:CONFIG.CLAVE||''});
  const j=await (await fetch(u)).json();if(!j.ok)throw new Error(j.error||'Sheets no respondió');return j}
async function nbPost(b){const j=await (await fetch(CONFIG.SHEETS_URL,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify({...b,clave:CONFIG.CLAVE||''})})).json();
  if(!j.ok)throw new Error(j.error||'Sheets no respondió');return j}

/* ---------- qué cambió ---------- */
let nbT=0;
function nbDiff(){const ch=[];
  NB_COLS.forEach(col=>{const U=NUBE.ult[col]||(NUBE.ult[col]={}),vistos={};
    nbLista(col).forEach(([k,r])=>{if(col==='movs'&&r._t==null)r._t=Date.now()*1000+(nbT++%1000);
      vistos[k]=1;const j=JSON.stringify(r);if(U[k]!==j)ch.push({col,clave:k,datos:j,r})});
    Object.keys(U).forEach(k=>{if(!vistos[k])ch.push({col,clave:k,borrado:true})})});
  return ch}
function nbFoto(){NB_COLS.forEach(col=>{const U=NUBE.ult[col]={};nbLista(col).forEach(([k,r])=>{U[k]=JSON.stringify(r)})})}

/* fotos: se achican (máx. 1280 px, JPG) antes de subir; en Sheets quedan como archivo de Drive */
const nbAchicar=src=>new Promise(res=>{const im=new Image();im.onload=()=>{const s=Math.min(1,1280/Math.max(im.width,im.height));if(s===1&&src.length<350000)return res(src);
  const c=document.createElement('canvas');c.width=Math.round(im.width*s);c.height=Math.round(im.height*s);c.getContext('2d').drawImage(im,0,0,c.width,c.height);res(c.toDataURL('image/jpeg',.72))};im.onerror=()=>res(src);im.src=src});
async function nbFotos(o){for(const k in o){const v=o[k];if(typeof v==='string'&&v.startsWith('data:image/')&&!v.startsWith('data:image/svg'))o[k]=await nbAchicar(v);else if(v&&typeof v==='object')await nbFotos(v)}}

/* ---------- subir ---------- */
async function nbSubir(inicial){
  if(!NUBE.listo||NUBE.sub)return true;const ch=nbDiff();if(!ch.length&&!inicial)return true;
  NUBE.sub=true;nbEstado('subiendo');
  try{
    for(const c of ch)if(!c.borrado&&c.datos.includes('data:image/')){await nbFotos(c.r);c.datos=JSON.stringify(c.r)}
    const seq={};Object.keys(S.seq).forEach(k=>{if(!NB_SH.includes(k))seq[k]=S.seq[k]});
    const r=await nbPost({accion:'guardar',inicial:!!inicial,dispositivo:NUBE.dev,por:ROL[S.rol]||'',seq,
      cambios:ch.map(c=>c.borrado?{col:c.col,clave:c.clave,borrado:true}:{col:c.col,clave:c.clave,origen:c.r.demo?'DEMO':'REAL',resumen:nbResumen(c.col,c.r,c.clave),datos:c.datos})});
    ch.forEach(c=>{if(c.borrado)delete NUBE.ult[c.col][c.clave];else NUBE.ult[c.col][c.clave]=c.datos});
    (r.reemplazos||[]).forEach(x=>{const reg=nbReg(x.col,x.clave);if(reg){Object.assign(reg,JSON.parse(x.datos));NUBE.ult[x.col][x.clave]=JSON.stringify(reg)}});
    if(r.reemplazos?.length)NUBE.porRender=true;
    nbSeqJuntar(r.seq);NUBE.err='';nbEstado('ok');return true;
  }catch(e){NUBE.err=e.message||String(e);nbEstado('error');return false}
  finally{NUBE.sub=false}
}

/* No iniciar el envío mientras se esté guardando o leyendo una versión anterior de la ficha. */
async function nbGuardarParaEnvio(venta,cliente,celular){
  const anterior=cliente.cel;
  for(let i=0;i<300&&(NUBE.sub||NUBE.baj);i++)await new Promise(fin=>setTimeout(fin,100));
  if(!NUBE.listo||NUBE.sub||NUBE.baj||vRegistro(venta.id)!==venta||vCliente(venta.cliente)!==cliente||
    cliente.cel!==anterior||venta.estado==='ANULADA')return false;
  if(waCelular(cliente.cel)!==celular)cliente.cel=celular.slice(3);
  if(!await nbSubir())return false;
  return NUBE.ult.clientes[cliente.id]===JSON.stringify(cliente)&&
    NUBE.ult.ventas[venta.id]===JSON.stringify(venta)&&waCelular(cliente.cel)===celular;
}
/* Apps Script ya guardó el estado. No volver a subir toda la venta por una consulta. */
function nbEstadoWhatsapp(venta,estado){
  venta.whatsapp=estado;
  const guardada=NUBE.ult.ventas?.[venta.id];
  if(guardada)NUBE.ult.ventas[venta.id]=JSON.stringify({...JSON.parse(guardada),whatsapp:estado});
}

/* ---------- traer lo de los otros equipos ---------- */
function nbAplicar(f,toc){const col=f.col;
  if(col==='pa'){if(f.borrado)delete S.pa[f.clave];else{const v=JSON.parse(f.datos);if(S.pa[f.clave]){for(const k in S.pa[f.clave])if(!(k in v))delete S.pa[f.clave][k];Object.assign(S.pa[f.clave],v)}else S.pa[f.clave]=v}
    const [pid,alm]=f.clave.split('-');toc.add(pid+'|'+alm)}
  else{const L=S[col]||(S[col]=[]),i=L.findIndex(r=>nbClave(col,r)===f.clave);
    if(f.borrado){if(i>=0){if(col==='movs')toc.add(L[i].pid+'|'+L[i].alm);L.splice(i,1)}}
    else{const v=JSON.parse(f.datos);if(i>=0){const r=L[i];for(const k in r)if(!(k in v))delete r[k];Object.assign(r,v)}else L.push(v);if(col==='movs')toc.add(v.pid+'|'+v.alm)}}
  const reg=nbReg(col,f.clave);if(reg)NUBE.ult[col][f.clave]=JSON.stringify(reg);else delete NUBE.ult[col][f.clave]}
/* stock y costo promedio desde los movimientos (en el orden en que se registraron), igual que entrada()/salida() */
function nbRecalc(toc){toc.forEach(k=>{const [pid,alm]=k.split('|').map(Number),pa=S.pa[K(pid,alm)];if(!pa)return;
  let st=0,pr=0;S.movs.filter(m=>m.pid===pid&&m.alm===alm).sort((a,b)=>(a._t||0)-(b._t||0)).forEach(m=>{
    if(m.q>0){const t=st+m.q;pr=st>0?(st*pr+m.q*m.costo)/t:m.costo;st=t}else{const t=r4(st+m.q);if(t>0)pr=Math.max(0,(st*pr+m.q*m.costo)/t);st=t}});
  pa.stock=r4(st);pa.prom=pr})}
async function nbBajar(){
  if(!NUBE.listo||NUBE.sub)return;NUBE.baj=true;
  try{const r=await nbGet({accion:'cambios',desde:NUBE.desde});NUBE.desde=r.ahora;nbSeqJuntar(r.seq);
    const F=(r.filas||[]).filter(f=>+f.equipo!==NUBE.dev),toc=new Set();
    if(F.length){F.forEach(f=>nbAplicar(f,toc));nbRecalc(toc);NUBE.porRender=true}
    NUBE.err='';nbEstado('ok');
  }catch(e){NUBE.err=e.message||String(e);nbEstado('error')}
  finally{NUBE.baj=false}
}
function nbPintar(){if(!NUBE.porRender)return;const a=document.activeElement;if(a&&/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)&&a.closest('#view,#win,#mods'))return;NUBE.porRender=false;render()}
/* cada 5 s: si la revisión anterior todavía no volvió (con cambios tarda unos 5 s), esta no pide otra encima */
async function nbCiclo(){if(await nbSubir()&&!NUBE.baj)await nbBajar();nbPintar()}

/* ---------- números ---------- */
function nbSeqJuntar(sq){if(!sq)return;Object.keys(sq).forEach(k=>{if(!NB_SH.includes(k)&&+sq[k]>(+S.seq[k]||0))S.seq[k]=+sq[k]})}
function nbMax(k){let m=0;const ver=r=>{const v=k==='mov'?r.id:(r.id??r._did);if(typeof v==='number'&&v<1e12&&v>m)m=v};
  if(k==='mov')S.movs.forEach(ver);else NB_COLS.filter(c=>c!=='movs'&&c!=='pa'&&c!=='mej').forEach(c=>(S[c]||[]).forEach(ver));return m}
function nbSeqEquipo(){if(!NUBE.dev||S.seq.__nb)return;const t=S.seq,d=NUBE.dev;
  NB_SH.forEach(k=>{const max=Math.max(nbMax(k),+t[k]||0);let b=Math.floor(max/1000)*1000+d;if(b<=max)b+=1000;t[k]=b-1000});
  S.seq=new Proxy(t,{get(o,k){if(k==='__nb')return true;return NB_SH.includes(k)?o[k]+999:o[k]},set(o,k,v){o[k]=v;return true}})}

/* ---------- pantalla: aviso de conexión y estado ---------- */
function nbVelo(txt){let v=document.getElementById('nb-velo');if(!txt){v?.remove();return}
  if(!v){v=document.createElement('div');v.id='nb-velo';document.body.appendChild(v)}v.innerHTML=`<div>${txt}</div>`}
function nbEstado(e){NUBE.estado=e;if(e==='ok')NUBE.hora=new Date().toTimeString().slice(0,5);const f=document.querySelector('.cfoot');if(!f)return;
  const t=e==='subiendo'?'Guardando…':e==='error'?'⚠ Sin guardar · reintentando':e==='sin'?'⚠ Sin conexión con Sheets':'✓ Guardado en Sheets '+NUBE.hora;
  f.innerHTML=`<span class="nb-st nb-${e}" title="${e==='error'||e==='sin'?esc(NUBE.err):'Base de datos provisional en Google Sheets · equipo '+NUBE.dev}">${t}</span>`}

async function nbIniciar(){
  nbVelo('Conectando con Google Sheets…');
  try{
    NUBE.dev=+localStorage.getItem('riego-equipo')||0;
    const r=await nbGet({accion:'todo',dispositivo:NUBE.dev||''});
    if(r.dispositivo){NUBE.dev=+r.dispositivo;try{localStorage.setItem('riego-equipo',NUBE.dev)}catch{}}
    if(r.iniciado){
      const loc=(S.mej||[]).slice();
      NB_COLS.forEach(c=>{if(c==='pa')S.pa={};else S[c]=[]});
      const toc=new Set();(r.filas||[]).forEach(f=>{const col=f.col,v=JSON.parse(f.datos);if(col==='pa')S.pa[f.clave]=v;else S[col].push(v)});
      Object.keys(r.seq||{}).forEach(k=>{if(!NB_SH.includes(k))S.seq[k]=+r.seq[k]});
      S.view=typeof RM==='function'&&RM()&&location.hash===RM()?'mejoras':'inicio';S.pf=null;S.cf=null;nbFoto();
      /* reportes de mejora que este navegador tenía y Sheets no: se suben en la primera vuelta */
      loc.forEach(m=>{if(!S.mej.some(x=>x.id===m.id))S.mej.push(m)});
    }else{NUBE.ult={};S.movs.forEach((m,i)=>{if(m._t==null)m._t=i})}
    NUBE.desde=r.ahora;nbSeqEquipo();NUBE.listo=true;nbVelo('');render();
    if(!r.iniciado){nbVelo('Primera vez: preparando Google Sheets…');const ok=await nbSubir(true);nbVelo('');if(!ok)throw new Error(NUBE.err)}
    nbEstado('ok');
    setInterval(()=>{if(!document.hidden)nbCiclo()},5000);
    document.addEventListener('visibilitychange',()=>{if(!document.hidden)nbCiclo()});
    addEventListener('beforeunload',e=>{if(NUBE.listo&&nbDiff().length){e.preventDefault();e.returnValue=''}});
  }catch(e){
    NUBE.listo=false;NUBE.err=e.message||String(e);nbVelo('');nbEstado('sin');
    toast('No se pudo conectar con Google Sheets: lo que hagas ahora no se guarda. Recarga la página para reintentar.');render();
  }
}
if(NUBE.on){
  {const r0=render;render=function(){r0.apply(this,arguments);if(NUBE.listo){clearTimeout(NUBE.t);NUBE.t=setTimeout(nbCiclo,1200)}}}
  nbIniciar();
}
