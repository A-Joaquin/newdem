/* Nota de venta. La única conexión del navegador es la de nube.js. */
const waOcupadas=new Set();
const waSinConexion='WhatsApp todavía no está conectado. Pide que lo configuren.';
const waIncierto='no sabemos si llegó: revisa con el cliente antes de reenviar';
const waEnCamino=w=>['QUEUED','SENDING','SUBMITTED','SERVER_ACK'].includes(w.estado);

// Cada conexión recuerda su propia clave. El campo no se vincula a S ni a los datos de la venta.
const waAlmacen=()=>'riego.whatsapp.clave.'+CONFIG.SHEETS_URL;
function waLeerClave(){
  try{return localStorage.getItem(waAlmacen())||''}catch{return ''}
}
function waPedirClave(accion,error=''){
  if(vModal()?.type==='waAcceso')return;
  S.modals.push({type:'waAcceso',accion,error});
  S.focus='#wa-acceso';
}
M.waAcceso=m=>({
  title:'Clave de WhatsApp',cls:'sm',
  body:F('Clave de WhatsApp','<input id="wa-acceso" type="password" autocomplete="off" autocapitalize="none" spellcheck="false">',
    {hint:'Pídela al dueño. Se recordará en este navegador.'})+vError(m.error),
  foot:vBoton('close','Cancelar')+vBoton('waGuardarClave','Continuar','','pri')
});
A.waGuardarClave=()=>{
  const m=vModal();
  if(m?.type!=='waAcceso')return;
  const campo=document.getElementById('wa-acceso'),clave=campo.value;
  campo.value='';
  if(Array.from(clave.trim()).length<16){
    m.error='La clave debe tener al menos 16 caracteres. Pídela al dueño.';
    S.focus='#wa-acceso';
    return;
  }
  try{localStorage.setItem(waAlmacen(),clave)}
  catch{m.error='Este navegador no permite guardar la clave. Habilita el almacenamiento en este equipo.';return}
  S.modals.pop();
  if(m.accion==='estado')return A.waActualizar();
  if(vModal()?.type!=='waNota')A.waAbrir();
};
A.waOlvidar=()=>{
  try{localStorage.removeItem(waAlmacen())}
  catch{return toast('No se pudo borrar la clave. Revisa los datos guardados en el navegador.')}
  S.modals.pop();
  clearTimeout(vModal()?.waReloj);
  toast('Se olvidó la clave de WhatsApp en este equipo.');
};
function waRechazada(e,clave,visor,accion){
  if(e.message!=='Clave de WhatsApp incorrecta')return false;
  // Una respuesta atrasada no debe borrar una clave nueva.
  if(waLeerClave()===clave){
    try{localStorage.removeItem(waAlmacen())}catch{toast('No se pudo borrar la clave de este navegador.')}
    if(vModal()===visor)waPedirClave(accion,e.message);
    else if(vModal()?.type==='waNota'&&S.modals.at(-2)===visor)waPedirClave('enviar',e.message);
  }
  return true;
}

function waCelular(valor){
  const n=String(valor||'').replace(/[\s-]/g,'');
  return /^(?:\+?591)?[67]\d{7}$/.test(n)?'591'+celD(n):'';
}
function waEstado(w){
  const hora=w.cuando?new Date(w.cuando).toLocaleTimeString('es-BO',
    {timeZone:'America/La_Paz',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}):'';
  switch(w.estado){
    case 'QUEUED': case 'SENDING': return 'en camino';
    case 'SUBMITTED': case 'SERVER_ACK': return 'enviado'+(hora?' '+hora:'');
    case 'DELIVERED': return 'entregado'+(hora?' '+hora:'');
    case 'READ': return 'leído'+(hora?' '+hora:'');
    case 'FAILED': return 'no se pudo enviar ('+(w.motivo||'revisa la conexión de WhatsApp')+')';
    default: return waIncierto;
  }
}
function waAviso(e){
  const t=e.message||'';
  if(/acción desconocida|no está configurado|clave incorrecta/i.test(t))return waSinConexion;
  if(t==='WhatsApp está ocupado')return 'WhatsApp está ocupado. Prueba en un momento.';
  if(['Corrige el celular del cliente','Revisa los datos de la venta','No se pudo preparar el PDF',
    'El PDF es muy grande','Envío no encontrado','No se encontró la venta','La venta está anulada',
    'La venta necesita un cliente registrado','Vuelve a abrir la nota',
    'Llegaste al límite de envíos, intenta más tarde'].includes(t))return t+'.';
  return '';
}
function waRegistro(r,celular,cuando){
  const w={messageId:r.messageId,celular,cuando:r.cuando||cuando,estado:r.estado};
  if(r.motivo)w.motivo=r.motivo;
  return w;
}

