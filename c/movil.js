/* Maqueta C · c/movil.js (10-dic-2026) — mejoras de celular de la revisión UX (revision_ux_c/REVISION_UX_UI.md, B1).
   En pantallas de hasta 600 px los filtros de cada lista (desplegables, fecha, segmentos) se pliegan detrás de un botón
   «Filtros (n)», que dice cuántos desplegables están activos y el período elegido; el buscador queda siempre a la vista.
   En pantallas más grandes el botón no se ve y nada cambia. Los estilos están en c/movil.css. Va después de c/menu.js. */
const FX={};
const fxZonas=()=>[...document.querySelectorAll('#view>.tbar,#view>.bar')];
function fxPrep(){
  const v=document.querySelector('#view');if(!v)return;
  v.querySelectorAll('.fxb').forEach(b=>b.remove());
  const Z=fxZonas(),plegables=Z.flatMap(z=>[...z.querySelectorAll('select,label.cld,.seg')]);
  if(!plegables.length){v.classList.remove('fx-c');return}
  const abierto=!!FX[S.view];v.classList.toggle('fx-c',!abierto);
  const n=Z.flatMap(z=>[...z.querySelectorAll('select')]).filter(s=>s.selectedIndex>0).length;
  const ps=v.querySelector('#view>.bar.clf select.cl-per'),per=ps?(ps.selectedIndex>0?ps.selectedOptions[0].text.replace('…',''):''):v.querySelector('#view>.bar.clf .seg button.on')?.textContent.trim();
  const b=document.createElement('button');b.type='button';b.className='btn fxb'+(n?' on':'');b.dataset.a='fxTog';b.setAttribute('aria-expanded',String(abierto));
  b.textContent=abierto?'Ocultar filtros ▴':`Filtros${n?' ('+n+')':''}${per?' · '+per:''} ▾`;
  const q=Z.map(z=>z.querySelector('input[type=search]')).find(Boolean);
  const z0=Z.find(z=>!z.classList.contains("clf"));
  // si antes del buscador hay un botón principal (p. ej. «+ Nueva compra»), «Filtros» va a su lado y el buscador baja a una fila entera
  const pri=q&&[...q.parentElement.children].slice(0,[...q.parentElement.children].indexOf(q)).some(e=>e.matches(".btn.pri"));
  if(q&&pri){q.before(b);q.classList.add("fxw")}else if(q)q.after(b);else if(z0)z0.append(b);else Z[0].before(b);
}
A.fxTog=()=>{FX[S.view]=!FX[S.view]};
{const f0=render;render=function(){f0();fxPrep()}}
