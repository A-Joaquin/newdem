/* Maqueta C · c/extras.js — mejoras pendientes de la tabla de compras_siesam/index.html (10-dic-2026):
   #8  pagos: método Cheque y foto del comprobante de pago (también en el pago múltiple; se ve en las listas y en el recibo);
   #11 foto del documento de la compra con la cámara del celular, y en Inicio «Falta foto del documento»;
   #12 planilla corta: descuento por producto y gastos externos solo si se piden (el lote ya salía solo si el producto lo pide);
   #13 junto al costo: ▲/▼ % frente a la última vez (el aviso de costo raro y el precio recomendado ya estaban);
   #14 «Copiar sus productos» de la última compra al mismo proveedor;
   #15 si es factura: crédito fiscal 13 % y costo sin IVA (informativo);
   #16 pedido sugerido según lo que salió en 30 o 60 días (ventas de ejemplo en los datos) y la orden por WhatsApp;
   #17 está en c/inicio.js: el Inicio ya no suma unidades de productos distintos.
   Va después de c/proveedores.js y antes de b/app.js. */

/* ---------- fotos: se achican a 1200 px (JPEG) para que no pesen; sirven para la compra y para los pagos ---------- */
MP.CHEQUE='Cheque';
ORIG.VENTA='Venta';
const getp=p=>p.split('.').reduce((o,k)=>o?.[k],S);
const fotoIn=(path,val,lbl='Tomar foto',ver='fotoVer')=>`<div class="cx-foto">${val?`<button type="button" class="cx-fimg" data-a="${ver}" data-p="${path}" aria-label="Ver la foto"><img src="${val}" alt=""></button>`:''}<label class="btn sm cx-fbtn"><input type="file" accept="image/*" capture="environment" data-foto="${path}">${val?'Cambiar foto':'📷 '+lbl}</label>${val?`<button type="button" class="link" data-a="fotoDel" data-p="${path}">Quitar</button>`:''}</div>`;
const fotoMini=fp=>fp?` <button type="button" class="cx-fm" data-a="fotoVer" data-p="${fp}" title="Ver la foto del comprobante" aria-label="Ver la foto del comprobante">📷</button>`:'';
const fotoCompra=p=>{const x=p.match(/^compras\.(\d+)\.foto$/);return x?S.compras[+x[1]]:null};
function fotoSet(p,v){setp(p,v);if(p.startsWith('cf.')&&S.cf)S.cf.dirty=true;const c=fotoCompra(p);if(c)logC(c,v?'Se agregó la foto del documento':'Se quitó la foto del documento');render();if(v)toast('Foto guardada.')}
document.addEventListener('change',e=>{const t=e.target,p=t.dataset?.foto,f=t.files?.[0];if(!p||!f)return;
  const url=URL.createObjectURL(f),im=new Image();
  im.onload=()=>{const k=Math.min(1,1200/Math.max(im.width,im.height)),cv=document.createElement('canvas');cv.width=Math.round(im.width*k);cv.height=Math.round(im.height*k);
    cv.getContext('2d').drawImage(im,0,0,cv.width,cv.height);URL.revokeObjectURL(url);fotoSet(p,cv.toDataURL('image/jpeg',.72))};
  im.onerror=()=>{URL.revokeObjectURL(url);toast('No se pudo leer la foto.')};im.src=url});
A.fotoVer=t=>{S.modals.push({type:'foto',p:t.dataset.p})};
A.fotoDel=t=>fotoSet(t.dataset.p,'');
M.foto=m=>({title:'Foto del comprobante',cls:'lg',body:`<div class="cx-fver">${getp(m.p)?`<img src="${getp(m.p)}" alt="Foto del comprobante">`:'<p class="empty">Ya no hay foto.</p>'}</div>`,foot:'<button class="btn" data-a="close">Cerrar</button>'});