// El visor se vuelve a dibujar con cada tecla. Iniciar una sola consulta por mensaje al abrir.
function waPanel(m,v){
  const w=v.whatsapp,ocupada=waOcupadas.has(v.id),anulada=v.estado==='ANULADA';
  if(!w&&anulada)return '';
  if(w?.messageId&&m.waVisto!==w.messageId&&waLeerClave()){
    m.waVisto=w.messageId;
    waProgramar(m,0,12);
  }
  const linea=ocupada?'enviando el PDF…':w?waEstado(w)+' · +'+w.celular:'';
  return `<div class="pv-envio no-print">
    ${linea?`<span role="status"><b>WhatsApp:</b> ${esc(linea)}</span>`:''}
    ${w?.messageId&&!ocupada?vBoton('waActualizar','Actualizar'):''}
    ${!anulada&&!ocupada?vBoton('waAbrir',w?'Enviar otra vez':'Enviar por WhatsApp','','pri'):''}
  </div>`;
}
function waProgramar(m,ms,restan){
  clearTimeout(m.waReloj);
  m.waReloj=setTimeout(()=>waConsultar(m,restan),ms);
}
A.waActualizar=()=>waLeerClave()?waConsultar(vModal(),12):waPedirClave('estado');
async function waConsultar(m,restan){
  if(!S.modals.includes(m)||m.entrega||m.waConsultando)return;
  const v=vRegistro(m.id),id=v?.whatsapp?.messageId,whatsappClave=waLeerClave();
  if(!id||!whatsappClave||waOcupadas.has(v.id))return;
  clearTimeout(m.waReloj);
  m.waVisto=id;
  m.waConsultando=true;
  try{
    if(!NUBE.on)throw new Error('WhatsApp no está configurado');
    const r=await nbPost({accion:'whatsapp_estado',ventaId:v.id,messageId:id,whatsappClave});
    const actual=vRegistro(m.id),w=actual?.whatsapp;
    if(!S.modals.includes(m)||w?.messageId!==id||r.messageId!==id)return;
    if(w.estado!==r.estado||w.motivo!==r.motivo||(r.cuando&&r.cuando!==w.cuando)){
      nbEstadoWhatsapp(actual,waRegistro(r,w.celular,w.cuando));
      render();
    }
    if(restan>0&&waEnCamino(r)&&!m.entrega&&waLeerClave()===whatsappClave)waProgramar(m,5000,restan-1);
  }catch(e){
    if(waRechazada(e,whatsappClave,m,'estado')){render();return}
    if(S.modals.includes(m)){
      toast(waAviso(e)||'No se pudo consultar WhatsApp. Prueba con Actualizar.');
      render();
    }
  }finally{
    m.waConsultando=false;
    if(S.modals.includes(m)&&!m.entrega&&m.waVisto&&m.waVisto!==id)waProgramar(m,0,12);
  }
}

