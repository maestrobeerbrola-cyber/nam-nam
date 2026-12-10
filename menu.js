/* Ñam Ñam · menú semanal
   Cada plato planificado es una entrada de store.menu: {id, fecha, comida, rid (receta) o texto, raciones}.
   Una comida puede tener varios platos (primero, segundo, postre…). */
'use strict';
const COMIDAS=[['desayuno','Desayuno'],['comida','Comida'],['merienda','Merienda'],['cena','Cena']];
const CNAME=Object.fromEntries(COMIDAS);
const monday=d=>{const x=new Date(d.getFullYear(),d.getMonth(),d.getDate());x.setDate(x.getDate()-(x.getDay()+6)%7);return x};
const addDays=(d,n)=>{const x=new Date(d);x.setDate(x.getDate()+n);return x};
const thisWeek=()=>ymd(monday(new Date()));
const M={week:thisWeek()};
const weekDays=w=>{const m=parseD(w);return [...Array(7)].map((_,i)=>addDays(m,i))};
const dayName=d=>d.toLocaleDateString('es-ES',{weekday:'long'});
const capi=s=>s?s[0].toUpperCase()+s.slice(1):s;
function dayLabel(f,short){const d=parseD(f);if(!d)return '';const t=today(),m=ymd(addDays(new Date(),1));
  if(f===t)return 'hoy';if(f===m)return 'mañana';return short?d.toLocaleDateString('es-ES',{weekday:'short',day:'numeric'}).replace('.',''):`${dayName(d)} ${d.getDate()}`}
function weekTitle(w){const c=thisWeek();if(w===c)return 'Esta semana';if(w===ymd(addDays(parseD(c),7)))return 'Semana que viene';if(w===ymd(addDays(parseD(c),-7)))return 'Semana pasada';return 'Semana del '+parseD(w).getDate()}
function weekRange(w){const ds=weekDays(w),a=ds[0],b=ds[6],mo=d=>d.toLocaleDateString('es-ES',{month:'long'});
  return a.getMonth()===b.getMonth()?`Del ${a.getDate()} al ${b.getDate()} de ${mo(b)}`:`Del ${a.getDate()} de ${mo(a)} al ${b.getDate()} de ${mo(b)}`}
const comidasOn=()=>COMIDAS.filter(([k])=>aj().comidas.includes(k));
function slotItems(f,c){return live('menu').filter(e=>e.fecha===f&&e.comida===c).sort((a,b)=>(a.orden||0)-(b.orden||0)||(a.actualizado||0)-(b.actualizado||0))}
function weekItems(w,from){const ds=new Set(weekDays(w).map(ymd).filter(f=>!from||f>=from));return live('menu').filter(e=>ds.has(e.fecha))}
const recOf=e=>{const r=e.rid&&store.recipes[e.rid];return r&&!r.deleted?r:null};
const facOf=e=>{const r=recOf(e);return r&&r.raciones?(e.raciones||aj().comensales)/r.raciones:1};
function entryTitle(e){if(e.rid){const r=recOf(e);return r?r.titulo||'Receta':'Receta borrada'}return e.texto||''}
function thumb(r){const src=r?photoSrc(r):'';return `<span class="th" style="--c:${r?plateC(r):'var(--line)'}${src?`;background-image:url('${esc(src).replace(/'/g,'%27')}')`:''}"></span>`}

/* ---------- vista ---------- */
TOPS.menu=()=>{const w=M.week,n=new Set(weekItems(w).map(e=>e.fecha+e.comida)).size;
  $('#stats').textContent=n?`${plural(n,'comida planificada','comidas planificadas')} ${w===thisWeek()?'esta semana':'en esa semana'}`:'Menú de la semana sin planificar'};
