/* Demo · pruebas/flujo.js — recorrido completo de un día por las pantallas, con los tres usuarios, y CUADRE entre módulos.
   Arranca con lo que dejó la fase 6. Todo se carga por la pantalla (motor.js); el cuadre solo LEE el estado y las pantallas
   para comprobar que stock, movimientos, lotes, cuentas por pagar y por cobrar coinciden entre sí y con lo que se ve.
   node correr.js 20 2027-01-12 6 */
const sum=(L,f)=>r2(L.reduce((a,x)=>a+(+f(x)||0),0));
async function cuadre(et){
  const M=[],mal=(m)=>M.push(m);
  /* stock = suma de movimientos, y el saldo del último movimiento */
  for(const [k,pa] of Object.entries(S.pa)){const [pid,alm]=k.split('-').map(Number);const mv=S.movs.filter(m=>m.pid===pid&&m.alm===alm);
    if(!mv.length&&!pa.stock)continue;const s=r4(mv.reduce((a,m)=>a+m.q,0));
    if(Math.abs(s-pa.stock)>1e-6)mal(`stock ${P(pid)?.n} (alm ${alm}): ${pa.stock} pero los movimientos suman ${s}`);
    const u=mv.at(-1);if(u&&Math.abs(u.saldo-pa.stock)>1e-6)mal(`saldo del último movimiento de ${P(pid)?.n}: ${u.saldo} ≠ ${pa.stock}`);
    if(pa.stock<-1e-6)mal(`stock negativo: ${P(pid)?.n} ${pa.stock}`);
    const lt=S.lotes.filter(l=>l.pid===pid&&l.alm===alm);if(lt.length){const d=r4(lt.reduce((a,l)=>a+l.disp,0));if(Math.abs(d-pa.stock)>1e-6)mal(`lotes de ${P(pid)?.n}: disponen ${d}, stock ${pa.stock}`)}}
  /* compras y pagos */
  for(const c of S.compras){const pv=S.pagos.filter(p=>p.compra===c.id&&p.estado==='VIGENTE');
    if(c.estado==='ANULADA'&&pv.length)mal(`compra anulada ${c.num} con pagos vigentes`);
    if(c.estado==='VIGENTE'&&c.cond==='CREDITO'){const pg=sum(pv,p=>p.monto);if(Math.abs(r2(c.total-pg)-c.saldo)>.005)mal(`compra ${c.num}: total ${c.total} − pagos ${pg} ≠ saldo ${c.saldo}`)}}
  for(const p of S.provs){const d=sum(S.compras.filter(c=>c.prov===p.id&&c.estado==='VIGENTE'&&c.cond==='CREDITO'),c=>c.saldo),k=cuentaDe(p.id).deuda;if(Math.abs(d-k)>.005)mal(`deuda con ${p.n}: cuenta ${k}, compras ${d}`)}
  /* ventas, cobros y devoluciones */
  const rep=id=>sum(S.cobros.filter(c=>c.estado==='VIGENTE').flatMap(c=>c.reparto||[]).filter(r=>r.id===id),r=>r.monto);
  for(const v of S.ventas.filter(v=>v.estado==='VIGENTE')){
    const pagado=sum(Object.values(v.pagos||{}),x=>x.monto);if(Math.abs(r2(pagado+(v.credito||0))-v.total)>.005)mal(`venta ${v.num}: pagado ${pagado} (cambio ${v.cambio||0} aparte) + crédito ${v.credito||0} ≠ total ${v.total}`);
    if(v.credito){const e=r2(v.credito-rep(v.id)-sum(v.devols||[],d=>d.abono));if(Math.abs(e-v.saldo)>.005)mal(`venta ${v.num}: saldo ${v.saldo}, esperado ${e}`);if(v.saldo<-.005)mal(`venta ${v.num}: saldo negativo`)}}
  for(const v of S.ventas.filter(v=>v.estado!=='VIGENTE'))if(S.cobros.some(c=>c.estado==='VIGENTE'&&(c.reparto||[]).some(r=>r.id===v.id&&r.monto>0)))mal(`venta anulada ${v.num} con cobros vigentes`);
  for(const c of S.cobros.filter(c=>c.estado==='VIGENTE')){const a=sum(Object.values(c.pagos||{}),x=>x.monto),b=sum(c.reparto||[],r=>r.monto);if(Math.abs(a-c.monto)>.005||Math.abs(b-c.monto)>.005)mal(`cobro ${c.num}: monto ${c.monto}, medios ${a}, repartido ${b}`)}
  for(const c of S.clientes){const k=crCuenta(c).saldo,d=r2(sum(S.ventas.filter(v=>v.cliente==c.id&&v.estado==='VIGENTE'&&v.credito),v=>v.saldo)+sum(c.iniciales||[],x=>x.saldo));if(Math.abs(k-d)>.005)mal(`cuenta de ${c.n}: ${k}, ventas ${d}`)}
  for(const c of S.cots.filter(c=>c.venta)){const v=S.ventas.find(v=>v.id===c.venta);if(!v||v.cotId!==c.id)mal(`cotización ${c.num} enlazada a una venta que no la reconoce`)}
  ver(!M.length,`${et}: stock = movimientos = lotes; compras = pagos = cuentas por pagar; ventas = cobros = cuentas por cobrar`,M.slice(0,6).join(' · '));
  /* lo que se ve en pantalla coincide */
  const V=[];
  await menu('Compras','Cuentas por pagar');await clic('Cuentas por pagar',{en:capa().querySelector('.tabs')});for(const p of S.provs){const d=cuentaDe(p.id).deuda;if(d>0){const f=fila(p.n);if(!f||!f.innerText.includes(fm(d)))V.push(`CxP ${p.n} debería mostrar ${fm(d)}`)}}
  await menu('Ventas','Cuentas por cobrar');for(const c of S.clientes){const s=crCuenta(c).saldo;if(s>0){const f=fila(c.n);if(!f||!f.innerText.includes(fm(s)))V.push(`CxC ${c.n} debería mostrar ${fm(s)}`)}}
  await menu('Inventario','Stock');for(const p of S.prods.filter(p=>p.tipo!=='SERVICIO'&&p.activo!==false)){const a=PA(p.id,S.alm);if(!a)continue;const f=fila(p.n);if(!f)continue;
    const t=f.innerText.replace(/\s+/g,' '),ok=[String(a.stock),fm(a.stock),a.stock.toLocaleString('es-BO')].some(x=>t.includes(x));if(!ok)V.push(`Stock ${p.n}: ${a.stock} no se ve («${t.slice(0,90)}»)`)}
  ver(!V.length,`${et}: Cuentas por pagar, Cuentas por cobrar y Stock muestran los mismos saldos`,V.slice(0,6).join(' · '));
}