// Un reenvío se identifica por el envío anterior. Dos pulsaciones no crean dos claves.
const waClaveEnvio=v=>'venta-'+v.id+'-'+(v.whatsapp?.messageId||Date.parse(v.whatsapp?.cuando)||1);
A.waAbrir=()=>{
  const v=vRegistro(vModal().id);
  if(!v||v.estado==='ANULADA'||waOcupadas.has(v.id))return;
  const c=vCliente(v.cliente);
  if(!c)return toast('La venta necesita un cliente registrado. Revisa la venta antes de enviar.');
  if(!waLeerClave())return waPedirClave('enviar');
  const cel=c.cel||'';
  S.modals.push({type:'waNota',id:v.id,cliente:c.id,original:cel,claveEnvio:waClaveEnvio(v),cel:waCelular(cel)?celD(cel):cel,
    texto:`Hola ${c.n}, te enviamos tu nota de venta ${v.num}. Gracias por tu compra.`});
};
M.waNota=m=>{
  const b='modals.'+S.modals.indexOf(m)+'.',v=vRegistro(m.id),w=v?.whatsapp;
  return {title:'Enviar nota '+v.num+' por WhatsApp',cls:'sm',
    body:`${w?`<p class="note">Último envío a +${esc(w.celular)} · ${esc(waEstado(w))}. Si envías ahora, saldrá otra copia.</p>`:''}
      ${F('Celular',vCampo(b+'cel',m.cel,'id="wa-cel" type="tel" inputmode="tel"'),{hint:'8 dígitos que empiezan con 6 o 7. Si lo corriges, se guardará en la ficha del cliente al enviar.'})}
      ${F('Mensaje',`<textarea rows="4" readonly>${esc(m.texto)}</textarea>`)}
      <button type="button" class="lnk" data-a="waOlvidar">Olvidar la clave en este equipo</button>
      ${vError(m.error)}`,
    foot:vBoton('close','Cancelar')+vBoton('waEnviar','Enviar','','pri')};
};
A.waEnviar=async()=>{
  const m=vModal();
  if(m?.type!=='waNota')return;
  const v=vRegistro(m.id),celular=waCelular(m.cel);
  const c=vCliente(m.cliente);
  if(!v||v.estado==='ANULADA'||!c||v.cliente!=c.id||(c.cel||'')!==m.original||waClaveEnvio(v)!==m.claveEnvio){m.error='La venta cambió. Vuelve a abrir la nota.';return}
  if(!celular){m.error='Corrige el celular. Debe tener 8 dígitos y empezar con 6 o 7.';S.focus='#wa-cel';return}
  if(!NUBE.on){m.error=waSinConexion;return}
  if(!NUBE.listo){m.error='Espera a que se conecte la hoja y vuelve a probar.';return}
  if(waOcupadas.has(v.id))return;
  const whatsappClave=waLeerClave();
  if(!whatsappClave)return waPedirClave('enviar');
  waOcupadas.add(v.id);
  S.modals.pop();
  const visor=vModal(),cuando=new Date().toISOString();
  let registro,solicitado=false;
  try{
    if(!await nbGuardarParaEnvio(v,c,celular)||waClaveEnvio(v)!==m.claveEnvio||v.estado==='ANULADA'){
      toast('No se pudo confirmar la venta y el celular en la hoja. Revisa los datos antes de enviar.');
      return;
    }
    if(waLeerClave()!==whatsappClave){toast('La clave cambió. Vuelve a abrir la nota para enviar.');return}
    solicitado=true;
    const r=await nbPost({accion:'whatsapp_enviar',ventaId:v.id,idempotencyKey:m.claveEnvio,whatsappClave});
    registro=waRegistro(r,r.celular,cuando);
  }catch(e){
    if(!solicitado){toast('No se pudo guardar el celular. La nota no se envió.');return}
    if(waRechazada(e,whatsappClave,visor,'enviar'))return;
    const aviso=waAviso(e);
    if(aviso)toast(aviso);
    else registro={celular,cuando,estado:'UNKNOWN'};
  }finally{
    waOcupadas.delete(v.id);
    const actual=vRegistro(m.id);
    if(registro&&actual&&waClaveEnvio(actual)===m.claveEnvio)nbEstadoWhatsapp(actual,registro);
    render();
  }
};
