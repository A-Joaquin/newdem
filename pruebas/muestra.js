/* Demo · pruebas/muestra.js — datos de ejemplo para MIRAR el sistema (no son pruebas): cuatro jornadas de ventas,
   cotizaciones, créditos, cobros y una devolución, cargadas por la pantalla sobre el inventario y las compras de la fase 4.
   Uso (desde pruebas/):  node armar.js
     node correr.js 11 2026-12-11 4 && node correr.js 12 2026-12-15 11 && node correr.js 13 2026-12-22 12 && node correr.js 14 2026-12-29 13
   y luego revisar/datos.js se arma con resultados/fase14.json. */
const MU={tubo:'Tubo PVC 1/2" × 6 m',codo:'Codo PVC 1/2" × 90°',got:'Gotero autocompensado 4 L/h',peg:'Pegamento PVC 1/4 gal',
  asp:'Aspersor de impacto 1/2"',fil:'Filtro de anillas 1"',bom:'Bomba periférica 1/2 HP',man:'Manguera de goteo 16 mm'};
const muLinea=n=>[...capa().querySelectorAll('.v-linea')].find(e=>T(e.innerText).includes(T(n)));
async function muAgregar(items){
  for(const [n,q,pres] of items){
    await clic(n);if(pres)await elegir('Presentación',pres,{en:muLinea(n)});
    const L=muLinea(n);await escribir(L?'Cant.':'Cant. · '+n,String(q),L?{en:L}:{});
  }
}
async function muOperador(rol,nombre,alm='Almacén central'){
  await almacen(alm);await usuario(rol);
  if(nombre)await elegir(document.querySelector('#top [data-b="vOperador"]'),nombre);
}
async function muVender({cliente,items,credito,adelanto,qr,factura,entrega}){
  await menu('Ventas','Punto de venta');
  if(cliente)await elegir('Cliente',cliente);
  await muAgregar(items);
  if(factura)await marcar('Con factura');
  if(entrega){await marcar('Entrega pendiente');await escribir('Fecha de entrega',entrega)}
  await clic('Realizar venta');
  if(credito){await marcar('Pago posterior');if(adelanto)await escribir('Efectivo',String(adelanto))}
  else if(qr){const t=campo('Efectivo').value;await escribir('Efectivo','0');await escribir('QR',t);await escribir('N.º comprobante QR',qr)}
  await clic('Confirmar venta');const v=S.ventas.at(-1);await clic('Cerrar');
  ver(true,`${v.num} · ${v.nombre} · Bs ${fm(v.total)}${v.saldo?' · saldo '+fm(v.saldo):''}`);return v;
}
async function muCliente({n,tipo,doc,cel,razon,dir,tel,lim,dias}){
  await menu('Ventas','Clientes');await clic('+ Nuevo cliente');
  await escribir('Nombre',n);await escribir('Celular',cel);
  if(doc){await elegir('Tipo de documento',tipo||'CI');await escribir('Documento',doc)}
  if(razon)await escribir('Razón social',razon);if(dir)await escribir('Dirección',dir);if(tel)await escribir('Teléfono',tel);
  if(lim){await escribir('Límite de crédito',String(lim));await escribir('Días de crédito',String(dias))}
  await clic('Guardar cliente');ver(S.clientes.some(c=>c.n===n),'cliente '+n);
}
async function muCotizar({cliente,items,validez,ref,garantia}){
  await menu('Ventas','Punto de venta');await clic('Cotizar');await elegir('Cliente',cliente);
  await muAgregar(items);
  if(validez)await escribir('Validez',String(validez));if(ref)await escribir('Referencia',ref);if(garantia)await escribir('Garantía',garantia);
  await clic('Guardar cotización');const c=S.cots.at(-1);await clic('Cerrar');
  ver(true,`${c.num} · ${cliente} · Bs ${fm(c.total)} · vence ${c.venc}`);return c;
}
async function muCobrar(cliente,monto,qr){
  await menu('Ventas','Cuentas por cobrar');await marcarFila(cliente);await clic('Cobrar',{en:capa().querySelector('.vl-bar')});
  if(qr){await escribir('Efectivo','0');await escribir('QR',String(monto));await escribir('Banco · QR',qr[0]);await escribir('N.º comprobante QR',qr[1])}
  else await escribir('Efectivo',String(monto));
  await clic('Confirmar cobro');const p=S.cobros.at(-1);await clic('Cerrar');ver(true,`${p.num} · ${cliente} · Bs ${fm(p.monto)}`);
}
const muCot=n=>S.cots.find(c=>c.cliente==S.clientes.find(x=>x.n===n)?.id);
const muVenta=(n,f=()=>true)=>S.ventas.filter(v=>v.nombre===n&&f(v)).at(-1);