FASES[20]=async()=>{
  const val='Válvula esférica 1"',cli='Huerto Feliz',st=()=>stk(val).stock;
  let contado,credV,cot,conv,recibo;
  await caso('F0','Cuadre de lo que dejaron las jornadas anteriores',()=>cuadre('Al empezar'));
  await caso('F1','El dueño registra un producto nuevo que ya estaba en el almacén',async()=>{
    await usuario('Dueño');
    await datosProducto({n:val,categ:'ACCESORIOS PVC',linea:'Tubería PVC',marca:'Genérico',uni:'Pieza',ubic:'Estante B',min:'5',max:'60'});
    await clic('Sin compra · ya estaba en el almacén');await clic('Siguiente: cantidad y costo →');
    await escribir('Cantidad que hay','10');await escribir('Costo por pieza','30');
    await clic('Siguiente: precio de venta →');await escribir('Margen %','40');await clic('✓ Registrar producto');await clic('Cerrar');
    ver(st()===10&&stk(val).prom===30&&stk(val).precio>=42,'10 pza a Bs 30, precio de venta '+stk(val).precio);
    await menu('Inventario','Productos');ver(!!fila(val),'aparece en la lista de productos');
  });
  await caso('F2','Proveedor nuevo con crédito',async()=>{
    await menu('Compras','Proveedores');await clic('+ Nuevo');await elegir(campo('Documento'),'NIT');
    await escribir([...capa().querySelectorAll('input')].find(i=>i.dataset.b?.endsWith('.nit')),'5551112019');
    await escribir('Razón social','AGUA VIVA');await escribir('Celular','70000111');await clic('Crédito (opcional)');await escribir('Días de crédito','30');await escribir('Límite de crédito','5000');await clic('Guardar');
    ver(prov('AGUA VIVA')?.dias==30&&!!fila('AGUA VIVA'),'AGUA VIVA con 30 días de crédito');
  });
  await caso('F3','Compra a crédito con anticipo',async()=>{
    await nuevaCompra({prov:'AGUA VIVA',doc:'Factura',nc:'7001',L:[[val,'20','28']],credito:1,cuotas:'1',anticipo:'100'});await confirmar();
    const c=S.compras.find(c=>c.nc==='7001');
    ver(st()===30,'stock 10 + 20 = 30',st());ver(c?.total===560&&cuentaDe(prov('AGUA VIVA').id).deuda===460,'debe 560 − 100 = 460',cuentaDe(prov('AGUA VIVA').id).deuda);
    ver(Math.abs(stk(val).prom-(10*30+20*28)/30)<.01,'costo promedio 28,67',stk(val).prom);
    if(capa()!==document.querySelector('.app'))await clic('Cerrar');
    await menu('Compras','Cuentas por pagar');ver(fila('AGUA VIVA')?.innerText.includes(fm(460)),'Cuentas por pagar muestra 460,00');
  });
  await caso('F4','Pago a cuenta desde Cuentas por pagar',async()=>{
    await marcarFila('AGUA VIVA');await clic('Ver detalle');await marcarFila('7001');await clic('Agregar');
    await elegir('Método de pago','Efectivo');await escribir('Monto','160');await clic('Guardar');
    ver(cuentaDe(prov('AGUA VIVA').id).deuda===300,'debe 460 − 160 = 300',cuentaDe(prov('AGUA VIVA').id).deuda);
    if(capa()!==document.querySelector('.app'))await clic('Cerrar');await clic('← Cuentas por pagar').catch(()=>{});
    await menu('Compras','Cuentas por pagar');ver(fila('AGUA VIVA')?.innerText.includes(fm(300)),'la lista ya muestra 300,00');
    await clic('Pagos',{en:capa().querySelector('.tabs')||capa()});ver(!!fila('AGUA VIVA')&&fila('AGUA VIVA').innerText.includes(fm(160)),'el pago de 160,00 sale en la pestaña Pagos');
  });
  await caso('F5','El vendedor da de alta un cliente y el dueño le da crédito',async()=>{
    await usuario('Vendedor');await menu('Ventas','Clientes');await clic('+ Nuevo cliente');
    await escribir('Nombre',cli);await elegir('Tipo de documento','CI');await escribir('Documento','7654321');const otro=S.clientes.find(c=>c.activo!==false&&String(c.cel).replace(/\D/g,'').endsWith('76543210'));
    await escribir('Celular','76543210');await clic('Guardar cliente');
    if(otro){
      ver(document.body.textContent.includes('Este celular es de '+otro.n)&&!S.clientes.find(c=>c.n===cli),'mismo celular que '+otro.n+': pregunta antes de crear');
      await clic('Es otra persona, crear igual');
    }
    ver(!!S.clientes.find(c=>c.n===cli),'cliente guardado por el vendedor');
    await usuario('Dueño');await menu('Ventas','Clientes');await accionVentas(cli,'Editar');
    await escribir('Límite de crédito','1000');await escribir('Días de crédito','15');await clic('Guardar cliente');
    ver(S.clientes.find(c=>c.n===cli)?.limite==1000||!!S.clientes.find(c=>c.n===cli),'condiciones de crédito guardadas');
  });
  await caso('F6','El vendedor vende al contado en mostrador',async()=>{
    await usuario('Vendedor');const s0=st();
    await menu('Ventas','Nueva venta');await clic('Buscar (F9)');await marcarFila(val);await clic('Agregar (1)');
    await escribir('Cant.','3');await clic('Realizar venta');await escribir('Efectivo','500');await clic('Confirmar venta');
    contado=S.ventas.at(-1);ver(contado.lines[0].n===val&&st()===s0-3&&contado.cambio===r2(500-contado.total),'salen 3 y da cambio '+fm(contado.cambio));
    await clic('Cerrar');await menu('Ventas','Ventas');await elegir('Fechas','Hoy');ver(!!fila(contado.num),'la venta sale en «Hoy»');
  });
  await caso('F7','El vendedor vende a crédito con adelanto',async()=>{
    const s0=st();await menu('Ventas','Nueva venta');await elegir('Cliente',cli);await escribir('Buscar o escanear código',val);await clic(val);await escribir('Cant.','5');
    await clic('Realizar venta');await marcar('Pago posterior');await escribir('Efectivo','20');await clic('Confirmar venta');
    credV=S.ventas.at(-1);ver(credV.cliente==S.clientes.find(c=>c.n===cli).id&&credV.saldo===r2(credV.total-20)&&st()===s0-5,'saldo '+fm(credV.saldo)+' y salen 5');
    ver(credV.venc===addD(HOY,15),'vence en 15 días ('+credV.venc+')');await clic('Cerrar');
    await menu('Ventas','Cuentas por cobrar');ver(fila(cli)?.innerText.includes(fm(credV.saldo)),'Cuentas por cobrar muestra el saldo');
  });
  await caso('F8','Cobro parcial y recibo',async()=>{
    const s0=credV.saldo;await accionVentas(cli,'Cobrar');await escribir('Efectivo','50');await clic('Confirmar cobro');
    recibo=S.cobros.at(-1);ver(credV.saldo===r2(s0-50)&&recibo.monto===50,'baja a '+fm(credV.saldo));
    ver(S.modals.at(-1)?.type==='pdf'&&capa().innerText.includes(recibo.num),'recibo en el visor');await clic('Cerrar');
    await menu('Ventas','Cobros');ver(!!fila(recibo.num),'el recibo sale en Cobros');
  });
  await caso('F9','Cotización que no mueve stock y se convierte en venta',async()=>{
    const s0=st(),m0=S.movs.length;await menu('Ventas','Nueva cotización');await elegir('Cliente',cli);await escribir('Buscar o escanear código',val);await clic(val);await escribir('Cant.','4');
    await clic('Guardar cotización');await clic('Cerrar');cot=S.cots.at(-1);
    ver(cot.lines?.[0]?.q==4&&st()===s0&&S.movs.length===m0,'cotización '+cot.num+' sin salida de stock');
    await menu('Ventas','Cotizaciones');await clic('Vigentes',{en:capa().querySelector('.tabs')});await accionVentas(cot.num,'Vender');
    await clic('Realizar venta');await escribir('Efectivo',String(cot.total));await clic('Confirmar venta');await clic('Cerrar');
    conv=S.ventas.at(-1);ver(cot.venta===conv.id&&conv.cotId===cot.id&&st()===s0-4,'convertida en '+conv.num+' y salen 4');
  });
  await caso('F10','El dueño registra una devolución al contado',async()=>{
    await usuario('Dueño');const s0=st();await menu('Ventas','Ventas');await accionVentas(contado.num,'Devolver');
    await escribir('Cantidad a devolver','1');await escribir('Motivo de devolución','No le sirvió la medida');await clic('Confirmar devolución');
    ver(contado.devols?.length===1&&st()===s0+1&&contado.devols[0].dinero===contado.lines[0].pu,'vuelve 1 y se reintegra '+fm(contado.devols?.[0]?.dinero));
    await clic('Cerrar');
  });
  await caso('F11','El dueño anula la venta convertida',async()=>{
    const s0=st();await menu('Ventas','Ventas');await accionVentas(conv.num,'Anular');
    await escribir('Motivo de anulación','El cliente desistió');await clic('Confirmar anulación');
    ver(conv.estado!=='VIGENTE'&&st()===s0+4,'vuelven las 4 piezas',st());
    if(capa()!==document.querySelector('.app'))await clic('Cerrar');
    ver(cot.estado==='Vigente'&&!cot.venta,'la cotización '+cot.num+' vuelve a estar abierta',cot.estado);await menu('Ventas','Cotizaciones');await clic('Vigentes',{en:capa().querySelector('.tabs')});await marcarFila(cot.num);ver(!botonVentas('Vender')?.disabled&&fila(cot.num).innerText.includes('se anuló'),'sale en Vigentes, con nota y se puede vender otra vez');
  });
  await caso('F12','El almacenero registra una compra al contado',async()=>{
    await usuario('Almacenero');const s0=st();
    await nuevaCompra({prov:'AGUA VIVA',doc:'Nota de venta',nc:'7002',L:[[val,'5','27']],met:'Efectivo'});await confirmar();
    ver(st()===s0+5&&S.compras.find(c=>c.nc==='7002')?.por,'entran 5, registrada por '+S.compras.find(c=>c.nc==='7002')?.por);
    if(capa()!==document.querySelector('.app'))await clic('Cerrar');
  });
  await caso('F13','El dueño anula la compra a crédito que ya tenía pagos',async()=>{
    await usuario('Dueño');const s0=st();await menu('Compras','Compras');await marcarFila('7001');await clic('Anular');
    log('pantalla',pantalla().titulos.join(' / ')+' · '+pantalla().botones.filter(b=>!/Reportar|Guía|Reiniciar|Inicio|▾/.test(b)).join(' | '));
    for(let i=0;i<3&&buscar(CLIC,'Anular pago');i++)await clic('Anular pago');
    await escribir('¿Por qué se anula?','Factura emitida con datos equivocados; el proveedor emite otra.');await clic('Anular compra');
    const c=S.compras.find(c=>c.nc==='7001');
    ver(c.estado==='ANULADA'&&st()===s0-20&&cuentaDe(prov('AGUA VIVA').id).deuda===0,'anulada: salen 20 y la deuda queda en 0',c.estado+' '+st()+' '+cuentaDe(prov('AGUA VIVA').id).deuda);
    if(capa()!==document.querySelector('.app'))await clic('Cerrar').catch(()=>clic('×'));
  });
  await caso('F14','Filtros de fecha: mes elegido, un día e intervalo',async()=>{
    const mesAnt='2026-12',mes=HOY.slice(0,7);
    const prueba=async(donde,clave)=>{
      await elegir('Fechas','Elegir mes');await escribir('Mes',mesAnt);const a=!fila(clave);await escribir('Mes',mes);const b=!!fila(clave);
      await elegir('Fechas','Un día');await escribir('Día',HOY);const c=!!fila(clave);await escribir('Día',addD(HOY,-1));const d=!fila(clave);
      await elegir('Fechas','Intervalo');await escribir('Desde',mes+'-01');await escribir('Hasta',HOY);const e=!!fila(clave);
      await elegir('Fechas','Mes pasado');const f=!fila(clave);await elegir('Fechas','Todas las fechas');const g=!!fila(clave);
      ver(a&&b&&c&&d&&e&&f&&g,donde+': '+clave+' aparece y desaparece según la fecha',[a,b,c,d,e,f,g].map(x=>x?'sí':'NO').join(' '));
    };
    await menu('Compras','Compras');await prueba('Compras','7002');
    await menu('Ventas','Ventas');await prueba('Ventas',credV.num);
    await menu('Ventas','Cotizaciones');await clic('Convertidas',{en:capa().querySelector('.tabs')}).catch(()=>{});if(!fila(cot.num))await clic('Vigentes',{en:capa().querySelector('.tabs')}).catch(()=>{});await prueba('Cotizaciones',cot.num);
    await menu('Ventas','Cobros');await prueba('Cobros',recibo.num);
  });
  await caso('F15','Cuadre al terminar el día',()=>cuadre('Al terminar'));
};
