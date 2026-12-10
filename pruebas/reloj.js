/* Demo · pruebas/reloj.js — solo para las pruebas: hace de cuenta que hoy es ?hoy=AAAA-MM-DD (9:00 de la mañana),
   para cargar los casos en días distintos como pasaría en el negocio. */
(()=>{const q=new URLSearchParams(location.search).get('hoy');if(!q)return;const R=Date,[y,m,d]=q.split('-').map(Number),base=new R(y,m-1,d,9,0,0).getTime(),t0=R.now();
class D extends R{constructor(...a){if(a.length)super(...a);else super(base+(R.now()-t0))}static now(){return base+(R.now()-t0)}}
window.Date=D})();
