/* Demo · pruebas/motor.js — maneja el sistema como lo haría una persona: busca botones por su texto, campos por su
   etiqueta, filas por lo que dicen, y hace clic / escribe / elige. No llama a funciones internas para cargar datos.
   Solo lee el estado (S) para comprobar que el resultado es correcto. casos.js define FASES; al terminar deja el
   resultado en <pre id="OUT"> (base64 de JSON) para que pruebas/correr.js lo guarde. */
const LOG=[],ERR=[];let CASO='(arranque)',NOK=0,NFALLA=0;
const T=s=>String(s??'').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[«»"]/g,'').replace(/\s+/g,' ').trim().replace(/^[+✎⧉]\s*/,'');
const vis=e=>!!e&&e.getClientRects().length>0&&getComputedStyle(e).visibility!=='hidden';
const nap=(ms=25)=>new Promise(r=>setTimeout(r,ms));
const log=(t,x='')=>LOG.push({caso:CASO,t,x:String(x).slice(0,t==='pantalla'?2000:400)});
addEventListener('error',e=>{ERR.push({caso:CASO,m:e.message});log('ERROR JS',e.message)});
{const ce=console.error;console.error=(...a)=>{ERR.push({caso:CASO,m:a.join(' ')});log('ERROR consola',a.join(' '));ce(...a)}}
new MutationObserver(()=>{const t=document.querySelector('#toast')?.innerText.trim();if(t&&t!==nap.ult){nap.ult=t;log('aviso',t)}}).observe(document.querySelector('#toast'),{childList:true,subtree:true,characterData:true});

/* capa de arriba: el último diálogo abierto, si no la ventana, si no la página */
function capa(){
  const m=[...document.querySelectorAll('#mods>*')].filter(vis);if(m.length)return m[m.length-1];
  const w=[...document.querySelectorAll('#win>*')].filter(vis);if(w.length)return w[w.length-1];
  return document.querySelector('.app');
}
const txt=e=>T(e.getAttribute('aria-label')&&!e.innerText.trim()?e.getAttribute('aria-label'):e.innerText||e.value||e.title||'');
function buscar(sel,quiere,en,filtro=()=>true){
  const L=[...(en||capa()).querySelectorAll(sel)].filter(e=>vis(e)&&filtro(e)),q=T(quiere);
  return L.find(e=>txt(e)===q)||L.find(e=>txt(e).startsWith(q))||L.find(e=>txt(e).includes(q))||null;
}
const CLIC='button,a,[data-a],label.btn,[role=tab],[role=menuitem]';
async function clic(quiere,{en,aunApagado}={}){
  const e=buscar(CLIC,quiere,en);
  if(!e)throw new Error(`No encuentro el botón «${quiere}»`);
  if(e.disabled&&!aunApagado)throw new Error(`El botón «${quiere}» está apagado`);
  e.click();await nap();return e;
}
/* campo por su etiqueta (label.f > span), por placeholder o por aria-label */
function campo(lbl,en){
  const R=en||capa(),q=T(lbl),ctl=l=>l.querySelector('input:not([type=checkbox]):not([type=radio]):not([type=file]),select,textarea');
  const L=[...R.querySelectorAll('label.f,div.f,.cq-fr')].filter(vis);
  const lab=l=>T(l.querySelector(':scope>span,:scope>.fl')?.innerText||'').replace(/\s*\*$/,'');
  let l=L.find(l=>lab(l)===q&&ctl(l))||L.find(l=>lab(l).startsWith(q)&&ctl(l));
  if(l)return ctl(l);
  const I=[...R.querySelectorAll('input,select,textarea')].filter(vis);
  return I.find(i=>T(i.getAttribute('aria-label'))===q)||I.find(i=>T(i.placeholder).startsWith(q))||I.find(i=>T(i.getAttribute('aria-label')).startsWith(q))||null;
}
async function escribir(lbl,v,{en}={}){
  let e=typeof lbl==='string'?campo(lbl,en):lbl;if(!e)throw new Error(`No encuentro el campo «${lbl}»`);
  const b=e.dataset?.b,id=e.id;e.focus();await nap(5);
  if(!e.isConnected)e=(typeof lbl==='string'?campo(lbl,en):null)||(b&&document.querySelector(`[data-b="${CSS.escape(b)}"]`))||(id&&document.getElementById(id));
  if(!e)throw new Error(`El campo «${lbl}» desapareció al tocarlo`);
  e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}));await nap(5);
  const e2=e.isConnected?e:(typeof lbl==='string'?campo(lbl,en):null);
  if(e2){e2.dispatchEvent(new Event('change',{bubbles:true}));e2.blur?.()}await nap();
}
async function elegir(lbl,opcion,{en}={}){
  const e=typeof lbl==='string'?campo(lbl,en):lbl;if(!e||e.tagName!=='SELECT')throw new Error(`No encuentro la lista «${lbl}»`);
  const q=T(opcion),O=[...e.options],o=O.find(o=>T(o.text)===q)||O.find(o=>T(o.text).startsWith(q))||O.find(o=>T(o.text).includes(q));
  if(!o)throw new Error(`La lista «${lbl}» no tiene «${opcion}» (tiene: ${O.map(o=>o.text).join(' | ').slice(0,200)})`);
  e.value=o.value;e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}));await nap();
}
async function marcar(lbl,on=true,{en}={}){
  const R=en||capa(),q=T(lbl);
  const c=[...R.querySelectorAll('label')].filter(vis).map(l=>[l,l.querySelector('input[type=checkbox],input[type=radio]')]).filter(x=>x[1]);
  const x=c.find(([l])=>T(l.innerText)===q)||c.find(([l])=>T(l.innerText).startsWith(q))||c.find(([l])=>T(l.innerText).includes(q));
  if(!x)throw new Error(`No encuentro la casilla «${lbl}»`);
  if(x[1].checked!==on){x[1].click();await nap()}
}
/* filas de tabla: la primera fila visible que contiene el texto */
function fila(quiere,en){const q=T(quiere);return[...(en||capa()).querySelectorAll('tr')].filter(vis).find(r=>T(r.innerText).includes(q))||null}
async function marcarFila(quiere,{en}={}){const r=fila(quiere,en);if(!r)throw new Error(`No encuentro la fila «${quiere}»`);const c=r.querySelector('input[type=checkbox],input[type=radio]');
  if(c){if(!c.checked){c.click();await nap()}return r}
  const d=r.matches('[data-a]')?r:r.querySelector('[data-a]:not(.eye):not(button)')||r.querySelector('td');if(!d)throw new Error(`La fila «${quiere}» no se puede marcar`);d.click();await nap();return r}