/* #11 la foto pasa de la planilla a la compra; en la compra registrada se toma o se cambia */
{const f0=confirmarCompra;confirmarCompra=function(c,o){const n0=S.compras.length,r=f0(c,o),x=(c.id&&S.compras.find(y=>y.id===c.id))||(S.compras.length>n0?S.compras[S.compras.length-1]:null);if(x&&c.foto)x.foto=c.foto;return r}}
{const f0=V.compraVer;V.compraVer=()=>{const h=f0(),c=S.compras.find(x=>x.id===S.cid);if(!c||c.estado==='ANULADA')return h;
  const sec=`<section class="sec no-print cx-fsec"><h2>Foto del documento</h2>${fotoIn('compras.'+S.compras.indexOf(c)+'.foto',c.foto,'Tomar foto del documento')}${c.foto?'':'<span class="hint">Sin foto: queda pendiente en Inicio. Sirve para comprobar lo que se registró.</span>'}</section>`;
  return h.replace('<article class="paper"',sec+'<article class="paper"')}}
const sinFoto=()=>S.compras.filter(c=>!esSaldoAnt(c)&&c.estado==='VIGENTE'&&c.tc!=='OTRO'&&!c.foto&&c.fecha>=addD(HOY,-30));

/* #12 planilla corta, #13 costo frente a la última vez y #14 copiar la última compra del proveedor */
const ultCompra=pid=>S.compras.filter(c=>!esSaldoAnt(c)&&c.estado==='VIGENTE'&&String(c.prov)===String(pid)).sort((a,b)=>a.fecha<b.fecha?1:a.fecha>b.fecha?-1:b.id-a.id)[0];
{const f0=cfProdsHTML;cfProdsHTML=function(c,k){let h=f0(c,k);
  const conD=c.lines.some(l=>num(l.desc)>0),verD=c.verDesc||conD;
  h=h.replace(/(<input class="n" inputmode="decimal" data-b="cf\.lines\.(\d+)\.costo"[^>]*>)/g,(s0,inp_,i)=>{const x=k.L.find(y=>y.i===+i);if(!x)return s0;const u=paBase(x.p.id,c.alm,c).ult;if(!(u>0&&x.cu>0))return s0;
    const d=(x.cu-u)/u*100;return inp_+(Math.abs(d)<.5?'<span class="cx-dc">igual que la última vez</span>':`<span class="cx-dc ${d>0?'up':'dn'}">${d>0?'▲':'▼'} ${fm(Math.abs(d),0)} % vs la última vez</span>`)});
  if(!verD)h=h.replace('<table class="tbl stack cmp">','<table class="tbl stack cmp cx-nd">');
  const ult=!k.ed&&c.prov&&!c.lines.length?ultCompra(c.prov):null;
  h=h.replace(/(<h2>Productos de esta compra[\s\S]*?)<\/h2>/,`$1${conD?'':` <button type="button" class="link cx-tg" data-a="cxVerDesc">${verD?'Quitar descuento por producto':'+ Descuento por producto'}</button>`}</h2>${ult?`<p class="note info cx-copy">La última compra a ${esc(PV(c.prov).n)} fue la ${ult.num} del ${fd(ult.fecha)}: ${sN(ult.lines.length,'producto')}. <button type="button" class="btn sm" data-a="cxCopiar" data-id="${ult.id}">Copiar sus productos</button></p>`:''}`);
  if(!c.gastos.length&&!c.verG)h=h.replace(/<aside class="sec gbox gside"[\s\S]*<\/aside>/,'<aside class="sec gbox gside cx-gmin" aria-label="Gastos externos de la compra"><button type="button" class="btn" data-a="cxVerG">+ Gastos externos</button><span class="hint">Flete, transporte, estibaje… solo si hubo.</span></aside>');
  return h}}
A.cxVerDesc=()=>{S.cf.verDesc=!S.cf.verDesc};
A.cxVerG=()=>{S.cf.verG=true};
A.cxCopiar=t=>{const o=S.compras.find(x=>x.id==t.dataset.id);if(!o)return;const L=(o.src||o).lines.map(l=>({...clone(l),q:inp(num(l.q)),costo:inp(num(l.costo)),lote:'',venc:'',okRaro:false}));
  S.cf.lines=L;S.cf.dirty=true;toast(`Se copiaron ${sN(L.length,'producto')} con los costos de la ${o.num}: ajusta cantidades y costos.`)};

