/* Ñam Ñam · novedades
   Ideas de tu recetario, productos de temporada (calendario orientativo para España) y recetas nuevas de webs de cocina,
   que GitHub recoge cada mañana en novedades.json (scripts/fetch-recetas.mjs). */
'use strict';
const MESES=['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];
/* Calendario orientativo de temporada en España (producción nacional), mes a mes */
const TEMP={
 'Frutas':[
  ['naranja','mandarina','limón','pomelo','kiwi','manzana','pera','plátano','chirimoya','aguacate'],
  ['naranja','mandarina','limón','pomelo','kiwi','manzana','pera','plátano','aguacate','fresa'],
  ['naranja','limón','pomelo','kiwi','manzana','pera','plátano','fresa'],
  ['fresa','naranja','limón','plátano','níspero','kiwi'],
  ['fresa','cereza','níspero','albaricoque','plátano','naranja'],
  ['cereza','albaricoque','melocotón','nectarina','ciruela','melón','sandía','frambuesa','paraguayo','breva'],
  ['melocotón','nectarina','paraguayo','ciruela','melón','sandía','albaricoque','higo','frambuesa','arándano'],
  ['melón','sandía','melocotón','nectarina','ciruela','higo','uva','pera','mora','frambuesa'],
  ['uva','higo','pera','manzana','melocotón','ciruela','melón','granada','mora'],
  ['uva','granada','manzana','pera','caqui','membrillo','castaña','kiwi','mandarina','chirimoya'],
  ['mandarina','naranja','caqui','granada','chirimoya','kiwi','manzana','pera','castaña','aguacate'],
  ['naranja','mandarina','limón','kiwi','chirimoya','manzana','pera','caqui','aguacate']],
 'Verduras y hortalizas':[
  ['acelga','alcachofa','apio','brócoli','cardo','coliflor','col','coles de Bruselas','endivia','escarola','espinaca','lombarda','puerro','nabo','zanahoria','calabaza','remolacha','borraja'],
  ['alcachofa','acelga','brócoli','cardo','coliflor','col','endivia','escarola','espinaca','lombarda','puerro','nabo','zanahoria','guisante','haba','borraja'],
  ['alcachofa','espárrago','guisante','haba','espinaca','acelga','lechuga','puerro','zanahoria','coliflor','brócoli','ajo tierno','cebolleta'],
  ['espárrago','alcachofa','guisante','haba','lechuga','espinaca','ajo tierno','cebolleta','rábano','zanahoria','acelga'],
  ['espárrago','guisante','haba','lechuga','judía verde','calabacín','pepino','rábano','cebolla','ajo','zanahoria'],
  ['calabacín','pepino','judía verde','tomate','pimiento','berenjena','lechuga','cebolla','ajo','zanahoria'],
  ['tomate','pimiento','berenjena','calabacín','pepino','judía verde','cebolla','ajo','lechuga','maíz'],
  ['tomate','pimiento','berenjena','calabacín','pepino','judía verde','cebolla','ajo','maíz'],
  ['tomate','pimiento','berenjena','calabacín','judía verde','setas','calabaza','puerro','cebolla'],
  ['calabaza','setas','boniato','puerro','acelga','espinaca','coliflor','brócoli','col','zanahoria','nabo'],
  ['calabaza','boniato','setas','alcachofa','cardo','coliflor','brócoli','col','coles de Bruselas','lombarda','espinaca','acelga','puerro','apio','escarola'],
  ['alcachofa','cardo','coliflor','brócoli','col','coles de Bruselas','lombarda','endivia','escarola','espinaca','acelga','puerro','apio','calabaza','boniato','nabo','remolacha']],
 'Pescados y mariscos':[
  ['besugo','merluza','lubina','rape','lenguado','salmonete','almeja','mejillón','ostra','centollo','nécora','sepia','calamar'],
  ['merluza','rape','lenguado','salmonete','besugo','lubina','almeja','mejillón','ostra','centollo','nécora','chirla'],
  ['merluza','rape','lenguado','salmonete','caballa','almeja','mejillón','ostra','chipirón','sepia'],
  ['caballa','merluza','rape','salmonete','lenguado','anchoa','jurel','almeja','berberecho','sepia','calamar'],
  ['anchoa','caballa','bonito','sardina','merluza','rape','jurel','gamba','langostino','cigala'],
  ['sardina','bonito','anchoa','caballa','jurel','salmonete','dorada','gamba','langostino','cigala'],
  ['sardina','bonito','jurel','dorada','salmonete','pulpo','gamba','langostino','cigala'],
  ['sardina','bonito','jurel','dorada','salmonete','pulpo','gamba','cigala','mejillón'],
  ['sardina','bonito','dorada','lubina','pulpo','mejillón','calamar','sepia','salmonete'],
  ['merluza','lubina','dorada','rape','mejillón','almeja','pulpo','calamar','sepia','rodaballo','besugo'],
  ['besugo','merluza','lubina','rape','rodaballo','lenguado','mejillón','almeja','ostra','centollo','nécora','vieira','calamar'],
  ['besugo','merluza','rape','lubina','rodaballo','lenguado','almeja','ostra','centollo','nécora','vieira','percebe']]};
const NV={data:null,loading:false,err:'',at:0,ideas:null,fuente:''};

TOPS.novedades=()=>{$('#stats').textContent=`Lo mejor de ${MESES[new Date().getMonth()]} para tu cocina`};
VIEWS.novedades=renderNov;
ONTAB.novedades=()=>{if(!NV.data||Date.now()-NV.at>36e5)loadNov()};
async function loadNov(){if(NV.loading)return;NV.loading=true;NV.err='';renderNov();
  try{const r=await fetch('novedades.json',{cache:'no-cache'});if(!r.ok)throw new Error(r.status);NV.data=await r.json();NV.at=Date.now()}
  catch(e){NV.err=navigator.onLine?'Aún no hay recetas nuevas recogidas. Vuelve mañana.':'Sin conexión: no puedo traer las recetas nuevas.'}
  NV.loading=false;if(S.tab==='novedades')renderNov()}

/* ---------- ideas de tu recetario ---------- */
function pickIdeas(){const L=S.list.filter(r=>(r.ingredientes||[]).length||(r.pasos||[]).length);if(!L.length)return [];
  const used=new Set(),out=[],rnd=a=>a[Math.floor(Math.random()*a.length)];
  const ago=r=>{const d=parseD(lastMade(r));return d?(Date.now()-d)/864e5:null};
  const add=(r,why)=>{if(r&&!used.has(r.id)){used.add(r.id);out.push({r,why})}};
  const old=L.filter(r=>(r.favorita||(r.valoracion||0)>=4)&&(ago(r)==null||ago(r)>30));if(old.length){const r=rnd(old),a=ago(r);add(r,a==null?'Una de tus favoritas':`Hace ${a>60?Math.round(a/30)+' meses':Math.round(a)+' días'} que no la cocinas`)}
  const tr=L.filter(r=>r.estado==='probar'&&!used.has(r.id));if(tr.length)add(rnd(tr),'Aún no la has probado');
  const mes=new Date().getMonth();const seas=Object.values(TEMP).flatMap(a=>a[mes]).map(keyOf);
  const sr=L.filter(r=>!used.has(r.id)&&seas.some(k=>new RegExp('\\b'+k).test(keyOf((r.ingredientes||[]).join(' ')))));if(sr.length)add(rnd(sr),'Con productos de temporada');
  const rest=L.filter(r=>!used.has(r.id));while(out.length<3&&rest.length){const i=Math.floor(Math.random()*rest.length);add(rest.splice(i,1)[0],'Para variar')}
  return out}
/* ---------- vista ---------- */
function seasonCount(name){const k=keyOf(name);const re=new RegExp('\\b'+k.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'));return S.list.filter(r=>re.test(keyOf((r.ingredientes||[]).join(' '))+' '+keyOf(r.titulo||''))).length}
const saved=u=>S.list.some(r=>r.origen?.url===u);
function renderNov(){const el=$('#novv');if(!el)return;if(!NV.ideas)NV.ideas=pickIdeas();const mes=new Date().getMonth();
  const D=NV.data,items=(D?.items||[]).filter(i=>!NV.fuente||i.fuente===NV.fuente),fuentes=[...new Set((D?.items||[]).map(i=>i.fuente))];
  el.innerHTML=`<section class="nsec"><div class="nh"><h2>Ideas de tu recetario</h2>${NV.ideas.length?`<button type="button" class="btn sm" id="nre">${ic('dice')}Otras ideas</button>`:''}</div>
    ${NV.ideas.length?`<div class="ideas">${NV.ideas.map(({r,why})=>`<article class="icard"><button type="button" class="rc" data-id="${esc(r.id)}">${photo(r,'',false)}<span class="why">${esc(why)}</span><span class="rt">${esc(r.titulo)}</span></button><button type="button" class="btn sm" data-plan="${esc(r.id)}">${ic('cal')}Al menú</button></article>`).join('')}</div>`
      :`<p class="note">Cuando tengas recetas en el recetario, aquí te propondré cuál cocinar.</p>`}</section>
  <section class="nsec"><div class="nh"><h2>De temporada en ${MESES[mes]}</h2></div><p class="hint">Calendario orientativo de lo que está en su mejor momento en España. Toca un producto para ver tus recetas con él${''}.</p>
    ${Object.entries(TEMP).map(([g,arr])=>`<h3 class="th3">${esc(g)}</h3><div class="tchips">${arr[mes].map(n=>{const c=seasonCount(n);return `<button type="button" class="tchip${c?' has':''}" data-season="${esc(n)}">${esc(capf(n))}${c?` <span>${c}</span>`:''}</button>`}).join('')}</div>`).join('')}</section>
  <section class="nsec"><div class="nh"><h2>Recetas nuevas</h2>${D?.actualizado?`<small>Actualizado ${esc(ago(Date.parse(D.actualizado)))}</small>`:''}</div>
    ${NV.loading&&!D?`<p class="hint"><span class="spin"></span>Cargando recetas nuevas…</p>`:NV.err&&!D?`<p class="note">${esc(NV.err)}</p>`:!items.length?`<p class="note">Hoy no hay recetas nuevas en tus webs de cocina.</p>`:`
    ${fuentes.length>1?`<div class="chips" role="group" aria-label="Web" style="margin-bottom:12px"><button type="button" class="chip" data-nf="" aria-pressed="${!NV.fuente}">Todas</button>${fuentes.map(f=>`<button type="button" class="chip" data-nf="${esc(f)}" aria-pressed="${NV.fuente===f}">${esc(f)}</button>`).join('')}</div>`:''}
    <ul class="news">${items.map(i=>`<li class="ncard">${okUrl(i.imagen)?`<img src="${esc(i.imagen)}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()">`:''}<div class="nb"><small>${esc(i.fuente)}${i.fecha?' · '+esc(fmtD(i.fecha.slice(0,10))):''}</small><b>${esc(i.titulo)}</b>${i.resumen?`<p>${esc(i.resumen)}</p>`:''}
      <div class="trow">${saved(i.url)?`<span class="tag green">${ic('check')}En tu recetario</span>`:`<button type="button" class="btn sm pri" data-save="${esc(i.url)}" data-title="${esc(i.titulo)}">${ic('down')}Guardar</button>`}<a class="btn sm" href="${esc(i.url)}" target="_blank" rel="noopener">Ver en la web ↗</a></div></div></li>`).join('')}</ul>`}</section>`}
$('#novv').addEventListener('click',e=>{const t=e.target;
  if(t.closest('#nre')){NV.ideas=pickIdeas();renderNov();return}
  const pl=t.closest('[data-plan]');if(pl){planSheet({rid:pl.dataset.plan});return}
  const rc=t.closest('.rc');if(rc){openDetail(rc.dataset.id);return}
  const nf=t.closest('[data-nf]');if(nf){NV.fuente=nf.dataset.nf;renderNov();return}
  const sv=t.closest('[data-save]');if(sv){linkSheet(sv.dataset.save,{title:sv.dataset.title,auto:true});return}
  const se=t.closest('[data-season]');if(se){const n=se.dataset.season;if(seasonCount(n)){S.q=n;S.fil='all';S.cat='';S.tag='';goTab('recetas');$('#q').value=n;renderList()}
    else toast(`No tienes recetas con ${n}`,{label:'Buscar ideas',fn:()=>window.open('https://www.google.com/search?q='+encodeURIComponent('receta con '+n),'_blank','noopener')})}});
