/* Ñam Ñam · lista de la compra
   Cada cosa es una entrada de store.compra: {id, texto, cant, key, seccion, tienda, hecho, origen ('menu'|'manual'|'basico'), recetas, semana}.
   Los básicos fijos viven en store.basicos. Las tiendas y qué sección va a cada tienda, en los ajustes. */
'use strict';
function goTab(t){if(location.hash==='#'+t)setTab(t);else location.hash='#'+t}
const capf=s=>{s=String(s||'').trim();return s?s[0].toUpperCase()+s.slice(1):s};

/* ---------- secciones del súper ---------- */
const W=a=>new RegExp('\\b(?:'+a.join('|')+')\\b');
const SECS=[
 ['Frutas y verduras',W(['tomate','tomate cherry','cebolla','cebolleta','chalota','ajo','ajete','puerro','patata','boniato','zanahoria','pimiento','calabacin','berenjena','calabaza','pepino','lechuga','escarola','endivia','rucula','canonigo','espinaca','acelga','col','repollo','lombarda','coliflor','brocoli','romanesco','alcachofa','esparrago','judia verde','guisante','haba','champinon','seta','boletus','apio','nabo','remolacha','rabano','maiz','mazorca','jengibre','perejil','cilantro','albahaca','hierbabuena','menta','eneldo','cebollino','limon','lima','naranja','mandarina','pomelo','manzana','pera','platano','fresa','freson','frambuesa','arandano','mora','uva','melon','sandia','kiwi','mango','pina','papaya','aguacate','melocoton','nectarina','albaricoque','ciruela','cereza','higo','granada','caqui','chirimoya','fruta','verdura','hortaliza','guindilla','chile','grelo','borraja','cardo','kale','brote','germinado'])],
 ['Carne y charcutería',W(['carne','pollo','pechuga','muslo','contramuslo','alita','ternera','vaca','buey','cerdo','cordero','cabrito','conejo','pavo','pato','codorniz','solomillo','lomo','costilla','chuleta','chuleton','entrecot','filete','carne picada','hamburguesa','salchicha','chorizo','morcilla','panceta','bacon','beicon','jamon','lacon','chistorra','secreto','presa','pluma','carrillera','rabo','higado','codillo','albondiga','longaniza','butifarra','sobrasada','fuet','salchichon','fiambre','mortadela','tocino','hueso','morro','oreja','careta','magro','pancetita','foie'])],
 ['Pescado y marisco',W(['pescado','merluza','pescadilla','bacalao','salmon','atun','bonito','dorada','lubina','sardina','boqueron','anchoa','rape','gallo','lenguado','rodaballo','caballa','trucha','pez espada','emperador','gamba','langostino','cigala','carabinero','mejillon','almeja','berberecho','navaja','vieira','ostra','calamar','chipiron','sepia','pulpo','surimi','gula','marisco','pota','cazon','corvina','besugo','mero'])],
 ['Lácteos y huevos',W(['huevo','yema','clara','leche','nata','mantequilla','margarina','queso','yogur','requeson','mascarpone','mozzarella','parmesano','burrata','ricotta','kefir','cuajada','crema fresca','hojaldre','masa quebrada','masa brisa','masa de pizza','tofu','natilla','flan','postre lacteo'])],
 ['Panadería',W(['pan','baguette','chapata','hogaza','pan de molde','pan de hamburguesa','pan de pita','pico','colin','croissant','bollo','brioche','panecillo','mollete','bolleria'])],
 ['Despensa',W(['arroz','pasta','espagueti','spaghetti','macarron','fideo','tallarin','lasana','canelon','harina','maicena','azucar','panela','levadura','bicarbonato','lenteja','garbanzo','alubia','judion','frijol','quinoa','cuscus','avena','cereal','galleta','chocolate','cacao','cafe','te','infusion','miel','mermelada','fruto seco','almendra','nuez','avellana','pinon','pistacho','cacahuete','anacardo','pasa','datil','conserva','lata','aceituna','alcaparra','pepinillo','tortilla de trigo','nacho','gelatina','coco rallado','sirope','crema de cacahuete','legumbre','tostada','biscote','palomita'])],
 ['Especias y condimentos',W(['sal','sal gorda','pimienta','pimenton','comino','oregano','tomillo','romero','laurel','canela','nuez moscada','clavo','curry','curcuma','azafran','colorante','cayena','hierbas provenzales','especia','vinagre','aceite','salsa de soja','soja','mostaza','ketchup','mayonesa','tabasco','salsa perrin','perrin','worcestershire','vainilla','esencia','sesamo','ajo en polvo','cebolla en polvo','guindilla seca','pimienta negra','eneldo seco','perejil seco','ras el hanout','garam masala','tahini','miso'])],
 ['Congelados',W(['congelado','helado','hielo'])],
 ['Bebidas',W(['vino','cerveza','agua mineral','zumo','refresco','cava','sidra','brandy','conac','ron','ginebra','licor','whisky','vermut','champan','tonica','gaseosa','bebida vegetal','kombucha'])],
 ['Droguería y limpieza',W(['detergente','lavavajillas','suavizante','lejia','friegasuelos','limpiacristales','papel de cocina','servilleta','bolsa de basura','estropajo','bayeta','film','papel de aluminio','papel de horno','papel vegetal','pila','bombilla','limpiador','quitagrasas','ambientador','fregona','guante'])],
 ['Higiene',W(['champu','gel','jabon','pasta de dientes','dentifrico','cepillo de dientes','desodorante','compresa','tampon','panal','papel higienico','panuelo','crema','maquinilla','colonia','colutorio','hilo dental','toallita','algodon','tirita'])],
 ['Otros',null]];
