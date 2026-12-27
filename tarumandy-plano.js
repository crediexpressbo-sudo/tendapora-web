(() => {
'use strict';
const data=window.TARUMANDY_SNAPSHOT, svg=document.getElementById('svg'), scene=document.getElementById('scene'), marks=document.getElementById('markers'), map=document.getElementById('map');
const statuses={disponible:'Disponible',vendido:'Vendido',reservado:'Reservado',bloqueado:'Bloqueado'}, colors={disponible:'#21c75a',vendido:'#e43b49',reservado:'#36baf5',bloqueado:'#a2a8aa'};
let lots=data.lotes.map(l=>({...l})), selected=null, filter=null, rotated=window.innerWidth<=700, vw=1,vh=1,scale=1,minScale=1,maxScale=8,cx=700,cy=131;
const $=id=>document.getElementById(id), fmt=new Intl.NumberFormat('es-PY'), areaFmt=new Intl.NumberFormat('es-PY',{minimumFractionDigits:2,maximumFractionDigits:2});
const initSize=()=>rotated?{w:data.alto,h:data.ancho}:{w:data.ancho,h:data.alto};
const position=l=>rotated?{x:data.alto-l.y,y:l.x}:{x:l.x,y:l.y};
function setScene(){scene.setAttribute('transform',rotated?'translate('+data.alto+' 0) rotate(90)':'');}
function bounds(){const b=initSize(),hw=vw/(2*scale),hh=vh/(2*scale);cx=b.w<=2*hw?b.w/2:Math.max(hw,Math.min(b.w-hw,cx));cy=b.h<=2*hh?b.h/2:Math.max(hh,Math.min(b.h-hh,cy));}
function draw(){
 bounds();svg.setAttribute('viewBox',[(cx-vw/(2*scale)),(cy-vh/(2*scale)),vw/scale,vh/scale].join(' '));
 const r=Math.min(9/scale,5.7),hit=Math.min(Math.max(13/scale,6.2),12);
 marks.querySelectorAll('.marker').forEach(el=>{el.querySelector('.hit').setAttribute('r',hit);const d=el.querySelector('.visible-dot');d.setAttribute('r',r);d.setAttribute('stroke-width',Math.min(1.7/scale,1.4));});
}
function fit(overview=true){vw=map.clientWidth;vh=map.clientHeight;const b=initSize();minScale=Math.min(vw/b.w,vh/b.h)*.98;maxScale=Math.max(4,minScale*14);scale=overview?minScale:Math.min(maxScale,Math.max(minScale,Math.min(vw/b.w,vh/520)));cx=b.w/2;cy=b.h/2;setScene();draw();}
function zoomAt(f,px=vw/2,py=vh/2){const ns=Math.max(minScale,Math.min(maxScale,scale*f));const x=cx+(px-vw/2)/scale,y=cy+(py-vh/2)/scale;cx=x-(px-vw/2)/ns;cy=y-(py-vh/2)/ns;scale=ns;draw();}
function select(l,center=false){
 selected=l;marks.querySelectorAll('.marker').forEach(e=>e.classList.toggle('selected',e.dataset.id===l.id));$('detail').hidden=false;$('lot-title').textContent='Mz. '+l.manzana+' · Lote '+l.lote;
 $('status-pill').className=l.estado;$('status-pill').textContent=statuses[l.estado];$('surface').textContent=areaFmt.format(l.superficie_m2)+' m²';
 $('price-block').hidden=l.estado!=='disponible';if(l.estado==='disponible'){
 $('cash').textContent='Gs. '+fmt.format(l.precio_contado_gs);$('p130').textContent='Gs. '+fmt.format(l.cuota_130_gs);$('p180').textContent='Gs. '+fmt.format(l.cuota_180_gs);
 $('quote').href='https://wa.me/595991720505?text='+encodeURIComponent('Hola, quisiera cotizar Tarumandy Porã, manzana '+l.manzana+', lote '+l.lote+'.');
 }
 if(center){const p=position(l);scale=Math.min(maxScale,Math.max(minScale*3,1.25));cx=p.x;cy=p.y;draw();}
}
function renderMarkers(){
 marks.replaceChildren();for(const l of lots){const g=document.createElementNS('http://www.w3.org/2000/svg','g');g.classList.add('marker');g.dataset.id=l.id;g.setAttribute('transform','translate('+l.x+' '+l.y+')');g.setAttribute('tabindex','0');g.setAttribute('role','button');g.setAttribute('aria-label','Manzana '+l.manzana+', lote '+l.lote+', '+statuses[l.estado]);g.style.opacity=filter&&l.estado!==filter?'0.19':'1';
 const h=document.createElementNS(g.namespaceURI,'circle');h.classList.add('hit');h.setAttribute('fill','transparent');
 const d=document.createElementNS(g.namespaceURI,'circle');d.classList.add('visible-dot');d.setAttribute('fill',colors[l.estado]);d.setAttribute('stroke','white');d.style.pointerEvents='none';g.append(h,d);marks.append(g);
 g.addEventListener('click',e=>{if(!moved){e.stopPropagation();select(l);}});g.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();select(l,true);}});
 }
 for(const status of Object.keys(statuses))$('n-'+status).textContent=lots.filter(l=>l.estado===status).length;
 if(selected){const latest=lots.find(l=>l.id===selected.id);if(latest)select(latest);else $('detail').hidden=true;}draw();
}
let points=new Map(),moved=false,previous=null;
function local(e){const r=map.getBoundingClientRect();return {x:e.clientX-r.left,y:e.clientY-r.top};}
map.addEventListener('pointerdown',e=>{if(e.button!==0&&e.pointerType==='mouse')return;points.set(e.pointerId,local(e));if(points.size===1){moved=false;map.classList.add('dragging');}previous=null;});
map.addEventListener('pointermove',e=>{
 if(!points.has(e.pointerId))return;const old=points.get(e.pointerId),p=local(e);points.set(e.pointerId,p);
 if(points.size===1){if(Math.hypot(p.x-old.x,p.y-old.y)>2||moved){moved=true;map.setPointerCapture(e.pointerId);cx-=(p.x-old.x)/scale;cy-=(p.y-old.y)/scale;draw();}}
 else if(points.size===2){moved=true;const a=[...points.values()],d=Math.hypot(a[0].x-a[1].x,a[0].y-a[1].y),mx=(a[0].x+a[1].x)/2,my=(a[0].y+a[1].y)/2;if(previous){cx-=(mx-previous.mx)/scale;cy-=(my-previous.my)/scale;zoomAt(d/previous.d,mx,my);}previous={d,mx,my};}
});
function end(e){points.delete(e.pointerId);if(!points.size){map.classList.remove('dragging');previous=null;}else previous=null;}
map.addEventListener('pointerup',end);map.addEventListener('pointercancel',end);
map.addEventListener('wheel',e=>{e.preventDefault();const p=local(e);zoomAt(Math.exp(-e.deltaY*.002),p.x,p.y);},{passive:false});
map.addEventListener('keydown',e=>{if(e.target!==map)return;const a={ArrowLeft:[-60,0],ArrowRight:[60,0],ArrowUp:[0,-60],ArrowDown:[0,60]}[e.key];if(a){e.preventDefault();cx+=a[0]/scale;cy+=a[1]/scale;draw();}if(e.key==='+'||e.key==='=')zoomAt(1.5);if(e.key==='-')zoomAt(1/1.5);});
$('plus').onclick=()=>zoomAt(1.5);$('minus').onclick=()=>zoomAt(1/1.5);$('fit').onclick=fit;$('rotate').onclick=()=>{rotated=!rotated;fit();};$('close').onclick=()=>{selected=null;$('detail').hidden=true;marks.querySelectorAll('.selected').forEach(e=>e.classList.remove('selected'));};
$('search').onsubmit=e=>{e.preventDefault();const l=lots.find(l=>l.manzana===Number($('manzana').value)&&l.lote===Number($('lote').value));if(!l){$('lote').setCustomValidity('Ese lote no forma parte de la superficie comercializable.');$('lote').reportValidity();return;}filter=null;updateFilters();renderMarkers();select(l,true);};$('lote').oninput=()=> $('lote').setCustomValidity('');
function updateFilters(){document.querySelectorAll('[data-filter]').forEach(b=>b.setAttribute('aria-pressed',String(filter===b.dataset.filter)));}document.querySelectorAll('[data-filter]').forEach(b=>b.onclick=()=>{filter=filter===b.dataset.filter?null:b.dataset.filter;updateFilters();renderMarkers();});
new ResizeObserver(()=>{if(map.clientWidth&&map.clientHeight){fit(!rotated);}}).observe(map);fit(!rotated);renderMarkers();updateFilters();
 // Integration boundary. Only accept complete exact-ID snapshots, never buyer data. Backend URL not configured.
 window.TarumandyMap={actualizarInventario:function(payload){
 if(!payload||payload.proyecto!==data.proyecto||!Array.isArray(payload.lotes)||payload.lotes.length!==lots.length)throw Error('Inventario incompleto');
 const byId=new Map(payload.lotes.map(l=>[l.id,l]));if(byId.size!==lots.length)throw Error('Identificadores duplicados');
 const next=lots.map(original=>{const live=byId.get(original.id);if(!live||!statuses[live.estado])throw Error('Estado o ID inválido: '+original.id);
 const result={...original,estado:live.estado};
 if(live.estado==='disponible'){for(const k of ['precio_contado_gs','cuota_130_gs','cuota_180_gs']){if(!Number.isSafeInteger(live[k])||live[k]<=0)throw Error('Precio inválido: '+original.id);result[k]=live[k];}}
 return result;});lots=next;$('source').textContent='Disponibilidad según datos recibidos · '+(typeof payload.fecha_corte==='string'?payload.fecha_corte:'fecha no indicada');renderMarkers();
 }};
})();
