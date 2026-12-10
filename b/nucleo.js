/* Maqueta B · nucleo.js — utilidades, estado S, datos de ejemplo (seed).
   Se carga en orden desde b-combinada.html; todos los archivos comparten el ámbito global. */
const $=s=>document.querySelector(s);
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const NF={};
const fm=(n,d=2)=>(NF[d]||(NF[d]=new Intl.NumberFormat('es-BO',{minimumFractionDigits:d,maximumFractionDigits:d}))).format(+n||0);
const FQ=new Intl.NumberFormat('es-BO',{maximumFractionDigits:3});
const fq=n=>FQ.format(+n||0);
const num=v=>{if(typeof v==='number')return v;let s=String(v??'').trim().replace(/\s/g,'');if(!s)return 0;if(s.includes(','))s=s.replace(/\./g,'').replace(',','.');const n=parseFloat(s);return isFinite(n)?n:0};
const r2=x=>Math.round(x*100)/100;
const r4=x=>Math.round(x*1e4)/1e4;
const r50=x=>x<=0?0:Math.ceil(r4(x)/.5-1e-9)*.5;
const inp=n=>String(r4(+n||0)).replace('.',',');
const inpm=n=>(+n||0).toFixed(2).replace('.',',');
const ymd=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const HOY=ymd(new Date());
const addD=(s,n)=>{const[y,m,d]=s.split('-').map(Number);return ymd(new Date(y,m-1,d+n))};
const fd=s=>s?s.slice(8,10)+'/'+s.slice(5,7)+'/'+s.slice(0,4):'—';
const pad=(n,w=4)=>String(n).padStart(w,'0');
const norm=s=>String(s||'').trim().toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'');
const clone=o=>JSON.parse(JSON.stringify(o));
const ROL={DUENO:'Dueño',ALMACENERO:'Almacenero'};
const TC={FACTURA:'Factura',NOTA_VENTA:'Nota de venta',REMISION:'Remisión',RECIBO:'Recibo',OTRO:'Otro'};
const MP={EFECTIVO:'Efectivo',TRANSFERENCIA:'Transferencia',QR:'QR'};
const TG={FLETE:'Flete',TRANSPORTE:'Transporte',ESTIBAJE:'Estibaje',OTRO:'Otro gasto'};
const ORIG={ALTA:'Alta del producto',INV_INICIAL:'Inventario inicial',COMPRA:'Compra',ANULACION:'Anulación',CORRECCION:'Corrección',MANUAL:'Cambio manual'};
const EST={APLICADO:['up','Aplicado'],PENDIENTE:['wait','Espera al dueño'],RECHAZADO:['m','Rechazado'],REEMPLAZADO:['m','Reemplazado'],MANTENIDO:['m','Se mantuvo']};
const TIPOS={PRODUCTO:'Producto',SERVICIO:'Servicio',KIT:'Kit'};
let S,V={},M={},A={},ON={};

/* ---------- datos de ejemplo ---------- */
const mk=a=>a.map((n,i)=>({id:i+1,n,activo:true}));
/* categorías como en SIESAM: [descripción, descripción corta, categoría padre] */
const CATEGS=[['GENERAL',''],['TUBERÍA PVC','Tubería'],['CODO','Accesorio PVC'],['ASPERSOR','Aspersión'],['MANGUERA DE GOTEO','Goteo'],['GOTERO','Goteo'],['MOTOBOMBA','Bomba'],['FILTRO','Filtrado'],['PEGAMENTO','Pegamento'],['CINTA TEFLÓN','Sellado'],['VÁLVULA','Válvula'],['ELECTROVÁLVULA','Control',11],['PROGRAMADOR','Control'],['SERVICIO DE INSTALACIÓN','Servicio'],['KIT DE RIEGO','Kit']];
const CCOL=['#64748b','#2563eb','#0891b2','#0d9488','#16a34a','#65a30d','#dc2626','#7c3aed','#d97706','#a16207','#4f46e5','#db2777','#9333ea','#0ea5e9','#ea580c'];
const PRODS=[
 ['Tubo PVC 1/2" × 6 m',1,1,1,1,30,20,200,0,[]],
 ['Tubo PVC 1" × 6 m',1,1,1,1,30,10,100,0,[]],
 ['Codo PVC 1/2" × 90°',2,2,2,2,60,100,800,0,[]],
 ['Aspersor de impacto 1/2"',4,3,2,3,35,10,60,0,[]],
 ['Manguera de goteo 16 mm',3,4,3,4,40,200,2000,0,[['Rollo 100 m',100]]],
 ['Gotero autocompensado 4 L/h',3,4,2,3,70,500,3000,0,[['Bolsa 100 u',100]]],
 ['Bomba periférica 1/2 HP',5,5,2,5,25,2,8,0,[]],
 ['Filtro de anillas 1"',6,6,2,3,30,4,20,0,[]],
 ['Pegamento PVC 1/4 gal',7,2,2,2,35,6,30,1,[]],
 ['Cinta teflón 3/4"',7,6,4,2,75,50,400,0,[]]];