const SECN=SECS.map(s=>s[0]);
function guessSec(key){const k=' '+key+' ';
  if(/congelad/.test(k))return 'Congelados';
  if(/\b(lata|conserva|en conserva|bote|triturado|tomate frito|concentrado|piquillo|en almibar|leche de coco|leche condensada|leche evaporada|pan rallado|caldo|pastilla de caldo)\b/.test(k))return 'Despensa';
  if(/\ben polvo\b|\bmolid[oa]\b/.test(k))return 'Especias y condimentos';
  for(const n of ['Especias y condimentos','Bebidas','Droguería y limpieza','Higiene','Pescado y marisco','Carne y charcutería','Lácteos y huevos','Panadería','Despensa','Frutas y verduras']){const re=SECS.find(s=>s[0]===n)[1];if(re.test(k))return n}
  return 'Otros'}
const tiendas=()=>{const t=aj().tiendas;return t&&t.length?t:['Supermercado']};
const tiendaDe=sec=>{const m=aj().secTienda||{},t=tiendas();return t.includes(m[sec])?m[sec]:t[0]};

/* ---------- ingredientes: cantidad, unidad y nombre ---------- */
const UNITS=[[/^(kg|kgs|kilos?|kilogramos?)\b\.?/i,'g',1000],[/^(g|gr|grs|gramos?)\b\.?/i,'g',1],[/^(mg)\b/i,'g',.001],[/^(l|lt|lts|litros?)\b\.?/i,'ml',1000],[/^(dl)\b/i,'ml',100],[/^(cl)\b/i,'ml',10],[/^(ml|mililitros?)\b\.?/i,'ml',1],
  [/^(cucharaditas?|cdtas?|cdta\.?|cucharadas? pequeñas?)(?=\s|$|\.)/i,'cdta',1],[/^(cucharadas?|cdas?|cda\.?)(?=\s|$|\.)/i,'cda',1],[/^(tazas?)\b/i,'taza',1],[/^(vasos?)\b/i,'vaso',1],[/^(pizcas?)\b/i,'pizca',1],[/^(dientes?)\b/i,'diente',1],
  [/^(latas?)\b/i,'lata',1],[/^(sobres?)\b/i,'sobre',1],[/^(paquetes?)\b/i,'paquete',1],[/^(botes?)\b/i,'bote',1],[/^(tarros?)\b/i,'tarro',1],[/^(ramas?|ramitas?)\b/i,'rama',1],[/^(hojas?)\b/i,'hoja',1],[/^(manojos?)\b/i,'manojo',1],
  [/^(puñados?)(?=\s|$)/i,'puñado',1],[/^(trozos?)\b/i,'trozo',1],[/^(lonchas?|lonchitas?)\b/i,'loncha',1],[/^(rodajas?)\b/i,'rodaja',1],[/^(rebanadas?)\b/i,'rebanada',1],[/^(cabezas?)\b/i,'cabeza',1],[/^(bandejas?)\b/i,'bandeja',1],
  [/^(bolsas?)\b/i,'bolsa',1],[/^(barras?)\b/i,'barra',1],[/^(chorritos?|chorros?)\b/i,'chorrito',1],[/^(unidad(?:es)?|uds?\.?|piezas?)(?=\s|$|\.)/i,'',1]];
