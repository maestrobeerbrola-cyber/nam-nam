/* Ñam Ñam · despensa
   Cada producto es una entrada de store.despensa: {id, texto, key, cant, ubicacion ('nevera'|'congelador'|'despensa'), caduca, marca, codigo, foto}.
   El escáner lee códigos EAN/UPC y busca el producto en Open Food Facts (base de datos abierta y gratuita). */
'use strict';
const UBIS=[['nevera','Nevera','fridge'],['congelador','Congelador','snow'],['despensa','Despensa','jar']];
const UNAME=Object.fromEntries(UBIS.map(u=>[u[0],u[1]]));
const DSP={ubi:'',q:''};
const daysTo=f=>{const d=parseD(f);if(!d)return null;return Math.round((d-parseD(today()))/864e5)};
function cadLabel(f){const n=daysTo(f);if(n==null)return '';if(n<0)return n===-1?'Caducó ayer':`Caducó hace ${-n} días`;if(n===0)return 'Caduca hoy';if(n===1)return 'Caduca mañana';if(n<=7)return `Caduca en ${n} días`;return 'Caduca el '+fmtD(f)}
const cadCls=f=>{const n=daysTo(f);return n==null?'':n<0?'bad':n<=3?'soon':''};
const FUERA=/\b(patata|cebolla|ajo|boniato|platano|calabaza|naranja|mandarina|limon|manzana|aguacate|tomate de colgar)\b/;
const ubiFor=(sec,key='')=>sec==='Frutas y verduras'?(FUERA.test(key)?'despensa':'nevera'):({'Carne y charcutería':'nevera','Pescado y marisco':'nevera','Lácteos y huevos':'nevera','Congelados':'congelador'})[sec]||'despensa';
const soonList=()=>live('despensa').filter(x=>{const n=daysTo(x.caduca);return n!=null&&n<=3}).sort((a,b)=>(a.caduca||'').localeCompare(b.caduca||''));

/* ---------- vista ---------- */
TOPS.despensa=()=>{const n=live('despensa').length,s=soonList().length;$('#stats').textContent=n?[plural(n,'producto','productos'),s?`${s} para usar pronto`:''].filter(Boolean).join(' · '):'La despensa está vacía'};
VIEWS.despensa=renderDespensa;
FABS.despensa={label:'Añadir a la despensa',fn:()=>pantryForm()};
function pimg(x){return x.foto&&okUrl(x.foto)?`<span class="th" style="--c:var(--panel);background-image:url('${esc(x.foto).replace(/'/g,'%27')}');background-size:contain;background-repeat:no-repeat"></span>`:`<span class="th pth">${ic(UBIS.find(u=>u[0]===x.ubicacion)?.[2]||'jar')}</span>`}
function pitem(x){const c=cadLabel(x.caduca);return `<li class="ci pi"><button type="button" class="prow" data-p="${esc(x.id)}">${pimg(x)}<span class="pt"><b>${esc(x.texto)}</b>${x.cant?` <em>${esc(x.cant)}</em>`:''}${x.marca?`<small>${esc(x.marca)}</small>`:''}</span>${c?`<span class="cad ${cadCls(x.caduca)}">${esc(c)}</span>`:''}</button></li>`}
function renderDespensa(){const el=$('#despv');const all=live('despensa');const q=norm(DSP.q);
  const counts=Object.fromEntries(UBIS.map(u=>[u[0],all.filter(x=>(x.ubicacion||'despensa')===u[0]).length]));
  const L=all.filter(x=>(!DSP.ubi||(x.ubicacion||'despensa')===DSP.ubi)&&(!q||norm(x.texto+' '+(x.marca||'')).includes(q)));
  const soon=soonList();
  const byCad=(a,b)=>(a.caduca||'9999').localeCompare(b.caduca||'9999')||coll.compare(a.texto,b.texto);
  el.innerHTML=`<div class="trow dtools"><button type="button" class="btn pri" id="dscan">${ic('barcode')}Escanear</button><button type="button" class="btn" id="dwhat">${ic('chef')}¿Qué cocino?</button></div>
    ${soon.length?`<div class="box usar"><h3>Para usar pronto</h3><ul class="citems">${soon.slice(0,8).map(pitem).join('')}</ul>${soon.length>8?`<p class="hint">Y ${soon.length-8} más.</p>`:''}</div>`:''}
    ${all.length?`<label class="search" style="margin-top:16px"><span class="vh">Buscar en la despensa</span>${ic('search')}<input type="search" id="dq" placeholder="Buscar en la despensa" value="${esc(DSP.q)}" autocomplete="off"></label>
    <div class="chips" role="group" aria-label="Dónde" style="margin-top:10px"><button type="button" class="chip" data-u="" aria-pressed="${!DSP.ubi}">Todo <span>${all.length}</span></button>${UBIS.map(([k,l,i])=>`<button type="button" class="chip" data-u="${k}" aria-pressed="${DSP.ubi===k}">${ic(i)}${l} <span>${counts[k]}</span></button>`).join('')}</div>
    <div class="cl">${UBIS.filter(([k])=>!DSP.ubi||DSP.ubi===k).map(([k,l,i])=>{const its=L.filter(x=>(x.ubicacion||'despensa')===k).sort(byCad);return its.length?`<h3 class="tienda">${ic(i)}${l} <span>${its.length}</span></h3><ul class="citems">${its.map(pitem).join('')}</ul>`:''}).join('')||`<p class="hint" style="margin-top:16px">No hay nada con esa búsqueda.</p>`}</div>`
    :`<div class="empty">${ic('jar').replace('class="ic"','class="ic big"')}<h2>La despensa está vacía</h2><p>Escanea los productos al guardarlos o pasa lo que compres desde la lista de la compra. Así sabrás qué tienes, qué caduca y qué puedes cocinar.</p><div class="trow"><button type="button" class="btn pri" id="dscan2">${ic('barcode')}Escanear</button><button type="button" class="btn" id="dadd">${ic('plus')}Añadir a mano</button></div></div>`}`}