VIEWS.menu=renderMenu;
/* Desde la versión 0.5 el menú es solo de comida y cena: quien tenía guardadas las cuatro comidas pasa a esas dos (una sola vez) */
BOOT.push(()=>{const a=store.ajustes||{};if(!a.menu2&&Array.isArray(a.comidas)&&a.comidas.length===4)setAj({comidas:['comida','cena'],menu2:1})});
ONTAB.menu=()=>{if(M.week!==thisWeek()||matchMedia('(min-width:1100px)').matches)return;const d=$('#menuv .day.today');if(d&&d.previousElementSibling)requestAnimationFrame(()=>window.scrollTo({top:d.getBoundingClientRect().top+scrollY-12}))};
function renderMenu(){const w=M.week,cur=thisWeek(),t=today(),cs=comidasOn();const el=$('#menuv');
  const items=weekItems(w);const prevHas=weekItems(ymd(addDays(parseD(w),-7))).length>0;
  el.innerHTML=`<div class="mhead"><button type="button" class="x" data-wk="-1" aria-label="Semana anterior">${ic('left')}</button>
    <div class="mt"><h2>${esc(weekTitle(w))}</h2><p>${esc(weekRange(w))}</p></div>
    <button type="button" class="x" data-wk="1" aria-label="Semana siguiente">${ic('right')}</button></div>
    <div class="trow mtools">${w!==cur?`<button type="button" class="btn sm" data-wk="0">Ir a esta semana</button>`:''}
      <button type="button" class="btn sm pri" id="mshop">${ic('cart')}Lista de la compra</button>
      <button type="button" class="btn sm" id="mmore">${ic('more')}Más</button></div>
    ${items.length?'':`<p class="note mhint">Toca <b>+</b> en cualquier comida para añadir una receta de tu recetario o algo como «sobras» o «cena fuera».${prevHas?` <button type="button" class="link" id="mrep">Repetir la semana pasada</button>`:''}</p>`}
    <div class="week">${weekDays(w).map(d=>{const f=ymd(d);return `<section class="day${f===t?' today':''}${f<t?' past':''}" aria-label="${esc(capi(dayName(d)))} ${d.getDate()}">
      <h3>${esc(capi(dayName(d)))} <span>${d.getDate()}</span>${f===t?'<i>Hoy</i>':''}</h3>
      ${f<t&&!cs.some(([c])=>slotItems(f,c).length)?'<p class="hint">Nada planificado.</p>':''}
      ${cs.map(([c,cn])=>{const its=slotItems(f,c);if(f<t&&!its.length)return '';return `<div class="slot"><span class="sl">${cn}</span><div class="si">${its.map(e=>{const r=recOf(e),done=r&&(r.hechas||[]).includes(f);
        return `<button type="button" class="mi${e.rid?'':' txt'}${done?' done':''}" data-e="${esc(e.id)}">${e.rid?thumb(r):''}<span><b>${esc(entryTitle(e))}</b>${e.rid?`<small>${plural(e.raciones||aj().comensales,'ración','raciones')}</small>`:''}</span></button>`}).join('')}
        <button type="button" class="sadd" data-add="${f}|${c}" aria-label="Añadir a ${cn.toLowerCase()} del ${esc(dayName(d))} ${d.getDate()}">${ic('plus')}${its.length?'':'<span>Añadir</span>'}</button></div></div>`}).join('')}
    </section>`}).join('')}</div>`}
$('#menuv').addEventListener('click',e=>{
  const wk=e.target.closest('[data-wk]');if(wk){const d=+wk.dataset.wk;M.week=d?ymd(addDays(parseD(M.week),7*d)):thisWeek();render();return}
  const a=e.target.closest('[data-add]');if(a){const [f,c]=a.dataset.add.split('|');planSheet({fecha:f,comida:c});return}
  const m=e.target.closest('[data-e]');if(m){entrySheet(m.dataset.e);return}
  if(e.target.closest('#mshop')){shopSheet();return}
  if(e.target.closest('#mmore')){menuMore();return}
  if(e.target.closest('#mrep'))repeatWeek()});

/* ---------- añadir platos ---------- */
function stepperHTML(id,v){return `<div class="stepper"><button type="button" data-st="-1" aria-label="Menos">−</button><output id="${id}">${plural(v,'ración','raciones')}</output><button type="button" data-st="1" aria-label="Más">+</button></div>`}
function bindStepper(root,id,get,set){const out=root.querySelector('#'+id);const st=out.parentElement;
  st.addEventListener('click',e=>{const b=e.target.closest('[data-st]');if(!b)return;const v=Math.max(1,Math.min(60,get()+(+b.dataset.st)));set(v);out.textContent=plural(v,'ración','raciones')})}