const ULAB={g:['g','g'],ml:['ml','ml'],cda:['cucharada','cucharadas'],cdta:['cucharadita','cucharaditas'],taza:['taza','tazas'],vaso:['vaso','vasos'],pizca:['pizca','pizcas'],diente:['diente','dientes'],lata:['lata','latas'],sobre:['sobre','sobres'],paquete:['paquete','paquetes'],bote:['bote','botes'],tarro:['tarro','tarros'],rama:['rama','ramas'],hoja:['hoja','hojas'],manojo:['manojo','manojos'],'puñado':['puñado','puñados'],trozo:['trozo','trozos'],loncha:['loncha','lonchas'],rodaja:['rodaja','rodajas'],rebanada:['rebanada','rebanadas'],cabeza:['cabeza','cabezas'],bandeja:['bandeja','bandejas'],bolsa:['bolsa','bolsas'],barra:['barra','barras'],chorrito:['chorrito','chorritos']};
const WHOLE=new Set(['','diente','lata','sobre','paquete','bote','tarro','cabeza','bandeja','bolsa','barra','manojo']);
const sing=w=>w.length>4&&/[rlndj]es$/.test(w)?w.slice(0,-2):w.length>4&&/ces$/.test(w)?w.slice(0,-3)+'z':w.length>3&&/[aeiou]s$/.test(w)?w.slice(0,-1):w;
const keyOf=name=>norm(name).replace(/[^a-z0-9 ]/g,' ').replace(/\s+/g,' ').trim().split(' ').map(sing).join(' ');
function parseIng(line){let s=one(line).replace(/^[-•*·–]\s*/,'');let q=null;const m=QRE.exec(s);
  if(m){const a=parseNum(m[2]),b=m[4]!=null?parseNum(m[4]):null;if(isFinite(a)){q=b!=null&&isFinite(b)?Math.max(a,b):a;s=s.slice(m[0].length).trim()}}
  let u='',k=1;if(q!=null){for(const [re,uu,kk] of UNITS){const mm=re.exec(s);if(mm){u=uu;k=kk;s=s.slice(mm[0].length).trim();break}}}
  s=s.replace(/^de\s+/i,'').replace(/^(?:la|el|los|las|un|una)\s+/i,'');
  let name=s.replace(/\s*\([^)]*\)/g,'').split(/,|;|\s+-\s+|:/)[0].replace(/\s+(?:para (?:la|el|los|las|decorar|servir|freir|freír)|al gusto|a gusto|opcional|cantidad suficiente)\b.*$/i,'').replace(/\s+(?:picad[oa]s?|troceado|en dados|en rodajas|rallad[oa]s?|cortad[oa]s?|pelad[oa]s?|maduros?|grandes?|medianos?|pequeños?)$/i,'').trim();
  if(!name)name=s.trim();return {q:q!=null?q*k:null,u,name,key:keyOf(name)}}
function fmtQ(q,u){if(q==null)return '';if(WHOLE.has(u))q=Math.ceil(q-1e-9);
  const dec=x=>String(Math.round(x*100)/100).replace('.',',');
  if(u==='g')return q>=1000?`${dec(q/1000)} kg`:`${Math.round(q>=100?Math.round(q/5)*5:q)} g`;
  if(u==='ml')return q>=1000?`${dec(q/1000)} l`:`${Math.round(q)} ml`;
  const n=fmtNum(q);if(!u)return n;const l=ULAB[u]||[u,u];return `${n} ${q>1?l[1]:l[0]}`}
const SKIP=/^agua(?! mineral)\b|^agua$|^hielo$/;
const PACKED=new Set(['lata','bote','tarro']);
const secFor=(key,u)=>{const s=guessSec(key);return PACKED.has(u)&&['Frutas y verduras','Pescado y marisco','Carne y charcutería'].includes(s)?'Despensa':s};

