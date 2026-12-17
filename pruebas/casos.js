/* Demo · pruebas/casos.js — los casos de Inventario y Compras, cargados por la pantalla como lo haría una persona.
   Poca información por caso: lo justo para que el dueño y los trabajadores vean cada situación.
   Cada fase es un «día» distinto (correr.js le pone la fecha); los datos pasan de una fase a la siguiente. */
const VX=()=>{const p=pantalla();return{b:p.botones.filter(b=>!/Reportar mejora|^Inicio$|Guía|Mejoras rep|Reiniciar|Inventario ▾|Compras ▾/.test(b)).join(' | '),c:p.campos.filter(c=>!/^Almacén Almac|^Usuario Due/.test(c))}};
const prod=n=>S.prods.find(p=>p.n===n);
const stk=(n,alm=1)=>{const p=prod(n);return p?PA(p.id,alm)||{}:{}};
const prov=n=>S.provs.find(p=>p.n===n)||S.provs.find(p=>p.n.startsWith(n));
async function usuario(r){await elegir(document.querySelector('#top select[data-b="rol"]'),r)}
async function almacen(a){await elegir(document.querySelector('#top select[data-b="alm"]'),a)}

const porB=(suf,en)=>[...(en||capa()).querySelectorAll('[data-b]')].filter(vis).find(e=>e.dataset.b.endsWith(suf));
/* Inventario › Nuevo producto, paso 1 */
async function datosProducto(o){
  await menu('Inventario','Nuevo producto');
  if(o.tipo)await clic(o.tipo);
  await escribir('Nombre',o.n);
  if(o.categ)await elegir('Categoría',o.categ);
  if(o.linea)await elegir('Línea',o.linea);
  if(o.marca)await elegir('Marca',o.marca);
  if(o.uni)await elegir('Unidad base',o.uni);
  if(o.ubic)await elegir('Ubicación',o.ubic);
  if(o.lote)await marcar('Maneja lote y vencimiento');
  if(o.min)await escribir('Mínimo',o.min);
  if(o.max)await escribir('Máximo',o.max);
}

