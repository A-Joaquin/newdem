/* Ejecutar con node pruebas/whatsapp.test.mjs. Todo ocurre en memoria. */
import {readFileSync} from 'node:fs';
import {createContext,runInContext} from 'node:vm';
import assert from 'node:assert/strict';
import test from 'node:test';
import {randomBytes} from 'node:crypto';

const leer=ruta=>readFileSync(new URL('../'+ruta,import.meta.url),'utf8');
const clave='clave-de-prueba',token='secreto-ficticio',url='https://tu-gateway.ejemplo';
const whatsappClave=randomBytes(16).toString('hex');
const id='abac1300-0000-4000-8000-000000000001',fecha='2026-12-12T14:42:00.000Z';
const envio={accion:'whatsapp_enviar',ventaId:23,idempotencyKey:'venta-23-1',whatsappClave};
const consulta={accion:'whatsapp_estado',ventaId:23,messageId:id,whatsappClave};
const ventaBase={id:23,num:'V-0023',cliente:5,nombre:'Ana',cel:'',estado:'VIGENTE',fecha:'2026-12-12',
  vendedor:'VENDEDOR',usuario:'VENDEDOR',total:40,sub:40,dg:0,pagos:{EFECTIVO:{monto:40}},
  lines:[{n:'Gotero',q:2,unidad:'pieza',pu:20,dl:0,sub:40}]};
const clienteBase={id:5,n:'Ana',cel:'+591 7100-0000'};
const mensaje={messageId:id,celular:'59171000000',estado:'QUEUED',cuando:fecha};
function hojaFalsa(){
  const filas=[[]];
  return {filas,getLastRow:()=>filas.length,getLastColumn:()=>Math.max(...filas.map(f=>f.length)),
    getRange(f,c,n=1,m=1){
      return {
        getValues:()=>Array.from({length:n},(_,i)=>Array.from({length:m},(_,j)=>filas[f+i-1]?.[c+j-1]??'')),
        setValues(datos){
          datos.forEach((fila,i)=>fila.forEach((x,j)=>{(filas[f+i-1]??=[])[c+j-1]=x}));
          return this;
        },
        setNumberFormat(){return this},setNumberFormats(){return this},setValue(x){return this.setValues([[x]])}
      };
    }};
}
function simular(){
  const hojas={Ventas:hojaFalsa(),Clientes:hojaFalsa(),_config:hojaFalsa()};
  const libro={getSheetByName:n=>hojas[n]};
  function poner(nombre,dato,borrado=false){
    const filas=hojas[nombre].filas,i=filas.findIndex(f=>f[0]===String(dato.id));
    filas[i<0?filas.length:i]=[String(dato.id),'DEMO','',0,'',1,borrado?'SÍ':'',1,JSON.stringify(dato)];
  }
  poner('Ventas',ventaBase);
  poner('Clientes',clienteBase);
  const propiedades={CLAVE:clave,GATEWAY_URL:url+'/',GATEWAY_TOKEN:token,WHATSAPP_CLAVE:whatsappClave};
  const llamadas=[],esperas=[],archivos=[],respuestas=[],pedidos=[];
  let ocupado=false;
  const servidor=createContext({
    SpreadsheetApp:{getActive:()=>libro,flush(){}},
    LockService:{getScriptLock:()=>({waitLock(){if(ocupado)throw Error('Doble candado');ocupado=true},releaseLock(){ocupado=false}})},
    PropertiesService:{getScriptProperties:()=>({getProperty:k=>propiedades[k],
      setProperty:(k,v)=>{propiedades[k]=v},setProperties:datos=>Object.assign(propiedades,datos)})},
    ContentService:{MimeType:{JSON:'json'},createTextOutput:contenido=>({setMimeType:()=>contenido})},
    Utilities:{
      newBlob:(html,tipo,nombre)=>({getAs:destino=>{
        const pdf={html,tipo,nombre,destino};
        archivos.push(pdf);
        return pdf;
      }}),
      sleep:ms=>esperas.push(ms)
    },
    UrlFetchApp:{fetch:(ruta,opciones)=>{
      llamadas.push({ruta,...opciones});
      const siguiente=respuestas.shift();
      const respuesta=typeof siguiente==='function'?siguiente():siguiente;
      if(respuesta instanceof Error)throw respuesta;
      const [codigo,datos]=respuesta;
      return {getResponseCode:()=>codigo,getContentText:()=>JSON.stringify(datos)};
    }}
  });
  runInContext(leer('sheets/Codigo.gs'),servidor);
  function post(datos){
    pedidos.push(datos);
    const salida=servidor.doPost({postData:{contents:JSON.stringify({clave,...datos})}});
    assert.ok(!salida.includes(token)&&!salida.includes(url)&&!salida.includes(whatsappClave),'La respuesta debe ocultar el acceso al servicio');
    return JSON.parse(salida);
  }
  return {poner,hojas,pedidos,propiedades,llamadas,esperas,archivos,respuestas,post,servidor};
}