/* ---------- operaciones ---------- */
const Compra={
  fromMenu(entries,semana){for(const it of live('compra'))if(it.origen==='menu'&&it.semana===semana&&!it.hecho)delIn('compra',it.id);
    const acc=new Map();
    for(const e of entries){const r=recOf(e);if(!r)continue;const f=facOf(e);
      for(const line of r.ingredientes||[]){if(isHd(line))continue;const p=parseIng(line);if(!p.key||SKIP.test(p.key))continue;
        const o=acc.get(p.key)||{name:p.name,qs:{},recetas:new Set(),u:p.u};if(p.q!=null)o.qs[p.u]=(o.qs[p.u]||0)+p.q*f;o.recetas.add(r.titulo||'');acc.set(p.key,o)}}
    let n=0;for(const [key,o] of acc){const sec=secFor(key,o.u);const tengo=typeof pantryMatch==='function'?pantryMatch(key)[0]:null;
      putIn('compra',{texto:capf(o.name),cant:Object.entries(o.qs).map(([u,q])=>fmtQ(q,u)).join(' + '),key,seccion:sec,tienda:tiendaDe(sec),hecho:false,origen:'menu',recetas:[...o.recetas].filter(Boolean),semana,creado:Date.now(),tengo:tengo?(tengo.cant?`${tengo.texto} (${tengo.cant})`:tengo.texto):''});n++}
    commit();return n},
  addText(t,origen='manual'){const p=parseIng(t);if(!p.key)return null;const dup=live('compra').find(x=>!x.hecho&&x.key===p.key);if(dup)return {dup};
    const sec=secFor(p.key,p.u);return putIn('compra',{texto:capf(p.name),cant:fmtQ(p.q,p.u),key:p.key,seccion:sec,tienda:tiendaDe(sec),hecho:false,origen,recetas:[],creado:Date.now()})},
  pending(){return live('compra').filter(x=>!x.hecho)},
  shareText(){const P=this.pending();const out=['🛒 Lista de la compra'];const ts=[...new Set(P.map(x=>x.tienda||tiendas()[0]))];
    for(const t of orderTiendas(ts)){if(ts.length>1)out.push('',t.toUpperCase());for(const sec of SECN){const its=P.filter(x=>(x.tienda||tiendas()[0])===t&&(x.seccion||'Otros')===sec);if(!its.length)continue;
      out.push(ts.length>1?`· ${sec}`:`\n${sec}`);for(const x of its)out.push(`- ${x.texto}${x.cant?` (${x.cant})`:''}`)}}
    return out.join('\n').replace(/\n{3,}/g,'\n\n')}};
function orderTiendas(ts){const base=tiendas();return [...base.filter(t=>ts.includes(t)),...ts.filter(t=>!base.includes(t)).sort(coll.compare)]}

/* ---------- vista ---------- */
const C={tienda:''};
TOPS.compra=()=>{const p=Compra.pending().length,h=live('compra').length-p;$('#stats').textContent=p||h?[p?plural(p,'cosa por comprar','cosas por comprar'):'Todo comprado',h?`${h} en el carro`:''].filter(Boolean).join(' · '):'La lista de la compra está vacía'};
VIEWS.compra=renderCompra;
FABS.compra={label:'Añadir a la lista',fn:()=>{window.scrollTo({top:0,behavior:'smooth'});setTimeout(()=>$('#caddi')?.focus(),250)}};
function itemHTML(x){const sub=x.origen==='menu'&&x.recetas?.length?'Para '+x.recetas.slice(0,3).join(', ')+(x.recetas.length>3?'…':''):x.origen==='basico'?'Básico':'';
  return `<li class="ci${x.hecho?' hecho':''}"><label><input type="checkbox" class="cbx" data-c="${esc(x.id)}" ${x.hecho?'checked':''}><span><b>${esc(x.texto)}</b>${x.cant?` <em>${esc(x.cant)}</em>`:''}${sub?`<small>${esc(sub)}</small>`:''}${x.tengo&&!x.hecho?`<small class="tengo">En la despensa: ${esc(x.tengo)}</small>`:''}</span></label><button type="button" class="cedit" data-ce="${esc(x.id)}" aria-label="Editar ${esc(x.texto)}">${ic('more')}</button></li>`}