$('#despv').addEventListener('click',e=>{const t=e.target;
  const p=t.closest('[data-p]');if(p){pantryForm(store.despensa[p.dataset.p]);return}
  const u=t.closest('[data-u]');if(u){DSP.ubi=u.dataset.u;renderDespensa();return}
  if(t.closest('#dscan')||t.closest('#dscan2')){scanProduct();return}
  if(t.closest('#dadd')){pantryForm();return}
  if(t.closest('#dwhat'))whatToCook()});
let dqT;$('#despv').addEventListener('input',e=>{if(e.target.id!=='dq')return;clearTimeout(dqT);dqT=setTimeout(()=>{DSP.q=e.target.value;const pos=e.target.selectionStart;renderDespensa();const i=$('#dq');i.focus();try{i.setSelectionRange(pos,pos)}catch(x){}},200)});

/* ---------- ficha de producto ---------- */
function pantryForm(x,preset={}){const isNew=!x;const d={texto:'',cant:'',ubicacion:'',caduca:'',marca:'',codigo:'',foto:'',...(x||{}),...preset};
  if(!d.ubicacion)d.ubicacion=d.texto?ubiFor(guessSec(keyOf(d.texto)),keyOf(d.texto)):'despensa';
  openSheet(head(isNew?(preset.codigo?'Producto escaneado':'Añadir a la despensa'):d.texto)+`<form id="pf2" novalidate>
    ${preset._msg?`<p class="note" style="margin-bottom:14px">${esc(preset._msg)}</p>`:''}
    ${okUrl(d.foto)?`<img class="pfoto" src="${esc(d.foto)}" alt="" referrerpolicy="no-referrer" onerror="this.remove()">`:''}
    <div class="fg">
      <label class="f full"><span>Producto *</span><input id="dtx" maxlength="120" value="${esc(d.texto)}" placeholder="Yogur natural, tomate triturado…"></label>
      <label class="f"><span>Cantidad</span><input id="dct" maxlength="40" value="${esc(d.cant)}" placeholder="2, 500 g, 1 l…"></label>
      <label class="f"><span>Caduca</span><input id="dcd" type="date" value="${esc(d.caduca)}"></label>
      <div class="f full"><span class="lbl">Dónde</span><div class="opts">${UBIS.map(([k,l])=>`<label class="opt"><input type="radio" name="dub" value="${k}" ${d.ubicacion===k?'checked':''}><span>${l}</span></label>`).join('')}</div></div>
      <label class="f full"><span>Marca (opcional)</span><input id="dmk" maxlength="60" value="${esc(d.marca)}"></label>
    </div>
    ${d.codigo?`<p class="hint" style="margin-top:10px">Código de barras ${esc(d.codigo)}</p>`:''}
    <p class="err" id="derr" role="alert"></p>
    ${isNew?'':`<div class="box" style="margin-top:16px"><h3>¿Se ha acabado?</h3><label class="sw"><input type="checkbox" id="dtolist" checked>Añadirlo a la lista de la compra</label><button type="button" class="btn" id="dend">${ic('check')}Se ha acabado</button></div>`}
    <div class="sh-foot">${isNew?'':`<button type="button" class="btn" id="ddel">${ic('trash')}Quitar</button>`}<span class="sp"></span>${preset.codigo&&isNew?`<button type="button" class="btn" id="dsaveScan">${ic('barcode')}Guardar y escanear otro</button>`:''}<button type="submit" class="btn pri">${ic('check')}Guardar</button></div></form>`,sh=>{
    const read=()=>{const texto=capf(sh.querySelector('#dtx').value.trim());if(!texto){sh.querySelector('#derr').textContent='Escribe qué producto es.';sh.querySelector('#dtx').focus();return null}
      return {...(x||{}),texto,key:keyOf(texto),cant:sh.querySelector('#dct').value.trim(),caduca:sh.querySelector('#dcd').value,ubicacion:sh.querySelector('[name=dub]:checked')?.value||'despensa',marca:sh.querySelector('#dmk').value.trim(),codigo:d.codigo||'',foto:d.foto||'',creado:x?.creado||Date.now()}};
    const save=()=>{const r=read();if(!r)return false;putIn('despensa',r);if(r.codigo)rememberCode(r);commit();return true};
    sh.querySelector('#pf2').addEventListener('submit',e=>{e.preventDefault();if(save()){closeSheet(true);toast(isNew?'Guardado en la despensa':'Cambios guardados')}});
    sh.querySelector('#dsaveScan')?.addEventListener('click',()=>{if(save()){closeSheet(true);scanProduct()}});
    sh.querySelector('#ddel')?.addEventListener('click',()=>{const old={...store.despensa[x.id]};delIn('despensa',x.id);commit();closeSheet(true);toast('Quitado de la despensa',{label:'Deshacer',fn:()=>{putIn('despensa',old);commit()}})});
    sh.querySelector('#dend')?.addEventListener('click',()=>{const add=sh.querySelector('#dtolist').checked;delIn('despensa',x.id);let msg='Quitado de la despensa';
      if(add){const r=Compra.addText(x.texto,'manual');msg=r?.dup?'Quitado de la despensa (ya estaba en la lista)':'Quitado de la despensa y añadido a la lista'}commit();closeSheet(true);toast(msg)})})}