/* Jornada 1 · jueves 11 de diciembre */
FASES[11]=async()=>{
  await caso('M1','Reglas y clientes',async()=>{
    await menu('Ventas','Punto de venta');await clic('Reglas de venta');await escribir('Vendedores','Rosa, José');await clic('Guardar');
    const C=[
      {n:'Agropecuaria San Benito',tipo:'NIT',doc:'1023456027',razon:'Agropecuaria San Benito SRL',cel:'71711122',dir:'Av. Blanco Galindo km 9, Quillacollo',lim:3000,dias:15},
      {n:'Hacienda El Paso',tipo:'CI',doc:'4567891',cel:'72233445',dir:'Comunidad El Paso, Quillacollo',lim:1500,dias:7},
      {n:'Vivero Las Flores',cel:'76655443',dir:'Calle Jordán 455, Cochabamba',tel:'4256677',lim:800,dias:10},
      {n:'Constructora Andina',tipo:'NIT',doc:'3021456018',razon:'Constructora Andina SRL',cel:'70123456',dir:'Av. América 1120, Cochabamba',tel:'4401122',lim:5000,dias:30},
      {n:'Pedro Choque',tipo:'CI',doc:'5678123',cel:'67788990'},
      {n:'Riegos Tiquipaya',tipo:'NIT',doc:'2034567015',razon:'Riegos Tiquipaya SRL',cel:'79911223',dir:'Av. Ecológica s/n, Tiquipaya',lim:2000,dias:10}];
    for(const c of C)await muCliente(c);
  });
  await caso('M2','Ventas del día',async()=>{
    await muVender({items:[[MU.codo,6],[MU.peg,1]]});
    await muVender({cliente:'Agropecuaria San Benito',items:[[MU.tubo,20],[MU.codo,50]],credito:true});
    await muVender({cliente:'Hacienda El Paso',items:[[MU.asp,3]],credito:true});
    await muVender({cliente:'Pedro Choque',items:[[MU.fil,1]],qr:'QR-58213'});
    await muOperador('Vendedor','Rosa');await muVender({items:[[MU.got,200]]});await muOperador('Dueño');
  });
  await caso('M3','Cotizaciones',async()=>{
    await muCotizar({cliente:'Constructora Andina',items:[[MU.bom,1],[MU.fil,2],[MU.tubo,30]],validez:15,ref:'Riego parcela Sacaba',garantia:'Bomba 1 año'});
    await muCotizar({cliente:'Vivero Las Flores',items:[[MU.got,300],[MU.codo,40]],validez:5,ref:'Invernadero 2'});
  });
};
/* Jornada 2 · lunes 15 de diciembre */
FASES[12]=async()=>{
  await caso('M4','Vendedores',async()=>{
    await muOperador('Vendedor','Rosa');
    await muVender({cliente:'Riegos Tiquipaya',items:[[MU.tubo,10],[MU.codo,20]],factura:true});
    await muOperador('Vendedor','José','Tienda Quillacollo');
    await muVender({items:[[MU.man,1,'Rollo 100 m']]});
    await muOperador('Dueño');
  });
  await caso('M5','Crédito, cobro y cotización perdida',async()=>{
    await muVender({cliente:'Vivero Las Flores',items:[[MU.got,100],[MU.codo,10]],credito:true});
    await muCobrar('Agropecuaria San Benito',400);
    const c=await muCotizar({cliente:'Riegos Tiquipaya',items:[[MU.asp,10]],validez:10,ref:'Cancha municipal'});
    await menu('Ventas','Cotizaciones');await marcarFila(c.num);await clic('Marcar perdida',{en:capa().querySelector('.vl-bar')});
    await elegir('Motivo de pérdida','Precio');await escribir('Detalle','Consiguió más barato en otra tienda');await clic('Confirmar pérdida');
    ver(c.estado==='Perdida',c.num+' perdida');
  });
};
/* Jornada 3 · lunes 22 de diciembre */
FASES[13]=async()=>{
  await caso('M6','Cotización convertida a crédito con adelanto',async()=>{
    const c=muCot('Constructora Andina');
    await menu('Ventas','Cotizaciones');await marcarFila(c.num);await clic('Vender',{en:capa().querySelector('.vl-bar')});await clic('Realizar venta');
    await marcar('Pago posterior');await escribir('Efectivo','500');await clic('Confirmar venta');await clic('Cerrar');
    ver(c.estado==='Convertida',c.num+' convertida en '+S.ventas.at(-1).num+' · saldo '+fm(S.ventas.at(-1).saldo));
  });
  await caso('M7','Devolución a crédito',async()=>{
    const v=muVenta('Hacienda El Paso');
    await menu('Ventas','Ventas');await marcarFila(v.num);await clic('Devolver',{en:capa().querySelector('.vl-bar')});await escribir('Cantidad a devolver','1');
    await escribir('Motivo de devolución','Le sobró un aspersor');await clic('Confirmar devolución');await clic('Cerrar');
    ver(v.devols?.length===1,v.devols?.[0]?.num+' · saldo '+fm(v.saldo));
  });
  await caso('M8','Ventas del día y cobro por QR',async()=>{
    await muOperador('Vendedor','José');await muVender({items:[[MU.tubo,4],[MU.codo,8],[MU.peg,1]],qr:'QR-60177'});await muOperador('Dueño');
    await muVender({cliente:'Pedro Choque',items:[[MU.bom,1]],entrega:'2026-12-30'});
    await muCobrar('Vivero Las Flores',80,['BNB','Q-7781']);
  });
};
/* Jornada 4 · lunes 29 de diciembre (el «hoy» de la página) */
FASES[14]=async()=>{
  await caso('M9','Ventas del día y una anulada',async()=>{
    await muOperador('Vendedor','Rosa');await muVender({items:[[MU.codo,12],[MU.peg,1]]});
    await muOperador('Vendedor','José','Tienda Quillacollo');await muVender({items:[[MU.man,50]]});await muOperador('Dueño');
    const v=await muVender({items:[[MU.tubo,2]]});
    await menu('Ventas','Ventas');await marcarFila(v.num);await clic('Anular',{en:capa().querySelector('.vl-bar')});await escribir('Motivo de anulación','Se registró dos veces');
    await clic('Confirmar anulación');ver(v.estado==='ANULADA',v.num+' anulada');
  });
  await caso('M10','Cobro y cotizaciones vigentes',async()=>{
    await muCobrar('Agropecuaria San Benito',420);
    await muCotizar({cliente:'Pedro Choque',items:[[MU.asp,4],[MU.tubo,10]],validez:15,ref:'Huerto familiar'});
    await muCotizar({cliente:'Agropecuaria San Benito',items:[[MU.got,500]],validez:10,ref:'Ampliación invernadero'});
  });
};