const forComida=(r,c)=>{const cat=r.categoria||'';const light=['Desayunos y meriendas','Postres y dulces','Bebidas','Panes y masas'];return (c==='desayuno'||c==='merienda')?light.includes(cat):!['Desayunos y meriendas','Bebidas'].includes(cat)};
function surprise(c,excl){const w=weekItems(M.week).map(e=>e.rid);const now=Date.now();
  let pool=S.list.filter(r=>!excl.has(r.id)&&!w.includes(r.id)&&(r.ingredientes||[]).length);const fit=pool.filter(r=>forComida(r,c));if(fit.length)pool=fit;if(!pool.length)return null;
  const wt=r=>{const l=parseD(lastMade(r));const days=l?(now-l)/864e5:120;return Math.min(days,120)/30+1+(r.valoracion||0)*.6+(r.favorita?1:0)+(r.estado==='probar'?.8:0)};
  const tot=pool.reduce((s,r)=>s+wt(r),0);let x=Math.random()*tot;for(const r of pool){x-=wt(r);if(x<=0)return r}return pool[pool.length-1]}
function addEntry(o){const n=slotItems(o.fecha,o.comida).length;putIn('menu',{...o,orden:n});commit()}
function planSheet(opt){
  if(opt.rid)return planRecipe(opt.rid);
  const {fecha,comida}=opt;let rac=aj().comensales;const seen=new Set();
  openSheet(head(`${CNAME[comida]} · ${dayLabel(fecha)}`)+`
    <div class="sec" style="margin-top:0"><span class="lbl">¿Para cuántos?</span>${stepperHTML('prac',rac)}</div>
    <div class="box" id="psur"><div class="trow"><button type="button" class="btn" id="psurb">${ic('dice')}Sorpréndeme</button><span class="hint">Te propongo una receta que hace tiempo que no cocinas.</span></div></div>
    <form id="ptf" class="cadd" style="margin-top:14px"><label class="vh" for="ptxt">Escribir algo</label><input id="ptxt" maxlength="80" placeholder="O escribe algo: sobras, pizza, cena fuera…" autocomplete="off"><button type="submit" class="btn pri" aria-label="Añadir texto">${ic('plus')}</button></form>
    <label class="search" style="margin-top:6px"><span class="vh">Buscar en el recetario</span>${ic('search')}<input type="search" id="pq" placeholder="Buscar en tu recetario" autocomplete="off"></label>
    <ul class="plist" id="plist"></ul>`,sh=>{
    bindStepper(sh,'prac',()=>rac,v=>rac=v);
    const pick=r=>{addEntry({fecha,comida,rid:r.id,raciones:rac});closeSheet(true);toast(`${r.titulo} · ${CNAME[comida].toLowerCase()} de ${dayLabel(fecha)}`)};
    const list=()=>{const q=norm(sh.querySelector('#pq').value);let L=S.list.filter(r=>!q||norm(r.titulo+' '+(r.ingredientes||[]).join(' ')+' '+(r.etiquetas||[]).join(' ')).includes(q));
      L.sort((a,b)=>(forComida(b,comida)-forComida(a,comida))||(b.favorita-a.favorita)||coll.compare(a.titulo||'',b.titulo||''));
      sh.querySelector('#plist').innerHTML=L.length?L.slice(0,80).map(r=>`<li><button type="button" class="pr" data-r="${esc(r.id)}">${thumb(r)}<span><b>${esc(r.titulo)}</b><small>${[totalMin(r)?fmtMin(totalMin(r)):'',r.categoria||'',lastMade(r)?'última vez: '+fmtD(lastMade(r)):''].filter(Boolean).map(esc).join(' · ')}</small></span></button></li>`).join(''):
        `<li class="hint" style="padding:10px 2px">${S.list.length?'No hay recetas con esa búsqueda.':'Tu recetario está vacío. Escribe arriba lo que vas a comer, o añade recetas desde la pestaña Recetas.'}</li>`};
    list();sh.querySelector('#pq').addEventListener('input',list);
    sh.querySelector('#plist').addEventListener('click',e=>{const b=e.target.closest('[data-r]');if(b)pick(store.recipes[b.dataset.r])});
    sh.querySelector('#ptf').addEventListener('submit',e=>{e.preventDefault();const t=sh.querySelector('#ptxt').value.trim();if(!t){sh.querySelector('#ptxt').focus();return}addEntry({fecha,comida,texto:t});closeSheet(true)});
    const sur=()=>{const r=surprise(comida,seen);const box=sh.querySelector('#psur');if(!r){box.innerHTML=`<p class="hint">${S.list.length?'No quedan más recetas que proponerte.':'Cuando tengas recetas en el recetario, te propondré alguna.'}</p>`;return}seen.add(r.id);
      box.innerHTML=`<div class="pr sel">${thumb(r)}<span><b>${esc(r.titulo)}</b><small>${esc([totalMin(r)?fmtMin(totalMin(r)):'',lastMade(r)?'última vez: '+fmtD(lastMade(r)):'aún no la has cocinado'].filter(Boolean).join(' · '))}</small></span></div>
        <div class="trow"><button type="button" class="btn pri" id="psok">${ic('check')}Añadir</button><button type="button" class="btn" id="psother">${ic('dice')}Otra</button></div>`;
      box.querySelector('#psok').onclick=()=>pick(r);box.querySelector('#psother').onclick=sur};
    sh.querySelector('#psurb').addEventListener('click',sur)})}