/* ---------- escáner y Open Food Facts ---------- */
function rememberCode(r){try{const m=JSON.parse(LS.get('codes','{}'));m[r.codigo]={texto:r.texto,marca:r.marca,cant:r.cant,ubicacion:r.ubicacion,foto:r.foto};const ks=Object.keys(m);if(ks.length>400)delete m[ks[0]];LS.set('codes',JSON.stringify(m))}catch(e){}}
function knownCode(c){try{return JSON.parse(LS.get('codes','{}'))[c]||null}catch(e){return null}}
async function offLookup(code){const c=new AbortController();const t=setTimeout(()=>c.abort(),9000);
  try{const r=await fetch(`https://world.openfoodfacts.org/api/v2/product/${encodeURIComponent(code)}.json?fields=product_name_es,product_name,generic_name_es,brands,quantity,image_front_small_url,image_front_url,categories_tags`,{signal:c.signal});
    if(r.status===404)return false;if(!r.ok)return null;const j=await r.json();if(j.status!==1||!j.product)return false;const p=j.product;
    const cats=(p.categories_tags||[]).join(' ');const ubi=/frozen|congelad/.test(cats)?'congelador':/dairies|lacteos|yogurt|cheese|meats|fishes|fresh|refrigerat|eggs/.test(cats)?'nevera':'';
    return {texto:one(p.product_name_es||p.product_name||p.generic_name_es||''),marca:one((p.brands||'').split(',')[0]),cant:one(p.quantity||''),foto:p.image_front_small_url||p.image_front_url||'',ubicacion:ubi}}
  catch(e){return null}finally{clearTimeout(t)}}
