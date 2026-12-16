/* Ancho de columnas a gusto (prueba). Un botón discreto sobre cada lista; los anchos se guardan
   en este navegador por pantalla y por juego de columnas («Con productos» y «Resumido» van aparte). */
const ANCH={edit:false,k:'mr.anchos'};
const anchLeer=()=>{try{return JSON.parse(localStorage.getItem(ANCH.k))||{}}catch(e){return {}}};
const anchGuardar=o=>{try{localStorage.setItem(ANCH.k,JSON.stringify(o))}catch(e){}};
const anchCab=t=>[...t.tHead.rows[0].cells];
const anchClave=t=>S.view+'|'+anchCab(t).map(th=>th.innerText.trim()).join('|');
/* En el celular las listas se vuelven tarjetas: ahí no se ajusta nada. */
const anchTablas=()=>matchMedia('(max-width:700px)').matches?[]:
  [...document.querySelectorAll('#view .scroll>table.tbl')].filter(t=>t.tHead?.rows.length===1&&anchCab(t).length>=4);
function anchAplicar(t,w){
  anchCab(t).forEach((th,i)=>{th.style.width=th.style.minWidth=th.style.maxWidth=w[i]+'px'});
  Object.assign(t.style,{tableLayout:'fixed',width:w.reduce((a,b)=>a+b,0)+'px',minWidth:'0'});
  t.classList.add('anch-fijo');
}
function anchManijas(t,k){
  const ths=anchCab(t);
  let w=anchLeer()[k];
  if(!w||w.length!==ths.length){w=ths.map(th=>Math.round(th.getBoundingClientRect().width));anchAplicar(t,w)}
  t.classList.add('anch-edit');
  const guardar=()=>{const g=anchLeer();g[k]=w;anchGuardar(g)};
  ths.forEach((th,i)=>{
    if(getComputedStyle(th).position==='static')th.style.position='relative';
    const h=document.createElement('span');
    Object.assign(h,{className:'anch-h',tabIndex:0,title:'Arrastra para cambiar el ancho · flechas ← →'});
    h.setAttribute('role','separator');h.setAttribute('aria-orientation','vertical');
    h.setAttribute('aria-label','Ancho de la columna '+(th.innerText.trim()||i+1));
    h.addEventListener('pointerdown',e=>{
      e.preventDefault();e.stopPropagation();
      try{h.setPointerCapture(e.pointerId)}catch(_){}
      const x0=e.clientX,w0=w[i];
      const mover=ev=>{w[i]=Math.max(36,Math.round(w0+ev.clientX-x0));anchAplicar(t,w)};
      const soltar=()=>{['pointermove','pointerup','pointercancel'].forEach((n,j)=>h.removeEventListener(n,j?soltar:mover));guardar()};
      h.addEventListener('pointermove',mover);h.addEventListener('pointerup',soltar);h.addEventListener('pointercancel',soltar);
    });
    h.addEventListener('keydown',e=>{
      const d={ArrowLeft:-10,ArrowRight:10}[e.key];if(!d)return;
      e.preventDefault();w[i]=Math.max(36,w[i]+d);anchAplicar(t,w);guardar();
    });
    h.addEventListener('click',e=>e.stopPropagation());
    th.appendChild(h);
  });
}
/* El botón va al final de la última fila de filtros sobre la tabla, sin agregar filas nuevas. */
const anchFila=sc=>{let e=sc.previousElementSibling;for(let i=0;i<4&&e;i++,e=e.previousElementSibling)if(e.matches('.bar,.tbar'))return e;return null};
function anchMarcar(){
  const g=anchLeer();
  anchTablas().forEach((t,n)=>{
    const k=anchClave(t),w=g[k],fila=anchFila(t.parentElement);
    if(w?.length===anchCab(t).length)anchAplicar(t,w);
    const caja=document.createElement(fila?'span':'div');caja.className=fila?'anch-en':'anch-en anch-bar';
    caja.innerHTML=ANCH.edit?`<span class="hint" title="Arrastra el borde derecho de cada título. También con las flechas ← →.">Arrastra los bordes</span>
      <button class="btn sm" data-a="anchRest" data-id="${n}">Restablecer</button><button class="btn sm pri" data-a="anchListo">Listo</button>`
      :`<button class="anch-btn" data-a="anchEditar" title="Ajustar el ancho de las columnas">⇔ Ancho de columnas${w?' · ajustado':''}</button>`;
    if(fila)fila.appendChild(caja);else t.parentElement.before(caja);
    if(ANCH.edit)anchManijas(t,k);
  });
}
/* Redibujar crea la tabla de nuevo: guardamos dónde estaba la persona (arriba/abajo y a los lados)
   para dejarla en la misma fila al entrar, terminar o restablecer. */
function anchPos(){ANCH.pos={y:scrollY,L:anchTablas().map(t=>[t.parentElement.scrollLeft,t.parentElement.scrollTop])}}
function anchVolver(){
  const p=ANCH.pos;ANCH.pos=null;if(!p)return;
  anchTablas().forEach((t,i)=>{const s=p.L[i];if(s){t.parentElement.scrollLeft=s[0];t.parentElement.scrollTop=s[1]}});
  if(scrollY!==p.y)scrollTo(0,p.y);
}
A.anchEditar=()=>{anchPos();ANCH.edit=true};
A.anchListo=()=>{anchPos();ANCH.edit=false};
A.anchRest=t=>{const tb=anchTablas()[+t.dataset.id];if(!tb)return;anchPos();const g=anchLeer();delete g[anchClave(tb)];anchGuardar(g);toast('Anchos automáticos otra vez.')};
{const r0=render;render=function(){r0.apply(this,arguments);if(ANCH.edit&&S.modals.length)ANCH.edit=false;anchMarcar();anchVolver()}}