/* Compras › Nueva compra: encabezado, productos y pago. L = [[producto, cantidad, costo, {pres, desc, lote, venc}]] */
async function nuevaCompra(o){
  await menu('Compras','Nueva compra');
  await elegir('Proveedor',o.prov);
  if(o.fecha)await escribir('Fecha de la compra',o.fecha);
  if(o.alm)await elegir('Entra a',o.alm);
  await clic(o.doc||'Factura');
  if(o.nc)await escribir('N° del documento',o.nc);
  if(o.obs)await escribir('Observación',o.obs);
  for(const [n,q,c,x={}] of o.L){
    await escribir('Agregar producto',n);await clic(n);
    const i=S.cf.lines.length-1;
    if(x.pres)await elegir(porB('lines.'+i+'.pres'),x.pres);
    await escribir(porB('lines.'+i+'.q'),q);await escribir(porB('lines.'+i+'.costo'),c);
    if(x.desc){if(!porB('lines.'+i+'.desc'))await clic('+ Descuento por producto');await escribir(porB('lines.'+i+'.desc'),x.desc)}
    if(x.lote){await escribir(porB('lines.'+i+'.lote'),x.lote);await escribir(porB('lines.'+i+'.venc'),x.venc)}
  }
  for(const [t,d,m] of o.G||[]){if(!porB('gastos.0.monto'))await clic('+ Gastos externos');await clic('+ Adjuntar gasto externo');const i=S.cf.gastos.length-1;await elegir(porB('gastos.'+i+'.tipo'),t);await escribir(porB('gastos.'+i+'.d'),d);await escribir(porB('gastos.'+i+'.monto'),m)}
  if(o.sinNum)await marcar('El documento no tiene número');
  if(o.faltaDoc)await marcar('No tengo el documento ahora');
  if(o.desc){await escribir('Descuento sobre el total',o.desc);if(o.dm)await elegir('Descuento sobre el total en Bs o %',o.dm)}
  if(o.totalDoc)await escribir('Total que dice el documento',o.totalDoc);
  if(o.credito){await clic('A crédito');if(o.cuotas)await escribir('Cuotas',o.cuotas);if(o.anticipo)await escribir('Anticipo',o.anticipo)}
  else{await clic('Al contado');if(o.met)await elegir('Pagado con',o.met)}
}
async function confirmar(){await clic('Revisar y confirmar');await clic('Confirmar compra')}
/* el elemento más chico (fila, li, tarjeta) que contiene el texto y un botón */
const cajaDe=t=>{const q=T(t);return[...capa().querySelectorAll('li,tr,.row,.card,div')].filter(vis).filter(e=>T(e.innerText).includes(q)&&e.querySelector('button')).sort((a,b)=>a.innerText.length-b.innerText.length)[0]||null};
/* nube: esperar la conexión y que se suba lo pendiente */
async function esperarNube(){for(let i=0;i<600&&!(NUBE.listo&&NUBE.estado&&NUBE.estado!=='subiendo'&&!NUBE.sub);i++)await nap(100)}
async function esperarSubida(){await nap(1500);for(let i=0;i<300&&(NUBE.sub||nbDiff().length);i++){if(!NUBE.sub)await nbSubir();await nap(100)}}
const FASES={
/* ===================== FASE 1 · 20-oct: el dueño arranca el sistema ===================== */
1:async()=>{
  await caso('I1','Categorías (y una subcategoría)',async()=>{
    await menu('Inventario','Categorías');
    for(const [d,c,padre] of [['TUBERÍA','Tubería'],['ACCESORIOS PVC','Accesorio'],['RIEGO POR GOTEO','Goteo'],['GOTEROS','Gotero','RIEGO POR GOTEO'],['ASPERSIÓN','Aspersión'],['BOMBAS Y FILTROS','Bomba'],['PEGAMENTOS','Pegamento'],['SERVICIOS','Servicio']]){
      await clic('+ Nuevo');await escribir('Descripción',d);await escribir('Descripción corta',c);if(padre)await elegir('Categoría padre',padre);await clic('Guardar');
    }
    ver(S.categs.length===8,'8 categorías guardadas',S.categs.length);
    ver(S.categs.find(c=>c.n==='GOTEROS')?.padre===S.categs.find(c=>c.n==='RIEGO POR GOTEO')?.id,'GOTEROS queda dentro de RIEGO POR GOTEO');
  });
  await caso('I2','Líneas y marcas',async()=>{
    await menu('Inventario','Líneas y marcas');
    for(const n of ['Tubería PVC','Riego por goteo','Aspersión','Bombas y filtros','Pegamentos y sellos','Servicios']){await clic('+ Nueva línea');await escribir('Nombre',n);await clic('Guardar')}
    for(const n of ['Plastiforte','Netafim','Rain Bird','Pedrollo','Genérico (sin marca)']){await clic('+ Nueva marca');await escribir('Nombre',n);await clic('Guardar')}
    ver(S.cats.length===6&&S.marcas.length===5,'6 líneas y 5 marcas',S.cats.length+' / '+S.marcas.length);
  });
  await caso('C1','Proveedores nuevos (con y sin crédito)',async()=>{
    await menu('Compras','Proveedores');
    for(const [n,td,nit,cel,dias,lim] of [['PLASTIRIEGO S.R.L.','NIT','1023456027','70711223','30','15000'],['RIEGO ANDINO IMPORTACIONES LTDA.','NIT','3145678012','76022334','45','20000'],['FERRETERÍA SAN MARTÍN','CI','4567890','79988776','15','3000'],['HIDRO SUR','NIT','2876543019','72233445','0','0']]){
      await clic('+ Nuevo');await elegir(campo('Documento'),td);
      const D=[...capa().querySelectorAll('input')].find(i=>i.dataset.b?.endsWith('.nit'));await escribir(D,nit);
      await escribir('Razón social',n);await escribir('Celular',cel);await clic('Crédito (opcional)');await escribir('Días de crédito',dias);await escribir('Límite de crédito',lim);await clic('Guardar');
    }
    ver(S.provs.filter(p=>!p.anon).length===4,'4 proveedores',S.provs.length);
    ver(prov('HIDRO SUR')?.dias==0&&prov('HIDRO SUR').limite===0,'HIDRO SUR queda solo al contado');
  });
  await caso('I3','Producto con existencia que ya estaba (sin compra)',async()=>{
    await datosProducto({n:'Tubo PVC 1/2" × 6 m',categ:'TUBERÍA',linea:'Tubería PVC',marca:'Plastiforte',uni:'Pieza',ubic:'Estante A',min:'20',max:'200'});
    await clic('Sin compra · ya estaba en el almacén');await clic('Siguiente: cantidad y costo →');
    await escribir('Cantidad que hay','40');await escribir('Costo por pieza','23,50');await elegir('Proveedor (opcional)','PLASTIRIEGO');
    await clic('Siguiente: precio de venta →');await escribir('Margen %','30');await clic('✓ Registrar producto');await clic('Cerrar');
    const a=stk('Tubo PVC 1/2" × 6 m');ver(a.stock===40,'stock 40 pza',a.stock);ver(a.prom===23.5,'costo 23,50',a.prom);ver(a.precio>0,'tiene precio de venta',a.precio);
  });
  await caso('I4','Producto que llegó de un proveedor (con compra)',async()=>{
    await datosProducto({n:'Codo PVC 1/2" × 90°',categ:'ACCESORIOS PVC',linea:'Tubería PVC',marca:'Plastiforte',uni:'Unidad',ubic:'Estante B',min:'100',max:'800'});
    await clic('Con compra · llegó de un proveedor');await clic('Siguiente: llegadas →');
    await elegir('Proveedor de la llegada 1','PLASTIRIEGO');await escribir('Cantidad de la llegada 1','200');await escribir('Costo por pieza de la llegada 1','1,55');
    await clic('Siguiente: precio de venta →');await escribir('Margen %','60');await clic('Siguiente: las compras →');
    await elegir('Documento','Factura');await escribir('N° del documento','4521');await clic('Al contado');await elegir('Pagado con','Efectivo');
    await clic('Registrar producto y 1 compra');await clic('Cerrar');
    const a=stk('Codo PVC 1/2" × 90°');ver(a.stock===200,'stock 200 u',a.stock);
    const c=S.compras.find(c=>c.nc==='4521');ver(c&&c.estado==='VIGENTE','quedó registrada la compra Factura 4521',c?.estado);
  });
  await caso('I5','Producto con presentación (bolsa de 100)',async()=>{
    await datosProducto({n:'Gotero autocompensado 4 L/h',categ:'GOTEROS',linea:'Riego por goteo',marca:'Netafim',uni:'Unidad',ubic:'Estante C',min:'500',max:'3000'});
    await clic('+ Agregar presentación');
    await escribir(porB('pres.0.n'),'Bolsa 100 u');await escribir(porB('pres.0.factor'),'100');
    await clic('Sin compra · ya estaba en el almacén');await clic('Siguiente: cantidad y costo →');
    await escribir('Cantidad que hay','500');await escribir('Costo por','0,80');await elegir('Proveedor (opcional)','RIEGO ANDINO');
    await clic('Siguiente: precio de venta →');await escribir('Margen %','80');await clic('✓ Registrar producto');await clic('Cerrar');
    const p=prod('Gotero autocompensado 4 L/h');ver(p?.pres?.[0]?.factor==100,'presentación Bolsa 100 u',JSON.stringify(p?.pres));ver(stk(p.n).stock===500,'stock 500 u',stk(p.n).stock);
  });
  await caso('I6','Producto con lote y vencimiento',async()=>{
    await datosProducto({n:'Pegamento PVC 1/4 gal',categ:'PEGAMENTOS',linea:'Pegamentos y sellos',marca:'Genérico',uni:'Pieza',ubic:'Estante B',lote:true,min:'6',max:'30'});
    await clic('Sin compra · ya estaba en el almacén');await clic('Siguiente: cantidad y costo →');
    await escribir('Cantidad que hay','6');await escribir('Costo por','38');await escribir('Lote','P-2610');await escribir('Vence','2027-10-31');
    await clic('Siguiente: precio de venta →');await escribir('Margen %','35');await clic('✓ Registrar producto');await clic('Cerrar');
    const L=S.lotes.filter(l=>l.pid===prod('Pegamento PVC 1/4 gal')?.id);ver(L.length===1&&L[0].num==='P-2610'&&L[0].venc==='2027-10-31','lote P-2610 con vencimiento',JSON.stringify(L).slice(0,120));
  });
  await caso('I7','Producto con poca existencia (bajo el mínimo)',async()=>{
    await datosProducto({n:'Aspersor de impacto 1/2"',categ:'ASPERSIÓN',linea:'Aspersión',marca:'Rain Bird',uni:'Unidad',ubic:'Estante C',min:'10',max:'60'});
    await clic('Sin compra · ya estaba en el almacén');await clic('Siguiente: cantidad y costo →');await escribir('Cantidad que hay','3');await escribir('Costo por','66');await elegir('Proveedor (opcional)','RIEGO ANDINO');
    await clic('Siguiente: precio de venta →');await escribir('Margen %','35');await clic('✓ Registrar producto');await clic('Cerrar');
    const a=stk('Aspersor de impacto 1/2"');ver(a.stock===3&&a.min==10,'3 u con mínimo 10',a.stock+' / '+a.min);
  });
  await caso('I8','Producto del otro almacén (Tienda Quillacollo)',async()=>{
    await almacen('Tienda Quillacollo');
    await datosProducto({n:'Manguera de goteo 16 mm',categ:'RIEGO POR GOTEO',linea:'Riego por goteo',marca:'Netafim',uni:'Metro',min:'200',max:'2000'});
    await clic('+ Agregar presentación');await escribir(porB('pres.0.n'),'Rollo 100 m');await escribir(porB('pres.0.factor'),'100');
    await clic('Sin compra · ya estaba en el almacén');await clic('Siguiente: cantidad y costo →');await escribir('Cantidad que hay','300');await escribir('Costo por','2,05');
    await clic('Siguiente: precio de venta →');await escribir('Margen %','45');await clic('✓ Registrar producto');await clic('Cerrar');
    ver(stk('Manguera de goteo 16 mm',2).stock===300,'300 m en Tienda Quillacollo',stk('Manguera de goteo 16 mm',2).stock);
    ver(!stk('Manguera de goteo 16 mm',1).stock,'0 m en Almacén central',stk('Manguera de goteo 16 mm',1).stock);
    await almacen('Almacén central');
  });
  await caso('I9','Servicio (no lleva stock)',async()=>{
    await datosProducto({tipo:'Servicio',n:'Instalación de riego por goteo (por m²)',categ:'SERVICIOS',linea:'Servicios'});
    await escribir('Precio final','12');await clic('Guardar producto');
    await clic('Cerrar');
    const p=prod('Instalación de riego por goteo (por m²)');ver(p?.tipo==='SERVICIO','registrado como servicio',p?.tipo);
  });
  await caso('I10','Kit (varios productos juntos)',async()=>{
    await datosProducto({tipo:'Kit',n:'Kit riego jardín 20 m²',categ:'RIEGO POR GOTEO',linea:'Riego por goteo'});
    for(const [n,q] of [['Gotero autocompensado','40'],['Tubo PVC 1/2"','2'],['Codo PVC 1/2"','10']]){
      await clic('+ Agregar componente');const i=S.pf.comp.length-1;await elegir(porB('comp.'+i+'.pid'),n);await escribir(porB('comp.'+i+'.q'),q);
    }
    await escribir('Margen %','25');await clic('Guardar producto');await clic('Cerrar');
    const p=prod('Kit riego jardín 20 m²');ver(p?.tipo==='KIT'&&p.comp?.length>=2,'kit con sus componentes',JSON.stringify(p?.comp));
  });
  await caso('I11','Producto a medias: guardar y seguir después',async()=>{
    await datosProducto({n:'Bomba periférica 1/2 HP',categ:'BOMBAS Y FILTROS',linea:'Bombas y filtros',marca:'Pedrollo',uni:'Pieza',ubic:'Patio',min:'2',max:'8'});
    await clic('Guardar y seguir después');
    ver(S.drafts.length===1,'queda en «Registros sin terminar»',S.drafts.length);ver(!prod('Bomba periférica 1/2 HP'),'todavía no es un producto');
  });
  await caso('I12','Existencia de proveedor desconocido',async()=>{
    await datosProducto({n:'Filtro de anillas 1"',categ:'BOMBAS Y FILTROS',linea:'Bombas y filtros',marca:'Genérico',uni:'Pieza',ubic:'Estante C',min:'4',max:'20'});
    await clic('Sin compra · ya estaba en el almacén');await clic('Siguiente: cantidad y costo →');await escribir('Cantidad que hay','6');await escribir('Costo por','85');await elegir('Proveedor (opcional)','No sé');
    await clic('Siguiente: precio de venta →');await escribir('Margen %','30');await clic('✓ Registrar producto');await clic('Cerrar');
    ver(prodsAnon().some(p=>p.n==='Filtro de anillas 1"'),'aparece en «Proveedor desconocido»');
  });
},
/* ===================== FASE 2 · 12-nov: compras del mes ===================== */
2:async()=>{
  await caso('C2','Compra al contado con factura (el costo sube)',async()=>{
    await nuevaCompra({prov:'PLASTIRIEGO',doc:'Factura',nc:'4610',L:[['Tubo PVC 1/2" × 6 m','60','24'],['Codo PVC 1/2" × 90°','300','1,60']],met:'Efectivo'});
    await confirmar();
    ver(stk('Tubo PVC 1/2" × 6 m').stock===100,'Tubo: 40 + 60 = 100',stk('Tubo PVC 1/2" × 6 m').stock);
    ver(stk('Codo PVC 1/2" × 90°').stock===500,'Codo: 200 + 300 = 500',stk('Codo PVC 1/2" × 90°').stock);
    ver(stk('Tubo PVC 1/2" × 6 m').precio===31.5,'el precio del tubo subió a 31,50 (recomendado)',stk('Tubo PVC 1/2" × 6 m').precio);
  });
  await caso('I13','Retomar el producto a medias (llegó con su compra)',async()=>{
    await menu('Inicio');await clic('Registros sin terminar');await clic('Continuar');
    await clic('Con compra · llegó de un proveedor');await clic('Siguiente: llegadas →');
    await elegir('Proveedor de la llegada 1','HIDRO SUR');await escribir('Cantidad de la llegada 1','2');await escribir('Costo por pieza de la llegada 1','510');
    await clic('Siguiente: precio de venta →');await escribir('Margen %','25');await clic('Siguiente: las compras →');
    await elegir('Documento','Nota de venta');await escribir('N° del documento','3321');await clic('Al contado');await elegir('Pagado con','Transferencia');
    await clic('Registrar producto y 1 compra');await clic('Cerrar');
    ver(stk('Bomba periférica 1/2 HP').stock===2,'2 bombas en el almacén',stk('Bomba periférica 1/2 HP').stock);ver(!S.drafts.length,'ya no queda en «Registros sin terminar»',S.drafts.length);
  });
  await caso('C3','Compra por bolsa, con descuento por pieza y flete',async()=>{
    await nuevaCompra({prov:'RIEGO ANDINO',doc:'Nota de venta',nc:'1180',L:[['Gotero autocompensado 4 L/h','3','75',{pres:'Bolsa 100 u'}],['Aspersor de impacto 1/2"','12','68',{desc:'2'}]],G:[['Flete','Envío desde Cochabamba','50']],met:'Transferencia'});
    await confirmar();
    ver(stk('Gotero autocompensado 4 L/h').stock===800,'goteros: 500 + 3 bolsas × 100 = 800',stk('Gotero autocompensado 4 L/h').stock);
    ver(stk('Aspersor de impacto 1/2"').stock===15,'aspersores: 3 + 12 = 15',stk('Aspersor de impacto 1/2"').stock);
    const c=S.compras.find(c=>c.nc==='1180'),k=c&&cc(c);ver(k&&Math.abs(k.total-(225+12*66))<0.01,'total al proveedor 1.017,00 (sin el flete)',k?.total);ver(k&&k.G===50,'flete 50 aparte',k?.G);
  });
  await caso('C4','Compra a crédito en 2 cuotas, con anticipo, para la Tienda',async()=>{
    await nuevaCompra({prov:'RIEGO ANDINO',doc:'Factura',nc:'98877',alm:'Tienda Quillacollo',L:[['Manguera de goteo 16 mm','3','210',{pres:'Rollo 100 m'}]],credito:1,cuotas:'2',anticipo:'200'});
    await confirmar();
    ver(stk('Manguera de goteo 16 mm',2).stock===600,'Tienda: 300 + 3 rollos = 600 m',stk('Manguera de goteo 16 mm',2).stock);
    const c=S.compras.find(c=>c.nc==='98877');ver(c?.cuotas?.length===2&&c.cuotas[0].monto===215,'2 cuotas de 215,00',JSON.stringify(c?.cuotas?.map(x=>x.fecha+' '+x.monto)));
    ver(cuentaDe(prov('RIEGO ANDINO').id).deuda===430,'debe 630 − 200 de anticipo = 430',cuentaDe(prov('RIEGO ANDINO').id).deuda);
  });
  await caso('C5','Compra a crédito de un producto con lote',async()=>{
    await nuevaCompra({prov:'FERRETERÍA SAN MARTÍN',doc:'Nota de venta',nc:'2205',L:[['Pegamento PVC 1/4 gal','10','37,50',{lote:'P-2611',venc:'2027-11-30'}]],credito:1,cuotas:'1'});
    await confirmar();
    const p=prod('Pegamento PVC 1/4 gal');ver(S.lotes.filter(l=>l.pid===p.id).length===2,'dos lotes del pegamento');ver(stk(p.n).stock===16,'6 + 10 = 16',stk(p.n).stock);
  });
  await caso('C6','Orden de compra (pedido al proveedor)',async()=>{
    await menu('Compras','Nueva orden de compra');await elegir('Proveedor','PLASTIRIEGO');await escribir('Entrega esperada','2026-11-20');await escribir('Observaciones','Para la obra de Tiquipaya');
    for(const [n,q,c] of [['Tubo PVC 1/2" × 6 m','50','24'],['Codo PVC 1/2" × 90°','200','1,60']]){await escribir('Agregar producto',n);await clic(n);const i=S.of.lines.length-1;await escribir(porB('lines.'+i+'.q'),q);await escribir(porB('lines.'+i+'.costo'),c)}
    await clic('Guardar orden');
    const o=S.ocs[0];ver(o&&o.estado==='PENDIENTE'&&o.lines.length===2,'orden OC-0001 pendiente con 2 productos',o&&o.num+' '+o.estado);
    ver(stk('Tubo PVC 1/2" × 6 m').stock===100,'la orden no mueve el stock');if(capa()!==document.querySelector('.app'))await clic('Cerrar');
  });
  await caso('C7','Pago a cuenta de una compra a crédito',async()=>{
    await menu('Compras','Cuentas por pagar');await marcarFila('RIEGO ANDINO');await clic('Ver detalle');
    await marcarFila('98877');await clic('Agregar');
    await elegir('Cuota','Cuota 1');await elegir('Método de pago','Transferencia');await escribir('Comprobante de pago','Transf. BNB 55102');await escribir('Monto','150');await clic('Guardar');
    ver(cuentaDe(prov('RIEGO ANDINO').id).deuda===280,'debe 430 − 150 = 280',cuentaDe(prov('RIEGO ANDINO').id).deuda);
    await clic('Cerrar');await clic('← Cuentas por pagar');
  });
  await caso('C8','Anular una compra registrada por error',async()=>{
    await nuevaCompra({prov:'HIDRO SUR',doc:'Nota de venta',nc:'3350',L:[['Filtro de anillas 1"','2','86']],met:'Efectivo'});await confirmar();
    ver(stk('Filtro de anillas 1"').stock===8,'filtros: 6 + 2 = 8');
    await menu('Compras','Compras');await marcarFila('3350');await clic('Anular');await clic('Anular pago');await escribir('¿Por qué se anula?','Se registró dos veces: la nota 3350 ya estaba en otra compra.');await clic('Anular compra');
    const c=S.compras.find(c=>c.nc==='3350');ver(c?.estado==='ANULADA','la compra queda anulada',c?.estado);ver(stk('Filtro de anillas 1"').stock===6,'el stock vuelve a 6',stk('Filtro de anillas 1"').stock);
    await clic('Cerrar').catch(()=>clic('×'));
  });
},
/* ===================== FASE 3 · 28-nov: almacenero, orden recibida, correcciones y pagos ===================== */
3:async()=>{
  window.EXTRA={};
  await caso('C9','Recibir la orden de compra (llegó incompleta)',async()=>{
    await menu('Compras','Órdenes de compra');await marcarFila('OC-0001');await clic('Recibir: pasar a compra →');
    await escribir(porB('lines.1.q'),'150');await clic('Factura');await escribir('N° del documento','4801');await clic('Al contado');await elegir('Pagado con','Transferencia');await confirmar();
    const o=S.ocs[0];ver(o.estado==='RECIBIDA'&&o.cid,'la orden queda RECIBIDA y unida a su compra',o.estado);ver(stk('Codo PVC 1/2" × 90°').stock>=650,'entraron 50 tubos y 150 codos',stk('Codo PVC 1/2" × 90°').stock);
  });
  await caso('C10','El almacenero registra una compra más barata: la bajada de precio espera al dueño',async()=>{
    await usuario('Almacenero');const p=prod('Aspersor de impacto 1/2"'),p0=stk(p.n).precio;
    await nuevaCompra({prov:'HIDRO SUR',doc:'Nota de venta',nc:'3388',L:[['Aspersor de impacto 1/2"','20','55']],met:'Efectivo'});await confirmar();
    const pr=stk(p.n).precio;ver(S.cps.some(c=>c.pid===p.id&&c.estado==='PENDIENTE'),'queda una bajada de precio esperando al dueño');ver(pr===p0,'el precio todavía no baja',pr);
    await usuario('Dueño');await menu('Inicio');await clic('Bajadas de precio');
    await clic('Bajar',{en:cajaDe('Aspersor de impacto')});ver(stk(p.n).precio<p0,'el dueño aprueba y el precio baja',stk(p.n).precio);
    await clic('Mantener',{en:cajaDe('Filtro de anillas')});ver(stk('Filtro de anillas 1"').precio===111,'el filtro mantiene su precio (decisión del dueño)',stk('Filtro de anillas 1"').precio);
    ver(!S.cps.some(c=>c.estado==='PENDIENTE'),'no quedan bajadas pendientes');
  });
  await caso('C11','Compra registrada tarde y a crédito',async()=>{
    await nuevaCompra({prov:'FERRETERÍA SAN MARTÍN',fecha:'2026-11-24',doc:'Recibo',nc:'771',L:[['Filtro de anillas 1"','2','86']],credito:1,cuotas:'1'});await confirmar();
    const c=S.compras.find(c=>c.nc==='771');ver(!!c,'compra registrada');
    await menu('Compras','Compras');ver(/registrada 4 d[ií]as despu[eé]s/i.test(fila('771')?.innerText||''),'en la lista dice «registrada 4 días después»');
  });
  await caso('C12','No tengo el documento ahora (queda pendiente)',async()=>{
    await nuevaCompra({prov:'PLASTIRIEGO',doc:'Factura',faltaDoc:1,L:[['Tubo PVC 1/2" × 6 m','20','24']],met:'Efectivo'});await confirmar();
    const c=S.compras.at(-1);ver(c.faltaDoc||!c.nc,'la compra queda sin número de documento',JSON.stringify({nc:c.nc,faltaDoc:c.faltaDoc}));
  });
  await caso('C13','Nota de venta sin número, pagada por QR',async()=>{
    await nuevaCompra({prov:'HIDRO SUR',doc:'Nota de venta',sinNum:1,L:[['Bomba periférica 1/2 HP','1','515']],met:'QR'});await confirmar();
    const c=S.compras.at(-1);ver(c.sinNum&&c.met==='QR','sin número y pagada por QR',JSON.stringify({sinNum:c.sinNum,met:c.met}));
  });
  await caso('C14','Compra con descuento sobre el total y control del total del documento',async()=>{
    await nuevaCompra({prov:'PLASTIRIEGO',doc:'Factura',nc:'4720',L:[['Tubo PVC 1/2" × 6 m','30','24']],desc:'5',dm:'%',totalDoc:'684',met:'Transferencia'});
        await confirmar();const c=S.compras.find(c=>c.nc==='4720');ver(c&&Math.abs(c.total-684)<.01,'total 720 − 5 % = 684,00',JSON.stringify({desc:c?.desc,dm:c?.dm,dv:c?.dv,total:c?.total}));
  });
  await caso('C15','Pago múltiple: se reparte solo entre las compras con saldo',async()=>{
    await menu('Compras','Cuentas por pagar');await marcarFila('FERRETERÍA SAN MARTÍN');await clic('Pago múltiple');await clic('Lo vencido');await elegir('Método de pago','Efectivo');await clic('Guardar');
    ver(cuentaDe(prov('FERRETERÍA').id).deuda===172,'queda 547 − 375 = 172',cuentaDe(prov('FERRETERÍA').id).deuda);await clic('Cerrar');
  });
  await caso('C16','Corregir una compra (llegaron menos aspersores)',async()=>{
    await menu('Compras','Compras');await marcarFila('1180');const a0=stk('Aspersor de impacto 1/2"').stock;await clic('Corregir');
    await escribir('Motivo de la corrección','Llegaron 10 aspersores, no 12: el proveedor descontó 2 en la nota.');await escribir(porB('lines.1.q'),'10');
    await clic('Revisar y guardar corrección');await clic('Guardar corrección');
    ver(stk('Aspersor de impacto 1/2"').stock===a0-2,'el stock de aspersores baja en 2',stk('Aspersor de impacto 1/2"').stock);
  });
  await caso('C17','Proveedor repetido: el sistema avisa y se unen',async()=>{
    await menu('Compras','Proveedores');await clic('+ Nuevo');await escribir('Razón social','PLASTI RIEGO SRL');await escribir('Celular','70711223');await clic('Guardar');
    ver(!!buscar(CLIC,'Es este: abrirlo'),'avisa que ya existe PLASTIRIEGO S.R.L.');await clic('Es este: abrirlo');ver(S.modals.at(-1)?.d?.id===prov('PLASTIRIEGO S.R.L.').id,'abre la ficha del que ya existía');await clic('Cerrar');
  });
  await caso('C18','Unir dos proveedores que son el mismo',async()=>{
    await menu('Compras','Proveedores');await clic('+ Nuevo');await escribir('Razón social','Plastiriego Quillacollo');await escribir('Celular','70711299');await clic('Guardar');
    if(buscar(CLIC,'Es este: abrirlo')){await marcar('No, es otro proveedor distinto');await clic('Guardar')}
    await marcarFila('PLASTIRIEGO S.R.L.');await clic('Unir con otro…');await elegir('Repetido','PLASTIRIEGO QUILLACOLLO');await clic('Unir proveedores');ver(!S.provs.some(p=>/QUILLACOLLO/.test(p.n)),'queda un solo PLASTIRIEGO');
  });
  await caso('C19','Asignar el proveedor de una existencia de origen desconocido',async()=>{
    await menu('Compras','Proveedores');await clic('Proveedor desconocido');for(const [n,pv] of [['Pegamento PVC 1/4 gal','FERRETERÍA SAN MARTÍN'],['Manguera de goteo 16 mm','RIEGO ANDINO IMPORTACIONES LTDA.']]){await clic('Asignar proveedor',{en:cajaDe(n)});await elegir('¿De qué proveedor vino?',pv);await clic('Guardar')}
    const an=prodsAnon().map(p=>p.n);ver(an.length===1&&an[0]==='Filtro de anillas 1"','solo el filtro queda sin proveedor (a propósito, para el demo)',an.join(', '));await clic('Cerrar');
  });
},
/* ===================== FASE 4 · 10-dic (hoy): lo que queda ===================== */
4:async()=>{
  window.EXTRA={};
  const E=window.EXTRA,dump=k=>{const v=VX();E[k]={b:v.b.slice(0,500),c:v.c.map(x=>x.slice(0,110)),t:capa().innerText.replace(/\s*\n\s*/g,' | ').slice(0,500)}};
  const salir=async()=>{for(let n=0;n<4&&capa()!==document.querySelector('.app');n++){const b=buscar(CLIC,'Descartar cambios')||buscar(CLIC,'Cerrar')||buscar(CLIC,'×');if(!b)break;b.click();await nap()}};
  await caso('I14','Producto nuevo que todavía no hay en el almacén (se va a pedir)',async()=>{
    await datosProducto({n:'Válvula solenoide 1"',categ:'RIEGO POR GOTEO',linea:'Riego por goteo',marca:'Rain Bird',uni:'Pieza',min:'2',max:'10'});
    await clic('Sin compra · ya estaba en el almacén');await clic('Siguiente: cantidad y costo →');
    await marcar('Todavía no hay en el almacén');await escribir('Costo estimado por pieza','180');await elegir('Proveedor (opcional)','RIEGO ANDINO');
    await clic('Siguiente: precio de venta →');await escribir('Margen %','40');await clic('✓ Registrar producto');await clic('Cerrar');
    const a=stk('Válvula solenoide 1"');ver(a&&a.stock===0,'queda con stock 0',a?.stock);ver(a?.precio===252,'precio 180 + 40 % = 252,00',a?.precio);
    ver(!prodsAnon().some(p=>p.n.startsWith('Válvula')),'no aparece como «Proveedor desconocido»');
  });
  await caso('I15','Cambiar el mínimo de un producto',async()=>{
    await menu('Inventario','Productos');await marcarFila('Bomba periférica');await clic('✎ Ver / editar');
    await escribir('Mínimo','4');await clic('Guardar cambios');await salir();
    ver(stk('Bomba periférica 1/2 HP').min===4,'mínimo 4',stk('Bomba periférica 1/2 HP').min);
    await menu('Inicio');ver(/Bajo el mínimo\s*2/.test(capa().innerText),'Inicio avisa: 2 bajo el mínimo (bomba y válvula)');
  });
  await caso('I16','Cambiar el precio de venta a mano',async()=>{
    await menu('Inventario','Productos');await marcarFila('Tubo PVC 1/2');await clic('✎ Ver / editar');
    await escribir('Precio final (Bs)','33');await clic('Guardar cambios');await salir();
    ver(stk('Tubo PVC 1/2" × 6 m').precio===33,'precio 33,00',stk('Tubo PVC 1/2" × 6 m').precio);
  });
  await caso('I17','Duplicar un producto parecido (otra medida)',async()=>{
    await menu('Inventario','Productos');await marcarFila('Codo PVC 1/2');await clic('⧉ Duplicar');
    await escribir('Nombre','Codo PVC 3/4" × 90°');await clic('Sin compra · ya estaba en el almacén');await clic('Siguiente: cantidad y costo →');
    await marcar('Todavía no hay en el almacén');await escribir('Costo estimado por pieza','2,40');await elegir('Proveedor (opcional)','PLASTIRIEGO');
    await clic('Siguiente: precio de venta →');await escribir('Margen %','60');await clic('✓ Registrar producto');await clic('Cerrar');
    const p=prod('Codo PVC 3/4" × 90°');ver(p&&p.cat===prod('Codo PVC 1/2" × 90°').cat,'copia la línea y la marca del codo de 1/2"');ver(stk(p.n).stock===0,'sin existencia todavía');
  });
  await caso('I18','Desactivar un producto que ya no se ofrece',async()=>{
    await menu('Inventario','Productos');await marcarFila('Instalación de riego');await clic('Desactivar');
    if(capa()!==document.querySelector('.app')){dump('desact');await clic('Desactivar',{en:capa()}).catch(()=>{})}
    ver(prod('Instalación de riego por goteo (por m²)').activo===false,'queda inactivo',prod('Instalación de riego por goteo (por m²)').activo);await salir();
  });
  await caso('I19','Agregar cantidad desde el producto (llegaron más filtros)',async()=>{
    const s0=stk('Filtro de anillas 1"').stock;
    await menu('Inventario','Productos');await marcarFila('Filtro de anillas');await clic('+ Agregar cantidad');
    await elegir('Proveedor de la llegada 1','HIDRO SUR');await escribir('Cantidad de la llegada 1','4');await clic('Continuar: las compras →');
    await elegir(porB('lg.lleg.0.tc'),'Nota de venta');await escribir('N° del documento','3402');await clic('Registrar 1 compra');await salir();
    ver(stk('Filtro de anillas 1"').stock===s0+4,'filtros + 4',stk('Filtro de anillas 1"').stock);
  });
  await caso('I20','Stock bajo el mínimo y movimientos de un producto',async()=>{
    await menu('Inventario','Stock');await elegir('Estado','Bajo el mínimo');ver(!!fila('Bomba periférica')&&!!fila('Válvula solenoide'),'lista la bomba y la válvula');
    await menu('Inventario','Movimientos');await escribir('Buscar producto','Aspersor');ver(!!fila('Corrección'),'se ve la corrección de la compra');
  });
  await caso('C20','Pedido sugerido → orden de compra → WhatsApp',async()=>{
    await menu('Compras','Órdenes de compra');await clic('Pedido sugerido');await elegir('Proveedor','HIDRO SUR');await clic('Armar orden de compra');
    await clic('Guardar orden');const o=S.ocs.at(-1);ver(o&&o.estado==='PENDIENTE'&&o.lines.some(l=>l.pid===prod('Bomba periférica 1/2 HP').id),'orden pendiente con la bomba',o?.num);
    await salir();await menu('Compras','Órdenes de compra');await marcarFila(o.num);await clic('Enviar por WhatsApp');await nap(50);ver(LOG.some(l=>/Se abrió WhatsApp/.test(l.x||'')),'abre WhatsApp con el pedido');await salir();
  });
  await caso('C21','Orden de compra de un producto nuevo (sin existencia)',async()=>{
    await menu('Compras','Nueva orden de compra');await elegir('Proveedor','RIEGO ANDINO');await escribir('Entrega esperada','2026-12-17');
    await escribir('Agregar producto','Válvula solenoide');await clic('Válvula solenoide 1"');await escribir(porB('lines.0.q'),'4');await escribir(porB('lines.0.costo'),'180');
    await clic('Guardar orden');ver(S.ocs.at(-1).lines[0]?.pid===prod('Válvula solenoide 1"').id,'orden con 4 válvulas');await salir();
  });
  await caso('C22','Copiar los productos de la última compra, con foto del documento',async()=>{
    await menu('Compras','Nueva compra');await elegir('Proveedor','PLASTIRIEGO');await clic('Copiar sus productos');
    await escribir(porB('lines.0.q'),'40');await clic('Factura');await escribir('N° del documento','4950');await subirFoto('Foto del documento');
    await clic('Al contado');await elegir('Pagado con','Transferencia');await confirmar();
    const c=S.compras.find(c=>c.nc==='4950');ver(!!c,'compra registrada');ver(!!(c?.foto||c?.img||c?.fotos?.length),'con su foto',c&&Object.keys(c).filter(k=>/fot|img/i.test(k)).join());
  });
  await caso('C23','Compra sin documento (al contado)',async()=>{
    await nuevaCompra({prov:'HIDRO SUR',doc:'Sin documento',L:[['Codo PVC 1/2" × 90°','50','1,50']],met:'Efectivo'});await confirmar();
    ver(S.compras.at(-1).tc==='SIN'||S.compras.at(-1).tc==='OTRO','queda como «Sin documento»',S.compras.at(-1).tc);
  });
  await caso('C24','Compra en preparación (se termina después)',async()=>{
    await nuevaCompra({prov:'RIEGO ANDINO',doc:'Factura',L:[['Gotero autocompensado 4 L/h','5','75',{pres:'Bolsa 100 u'}]],met:'Efectivo'});
    await clic('Guardar en preparación');ver(S.compras.some(c=>c.estado==='BORRADOR'),'queda en preparación');
    await menu('Inicio');ver(/Compras a medias\s*1/.test(capa().innerText),'Inicio la muestra en «Compras a medias»');
  });
  await caso('C25','Completar el número de documento que faltaba',async()=>{
    await menu('Inicio');await clic('compras sin número');await clic('Completar');
    await escribir('N° del documento','4799');await clic('Guardar');ver(!S.compras.some(c=>c.estado==='VIGENTE'&&c.faltaDoc&&!c.nc),'ya no falta ningún número');await salir();
  });
  await caso('C26','Agregar la foto a una compra que no tenía',async()=>{
    await menu('Compras','Compras');await marcarFila('4610');await clic('Ver');await subirFoto('Tomar foto del documento');
    const c=S.compras.find(c=>c.nc==='4610');ver(!!(c.foto||c.img||c.fotos?.length),'la compra ya tiene foto');
  });
  await caso('C27','Pago registrado por error y anulado',async()=>{
    await menu('Compras','Cuentas por pagar');await marcarFila('FERRETERÍA SAN MARTÍN');await clic('Ver detalle');
    await marcarFila('C-0010');await clic('Agregar');await escribir('Monto','50');await clic('Guardar');await clic('Cerrar');
    const pg=S.pagos.at(-1);ver(cuentaDe(prov('FERRETERÍA').id).deuda===122,'debe 172 − 50 = 122');
    await marcarFila(pg.num);await clic('Anular');await escribir('¿Por qué se anula?','Se registró en el proveedor equivocado.');await clic('Anular recibo');ver(cuentaDe(prov('FERRETERÍA').id).deuda===172,'vuelve a deber 172',cuentaDe(prov('FERRETERÍA').id).deuda);await salir();
  });
  await caso('C28','Estado de cuenta e informe general',async()=>{
    await menu('Compras','Cuentas por pagar');await marcarFila('RIEGO ANDINO');await clic('Estado de cuenta');ver(/ESTADO DE CUENTA/i.test(capa().innerText),'estado de cuenta de RIEGO ANDINO');await salir();
    await clic('Informe general');ver(/INFORME GENERAL/i.test(capa().innerText),'informe general');await salir();
  });
  await caso('C30','Anular una orden de compra pide el motivo',async()=>{
    await menu('Compras','Nueva orden de compra');await elegir('Proveedor','RIEGO ANDINO');
    await escribir('Agregar producto','Codo PVC');await clic('Codo PVC 1/2" × 90°');await escribir(porB('lines.0.q'),'100');await escribir(porB('lines.0.costo'),'1,75');
    await clic('Guardar orden');const o=S.ocs.at(-1);
    ver(o.lines[0].q===100&&o.lines[0].costo===1.75,'cantidad y costo se guardan como número (1,75 → 1.75)',JSON.stringify(o.lines[0]));
    await menu('Compras','Órdenes de compra');await clic(o.num);
    ver(S.of?.lines[0]?.costo==='1,75','al abrirla el costo se ve con coma',S.of?.lines[0]?.costo);
    await clic('Anular orden');await clic('Sí, anular');
    ver(o.estado==='PENDIENTE'&&/motivo/.test(capa().innerText),'sin motivo no se anula',o.estado);
    await escribir('¿Por qué se anula?','El proveedor ya no trae ese codo.');await clic('Sí, anular');
    ver(o.estado==='ANULADA'&&o.motivo==='El proveedor ya no trae ese codo.'&&o.anPor&&o.anEn,'queda anulada con motivo, quién y cuándo',o.estado+' · '+o.motivo);
    await clic('Anuladas');await clic(o.num);
    ver(/Anulada el .*El proveedor ya no trae ese codo/.test(document.body.innerText),'la orden anulada muestra el motivo');
  });
  await caso('C31','Fechas de compras en una lista, movimientos ordenados y lotes por producto o proveedor',async()=>{
    await menu('Compras','Compras');const per=()=>campo('Fechas');
    ver(per()?.value==='TODO'&&!document.querySelector('#view .ph .sub'),'arranca con todas las fechas y sin el subtítulo',per()?.value);
    ver(!document.querySelector('#view .clf .seg'),'ya no hay botones de fecha sueltos');
    await elegir('Fechas','Un día');ver(!!campo('Día')&&!!document.querySelector('#view table.lcp'),'«Un día» pone el calendario al lado y la tabla sigue');
    await escribir('Día','2026-12-01');ver(S.cl.per==='DIA'&&S.cl.dia==='2026-12-01','filtra por ese día',JSON.stringify(S.cl));
    await elegir('Fechas','Intervalo');ver(!!campo('Desde')&&!!campo('Hasta')&&!campo('Día'),'«Intervalo» pone desde y hasta');
    await escribir('Desde','2026-11-01');await escribir('Hasta','2026-11-30');
    const L=[...document.querySelectorAll('#view tbody.cg .cfe b')].map(b=>b.textContent);
    ver(S.compras.some(c=>c.estado==='VIGENTE'&&c.fecha.startsWith('2026-11'))?L.length>0&&L.every(t=>/\/11\//.test(t)):true,'solo se ven compras de noviembre',L.join(' '));
    await elegir('Fechas','Todas las fechas');ver(!campo('Desde')&&S.cl.per==='TODO','vuelve a todas');
    await menu('Inventario','Movimientos');ver(campo('Ordenar')?.value==='FD','movimientos: los más recientes primero por defecto');
    const col=k=>[...document.querySelectorAll('#view tbody tr')].map(tr=>tr.children[k]?.textContent||'');
    await elegir('Ordenar','Cantidad: mayor a menor');const Q=col(3).map(t=>Math.abs(num(t.replace(/^\+/,''))));
    ver(Q.length>2&&Q.every((x,i)=>!i||Q[i-1]>=x),'ordena por cantidad de mayor a menor',Q.slice(0,6).join(' '));
    await elegir('Ordenar','Costo: menor a mayor');const C=col(4).map(t=>num(t));
    ver(C.every((x,i)=>!i||C[i-1]<=x),'ordena por costo de menor a mayor',C.slice(0,6).join(' '));
    await elegir('Ordenar','Fecha: más antiguos primero');const F=S.movs.filter(m=>m.alm===S.alm);
    ver(col(0)[0]===fd(F.map(m=>m.fecha).sort()[0]),'fecha: los más antiguos primero',col(0)[0]);
    await menu('Inventario','Lotes');await elegir('Ver lotes','Por producto');
    ver(document.querySelectorAll('#view tr.grp').length>0&&/sale primero/.test(document.querySelector('#view').innerText),'por producto: un grupo por producto y el lote que sale primero');
    await elegir('Ver lotes','Por proveedor');const pv=document.querySelector('#view .ltp-prov'),gr=pv?.querySelector('.ltp-grid');
    ver(!!pv&&/PLASTIRIEGO|RIEGO ANDINO/.test(document.querySelector('#view .ltp').innerText),'por proveedor: cada proveedor con sus productos',pv?.innerText.slice(0,80));
    ver(gr&&getComputedStyle(gr).gridTemplateColumns.split(' ').length===2,'dos productos por fila',gr&&getComputedStyle(gr).gridTemplateColumns);
    await elegir('Ver lotes','Todos los lotes');
  });
},
/* ===================== NUBE · dos equipos con Google Sheets (falso: pruebas/nube-prueba.js) ===================== */
nubeA:async()=>{
  await caso('N1','Equipo A abre por primera vez: sube los datos de ejemplo',async()=>{
    await esperarNube();
    ver(NUBE.listo&&NUBE.estado==='ok','conectado y los datos de ejemplo subidos',NUBE.err);
    ver(NUBE.dev===1,'es el equipo 1',NUBE.dev);
    ver(/Guardado en Sheets/.test(document.querySelector('.cfoot')?.innerText||''),'abajo del menú dice «Guardado en Sheets»');
    ver(!document.querySelector('#reset'),'ya no está «Reiniciar datos» (borraría lo real)');
    ver(!/Mejoras/.test(document.querySelector('#nav,nav')?.innerText||''),'«Mejoras reportadas» no está en el menú');
  });
  await caso('N2','Los datos de ejemplo dicen «demo» en las listas',async()=>{
    await menu('Inventario','Productos');ver(document.querySelectorAll('#view .dmc').length>0,'productos con la etiqueta demo',document.querySelectorAll('#view .dmc').length);
    await menu('Compras','Compras');ver(document.querySelectorAll('#view .dmc').length>0,'compras con la etiqueta demo',document.querySelectorAll('#view .dmc').length);
    await menu('Compras','Proveedores');ver(document.querySelectorAll('#view .dmc').length>0,'proveedores con la etiqueta demo',document.querySelectorAll('#view .dmc').length);
  });
  await caso('N3','Equipo A registra una compra real',async()=>{
    await nuevaCompra({prov:'PLASTIRIEGO',doc:'Factura',nc:'7001',L:[['Tubo PVC 1/2" × 6 m','10','25']],met:'Efectivo'});await confirmar();
    const c=S.compras.find(c=>c.nc==='7001');ver(!!c&&!c.demo,'la compra nueva no lleva la marca demo (es REAL)');
    ver(c&&c.id%1000===1,'su id termina en el número del equipo',c?.id);
    await esperarSubida();ver(nbDiff().length===0&&NUBE.estado==='ok','quedó guardada en Sheets',NUBE.err);
    await menu('Compras','Compras');const tr=document.querySelector('#view tr[data-id="'+c.id+'"],#view tr[data-cid="'+c.id+'"]');
    ver(tr&&!tr.querySelector('.dmc'),'en la lista no dice demo');
  });
  await caso('N4','Equipo A reporta una mejora',async()=>{
    await clic('Reportar mejora');await escribir('Cuéntalo con tus palabras','Prueba: quiero ver qué guardó el otro equipo.');await clic('Guardar reporte');
    await esperarSubida();ver(S.mej.some(m=>/otro equipo/.test(m.txt))&&nbDiff().length===0,'reporte guardado en Sheets');
  });
  await caso('NV1','Equipo A vende a un cliente nuevo',async()=>{
    await menu('Ventas','Nueva venta');await clic('+ Nuevo cliente');
    await escribir('Nombre','Cliente de prueba A');await escribir('Celular','79990002');await clic('Guardar cliente');
    await clic('Tubo PVC 1/2" × 6 m');await escribir('P.U.','100');
    await clic('Realizar venta');await clic('Confirmar venta');await clic('Cerrar');
    await esperarSubida();
    ver(S.ventas.length===1&&nbDiff().length===0,'venta y cliente enviados al Sheets falso');
  });
},
nubeB:async()=>{
  await caso('N5','Equipo B abre: trae todo de Sheets',async()=>{
    await esperarNube();ver(NUBE.listo&&NUBE.estado==='ok','conectado',NUBE.err);
    ver(NUBE.dev===2,'es el equipo 2',NUBE.dev);
    ver(S.compras.some(c=>c.nc==='7001'&&!c.demo),'ve la compra real de A');
    ver(S.prods.length>10&&S.prods.every(p=>p.demo),'los productos de ejemplo siguen marcados demo',S.prods.length);
    ver(S.mej.some(m=>/otro equipo/.test(m.txt)),'ve el reporte de mejora de A');
    ver(S.ventas.length===1&&S.clientes.some(c=>c.id==S.ventas[0].cliente&&c.n==='Cliente de prueba A'),'ve la venta y el cliente de A');
    window.EXTRA={tuboB:stk('Tubo PVC 1/2" × 6 m').stock};
  });
  await caso('N6','Equipo B registra otra compra',async()=>{
    await nuevaCompra({prov:'RIEGO ANDINO',doc:'Nota de venta',nc:'7002',L:[['Aspersor de impacto 1/2"','5','70']],met:'Efectivo'});await confirmar();
    const c=S.compras.find(c=>c.nc==='7002');ver(c&&c.id%1000===2,'su id termina en 2 (no choca con los de A)',c?.id);
    const N=S.compras.map(c=>c.num);ver(new Set(N).size===N.length,'ningún número de compra repetido',c?.num);
    await esperarSubida();ver(nbDiff().length===0&&NUBE.estado==='ok','quedó guardada en Sheets',NUBE.err);
  });
},
nubeC:async()=>{
  await caso('N7','Equipo A vuelve a abrir: ve lo de B',async()=>{
    await esperarNube();ver(NUBE.dev===1,'sigue siendo el equipo 1',NUBE.dev);
    ver(S.compras.some(c=>c.nc==='7002'),'ve la compra de B');
    const mal=[];Object.entries(S.pa).forEach(([k,pa])=>{const [pid,alm]=k.split('-').map(Number);let st=0,pr=0;
      S.movs.filter(m=>m.pid===pid&&m.alm===alm).sort((a,b)=>(a._t||0)-(b._t||0)).forEach(m=>{if(m.q>0){const t=st+m.q;pr=st>0?(st*pr+m.q*m.costo)/t:m.costo;st=t}else{const t=r4(st+m.q);if(t>0)pr=Math.max(0,(st*pr+m.q*m.costo)/t);st=t}});
      if(Math.abs(st-pa.stock)>1e-6||Math.abs(pr-pa.prom)>1e-4)mal.push(k+': '+pa.stock+'/'+st+' '+pa.prom+'/'+pr)});
    ver(!mal.length,'el stock y el costo promedio salen igual de los movimientos ('+Object.keys(S.pa).length+' productos por almacén)',mal.slice(0,5).join(' · '));
  });
  await caso('N8','Llega un movimiento de otro equipo mientras A trabaja',async()=>{
    const p=prod('Codo PVC 1/2" × 90°'),st=PA(p.id,1).stock,pr=PA(p.id,1).prom;
    const mv={id:99099,fecha:HOY,pid:p.id,alm:1,tipo:'COMPRA',doc:'PRUEBA',q:10,costo:2,saldo:st+10,prom:0,_t:Date.now()*1000+5e9};
    await nbPost({accion:'guardar',dispositivo:99,por:'Prueba',cambios:[{col:'movs',clave:'99099',origen:'REAL',resumen:'prueba',datos:JSON.stringify(mv)}]});
    await nbBajar();ver(PA(p.id,1).stock===r4(st+10),'el stock sube 10',st+' → '+PA(p.id,1).stock);
    ver(Math.abs(PA(p.id,1).prom-(st*pr+20)/(st+10))<1e-6,'el costo promedio se recalcula',PA(p.id,1).prom);
    await nbPost({accion:'guardar',dispositivo:99,por:'Prueba',cambios:[{col:'movs',clave:'99099',borrado:true}]});
    await nbBajar();ver(PA(p.id,1).stock===st&&Math.abs(PA(p.id,1).prom-pr)<1e-6,'al quitarlo vuelve como estaba',PA(p.id,1).stock);
  });
  await caso('N9','Ruta escondida de «Mejoras reportadas»',async()=>{
    location.hash=CONFIG.RUTA_MEJORAS;await nap(300);
    ver(S.view==='mejoras','con el enlace se abre',S.view);
    ver(/otro equipo/.test(document.querySelector('#view').innerText),'muestra el reporte del equipo A');
    ver(/Google Sheets/.test(document.querySelector('#view').innerText),'dice que se guardan en Google Sheets');
    await menu('Compras','Compras');ver(S.view!=='mejoras'&&location.hash!==CONFIG.RUTA_MEJORAS,'al ir a otra pantalla se cierra y el enlace se limpia',location.hash);
  });
}
};

// Las acciones pertenecen a la barra. Volvemos a buscarla tras cada render.
const barraVentas=()=>capa().querySelector('.vl-bar');
const botonVentas=t=>buscar('button',t,barraVentas());
async function accionVentas(f,t){
  await marcarFila(f);
  await clic(t,{en:barraVentas()});
}
const pestañaVentas=t=>clic(t,{en:capa().querySelector('.tabs')});

/* Quinta jornada · ventas al contado, crédito y cobros. Arranca con la fase 4 y el stock de sus compras. */
FASES[5]=async()=>{
  const tubo='Tubo PVC 1/2" × 6 m',mang='Manguera de goteo 16 mm',inicio=stk(tubo).stock;
  let numero;
  await caso('V1','Alta de cliente desde Clientes',async()=>{
    await menu('Ventas','Clientes');await clic('+ Nuevo cliente');
    await escribir('Nombre','Riegos del Valle');await elegir('Tipo de documento','NIT');
    await escribir('Documento','1234567011');await escribir('Celular','71234567');
    await escribir('Razón social','Riegos del Valle SRL');await clic('Guardar cliente');
    ver(!!fila('Riegos del Valle')&&S.clientes.some(c=>c.nit==='1234567011'),'cliente y NIT en la ficha');
  });
  await caso('V2','Mostrador, efectivo y nota en el visor',async()=>{
    await menu('Ventas','Nueva venta');await clic('Buscar (F9)');await marcarFila(tubo);await clic('Agregar (1)');
    await escribir('Cant.','2');await clic('Realizar venta');
    await escribir('Efectivo','1');await clic('Confirmar venta');
    ver(!S.ventas.length&&stk(tubo).stock===inicio&&/Faltan/.test(capa().innerText),'no acepta efectivo insuficiente');
    await escribir('Efectivo','200');await clic('Confirmar venta');
    const v=S.ventas.at(-1);numero=v.num;
    ver(!v.cliente&&v.cambio===r2(200-v.total)&&stk(tubo).stock===inicio-2,'mostrador con cambio y salida de dos tubos');
    ver(S.modals.at(-1)?.type==='pdf'&&!!capa().querySelector('.pv-page .pdf')&&/NOTA DE VENTA/.test(capa().innerText),'nota de venta en M.pdf');
    await clic('Nota de entrega');ver(/NOTA DE ENTREGA/.test(capa().innerText),'cambia a nota de entrega');await clic('Cerrar');
  });
  await caso('V3','Factura, descuento, QR y efectivo',async()=>{
    await menu('Ventas','Nueva venta');await elegir('Cliente','Riegos del Valle');await clic(tubo);
    await escribir('P.U.','100');await escribir('Descuento general','10');
    await marcar('Con factura');await marcar('Con factura',false);await marcar('Con factura');
    ver(campo('NIT o CI').value==='1234567011','NIT de la ficha');
    await clic('Realizar venta');await escribir('QR','60');await escribir('N.º comprobante QR','QR123');
    await escribir('Efectivo','50');await clic('Confirmar venta');
    const v=S.ventas.at(-1);
    ver(v.factura&&v.recargo===11.7&&v.total===101.7,'un solo 13 % sobre Bs 90');
    ver(v.pagos.QR.ref==='QR123'&&v.pagos.EFECTIVO.monto===41.7&&v.cambio===8.3,'pago combinado y cambio en efectivo');
    await clic('Cerrar');await clic('Lista de ventas');await marcar('Falta N.º de factura');
    ver(!!fila(v.num)&&!fila(numero),'filtro de facturas pendientes');
    await marcar('Falta N.º de factura',false);
  });
  await caso('V4','Editar por diferencia y conservar número',async()=>{
    await menu('Ventas','Ventas');const antes=stk(tubo).stock,m=S.movs.length;
    await accionVentas(numero,'Editar');await escribir('Cant.','5');await escribir('Motivo de edición','Se llevó tres tubos más');
    await clic('Guardar cambios');await clic('Confirmar edición');
    const v=S.ventas.find(x=>x.num===numero);
    ver(stk(tubo).stock===antes-3&&S.movs.length===m+1&&S.movs.at(-1).q===-3,'solo salen los tres adicionales');
    ver(v.hist.length===1&&v.hist[0].antes!==v.hist[0].despues&&v.lines[0].q===5,'mismo número e historial antes y después');
    await clic('Cerrar');await menu('Inicio');ver(capa().innerText.includes('Ventas editadas'),'el dueño ve la edición en Inicio');
  });
  await caso('V5','Anulación con motivo',async()=>{
    await menu('Ventas','Ventas');const antes=stk(tubo).stock;
    await accionVentas(numero,'Anular');await clic('Confirmar anulación');
    ver(stk(tubo).stock===antes&&/Escribe el motivo/.test(capa().innerText),'sin motivo no anula');
    await escribir('Motivo de anulación','No se realizó la venta');await clic('Confirmar anulación');
    ver(stk(tubo).stock===antes+5&&S.movs.at(-1).q===5&&S.ventas.find(x=>x.num===numero).motivo,'vuelven los cinco tubos y queda el motivo');
    await pestañaVentas('Anuladas');await accionVentas(numero,'Ver');ver(!!capa().querySelector('.pd-stamp'),'nota marcada como anulada');await clic('Cerrar');await pestañaVentas('Vigentes');
  });
  await caso('V6','Vendedor, metros y rollos, autorización de precio',async()=>{
    await almacen('Tienda Quillacollo');await usuario('Vendedor');await menu('Ventas','Nueva venta');
    await clic('+ Nuevo cliente');await escribir('Nombre','Juana Rojas');await escribir('Celular','76543210');await clic('Guardar cliente');
    ver(S.clientes.some(c=>c.n==='Juana Rojas'&&c.id==S.vf.cliente),'alta rápida y selección');
    await clic(mang);await escribir('P.U.','1');
    ver(/Bajo el costo/.test(capa().innerText),'avisa al vender un metro debajo del costo');
    await elegir('Presentación','Rollo 100 m');
    ver(num(campo('P.U.').value)===stk(mang,2).precio*100,'sugerencia por rollo');
    await escribir('P.U.','200');
    ver(/Bajo el costo/.test(capa().innerText)&&!/Costo Bs|Margen \d|Inventario|Compras/.test(capa().innerText),'semáforo sin costo ni margen numérico');
    const st=stk(mang,2).stock;
    await clic('Realizar venta');ver(!S.modals.length&&stk(mang,2).stock===st,'Vendedor bloqueado');
    await clic('Pedir autorización');await usuario('Dueño');await menu('Inicio');await clic('Autorizar precio');
    const permiso=S.permisosVenta.at(-1);
    ver(permiso.estado==='AUTORIZADO'&&permiso.resPor==='DUENO'&&permiso.resFecha===HOY&&!!permiso.resuelto,'fecha, hora y dueño al autorizar');
    await usuario('Vendedor');await clic('Realizar venta');await clic('Confirmar venta');
    const v=S.ventas.at(-1);
    ver(permiso.estado==='USADO'&&permiso.resPor==='VENDEDOR'&&permiso.resFecha===HOY,'quién usó el permiso y cuándo');
    ver(v.alm===2&&v.vendedor==='VENDEDOR'&&v.usuario==='VENDEDOR'&&stk(mang,2).stock===st-100,'venta autorizada de 100 m en Quillacollo');
    await clic('Cerrar');await clic('Lista de ventas');
    await marcarFila(v.num);const propia=botonVentas('Editar')?.disabled===false;
    await marcarFila(S.ventas.find(x=>x.factura).num);
    ver(propia&&botonVentas('Editar')?.disabled,'edita sus propias ventas del día');
    await usuario('Dueño');await almacen('Almacén central');
  });
  await caso('V7','Stock agregado, kit y servicio',async()=>{
    // I18 desactivó el servicio.
    await menu('Inventario','Productos');await elegir('Estado','Inactivos');await marcarFila('Instalación de riego');await clic('Activar');
    await menu('Ventas','Nueva venta');await clic('Buscar (F9)');await marcarFila('Kit riego');await marcarFila('Instalación de riego');await clic('Agregar (2)');
    const st=stk(tubo).stock;
    const kit=()=>[...capa().querySelectorAll('.v-linea')].find(e=>e.innerText.includes('Kit riego'));
    await escribir('Cant.','9999',{en:kit()});await clic('Realizar venta');
    ver(!S.modals.length&&stk(tubo).stock===st,'no permite vender sin componentes suficientes');
    await escribir('Cant.','1',{en:kit()});await escribir('P.U.','500',{en:kit()});await clic('Realizar venta');await clic('Confirmar venta');
    ver(stk(tubo).stock===st-2&&S.ventas.at(-1).salidas.length===3,'solo salen los tres componentes del kit');
    await clic('Cerrar');
  });
  await caso('V8','Vendedores distintos y permiso de edición',async()=>{
    await menu('Ventas','Nueva venta');await clic('Reglas de venta');
    await escribir('Vendedores','Rosa, José');await clic('Guardar');
    await usuario('Vendedor');await clic(tubo);await escribir('P.U.','80');
    await clic('Realizar venta');await clic('Confirmar venta');await clic('Cerrar');
    const v=S.ventas.at(-1);
    await clic('Lista de ventas');await marcarFila(v.num);ver(botonVentas('Editar')?.disabled===false,'Rosa puede editar su venta');
    await elegir(document.querySelector('#top [data-b="vOperador"]'),'José');
    await marcarFila(v.num);ver(botonVentas('Editar')?.disabled,'José no puede editar la venta de Rosa');
    await usuario('Dueño');
  });

  const nombre='Riegos del Valle',cliente=()=>S.clientes.find(c=>c.n===nombre);
  let primera,segunda,recibo;
  const venta=n=>S.ventas.find(v=>v.num===n);
  const credito=async monto=>{
    await menu('Ventas','Nueva venta');await elegir('Cliente',nombre);await clic(tubo);
    await escribir('P.U.',monto);await clic('Realizar venta');await marcar('Pago posterior');
  };
  await caso('V9','Crédito con adelanto y vencimiento automático',async()=>{
    await menu('Ventas','Clientes');await accionVentas(nombre,'Editar');
    await escribir('Límite de crédito','200');await escribir('Días de crédito','10');await clic('Guardar cliente');
    await usuario('Vendedor');await accionVentas(nombre,'Editar');
    ver(!campo('Límite de crédito')&&!campo('Días de crédito'),'solo el dueño cambia las condiciones');await clic('Volver');
    await credito('120');await escribir('Efectivo','20');
    ver(campo('Vencimiento').value==='2026-12-26','diez días desde el 16 de diciembre');
    await clic('Confirmar venta');primera=S.ventas.at(-1).num;
    ver(venta(primera).saldo===100&&venta(primera).venc==='2026-12-26'&&capa().innerText.includes('26/12/2026'),'adelanto descontado y vencimiento en la nota');
    await clic('Cerrar');
  });
  await caso('V10','Límite del Vendedor y autorización del dueño',async()=>{
    const n=S.ventas.length,st=stk(tubo).stock;
    await credito('110');await clic('Confirmar venta');
    ver(/Supera el límite/.test(capa().innerText)&&S.ventas.length===n&&stk(tubo).stock===st,'Bs 100 + 110 superan el límite de 200');
    await clic('Volver');await usuario('Dueño');await clic('Realizar venta');await marcar('Pago posterior');
    await clic('Confirmar venta');ver(S.ventas.length===n,'el dueño debe autorizar expresamente');
    await marcar('Autorizo esta excepción');await clic('Confirmar venta');segunda=S.ventas.at(-1).num;
    ver(venta(segunda).excepcion?.por==='Dueño'&&venta(segunda).saldo===110,'constancia en la venta');await clic('Cerrar');
  });
  await caso('V11','Cobro parcial en tres toques y recibo numerado',async()=>{
    await usuario('Vendedor');await menu('Ventas','Cuentas por cobrar');
    await accionVentas(nombre,'Cobrar');await escribir('Efectivo','40');await clic('Confirmar cobro');
    const p=S.cobros.at(-1);recibo=p.num;
    ver(venta(primera).saldo===60&&venta(segunda).saldo===110&&p.monto===40,'cobra primero la venta más antigua');
    ver(S.modals.at(-1)?.type==='pdf'&&capa().querySelector('.pv-page .pdf')&&capa().innerText.includes(recibo)&&/RECIBO DE COBRO/i.test(capa().innerText)&&/Bolivianos/i.test(capa().innerText),'recibo en el visor con número e importe en letras');
    await clic('Cerrar');await usuario('Dueño');
  });
  await caso('V12','Estado de cuenta con ventas y cobros',async()=>{
    await accionVentas(nombre,'Estado de cuenta');
    const h=capa().querySelector('.pv-page .pdf')?.innerText||'';
    ver(S.modals.at(-1)?.type==='pdf'&&/ESTADO DE CUENTA/i.test(h)&&[primera,segunda,recibo,fm(170)].every(t=>h.includes(t)),'detalle del cliente y saldo Bs 170 en el visor');
    await clic('Cerrar');
  });
  await caso('V13','Cobro combinado, rango libre y anulación con motivo',async()=>{
    await accionVentas(nombre,'Cobrar');await escribir('Efectivo','50');await escribir('QR','30');
    await escribir('Banco · QR','BNB');await escribir('N.º comprobante QR','Q456');await clic('Confirmar cobro');
    const p=S.cobros.at(-1);
    ver(p.reparto.length===2&&p.pagos.QR.banco==='BNB'&&venta(primera).saldo===0&&venta(segunda).saldo===90,'reparte 60 y 20 en orden');
    await clic('Cerrar');await pestañaVentas('Cobros');await elegir('Fechas','Intervalo');await escribir('Desde','2026-10-01');await escribir('Hasta','2026-12-31');
    ver(!!fila(p.num)&&capa().innerText.includes('Efectivo Bs '+fm(90)),'más de 31 días y total por método');
    await accionVentas(p.num,'Anular');await clic('Confirmar anulación');
    ver(p.estado==='VIGENTE'&&/Escribe el motivo/.test(capa().innerText),'motivo obligatorio');
    await escribir('Motivo de anulación','Registro equivocado');await clic('Confirmar anulación');
    ver(p.estado==='ANULADO'&&p.motivo&&venta(primera).saldo===60&&venta(segunda).saldo===110&&capa().innerText.includes('Efectivo Bs '+fm(40)),'repone las dos deudas y descuenta el anulado');
  });
  await caso('V14','Editar crédito con cobros sin permitir anular la venta',async()=>{
    await menu('Ventas','Ventas');
    await marcarFila(primera);const bloqueada=botonVentas('Anular')?.disabled;
    await marcarFila(segunda);ver(bloqueada&&botonVentas('Anular')?.disabled===false,'solo la venta sin cobros vigentes permite anular');
    await accionVentas(primera,'Editar');await escribir('P.U.','50');await escribir('Motivo de edición','Corrección de precio');
    await clic('Guardar cambios');ver(!S.modals.length&&venta(primera).total===120,'no admite menos que adelanto más cobros');
    await escribir('P.U.','100');await clic('Guardar cambios');await clic('Confirmar edición');
    ver(venta(primera).cobros.length===1&&venta(primera).saldo===40,'Bs 100 menos 20 y 40');await clic('Cerrar');
  });
  await caso('V15','Clientes parecidos y Unir solo por el dueño',async()=>{
    const antes=cliente().id,docs=[...S.ventas,...S.cots,...S.cobros].filter(x=>x.cliente==antes);
    const impresos=docs.map(x=>[x.nombre,x.cel]),deuda=()=>r2(S.ventas.reduce((s,v)=>s+(v.estado==='VIGENTE'?v.saldo||0:0),0)),saldo=deuda();
    await menu('Ventas','Clientes');await clic('+ Nuevo cliente');await escribir('Nombre','Riegos del Vale');
    ver(capa().innerText.includes(nombre),'aviso por una letra de diferencia');
    await escribir('Nombre','Riego Valle');await escribir('Documento','1234567012');
    ver(capa().innerText.includes(nombre),'aviso por NIT casi igual');
    await escribir('Límite de crédito','500');await clic('Guardar cliente');
    ver(capa().innerText.includes('¿Es alguno de estos?')&&!S.clientes.some(x=>x.n==='Riego Valle'),'pide revisar antes de guardar');
    await clic('Es otra persona, crear igual');
    await usuario('Vendedor');await marcarFila('Riego Valle');ver(!botonVentas('Unir')&&!botonVentas('Posibles repetidos'),'el vendedor no une clientes ni revisa repetidos');
    await usuario('Dueño');await accionVentas('Riego Valle','Unir');await elegir('Ficha que se quitará',nombre);await clic('Confirmar unión');
    const c=S.clientes.find(x=>x.n==='Riego Valle');
    ver(cliente()?.activo===false&&cliente().unido.a===c.id&&cliente().unido.ventas===docs.length&&cliente().unido.saldo===saldo&&cliente().unido.por==='DUENO'&&cliente().unido.fecha===HOY&&!!cliente().unido.hora,'ficha inactiva con historial de unión');
    ver(!capa().querySelector('tr[data-p="vClientes"][data-id="'+antes+'"]')&&fila(c.n).innerText.includes(fm(saldo))&&deuda()===saldo,'solo la ficha activa con la misma deuda');
    ver(docs.every((x,i)=>x.cliente==c.id&&x.nombre===impresos[i][0]&&x.cel===impresos[i][1]),'respeta los datos impresos al mover documentos');
    await escribir('Buscar clientes','1234567011');
    ver(fila(c.n)?.innerText.includes('(unido desde Cód. '+antes+')'),'el NIT anterior lleva a la ficha que quedó');
    await escribir('Buscar clientes','');
    ver(c.cel==='71234567'&&S.ventas.every(v=>v.cliente!=antes)&&venta(primera).cliente==c.id&&S.cobros.every(p=>p.cliente==c.id),'conserva celular y traslada ventas y cobros, incluso anulados');
  });

  let original,pendiente,contado,financiada;
  const listaCot=()=>menu('Ventas','Cotizaciones');
  const guardarCot=async()=>{await clic('Guardar cotización');await clic('Cerrar')};
  await caso('V19','Cotizar en mostrador sin mover stock y ver PDF',async()=>{
    const st=stk(tubo).stock,m=S.movs.length;
    await usuario('Vendedor');await menu('Ventas','Nueva venta');await clic('Cotizar');
    await escribir('Nombre de mostrador','Marta Ríos');await clic(tubo);await escribir('Cant.','4');await escribir('P.U.','80');
    await escribir('Descuento general','20');await clic('Guardar cotización');
    ver(!S.cots.length,'pide celular también en mostrador');
    await escribir('Celular','72345678');await escribir('Referencia','Jardín norte');await escribir('Garantía','6 meses');
    await clic('Guardar cotización');original=S.cots.at(-1);
    ver(original.total===300&&original.validez===15&&stk(tubo).stock===st&&S.movs.length===m,'sin reserva ni salida');
    ver(S.modals.at(-1)?.type==='pdf'&&capa().querySelector('.pv-page .pdf')&&capa().querySelector('[data-a="docPrint"]')&&capa().querySelector('[data-a="docWa"]')&&/COTIZACIÓN/.test(capa().innerText),'visor con impresión y WhatsApp manual');
    await clic('Cerrar');
  });
  await caso('V20','Editar, duplicar y avisar tres días antes',async()=>{
    await listaCot();await accionVentas(original.num,'Editar');await escribir('Validez','3');await guardarCot();
    ver(S.cots.length===1&&original.venc==='2026-12-19','conserva el número y actualiza la fecha');
    await menu('Inicio');ver(capa().innerText.includes(original.num),'aviso al vendedor');
    await listaCot();await accionVentas(original.num,'Duplicar');await escribir('Referencia','Pendiente de enero');await guardarCot();
    pendiente=S.cots.at(-1);
    ver(pendiente.num!==original.num&&pendiente.total===300&&pendiente.garantia==='6 meses'&&original.ref==='Jardín norte','copia independiente');
  });
  await caso('V21','Cerrar como perdida con motivo',async()=>{
    await accionVentas(original.num,'Duplicar');await guardarCot();
    const c=S.cots.at(-1);
    await accionVentas(c.num,'Marcar perdida');await clic('Confirmar pérdida');
    ver(c.estado==='Vigente'&&/Indica el motivo/.test(capa().innerText),'exige motivo');
    await elegir('Motivo de pérdida','Precio');await escribir('Detalle','Fuera de presupuesto');await clic('Confirmar pérdida');
    await pestañaVentas('Perdidas');await marcarFila(c.num);
    ver(c.estado==='Perdida'&&fila(c.num).innerText.includes('Fuera de presupuesto')&&botonVentas('Vender')?.disabled,'queda cerrada con detalle');
  });
  await caso('V22','Precio actualizado y conversión al contado',async()=>{
    await usuario('Dueño');await menu('Inventario','Productos');await elegir('Estado','Activos');await marcarFila(tubo);
    await clic('✎ Ver / editar');await escribir('Precio final (Bs)','40');await clic('Guardar cambios');await clic('Cerrar');
    await usuario('Vendedor');await listaCot();await pestañaVentas('Vigentes');await accionVentas(original.num,'Vender');
    ver(num(campo('P.U.').value)===80&&/Cambió el precio/.test(capa().innerText),'avisa y conserva lo cotizado');
    await clic('Usar precio actual');ver(num(campo('P.U.').value)===40,'permite tomar el precio de lista');await clic('Volver al cotizado');
    await marcar('Entrega pendiente');await escribir('Fecha de entrega','2026-12-20');await clic('Realizar venta');
    ver(original.estado==='Vigente','abrir el pago no convierte');await clic('Confirmar venta');await clic('Cerrar');
    contado=S.ventas.at(-1);await listaCot();
    await pestañaVentas('Convertidas');await marcarFila(original.num);
    ver(original.venta===contado.id&&contado.total===300&&contado.nombre==='Marta Ríos'&&fila(original.num).innerText.includes('Convertida')&&botonVentas('Editar')?.disabled&&botonVentas('Vender')?.disabled,'venta enlazada sin doble conversión');
    await accionVentas(original.num,'Ver venta');ver(capa().innerText.includes(contado.num),'nota enlazada');await clic('Cerrar');
  });
  await caso('V23','Por entregar y entrega realizada',async()=>{
    await menu('Ventas','Ventas');await pestañaVentas('Por entregar');
    ver(fila(contado.num).innerText.includes('20/12/2026'),'fecha de entrega');
    await accionVentas(contado.num,'Marcar entregada');ver(!fila(contado.num)&&!!contado.entregada,'sale de pendientes');
    await pestañaVentas('Vigentes');
  });
  await caso('V24','Devolución al contado con autorización y reembolso',async()=>{
    const st=stk(tubo).stock,m=S.movs.length;
    await accionVentas(contado.num,'Solicitar devolución');await escribir('Cantidad a devolver','2');
    await clic('Pedir autorización');ver(/Escribe el motivo/.test(capa().innerText),'exige motivo');
    await escribir('Motivo de devolución','Sobraron dos tubos');await elegir('Reembolso','QR');await clic('Pedir autorización');
    ver(!contado.devols&&stk(tubo).stock===st,'el vendedor solo solicita');
    await usuario('Dueño');await menu('Inicio');await clic('Revisar devolución');await clic('Autorizar y registrar');
    const d=contado.devols[0],permiso=S.permisosVenta.at(-1);
    ver(permiso.estado==='USADO'&&permiso.resPor==='DUENO'&&permiso.resFecha===HOY,'devolución autorizada y registrada por el dueño');
    ver(d.met==='QR'&&d.dinero===150&&stk(tubo).stock===st+2&&S.movs.length===m+1&&S.movs.at(-1).doc===d.num,'un movimiento y reembolso con descuento prorrateado');
    ver(S.modals.at(-1)?.type==='pdf'&&/NOTA DE DEVOLUCIÓN/.test(capa().innerText)&&capa().querySelector('.pv-page .pdf'),'nota en el visor');await clic('Cerrar');
  });
  await caso('V25','Impedir exceso y anulación tras devolver',async()=>{
    await menu('Ventas','Ventas');const st=stk(tubo).stock;
    await marcarFila(contado.num);ver(botonVentas('Anular')?.disabled&&fila(contado.num).innerText.includes(contado.devols[0].num),'devolución visible y anulación bloqueada');
    await accionVentas(contado.num,'Devolver');await escribir('Cantidad a devolver','3');await escribir('Motivo de devolución','Exceso');await clic('Confirmar devolución');
    ver(/Máximo 2/.test(capa().innerText)&&contado.devols.length===1&&stk(tubo).stock===st,'solo quedan dos');await clic('Volver');
  });
  await caso('V26','Conversión a crédito con control del límite',async()=>{
    await usuario('Vendedor');await listaCot();await pestañaVentas('Convertidas');await accionVentas(original.num,'Duplicar');await elegir('Cliente','Riego Valle');
    await escribir('Referencia','Proyecto sur');await escribir('P.U.','100');await escribir('Descuento general','0');await guardarCot();
    const c=S.cots.at(-1),st=stk(tubo).stock;
    await accionVentas(c.num,'Vender');await clic('Realizar venta');await marcar('Pago posterior');await clic('Confirmar venta');
    ver(/Supera el límite/.test(capa().innerText)&&!c.venta&&stk(tubo).stock===st,'150 + 400 supera 500 y no convierte');
    await clic('Volver');await escribir('Cant.','3');await clic('Realizar venta');await marcar('Pago posterior');await clic('Confirmar venta');await clic('Cerrar');
    financiada=S.ventas.at(-1);
    ver(c.venta===financiada.id&&c.total===400&&financiada.saldo===300&&stk(tubo).stock===st-3,'venta editable sin alterar lo cotizado');
  });
  await caso('V27','Devolución a crédito y devolución mixta',async()=>{
    await usuario('Dueño');await menu('Ventas','Ventas');
    const devolver=async q=>{
      await accionVentas(financiada.num,'Devolver');await escribir('Cantidad a devolver',q);
      await escribir('Motivo de devolución','Cambio de proyecto');await clic('Confirmar devolución');await clic('Cerrar');
    };
    await devolver('1');ver(financiada.saldo===200&&financiada.devols[0].abono===100,'baja la deuda y no genera un cobro');
    await accionVentas(financiada.num,'Cobrar');await escribir('Efectivo','150');await clic('Confirmar cobro');await clic('Cerrar');
    await devolver('2');const d=financiada.devols[1];
    ver(!financiada.saldo&&d.abono===50&&d.dinero===150&&d.met==='EFECTIVO','cancela el saldo de 50 y reintegra 150');
  });
  await caso('V27b','Permiso del día y un movimiento por lote',async()=>{
    await menu('Ventas','Nueva venta');await clic('Reglas de venta');
    await marcar('El Vendedor puede devolver');await clic('Guardar');await usuario('Vendedor');
    const peg='Pegamento PVC 1/4 gal',st=stk(peg).stock;
    await clic(peg);await escribir('Cant.','4');await clic('Realizar venta');await clic('Confirmar venta');await clic('Cerrar');
    const n=S.ventas.at(-1).num;
    await clic('Lista de ventas');await accionVentas(n,'Editar');await escribir('Cant.','9');
    await escribir('Motivo de edición','Cinco adicionales');await clic('Guardar cambios');await clic('Confirmar edición');await clic('Cerrar');
    const m=S.movs.length;
    await accionVentas(n,'Devolver');await escribir('Cantidad a devolver','8');await escribir('Motivo de devolución','Sobrante');
    await clic('Confirmar devolución');await clic('Cerrar');
    const lotes=S.lotes.filter(l=>l.pid===prod(peg).id&&l.alm===1);
    ver(stk(peg).stock===st-1&&S.movs.length===m+2&&lotes.find(l=>l.num==='P-2610').disp===5&&lotes.find(l=>l.num==='P-2611').disp===10,'tres salidas y dos entradas en los lotes originales');
    await usuario('Dueño');await menu('Ventas','Nueva venta');await clic('Reglas de venta');
    await marcar('El Vendedor puede devolver',false);await clic('Guardar');
  });
  await caso('V34','Vence primero o entró primero según Reglas',async()=>{
    const peg='Pegamento PVC 1/4 gal';
    await nuevaCompra({prov:'FERRETERÍA SAN MARTÍN',doc:'Nota de venta',nc:'9340',L:[[peg,'4','37,50',{lote:'P-CORTO',venc:'2026-12-31'}]]});
    await confirmar();await clic('Cerrar');
    const vender=async()=>{
      await clic(peg);await clic('Realizar venta');await clic('Confirmar venta');await clic('Cerrar');
      return S.ventas.at(-1).salidas[0].lote;
    };
    await menu('Ventas','Nueva venta');
    const lote=n=>S.lotes.find(l=>l.num===n&&l.alm===1);
    ver(lote('P-CORTO').fecha>lote('P-2610').fecha&&await vender()==='P-CORTO','por defecto sale el más próximo a vencer aunque llegó después');
    await clic('Reglas de venta');await elegir('Salida de lotes','Entró primero');await clic('Guardar');
    ver(await vender()==='P-2610'&&lote('P-CORTO').disp===3,'con PEPS sale el de ingreso más antiguo');
    await clic('Reglas de venta');await elegir('Salida de lotes','Vence primero');await clic('Guardar');
  });
  await caso('V35','NIT único en venta, alta completa y edición',async()=>{
    const n=S.clientes.length,c=S.clientes.find(x=>x.n==='Riego Valle');
    await menu('Ventas','Nueva venta');await escribir('Buscar cliente','1234567012');await clic('+ Nuevo cliente');
    ver(campo('NIT o CI').value===c.nit,'la búsqueda se copia al documento');
    await escribir('Nombre','Otro negocio');await escribir('NIT o CI','123.456 7012');await clic('Guardar cliente');
    ver(S.clientes.length===n&&capa().innerText.includes(c.n),'bloquea el mismo documento con puntos y espacios');
    await clic('Usar este cliente');ver(S.vf.cliente==c.id,'selecciona al cliente existente');await clic('Restablecer');
    await menu('Ventas','Clientes');await clic('+ Nuevo cliente');await escribir('Nombre','Otro negocio');
    await escribir('Documento',c.nit);await clic('Guardar cliente');await clic('Abrir su ficha');
    ver(campo('Nombre').value===c.n&&S.clientes.length===n,'abre la ficha del titular');await clic('Volver');
    await accionVentas('Juana Rojas','Editar');await escribir('Documento',c.nit);await clic('Guardar cliente');
    ver(!!buscar('button','Abrir su ficha')&&!S.clientes.find(x=>x.n==='Juana Rojas').nit,'tampoco se permite al editar');await clic('Volver');
  });
  await caso('V36','Vínculo con el proveedor en ambas fichas',async()=>{
    const p=prov('PLASTIRIEGO S.R.L.');
    await menu('Ventas','Clientes');await clic('+ Nuevo cliente');await escribir('Documento',p.nit);
    ver(capa().innerText.includes('Este NIT es del proveedor '+p.n)&&campo('Nombre').value===p.n&&campo('Razón social').value===p.n&&campo('Celular').value===p.cel,'avisa y completa los campos vacíos');
    await clic('Guardar cliente');ver(S.clientes.some(c=>c.prov===p.id&&c.nit===p.nit),'queda vinculado');
    await accionVentas(p.n,'Editar');ver(capa().innerText.includes('También es proveedor: '+p.n),'ficha de cliente');await clic('Volver');
    await menu('Compras','Proveedores');await marcarFila(p.n);await clic('Editar');
    ver(capa().innerText.includes('También es cliente: '+p.n),'ficha de proveedor');await clic('Cerrar');
  });
  await caso('V37','Buscar, usar o crear un cliente parecido',async()=>{
    const n=S.clientes.length,juana=S.clientes.find(c=>c.n==='Juana Rojas');
    await menu('Ventas','Nueva venta');await escribir('Buscar cliente',juana.cel);
    ver(!!buscar('[data-a="vElegirCliente"]',juana.n),'encuentra por celular');
    await clic('+ Nuevo cliente');ver(campo('Celular').value===juana.cel,'ocho dígitos completan el celular');
    await escribir('Nombre','Tienda de Juana');await clic('Guardar cliente');
    ver(capa().innerText.includes('Este celular es de Juana Rojas.'),'aviso de celular compartido');
    await clic('Usar este');ver(S.clientes.length===n&&S.vf.cliente==juana.id,'usar no crea otra ficha');
    await escribir('Buscar cliente','JUÁNA  ROJAS.');await clic('+ Nuevo cliente');await clic('Guardar cliente');
    ver(S.toast.includes('Escribe el celular o el NIT/CI')&&S.clientes.length===n,'sin celular ni documento no se guarda');
    await escribir('Celular','79990001');await clic('Guardar cliente');
    ver(capa().innerText.includes('¿Es alguno de estos?')&&capa().innerText.includes(juana.n),'ignora espacios, tildes, mayúsculas y puntos');
    await clic('Es otra persona, crear igual');const otra=S.clientes.at(-1);
    ver(S.clientes.length===n+1&&otra.creado===HOY&&otra.por==='DUENO'&&S.vf.cliente==otra.id,'crea con fecha y usuario');
    await clic('Restablecer');await menu('Inicio');await clic('Clientes nuevos parecidos a otros');
    ver(capa().innerText.includes(juana.n)&&!!buscar('button','Unir'),'Inicio abre los grupos del dueño');await clic('Cerrar');
  });
  await caso('V38','Dejar una solicitud pendiente para la fase 6',async()=>{
    await usuario('Vendedor');await menu('Ventas','Nueva venta');await elegir(document.querySelector('#top [data-b="vOperador"]'),'Rosa');
    await clic(tubo);await escribir('P.U.','1');await clic('Pedir autorización');
    ver(S.permisosVenta.at(-1).estado==='PENDIENTE','queda pendiente de precio');await clic('Restablecer');await usuario('Dueño');
  });
};
/* Sexta jornada · 8 de enero, con los créditos del 16 de diciembre. */
FASES[6]=async()=>{
  const nombre='Riego Valle',inicio=()=>document.querySelector('[aria-label="Por cobrar"]');
  await caso('V16','Mora en Inicio y en Cuentas por cobrar',async()=>{
    await menu('Inicio');
    ver(HOY==='2027-01-08'&&inicio().innerText.includes('71234567')&&inicio().innerText.includes('13 días de mora')&&inicio().innerText.includes(fm(150)),'vencido desde el 26 de diciembre, con celular');
    await menu('Ventas','Cuentas por cobrar');
    const h=fila(nombre).innerText;
    ver(h.includes('13 días')&&h.split(fm(150)).length===3,'saldo y vencido de Bs 150, con días de mora');
    await accionVentas(nombre,'Ver detalle');
    const detalle=()=>capa().querySelector('.vl-det');
    await clic('Con saldo',{en:detalle()});
    ver(detalle().innerText.includes('Saldo total Bs '+fm(150))&&detalle().innerText.includes('13 días de mora'),'detalle con saldo y vencimiento');
    await clic('Pagados',{en:detalle()});
    ver(detalle().innerText.includes('Saldo total Bs '+fm(0))&&detalle().innerText.includes('Total cobrado Bs '+fm(190)),'al filtrar ventas se conserva el historial de cobros vigentes');
    await clic('Volver a cuentas');
  });
  await caso('V17','El Vendedor no da crédito en mora',async()=>{
    const n=S.ventas.length;
    await usuario('Vendedor');await menu('Ventas','Nueva venta');await elegir('Cliente',nombre);
    await clic('Tubo PVC 1/2" × 6 m');await escribir('P.U.','80');await clic('Realizar venta');await marcar('Pago posterior');await clic('Confirmar venta');
    ver(/Cliente en mora/.test(capa().innerText)&&!/Supera el límite/.test(capa().innerText)&&S.ventas.length===n,'bloqueado aunque sobra límite');
    await clic('Volver');await clic('Restablecer');await usuario('Dueño');
  });
  await caso('V18','Cobrar el saldo desde Inicio y dejar la cuenta en cero',async()=>{
    await menu('Inicio');await clic('Cobrar',{en:inicio()});await clic('Confirmar cobro');await clic('Cerrar');
    ver(inicio().innerText.includes(fm(110)),'la alerta cobra una sola venta');
    await menu('Ventas','Cuentas por cobrar');await accionVentas(nombre,'Cobrar');await clic('Confirmar cobro');await clic('Cerrar');
    ver(!fila(nombre)&&S.ventas.filter(v=>v.credito).every(v=>v.saldo===0),'sin saldo pendiente');
    await menu('Inicio');ver(!inicio().innerText.includes(nombre)&&!inicio().querySelector('[data-a="crVenta"]'),'desaparece la alerta');
  });
  await caso('V28','Vencimiento automático de diciembre',async()=>{
    await menu('Ventas','Cotizaciones');await pestañaVentas('Vencidas');
    const c=S.cots.find(x=>x.ref==='Pendiente de enero');
    ver(fila(c.num).innerText.includes('Vencida')&&c.venc==='2026-12-31','vence sin editar ni cerrar');
    await pestañaVentas('Vigentes');
  });
  await caso('V29','Conversión del dueño por rango y vendedor',async()=>{
    await elegir('Fechas','Intervalo');await escribir('Desde','2026-12-01');await escribir('Hasta','2026-12-31');
    const h=capa().innerText;
    ver(h.includes('2 de 4')&&h.includes('50 %')&&h.includes('Cotizado Bs '+fm(1300))&&h.includes('Vendido Bs '+fm(150)),'dos convertidas, una perdida y una vencida, con devoluciones descontadas');
    await elegir('Vendedor',vNombre(S.cots[0].vendedor));
    ver(capa().innerText.includes('2 de 4'),'se atribuyen al vendedor de la cotización');
    await usuario('Vendedor');ver(!capa().innerText.includes('Conversión de cotizaciones'),'indicador reservado al dueño');await usuario('Dueño');
  });
  // Mejoras tomadas de SIESAM (16-dic): vencidas, totales, filtros, Excel y PDF de cotización.
  const filas=()=>[...capa().querySelectorAll('.vl-tabla tbody.cg')];
  const excel=async boton=>{let r;const o=window.vCsv;window.vCsv=(n,H,F)=>{r={n,H,F}};try{await clic(boton)}finally{window.vCsv=o}return r};
  await caso('V30','Cotización vencida: se renueva antes de vender',async()=>{
    await elegir('Fechas','Todas las fechas');await elegir('Vendedor','Todos');await pestañaVentas('Vencidas');
    const c=S.cots.find(x=>x.ref==='Pendiente de enero');
    await marcarFila(c.num);
    const lineas=fila(c.num).closest('tbody').querySelectorAll('.ln');
    ver(botonVentas('Vender')?.disabled&&fila(c.num).innerText.includes('Edítala para renovarla')&&lineas.length===c.lines.length&&c.lines.every((l,i)=>lineas[i].innerText.includes(l.n)),'Vender apagado y detalle de productos visible');
    const cot=await excel('Descargar Excel');
    ver(cot.n==='cotizaciones'&&cot.F.length===filas().length&&cot.F.some(f=>f[0]===c.num),'Excel de cotizaciones vencidas');
    await accionVentas(c.num,'Editar');ver(S.vf.cot.fecha===HOY,'al editar toma la fecha de hoy');
    await clic('Guardar cotización');
    ver(/no reserva stock/.test(capa().innerText)&&capa().innerText.includes(fd(c.venc)),'PDF con validez y texto de cortesía');await clic('Cerrar');
    await marcarFila(c.num);ver(cotEstado(c)==='Vigente'&&c.venc===addD(HOY,c.validez)&&botonVentas('Vender')?.disabled===false,'renovada y lista para vender');
  });
  await caso('V31','Totales de ventas, vendedor, cliente y Excel',async()=>{
    await menu('Ventas','Ventas');
    const V=S.ventas.filter(v=>v.estado==='VIGENTE'),res=()=>capa().querySelector('.cq-res')?.innerText||'';
    const tot=r2(V.reduce((s,v)=>s+v.total-crSuma(v.devols||[],'total'),0));
    ver(res().includes(sN(V.length,'venta'))&&res().includes(fm(tot))&&/Utilidad bruta/.test(res()),'resumen sin anuladas y con devoluciones descontadas');
    const d=V.find(v=>v.devols?.length===1&&v.lines.length===1&&!v.recargo),l=d.lines[0],x=d.devols[0].lines[0];
    ver(vUtil(d).util===r2(d.total-d.devols[0].total-(l.q-x.q)*l.costo),'utilidad bruta descuenta lo devuelto y su costo');
    await usuario('Vendedor');const vendedor=await excel('Descargar Excel');
    ver(!vendedor.H.includes('Utilidad bruta')&&!vendedor.H.includes('Costo'),'Excel del vendedor sin costos ni utilidad');ver(res()&&!/Utilidad bruta/.test(res()),'sin utilidad para el Vendedor');await usuario('Dueño');
    const vend=V[0].vendedor;await elegir('Vendedor',vNombre(vend));
    ver(filas().length===V.filter(v=>v.vendedor===vend).length,'filtra por vendedor');await elegir('Vendedor','Todos los vendedores');
    const r=await excel('Descargar Excel');
    ver(r.n==='ventas'&&r.F.length===V.length&&r.H.includes('Utilidad bruta')&&r.F.some(f=>f[0]===V[0].num),'Excel con la lista filtrada');
    await pestañaVentas('Anuladas');
    const anuladas=await excel('Descargar Excel');
    ver(filas().length===S.ventas.length-V.length&&anuladas.F.length===filas().length&&S.ventas.every(v=>(v.estado==='VIGENTE'?r:anuladas).F.some(f=>f[0]===v.num)),'las dos pestañas y sus Excel cubren todas las ventas');
    await pestañaVentas('Vigentes');
    await menu('Ventas','Clientes');const c=S.clientes.find(x=>x.n===nombre);
    const clientes=await excel('Descargar Excel');
    ver(clientes.F.length===S.clientes.filter(x=>x.activo!==false).length&&clientes.H.includes('Última compra'),'Excel de clientes');
    await accionVentas(nombre,'Ventas');
    ver(S.view==='ventas'&&capa().innerText.includes('Cliente · '+nombre)&&filas().length===V.filter(v=>v.cliente==c.id).length,'ventas del cliente desde su ficha');
    await clic('Ver todos los clientes');ver(filas().length===V.length,'vuelve a la lista completa');
    await menu('Ventas','Cuentas por cobrar');await elegir('Saldo','Todos');
    const k=await excel('Descargar Excel');ver(k.n==='cuentas-por-cobrar'&&k.F.length===S.clientes.filter(x=>x.activo!==false).length&&k.H.includes('Días de mora'),'Excel de cuentas por cobrar');
    await elegir('Saldo','Con saldo');
    await pestañaVentas('Transacciones');await elegir('Cliente',nombre);
    const trans=await excel('Descargar Excel'),creditos=V.filter(v=>v.credito&&v.cliente==c.id);
    ver(trans.n==='transacciones'&&trans.F.length===creditos.length&&filas().length===creditos.length&&creditos.every(v=>trans.F.some(f=>f[1]===v.num)),'una transacción por crédito del cliente');
    await pestañaVentas('Cobros');await elegir('Cliente',nombre);
    const pagos=await excel('Descargar Excel'),recibos=S.cobros.filter(p=>p.cliente==c.id);
    ver(pagos.n==='cobros'&&pagos.F.length===recibos.length&&filas().length===recibos.length&&recibos.every(p=>pagos.F.some(f=>f[0]===p.num&&f.includes(p.estado))),'recibos vigentes y anulados del cliente');
    await pestañaVentas('Cuentas');
  });
  await caso('V32','Catálogo en filas, ficha de venta y forma de pago elegida',async()=>{
    const tubo='Tubo PVC 1/2" × 6 m';
    await menu('Ventas','Nueva venta');await clic('Restablecer');
    await clic('Filas');ver(!!capa().querySelector('.v-lista')&&localStorage.getItem('mr.vCat')==='filas','el catálogo cambia a filas y se recuerda');
    await clic(tubo);await clic(tubo);
    ver(S.vf.lines.length===1&&num(S.vf.lines[0].q)===2,'tocar dos veces el mismo producto suma la cantidad');
    ver(/En carrito · 2/.test(fila(tubo).innerText),'el catálogo marca lo que ya está en el carrito');
    await clic('Tarjetas');ver(!!capa().querySelector('.v-cards')&&localStorage.getItem('mr.vCat')==='tarjetas','vuelve a tarjetas');
    const c=S.clientes.find(x=>x.n===nombre);await elegir('Cliente',nombre);
    const ficha=()=>capa().querySelector('.v-ficha').innerText;
    ver(ficha().includes(nombre)&&ficha().includes('Cód. '+c.id)&&ficha().includes(vNombre(S.vf.vendedor)),'la ficha muestra cliente, código y vendedor');
    await clic('+ nota');await escribir('Nota del ítem','Con codos');ver(S.vf.lines[0].nota==='Con codos','la nota del ítem se abre a pedido');
    await clic('QR');await clic('Realizar venta');
    ver(num(campo('QR').value)===vCalcular(S.vf).total&&!num(campo('Efectivo').value)&&capa().innerText.includes(nombre),'la ventana de pago trae QR y confirma el cliente');
    await clic('Volver');await clic('Crédito');ver(/Vence|Para dar crédito/.test(ficha()),'la ficha avisa el vencimiento del crédito');
    await clic('Realizar venta');ver(capa().querySelector('[data-b$=".credito"]')?.checked,'la ventana de pago abre a crédito');
    await clic('Volver');await clic('Efectivo');await clic('Restablecer');
  });
  await caso('V33','Ancho de columnas a gusto, guardado en este navegador',async()=>{
    await menu('Compras','Compras');await clic('Ancho de columnas');
    const tabla=()=>capa().querySelector('.scroll>table.tbl'),th=()=>tabla().tHead.rows[0].cells[3],w0=th().getBoundingClientRect().width;
    const h=th().querySelector('.anch-h'),ev=(n,x)=>h.dispatchEvent(new PointerEvent(n,{bubbles:true,clientX:x,pointerId:1}));
    ev('pointerdown',100);ev('pointermove',180);ev('pointerup',180);
    ver(Math.round(th().getBoundingClientRect().width-w0)===80,'arrastrar el borde ensancha la columna');
    await clic('Listo');await menu('Ventas','Ventas');await menu('Compras','Compras');
    ver(Math.round(th().getBoundingClientRect().width-w0)===80&&!th().querySelector('.anch-h')&&/ajustado/.test(capa().innerText),'el ancho se conserva al volver y sin manijas');
    await clic('Ancho de columnas');await clic('Restablecer');await clic('Listo');
    ver(!tabla().classList.contains('anch-fijo')&&!Object.keys(anchLeer()).some(k=>k.startsWith('compras|')),'restablecer vuelve a los anchos automáticos');
    await menu('Ventas','Ventas');await elegir('Fechas','Todas las fechas');const caja=()=>capa().querySelector('.vl-scroll');caja().scrollTop=150;caja().scrollLeft=120;const y=caja().scrollTop,x=caja().scrollLeft;
    await clic('Ancho de columnas');const y1=caja().scrollTop,x1=caja().scrollLeft;await clic('Listo');
    ver(y>0&&y1===y&&x1===x&&caja().scrollTop===y&&caja().scrollLeft===x,'al editar y terminar se queda en la misma fila',[y,x,y1,x1,caja().scrollTop,caja().scrollLeft].join(' '));
  });
  await caso('V39','Solicitud vencida, sin autorización ni venta',async()=>{
    await menu('Inicio');
    const p=S.permisosVenta.at(-1),n=S.ventas.length;
    ver(p.fecha<HOY&&p.estado==='VENCIDO'&&p.resFecha===HOY&&p.resPor===''&&!buscar('button','Autorizar precio'),'vence al abrir Inicio y no se puede autorizar');
    const resumen=buscar('summary','Solicitudes vencidas');resumen.click();await nap();
    ver(resumen.parentElement.innerText.includes('Vencida · '+fd(p.fecha)),'muestra la solicitud vencida');
    await usuario('Vendedor');await menu('Ventas','Nueva venta');await clic('Tubo PVC 1/2" × 6 m');await escribir('P.U.','1');await clic('Realizar venta');
    ver(!S.modals.length&&S.ventas.length===n&&!!buscar('button','Pedir autorización'),'el vendedor debe volver a pedirla');
    await clic('Pedir autorización');await usuario('Dueño');await menu('Inicio');await clic('Rechazar');
    const nueva=S.permisosVenta.at(-1);
    ver(nueva.id!==p.id&&nueva.estado==='RECHAZADO'&&nueva.resFecha===HOY&&nueva.resPor==='DUENO','rechazo de la nueva solicitud con fecha y usuario');
    await menu('Ventas','Nueva venta');await clic('Restablecer');
  });
  await caso('V40','No completar una venta con stock vencido',async()=>{
    const peg='Pegamento PVC 1/4 gal',n=S.ventas.length,stock=stk(peg).stock;
    await menu('Ventas','Nueva venta');await clic(peg);await escribir('Cant.',String(stock));await clic('Realizar venta');
    ver(!S.modals.length&&S.ventas.length===n&&stk(peg).stock===stock&&S.toast.includes('P-CORTO venció el 31/12/2026'),'indica el lote y la fecha sin descontar nada');
    await clic('Restablecer');
  });
  await caso('V41','Compras del almacenero sin límite y con tope de Bs 100',async()=>{
    await menu('Compras','Proveedores');
    for(const [n,nit,lim] of [['RIEGO VALLE','123.456 7012',null],['ACCESORIOS ORIENTE','8346081297',100]]){
      await clic('+ Nuevo');await escribir('Número de documento',nit);await escribir('Razón social',n);
      if(lim===null)ver(capa().innerText.includes('Este NIT es del cliente '+nombre),'el proveedor reconoce el documento del cliente');
      if(lim){await clic('Crédito (opcional)');await escribir('Límite de crédito',String(lim))}
      await clic('Guardar');ver(prov(n)?.limite===lim,'límite de '+n);
    }
    ver(S.clientes.find(c=>c.n===nombre).prov===prov('RIEGO VALLE').id,'guarda el vínculo también desde Proveedores');
    await usuario('Almacenero');
    const comprar=(prov,nc)=>nuevaCompra({prov,nc,credito:1,L:[['Pegamento PVC 1/4 gal','4','37,50',{lote:'L-'+nc,venc:'2028-02-01'}]]});
    await comprar('RIEGO VALLE','9411');
    ver(!/Dentro del límite|Pasa el límite|autorizar pasar/i.test(capa().innerText),'sin aviso de límite');
    await confirmar();await clic('Cerrar');
    ver(S.compras.some(c=>c.nc==='9411'&&c.saldo===150&&c.estado==='VIGENTE'),'registra Bs 150 a crédito sin pedir al dueño');
    await comprar('ACCESORIOS ORIENTE','9412');
    ver(/Pasa el límite de crédito/.test(capa().innerText)&&buscar('button','Revisar y confirmar')?.disabled&&!S.compras.some(c=>c.nc==='9412'),'no puede confirmar Bs 150 con tope de Bs 100');
    await menu('Inicio');await clic('Descartar cambios');await usuario('Dueño');
  });
};
