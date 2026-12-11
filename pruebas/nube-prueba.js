/* Demo · pruebas/nube-prueba.js — prueba nube.js + sheets/Codigo.gs sin cuenta de Google.
   Levanta un «Google Sheets falso»: corre el mismo Codigo.gs con hojas en memoria y lo sirve en http://127.0.0.1:8765/exec.
   Después abre el demo en dos equipos (dos perfiles de Chrome) por turnos:
     A (1.ª vez: sube los datos de ejemplo) → B (ve lo de A, registra lo suyo) → A otra vez (ve lo de B, abre la ruta escondida).
   Los pasos están en casos.js (FASES nubeA, nubeB, nubeC). Uso: node nube-prueba.js */
const fs=require('fs'),path=require('path'),http=require('http'),vm=require('vm'),os=require('os'),{execFile}=require('child_process');
const AQUI=__dirname,CH='C:/Program Files/Google/Chrome/Application/chrome.exe',PUERTO=8765;

/* ---------- Google falso ---------- */
function rango(sh,r,c,nr=1,nc=1){const R={
  setValues(V){V.forEach((f,i)=>f.forEach((v,j)=>{if(c+j>sh.maxCols)throw new Error(`Hoja ${sh.nombre}: columna ${c+j} fuera de la hoja (${sh.maxCols})`);const fila=sh.cel[r-1+i]||(sh.cel[r-1+i]=[]);fila[c-1+j]=v}));return R},
  setValue(v){return R.setValues([[v]])},
  getValues(){const out=[];for(let i=0;i<nr;i++){const f=sh.cel[r-1+i]||[],o=[];for(let j=0;j<nc;j++)o.push(f[c-1+j]??'');out.push(o)}return out},
  setNumberFormat(){return R},setNumberFormats(F){if(F.length!==nr||F.some(f=>f.length!==nc))throw new Error(`setNumberFormats: ${F.length}x${F[0]?.length} en un rango de ${nr}x${nc}`);return R},setFontWeight(){return R},setBackground(){return R}};return R}
function hojaFalsa(nombre){const sh={nombre,cel:[],maxCols:26,
  getRange(a,b,c,d){return typeof a==='string'?rango(sh,1,1):rango(sh,a,b,c,d)},
  getLastRow(){let n=sh.cel.length;while(n&&!(sh.cel[n-1]||[]).some(v=>v!==''&&v!=null))n--;return n},
  getLastColumn(){return Math.max(0,...sh.cel.map(f=>{let n=(f||[]).length;while(n&&(f[n-1]===''||f[n-1]==null))n--;return n}))},
  getMaxColumns(){return sh.maxCols},insertColumnsAfter(_,n){sh.maxCols+=n},setFrozenRows(){},setColumnWidth(){}};return sh}
const HOJAS={},LIBRO={getSheetByName:n=>HOJAS[n]||null,insertSheet:n=>(HOJAS[n]=hojaFalsa(n))};
let nArch=0;const ARCH={},PUB=[];
const Drive={Files:{create:(r,b)=>{const id=(r.mimeType||'').includes('folder')?'carpeta1':'foto'+(++nArch);ARCH[id]={...r,bytes:b?b.b.length:0};return{id}},get:id=>{if(!ARCH[id])throw new Error('no existe');return{id,trashed:false}}},
  Permissions:{create:(r,id)=>{PUB.push(id+':'+r.type+'/'+r.role)}}};
const ctx=vm.createContext({console,Date,JSON,Math,Number,String,Object,Array,
  SpreadsheetApp:{getActive:()=>LIBRO},LockService:{getScriptLock:()=>({waitLock(){},releaseLock(){}})},
  ContentService:{createTextOutput:s=>({s,setMimeType(){return this}}),MimeType:{JSON:'json'}},
  PropertiesService:{getScriptProperties:()=>({getProperty:()=>null})},
  ...(process.env.SIN_DRIVE?{}:{Drive}),Utilities:{base64Decode:s=>Buffer.from(s,'base64'),newBlob:(b,m,n)=>({b,m,n,getName:()=>n})}});
vm.runInContext(fs.readFileSync(path.join(AQUI,'..','sheets','Codigo.gs'),'utf8'),ctx);

const srv=http.createServer((q,s)=>{const u=new URL(q.url,'http://x'),H={'Access-Control-Allow-Origin':'*','Content-Type':'application/json'};
  if(q.method==='OPTIONS'){s.writeHead(204,{...H,'Access-Control-Allow-Headers':'*'});return s.end()}
  let body='';q.on('data',d=>body+=d);q.on('end',()=>{
    const out=q.method==='POST'?ctx.doPost({postData:{contents:body}}):ctx.doGet({parameter:Object.fromEntries(u.searchParams)});
    s.writeHead(200,H);s.end(out.s)})});