/* Si la consulta directa falla (red o permisos del navegador), lee la página del producto con el lector de enlaces */
async function offPage(code){if(!lectorUrl())return null;try{const r=await viaLector(`https://world.openfoodfacts.org/product/${encodeURIComponent(code)}`,12000);const html=await r.text();
    const doc=new DOMParser().parseFromString(html,'text/html');const meta=p=>doc.querySelector(`meta[property="${p}"],meta[name="${p}"]`)?.getAttribute('content')||'';
    const t=one(meta('og:title'));if(!t||/not found|no encontrado|error/i.test(t+' '+(doc.title||'')))return false;const parts=t.split(/\s+[-–]\s+/);
    return {texto:parts[0]||t,marca:parts[1]||'',cant:parts[2]||'',foto:okUrl(meta('og:image'))?meta('og:image'):'',ubicacion:''}}catch(e){return e.code==='http'&&e.status===404?false:null}}
async function onScanCode(code){const k=knownCode(code);if(k){pantryForm(null,{...k,codigo:code,_msg:'Ya lo habías escaneado antes: revisa la cantidad y la caducidad.'});return}
  toast('Buscando el producto…');let r=await offLookup(code);if(r===null)r=await offPage(code);
  if(r&&r.texto)pantryForm(null,{...r,codigo:code,_msg:'Datos de Open Food Facts. Añade la caducidad si quieres que te avise.'});
  else pantryForm(null,{codigo:code,_msg:r===false?'Ese código no está en Open Food Facts. Escribe el nombre del producto y la próxima vez lo recordaré.':'No he podido consultar Open Food Facts (¿sin conexión?). Escribe el nombre a mano.'})}
function scanProduct(){Scan.open(code=>onScanCode(code))}
let zxP=null;
function loadZX(){return zxP||(zxP=new Promise((res,rej)=>{if(window.ZXing)return res(window.ZXing);const s=document.createElement('script');s.src='vendor/zxing-0.21.3.min.js';s.onload=()=>window.ZXing?res(window.ZXing):rej(new Error('zx'));s.onerror=()=>{zxP=null;rej(new Error('zx'))};document.head.appendChild(s)}))}
const FMTS=['ean_13','ean_8','upc_a','upc_e'];
async function hasDetector(){try{if(!('BarcodeDetector' in window))return false;const f=await BarcodeDetector.getSupportedFormats();return FMTS.some(x=>f.includes(x))}catch(e){return false}}
function zxHints(Z){const h=new Map();h.set(Z.DecodeHintType.POSSIBLE_FORMATS,[Z.BarcodeFormat.EAN_13,Z.BarcodeFormat.EAN_8,Z.BarcodeFormat.UPC_A,Z.BarcodeFormat.UPC_E]);h.set(Z.DecodeHintType.TRY_HARDER,true);return h}
const okCode=c=>/^\d{8}$|^\d{12,13}$/.test(c);
const cleanCode=c=>{c=String(c||'').replace(/\D/g,'');return c.length===12?'0'+c:c};
async function decodePhoto(file){const im=await loadImg(file);const sc=w=>{const k=Math.min(1,w/Math.max(im.naturalWidth,im.naturalHeight));const cv=document.createElement('canvas');cv.width=Math.round(im.naturalWidth*k);cv.height=Math.round(im.naturalHeight*k);cv.getContext('2d').drawImage(im,0,0,cv.width,cv.height);return cv};
  if(await hasDetector()){try{const det=new BarcodeDetector({formats:FMTS});for(const w of [1600,1000]){const r=await det.detect(sc(w));const hit=r.map(x=>cleanCode(x.rawValue)).find(okCode);if(hit)return hit}}catch(e){}}
  const Z=await loadZX();const rd=new Z.BrowserMultiFormatReader(zxHints(Z));
  for(const w of [1400,900,2200]){try{const res=await rd.decodeFromImageUrl(sc(w).toDataURL('image/jpeg',.92));const t=cleanCode(res.getText());if(okCode(t))return t}catch(e){}}
  return null}