/* #15 factura: el 13 % es crédito fiscal; el costo sin IVA es lo que de verdad cuesta si la empresa usa el crédito fiscal */
const ivaDe=t=>{const cf=r2(t*.13);return{cf,neto:r2(t-cf)}};
const ivaKv=t=>{const v=ivaDe(t);return `<span>Crédito fiscal IVA 13 % <i class="cx-iva" title="Si la empresa declara el crédito fiscal, el costo verdadero es sin IVA">informativo</i></span><b>${fm(v.cf)}</b><span>Costo sin IVA</span><b>${fm(v.neto)}</b>`};
{const f0=V.compra;V.compra=()=>{const h=f0(),c=S.cf;if(c?.tc!=='FACTURA')return h;const t=cc(c).total;return t>0?h.replace(/<span>Total al proveedor<\/span><b>[^<]*<\/b>/,s0=>s0+ivaKv(t)):h}}
{const f0=V.compraVer;V.compraVer=()=>{const h=f0(),c=S.compras.find(x=>x.id===S.cid);return c&&c.tc==='FACTURA'&&c.total>0?h.replace(/<span>Saldo<\/span><b>[^<]*<\/b>/,s0=>s0+ivaKv(c.total)):h}}

/* #16 ventas de ejemplo (salidas) en los últimos 60 días, para sugerir el pedido; solo en la C */
{const f0=seed;seed=function(){f0();let s=11,nv=0;const rnd=()=>(s=s*16807%2147483647)/2147483647,al=S.alms[0].id;
  S.prods.filter(p=>p.tipo==='PRODUCTO'&&p.activo&&!p.lote).forEach(p=>{const pa=PA(p.id,al);if(!pa||!(pa.stock>=2))return;
    const last=S.movs.filter(m=>m.pid===p.id&&m.alm===al).reduce((a,m)=>m.fecha>a?m.fecha:a,''),d0=[addD(HOY,-58),last?addD(last,1):''].sort().pop(),span=diasEntre(d0,HOY);if(span<2)return;
    const tot=Math.floor(pa.stock*(.3+rnd()*.45)),n=Math.min(span,2+Math.floor(rnd()*4));if(tot<1)return;
    const F=Array.from({length:n},()=>addD(d0,Math.floor(rnd()*span))).sort();let left=tot;
    F.forEach((f,j)=>{const q=j===n-1?left:Math.min(left,Math.max(1,Math.round(tot/n*(.6+rnd()*.8))));if(q<=0)return;left-=q;salida(p,al,q,pa.prom,{fecha:f,tipo:'VENTA',doc:'V-'+pad(++nv)})})})}}

/* #16 pedido sugerido: lo que salió en 30/60 días (o el mínimo, si es mayor) menos lo que hay; arma la orden de compra */
const salioDe=(pid,alm,dias)=>{const d0=addD(HOY,-dias);return r2(S.movs.filter(m=>m.pid===pid&&m.alm==alm&&['VENTA','ANU_VENTA','EDIT_VENTA','DEV_VENTA'].includes(m.tipo)&&m.fecha>d0).reduce((a,m)=>a-m.q,0))};
const provDeProd=pid=>S.compras.filter(c=>!esSaldoAnt(c)&&c.estado==='VIGENTE'&&c.lines.some(l=>l.pid===pid)).sort((a,b)=>a.fecha<b.fecha?1:-1)[0]?.prov;
function sugeridos(m){return S.prods.filter(p=>p.tipo==='PRODUCTO'&&p.activo).map(p=>({p,pv:provDeProd(p.id)})).filter(x=>!m.prov||String(x.pv)===String(m.prov)).map(x=>{const pa=PA(x.p.id),st=pa?.stock||0,sal=salioDe(x.p.id,S.alm,+m.dias),min=pa?.min||0;
  return{...x,pa,st,sal,min,sug:Math.max(0,Math.ceil(Math.max(sal,min)-st))}}).filter(x=>x.sal>0||x.sug>0).sort((a,b)=>b.sug-a.sug||b.sal-a.sal)}