function demo(s,autorizado=true){
  const venta=structuredClone(ventaBase);
  const visor={type:'pdf',k:'venta',id:23},avisos=[],tareas=new Map();
  const memoria=new Map(),campo={value:''};
  const pantalla=createContext({
    localStorage:{getItem:k=>memoria.get(k)??null,setItem:(k,v)=>memoria.set(k,v),removeItem:k=>memoria.delete(k)},
    S:{ventas:[venta],seq:{},clientes:[{...clienteBase}],modals:[visor]},
    A:{},M:{},ON:{},V:{},VNOM:{},ROL:{},ORIG:{},pagar(){},navOn(){},seed(){},
    document:{addEventListener(){},querySelector(){return null},getElementById:k=>k==='wa-acceso'?campo:null},
    render(){},toast:t=>avisos.push(t),
    esc:x=>String(x??''),fm:String,fq:String,fd:String,almN:()=>'Tienda',r2:Number,
    LOGO:'<svg></svg>',opts:()=>'',F:(t,c)=>t+c,
    setTimeout:(fn,ms)=>{tareas.set(fn,ms);return fn},clearTimeout:fn=>tareas.delete(fn),
    CONFIG:{CLAVE:clave,SHEETS_URL:''},
    fetch:async(ruta,opciones)=>{
      assert.equal(ruta,'hoja-simulada');
      return {json:()=>s.post(JSON.parse(opciones.body))};
    }
  });
  for(const ruta of ['c/cxp.js','c/ventas.js','c/documentos.js','c/whatsapp.js','nube.js'])
    runInContext(leer(ruta),pantalla,{filename:ruta});
  runInContext("CONFIG.SHEETS_URL='hoja-simulada'; NUBE.on=NUBE.listo=true;NUBE.dev=1;nbFoto()",pantalla);
  if(autorizado)memoria.set(runInContext('waAlmacen()',pantalla),whatsappClave);
  return {pantalla,venta,visor,avisos,tareas,memoria,campo};
}

test('Ambas acciones exigen la clave exclusiva antes de consultar la hoja o reservar un envío',()=>{
  const s=simular();
  s.poner('Ventas',{...ventaBase,whatsapp:mensaje});
  let lecturas=0;
  const abrir=s.servidor.SpreadsheetApp.getActive;
  s.servidor.SpreadsheetApp.getActive=()=>{lecturas++;return abrir()};
  for(const b of [envio,consulta]){
    delete s.propiedades.WHATSAPP_CLAVE;
    assert.deepEqual(s.post(b),{ok:false,error:'WhatsApp no está configurado'});
    s.propiedades.WHATSAPP_CLAVE=whatsappClave.slice(0,15);
    assert.deepEqual(s.post(b),{ok:false,error:'WhatsApp no está configurado'});
    s.propiedades.WHATSAPP_CLAVE=whatsappClave;
    for(const intento of [undefined,null,clave,'',whatsappClave.slice(1),whatsappClave+'x',
      'X'+whatsappClave.slice(1),whatsappClave.slice(0,-1)+'X',[whatsappClave]]){
      assert.deepEqual(s.post({...b,whatsappClave:intento}),{ok:false,error:'Clave de WhatsApp incorrecta'});
    }
  }
  assert.equal(lecturas,0);
  assert.equal(s.propiedades.WA_HORA,undefined);
  assert.equal(s.llamadas.length,0);
  const exacta=whatsappClave.slice(0,16);
  s.propiedades.WHATSAPP_CLAVE=exacta;
  s.respuestas.push([202,{messageId:id}],[200,{messageId:id,status:'DELIVERED'}]);
  assert.ok(s.post({...envio,whatsappClave:exacta}).ok);
  assert.equal(s.post({...consulta,whatsappClave:exacta}).estado,'DELIVERED');
});