function renderCompra(){const el=$('#comprav');const all=live('compra'),P=all.filter(x=>!x.hecho),H=all.filter(x=>x.hecho).sort((a,b)=>(b.hechoEn||0)-(a.hechoEn||0));
  const ts=orderTiendas([...new Set(P.map(x=>x.tienda||tiendas()[0]))]);if(C.tienda&&!ts.includes(C.tienda))C.tienda='';
  const showT=C.tienda?[C.tienda]:ts;
  let list='';for(const t of showT){const its=P.filter(x=>(x.tienda||tiendas()[0])===t);if(!its.length)continue;
    if(ts.length>1&&!C.tienda)list+=`<h3 class="tienda">${esc(t)} <span>${its.length}</span></h3>`;
    for(const sec of SECN){const s=its.filter(x=>(x.seccion||'Otros')===sec).sort((a,b)=>coll.compare(a.texto,b.texto));if(s.length)list+=`<h4>${esc(sec)}</h4><ul class="citems">${s.map(itemHTML).join('')}</ul>`}}
  el.innerHTML=`<form class="cadd" id="cadd"><label class="vh" for="caddi">Añadir a la lista</label><input id="caddi" placeholder="Añadir: 2 litros de leche, pan…" autocomplete="off" enterkeyhint="done"><button type="submit" class="btn pri" aria-label="Añadir">${ic('plus')}</button></form>
    <div class="trow ctools"><button type="button" class="btn sm" id="cbas">${ic('list')}Básicos</button><button type="button" class="btn sm" id="cshare" ${P.length?'':'disabled'}>${ic('share')}Compartir</button><button type="button" class="btn sm" id="cmore">${ic('more')}Más</button></div>
    ${ts.length>1?`<div class="chips" role="group" aria-label="Tienda" style="margin-top:10px"><button type="button" class="chip" data-t="" aria-pressed="${!C.tienda}">Todas</button>${ts.map(t=>`<button type="button" class="chip" data-t="${esc(t)}" aria-pressed="${C.tienda===t}">${ic('store')}${esc(t)}</button>`).join('')}</div>`:''}
    <div class="cl">${P.length?list:`<div class="empty">${ic('cart').replace('class="ic"','class="ic big"')}<h2>${H.length?'¡Todo comprado!':'La lista está vacía'}</h2><p>Escribe arriba lo que necesites, añade tus básicos o genera la lista desde el menú de la semana.</p><div class="trow"><button type="button" class="btn pri" id="cgomenu">${ic('cal')}Desde el menú</button><button type="button" class="btn" id="cbas2">${ic('list')}Básicos</button></div></div>`}</div>
    ${H.length?`<details class="carro" ${P.length?'':'open'}><summary>En el carro <span>${H.length}</span></summary><ul class="citems">${H.map(itemHTML).join('')}</ul><div class="trow" style="margin-top:12px"><button type="button" class="btn sm pri" id="cpantry">${ic('jar')}Guardar en la despensa</button><button type="button" class="btn sm" id="cclear">${ic('trash')}Quitar lo comprado</button></div></details>`:''}`}
$('#comprav').addEventListener('submit',e=>{if(e.target.id!=='cadd')return;e.preventDefault();const i=$('#caddi');const v=i.value.trim();if(!v)return;
  const parts=v.split(/\s*[;\n]\s*|,\s+(?=\D)/).filter(Boolean);let added=0,dups=[];for(const p of parts){const r=Compra.addText(p);if(r?.dup)dups.push(r.dup.texto);else if(r)added++}
  commit();i.value='';i.focus();if(dups.length)toast(`Ya estaba en la lista: ${dups.join(', ')}`)});
$('#comprav').addEventListener('change',e=>{const c=e.target.closest('[data-c]');if(!c)return;const id=c.dataset.c;
  store.compra[id]={...store.compra[id],hecho:c.checked,hechoEn:c.checked?Date.now():0,actualizado:Date.now()};
  const li=c.closest('.ci');li?.classList.toggle('hecho',c.checked);setTimeout(()=>commit(),c.checked?450:0)});