/* menú de arriba: «Compras › Cuentas por pagar» */
async function menu(a,b){
  const nav=document.querySelector('#nav');await clic(a,{en:nav});
  if(b){const d=[...document.querySelectorAll('.dmenu')].filter(vis).pop();if(!d)throw new Error(`No se abrió el menú «${a}»`);await clic(b,{en:d})}
}
/* foto: como si la persona eligiera una imagen de la galería */
async function subirFoto(lbl,{en}={}){
  const R=en||capa(),q=T(lbl);
  const l=[...R.querySelectorAll('label')].filter(e=>vis(e)&&T(e.innerText).includes(q)&&e.querySelector('input[type=file]'))[0];
  if(!l)throw new Error(`No encuentro «${lbl}» para subir foto`);
  const cv=document.createElement('canvas');cv.width=480;cv.height=320;const g=cv.getContext('2d');
  g.fillStyle='#fbfaf6';g.fillRect(0,0,480,320);g.fillStyle='#333';g.font='bold 22px Arial';g.fillText('NOTA DE VENTA',150,40);
  g.font='16px Arial';['Cant.  Detalle              Total','100   Cinta teflón 3/4"   190,00','','TOTAL Bs 190,00'].forEach((s,i)=>g.fillText(s,40,90+i*30));
  const b=await new Promise(r=>cv.toBlob(r,'image/jpeg',.8)),dt=new DataTransfer();dt.items.add(new File([b],'foto.jpg',{type:'image/jpeg'}));
  const i=l.querySelector('input[type=file]');i.files=dt.files;i.dispatchEvent(new Event('change',{bubbles:true}));await nap(300);
}
function ver(ok,msg,det=''){if(ok){NOK++;log('✔',msg)}else{NFALLA++;log('✘ FALLA',msg+(det?' · '+det:''))}return ok}
async function caso(id,titulo,fn){
  CASO=id+' · '+titulo;log('— caso —',titulo);
  try{await fn()}catch(e){NFALLA++;log('✘ FALLA','se detuvo: '+e.message);const p=pantalla();
    log('pantalla',(p.vista+' · '+p.titulos.slice(0,3).join(' / ')+' · BOTONES: '+p.botones.filter(b=>!/Reportar mejora|^Inicio$|Guía|Mejoras rep|Reiniciar|Inventario ▾|Compras ▾/.test(b)).join(' | ')+' · CAMPOS: '+p.campos.filter(c=>!/^Almacén Almac|^Usuario Due/.test(c)).join(' ; ')))}
  /* el caso debe terminar con todo cerrado; si no, se anota y se cierra (solo para poder seguir con el siguiente) */
  if(S.modals.length||capa()!==document.querySelector('.app'))log('nota','quedó abierto: '+(capa().querySelector('h2,.wt,h1')?.innerText||capa().className).slice(0,80));
  for(let i=0;i<6&&S.modals.length;i++){S.modals.pop();render()}
  if(capa()!==document.querySelector('.app')){S.view='inicio';S.pf=null;S.cf=null;render()}
  await nap();
}
/* para explorar: describe la capa de arriba (títulos, botones, campos, tablas) */
function pantalla(en){
  const R=en||capa(),o={vista:S.view,capa:R.className||R.id};
  o.titulos=[...R.querySelectorAll('h1,h2,h3,.dh h2,.wt')].filter(vis).map(e=>e.innerText.trim()).slice(0,12);
  o.botones=[...new Set([...R.querySelectorAll(CLIC)].filter(vis).map(e=>(e.disabled?'(apagado) ':'')+(e.innerText.trim()||e.getAttribute('aria-label')||e.title||'?').replace(/\s+/g,' ').slice(0,40)))].slice(0,70);
  o.campos=[...R.querySelectorAll('input,select,textarea')].filter(vis).map(e=>{const l=e.closest('label.f,div.f,.cq-fr')?.querySelector('span')?.innerText||e.getAttribute('aria-label')||e.placeholder||e.closest('label')?.innerText||e.dataset.b||'?';
    return l.replace(/\s+/g,' ').slice(0,40)+' ['+(e.type||e.tagName)+(e.tagName==='SELECT'?': '+[...e.options].map(o=>o.text).slice(0,8).join('|'):'')+(e.dataset.b?' '+e.dataset.b:'')+']='+String(e.type==='checkbox'?e.checked:e.value).slice(0,30)});
  o.tablas=[...R.querySelectorAll('table')].filter(vis).map(t=>[...t.rows].slice(0,4).map(r=>r.innerText.replace(/\s+/g,' ').slice(0,160)));
  return o;
}
function datosDemo(){const d={};DEMO_CLAVES.forEach(k=>d[k]=clone(S[k]));return d}
async function correr(){
  const f=new URLSearchParams(location.search).get('fase');
  try{if(f&&FASES[f])await FASES[f]()}catch(e){log('✘ FALLA','la fase se detuvo: '+e.message)}
  const out={fase:f,hoy:HOY,ok:NOK,fallas:NFALLA,errores:ERR,log:LOG,datos:datosDemo(),extra:window.EXTRA||null};
  const b=btoa(unescape(encodeURIComponent(JSON.stringify(out))));
  const p=document.createElement('pre');p.id='OUT';p.textContent=b;document.body.appendChild(p);
}
setTimeout(correr,50);
