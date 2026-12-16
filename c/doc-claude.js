/* Demo · c/doc-claude.js — formato «Propuesta de Claude» para los documentos de venta (nota de venta, nota de entrega,
   cotización, devolución, recibo y estado de cuenta). Usa el modelo común docModelo() de c/documentos.js y solo dibuja.
   Idea: lo primero que se lee es QUÉ documento es, A QUIÉN y CUÁNTO; un dato clave por tipo va destacado arriba a la
   derecha (total, saldo y vencimiento, validez, lo cobrado…). Se imprime bien en blanco y negro y se lee en el celular. */
{
const dcE=v=>esc(v==null?'':String(v));
const dcMonto=v=>typeof v==='number'?fm(v):dcE(v);
const dcDato=(D,re)=>(D.find(([l])=>re.test(l))||[])[1]||'';
/* el dato destacado de cada tipo */
function dcDestacado(m){
  const fuerte=(m.totales||[]).find(t=>t[2])||(m.totales||[]).at(-1),D=m.datos||[];
  const linea=(et,val,sub)=>`<div class="dc-key"><span>${dcE(et)}</span><b>${val}</b>${sub?`<i>${sub}</i>`:''}</div>`;
  if(!fuerte)return '';
  const v=dcMonto(fuerte[1]),bs=/^Bs/.test(String(fuerte[1]))||m.tipo==='entrega'?'':'Bs ';
  if(m.tipo==='cot'){const ve=dcDato(D,/^vence|validez/i);return linea('Total cotizado',bs+v,ve?'Válida hasta '+dcE(ve):'')}
  if(m.tipo==='venta'){const sal=(m.totales||[]).find(t=>/^saldo/i.test(t[0])),ve=dcDato(D,/^vence/i);
    return linea('Total',bs+v,sal&&+String(sal[1]).replace(/[^\d,]/g,'').replace(',','.')>0?`Saldo Bs ${dcMonto(sal[1]).replace(/^Bs\s*/,'')}${ve?' · vence '+dcE(ve):''}`:'')}
  if(m.tipo==='entrega')return linea(fuerte[0],v,'');
  return linea(fuerte[0],bs+v,'');
}
function dcTabla(m){
  const C=m.cols||[];if(!C.length)return '';
  const al=c=>c.al==='r'?' class="r"':c.al==='c'?' class="c"':'';
  return `<table class="dc-items"><colgroup>${C.map(c=>`<col${c.w?` style="width:${dcE(c.w)}"`:''}>`).join('')}</colgroup>
    <thead><tr>${C.map(c=>`<th${al(c)}>${dcE(c.t)}</th>`).join('')}</tr></thead>
    <tbody>${(m.filas||[]).map(f=>`<tr>${C.map(c=>`<td${al(c)}>${dcE(f[c.k])}</td>`).join('')}</tr>`).join('')||`<tr><td colspan="${C.length}" class="c">Sin movimientos.</td></tr>`}</tbody></table>`;
}
function dcRender(m){
  const e=m.emisor||{},c=m.cliente||{},D=(m.datos||[]).filter(([,v])=>v!==''&&v!=null);
  const quien={cobro:'Recibimos de',entrega:'Entregar a',dev:'Devuelve',cuenta:'Cliente'}[m.tipo]||'Cliente';
  const cli=[c.razon&&c.razon!==c.n?c.razon:'',c.doc&&'NIT/CI '+c.doc,c.codigo&&'Código '+c.codigo].filter(Boolean),
    con=[c.cel&&'Cel. '+c.cel,c.tel&&'Tel. '+c.tel,c.correo].filter(Boolean);
  const emp=[e.nit&&'NIT '+e.nit,e.dir,[e.cel&&'Cel. '+e.cel,e.tel&&'Tel. '+e.tel].filter(Boolean).join(' · '),e.ciudad].filter(Boolean);
  const tot=(m.totales||[]).map(([l,v,f])=>`<div class="${f?'dc-tf':''}"><span>${dcE(l)}</span><b>${dcMonto(v)}</b></div>`).join('');
  const pagos=(m.pagos||[]).filter(p=>p&&p[0]);
  return `<article class="pdf fmt-claude">${m.sello?`<div class="pd-stamp">${dcE(m.sello)}</div>`:''}
  <header class="dc-hd">
    <div class="dc-emp">${typeof LOGO!=='undefined'?`<div class="dc-logo">${LOGO}</div>`:''}<div><b class="dc-en">${dcE(e.n)}</b>
      ${emp.map(x=>`<span>${dcE(x)}</span>`).join('')}${e.sucursal?`<span class="dc-suc">${dcE(e.sucursal)}</span>`:''}</div></div>
    <div class="dc-doc"><span class="dc-t">${dcE(m.titulo)}</span><b class="dc-n">${dcE(m.num)}</b>
      <span>${dcE(m.fecha)}${m.hora?' · '+dcE(m.hora):''}</span></div>
  </header>
  <section class="dc-top">
    <div class="dc-cli"><span class="dc-l">${quien}</span><b>${dcE(c.n)||'Sin nombre'}</b>
      ${cli.length?`<span>${cli.map(dcE).join(' · ')}</span>`:''}${c.dir?`<span>${dcE(c.dir)}</span>`:''}${con.length?`<span>${con.map(dcE).join(' · ')}</span>`:''}</div>
    ${dcDestacado(m)}
  </section>
  ${D.length?`<dl class="dc-datos">${D.map(([l,v])=>`<div><dt>${dcE(l)}</dt><dd>${dcE(v)}</dd></div>`).join('')}</dl>`:''}
  ${dcTabla(m)}
  <section class="dc-pie">
    <div class="dc-izq">${m.son?`<p class="dc-son">${dcE(m.son)}</p>`:''}
      ${pagos.length?`<div class="dc-pagos"><span class="dc-l">${m.tipo==='dev'?'Reembolso':'Pago'}</span>${pagos.map(([t,v,d])=>`<div><span>${dcE(t)}</span><b>${v===''||v==null?'':'Bs '+dcMonto(v).replace(/^Bs\s*/,'')}</b>${d?`<i>${dcE(d)}</i>`:''}</div>`).join('')}</div>`:''}
      ${(m.notas||[]).filter(Boolean).map(n=>`<p class="dc-nota">${dcE(n)}</p>`).join('')}</div>
    ${tot?`<div class="dc-tot">${tot}</div>`:''}
  </section>
  ${(m.firmas||[]).length?`<div class="dc-firmas">${m.firmas.map(f=>`<span>${dcE(f)}</span>`).join('')}</div>`:''}
  <footer class="dc-ft">${m.pie?`<span>${dcE(m.pie)}</span>`:''}<span>Gracias por su preferencia</span></footer>
</article>`;
}
if(typeof DOC_FMT!=='undefined')DOC_FMT.claude={n:'Propuesta de Claude',render:dcRender};
}