$('#comprav').addEventListener('click',e=>{const t=e.target;
  const ce=t.closest('[data-ce]');if(ce){itemSheet(ce.dataset.ce);return}
  const ch=t.closest('[data-t]');if(ch){C.tienda=ch.dataset.t;renderCompra();return}
  if(t.closest('#cbas')||t.closest('#cbas2')){basicosSheet();return}
  if(t.closest('#cshare')){shareList();return}
  if(t.closest('#cmore')){compraMore();return}
  if(t.closest('#cgomenu')){goTab('menu');return}
  if(t.closest('#cpantry')){const H=live('compra').filter(x=>x.hecho);let n=0;const NO=['Droguería y limpieza','Higiene'];
    for(const x of H){if(!NO.includes(x.seccion)){const dup=live('despensa').find(p=>(p.key||keyOf(p.texto))===x.key);if(dup)store.despensa[dup.id]={...dup,cant:x.cant||dup.cant,actualizado:Date.now()};else putIn('despensa',{texto:x.texto,key:x.key,cant:x.cant||'',ubicacion:ubiFor(x.seccion,x.key),caduca:'',creado:Date.now()});n++}delIn('compra',x.id)}
    commit();toast(`${plural(n,'producto guardado','productos guardados')} en la despensa`,{label:'Ver',fn:()=>goTab('despensa')});return}
  if(t.closest('#cclear')){const H=live('compra').filter(x=>x.hecho);H.forEach(x=>delIn('compra',x.id));commit();toast(`${plural(H.length,'cosa quitada','cosas quitadas')} de la lista`)}});
async function shareList(){const text=Compra.shareText();
  if(navigator.share){try{await navigator.share({title:'Lista de la compra',text});return}catch(e){if(e?.name==='AbortError')return}}
  try{await navigator.clipboard.writeText(text);toast('Lista copiada: pégala en WhatsApp o donde quieras')}catch(e){download('lista-de-la-compra.txt',text,'text/plain;charset=utf-8')}}
const secOpts=sel=>SECN.map(s=>`<option ${s===sel?'selected':''}>${esc(s)}</option>`).join('');
const tiendaOpts=sel=>{const t=tiendas();return [...t,...(sel&&!t.includes(sel)?[sel]:[])].map(s=>`<option ${s===sel?'selected':''}>${esc(s)}</option>`).join('')};
function itemSheet(id){const x=store.compra[id];if(!x||x.deleted)return;
  openSheet(head('Editar')+`<form id="cif" novalidate><div class="fg">
    <label class="f full"><span>Qué</span><input id="cit" value="${esc(x.texto)}" maxlength="120"></label>
    <label class="f full"><span>Cantidad</span><input id="cic" value="${esc(x.cant||'')}" maxlength="60" placeholder="Opcional"></label>
    <label class="f"><span>Sección</span><select id="cis">${secOpts(x.seccion||'Otros')}</select></label>
    <label class="f"><span>Tienda</span><select id="citi">${tiendaOpts(x.tienda||tiendas()[0])}</select></label></div>
    ${x.recetas?.length?`<p class="hint" style="margin-top:12px">Para: ${esc(x.recetas.join(', '))}</p>`:''}
    <label class="sw" style="margin-top:10px"><input type="checkbox" id="cib" ${live('basicos').some(b=>b.key===x.key)?'checked disabled':''}>Guardar también como básico</label>
    <div class="sh-foot"><button type="button" class="btn" id="cidel">${ic('trash')}Quitar</button><span class="sp"></span><button type="button" class="btn" data-close>Cancelar</button><button type="submit" class="btn pri">${ic('check')}Guardar</button></div></form>`,sh=>{
    sh.querySelector('#cidel').addEventListener('click',()=>{delIn('compra',id);commit();closeSheet(true)});
    sh.querySelector('#cif').addEventListener('submit',e=>{e.preventDefault();const t=sh.querySelector('#cit').value.trim();if(!t){sh.querySelector('#cit').focus();return}
      const sec=sh.querySelector('#cis').value,ti=sh.querySelector('#citi').value;
      store.compra[id]={...store.compra[id],texto:capf(t),key:keyOf(t),cant:sh.querySelector('#cic').value.trim(),seccion:sec,tienda:ti,actualizado:Date.now()};
      const cb=sh.querySelector('#cib');if(cb.checked&&!cb.disabled)putIn('basicos',{texto:capf(t),key:keyOf(t),cant:sh.querySelector('#cic').value.trim(),seccion:sec,tienda:ti});
      commit();closeSheet(true)})})}

