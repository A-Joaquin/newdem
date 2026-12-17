/* Demo · pruebas/armar.js — arma pruebas/app.html: el mismo index.html del demo, con
   reloj.js (fija «hoy» según ?hoy=AAAA-MM-DD), fase.js (datos de la fase anterior en vez de datos-demo.js)
   y motor.js + casos.js (los pasos que se hacen por la pantalla, como un usuario). Uso: node armar.js */
const fs=require('fs'),path=require('path');
let h=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
h=h.replace(/(href|src)="(b|c)\//g,'$1="../$2/').replace(/(href|src)="(demo\.js|config\.js|extras-demo\.js|nube\.js|demo\.css)"/g,'$1="../$2"');
/* las pruebas NUNCA usan el Sheets real de config.js: sin ?nube quedan desconectadas; ?nube=URL = Sheets falso (nube-prueba.js) */
h=h.replace('<script src="../config.js"></script>','<script src="../config.js"></script>\n<script>{const u=new URLSearchParams(location.search).get(\'nube\');CONFIG.SHEETS_URL=u||\'\'}</script>');
h=h.replace('<head>','<head>\n<script src="reloj.js"></script>');
h=h.replace('<script src="datos-demo.js"></script>','<script src="fase.js"></script>');
h=h.replace('</body>','<script src="motor.js"></script>\n<script src="casos.js"></script>\n<script src="muestra.js"></script>\n<script src="flujo.js"></script>\n</body>');
fs.writeFileSync(path.join(__dirname,'app.html'),h);console.log('app.html listo');