const Scan={stream:null,reader:null,timer:0,on:false,onCode:null,
  async open(onCode){this.onCode=onCode;this.on=true;const el=$('#scan');el.hidden=false;document.body.classList.add('lock');Nav.sync();$('#sctorch').hidden=true;this.msg('Apunta al código de barras del producto');
    if(!navigator.mediaDevices?.getUserMedia){this.msg('Este navegador no deja usar la cámara en directo. Usa una foto.');return}
    try{this.stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'},width:{ideal:1280},height:{ideal:720}},audio:false})}
    catch(e){this.msg(e?.name==='NotAllowedError'?'No tengo permiso para usar la cámara. Actívalo en el navegador o usa una foto.':'No he podido abrir la cámara. Usa una foto.');return}
    if(!this.on){this.stop();return}
    const v=$('#scv');const track=this.stream.getVideoTracks()[0];try{if(track.getCapabilities?.().torch)$('#sctorch').hidden=false}catch(e){}
    if(await hasDetector()){v.srcObject=this.stream;await v.play().catch(()=>{});const det=new BarcodeDetector({formats:FMTS});
      const loop=async()=>{if(!this.on)return;try{if(v.readyState>=2){const r=await det.detect(v);for(const x of r)this.hit(cleanCode(x.rawValue))}}catch(e){}this.timer=setTimeout(loop,140)};loop()}
    else{try{const Z=await loadZX();if(!this.on)return;this.reader=new Z.BrowserMultiFormatReader(zxHints(Z),250);this.reader.decodeFromStream(this.stream,v,res=>{if(res)this.hit(cleanCode(res.getText()))})}catch(e){this.msg('No he podido cargar el lector de códigos. Usa una foto.')}}},
  hit(code){if(!this.on||!okCode(code))return;try{navigator.vibrate?.(60)}catch(e){}const cb=this.onCode;this.close();cb&&cb(code)},
  msg(t){$('#scmsg').textContent=t},
  stop(){clearTimeout(this.timer);try{this.reader?.reset()}catch(e){}this.reader=null;this.stream?.getTracks().forEach(t=>t.stop());this.stream=null;const v=$('#scv');if(v)v.srcObject=null},
  close(){this.on=false;this.stop();$('#scan').hidden=true;unlock();Nav.sync()}};
$('#scx').addEventListener('click',()=>Scan.close());
$('#scmanual').addEventListener('click',()=>{Scan.close();pantryForm()});
$('#sctorch').addEventListener('click',async e=>{const tr=Scan.stream?.getVideoTracks()[0];if(!tr)return;const b=e.currentTarget,on=!b.classList.contains('on');try{await tr.applyConstraints({advanced:[{torch:on}]});b.classList.toggle('on',on)}catch(x){}});
$('#scfile').addEventListener('change',async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;Scan.msg('Leyendo la foto…');let code=null;try{code=await decodePhoto(f)}catch(x){}
  if(code)Scan.hit(code);else Scan.msg('No he podido leer el código en la foto. Prueba con más luz y el código centrado.')});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('#scan').hidden){e.stopImmediatePropagation();Scan.close()}},true);