/* ---------- básicos fijos ---------- */
function basicosSheet(){const draw=sh=>{const B=live('basicos').sort((a,b)=>SECN.indexOf(a.seccion)-SECN.indexOf(b.seccion)||coll.compare(a.texto,b.texto));const inList=new Set(Compra.pending().map(x=>x.key));
    sh.querySelector('#blist').innerHTML=B.length?B.map(b=>`<li class="ci"><label><input type="checkbox" class="cbx" data-b="${esc(b.id)}" ${inList.has(b.key)?'disabled':'checked'}><span><b>${esc(b.texto)}</b>${b.cant?` <em>${esc(b.cant)}</em>`:''}<small>${esc(inList.has(b.key)?'Ya está en la lista':b.seccion||'')}</small></span></label><button type="button" class="cedit" data-bx="${esc(b.id)}" aria-label="Borrar ${esc(b.texto)} de los básicos">${ic('x')}</button></li>`).join('')
      :`<li class="hint" style="padding:8px 0">Aún no tienes básicos. Apunta lo que compras casi siempre: leche, pan, huevos, fruta…</li>`;
    const n=sh.querySelectorAll('[data-b]:checked').length;const go=sh.querySelector('#bgo');go.disabled=!n;go.lastChild.textContent=n?`Añadir ${n} a la lista`:'Añadir a la lista'};
  openSheet(head('Básicos')+`<p class="hint" style="font-size:15px;margin:-4px 0 12px">Lo que compras casi siempre. Marca lo que necesitas esta vez y añádelo de un toque.</p>
    <form class="cadd" id="bf"><label class="vh" for="bin">Nuevo básico</label><input id="bin" placeholder="Nuevo básico: leche, pan, huevos…" autocomplete="off"><button type="submit" class="btn" aria-label="Guardar básico">${ic('plus')}</button></form>
    <ul class="citems" id="blist"></ul>
    <div class="sh-foot"><span class="sp"></span><button type="button" class="btn" data-close>Cerrar</button><button type="button" class="btn pri" id="bgo">${ic('cart')}<span>Añadir a la lista</span></button></div>`,sh=>{
    draw(sh);
    sh.querySelector('#bf').addEventListener('submit',e=>{e.preventDefault();const i=sh.querySelector('#bin');const v=i.value.trim();if(!v)return;
      for(const t of v.split(/\s*[;\n]\s*|,\s+(?=\D)/).filter(Boolean)){const p=parseIng(t);if(!p.key||live('basicos').some(b=>b.key===p.key))continue;const sec=guessSec(p.key);putIn('basicos',{texto:capf(p.name),cant:fmtQ(p.q,p.u),key:p.key,seccion:sec,tienda:tiendaDe(sec)})}
      commit();i.value='';draw(sh);i.focus()});
    sh.querySelector('#blist').addEventListener('change',()=>draw2(sh));
    const draw2=sh=>{const n=sh.querySelectorAll('[data-b]:checked').length;const go=sh.querySelector('#bgo');go.disabled=!n;go.lastChild.textContent=n?`Añadir ${n} a la lista`:'Añadir a la lista'};
    sh.querySelector('#blist').addEventListener('click',e=>{const x=e.target.closest('[data-bx]');if(!x)return;delIn('basicos',x.dataset.bx);commit();draw(sh)});
    sh.querySelector('#bgo').addEventListener('click',()=>{const ids=[...sh.querySelectorAll('[data-b]:checked')].map(c=>c.dataset.b);let n=0;
      for(const id of ids){const b=store.basicos[id];if(!b||Compra.pending().some(x=>x.key===b.key))continue;putIn('compra',{texto:b.texto,cant:b.cant||'',key:b.key,seccion:b.seccion,tienda:tiendas().includes(b.tienda)?b.tienda:tiendaDe(b.seccion),hecho:false,origen:'basico',recetas:[],creado:Date.now()});n++}
      commit();closeSheet(true);toast(`${plural(n,'básico añadido','básicos añadidos')} a la lista`)})})}

