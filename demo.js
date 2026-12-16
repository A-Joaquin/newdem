/* Demo · demo.js — arranque del demo para el dueño y los trabajadores. Va después de c/extras.js y antes de b/app.js.
   - Deja la configuración de la maqueta (almacenes, unidades, ubicaciones, usuarios) y borra todos los datos de ejemplo
     que la maqueta generaba en código.
   - Si existe DEMO_DATOS (datos-demo.js), carga esos datos. Se cargaron usando las pantallas del sistema
     (pruebas/casos.js), no en código.
   - Las fechas se corren para que el «hoy» del demo sea siempre el día en que se abre: una compra que vencía en 5 días
     sigue venciendo en 5 días. Con DEMO_DATOS.fijo (lo usan las pruebas entre una fase y otra) no se corren.
   «Reiniciar datos» vuelve a DEMO_DATOS. Sin Google Sheets lo que se carga vive solo en la pestaña; con Sheets (config.js) se guarda allá (nube.js).
   Cada registro de ejemplo lleva «demo: true» para distinguirlo de los datos reales. */
const DEMO_CLAVES=['seq','provs','prods','pa','lotes','movs','cps','compras','pagos','ocs','drafts','cats','categs','marcas','clientes','ventas','cots','cobros','reglasVenta','permisosVenta'];
function demoVaciar(){
  Object.assign(S,{clientes:[],ventas:[],cots:[],cotLista:null,cobros:[],cr:null,vCarros:{},reglasVenta:[],permisosVenta:[],vf:null});
  Object.assign(S,{drafts:[],ocs:[],cats:[],categs:[],marcas:[],prods:[],pa:{},lotes:[],movs:[],cps:[],compras:[],pagos:[],
    seq:{id:0,cod:100000,c:0,ii:0,pago:0,mov:0,oc:0,v:0,cot:0,rc:0},view:'inicio',rol:'DUENO',alm:1,pid:null,cid:null,cf:null,pf:null});
  S.provs=[{id:++S.seq.id,n:'PROVEEDOR DESCONOCIDO',nit:'—',cel:'',dias:0,limite:0,anon:true}];
}
function demoCorrer(o,dias){
  if(!dias)return o;
  const F=/^(\d{4}-\d{2}-\d{2})/;
  const w=v=>{if(typeof v==='string'){const m=F.exec(v);return m?addD(m[1],dias)+v.slice(10):v}
    if(Array.isArray(v))return v.map(w);
    if(v&&typeof v==='object'){for(const k in v)v[k]=w(v[k]);return v}
    return v};
  return w(o);
}
{const s0=seed;seed=function(){
  s0();demoVaciar();
  const D=typeof DEMO_DATOS==='object'&&DEMO_DATOS;if(!D)return;
  const dias=D.fijo?0:diasEntre(D.hoy,HOY),d=demoCorrer(clone(D.datos),dias);
  DEMO_CLAVES.forEach(k=>{if(k in d)S[k]=d[k]});
  /* marca: todo lo que viene de los datos de ejemplo es DEMO; lo que se registre después no lleva la marca (es REAL) */
  DEMO_CLAVES.filter(k=>k!=='seq').forEach(k=>{const v=S[k];(Array.isArray(v)?v:Object.values(v||{})).forEach(r=>{if(r&&typeof r==='object')r.demo=true})});
}}