/* ---------- un equipo = un perfil de Chrome ---------- */
const PERFIL=n=>path.join(os.tmpdir(),'riego-nube-'+n);
function abrir(fase,perfil){return new Promise(ok=>{
  const url='file:///'+AQUI.replace(/\\/g,'/')+'/app.html?fase='+fase+'&hoy=2026-12-10&nube='+encodeURIComponent(`http://127.0.0.1:${PUERTO}/exec`);
  execFile(CH,['--headless=new','--disable-gpu','--allow-file-access-from-files','--user-data-dir='+perfil,'--virtual-time-budget=120000','--window-size=1366,900','--dump-dom',url],{encoding:'utf8',maxBuffer:1<<28},(e,dom)=>{
    const m=/<pre id="OUT">([^<]*)<\/pre>/.exec(dom||'');if(!m){console.log('SIN RESULTADO en '+fase);return ok(null)}
    const r=JSON.parse(Buffer.from(m[1],'base64').toString('utf8'));let c='';
    for(const l of r.log){if(l.caso!==c){c=l.caso;console.log('\n## '+c)}if(l.t!=='— caso —')console.log('  '+l.t+(l.x?' '+l.x:''))}
    if(r.extra)console.log('EXTRA',JSON.stringify(r.extra,null,1).slice(0,3000));
    console.log(`→ ${fase}: ${r.ok} bien, ${r.fallas} fallas, ${r.errores.length} errores JS`);ok(r)})})}

(async()=>{
  const prev=JSON.parse(fs.readFileSync(path.join(AQUI,'resultados','fase4.json'),'utf8'));
  fs.writeFileSync(path.join(AQUI,'fase.js'),'const DEMO_DATOS='+JSON.stringify({fijo:true,hoy:prev.hoy,datos:prev.datos})+';\n');
  ['A','B'].forEach(n=>fs.rmSync(PERFIL(n),{recursive:true,force:true}));
  await new Promise(r=>srv.listen(PUERTO,'127.0.0.1',r));
  const R=[await abrir('nubeA',PERFIL('A')),await abrir('nubeB',PERFIL('B')),await abrir('nubeC',PERFIL('A'))];
  /* lo que quedó en el Sheets falso */
  console.log('\n## Hojas del Sheets falso');
  for(const n in HOJAS){const sh=HOJAS[n],F=sh.cel.slice(1),o={};F.forEach(f=>{o[f[1]||'—']=(o[f[1]||'—']||0)+1});
    console.log(`  ${n.padEnd(24)} ${F.length} filas · ${Object.entries(o).map(([k,v])=>k+' '+v).join(' · ')}${sh.cel[0].length>9?' · '+(sh.cel[0].length-9)+' col. de continuación':''}`)}
  const comp=HOJAS['Compras'].cel.slice(1),real=comp.filter(f=>f[1]==='REAL').map(f=>f[2]);
  console.log('  Compras REAL:',real.join(' | '));
  const cfg=HOJAS['_config'].cel.slice(1).map(f=>f[0]+'='+String(f[1]).slice(0,60)).join(' · ');console.log('  _config:',cfg);
  console.log('  Drive (solo lo que creó el código):',Object.entries(ARCH).map(([id,f])=>id+' «'+f.name+'»'+(f.parents?' en '+f.parents[0]:'')+(f.bytes?' '+f.bytes+' bytes':'')).join(' · '),'· con enlace:',PUB.join(' '));
  /* un registro largo (más de 50.000 letras, con = y - en los cortes) va y vuelve igual */
  const big=JSON.stringify({id:999999,txt:'x'.repeat(44990)+'=====-----'+'y'.repeat(60000)});
  ctx.doPost({postData:{contents:JSON.stringify({accion:'guardar',dispositivo:98,cambios:[{col:'mej',clave:'999999',origen:'REAL',resumen:'prueba larga',datos:big}]})}});
  const vuelta=JSON.parse(ctx.doGet({parameter:{accion:'cambios',desde:'0'}}).s).filas.find(f=>f.clave==='999999');
  const largoOk=!!vuelta&&vuelta.datos===big;console.log(largoOk?'  ✔ registro de '+big.length+' letras guardado en varias celdas y leído igual':'  ✘ el registro largo no volvió igual');
  const tot=(largoOk?0:1)+R.reduce((a,r)=>a+(r?r.fallas+r.errores.length:1),0);console.log(tot?`\n✘ ${tot} problemas`:'\n✔ todo bien');
  srv.close();
})();