const nuevaCf=(o={})=>({id:null,estado:'BORRADOR',prov:'',tc:'FACTURA',nc:'',fecha:HOY,alm:S.alm,totalDoc:'',obs:'',lines:[],gastos:[],desc:'',dm:'BS',cond:'CONTADO',met:'EFECTIVO',anticipo:'',n:'1',fechas:[],okLim:false,q:'',dirty:false,act:HOY,...o});
function seed(){
  S={view:'inicio',rol:'DUENO',alm:1,guia:false,guiaOff:false,modals:[],toast:null,focus:null,pf:null,cf:null,lg:null,rv:null,done:null,sel:null,drafts:[],navc:{},_ent:[],ocs:[],cpo:{},mej:mjLoad(),mejf:{q:'',tipo:'',dif:'',est:''},cxpo:{},dropOpen:null,nm:false,base:null,of:null,cg:{q:'',sel:null},oc:{tab:'PEND',q:''},cxp:{q:'',venc:false},pid:null,cid:null,
    f:{q:'',cat:'',marca:'',tipo:'',est:'ACT',categ:'',pg:1},inv:{tab:'stock',q:'',cat:'',marca:'',est:'',grp:'',lq:'',mq:'',lsal:true},ctab:'reg',ptab:'info',
    seq:{id:0,cod:100000,c:0,ii:0,pago:0,mov:0,oc:0},
    alms:[{id:1,n:'Almacén central'},{id:2,n:'Tienda Quillacollo'}],
    cats:mk(['Tubería PVC','Accesorios PVC','Riego por goteo','Aspersión','Bombas','Filtros','Pegamentos y sellos','Servicios','Kits']),
    categs:CATEGS.map(([n,corta,padre],i)=>({id:i+1,cod:String(31+i),n,corta,padre:padre||null,menu:i<13,color:CCOL[i%CCOL.length],activo:true})),
    marcas:mk(['Plastiforte','Tigre','Rain Bird','Netafim','Pedrollo','Genérico (sin marca)']),
    unis:[['Pieza','pza'],['Unidad','u'],['Metro','m'],['Rollo','rollo'],['Litro','L'],['Kilo','kg']].map(([n,ab],i)=>({id:i+1,n,ab})),
    ubics:mk(['Estante A · tubería','Estante B · accesorios','Estante C · goteo y aspersión','Patio','Mostrador']),
    provs:[],prods:[],pa:{},lotes:[],movs:[],cps:[],compras:[],pagos:[]};
  [['PLÁSTICOS DEL VALLE S.R.L.','1023456027','70711223',30,15000],['RIEGO ANDINO IMPORTACIONES LTDA.','3145678012','76022334',45,20000],['HIDRO SUR LTDA.','2876543019','72233445',0,0],['FERRETERÍA MAYORISTA QUILLACOLLO','4567890','79988776',15,3000]]
    .forEach(([n,nit,cel,dias,limite])=>S.provs.push({id:++S.seq.id,n,nit,cel,dias,limite}));
  S.provs.push({id:++S.seq.id,n:'PROVEEDOR DESCONOCIDO',nit:'—',cel:'',dias:0,limite:0,anon:true});
  PRODS.forEach(([n,cat,marca,uni,ubic,margen,min,max,lote,pres],ix)=>{const p=crearProducto({n,cat,marca,uni,lote,margen,min,max,categ:[2,2,3,4,5,6,7,8,9,10][ix],pres:pres.map(([n,f])=>({n,factor:f}))});S.alms.forEach(a=>{const pa=ensurePA(p,a.id);pa.ubic=ubic})});
  const id=i=>S.prods[i-1],pv=i=>String(S.provs[i-1].id);
  const SX=typeof SEED_X==='object'?SEED_X:{},F0=SX.desde||'2026-11-15'; /* SEED_X: la alternativa C (c/inicio.js) arranca antes y agrega compras de meses anteriores */
  seedII(1,F0,[[1,30,23.5],[2,35,46],[3,120,1.55],[5,150,2.05],[7,1,510],[8,6,85],[9,10,38,'P-2610','2027-10-31'],[10,40,1.9]].map(([i,q,c,l,v])=>[id(i),q,c,l,v]));
  seedII(2,F0,[[1,20,23.5],[3,80,1.55],[10,30,1.9]].map(([i,q,c])=>[id(i),q,c]));
  const L=(i,q,c,pres='-1')=>({pid:id(i).id,pres,q:String(q),costo:String(c),desc:'',dm:'BS',lote:'',venc:'',okRaro:true});
  if(SX.hist)SX.hist({id,pv,L});
  S._ent=[];confirmarCompra(nuevaCf({prov:pv(1),tc:'FACTURA',nc:'4521',fecha:'2026-11-20',alm:1,cond:'CONTADO',met:'EFECTIVO',lines:[L(1,60,24),{...L(3,200,1.6),desc:'0,1'},L(10,100,2)],gastos:[{tipo:'FLETE',d:'Camioneta desde Quillacollo',monto:'40'}]}));
  S._ent=[];confirmarCompra(nuevaCf({prov:pv(2),tc:'FACTURA',nc:'98877',fecha:'2026-11-25',alm:1,cond:'CREDITO',met:'EFECTIVO',anticipo:'1000',n:'2',desc:'3',dm:'PCT',lines:[L(4,12,68),L(5,3,215,'0'),L(7,2,520)]}));
  S._ent=[];S.rol='ALMACENERO';confirmarCompra(nuevaCf({prov:pv(3),tc:'NOTA_VENTA',nc:'3321',fecha:'2026-12-01',alm:1,cond:'CONTADO',met:'TRANSFERENCIA',lines:[L(3,300,1.2)]}));S.rol='DUENO';
  S.compras.push(nuevaCf({id:++S.seq.id,prov:pv(2),tc:'REMISION',nc:'556',fecha:'2026-12-02',alm:1,cond:'CREDITO',lines:[{...L(6,10,85,'0'),okRaro:false},{...L(8,4,88),okRaro:false}],act:'2026-12-02'}));
  const sv=crearProducto({n:'Instalación de riego por goteo (por m²)',tipo:'SERVICIO',cat:8,categ:14,uni:2,margen:0}),sv2=crearProducto({n:'Mantenimiento de bomba',tipo:'SERVICIO',cat:8,categ:14,uni:2,margen:0});
  const kt=crearProducto({n:'Kit riego jardín 20 m²',tipo:'KIT',cat:9,categ:15,uni:2,margen:30,comp:[{pid:id(5).id,q:20},{pid:id(6).id,q:40},{pid:id(8).id,q:1}]});
  S.alms.forEach(a=>{ensurePA(sv,a.id).precio=12;ensurePA(sv2,a.id).precio=150;ensurePA(kt,a.id).precio=260});
  S.ocs.push({id:++S.seq.id,num:'OC-'+pad(++S.seq.oc),prov:+pv(1),fecha:'2026-12-03',entrega:'2026-12-10',obs:'Para la obra de Tiquipaya',estado:'PENDIENTE',lines:[{pid:id(1).id,q:'40',costo:'24'},{pid:id(3).id,q:'300',costo:'1,6'}]});
  S.ocs.push({id:++S.seq.id,num:'OC-'+pad(++S.seq.oc),prov:+pv(4),fecha:'2026-12-05',entrega:'2026-12-12',obs:'',estado:'PENDIENTE',lines:[{pid:id(10).id,q:'200',costo:'1,9'},{pid:id(9).id,q:'10',costo:'38'}]});S._ent=[];
  if(SX.fin){SX.fin({id,pv,L});S._ent=[]}
}
function seedII(alm,fecha,lines){const doc='II-'+pad(++S.seq.ii),prov=ANON().id;lines.forEach(([p,q,c,l,v])=>entrada(p,alm,q,c,{fecha,tipo:'INV_INICIAL',doc,lote:l,venc:v,prov}));[...new Set(lines.map(x=>x[0]))].forEach(p=>evaluar(p,alm,'INV_INICIAL',doc,fecha))}