function dayChips(sel,days){return `<div class="daychips" role="radiogroup">${days.map(f=>`<label class="opt"><input type="radio" name="pday" value="${f}" ${f===sel?'checked':''}><span>${esc(capi(dayLabel(f,true)))}</span></label>`).join('')}</div>`}
function comidaOpts(sel){return `<div class="opts">${comidasOn().map(([k,l])=>`<label class="opt"><input type="radio" name="pcom" value="${k}" ${k===sel?'checked':''}><span>${l}</span></label>`).join('')}</div>`}
function defaultComida(){const h=new Date().getHours(),on=aj().comidas;const pref=h<11?'desayuno':h<16?'comida':h<19?'merienda':'cena';const order=['comida','cena','desayuno','merienda'];return on.includes(pref)?pref:order.find(c=>on.includes(c))||'comida'}
function planRecipe(rid){const r=store.recipes[rid];if(!r)return;let rac=aj().comensales;
  const days=[...Array(14)].map((_,i)=>ymd(addDays(new Date(),i)));
  openSheet(head('Añadir al menú')+`<p class="desc" style="margin-top:-4px"><b>${esc(r.titulo)}</b></p>
    <div class="f"><span class="lbl">Día</span>${dayChips(days[0],days)}</div>
    <div class="f" style="margin-top:16px"><span class="lbl">Comida</span>${comidaOpts(defaultComida())}</div>
    <div class="sec"><span class="lbl">¿Para cuántos?</span>${stepperHTML('prac2',rac)}</div>
    <div class="sh-foot"><span class="sp"></span><button type="button" class="btn" data-close>Cancelar</button><button type="button" class="btn pri" id="pok">${ic('check')}Añadir</button></div>`,sh=>{
    bindStepper(sh,'prac2',()=>rac,v=>rac=v);
    sh.querySelector('#pok').addEventListener('click',()=>{const f=sh.querySelector('[name=pday]:checked').value,c=sh.querySelector('[name=pcom]:checked')?.value||'comida';
      addEntry({fecha:f,comida:c,rid,raciones:rac});closeSheet(true);
      toast(`Añadida a la ${CNAME[c].toLowerCase()} de ${dayLabel(f)}`,{label:'Ver menú',fn:()=>{M.week=ymd(monday(parseD(f)));goTab('menu')}})})})}