test('Primer uso, clave recordada, envío y consulta. Guardar el cliente no lleva la clave',async()=>{
  const s=simular(),{pantalla:p,campo,memoria,visor}=demo(s,false);
  p.A.waAbrir();
  const acceso=p.S.modals.at(-1);
  assert.equal(acceso.type,'waAcceso');
  assert.match(p.M.waAcceso(acceso).body,/type="password"/);
  assert.doesNotMatch(p.M.waAcceso(acceso).body,/data-b=/);
  campo.value=whatsappClave;
  p.A.waGuardarClave();
  assert.equal(campo.value,'');
  assert.equal(memoria.size,1);
  const nota=p.S.modals.at(-1);
  assert.equal(nota.type,'waNota');
  assert.match(p.M.waNota(nota).body,/Olvidar la clave en este equipo/);
  nota.cel='61000000';
  s.respuestas.push([202,{messageId:id}],[200,{messageId:id,status:'READ'}]);
  await p.A.waEnviar();
  await p.A.waActualizar();
  assert.deepEqual(s.pedidos.map(b=>b.accion),['guardar','whatsapp_enviar','whatsapp_estado']);
  assert.equal(s.pedidos[1].whatsappClave,whatsappClave);
  assert.equal(s.pedidos[2].whatsappClave,whatsappClave);
  for(const datos of [s.pedidos[0],p.S,p.CONFIG,s.hojas,s.llamadas,runInContext('NUBE.ult',p)])
    assert.ok(!JSON.stringify(datos).includes(whatsappClave));
  p.A.waAbrir();
  assert.equal(p.S.modals.at(-1).type,'waNota');
  p.A.waOlvidar();
  assert.equal(memoria.size,0);
  assert.equal(p.S.modals.at(-1),visor);
  p.A.waAbrir();
  assert.equal(p.S.modals.at(-1).type,'waAcceso');
});

test('Una clave rechazada se olvida y pide de nuevo sin repetir el envío',async()=>{
  const s=simular(),{pantalla:p,campo,memoria,venta}=demo(s,false);
  p.A.waAbrir();
  campo.value=whatsappClave+'x';
  p.A.waGuardarClave();
  await p.A.waEnviar();
  assert.equal(memoria.size,0);
  assert.equal(p.S.modals.at(-1).error,'Clave de WhatsApp incorrecta');
  assert.equal(venta.whatsapp,undefined);
  campo.value=whatsappClave;
  p.A.waGuardarClave();
  assert.equal(p.S.modals.at(-1).type,'waNota');
  assert.equal(s.llamadas.length,0);
  s.respuestas.push([202,{messageId:id}]);
  await p.A.waEnviar();
  assert.equal(s.llamadas.length,1);
  assert.equal(s.pedidos[0].idempotencyKey,s.pedidos[1].idempotencyKey);
});

test('Actualizar sin clave pide acceso y permite corregir la clave al consultar',async()=>{
  const s=simular(),{pantalla:p,venta,visor,tareas,campo,memoria}=demo(s,false);
  venta.whatsapp={...mensaje};
  s.poner('Ventas',venta);
  p.docVenta(visor);
  assert.equal(tareas.size,0);
  p.A.waActualizar();
  assert.equal(p.S.modals.at(-1).type,'waAcceso');
  campo.value=whatsappClave+'x';
  await p.A.waGuardarClave();
  assert.equal(memoria.size,0);
  assert.equal(p.S.modals.at(-1).error,'Clave de WhatsApp incorrecta');
  campo.value=whatsappClave;
  s.respuestas.push([200,{messageId:id,status:'READ'}]);
  await p.A.waGuardarClave();
  assert.equal(venta.whatsapp.estado,'READ');
  assert.equal(s.llamadas.length,1);
});