/* ---------- tiendas y más ---------- */
function compraMore(){const P=live('compra');
  openSheet(head('Opciones de la lista')+`<div class="more">
    <section><h3>Tiendas</h3><p>Dónde compras cada cosa. La lista se separa por tiendas y, dentro de cada una, por secciones.</p>
      <ul class="citems" id="tlist"></ul>
      <form class="cadd" id="tf" style="margin-top:10px"><label class="vh" for="tin">Nueva tienda</label><input id="tin" maxlength="40" placeholder="Nueva tienda: Carnicería, Frutería, Mercadona…" autocomplete="off"><button type="submit" class="btn" aria-label="Añadir tienda">${ic('plus')}</button></form></section>
    <section><h3>Qué se compra en cada tienda</h3><p>Lo nuevo que añadas a la lista irá a la tienda de su sección. Puedes cambiar cada cosa a mano.</p><div class="fg" id="stmap"></div>
      <button type="button" class="btn sm" id="tapply" style="margin-top:12px">Aplicar a lo que ya está en la lista</button></section>
    <section><h3>Vaciar la lista</h3><p>Quita todo lo que hay en la lista, comprado o no.</p><button type="button" class="btn" id="cempty" ${P.length?'':'disabled'}>${ic('trash')}Vaciar la lista</button></section></div>`,sh=>{
    const draw=()=>{const T=tiendas();sh.querySelector('#tlist').innerHTML=T.map((t,i)=>`<li class="ci"><span style="flex:1;min-height:50px;display:flex;align-items:center;gap:10px;font-weight:700">${ic('store')}${esc(t)}${i===0?' <small class="hint">(la principal)</small>':''}</span>${T.length>1?`<button type="button" class="cedit" data-tx="${esc(t)}" aria-label="Quitar ${esc(t)}">${ic('x')}</button>`:''}</li>`).join('');
      sh.querySelector('#stmap').innerHTML=SECN.map(s=>`<label class="f"><span>${esc(s)}</span><select data-sec="${esc(s)}">${T.map(t=>`<option ${tiendaDe(s)===t?'selected':''}>${esc(t)}</option>`).join('')}</select></label>`).join('')};
    draw();
    sh.querySelector('#tf').addEventListener('submit',e=>{e.preventDefault();const i=sh.querySelector('#tin');const v=capf(i.value.trim().replace(/\s+/g,' '));if(!v)return;if(tiendas().some(t=>norm(t)===norm(v))){toast('Esa tienda ya está.');return}setAj({tiendas:[...tiendas(),v]});i.value='';draw()});
    sh.querySelector('#tlist').addEventListener('click',e=>{const x=e.target.closest('[data-tx]');if(!x)return;const t=x.dataset.tx;const T=tiendas().filter(y=>y!==t);const m={...(aj().secTienda||{})};for(const k in m)if(m[k]===t)delete m[k];
      for(const it of live('compra'))if(it.tienda===t)store.compra[it.id]={...it,tienda:T[0],actualizado:Date.now()};setAj({tiendas:T,secTienda:m});draw()});
    sh.querySelector('#stmap').addEventListener('change',e=>{const s=e.target.closest('[data-sec]');if(!s)return;setAj({secTienda:{...(aj().secTienda||{}),[s.dataset.sec]:s.value}})});
    sh.querySelector('#tapply').addEventListener('click',()=>{let n=0;for(const it of live('compra'))if(!it.hecho){const t=tiendaDe(it.seccion||'Otros');if(it.tienda!==t){store.compra[it.id]={...it,tienda:t,actualizado:Date.now()};n++}}commit();toast(n?`${plural(n,'cosa cambiada','cosas cambiadas')} de tienda`:'Ya estaba todo en su tienda')});
    sh.querySelector('#cempty').addEventListener('click',e=>{const b=e.currentTarget;if(!b.dataset.sure){b.dataset.sure='1';b.classList.add('warn');b.textContent='Pulsa otra vez para vaciarla';return}
      live('compra').forEach(x=>delIn('compra',x.id));commit();closeSheet(true);toast('Lista vaciada')})})}