/* ---------- plato ya planificado ---------- */
function entrySheet(id){const e=store.menu[id];if(!e||e.deleted)return;const r=recOf(e);let rac=e.raciones||aj().comensales;
  const days=weekDays(ymd(monday(parseD(e.fecha)))).map(ymd);const nextW=weekDays(ymd(addDays(monday(parseD(e.fecha)),7))).map(ymd);
  const done=r&&(r.hechas||[]).includes(e.fecha);
  openSheet(head(entryTitle(e))+`<p class="desc" style="margin-top:-4px">${esc(capi(CNAME[e.comida]))} · ${esc(dayLabel(e.fecha))}</p>
    ${r?`${photoSrc(r)?photo(r,'hero'):''}<div class="sec" style="margin-top:0"><span class="lbl">¿Para cuántos?</span>${stepperHTML('erac',rac)}</div>
      <div class="cta">${(r.pasos||[]).length?`<button type="button" class="btn pri big" id="ecook">${ic('chef')}Empezar a cocinar</button>`:''}
      <div class="trow" style="margin-top:10px"><button type="button" class="btn" id="eview">Ver la receta</button><button type="button" class="btn ${done?'':'ok'}" id="emade" ${done?'disabled':''}>${ic('check')}${done?'Cocinada':'La he cocinado'}</button></div></div>`
    :`<label class="f"><span>Texto</span><input id="etxt" maxlength="80" value="${esc(e.texto||'')}"></label>`}
    <details class="move"><summary>Mover a otro día</summary><div class="f" style="margin-top:10px"><span class="lbl">Día</span>${dayChips(e.fecha,[...days,...nextW])}</div>
      <div class="f" style="margin-top:12px"><span class="lbl">Comida</span>${comidaOpts(e.comida)}</div><button type="button" class="btn" id="emove" style="margin-top:12px">Mover</button></details>
    <div class="sh-foot" id="efoot"><button type="button" class="btn" id="edel">${ic('trash')}Quitar del menú</button><span class="sp"></span><button type="button" class="btn pri" data-close>Hecho</button></div>`,sh=>{
    if(r)bindStepper(sh,'erac',()=>rac,v=>{rac=v;store.menu[id]={...store.menu[id],raciones:v,actualizado:Date.now()};commit()});
    sh.querySelector('#ecook')?.addEventListener('click',()=>Cook.open(r.id,facOf(store.menu[id])));
    sh.querySelector('#eview')?.addEventListener('click',()=>openDetail(r.id,facOf(store.menu[id])));
    sh.querySelector('#emade')?.addEventListener('click',()=>{const h=(r.hechas||[]).filter(d=>d!==e.fecha);h.push(e.fecha);patchRec(r.id,{hechas:h,estado:''});entrySheet(id)});
    sh.querySelector('#etxt')?.addEventListener('change',ev=>{const t=ev.target.value.trim();if(t){store.menu[id]={...store.menu[id],texto:t,actualizado:Date.now()};commit()}});
    sh.querySelector('#emove').addEventListener('click',()=>{const f=sh.querySelector('[name=pday]:checked').value,c=sh.querySelector('[name=pcom]:checked')?.value||e.comida;
      store.menu[id]={...store.menu[id],fecha:f,comida:c,orden:slotItems(f,c).length,actualizado:Date.now()};commit();closeSheet(true);toast(`Movido a la ${CNAME[c].toLowerCase()} de ${dayLabel(f)}`)});
    sh.querySelector('#edel').addEventListener('click',()=>{const old={...store.menu[id]};delIn('menu',id);commit();closeSheet(true);toast('Quitado del menú',{label:'Deshacer',fn:()=>{putIn('menu',old);commit()}})})})}

/* ---------- más opciones ---------- */
function repeatWeek(){const w=M.week,prev=ymd(addDays(parseD(w),-7));const src=weekItems(prev);if(!src.length){toast('La semana pasada no tenía nada planificado.');return}
  let n=0;for(const e of src){const f=ymd(addDays(parseD(e.fecha),7));if(slotItems(f,e.comida).some(x=>x.rid===e.rid&&x.texto===e.texto))continue;putIn('menu',{fecha:f,comida:e.comida,rid:e.rid||null,texto:e.texto||'',raciones:e.raciones,orden:e.orden||0});n++}
  commit();closeSheet(true);toast(n?`He copiado ${plural(n,'plato','platos')} de la semana pasada`:'Esta semana ya tenía esos platos')}
