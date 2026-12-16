/* Maqueta C · c/detalles.js (10-dic-2026) — B3 de la revisión UX (revision_ux_c/REVISION_UX_UI.md).
   Si la barra de una lista tiene botones apagados porque no hay nada marcado, al lado aparece
   «Marca una compra para usar estos botones». El sustantivo sale del subtítulo de la pantalla
   («Marca un proveedor…», «Marca un pago…»). En el celular no se ve porque ahí esos botones se ocultan.
   Estilos en c/detalles.css. Va después de c/movil.js. */
function selHint(){
  document.querySelectorAll('#view .selh').forEach(e=>e.remove());
  if(document.querySelector('#view table :is(input[type=checkbox],input[type=radio]):checked'))return;
  const dm=document.querySelector('#view [data-marca]')?.dataset.marca,m=dm?dm.match(/(una?) (.+)/):(document.querySelector('#view .sub')?.textContent||'').match(/Marca (una?) ([a-záéíóúñ]+)/i);
  for(const tb of document.querySelectorAll('#view>.tbar')){
    const off=[...tb.querySelectorAll(':scope>.btn:disabled')];if(!off.length)continue;
    const s=document.createElement('span');s.className='selh';
    s.textContent=`Marca ${m?m[1].toLowerCase()+' '+m[2]:'una fila de la lista'} para usar ${off.length>1?'estos botones':'este botón'}`;
    off[off.length-1].after(s);
  }
}
{const f0=render;render=function(){f0();selHint()}}