test('Si el dueño cambia la clave durante la consulta automática se conserva la ventana de envío',async()=>{
  const s=simular(),{pantalla:p,venta,visor,memoria,campo}=demo(s);
  venta.whatsapp={...mensaje};
  s.poner('Ventas',venta);
  s.propiedades.WHATSAPP_CLAVE=randomBytes(16).toString('hex');
  p.docVenta(visor);
  p.A.waAbrir();
  const nota=p.S.modals.at(-1);
  await visor.waReloj();
  assert.equal(memoria.size,0);
  assert.equal(p.S.modals.at(-1).type,'waAcceso');
  campo.value=s.propiedades.WHATSAPP_CLAVE;
  p.A.waGuardarClave();
  assert.equal(p.S.modals.at(-1),nota);
  assert.equal(s.llamadas.length,0);
});

test('Celulares de Bolivia en el demo y en Apps Script',()=>{
  const s=simular(),{pantalla}=demo(s);
  for(const [entrada,esperado] of [['7100 0000','59171000000'],['+591-6100-0000','59161000000'],
    ['59171000000','59171000000'],['+5171000000',''],['51000000',''],['700',''],['7a1000000',''],['','']]){
    assert.equal(s.servidor.whatsappCelular(entrada),esperado);
    assert.equal(pantalla.waCelular(entrada),esperado);
  }
  s.poner('Clientes',{...clienteBase,cel:'123'});
  assert.match(s.post({...envio,celular:'71000000'}).error,/Corrige/);
  assert.equal(s.llamadas.length,0);
});

test('Se rechazan ventas inexistentes, borradas, anuladas o sin ficha de cliente',()=>{
  const s=simular();
  assert.match(s.post({...envio,ventaId:999}).error,/No se encontró la venta/);
  s.poner('Ventas',ventaBase,true);
  assert.match(s.post(envio).error,/No se encontró la venta/);
  s.poner('Ventas',{...ventaBase,estado:'ANULADA'});
  assert.match(s.post(envio).error,/anulada/);
  s.poner('Ventas',{...ventaBase,cliente:99,cel:'71000000'});
  assert.match(s.post(envio).error,/cliente registrado/);
  assert.equal(s.llamadas.length,0);
  assert.equal(s.archivos.length,0);
});