/* ---------- ¿qué cocino con esto? ---------- */
const STAPLE=/^(sal|sal gorda|pimienta|pimienta negra|aceite|aceite de oliva|aceite de oliva virgen extra|aceite de girasol|agua|azucar|vinagre)$/;
function pantryMatch(key){const k=' '+key+' ';return live('despensa').filter(x=>{const n=daysTo(x.caduca);if(n!=null&&n<0)return false;const p=x.key||keyOf(x.texto);return p===key||k.includes(' '+p+' ')||(' '+p+' ').includes(k)})}
function cookIdeas(){const out=[];for(const r of S.list){const nm=new Map();for(const l of r.ingredientes||[]){if(isHd(l))continue;const p=parseIng(l);if(p.key&&!STAPLE.test(p.key)&&!SKIP.test(p.key)&&!nm.has(p.key))nm.set(p.key,p.name.toLowerCase())}
    const keys=[...nm.keys()];if(!keys.length)continue;
    let have=[],miss=[],soon=[];for(const k of keys){const m=pantryMatch(k);if(m.length){have.push(k);const s=m.find(x=>{const n=daysTo(x.caduca);return n!=null&&n<=3});if(s)soon.push(s.texto)}else miss.push(k)}
    if(!have.length)continue;out.push({r,have:have.length,total:keys.length,miss,missN:miss.map(k=>nm.get(k)),soon:[...new Set(soon)],score:have.length/keys.length+soon.length*.35})}
  return out.sort((a,b)=>b.score-a.score||a.miss.length-b.miss.length).slice(0,20)}
function whatToCook(){const L=cookIdeas();
  openSheet(head('¿Qué cocino con lo que tengo?')+(live('despensa').length?(L.length?`<p class="hint" style="font-size:15px;margin:-4px 0 12px">Recetas de tu recetario ordenadas por lo que ya tienes en casa. Primero las que aprovechan lo que caduca pronto. No cuento sal, aceite ni agua.</p>
    <ul class="plist">${L.map(o=>`<li class="idea"><button type="button" class="pr" data-r="${esc(o.r.id)}">${thumb(o.r)}<span><b>${esc(o.r.titulo)}</b><small>Tienes ${o.have} de ${o.total}${o.miss.length?` · te falta: ${esc(o.missN.slice(0,3).join(', '))}${o.miss.length>3?'…':''}`:' · ¡lo tienes todo!'}</small>${o.soon.length?`<small class="soon">Aprovecha: ${esc(o.soon.join(', '))}</small>`:''}</span></button>${o.miss.length?`<button type="button" class="btn sm" data-miss="${esc(o.r.id)}">${ic('cart')}Lo que falta</button>`:''}</li>`).join('')}</ul>`
    :`<p class="note">Ninguna receta de tu recetario usa lo que tienes ahora en la despensa.</p>`):`<p class="note">Tu despensa está vacía. Añade lo que tienes en casa y te diré qué puedes cocinar.</p>`),sh=>{
    sh.querySelector('.plist')?.addEventListener('click',e=>{const m=e.target.closest('[data-miss]');if(m){const o=L.find(x=>x.r.id===m.dataset.miss);let n=0;
        for(const line of o.r.ingredientes||[]){if(isHd(line))continue;const p=parseIng(line);if(!o.miss.includes(p.key))continue;const res=Compra.addText(line);if(res&&!res.dup)n++}commit();m.disabled=true;m.textContent=n?`${plural(n,'cosa añadida','cosas añadidas')}`:'Ya estaba en la lista';return}
      const b=e.target.closest('[data-r]');if(b)openDetail(b.dataset.r)})})}

/* ---------- aviso de caducidad al abrir la app (una vez al día) ---------- */
BOOT.push(()=>{const s=soonList().filter(x=>daysTo(x.caduca)<=1);if(!s.length||LS.get('cadaviso')===today())return;LS.set('cadaviso',today());
  setTimeout(()=>toast(s.length===1?`${s[0].texto}: ${cadLabel(s[0].caduca).toLowerCase()}`:`${s.length} productos caducan hoy o mañana`,{label:'Ver',fn:()=>goTab('despensa')}),1200)});
