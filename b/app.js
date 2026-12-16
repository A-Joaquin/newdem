/* Maqueta B · app.js — avisos, pintar (render), eventos y arranque · va al final.
   Se carga en orden desde b-combinada.html; todos los archivos comparten el ámbito global. */
/* ---------- avisos ---------- */
function conf(title,html,ok,okTxt){S.modals.push({type:'conf',title,html,ok,okTxt})}
M.conf=m=>({title:m.title,body:m.html,foot:`<button class="btn" data-a="close">Volver</button><button class="btn pri" data-a="confOk">${esc(m.okTxt)}</button>`});
M.aviso=m=>({title:m.title,cls:'sm',body:m.html,foot:`<button class="btn" data-a="close">Cerrar</button>${m.extra||''}`});
A.confOk=()=>{const m=S.modals.pop();A[m.ok]()};
A.close=()=>{S.modals.pop()};
let tt;
function toast(msg){S.toast=msg;clearTimeout(tt);tt=setTimeout(()=>{S.toast=null;$('#toast').innerHTML=''},4200)}

/* ---------- pintar ---------- */
function barra(){
  const pend=S.cps.filter(x=>x.estado==='PENDIENTE'&&x.alm===S.alm).length;
  return `<label>Almacén <select data-b="alm" data-on="alm">${opts(S.alms.map(a=>[a.id,a.n]),S.alm)}</select></label><label>Usuario <select data-b="rol" data-on="rol">${opts(Object.entries(ROL),S.rol)}</select></label>${vSelector()}${pend?`<span class="ch wait">${pend} bajada${pend===1?'':'s'} de precio espera${pend===1?'':'n'} al dueño</span>`:''}<span class="grow"></span><button class="btn sm mjb" data-a="mej" title="Cuéntanos qué te costó o qué cambiarías en esta pantalla">${MJI} Reportar mejora</button><button class="btn sm" data-a="guia" aria-expanded="${S.guia}">Guía para principiantes</button>`;
}
ON.alm=t=>{S.alm=+S.alm;const busy=(['prod','rev'].includes(S.view)&&S.pf?.dirty)||(['lleg','rev'].includes(S.view)&&S.lg?.dirty);if(busy){toast('Termina o descarta este registro antes de cambiar de almacén.');S.alm=S._alm||S.alm;return}if(S.view==='prod'&&S.pf?.id)S.pf=loadPf(S.pf.id)};
function render(){
  const ae=document.activeElement,key=ae&&(ae.id?'#'+ae.id:ae.dataset?.b?'[data-b="'+ae.dataset.b+'"]':null);
  let ss=null;try{ss=ae&&ae.selectionStart!=null?[ae.selectionStart,ae.selectionEnd]:null}catch{}
  const keep=[...document.querySelectorAll('.dbd')].map(el=>el.scrollTop);
  S._alm=S.alm;
  const grp=viewGroup(S.view),bs=S.compras.filter(c=>c.estado==='BORRADOR').length;
  $('#nav').innerHTML=navHTML();
  $('#top').innerHTML=barra();
  const wv=WINV[S.view],wk=S.view+'|'+(S.pf?.step||'')+'|'+S.ptab,wb=$('#win .wbody'),wtop=wb?wb.scrollTop:0;
  $('#view').innerHTML=V[wv?baseV():S.view]();
  $('#win').innerHTML=wv?`<div class="wov"><div class="win" role="dialog" aria-modal="true" aria-label="${esc(wTitle())}"><div class="wbar"><span class="wt">${esc(wTitle())}</span><span class="grow"></span><button class="btn sm mjw-b" data-a="mej" title="Cuéntanos qué te costó o qué cambiarías en este paso">${MJI} Reportar mejora</button><button class="x" data-a="winClose" aria-label="Cerrar ventana" title="Cerrar (Esc)">×</button></div><div class="wbody">${V[S.view]()}</div></div></div>`:'';
  {const nb=$('#win .wbody');if(nb&&wk===S._wk)nb.scrollTop=wtop;S._wk=wk}
  $('#drawer').innerHTML=drawer();
  $('#mods').innerHTML=S.modals.map((m,i)=>{const r=M[m.type](m);return `<div class="ov" style="z-index:${20+i}"><div class="dlg ${r.cls||''}" role="dialog" aria-modal="true" aria-label="${esc(r.title)}"><div class="dh"><h2>${esc(r.title)}</h2>${m.type!=='mej'&&m.type!=='conf'?`<button class="mj" data-a="mej" title="Reportar mejora en esta ventana" aria-label="Reportar mejora en: ${esc(r.title)}">${MJI}</button>`:''}<button class="x" data-a="close" aria-label="Cerrar">×</button></div><div class="dbd">${r.body}</div><div class="df">${r.foot}</div></div></div>`}).join('');
  document.querySelectorAll('.dbd').forEach((el,i)=>{if(keep[i])el.scrollTop=keep[i]});
  mjInject();
  document.body.classList.toggle('lock',S.modals.length>0||!!WINV[S.view]);
  $('#toast').innerHTML=S.toast?`<div class="toast" role="status">${esc(S.toast)}</div>`:'';
  const fsel=S.focus||key;S.focus=null;
  if(fsel){const all=document.querySelectorAll(fsel),el=all[all.length-1];if(el&&el!==document.activeElement){S._rf=true;el.focus({preventScroll:true});S._rf=false;if(ss&&key===fsel)try{el.setSelectionRange(ss[0],ss[1])}catch{}}}
}
function setp(path,v){const k=path.split('.');let o=S;for(let i=0;i<k.length-1;i++)o=o[k[i]];o[k[k.length-1]]=v}
document.addEventListener('click',e=>{const t=e.target.closest('[data-a]');if(!t||t.disabled)return;if(t.tagName==='A')e.preventDefault();const f=A[t.dataset.a];if(f){f(t,e);render()}});
document.addEventListener('input',e=>{
  const t=e.target,p=t.dataset.b;if(p==null)return;
  setp(p,t.type==='checkbox'?t.checked:t.value);
  if(p!=='cf.q'&&p!=='of.q')dirtyFor(p);
  if(t.dataset.on)ON[t.dataset.on](t);
  render();
});
document.addEventListener('keydown',e=>{
  const t=e.target;
  if(e.key==='Enter'&&t.id==='cf-q'){e.preventDefault();const q=norm(S.cf.q);if(!q)return;const p=S.prods.find(x=>x.tipo==='PRODUCTO'&&x.activo&&(norm(x.n).includes(q)||String(x.cod).includes(q)));if(p)addLine(p);else A.cNew();render();return}
  if(e.key==='Escape'){if(S.modals.length){S.modals.pop();render()}else if(S.dropOpen||S.nm){S.dropOpen=null;S.nm=false;render()}else if(S.guia){S.guia=false;render()}else if(S.view==='compra'&&S.cf.q){S.cf.q='';render()}else if(WINV[S.view]){A.winClose();render()}}
});
$('#reset').addEventListener('click',()=>{seed();render();toast('Datos de ejemplo cargados de nuevo.')});
seed();render();
/* lista de recientes al tocar un buscador; se cierra al tocar fuera. Imagen: se lee del archivo elegido en la PC */
document.addEventListener('focusin',e=>{const d=e.target.dataset?.drop;if(d&&!S._rf&&S.dropOpen!==d){S.dropOpen=d;render()}});
document.addEventListener('click',e=>{let r=false;if(S.dropOpen&&!e.target.closest('.drop')){S.dropOpen=null;r=true}if(S.nm&&!e.target.closest('.nwrap')){S.nm=false;r=true}if(r)render()});
document.addEventListener('change',e=>{const t=e.target,p=t.dataset?.img;if(!p||!t.files?.[0])return;const fr=new FileReader();fr.onload=()=>{setp(p,fr.result);dirtyFor(p);render()};fr.readAsDataURL(t.files[0])});