test('La nota escapa los textos de la hoja y muestra precios, descuentos e identificación',()=>{
  const s=simular();
  s.poner('Clientes',{...clienteBase,n:'Ana & <b>José</b>',nit:'N<1'});
  s.poner('Ventas',{...ventaBase,fecha:'<fecha>',num:'V-"23"',total:35,dg:3,
    lines:[{...ventaBase.lines[0],n:"<img src='fuera'>",dl:2,sub:38}]});
  s.respuestas.push([202,{messageId:id}]);
  assert.ok(s.post(envio).ok);
  const html=s.archivos[0].html;
  /* la única imagen es el logo de Mundo Riego (incrustado en base64); lo que viene de la hoja va escapado */
  assert.equal((html.match(/<img/g)||[]).length,1);
  assert.match(html,/<img src="data:image\/jpeg;base64,[A-Za-z0-9+\/=]+" alt="Mundo Riego/);
  assert.doesNotMatch(html.replace(/<img src="data:image\/jpeg;base64,[^"]+"[^>]*>/,''),/<img|<fecha>|<b>José/);
  for(const texto of ['Ana &amp; &lt;b&gt;José&lt;/b&gt;','N&lt;1','&lt;img src=&#39;fuera&#39;&gt;',
    'V-&quot;23&quot;','&lt;fecha&gt;','20,00','2,00','38,00','Descuento general: Bs 3,00','Total: Bs 35,00'])
    assert.ok(html.includes(texto),texto);
});

test('Solo se consulta el mensaje de esa venta y una edición normal no lo puede cambiar',()=>{
  const s=simular(),ajeno=id.slice(0,-1)+'9';
  s.poner('Ventas',{...ventaBase,whatsapp:mensaje});
  s.poner('Ventas',{...ventaBase,id:24,whatsapp:{...mensaje,messageId:ajeno}});
  assert.equal(s.post({...consulta,ventaId:24}).ok,false);
  assert.equal(s.post({...consulta,ventaId:undefined}).ok,false);
  const datos=JSON.stringify({...ventaBase,whatsapp:{...mensaje,messageId:ajeno}});
  assert.ok(s.post({accion:'guardar',cambios:[{col:'ventas',clave:'23',datos}]}).ok);
  assert.equal(s.post({...consulta,messageId:ajeno}).ok,false);
  assert.equal(s.llamadas.length,0);
  s.respuestas.push([200,{messageId:id,status:'READ',readAt:fecha}]);
  assert.equal(s.post(consulta).estado,'READ');
  assert.equal(JSON.parse(s.hojas.Ventas.filas[1][8]).whatsapp.estado,'READ');
});

const limite='Llegaste al límite de envíos, intenta más tarde';
test('Dos equipos piden la misma nota mientras el servicio sigue ocupado',()=>{
  const s=simular();
  let repetido,otro;
  s.respuestas.push(()=>{
    repetido=s.post(envio);
    otro=s.post({...envio,idempotencyKey:'venta-23-2'});
    return [202,{messageId:id}];
  });
  assert.equal(s.post(envio).messageId,id);
  assert.equal(repetido.error,'WhatsApp está ocupado');
  assert.equal(otro.error,'WhatsApp está ocupado');
  assert.equal(s.llamadas.length,1);
  assert.equal(JSON.parse(s.propiedades.WA_HORA).length,1);
});

test('Si el mensaje cambia durante la consulta se descarta la respuesta antigua',()=>{
  const s=simular(),nuevo=id.slice(0,-1)+'2';
  s.poner('Ventas',{...ventaBase,whatsapp:mensaje});
  s.respuestas.push(()=>{
    s.poner('Ventas',{...ventaBase,whatsapp:{...mensaje,messageId:nuevo}});
    return [200,{messageId:id,status:'READ'}];
  });
  assert.equal(s.post(consulta).error,'Envío no encontrado');
  assert.equal(JSON.parse(s.hojas.Ventas.filas[1][8]).whatsapp.messageId,nuevo);
});

test('Tres envíos por venta en total. Repetir una clave no duplica ni gasta otro cupo',()=>{
  const s=simular();
  for(let i=1;i<=3;i++){
    const pedido={...envio,idempotencyKey:'venta-23-'+i},messageId=id.slice(0,-1)+i;
    s.respuestas.push([202,{messageId}]);
    assert.equal(s.post(pedido).messageId,messageId);
    assert.equal(s.post(pedido).messageId,messageId);
  }
  s.propiedades.WA_HORA='[]';
  assert.equal(s.post({...envio,idempotencyKey:'venta-23-4'}).error,limite);
  assert.equal(s.llamadas.length,3);
});

test('Cuarenta envíos en los últimos sesenta minutos entre todas las ventas',()=>{
  const s=simular();
  for(let i=1;i<=41;i++){
    s.poner('Ventas',{...ventaBase,id:i});
    const pedido={...envio,ventaId:i,idempotencyKey:'venta-'+i+'-1'};
    s.respuestas.push([202,{messageId:id}]);
    if(i<=40)assert.ok(s.post(pedido).ok);
    else{
      assert.equal(s.post(pedido).error,limite);
      assert.equal(s.llamadas.length,40);
      const tiempos=JSON.parse(s.propiedades.WA_HORA);
      tiempos[0]=Date.now()-3600001;
      s.propiedades.WA_HORA=JSON.stringify(tiempos);
      assert.ok(s.post(pedido).ok);
    }
  }
  assert.equal(s.llamadas.length,41);
});

test('Si la hoja no confirma el cambio de celular, no se envía nada',async()=>{
  const s=simular(),{pantalla:p,avisos}=demo(s);
  p.A.waAbrir();
  p.S.modals.at(-1).cel='61000000';
  s.propiedades.CLAVE='cambiada';
  await p.A.waEnviar();
  assert.match(avisos.at(-1),/No se pudo confirmar/);
  assert.deepEqual(s.pedidos.map(b=>b.accion),['guardar']);
  assert.equal(s.llamadas.length,0);
});

test('Clave del demo, falta de configuración y aviso para una versión antigua',()=>{
  const s=simular(),{pantalla}=demo(s);
  for(const b of [envio,consulta]){
    assert.equal(s.post({...b,clave:'incorrecta'}).error,'Clave incorrecta');
    for(const propiedad of ['GATEWAY_URL','GATEWAY_TOKEN']){
      const anterior=s.propiedades[propiedad];
      delete s.propiedades[propiedad];
      assert.deepEqual(s.post(b),{ok:false,error:'WhatsApp no está configurado'});
      s.propiedades[propiedad]=anterior;
    }
  }
  for(const mensaje of ['Acción desconocida: whatsapp_enviar','WhatsApp no está configurado'])
    assert.equal(pantalla.waAviso(new Error(mensaje)),'WhatsApp todavía no está conectado. Pide que lo configuren.');
  assert.equal(s.llamadas.length,0);
});

test('PDF, autorización, datos del envío y reintento con el mismo archivo y clave',()=>{
  const s=simular();
  s.respuestas.push([429,{error:'PDF_BUSY'}],[202,{messageId:id,privado:token}]);
  assert.equal(s.post({...envio,html:'<script>falso</script>',texto:'falso',celular:'61000000',externalReference:'falso'}).messageId,id);
  assert.doesNotMatch(s.archivos[0].html,/falso/);
  assert.match(s.archivos[0].html,/Efectivo/);
  assert.match(s.archivos[0].html,/Total: Bs 40,00/);
  assert.deepEqual(s.esperas,[2000]);
  assert.deepEqual(s.archivos,[{html:s.archivos[0].html,tipo:'text/html',nombre:'nota.html',destino:'application/pdf'}]);
  assert.equal(s.llamadas.length,2);
  for(const l of s.llamadas){
    assert.equal(l.ruta,url+'/api/v1/messages/document');
    assert.equal(l.method,'post');
    assert.equal(l.headers.Authorization,'Bearer '+token);
    assert.equal(l.headers['Idempotency-Key'],'venta-23-1');
    assert.equal(l.followRedirects,false);
    assert.equal(l.contentType,undefined);
    assert.deepEqual({...l.payload},{recipient:'+59171000000',caption:'Hola Ana, te enviamos tu nota de venta V-0023. Gracias por tu compra.',externalReference:'23',file:s.archivos[0]});
  }
});

test('Consulta y frases de los ocho estados, con hora boliviana',()=>{
  const s=simular(),{pantalla}=demo(s);
  s.poner('Ventas',{...ventaBase,whatsapp:mensaje});
  for(const [status,frase] of Object.entries({
    QUEUED:'en camino',SENDING:'en camino',SUBMITTED:'enviado',SERVER_ACK:'enviado',
    DELIVERED:'entregado 10:42',READ:'leído 10:42',FAILED:'no se pudo enviar (revisa el celular del cliente)',
    UNKNOWN:'no sabemos si llegó: revisa con el cliente antes de reenviar'
  })){
    s.respuestas.push([200,{status,messageId:id,deliveredAt:fecha,readAt:fecha,errorCode:'INVALID_RECIPIENT',extra:token}]);
    const r=s.post(consulta),l=s.llamadas.at(-1);
    assert.equal(l.method,'get');
    assert.equal(l.ruta,url+'/api/v1/messages/'+id);
    assert.equal(l.headers.Authorization,'Bearer '+token);
    assert.equal(r.estado,status);
    assert.equal(pantalla.waEstado(r),frase);
  }
});

test('Los errores externos y las respuestas inesperadas no revelan datos privados',()=>{
  for(const respuesta of [new Error(url+token),[500,{error:token}],[202,{messageId:token}],[409,{error:url}]]){
    const s=simular();
    s.respuestas.push(respuesta);
    assert.equal(s.post(envio).error,'Envío sin confirmar');
  }
  const s=simular();
  assert.equal(s.post({...consulta,messageId:'../session/status'}).ok,false);
  assert.equal(s.llamadas.length,0);
});

test('Al abrir se consulta una vez y hay un máximo de doce revisiones automáticas',async()=>{
  const s=simular(),{pantalla:p,venta,visor,tareas}=demo(s);
  venta.whatsapp={...mensaje};
  s.poner('Ventas',venta);
  p.docVenta(visor);
  for(let i=0;i<=12;i++){
    assert.equal(tareas.size,1);
    assert.equal(tareas.get(visor.waReloj),i?5000:0);
    s.respuestas.push([200,{messageId:id,status:'SERVER_ACK'}]);
    await visor.waReloj();
    p.docVenta(visor);
  }
  assert.equal(s.llamadas.length,13);
  assert.equal(tareas.size,0);
});

test('Si se pierde la respuesta se avisa sin repetir el envío ni guardar el mensaje',async()=>{
  const s=simular(),{pantalla:p,venta,visor,tareas}=demo(s);
  p.A.waAbrir();
  s.respuestas.push(new Error(token));
  await p.A.waEnviar();
  assert.equal(venta.whatsapp.estado,'UNKNOWN');
  assert.match(p.docVenta(visor).pre,/no sabemos si llegó: revisa con el cliente antes de reenviar/);
  assert.deepEqual(Object.keys(venta.whatsapp).sort(),['celular','cuando','estado']);
  assert.equal(tareas.size,0);
  assert.equal(s.llamadas.length,1);
});

test('Desde la nota, corregir el celular, enviar una vez, consultar y reenviar solo a pedido',async()=>{
  const s=simular(),{pantalla:p,venta,visor,tareas}=demo(s);
  assert.match(p.docVenta(visor).pre,/Enviar por WhatsApp/);
  p.A.waAbrir();
  const formulario=p.S.modals.at(-1);
  assert.equal(formulario.cel,'71000000');
  assert.equal(formulario.texto,'Hola Ana, te enviamos tu nota de venta V-0023. Gracias por tu compra.');
  assert.match(p.M.waNota(formulario).body,/<textarea[^>]*readonly/);
  formulario.cel='123';
  await p.A.waEnviar();
  assert.equal(s.llamadas.length,0);
  formulario.cel='6100 0000';
  s.respuestas.push([202,{messageId:id,status:'QUEUED',createdAt:fecha}]);
  await Promise.all([p.A.waEnviar(),p.A.waEnviar()]);
  assert.equal(s.llamadas.length,1);
  assert.equal(JSON.parse(s.hojas.Clientes.filas[1][8]).cel,'61000000');
  assert.equal(s.pedidos[0].accion,'guardar');
  assert.deepEqual(s.pedidos[1],{...envio,clave});
  assert.equal(s.llamadas[0].payload.recipient,'+59161000000');
  assert.equal(JSON.parse(s.hojas.Ventas.filas[1][8]).whatsapp.messageId,id);
  assert.match(s.archivos[0].html,/NOTA DE VENTA/);
  assert.match(s.archivos[0].html,/Gotero/);
  assert.doesNotMatch(s.archivos[0].html,/data-a=|WhatsApp/);
  assert.deepEqual({...venta.whatsapp},{messageId:id,estado:'QUEUED',celular:'59161000000',cuando:fecha});
  assert.match(p.docVenta(visor).pre,/Enviar otra vez/);
  p.docVenta(visor);
  assert.equal(tareas.size,1);
  s.respuestas.push([200,{messageId:id,status:'SUBMITTED'}]);
  await visor.waReloj();
  assert.equal(tareas.get(visor.waReloj),5000);
  s.respuestas.push([200,{messageId:id,status:'DELIVERED',deliveredAt:fecha}]);
  await p.A.waActualizar();
  assert.equal(tareas.size,0);
  assert.match(p.docVenta(visor).pre,/entregado 10:42/);
  p.A.waAbrir();
  s.respuestas.push([202,{messageId:id.slice(0,-1)+'2',status:'QUEUED'}]);
  await p.A.waEnviar();
  assert.notEqual(s.llamadas[0].headers['Idempotency-Key'],s.llamadas.at(-1).headers['Idempotency-Key']);
  p.docVenta(visor);
  p.S.modals.pop();
  await visor.waReloj();
  assert.equal(s.llamadas.length,4);
});
