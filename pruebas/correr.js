/* Demo · pruebas/correr.js — corre una fase de casos en Chrome sin ventana y guarda el resultado.
   node correr.js <fase> <hoy AAAA-MM-DD> [fase-anterior|-]   → resultados/fase<N>.json; imprime el registro
   node correr.js final <fase>                                 → escribe ../datos-demo.js con los datos de esa fase
   La fase arranca con los datos que dejó la anterior (fase.js), así se puede cargar en varios «días». */
const fs=require('fs'),path=require('path'),{execFileSync}=require('child_process');
const AQUI=__dirname,RES=path.join(AQUI,'resultados'),CH='C:/Program Files/Google/Chrome/Application/chrome.exe';
fs.mkdirSync(RES,{recursive:true});
const [,,fase,hoy,ant]=process.argv;
const leer=n=>JSON.parse(fs.readFileSync(path.join(RES,'fase'+n+'.json'),'utf8'));
if(fase==='final'){
  const r=leer(hoy);
  fs.writeFileSync(path.join(AQUI,'..','datos-demo.js'),`/* Demo · datos-demo.js — datos de ejemplo del demo. NO se escribieron a mano: los generó pruebas/correr.js
   después de cargar cada caso usando las pantallas del sistema (pruebas/casos.js). «hoy» es el día de la carga;
   demo.js corre las fechas para que coincida con el día en que se abre. */
const DEMO_DATOS=${JSON.stringify({hoy:r.hoy,datos:r.datos})};\n`);
  console.log('datos-demo.js escrito desde la fase',hoy,'('+r.hoy+')');process.exit(0);
}
const prev=ant&&ant!=='-'?leer(ant):null;
fs.writeFileSync(path.join(AQUI,'fase.js'),'/* generado por correr.js: datos con los que arranca esta fase */\nconst DEMO_DATOS='+(prev?JSON.stringify({fijo:true,hoy:prev.hoy,datos:prev.datos}):'null')+';\n');
const url='file:///'+AQUI.replace(/\\/g,'/')+'/app.html?fase='+fase+'&hoy='+hoy;
let dom='';
try{dom=execFileSync(CH,['--headless=new','--disable-gpu','--allow-file-access-from-files','--virtual-time-budget=120000','--window-size=1366,900','--dump-dom',url],{encoding:'utf8',maxBuffer:1<<28,stdio:['ignore','pipe','ignore']})}catch(e){dom=e.stdout||''}
const m=/<pre id="OUT">([^<]*)<\/pre>/.exec(dom);
if(!m){console.log('SIN RESULTADO (la página no terminó)');process.exit(1)}
const r=JSON.parse(Buffer.from(m[1],'base64').toString('utf8'));
fs.writeFileSync(path.join(RES,'fase'+fase+'.json'),JSON.stringify(r));
let c='';for(const l of r.log){if(l.caso!==c){c=l.caso;console.log('\n## '+c)}if(l.t!=='— caso —')console.log('  '+l.t+(l.x?' '+l.x:''))}
if(r.extra)console.log('\nEXTRA',JSON.stringify(r.extra,null,1).slice(0,6000));
console.log(`\nFase ${fase} (${r.hoy}): ${r.ok} bien, ${r.fallas} fallas, ${r.errores.length} errores JS`);