function menuMore(){const A=aj();
  openSheet(head('Opciones del menú')+`<div class="more">
    <section><h3>Repetir la semana pasada</h3><p>Copia en esta semana los platos de la semana anterior, en los mismos días y comidas.</p><button type="button" class="btn" id="mmrep">${ic('copy')}Repetir la semana pasada</button></section>
    <section><h3>Comidas que planificas</h3><p>Elige qué comidas aparecen en cada día.</p><div class="opts">${COMIDAS.map(([k,l])=>`<label class="opt"><input type="checkbox" value="${k}" ${A.comidas.includes(k)?'checked':''} data-cm><span>${l}</span></label>`).join('')}</div></section>
    <section><h3>¿Para cuántos cocinas normalmente?</h3><p>Es la cantidad que se pone al añadir un plato al menú. Luego puedes cambiarla en cada uno.</p>${stepperHTML('mcom',A.comensales)}</section>
    <section><h3>Vaciar esta semana</h3><p>Quita todos los platos de la semana que estás viendo.</p><button type="button" class="btn" id="mmclr">${ic('trash')}Vaciar la semana</button></section></div>`,sh=>{
    sh.querySelector('#mmrep').addEventListener('click',repeatWeek);
    sh.querySelectorAll('[data-cm]').forEach(c=>c.addEventListener('change',()=>{const v=[...sh.querySelectorAll('[data-cm]:checked')].map(x=>x.value);if(!v.length){c.checked=true;toast('Deja al menos una comida.');return}setAj({comidas:COMIDAS.map(x=>x[0]).filter(k=>v.includes(k))})}));
    bindStepper(sh,'mcom',()=>aj().comensales,v=>setAj({comensales:v}));
    sh.querySelector('#mmclr').addEventListener('click',e=>{const b=e.currentTarget;if(b.dataset.sure){const its=weekItems(M.week);its.forEach(x=>delIn('menu',x.id));commit();closeSheet(true);toast(`Semana vaciada (${plural(its.length,'plato','platos')})`);return}
      b.dataset.sure='1';b.classList.add('warn');b.textContent='Pulsa otra vez para vaciarla'})})}

/* ---------- de menú a lista de la compra ---------- */
function shopSheet(){const w=M.week,cur=thisWeek(),t=today();let from=w===cur?t:'';
  const build=()=>weekItems(w,from).filter(e=>recOf(e));
  const html=()=>{const es=build();const by=new Map();for(const e of es){const r=recOf(e);by.set(r.id,(by.get(r.id)||0)+1)}
    return es.length?`<p class="hint" style="font-size:15px;margin-bottom:8px">Sumaré los ingredientes de ${plural(by.size,'receta','recetas')} (${plural(es.length,'plato','platos')}), con las cantidades ajustadas a las raciones de cada uno:</p>
      <ul class="pills">${[...by].map(([id,n])=>`<li>${esc(store.recipes[id].titulo)}${n>1?` ×${n}`:''}</li>`).join('')}</ul>
      <p class="hint">Lo que escribiste a mano (sobras, cena fuera…) no lleva ingredientes. Si vuelves a generar la lista de esta semana, se sustituye lo que aún no hayas comprado.</p>`
      :`<p class="note">No hay recetas planificadas ${from?'desde hoy hasta el domingo':'esa semana'}. Añade platos al menú y vuelve aquí.</p>`};
  openSheet(head('Lista de la compra')+`${w===cur?`<div class="opts" style="margin-bottom:14px"><label class="opt"><input type="radio" name="sfrom" value="hoy" checked><span>Desde hoy</span></label><label class="opt"><input type="radio" name="sfrom" value="todo"><span>Toda la semana</span></label></div>`:''}
    <div id="sprev">${html()}</div>
    <div class="sh-foot"><span class="sp"></span><button type="button" class="btn" data-close>Cancelar</button><button type="button" class="btn pri" id="sgo">${ic('cart')}Añadir a la lista</button></div>`,sh=>{
    sh.querySelectorAll('[name=sfrom]').forEach(r=>r.addEventListener('change',()=>{from=r.value==='hoy'?t:'';sh.querySelector('#sprev').innerHTML=html()}));
    sh.querySelector('#sgo').addEventListener('click',()=>{const es=build();if(!es.length){toast('No hay recetas que sumar.');return}const n=Compra.fromMenu(es,w);closeSheet(true);
      toast(`${plural(n,'cosa añadida','cosas añadidas')} a la lista de la compra`,{label:'Ver lista',fn:()=>goTab('compra')})})})}