const pedQ=(m,x)=>m.q[x.p.id]!=null?m.q[x.p.id]:(x.sug?String(x.sug):'');
A.pedOpen=()=>{S.modals.push({type:'pedido',prov:'',dias:'30',q:{}})};
M.pedido=m=>{const i=S.modals.indexOf(m),L=sugeridos(m),n=L.filter(x=>num(pedQ(m,x))>0).length;
  const rows=L.map(x=>{const v=pedQ(m,x);return `<tr${num(v)>0?'':' class="cq-0"'}><td><b>${esc(x.p.n)}</b> <span class="mono">${x.p.cod}</span>${m.prov?'':`<br><span class="hint">${esc(PV(x.pv)?.n||'sin compras')}</span>`}</td><td class="r">${fq(x.sal)}</td><td class="r">${fq(x.st)}</td><td class="r">${x.min?fq(x.min):'—'}</td><td class="r"><input class="n" inputmode="decimal" data-b="modals.${i}.q.${x.p.id}" value="${esc(v)}" placeholder="0" aria-label="Pedir de ${esc(x.p.n)}"> <span class="hint">${esc(uab(x.p.uni))}</span></td><td class="r">${x.pa?.ult?fm(x.pa.ult):'—'}</td></tr>`}).join('');
  return{title:'Pedido sugerido',cls:'lg',body:`<p class="hint">Sugerido = lo que salió en los últimos ${m.dias} días (o el mínimo, si es mayor) menos lo que hay en ${esc(almN(S.alm))}: así alcanza para otro tanto. Cambia las cantidades si hace falta.</p>
    <div class="cq-form" style="margin:10px 0">${cqRow('Proveedor',`<select data-b="modals.${i}.prov">${opts(S.provs.filter(p=>!p.anon).map(p=>[p.id,p.n]),m.prov,'Todos (elige uno para armar su pedido)')}</select>`,{hint:'Muestra lo que se le compró la última vez a ese proveedor.'})}${cqRow('Según lo que salió en',`<span class="cqseg">${seg('cqSet',`modals.${i}.dias`,[['30','30 días'],['60','60 días']],m.dias)}</span>`)}</div>
    <div class="scroll"><table class="tbl"><thead><tr><th>Producto</th><th class="r">Salió</th><th class="r">Hay</th><th class="r">Mínimo</th><th class="r">Pedir</th><th class="r">Último costo</th></tr></thead><tbody>${rows||'<tr><td colspan="6" class="empty">Nada que pedir: no salió nada en este tiempo.</td></tr>'}</tbody></table></div>`,
  foot:`<button class="btn" data-a="close">Cerrar</button><button class="btn pri" data-a="pedOc"${m.prov&&n?'':' disabled title="Elige el proveedor"'}>Armar orden de compra (${sN(n,'producto')})</button>`}};
A.pedOc=()=>{const m=S.modals[S.modals.length-1];if(!m.prov)return;const L=sugeridos(m).map(x=>({x,q:num(pedQ(m,x))})).filter(y=>y.q>0);if(!L.length)return;
  S.modals.pop();go({view:'oc',force:1});Object.assign(S.of,{prov:String(m.prov),obs:'Pedido sugerido: lo que salió en '+m.dias+' días',lines:L.map(y=>({pid:y.x.p.id,q:inp(y.q),costo:y.x.pa?.ult?inp(y.x.pa.ult):''})),dirty:true});
  toast('Orden armada: revísala, guárdala o mándala por WhatsApp.')};
{const f0=V.ocs;V.ocs=()=>f0().replace('<button class="btn pri" data-a="go" data-v="oc">','<button class="btn" data-a="pedOpen">Pedido sugerido</button><button class="btn pri" data-a="go" data-v="oc">')}
{const f0=V.oc;V.oc=()=>{const o=S.of;return f0().replace('<button class="btn" data-a="winClose">Cerrar</button>',`${o.prov&&o.lines.length?'<button class="btn" data-a="ocWa">Enviar por WhatsApp</button>':''}<button class="btn" data-a="winClose">Cerrar</button>`)}}
A.ocWa=()=>{const o=S.of,pv=PV(o.prov),cel=celD(pv?.cel);if(cel.length<7){toast('El proveedor no tiene celular: complétalo en Proveedores.');return}
  const txt=[`*Pedido${o.num?' '+o.num:''}* · Riego · gestión`,`Para: ${pv.n}`,'',...o.lines.map(l=>{const p=P(l.pid);return `• ${fq(num(l.q))} ${uab(p.uni)} · ${p.n} (${p.cod})`}),'',...(o.entrega?[`Entrega esperada: ${fd(o.entrega)}`]:[]),...(o.obs?[`Obs.: ${o.obs}`]:[]),'¿Nos confirman disponibilidad y precio? Gracias.'].join('\n');
  window.open('https://wa.me/591'+cel+'?text='+encodeURIComponent(txt),'_blank','noopener');toast('Se abrió WhatsApp con el pedido: revísalo y envíalo.')};
