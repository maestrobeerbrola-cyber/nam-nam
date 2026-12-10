/* Ñam Ñam · recetario personal
   App web instalable (PWA). Las recetas viven en el dispositivo (IndexedDB) y se sincronizan con un único archivo en tu Google Drive.
   Comparte dirección con Ex Libris y Farma·Lab (maestrobeerbrola-cyber.github.io): todo lo que guarda en el navegador lleva el prefijo «namnam». */
'use strict';
const VERSION='0.5.0';
const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const norm=s=>String(s??'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().trim();
const coll=new Intl.Collator('es',{sensitivity:'base',numeric:true});
const pad=n=>String(n).padStart(2,'0');
const ymd=d=>`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
const today=()=>ymd(new Date());
const parseD=s=>{const m=/^(\d{4})-(\d{2})-(\d{2})/.exec(s||'');return m?new Date(+m[1],m[2]-1,+m[3]):null};
const fmtD=s=>{const d=parseD(s);return d?d.toLocaleDateString('es-ES',{day:'numeric',month:'short',year:'numeric'}).replace(/\./g,''):''};
const fmtDT=s=>{const d=new Date(s);return isNaN(d)?'':d.toLocaleString('es-ES',{day:'numeric',month:'long',hour:'2-digit',minute:'2-digit'})};
const ago=t=>{if(!t)return '';const m=Math.round((Date.now()-t)/6e4);if(m<1)return 'ahora mismo';if(m<60)return `hace ${m} min`;const h=Math.round(m/60);if(h<24)return `hace ${h} h`;return fmtDT(t)};
const hash=s=>{let h=2166136261;for(const c of String(s)){h^=c.charCodeAt(0);h=Math.imul(h,16777619)}return h>>>0};
const ic=n=>`<svg class="ic" aria-hidden="true"><use href="#i-${n}"/></svg>`;
const plural=(n,a,b)=>`${n} ${n===1?a:b}`;
const okImg=s=>typeof s==='string'&&/^data:image\/(jpeg|png|webp);base64,/.test(s);
const okUrl=s=>typeof s==='string'&&/^https:\/\//.test(s);
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,8);
const LS={get(k,d=null){try{const v=localStorage.getItem('namnam-'+k);return v==null?d:v}catch(e){return d}},
  set(k,v){try{v==null||v===''?localStorage.removeItem('namnam-'+k):localStorage.setItem('namnam-'+k,v)}catch(e){}}};
const CFG=window.NAMNAM_CONFIG||{};

const CATS=['Aperitivos y entrantes','Ensaladas','Sopas, cremas y caldos','Arroces','Pastas','Legumbres','Verduras y hortalizas','Huevos','Carnes','Pescados y mariscos','Salsas y guarniciones','Panes y masas','Postres y dulces','Desayunos y meriendas','Bebidas','Otros'];
const DIFS=['Fácil','Media','Difícil'];
const ORIGS=[['web','Web o blog'],['libro','Libro de cocina'],['familia','De la familia'],['propia','Invención propia'],['otro','Otro']];
const SORTS=[['reciente','Recientes'],['titulo','De la A a la Z'],['cocinada','Más cocinadas'],['olvidada','Olvidadas'],['valoracion','Mejor valoradas'],['tiempo','Más rápidas']];
const FILS=[['all','Todas',''],['fav','Favoritas','heart'],['probar','Por probar','chef'],['pend','Por completar','pen']];
const TAGS0=['vegetariana','sin gluten','rápida','al horno','para llevar','de temporada','de fiesta','olla exprés','freidora de aire','para congelar'];
const PLATE=['#c8382a','#d9822b','#5b7a34','#8a3b5c','#b5562f','#3f6b6a','#a6762a','#6b4a3a','#9a2f3f','#4f6a8a'];

/* ================= almacenamiento local ================= */
const KV={db:null,
  open(){return new Promise((res,rej)=>{try{const r=indexedDB.open('namnam',1);r.onupgradeneeded=()=>r.result.createObjectStore('kv');r.onsuccess=()=>{this.db=r.result;res()};r.onerror=()=>rej(r.error)}catch(e){rej(e)}})},
  get(k){if(!this.db){try{return Promise.resolve(JSON.parse(localStorage.getItem('namnam-'+k)||'null'))}catch(e){return Promise.resolve(null)}}
    return new Promise((res,rej)=>{const q=this.db.transaction('kv').objectStore('kv').get(k);q.onsuccess=()=>res(q.result??null);q.onerror=()=>rej(q.error)})},
  set(k,v){if(!this.db){try{localStorage.setItem('namnam-'+k,JSON.stringify(v));return Promise.resolve()}catch(e){return Promise.reject(e)}}
    return new Promise((res,rej)=>{const t=this.db.transaction('kv','readwrite');t.objectStore('kv').put(v,k);t.oncomplete=()=>res();t.onerror=()=>rej(t.error)})}};
/* Colecciones que se guardan y sincronizan: recetas, menú, lista de la compra, básicos y despensa; más los ajustes */
const COLLS=['recipes','menu','compra','basicos','despensa'];
const AJ0={comensales:4,comidas:['comida','cena'],tiendas:['Supermercado','Mercado'],secTienda:{}};
let store={recipes:{},menu:{},compra:{},basicos:{},despensa:{},ajustes:{},meta:{rev:0}};
const S={list:[],loaded:false,tab:'recetas',q:'',fil:'all',cat:'',tag:'',sort:LS.get('sort','reciente')};
const aj=()=>({...AJ0,...(store.ajustes||{})});
function setAj(p){store.ajustes={...aj(),...p,actualizado:Date.now()};commit()}
const live=c=>Object.values(store[c]||{}).filter(x=>x&&!x.deleted);
function putIn(c,o){const r={...o,id:o.id||uid(),actualizado:Date.now()};delete r.deleted;store[c][r.id]=r;return r}
function delIn(c,id){if(store[c][id])store[c][id]={id,deleted:true,actualizado:Date.now()}}
if(!SORTS.some(s=>s[0]===S.sort))S.sort='reciente';
function refresh(){S.list=Object.values(store.recipes).filter(r=>r&&!r.deleted)}
let saveT;
function persist(){clearTimeout(saveT);saveT=setTimeout(()=>KV.set('state',store).catch(()=>toast('No se ha podido guardar en este dispositivo.')),120)}
function commit(){store.meta.rev=(store.meta.rev||0)+1;refresh();persist();render();Sync.schedule()}
function saveRec(rec){const r={...rec,id:rec.id||uid(),actualizado:Date.now()};delete r.deleted;store.recipes[r.id]=r;commit();return r}
function patchRec(id,p){const r=store.recipes[id];if(!r||r.deleted)return;store.recipes[id]={...r,...p,actualizado:Date.now()};commit()}
function delRec(id){store.recipes[id]={id,deleted:true,actualizado:Date.now()};commit()}
function mergeColl(a={},b={}){const out={...a};for(const [id,r] of Object.entries(b||{})){if(!r||typeof r!=='object')continue;const l=out[id];if(!l||(+r.actualizado||0)>(+l.actualizado||0))out[id]={...r,id}}return out}
function pruneTomb(c){const lim=Date.now()-180*864e5;let n=0;for(const [id,r] of Object.entries(c))if(r?.deleted&&(+r.actualizado||0)<lim){delete c[id];n++}return n}
function localNewer(loc,rem){for(const [id,r] of Object.entries(loc||{})){const o=rem?.[id];if(!o||(+r.actualizado||0)>(+o.actualizado||0))return true}return false}
function snapshot(){const o={app:'namnam',version:2,actualizado:new Date().toISOString(),ajustes:store.ajustes};for(const c of COLLS)o[c]=store[c];return o}
function mergeAll(rem){let newer=false;for(const c of COLLS){if(localNewer(store[c],rem[c]))newer=true;store[c]=mergeColl(store[c],rem[c])}
  const ra=rem.ajustes;if(ra&&typeof ra==='object'&&(+ra.actualizado||0)>(+store.ajustes?.actualizado||0))store.ajustes=ra;else if(store.ajustes?.actualizado&&(+store.ajustes.actualizado||0)>(+ra?.actualizado||0))newer=true;
  return newer}

/* ================= helpers de interfaz ================= */
let tt;
function toast(m,act){const t=$('#toast');t.innerHTML=`<span>${esc(m)}</span>`+(act?`<button type="button">${esc(act.label)}</button>`:'');if(act)t.querySelector('button').onclick=()=>{t.classList.remove('on');act.fn()};t.classList.add('on');clearTimeout(tt);if(!act?.keep)tt=setTimeout(()=>t.classList.remove('on'),act?6000:2800)}
function banner(m){const b=$('#banner');b.textContent=m||'';b.hidden=!m}
function stars(v){v=Math.max(0,Math.min(5,Math.round(+v||0)));return v?`<span class="stars" aria-label="${v} de 5">${'★'.repeat(v)}<i>${'★'.repeat(5-v)}</i></span>`:''}
const plateC=r=>PLATE[hash(r.titulo||r.id||'')%PLATE.length];
const photoSrc=r=>okImg(r.foto)?r.foto:okUrl(r.fotoUrl)?r.fotoUrl:'';
function photo(r,cls='',flags=false){const src=photoSrc(r);let f='';
  if(flags){if(r.favorita)f+=`<span class="fav" aria-label="Favorita">${ic('heart')}</span>`;
    if(r.pendiente)f+='<span class="flag todo">Por completar</span>';else if(r.estado==='probar')f+='<span class="flag">Por probar</span>'}
  return `<div class="ph ${cls}" style="--c:${plateC(r)}"><svg viewBox="0 0 48 48" class="ic" aria-hidden="true"><use href="#i-dish"/></svg>${src?`<img src="${esc(src)}" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer" onerror="this.remove()">`:''}${f}</div>`}
function download(name,text,type){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type}));a.download=name;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},1500)}
const lines=t=>String(t||'').split(/\r?\n/).map(s=>s.replace(/\s+/g,' ').trim()).filter(Boolean);
const isHd=s=>{s=String(s||'').trim();return /^#{1,3}\s*\S/.test(s)||(/:$/.test(s)&&s.length<=60)};
const hdTxt=s=>String(s||'').trim().replace(/^#{1,3}\s*/,'').replace(/\s*:$/,'');
const lastMade=r=>(r.hechas||[]).slice().sort().pop()||'';
const totalMin=r=>+r.tTotal||((+r.tPrep||0)+(+r.tCoc||0))||0;
const fmtMin=m=>{m=Math.round(+m||0);if(m<=0)return '';const h=Math.floor(m/60),r=m%60;return h?(r?`${h} h ${r} min`:`${h} h`):`${r} min`};

/* ================= cantidades: escalar ingredientes ================= */
const UF={'½':.5,'¼':.25,'¾':.75,'⅓':1/3,'⅔':2/3,'⅛':.125,'⅜':.375,'⅝':.625,'⅞':.875,'⅕':.2};
const NUM='(?:\\d+\\s+\\d+\\s*/\\s*\\d+|\\d+\\s*/\\s*\\d+|\\d+(?:[.,]\\d+)?(?:\\s*[½¼¾⅓⅔⅛⅜⅝⅞⅕])?|[½¼¾⅓⅔⅛⅜⅝⅞⅕])';
const QRE=new RegExp(`^(\\s*(?:[-•*·–]\\s*)?)(${NUM})((?:\\s*[-–]\\s*|\\s+(?:a|o)\\s+)(${NUM}))?(?=[\\s.,;:)]|[a-zA-ZáéíóúüñÁÉÍÓÚÑ]|$)`);
function parseNum(s){s=String(s).replace(/\s+/g,' ').trim();let m;
  if((m=/^(\d+) (\d+) ?\/ ?(\d+)$/.exec(s)))return +m[3]?+m[1]+(+m[2])/(+m[3]):NaN;
  if((m=/^(\d+) ?\/ ?(\d+)$/.exec(s)))return +m[2]?(+m[1])/(+m[2]):NaN;
  if((m=/^(\d+(?:[.,]\d+)?) ?([½¼¾⅓⅔⅛⅜⅝⅞⅕])?$/.exec(s))){let n=m[1];if(/^\d{1,3}\.\d{3}$/.test(n))n=n.replace('.','');return parseFloat(n.replace(',','.'))+(m[2]?UF[m[2]]:0)}
  return UF[s]??NaN}
function fmtNum(x){if(!isFinite(x)||x<=0)return '0';if(x>=100)return String(Math.round(x/5)*5);if(x>=10)return String(Math.round(x));
  const w=Math.floor(x),f=x-w;
  for(const [v,s] of [[0,''],[.25,'¼'],[1/3,'⅓'],[.5,'½'],[2/3,'⅔'],[.75,'¾'],[1,'']])if(Math.abs(f-v)<.04){const W=v===1?w+1:w;return W?`${W}${s}`:(s||'0')}
  return String(Math.round(x*10)/10).replace('.',',')}
/* Devuelve [antes, cantidad, después, ¿cambiada?] o null si la línea no empieza por una cantidad */
function qtyParts(line,f){
  const at=(pre,rest)=>{const m=QRE.exec(rest);if(!m)return null;const a=parseNum(m[2]),b=m[4]!=null?parseNum(m[4]):null;if(!isFinite(a))return null;
    const sc=Math.abs(f-1)>1e-9;const q=sc?fmtNum(a*f)+(b!=null&&isFinite(b)?'–'+fmtNum(b*f):''):(m[2]+(m[3]||'')).trim();
    return [pre+m[1],q,rest.slice(m[0].length),sc]};
  let p=at('',line);if(p)return p;const i=line.indexOf(':');if(i>0&&i<line.length-1)p=at(line.slice(0,i+1),line.slice(i+1));return p}
function ingHTML(line,f){const p=qtyParts(line,f);return p?`${esc(p[0])}<b class="q${p[3]?' sc':''}">${esc(p[1])}</b>${esc(p[2])}`:esc(line)}
function ingText(line,f){const p=qtyParts(line,f);return p?p[0]+p[1]+p[2]:line}

/* ================= tiempos dentro de los pasos (para los temporizadores) ================= */
const WN={un:1,uno:1,una:1,medio:.5,media:.5,dos:2,tres:3,cuatro:4,cinco:5,seis:6,siete:7,ocho:8,nueve:9,diez:10,once:11,doce:12,quince:15,veinte:20,veinticinco:25,treinta:30,cuarenta:40,cincuenta:50,sesenta:60,noventa:90};
const N1=`(?:\\d+(?:[.,]\\d+)?|${Object.keys(WN).sort((a,b)=>b.length-a.length).join('|')})`;
const wn=s=>WN[String(s).toLowerCase()]??parseFloat(String(s).replace(',','.'));
const LB='(?<![\\p{L}\\p{N}])',RB='(?![\\p{L}])';
const TRES=[
  [new RegExp(`${LB}(${N1})\\s*(?:horas?|h)\\s*(?:y\\s*)?(\\d+)\\s*(?:minutos?|mins?\\.?|min\\b|')`,'giu'),m=>wn(m[1])*3600+(+m[2])*60],
  [new RegExp(`${LB}(${N1})\\s+horas?\\s+y\\s+media${RB}`,'giu'),m=>wn(m[1])*3600+1800],
  [new RegExp(`${LB}(?:una\\s+)?hora\\s+y\\s+media${RB}`,'giu'),()=>5400],
  [new RegExp(`${LB}tres\\s+cuartos\\s+de\\s+hora${RB}`,'giu'),()=>2700],
  [new RegExp(`${LB}(?:un\\s+)?cuarto\\s+de\\s+hora${RB}`,'giu'),()=>900],
  [new RegExp(`${LB}media\\s+hora${RB}`,'giu'),()=>1800],
  [new RegExp(`${LB}(${N1})(?:\\s*(?:-|–|a|o)\\s*(${N1}))?\\s*(segundos?|segs?\\.?|minutos?|mins?\\.?|horas?|hrs?\\.?|h)${RB}`,'giu'),m=>{const u=m[3].toLowerCase();return wn(m[1])*(u[0]==='s'?1:u[0]==='m'?60:3600)}]];
function fmtSec(s){s=Math.round(s);if(s<60)return `${s} s`;const h=Math.floor(s/3600),m=Math.floor(s%3600/60),r=s%60;return h?(m?`${h} h ${m} min`:`${h} h`):(r?`${m} min ${r} s`:`${m} min`)}
function findTimers(text){const found=[];const t=String(text||'');
  for(const [re,fn] of TRES){re.lastIndex=0;let m;while((m=re.exec(t))){const a=m.index,b=a+m[0].length;if(found.some(x=>a<x.b&&b>x.a))continue;const sec=Math.round(fn(m));if(sec>=5&&sec<=48*3600)found.push({a,b,sec,label:fmtSec(sec)})}}
  return found.sort((x,y)=>x.a-y.a)}
function markTimers(text){const tm=findTimers(text);let out='',i=0;for(const x of tm){out+=esc(text.slice(i,x.a))+`<mark class="tm">${esc(text.slice(x.a,x.b))}</mark>`;i=x.b}return out+esc(text.slice(i))}

/* ================= hoja modal ================= */
let sheetBusy=false;
function openSheet(html,mount){const sc=$('#scrim'),sh=$('#sheet');sh.innerHTML=html;sc.hidden=false;sh.scrollTop=0;document.body.classList.add('lock');requestAnimationFrame(()=>sc.classList.add('on'));Nav.sync();mount&&mount(sh)}
function closeSheet(force){if(sheetBusy&&!force){Nav.sync();return}sheetBusy=false;const sc=$('#scrim');sc.classList.remove('on');sc.hidden=true;$('#sheet').innerHTML='';unlock();Nav.sync()}
function unlock(){if($('#scrim').hidden&&$('#cam').hidden&&$('#ck').hidden&&($('#scan')?.hidden??true))document.body.classList.remove('lock')}
$('#scrim').addEventListener('click',e=>{if(e.target.id==='scrim'||e.target.closest('[data-close]'))closeSheet()});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('#scrim').hidden&&$('#cam').hidden&&$('#ck').hidden&&($('#scan')?.hidden??true))closeSheet()});
const head=t=>`<div class="sh-head"><h2>${esc(t)}</h2><button type="button" class="x" data-close aria-label="Cerrar">${ic('x')}</button></div>`;
function confirmFoot(foot,q,yes,fn){const old=foot.innerHTML;foot.innerHTML=`<span style="font-weight:700">${esc(q)}</span><span class="sp"></span><button type="button" class="btn" data-no>Cancelar</button><button type="button" class="btn warn" data-yes>${esc(yes)}</button>`;
  foot.querySelector('[data-no]').onclick=()=>{foot.innerHTML=old;foot.dispatchEvent(new Event('restore'))};foot.querySelector('[data-yes]').onclick=fn}

/* ================= cabecera ================= */
function renderTop(){const n=S.list.length;if(!S.loaded)return;
  const p=S.list.filter(r=>r.estado==='probar').length,f=S.list.filter(r=>r.favorita).length;
  $('#stats').textContent=n?[plural(n,'receta','recetas'),f?plural(f,'favorita','favoritas'):'',p?`${p} por probar`:''].filter(Boolean).join(' · '):'Tu recetario, listo para estrenar'}

/* ================= recetario ================= */
function filtered(){const q=norm(S.q),words=q?q.split(/\s+/):[];
  const L=S.list.filter(r=>{
    if(S.fil==='fav'&&!r.favorita)return false;
    if(S.fil==='probar'&&r.estado!=='probar')return false;
    if(S.fil==='pend'&&!r.pendiente)return false;
    if(S.cat&&r.categoria!==S.cat)return false;
    if(S.tag&&!(r.etiquetas||[]).some(t=>norm(t)===norm(S.tag)))return false;
    if(words.length){const hay=norm([r.titulo,r.descripcion,(r.ingredientes||[]).join(' '),(r.etiquetas||[]).join(' '),r.categoria,r.origen?.nombre].join(' '));return words.every(w=>hay.includes(w))}
    return true});
  const T=(a,b)=>coll.compare(a.titulo||'',b.titulo||'');
  const by={reciente:(a,b)=>(b.creado||0)-(a.creado||0)||T(a,b),titulo:T,cocinada:(a,b)=>(b.hechas?.length||0)-(a.hechas?.length||0)||T(a,b),
    olvidada:(a,b)=>(lastMade(a)||'9999').localeCompare(lastMade(b)||'9999')||T(a,b),valoracion:(a,b)=>(b.valoracion||0)-(a.valoracion||0)||T(a,b),tiempo:(a,b)=>(totalMin(a)||1e9)-(totalMin(b)||1e9)||T(a,b)};
  return L.sort(by[S.sort]||by.reciente)}
function allTags(){const m=new Map();for(const r of S.list)for(const t of r.etiquetas||[]){const k=norm(t);if(!k)continue;const o=m.get(k)||{t,n:0};o.n++;m.set(k,o)}return [...m.values()].sort((a,b)=>b.n-a.n||coll.compare(a.t,b.t))}
function card(r){const t=totalMin(r);
  return `<button type="button" class="rc" data-id="${esc(r.id)}">${photo(r,'',true)}<span class="rt">${esc(r.titulo||'Sin título')}</span><span class="rm">${t?`<span>${ic('clock')}${esc(fmtMin(t))}</span>`:''}${r.raciones?`<span>${ic('users')}${esc(r.raciones)}</span>`:''}${stars(r.valoracion)}</span></button>`}
const EMPTY_SVG=`<svg viewBox="0 0 240 130" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M14 112h212"/><path d="M52 112c0-30 22-52 52-52s52 22 52 52"/><path d="M98 60v-6h12v6"/><path d="M70 92c6-12 16-20 30-22"/><path d="M178 112V58M172 58h12M178 58c0-10 8-16 8-26M178 32c0 10-8 16-8 26"/><path d="M28 112V78c0-5 4-8 8-8s8 3 8 8v34"/><path d="M196 112c4-14 10-22 18-26" stroke-dasharray="5 6"/><path d="M118 40c-4-6 4-10 0-16M134 40c-4-6 4-10 0-16" stroke-dasharray="3 5"/></svg>`;
function renderList(){
  const fc=$('#fchips');const hasPend=S.list.some(r=>r.pendiente);if(S.fil==='pend'&&!hasPend)S.fil='all';
  fc.innerHTML=FILS.filter(f=>f[0]!=='pend'||hasPend).map(([k,l,i])=>`<button type="button" class="chip" data-fil="${k}" aria-pressed="${S.fil===k}">${i?ic(i):''}${l}</button>`).join('');
  const cats=CATS.filter(c=>S.list.some(r=>r.categoria===c));if(S.cat&&!cats.includes(S.cat))S.cat='';
  $('#fcat').innerHTML=`<option value="">Categoría</option>`+cats.map(c=>`<option ${S.cat===c?'selected':''}>${esc(c)}</option>`).join('');
  const tags=allTags();if(S.tag&&!tags.some(t=>norm(t.t)===norm(S.tag)))S.tag='';$('#ftagw').hidden=!tags.length;
  $('#ftag').innerHTML=`<option value="">Etiqueta</option>`+tags.map(t=>`<option value="${esc(t.t)}" ${norm(S.tag)===norm(t.t)?'selected':''}>${esc(t.t)} (${t.n})</option>`).join('');
  $('#fsort').innerHTML=SORTS.map(([k,l])=>`<option value="${k}" ${S.sort===k?'selected':''}>${l}</option>`).join('');
  const el=$('#list');$('#tools').hidden=!S.list.length;
  if(!S.loaded){el.innerHTML='';$('#count').textContent='';return}
  if(!S.list.length){$('#count').textContent='';el.innerHTML=`<div class="empty">${EMPTY_SVG}<h2>Tu recetario está vacío</h2><p>Apunta tus recetas de siempre, guarda las que encuentres en webs o pega el texto que te pasaron por mensaje.</p><div class="trow"><button type="button" class="btn pri" data-add="form">${ic('pen')}Escribir una receta</button><button type="button" class="btn" data-add="link">${ic('link')}Desde un enlace</button><button type="button" class="btn" data-add="paste">${ic('paste')}Pegar texto</button><button type="button" class="btn" data-add="pdf">${ic('file')}Desde un PDF</button></div></div>`;return}
  const L=filtered();const any=S.q||S.fil!=='all'||S.cat||S.tag;
  $('#count').textContent=any?`${plural(L.length,'receta','recetas')} de ${S.list.length}`:plural(S.list.length,'receta','recetas');
  el.innerHTML=L.length?`<div class="grid">${L.map(card).join('')}</div>`:`<div class="empty"><h2>No hay recetas así</h2><p>Prueba con otra palabra o quita los filtros.</p><div class="trow"><button type="button" class="btn" id="clrf">Quitar filtros</button></div></div>`}
function clearF(){S.q='';S.fil='all';S.cat='';S.tag='';$('#q').value='';renderList()}
$('#list').addEventListener('click',e=>{const c=e.target.closest('.rc');if(c){openDetail(c.dataset.id);return}if(e.target.closest('#clrf')){clearF();return}
  const a=e.target.closest('[data-add]');if(a)({form:()=>recipeForm(),link:()=>linkSheet(),paste:()=>pasteSheet(),pdf:()=>pdfSheet()})[a.dataset.add]()});
$('#fchips').addEventListener('click',e=>{const b=e.target.closest('[data-fil]');if(!b)return;S.fil=b.dataset.fil;renderList()});
let qT;$('#q').addEventListener('input',e=>{clearTimeout(qT);qT=setTimeout(()=>{S.q=e.target.value;renderList()},120)});
$('#fcat').addEventListener('change',e=>{S.cat=e.target.value;renderList()});
$('#ftag').addEventListener('change',e=>{S.tag=e.target.value;renderList()});
$('#fsort').addEventListener('change',e=>{S.sort=e.target.value;LS.set('sort',S.sort);renderList()});

/* ================= ficha de receta ================= */
function multOpts(){return [.5,1,1.5,2,3,4]}
function openDetail(id,keepF){const r=store.recipes[id];if(!r||r.deleted)return;
  let serv=r.raciones||null,mi=1;const ms=multOpts();
  if(keepF){if(r.raciones)serv=Math.max(1,Math.round(r.raciones*keepF));else{const k=ms.indexOf(keepF);if(k>=0)mi=k}}
  const fac=()=>r.raciones?serv/r.raciones:ms[mi];
  const t=totalMin(r),orig=r.origen||{};const made=r.hechas||[];
  const pills=[t?`<li>${ic('clock')}${esc(fmtMin(t))}${r.tPrep&&r.tCoc?` <span style="font-weight:600;color:var(--mute)">(${esc(fmtMin(r.tPrep))} + ${esc(fmtMin(r.tCoc))} al fuego)</span>`:''}</li>`:'',
    r.dificultad?`<li>${ic('flame')}${esc(r.dificultad)}</li>`:'',r.categoria?`<li>${esc(r.categoria)}</li>`:''].filter(Boolean).join('');
  const oname=orig.nombre||(orig.url?(()=>{try{return new URL(orig.url).hostname.replace(/^www\./,'')}catch(e){return ''}})():'');
  const otxt={web:'De',libro:'Del libro',familia:'Receta de',propia:'Invención propia',otro:'De'}[orig.tipo]||'De';
  const src=orig.tipo==='propia'&&!oname?`<p class="src">Invención propia</p>`:oname||okUrl(orig.url)?`<p class="src">${esc(otxt)} ${okUrl(orig.url)?`<a href="${esc(orig.url)}" target="_blank" rel="noopener">${esc(oname||'la web original')} ↗</a>`:`<b>${esc(oname)}</b>`}${orig.autor?` · ${esc(orig.autor)}`:''}</p>`:'';
  const ings=r.ingredientes||[],steps=r.pasos||[];
  const html=head(r.titulo||'Sin título')+`<div>
    ${photoSrc(r)?photo(r,'hero'):''}
    ${r.descripcion?`<p class="desc">${esc(r.descripcion)}</p>`:''}
    ${pills?`<ul class="pills">${pills}</ul>`:''}
    ${src}
    <div class="rrow"><div class="sin" role="group" aria-label="Valoración">${[1,2,3,4,5].map(i=>`<button type="button" data-v="${i}" class="${i<=(r.valoracion||0)?'on':''}" aria-label="${i} de 5">★</button>`).join('')}</div>
      <button type="button" class="hbtn" id="dfav" aria-pressed="${!!r.favorita}">${ic('heart')}${r.favorita?'Favorita':'Marcar favorita'}</button></div>
    <p class="cooked">${made.length?`Cocinada ${made.length===1?'una vez':made.length+' veces'} · la última, el ${esc(fmtD(lastMade(r)))}`:r.estado==='probar'?'Aún no la has probado.':'Aún no has apuntado cuándo la cocinas.'}</p>
    ${r.pendiente?`<div class="box" style="margin-top:16px"><h3>Por completar</h3><p class="hint" style="font-size:15px">${okUrl(orig.url)?'Guardaste el enlace pero aún no se ha leído la receta.':'A esta receta le faltan los ingredientes o los pasos.'}</p><div class="trow">${okUrl(orig.url)?`<button type="button" class="btn pri" id="dread">${ic('link')}Leer la receta del enlace</button>`:''}<button type="button" class="btn" id="dfill">${ic('pen')}Completar a mano</button></div></div>`:''}
    <div class="cta" style="margin-top:18px">${steps.length?`<button type="button" class="btn pri big" id="dcook">${ic('chef')}Empezar a cocinar</button>`:''}<button type="button" class="btn" id="dmenu" style="margin-top:10px">${ic('cal')}Añadir al menú</button></div>
    ${ings.length?`<div class="sec"><h3>Ingredientes</h3><div class="stepper"><button type="button" id="dminus" aria-label="Menos">−</button><output id="dserv"></output><button type="button" id="dplus" aria-label="Más">+</button></div></div><ul class="ings" id="dings"></ul>`:''}
    ${steps.length?`<div class="sec"><h3>Preparación</h3></div><ol class="steps">${steps.map(s=>isHd(s)?`<li class="hd">${esc(hdTxt(s))}</li>`:`<li>${markTimers(s)}</li>`).join('')}</ol>`:''}
    ${r.proximaVez?`<div class="sec"><h3>La próxima vez…</h3></div><p class="next">${esc(r.proximaVez)}</p>`:''}
    ${r.notas?`<div class="sec"><h3>Notas</h3></div><p class="notes">${esc(r.notas)}</p>`:''}
    ${(r.etiquetas||[]).length?`<div class="tagrow">${r.etiquetas.map(t=>`<span class="tag">${esc(t)}</span>`).join('')}</div>`:''}
  </div><div class="sh-foot"><button type="button" class="btn" id="dedit">${ic('pen')}Editar</button><button type="button" class="btn" id="dshare" aria-label="Compartir">${ic('share')}<span class="nar">Compartir</span></button><span class="sp"></span><button type="button" class="btn ${made.includes(today())?'':'ok'}" id="dmade" ${made.includes(today())?'disabled':''}>${ic('check')}${made.includes(today())?'Apuntada hoy':'Cocinada hoy'}</button></div>`;
  openSheet(html,sh=>{
    const upd=()=>{const ul=sh.querySelector('#dings');if(!ul)return;const f=fac();
      ul.innerHTML=ings.map(s=>isHd(s)?`<li class="hd">${esc(hdTxt(s))}</li>`:`<li><span>${ingHTML(s,f)}</span></li>`).join('');
      sh.querySelector('#dserv').textContent=r.raciones?plural(serv,'ración','raciones'):(ms[mi]===1?'Receta ×1':`Receta ×${fmtNum(ms[mi])}`);
      sh.querySelector('#dminus').disabled=r.raciones?serv<=1:mi<=0;sh.querySelector('#dplus').disabled=r.raciones?serv>=60:mi>=ms.length-1};
    upd();
    sh.querySelector('#dminus')?.addEventListener('click',()=>{if(r.raciones)serv=Math.max(1,serv-1);else mi=Math.max(0,mi-1);upd()});
    sh.querySelector('#dplus')?.addEventListener('click',()=>{if(r.raciones)serv=Math.min(60,serv+1);else mi=Math.min(ms.length-1,mi+1);upd()});
    sh.querySelectorAll('.sin button').forEach(b=>b.addEventListener('click',()=>{const v=+b.dataset.v===(r.valoracion||0)?0:+b.dataset.v;patchRec(id,{valoracion:v});sh.querySelectorAll('.sin button').forEach(x=>x.classList.toggle('on',+x.dataset.v<=v))}));
    sh.querySelector('#dfav').addEventListener('click',e=>{const v=!store.recipes[id].favorita;patchRec(id,{favorita:v});e.currentTarget.setAttribute('aria-pressed',v);e.currentTarget.innerHTML=ic('heart')+(v?'Favorita':'Marcar favorita')});
    sh.querySelector('#dcook')?.addEventListener('click',()=>Cook.open(id,fac()));
    sh.querySelector('#dmenu').addEventListener('click',()=>{if(typeof planSheet==='function')planSheet({rid:id});else toast('El menú semanal aún no está disponible.')});
    sh.querySelector('#dedit').addEventListener('click',()=>recipeForm(store.recipes[id]));
    sh.querySelector('#dfill')?.addEventListener('click',()=>recipeForm(store.recipes[id]));
    sh.querySelector('#dread')?.addEventListener('click',()=>reimport(id));
    sh.querySelector('#dshare').addEventListener('click',()=>shareRecipe(store.recipes[id],fac()));
    sh.querySelector('#dmade').addEventListener('click',()=>{markMade(id);openDetail(id,fac())})})}
function markMade(id){const r=store.recipes[id];if(!r)return;const h=(r.hechas||[]).filter(d=>d!==today());h.push(today());patchRec(id,{hechas:h,estado:''});toast('Apuntado: la has cocinado hoy')}
function recipeText(r,f=1){const out=[r.titulo||'Receta'];const meta=[];
  if(r.raciones)meta.push(`Para ${plural(Math.round(r.raciones*f),'ración','raciones')}`);else if(f!==1)meta.push(`Receta ×${fmtNum(f)}`);
  const t=totalMin(r);if(t)meta.push(`Tiempo: ${fmtMin(t)}`);if(meta.length)out.push(meta.join(' · '));
  if(r.ingredientes?.length){out.push('','INGREDIENTES');for(const s of r.ingredientes)out.push(isHd(s)?`\n${hdTxt(s)}:`:`- ${ingText(s,f)}`)}
  if(r.pasos?.length){out.push('','PREPARACIÓN');let n=0;for(const s of r.pasos)out.push(isHd(s)?`\n${hdTxt(s)}:`:`${++n}. ${s}`)}
  if(r.proximaVez)out.push('','La próxima vez: '+r.proximaVez);
  if(okUrl(r.origen?.url))out.push('','Fuente: '+r.origen.url);
  return out.join('\n')}
async function shareRecipe(r,f){const text=recipeText(r,f);
  if(navigator.share){try{await navigator.share({title:r.titulo||'Receta',text});return}catch(e){if(e?.name==='AbortError')return}}
  try{await navigator.clipboard.writeText(text);toast('Receta copiada: pégala donde quieras')}catch(e){download(`${(r.titulo||'receta').replace(/[^\p{L}\p{N} _-]/gu,'').trim()||'receta'}.txt`,text,'text/plain;charset=utf-8')}}

/* ================= formulario de receta ================= */
function recipeForm(r,preset={}){const isNew=!r;const d={titulo:'',descripcion:'',categoria:'',dificultad:'',raciones:'',tPrep:'',tCoc:'',tTotal:'',ingredientes:[],pasos:[],etiquetas:[],origen:{tipo:'',nombre:'',url:''},valoracion:0,favorita:false,estado:'',notas:'',proximaVez:'',foto:null,fotoUrl:'',...(r||{}),...preset};
  d.origen={tipo:'',nombre:'',url:'',...(r?.origen||{}),...(preset.origen||{})};
  let foto=d.foto,fotoUrl=d.fotoUrl,val=+d.valoracion||0;
  const tagSug=()=>{const have=new Set(lines(String($('#ftags')?.value||'').replace(/,/g,'\n')).map(norm));const pool=[...allTags().map(t=>t.t),...TAGS0];const seen=new Set();
    return pool.filter(t=>{const k=norm(t);if(have.has(k)||seen.has(k))return false;seen.add(k);return true}).slice(0,12)};
  const html=head(isNew?(preset.titulo?'Revisa la receta':'Nueva receta'):'Editar receta')+`<form id="rf" novalidate>
    ${preset._from?`<p class="note" style="margin-bottom:16px">${esc(preset._from)}</p>`:''}
    <div class="f" style="margin-bottom:16px"><span>Foto</span><div class="pick"><div id="fpv"></div><div class="trow"><button type="button" class="btn" id="fcam">${ic('camera')}Hacer foto</button><label class="btn">${ic('up')}Subir<input type="file" accept="image/*" class="vh" id="ffile"></label><button type="button" class="btn" id="fdel">Quitar</button></div></div></div>
    <div class="fg">
      <label class="f full"><span>Nombre de la receta *</span><input id="ftit" required maxlength="160" value="${esc(d.titulo)}" placeholder="Por ejemplo: Tortilla de patatas de mi madre"></label>
      <label class="f full"><span>Descripción (opcional)</span><textarea id="fdesc" rows="2" maxlength="600" style="min-height:60px">${esc(d.descripcion)}</textarea></label>
      <label class="f"><span>Categoría</span><select id="fcatg"><option value="">—</option>${CATS.map(c=>`<option ${d.categoria===c?'selected':''}>${esc(c)}</option>`).join('')}</select></label>
      <label class="f"><span>Raciones</span><input id="frac" type="number" inputmode="numeric" min="1" max="60" value="${esc(d.raciones||'')}" placeholder="4"></label>
      <div class="f full"><span class="lbl">Dificultad</span><div class="opts">${DIFS.map(x=>`<label class="opt"><input type="radio" name="fdif" value="${x}" ${d.dificultad===x?'checked':''}><span>${x}</span></label>`).join('')}</div></div>
    </div>
    <fieldset class="fs"><legend>Tiempos (en minutos)</legend><div class="fg3">
      <label class="f"><span>Preparación</span><input id="ftp" type="number" inputmode="numeric" min="0" value="${esc(d.tPrep||'')}"></label>
      <label class="f"><span>Al fuego / horno</span><input id="ftc" type="number" inputmode="numeric" min="0" value="${esc(d.tCoc||'')}"></label>
      <label class="f"><span>Total</span><input id="ftt" type="number" inputmode="numeric" min="0" value="${esc(d.tTotal||'')}"></label></div>
      <p class="hint">Si dejas el total vacío, se suman los otros dos.</p></fieldset>
    <fieldset class="fs"><legend>Ingredientes</legend>
      <label class="f"><span class="vh">Ingredientes</span><textarea id="fing" rows="8" placeholder="200 g de harina&#10;3 huevos&#10;1/2 cucharadita de sal&#10;&#10;Para la salsa:&#10;1 cebolla">${esc((d.ingredientes||[]).join('\n'))}</textarea></label>
      <p class="hint">Uno por línea, con la cantidad delante para que se recalcule al cambiar las raciones. Para separar partes, escribe una línea que termine en dos puntos, como «Para la salsa:».</p></fieldset>
    <fieldset class="fs"><legend>Preparación</legend>
      <label class="f"><span class="vh">Pasos</span><textarea id="fpas" rows="9" placeholder="Pela y corta las patatas en láminas finas.&#10;Fríelas a fuego medio durante 20 minutos.">${esc((d.pasos||[]).join('\n'))}</textarea></label>
      <p class="hint">Un paso por línea. Si un paso dice cuánto tiempo («hornea 25 minutos»), el modo cocinar te ofrecerá el temporizador.</p></fieldset>
    <fieldset class="fs"><legend>Más detalles</legend>
      <label class="f"><span>Etiquetas (separadas por comas)</span><input id="ftags" value="${esc((d.etiquetas||[]).join(', '))}" placeholder="vegetariana, al horno" autocomplete="off"></label>
      <div class="tsug" id="ftsug"></div>
      <div class="fg">
        <label class="f"><span>Origen</span><select id="fot"><option value="">—</option>${ORIGS.map(([k,l])=>`<option value="${k}" ${d.origen.tipo===k?'selected':''}>${l}</option>`).join('')}</select></label>
        <label class="f"><span id="fonl">De dónde sale</span><input id="fon" maxlength="160" value="${esc(d.origen.nombre||'')}"></label>
        <label class="f full"><span>Enlace (opcional)</span><input id="fou" type="url" inputmode="url" value="${esc(d.origen.url||'')}" placeholder="https://…"></label>
      </div>
      <div class="f"><span class="lbl">Valoración</span><div class="sin" id="fval">${[1,2,3,4,5].map(i=>`<button type="button" data-v="${i}" aria-label="${i} de 5">★</button>`).join('')}</div></div>
      <label class="sw"><input type="checkbox" id="ffav" ${d.favorita?'checked':''}>Favorita</label>
      <label class="sw"><input type="checkbox" id="fprob" ${d.estado==='probar'?'checked':''}>Aún no la he probado</label>
      <label class="f"><span>La próxima vez…</span><textarea id="fnext" rows="2" placeholder="Menos sal, horno 10 minutos menos…">${esc(d.proximaVez)}</textarea></label>
      <label class="f"><span>Notas</span><textarea id="fnot" rows="3">${esc(d.notas)}</textarea></label>
    </fieldset>
    <p class="err" id="ferr" role="alert"></p>
    <div class="sh-foot" id="ffoot">${isNew?'':`<button type="button" class="btn" id="fdelr">Eliminar</button>`}<span class="sp"></span><button type="button" class="btn" data-close>Cancelar</button><button type="submit" class="btn pri">${ic('check')}Guardar</button></div></form>`;
  openSheet(html,sh=>{
    const pv=()=>{sh.querySelector('#fpv').innerHTML=photo({...d,foto,fotoUrl});sh.querySelector('#fdel').hidden=!(foto||fotoUrl)};pv();
    const setPhoto=u=>{foto=u;fotoUrl='';pv()};
    sh.querySelector('#fcam').addEventListener('click',()=>Photo.camera(setPhoto));
    sh.querySelector('#ffile').addEventListener('change',e=>{const f=e.target.files[0];e.target.value='';if(f)Photo.fromFile(f,setPhoto)});
    sh.querySelector('#fdel').addEventListener('click',()=>{foto=null;fotoUrl='';pv()});
    const sv=()=>sh.querySelectorAll('#fval button').forEach(b=>b.classList.toggle('on',+b.dataset.v<=val));sv();
    sh.querySelectorAll('#fval button').forEach(b=>b.addEventListener('click',()=>{val=+b.dataset.v===val?0:+b.dataset.v;sv()}));
    const tg=sh.querySelector('#ftags');const ts=()=>{sh.querySelector('#ftsug').innerHTML=tagSug().map(t=>`<button type="button">+ ${esc(t)}</button>`).join('')};ts();
    tg.addEventListener('input',ts);
    sh.querySelector('#ftsug').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const t=b.textContent.replace(/^\+\s*/,'');tg.value=(tg.value.trim().replace(/,\s*$/,'')?tg.value.trim().replace(/,\s*$/,'')+', ':'')+t;ts()});
    const ot=sh.querySelector('#fot'),onl=sh.querySelector('#fonl'),on=sh.querySelector('#fon');
    const oph=()=>{const k=ot.value;onl.textContent={web:'Nombre de la web',libro:'Libro y página',familia:'¿De quién?',propia:'Nota (opcional)',otro:'De dónde sale'}[k]||'De dónde sale';on.placeholder={web:'Directo al Paladar',libro:'1080 recetas de cocina, p. 214',familia:'La abuela Carmen'}[k]||''};oph();ot.addEventListener('change',oph);
    const tp=sh.querySelector('#ftp'),tc=sh.querySelector('#ftc'),ttt=sh.querySelector('#ftt');const tph=()=>{const s=(+tp.value||0)+(+tc.value||0);ttt.placeholder=s?String(s):''};tph();tp.addEventListener('input',tph);tc.addEventListener('input',tph);
    sh.querySelector('#fdelr')?.addEventListener('click',()=>confirmFoot(sh.querySelector('#ffoot'),'¿Eliminar esta receta?','Eliminar',()=>{delRec(r.id);closeSheet(true);toast('Receta eliminada')}));
    sh.querySelector('#rf').addEventListener('submit',e=>{e.preventDefault();const err=sh.querySelector('#ferr');
      const titulo=sh.querySelector('#ftit').value.trim();if(!titulo){err.textContent='Ponle un nombre a la receta.';sh.querySelector('#ftit').focus();return}
      const num=(s,max)=>{const n=Math.round(+s.value);return n>0?Math.min(n,max):null};
      const ingredientes=lines(sh.querySelector('#fing').value),pasos=lines(sh.querySelector('#fpas').value);
      const url=sh.querySelector('#fou').value.trim();if(url&&!/^https?:\/\//i.test(url)){err.textContent='El enlace tiene que empezar por https://';sh.querySelector('#fou').focus();return}
      const seen=new Set();const etiquetas=sh.querySelector('#ftags').value.split(',').map(s=>s.trim().replace(/\s+/g,' ')).filter(s=>{const k=norm(s);if(!k||seen.has(k))return false;seen.add(k);return true}).slice(0,20);
      const rec={...(r||{}),titulo,descripcion:sh.querySelector('#fdesc').value.trim(),categoria:sh.querySelector('#fcatg').value,dificultad:sh.querySelector('[name=fdif]:checked')?.value||'',
        raciones:num(sh.querySelector('#frac'),60),tPrep:num(tp,10000),tCoc:num(tc,10000),tTotal:num(ttt,10000),ingredientes,pasos,etiquetas,
        origen:{...(r?.origen||{}),...(preset.origen||{}),tipo:ot.value,nombre:on.value.trim(),url:url.replace(/^http:\/\//i,'https://')},valoracion:val,favorita:sh.querySelector('#ffav').checked,
        estado:sh.querySelector('#fprob').checked?'probar':'',notas:sh.querySelector('#fnot').value.trim(),proximaVez:sh.querySelector('#fnext').value.trim(),
        foto:foto||null,fotoUrl:foto?'':(fotoUrl||''),pendiente:!(ingredientes.length&&pasos.length)&&!!(r?.pendiente||preset.pendiente),hechas:r?.hechas||[],creado:r?.creado||Date.now()};
      delete rec._from;const saved=saveRec(rec);closeSheet(true);toast(isNew?'Receta guardada':'Cambios guardados');openDetail(saved.id)})})}

/* ================= añadir: escribir, enlace, texto ================= */
function addSheet(){openSheet(head('Añadir receta')+`<div class="addopts">
  <button type="button" class="addopt" data-a="form"><span class="ico">${ic('pen')}</span><span><b>Escribirla</b><small>Rellena la ficha a mano: ingredientes, pasos, foto…</small></span></button>
  <button type="button" class="addopt" data-a="link"><span class="ico">${ic('link')}</span><span><b>Desde un enlace</b><small>Pega la dirección de una web de recetas y la app rellena la ficha.</small></span></button>
  <button type="button" class="addopt" data-a="paste"><span class="ico">${ic('paste')}</span><span><b>Pegar el texto</b><small>Copia una receta de un mensaje, un correo o Instagram y pégala aquí.</small></span></button>
  <button type="button" class="addopt" data-a="pdf"><span class="ico">${ic('file')}</span><span><b>Desde un PDF</b><small>Sube un PDF con una o varias recetas y las separo para que elijas cuáles guardar.</small></span></button>
  </div><p class="hint">En el móvil también puedes mandar una receta a Ñam Ñam desde Chrome con «Compartir».</p>`,sh=>{
  sh.querySelectorAll('[data-a]').forEach(b=>b.addEventListener('click',()=>({form:()=>recipeForm(),link:()=>linkSheet(),paste:()=>pasteSheet(),pdf:()=>pdfSheet()})[b.dataset.a]()))})}
$('#fab').addEventListener('click',()=>FABS[S.tab]?.fn());

const lectorUrl=()=>((CFG.lectorUrl||'').trim()||LS.get('lector','')).replace(/\/+$/,'');
async function viaLector(url,ms=15000){const base=lectorUrl();if(!base){const e=new Error('nolector');e.code='nolector';throw e}
  const c=new AbortController();const t=setTimeout(()=>c.abort(),ms);
  try{const r=await fetch(base+'/?url='+encodeURIComponent(url),{signal:c.signal});if(!r.ok){const e=new Error('http '+r.status);e.code='http';e.status=r.status;throw e}return r}
  catch(e){if(e.code)throw e;const x=new Error('net');x.code=e.name==='AbortError'?'timeout':'net';throw x}finally{clearTimeout(t)}}
function loadImg(blob){return new Promise((res,rej)=>{const u=URL.createObjectURL(blob);const im=new Image();im.onload=()=>{res(im);setTimeout(()=>URL.revokeObjectURL(u),0)};im.onerror=()=>{URL.revokeObjectURL(u);rej(new Error('img'))};im.src=u})}
function cover43(im,W=640,H=480){const w=im.naturalWidth||im.videoWidth||im.width,h=im.naturalHeight||im.videoHeight||im.height;const k=Math.max(W/w,H/h);const c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d');g.imageSmoothingQuality='high';g.drawImage(im,(W-w*k)/2,(H-h*k)/2,w*k,h*k);return c.toDataURL('image/jpeg',.72)}
async function imgViaLector(u){const r=await viaLector(u,15000);if(!/^image\//.test(r.headers.get('content-type')||''))throw new Error('noimg');return cover43(await loadImg(await r.blob()))}
async function readRecipe(url){const r=await viaLector(url);const ct=r.headers.get('content-type')||'';if(!/html|xml|text\/plain/.test(ct)){const e=new Error('notpage');e.code='notpage';throw e}
  const html=await r.text();const rec=parseRecipeHTML(html,r.headers.get('x-final-url')||url);
  if(rec.fotoUrl){try{rec.foto=await imgViaLector(rec.fotoUrl);rec.fotoUrl=''}catch(e){}}
  return rec}
const errTxt=e=>({nolector:'Falta activar el lector de enlaces.',http:e?.status===403?'Esa web no deja leer sus recetas desde fuera.':e?.status===404?'Esa página no existe (error 404).':`La web ha respondido con un error (${e?.status}).`,timeout:'La web ha tardado demasiado en responder.',net:'No he podido conectar. ¿Tienes conexión?',notpage:'Ese enlace no es una página web.'})[e?.code]||'No he podido leer esa página.';
function hostOf(u){try{return new URL(u).hostname.replace(/^www\./,'')}catch(e){return ''}}
function linkSheet(url='',opt={}){
  openSheet(head('Receta desde un enlace')+`<form id="lf" novalidate><label class="f"><span>Dirección de la receta</span><input id="lurl" type="url" inputmode="url" placeholder="https://www.ejemplo.com/receta" value="${esc(url)}" autocomplete="off"></label>
    <p class="hint" style="margin-top:8px">Funciona con la mayoría de webs y blogs de recetas. Después podrás revisarla antes de guardarla.</p>
    <p class="amsg" id="lmsg" aria-live="polite" style="margin:14px 0 0"></p>
    <div class="sh-foot"><button type="button" class="btn" id="lsave" hidden>${ic('down')}Guardar el enlace para después</button><span class="sp"></span><button type="submit" class="btn pri" id="lgo">${ic('link')}Leer la receta</button></div></form>`,sh=>{
    const inp=sh.querySelector('#lurl'),msg=sh.querySelector('#lmsg'),go=sh.querySelector('#lgo'),save=sh.querySelector('#lsave');
    const getUrl=()=>{const m=/https?:\/\/[^\s"'<>]+/i.exec(inp.value.trim());return m?m[0].replace(/[).,;]+$/,''):''};
    save.addEventListener('click',()=>{const u=getUrl();if(!u)return;const rec=saveRec({titulo:(opt.title||'').trim()||`Receta de ${hostOf(u)}`,origen:{tipo:'web',nombre:hostOf(u),url:u},ingredientes:[],pasos:[],etiquetas:[],estado:'probar',pendiente:true,hechas:[],creado:Date.now()});closeSheet(true);toast('Enlace guardado. Complétala cuando quieras.');openDetail(rec.id)});
    const run=async()=>{const u=getUrl();if(!u){msg.innerHTML='<span class="err">Pega una dirección que empiece por https://</span>';inp.focus();return}
      if(!lectorUrl()){msg.innerHTML=`<span class="note" style="display:block">Para leer recetas de otras webs hace falta activar antes el lector de enlaces (está en Ajustes). Mientras tanto, puedes guardar el enlace y completarla después.</span>`;save.hidden=false;return}
      go.disabled=true;sheetBusy=true;msg.innerHTML=`<span class="spin"></span>Leyendo la receta de ${esc(hostOf(u))}…`;
      try{const rec=await readRecipe(u);sheetBusy=false;
        if(!rec.ingredientes.length&&!rec.pasos.length){go.disabled=false;msg.innerHTML=`<span class="err">En esa página no encuentro una receta con ingredientes y pasos.</span> Puedes guardar el enlace y completarla a mano.`;save.hidden=false;return}
        recipeForm(null,{...rec,_from:rec.pendiente?'He leído parte de la receta: revisa lo que falta antes de guardar.':`Receta leída de ${hostOf(u)}. Revísala y guárdala.`})}
      catch(e){sheetBusy=false;go.disabled=false;msg.innerHTML=`<span class="err">${esc(errTxt(e))}</span>`;save.hidden=false}};
    sh.querySelector('#lf').addEventListener('submit',e=>{e.preventDefault();run()});
    if(opt.auto&&getUrl())run();else setTimeout(()=>inp.focus(),250)})}
async function reimport(id){const r=store.recipes[id];const u=r?.origen?.url;if(!okUrl(u))return;
  if(!lectorUrl()){toast('Activa antes el lector de enlaces en Ajustes',{label:'Ajustes',fn:settingsSheet});return}
  toast('Leyendo la receta…');try{const rec=await readRecipe(u);if(!rec.ingredientes.length&&!rec.pasos.length)throw Object.assign(new Error('x'),{code:'empty'});
    const keep={id:r.id,hechas:r.hechas,creado:r.creado,favorita:r.favorita,valoracion:r.valoracion,notas:r.notas,proximaVez:r.proximaVez};
    recipeForm(r,{...rec,...keep,foto:r.foto||rec.foto,fotoUrl:r.foto?'':(rec.fotoUrl||r.fotoUrl||''),pendiente:rec.pendiente,_from:'Receta leída del enlace. Revísala y guárdala.'})}
  catch(e){toast(e.code==='empty'?'En esa página no encuentro la receta.':errTxt(e))}}
function pasteSheet(text=''){
  openSheet(head('Pegar el texto de una receta')+`<form id="pf" novalidate><label class="f"><span>Texto de la receta</span><textarea id="ptxt" rows="12" placeholder="Pega aquí la receta completa: nombre, ingredientes y pasos.">${esc(text)}</textarea></label>
    <p class="hint" style="margin-top:8px">Si el texto tiene apartados como «Ingredientes» y «Preparación», los separo solos. Luego podrás revisarlo todo.</p>
    <div class="sh-foot"><span class="sp"></span><button type="button" class="btn" data-close>Cancelar</button><button type="submit" class="btn pri">${ic('check')}Continuar</button></div></form>`,sh=>{
    sh.querySelector('#pf').addEventListener('submit',e=>{e.preventDefault();const t=sh.querySelector('#ptxt').value;if(!t.trim()){sh.querySelector('#ptxt').focus();return}
      const rec=parseRecipeText(t);recipeForm(null,{...rec,_from:'He separado el texto en ingredientes y pasos. Revisa que esté bien antes de guardar.'})});
    if(!text)setTimeout(()=>sh.querySelector('#ptxt').focus(),250)})}

/* ================= lectura de recetas: datos schema.org de la página o texto suelto ================= */
const CATMAP=[[/postre|dulce|tarta|bizcocho|galleta|helado|flan|pastel|reposter|chocolate|natillas|magdalena|cake|brownie|cookie|mousse|arroz con leche|torrija|roscon|turron|bunuelo|churro/,'Postres y dulces'],
  [/desayuno|merienda|tostada|porridge|smoothie|batido|tortita|crep|pancake|granola/,'Desayunos y meriendas'],
  [/ensalada/,'Ensaladas'],[/sopa|crema de|caldo|gazpacho|salmorejo|potaje|consome|cocido|puchero|vichyssoise/,'Sopas, cremas y caldos'],
  [/arroz|paella|risotto/,'Arroces'],[/pasta|espagueti|spaghetti|macarr|lasa|tallar|noqui|gnocchi|canelon|fideo|fideua|ravioli/,'Pastas'],
  [/legumbre|lenteja|garbanzo|alubia|judion|fabada|hummus|frijol/,'Legumbres'],[/huevo|tortilla|revuelto|frittata|quiche/,'Huevos'],
  [/pescado|marisco|merluza|bacalao|salmon|atun|gamba|langostin|calamar|pulpo|mejill|sepia|dorada|lubina|sardina|boqueron|rape|bonito|almeja/,'Pescados y mariscos'],
  [/carne|pollo|cerdo|ternera|cordero|solomillo|chuleta|hamburguesa|albondiga|pavo|conejo|costilla|entrecot|estofado|secreto|presa|lomo|pato/,'Carnes'],
  [/\bpan\b|panes|masa|pizza|empanada|focaccia|brioche|bollo|hojaldre/,'Panes y masas'],[/salsa|guarnicion|alino|vinagreta|mayonesa|alioli|pesto|chimichurri/,'Salsas y guarniciones'],
  [/bebida|coctel|zumo|limonada|sangria|licor|infusion|horchata/,'Bebidas'],
  [/aperitivo|entrante|tapa|picoteo|croqueta|\bdip\b|canape|pintxo|pincho|snack|hummus/,'Aperitivos y entrantes'],
  [/verdura|hortaliza|pisto|berenjena|calabac|espinaca|brocoli|coliflor|alcachofa|esparrago|pimiento|setas|champi|vegetal|menestra|calabaza/,'Verduras y hortalizas']];
function guessCat(...ss){for(const s of ss){const t=norm(s);if(!t)continue;for(const [re,c] of CATMAP)if(re.test(t))return c}return ''}
function txt(s){if(s==null)return '';s=String(s);if(/[<&]/.test(s)){const d=new DOMParser().parseFromString('<!doctype html><body>'+s.replace(/<br\s*\/?>/gi,'\n').replace(/<\/(p|li|div|h\d)>/gi,'\n'),'text/html');s=d.body.textContent||''}
  return s.replace(/[ \t ]+/g,' ').replace(/ *\n */g,'\n').replace(/\n{2,}/g,'\n').trim()}
const one=s=>txt(s).replace(/\s+/g,' ').trim();
function findRecipe(o,depth=0){if(!o||depth>8)return null;if(Array.isArray(o)){for(const x of o){const r=findRecipe(x,depth+1);if(r)return r}return null}
  if(typeof o!=='object')return null;const ts=[].concat(o['@type']||[]).map(x=>String(x).toLowerCase());if(ts.includes('recipe'))return o;
  for(const k of ['@graph','mainEntity','mainEntityOfPage','itemListElement','hasPart','item']){if(o[k]&&typeof o[k]==='object'){const r=findRecipe(o[k],depth+1);if(r)return r}}return null}
function imgOf(v){if(!v)return '';if(typeof v==='string')return v;if(Array.isArray(v)){for(const x of v){const u=imgOf(x);if(u)return u}return ''}return v.url||v.contentUrl||(typeof v['@id']==='string'&&/^https?:/.test(v['@id'])?v['@id']:'')}
const stripNum=s=>s.replace(/^\s*(?:paso\s*)?\d{1,2}\s*[.)º:\-–]\s+/i,'').trim();
function stepsOf(v,out=[]){if(!v)return out;
  if(typeof v==='string'){for(const s of txt(v).split('\n')){const x=stripNum(s);if(x)out.push(x)}return out}
  if(Array.isArray(v)){for(const x of v)stepsOf(x,out);return out}
  if(typeof v!=='object')return out;const ts=[].concat(v['@type']||[]).map(String);
  if(ts.includes('HowToSection')||(Array.isArray(v.itemListElement)&&!v.text)){const n=one(v.name);if(n)out.push(n.replace(/:?$/,':'));stepsOf(v.itemListElement,out);return out}
  const s=txt(v.text||v.name||v.description||'');for(const x of s.split('\n')){const y=stripNum(x);if(y)out.push(y)}return out}
function isoMin(s){const m=/^P(?:(\d+)D)?(?:T(?:(\d+(?:\.\d+)?)H)?(?:(\d+(?:\.\d+)?)M)?(?:(\d+(?:\.\d+)?)S)?)?$/i.exec(String(s||'').trim());if(!m)return null;
  const v=(+m[1]||0)*1440+(+m[2]||0)*60+(+m[3]||0)+(+m[4]||0)/60;return v>=1&&v<10000?Math.round(v):null}
function yieldN(y){const s=[].concat(y||[]).map(one).join(' ');const m=/(\d+)/.exec(s);const n=m?+m[1]:0;return n>=1&&n<=60?n:null}
function cleanIng(s){return one(s).replace(/^[^\p{L}\p{N}½¼¾⅓⅔⅛¿¡(]+/u,'').replace(/(\d)\s*(?:count|unit|units|ud|uds)\b\.?\s*/gi,'$1 ').replace(/^(\d+(?:[.,]\d+)?)(g|kg|ml|l|cl|gr)\b/i,'$1 $2').trim()}
function parseRecipeHTML(html,url){const doc=new DOMParser().parseFromString(html,'text/html');let R=null;
  for(const s of doc.querySelectorAll('script[type="application/ld+json" i]')){let j;try{j=JSON.parse(s.textContent.replace(/^\s*<!--|-->\s*$/g,'').replace(/[\u0000-\u001f]+/g,' '))}catch(e){continue}R=findRecipe(j);if(R)break}
  if(!R){const md=doc.querySelector('[itemtype*="schema.org/Recipe" i]');if(md){const ip=n=>[...md.querySelectorAll(`[itemprop~="${n}"]`)];const val=e=>e?(e.getAttribute('content')||e.getAttribute('datetime')||e.getAttribute('src')||e.textContent||''):'';
    R={name:val(ip('name')[0]),image:val(ip('image')[0]),description:val(ip('description')[0]),recipeYield:val(ip('recipeYield')[0]),prepTime:val(ip('prepTime')[0]),cookTime:val(ip('cookTime')[0]),totalTime:val(ip('totalTime')[0]),
      recipeIngredient:[...ip('recipeIngredient'),...ip('ingredients')].map(e=>e.textContent),recipeInstructions:ip('recipeInstructions').map(e=>e.innerHTML),recipeCategory:val(ip('recipeCategory')[0])}}}
  const meta=p=>doc.querySelector(`meta[property="${p}"],meta[name="${p}"]`)?.getAttribute('content')||'';
  R=R||{};const abs=u=>{try{return u?new URL(u,url).href:''}catch(e){return ''}};
  const titulo=one(R.name||meta('og:title')||doc.title||'').slice(0,160);
  const ingredientes=[].concat(R.recipeIngredient||R.ingredients||[]).map(cleanIng).filter(Boolean).slice(0,120);
  const pasos=stepsOf(R.recipeInstructions).slice(0,120);
  const site=one(meta('og:site_name'))||one([].concat(R.publisher||[])[0]?.name||'')||hostOf(url);
  const autor=one([].concat(R.author||[]).map(a=>typeof a==='string'?a:a?.name).filter(Boolean).join(', ')).slice(0,120);
  const seen=new Set();const kws=(Array.isArray(R.keywords)?R.keywords:String(R.keywords||'').split(',')).map(k=>one(k).toLowerCase()).filter(k=>k.length>2&&k.length<=24&&!/receta|recipe/.test(k)&&!seen.has(k)&&seen.add(k)).slice(0,4);
  const cat=guessCat([].concat(R.recipeCategory||[]).join(' '),titulo);
  let foto=abs(imgOf(R.image)||meta('og:image'));if(foto.startsWith('http:'))foto='https:'+foto.slice(5);
  let tPrep=isoMin(R.prepTime),tCoc=isoMin(R.cookTime);const tTotal=isoMin(R.totalTime);
  if(tTotal&&((tPrep||0)+(tCoc||0)>tTotal)){tPrep=null;tCoc=null}
  return {titulo,descripcion:one(R.description||meta('og:description')||'').slice(0,500),fotoUrl:okUrl(foto)?foto:'',raciones:yieldN(R.recipeYield),
    tPrep,tCoc,tTotal:tTotal&&tTotal!==(tPrep||0)+(tCoc||0)?tTotal:null,ingredientes,pasos,categoria:cat,etiquetas:kws,
    origen:{tipo:'web',nombre:site.slice(0,120),url,autor},estado:'probar',pendiente:!(ingredientes.length&&pasos.length)}}
/* wrapped: el texto viene de un PDF, con los párrafos partidos en líneas; se vuelven a unir */
function parseRecipeText(text,opt={}){
  const L=String(text||'').replace(/\r/g,'').split('\n').map(s=>s.replace(/[ \t ]+/g,' ').trim());
  const key=s=>norm(s).replace(/[^a-z ]/g,'').trim();
  const isIng=s=>s.length<45&&/^(ingredientes?|ingredients|necesitas|lo que necesitas)\b/.test(key(s));
  const isStep=s=>s.length<45&&/^(elaboracion|preparacion|pasos|instrucciones|modo de (preparacion|hacerlo|elaboracion)|procedimiento|como se hace|como hacerlo|paso a paso|metodo)\b/.test(key(s));
  const isTagLine=s=>/^(#[\p{L}\p{N}_]+\s*)+$/u.test(s);
  const isMeta=s=>s.length<60&&/^(para\s+\d+\s*(personas|raciones|comensales|porciones|pax)|\d+\s*(personas|raciones|comensales|porciones)|(raciones|porciones|comensales|personas|tiempo( total| de preparacion| de coccion)?|dificultad)\s*:)/.test(norm(s).replace(/^[^a-z0-9]+/,''));
  let titulo='',mode='';const ing=[],pas=[],free=[],ingR=[],pasR=[];
  for(const raw of L){if(!raw||isTagLine(raw)||isMeta(raw))continue;
    if(isIng(raw)){mode='i';continue}if(isStep(raw)){mode='p';continue}
    if(!titulo&&!mode){titulo=raw.replace(/^[^\p{L}\p{N}¿¡]+|[^\p{L}\p{N}!?)]+$/gu,'');continue}
    if(mode==='i')ingR.push(raw);else if(mode==='p')pasR.push(raw);else free.push(raw)}
  const newStep=s=>/^(\d{1,2}\s*[.)º:\-–]|paso\s*\d|[-•*·▪✅🔸])/iu.test(s)||isHd(s);
  const join=(p,s)=>p.endsWith('-')&&/^\p{Ll}/u.test(s)?p.slice(0,-1)+s:p+' '+s;
  const mergeP=a=>{const o=[];for(const s of a){const p=o[o.length-1];if(p!=null&&!newStep(s)&&(!/[.!?:)»"]$/.test(p)||/^\p{Ll}/u.test(s)))o[o.length-1]=join(p,s);else o.push(s)}return o};
  const mergeI=a=>{const o=[];for(const s of a){const p=o[o.length-1];if(p!=null&&!newStep(s)&&!QRE.test(s)&&(/(,|\sde|\sy|\so|\scon|\sdel|-)$/i.test(p)||/^\(/.test(s)))o[o.length-1]=join(p,s);else o.push(s)}return o};
  for(const raw of opt.wrapped?mergeI(ingR):ingR){const s=cleanIng(raw);if(s)ing.push(s)}
  for(const raw of opt.wrapped?mergeP(pasR):pasR){const s=stripNum(raw.replace(/^[^\p{L}\p{N}¿¡]+(?=\p{L}|\d)/u,''));if(s)pas.push(s)}
  let descripcion='';
  if(!ing.length&&!pas.length){for(const s of free){if(/^[-•*·▪️✅🔸]/u.test(s)||QRE.test(s))ing.push(cleanIng(s));else pas.push(stripNum(s))}}
  else descripcion=free.join(' ').slice(0,500);
  const all=String(text||'');const rm=/(\d+)\s*(?:personas|raciones|comensales|porciones|pax|unidades)/i.exec(all);
  let tTotal=null;const tl=/tiempo(?:\s+total)?\s*:?\s*([^\n]{1,40})/i.exec(all);if(tl){const tm=findTimers(tl[1])[0];if(tm)tTotal=Math.round(tm.sec/60)||null}
  const urlM=/https?:\/\/[^\s"'<>]+/i.exec(all);
  return {titulo:titulo.slice(0,160),descripcion,ingredientes:ing.slice(0,120),pasos:pas.slice(0,120),raciones:rm?Math.min(60,+rm[1])||null:null,tTotal,
    categoria:guessCat(titulo),origen:urlM?{tipo:'web',nombre:hostOf(urlM[0]),url:urlM[0]}:{tipo:'',nombre:'',url:''},estado:'probar'}}

/* ================= foto del plato (cámara 4:3 y archivo, con encuadre) ================= */
const Photo={stream:null,src:null,iw:0,ih:0,s:1,min:1,x:0,y:0,W:0,H:0,onDone:null,from:'camera',ptrs:new Map(),pinch:null,
  mode(m){$('#cam').dataset.m=m;$('#camv').hidden=m!=='camera';$('#camf').hidden=m!=='camera';$('#crop').hidden=m!=='crop';$('#camrow1').hidden=m!=='camera';$('#camrow2').hidden=m!=='crop'},
  msg(t){$('#cammsg').textContent=t},
  show(onDone){this.onDone=onDone;$('#cam').hidden=false;document.body.classList.add('lock');Nav.sync()},
  async camera(onDone){if(onDone)this.show(onDone);this.from='camera';this.mode('camera');$('#camshot').disabled=true;this.msg('Encaja el plato en el marco y pulsa el botón');
    if(!navigator.mediaDevices?.getUserMedia){this.msg('Este navegador no deja usar la cámara aquí. Sube una foto desde archivo.');return}
    try{this.stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'},width:{ideal:1920},height:{ideal:1440}},audio:false})}
    catch(e){this.msg(e?.name==='NotAllowedError'?'No tengo permiso para usar la cámara. Actívalo en el navegador o sube una foto.':'No he podido abrir la cámara. Sube una foto desde archivo.');return}
    if($('#cam').hidden){this.stop();return}const v=$('#camv');v.srcObject=this.stream;await v.play().catch(()=>{});$('#camshot').disabled=false},
  shoot(){const v=$('#camv');if(!v.videoWidth)return;const box=$('#cam').getBoundingClientRect(),fr=$('#camf').getBoundingClientRect();
    const k=Math.max(box.width/v.videoWidth,box.height/v.videoHeight),ox=(box.width-v.videoWidth*k)/2,oy=(box.height-v.videoHeight*k)/2;
    const c=document.createElement('canvas');c.width=v.videoWidth;c.height=v.videoHeight;c.getContext('2d').drawImage(v,0,0);try{navigator.vibrate?.(40)}catch(e){}
    this.stop();this.crop(c,{x:(fr.left-box.left-ox)/k,y:(fr.top-box.top-oy)/k,w:fr.width/k})},
  scaled(im,max){const w=im.naturalWidth,h=im.naturalHeight;const r=Math.min(1,max/Math.max(w,h));const c=document.createElement('canvas');c.width=Math.max(1,Math.round(w*r));c.height=Math.max(1,Math.round(h*r));c.getContext('2d').drawImage(im,0,0,c.width,c.height);return c},
  async fromFile(file,onDone){if(onDone)this.show(onDone);this.stop();this.from='file';try{const im=await loadImg(file);this.crop(this.scaled(im,2400),null)}catch(e){this.close();toast('No he podido abrir esa imagen.')}},
  crop(canvas,rect){this.mode('crop');this.msg('Arrastra y amplía para encuadrar el plato');const box=$('#cropbox');box.replaceChildren(canvas);canvas.className='cropimg';this.src=canvas;this.iw=canvas.width;this.ih=canvas.height;
    $('#camagain').hidden=this.from!=='camera';$('#camother').hidden=this.from==='camera';
    requestAnimationFrame(()=>{this.W=box.clientWidth;this.H=box.clientHeight;this.min=Math.max(this.W/this.iw,this.H/this.ih);
      if(rect&&rect.w>0){this.s=this.W/rect.w;this.x=-rect.x*this.s;this.y=-rect.y*this.s}else{this.s=this.min;this.x=(this.W-this.iw*this.s)/2;this.y=(this.H-this.ih*this.s)/2}this.clamp();this.render()})},
  clamp(){this.s=Math.min(Math.max(this.s,this.min),this.min*6);this.x=Math.min(0,Math.max(this.W-this.iw*this.s,this.x));this.y=Math.min(0,Math.max(this.H-this.ih*this.s,this.y))},
  render(){if(!this.src)return;this.src.style.transform=`translate(${this.x}px,${this.y}px) scale(${this.s})`;$('#camzoom').value=String(Math.round(this.s/this.min*100)/100)},
  zoomTo(ns,cx,cy){const px=(cx-this.x)/this.s,py=(cy-this.y)/this.s;this.s=Math.min(Math.max(ns,this.min),this.min*6);this.x=cx-px*this.s;this.y=cy-py*this.s;this.clamp();this.render()},
  use(){if(!this.src)return;const out=document.createElement('canvas');out.width=640;out.height=480;const g=out.getContext('2d');g.imageSmoothingQuality='high';
    g.drawImage(this.src,-this.x/this.s,-this.y/this.s,this.W/this.s,this.H/this.s,0,0,640,480);const url=out.toDataURL('image/jpeg',.72);const cb=this.onDone;this.close();cb&&cb(url)},
  stop(){this.stream?.getTracks().forEach(t=>t.stop());this.stream=null;const v=$('#camv');if(v)v.srcObject=null},
  close(){this.stop();$('#cam').hidden=true;this.src=null;$('#cropbox').replaceChildren();this.ptrs.clear();unlock();Nav.sync()}};
{const box=$('#cropbox');const pt=e=>{const r=box.getBoundingClientRect();return {x:e.clientX-r.left,y:e.clientY-r.top}};
  box.addEventListener('pointerdown',e=>{box.setPointerCapture(e.pointerId);Photo.ptrs.set(e.pointerId,pt(e));Photo.pinch=null});
  box.addEventListener('pointermove',e=>{if(!Photo.ptrs.has(e.pointerId))return;const p=pt(e),prev=Photo.ptrs.get(e.pointerId);Photo.ptrs.set(e.pointerId,p);
    if(Photo.ptrs.size===1){Photo.x+=p.x-prev.x;Photo.y+=p.y-prev.y;Photo.clamp();Photo.render();return}
    const [a,b]=[...Photo.ptrs.values()];const d=Math.hypot(a.x-b.x,a.y-b.y),mid={x:(a.x+b.x)/2,y:(a.y+b.y)/2};if(Photo.pinch)Photo.zoomTo(Photo.s*d/Photo.pinch,mid.x,mid.y);Photo.pinch=d});
  const up=e=>{Photo.ptrs.delete(e.pointerId);Photo.pinch=null};box.addEventListener('pointerup',up);box.addEventListener('pointercancel',up);
  box.addEventListener('wheel',e=>{e.preventDefault();const p=pt(e);Photo.zoomTo(Photo.s*Math.exp(-e.deltaY*0.0015),p.x,p.y)},{passive:false});
  $('#camzoom').addEventListener('input',e=>Photo.zoomTo(Photo.min*(+e.target.value||1),Photo.W/2,Photo.H/2));
  $('#camshot').addEventListener('click',()=>Photo.shoot());$('#camuse').addEventListener('click',()=>Photo.use());
  $('#camagain').addEventListener('click',()=>{Photo.src=null;$('#cropbox').replaceChildren();Photo.camera()});$('#camx').addEventListener('click',()=>Photo.close());
  for(const id of ['#camfile','#camfile2'])$(id).addEventListener('change',e=>{const f=e.target.files[0];e.target.value='';if(f)Photo.fromFile(f)});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('#cam').hidden){e.stopImmediatePropagation();Photo.close()}},true);
  addEventListener('resize',()=>{if(!$('#cam').hidden&&Photo.src){const b=$('#cropbox');const ow=Photo.W;Photo.W=b.clientWidth;Photo.H=b.clientHeight;if(ow){const f=Photo.W/ow;Photo.x*=f;Photo.y*=f;Photo.s*=f}Photo.min=Math.max(Photo.W/Photo.iw,Photo.H/Photo.ih);Photo.clamp();Photo.render()}})}

/* ================= temporizadores ================= */
const Timers={list:[],iv:0,ac:null,alarm:0,
  prime(){try{this.ac=this.ac||new (window.AudioContext||window.webkitAudioContext)();this.ac.resume?.()}catch(e){}},
  add(sec,label){this.prime();this.list.push({id:uid(),label,sec,end:Date.now()+sec*1000,left:null,done:false});this.ensure();this.render();
    try{if('Notification' in window&&Notification.permission==='default'&&!LS.get('askednotif')){LS.set('askednotif','1');Notification.requestPermission().catch(()=>{})}}catch(e){}
    toast(`Temporizador de ${fmtSec(sec)} en marcha`)},
  ensure(){if(!this.iv)this.iv=setInterval(()=>this.tick(),500)},
  rem(t){return t.left!=null?t.left:Math.max(0,t.end-Date.now())},
  toggle(id){const t=this.list.find(x=>x.id===id);if(!t||t.done)return;if(t.left!=null){t.end=Date.now()+t.left;t.left=null}else t.left=Math.max(0,t.end-Date.now());this.render()},
  remove(id){this.list=this.list.filter(x=>x.id!==id);if(!this.list.some(x=>x.done))this.silence();if(!this.list.length){clearInterval(this.iv);this.iv=0}this.render()},
  tick(){let ch=false;for(const t of this.list)if(!t.done&&t.left==null&&Date.now()>=t.end){t.done=true;ch=true;this.ring(t)}this.render()},
  beep(){const ac=this.ac;if(!ac)return;try{const t0=ac.currentTime;for(let i=0;i<3;i++){const o=ac.createOscillator(),g=ac.createGain();o.type='sine';o.frequency.value=880;o.connect(g);g.connect(ac.destination);
    const s=t0+i*.28;g.gain.setValueAtTime(0.0001,s);g.gain.exponentialRampToValueAtTime(.35,s+.02);g.gain.exponentialRampToValueAtTime(.0001,s+.22);o.start(s);o.stop(s+.24)}}catch(e){}},
  ring(t){this.beep();try{navigator.vibrate?.([400,150,400,150,600])}catch(e){}
    if(!this.alarm){let n=0;this.alarm=setInterval(()=>{if(++n>40||!this.list.some(x=>x.done)){this.silence();return}this.beep();try{navigator.vibrate?.([300,150,300])}catch(e){}},1600)}
    toast(`¡Tiempo! ${t.label}`,{label:'Parar',keep:true,fn:()=>{this.list.filter(x=>x.done).forEach(x=>this.remove(x.id))}});
    try{if(document.visibilityState!=='visible'&&'Notification' in window&&Notification.permission==='granted')navigator.serviceWorker?.ready.then(reg=>reg.showNotification('¡Tiempo!',{body:t.label,tag:'namnam-'+t.id,icon:'icons/icon-192.png',badge:'icons/favicon-48.png',vibrate:[400,150,400,150,600],requireInteraction:true}))}catch(e){}},
  silence(){clearInterval(this.alarm);this.alarm=0},
  fmt(ms){const s=Math.ceil(ms/1000),h=Math.floor(s/3600),m=Math.floor(s%3600/60),r=s%60;return h?`${h}:${pad(m)}:${pad(r)}`:`${m}:${pad(r)}`},
  render(){const el=$('#timers');if(!el)return;const html=this.list.map(t=>`<div class="tmr${t.done?' done':''}${t.left!=null?' paused':''}"><span>${t.done?'¡Ya!':this.fmt(this.rem(t))}</span><small>${esc(t.label)}</small>${t.done?'':`<button type="button" data-tp="${t.id}" aria-label="${t.left!=null?'Seguir':'Pausar'}">${ic(t.left!=null?'play':'pause')}</button>`}<button type="button" data-tx="${t.id}" aria-label="Quitar temporizador">${ic('x')}</button></div>`).join('');
    if(el.innerHTML!==html)el.innerHTML=html}};
$('#timers').addEventListener('click',e=>{const p=e.target.closest('[data-tp]'),x=e.target.closest('[data-tx]');if(p)Timers.toggle(p.dataset.tp);if(x)Timers.remove(x.dataset.tx)});

/* ================= modo cocinar ================= */
const Cook={id:null,r:null,f:1,i:0,steps:[],first:0,checks:new Set(),lock:null,
  open(id,f=1){const r=store.recipes[id];if(!r)return;this.id=id;this.r=r;this.f=f;this.checks=new Set();
    let sec='';this.steps=[];for(const s of r.pasos||[]){if(isHd(s)){sec=hdTxt(s);continue}this.steps.push({sec,text:s})}
    this.first=(r.ingredientes||[]).some(s=>!isHd(s))?0:1;this.i=this.first;
    $('#cktt').textContent=r.titulo||'Receta';$('#ck').hidden=false;$('#ckpan').hidden=true;document.body.classList.add('lock');this.wake();this.render();Nav.sync()},
  close(){$('#ck').hidden=true;$('#ckpan').hidden=true;this.release();unlock();Nav.sync();
    if(!$('#scrim').hidden&&$('#sheet .sh-foot #dmade')&&store.recipes[this.id])openDetail(this.id,this.f);
    if(Timers.list.some(t=>!t.done))toast('Los temporizadores siguen en marcha',{label:'Volver',fn:()=>{if(this.id&&store.recipes[this.id]){$('#ck').hidden=false;document.body.classList.add('lock');this.wake();this.render();Nav.sync()}}})},
  last(){return this.steps.length+1},
  go(d){const n=Math.max(this.first,Math.min(this.last(),this.i+d));if(n===this.i)return;this.i=n;this.render();$('#ckbody').scrollTop=0},
  scale(){return this.r.raciones?`${plural(Math.round(this.r.raciones*this.f),'ración','raciones')}`:(this.f===1?'':`Receta ×${fmtNum(this.f)}`)},
  checklist(){const ings=this.r.ingredientes||[];return `<ul class="chk">${ings.map((s,k)=>isHd(s)?`<li class="hd">${esc(hdTxt(s))}</li>`:`<li><label><input type="checkbox" data-k="${k}" ${this.checks.has(k)?'checked':''}><span>${ingHTML(s,this.f)}</span></label></li>`).join('')}</ul>`},
  render(){const n=this.steps.length,i=this.i,el=$('#ckin');const sc=this.scale();
    $('#ckbar').style.width=`${n?Math.round(Math.min(i,n)/n*100):0}%`;
    $('#ckings').hidden=!(this.r.ingredientes||[]).length||i===0;
    if(i===0){$('#ckst').textContent=['Antes de empezar',sc].filter(Boolean).join(' · ');
      el.innerHTML=`<h2 class="ck-h">Prepara los ingredientes</h2><p class="ck-p">Ve marcándolos según los tengas a mano.${sc?` Cantidades para ${esc(sc.toLowerCase())}.`:''}</p>${this.checklist()}`}
    else if(i<=n){const s=this.steps[i-1];const tms=findTimers(s.text);$('#ckst').textContent=[`Paso ${i} de ${n}`,sc].filter(Boolean).join(' · ');
      el.innerHTML=`${s.sec?`<p class="ck-sec">${esc(s.sec)}</p>`:''}<p class="ck-n">Paso ${i} de ${n}</p><p class="ck-txt">${markTimers(s.text)}</p>${tms.length?`<div class="ck-tms">${tms.map(t=>`<button type="button" class="btn" data-sec="${t.sec}">${ic('clock')}Temporizador de ${esc(t.label)}</button>`).join('')}</div>`:''}`}
    else{const r=store.recipes[this.id]||this.r;const done=(r.hechas||[]).includes(today());$('#ckst').textContent='¡Terminado!';
      el.innerHTML=`<div class="ck-fin"><svg class="done-pic" viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><use href="#i-dish"/></svg>
        <div class="center"><h2 class="ck-h">¡A la mesa!</h2><p class="ck-p">${n?'Has llegado al último paso.':'Esta receta no tiene pasos apuntados.'}</p></div>
        <button type="button" class="btn big ${done?'':'ok'}" id="ckmade" ${done?'disabled':''}>${ic('check')}${done?'Apuntada: la has cocinado hoy':'La he cocinado hoy'}</button>
        <div class="f"><span class="lbl">¿Qué tal ha salido?</span><div class="sin" id="ckval">${[1,2,3,4,5].map(k=>`<button type="button" data-v="${k}" class="${k<=(r.valoracion||0)?'on':''}" aria-label="${k} de 5">★</button>`).join('')}</div></div>
        <label class="f"><span>Para la próxima vez…</span><textarea id="cknote" rows="3" placeholder="Menos sal, horno 10 minutos menos…">${esc(r.proximaVez||'')}</textarea></label>
        <button type="button" class="btn" id="cksave">Guardar la nota</button></div>`;
      $('#ckmade').addEventListener('click',()=>{markMade(this.id);this.render()});
      $$('#ckval button').forEach(b=>b.addEventListener('click',()=>{const cur=store.recipes[this.id]?.valoracion||0;const v=+b.dataset.v===cur?0:+b.dataset.v;patchRec(this.id,{valoracion:v});$$('#ckval button').forEach(x=>x.classList.toggle('on',+x.dataset.v<=v))}));
      $('#cksave').addEventListener('click',()=>{patchRec(this.id,{proximaVez:$('#cknote').value.trim()});toast('Nota guardada para la próxima vez')})}
    $('#ckprev').disabled=i<=this.first;const nx=$('#cknext');nx.innerHTML=i>n?`${ic('check')}Salir`:i===n?`Terminar${ic('check')}`:i===0?`Empezar${ic('right')}`:`Siguiente${ic('right')}`},
  panel(){const p=$('#ckpan');$('#ckpanin').innerHTML=head('Ingredientes')+(this.scale()?`<p class="hint" style="margin:-4px 0 8px">Cantidades para ${esc(this.scale().toLowerCase())}.</p>`:'')+this.checklist();p.hidden=false;Nav.sync()},
  async wake(){try{if('wakeLock' in navigator&&!this.lock){this.lock=await navigator.wakeLock.request('screen');this.lock.addEventListener?.('release',()=>{this.lock=null})}}catch(e){this.lock=null}},
  release(){try{this.lock?.release()}catch(e){}this.lock=null}};
$('#ckx').addEventListener('click',()=>Cook.close());
$('#ckprev').addEventListener('click',()=>Cook.go(-1));
$('#cknext').addEventListener('click',()=>{if(Cook.i>Cook.steps.length)Cook.close();else Cook.go(1)});
$('#ckings').addEventListener('click',()=>Cook.panel());
$('#ckin').addEventListener('click',e=>{const b=e.target.closest('[data-sec]');if(b){const s=Cook.steps[Cook.i-1];Timers.add(+b.dataset.sec,`${s?`Paso ${Cook.i}`:'Receta'} · ${fmtSec(+b.dataset.sec)}`)}});
for(const sel of ['#ckin','#ckpan'])$(sel).addEventListener('change',e=>{const c=e.target.closest('input[data-k]');if(!c)return;const k=+c.dataset.k;c.checked?Cook.checks.add(k):Cook.checks.delete(k)});
$('#ckpan').addEventListener('click',e=>{if(e.target.id==='ckpan'||e.target.closest('[data-close]')){$('#ckpan').hidden=true;Nav.sync();if(Cook.i===0)Cook.render()}});
{let sx=0,sy=0,on=false;const b=$('#ckbody');
  b.addEventListener('pointerdown',e=>{if(e.pointerType==='mouse'||e.target.closest('input,textarea,button,label'))return;sx=e.clientX;sy=e.clientY;on=true});
  b.addEventListener('pointerup',e=>{if(!on)return;on=false;const dx=e.clientX-sx,dy=e.clientY-sy;if(Math.abs(dx)>70&&Math.abs(dy)<60)Cook.go(dx<0?1:-1)});
  b.addEventListener('pointercancel',()=>{on=false})}
document.addEventListener('keydown',e=>{if($('#ck').hidden||!$('#cam').hidden||e.target.closest?.('textarea,input'))return;
  if(e.key==='ArrowRight'){e.preventDefault();Cook.go(1)}else if(e.key==='ArrowLeft'){e.preventDefault();Cook.go(-1)}
  else if(e.key==='Escape'){if(!$('#ckpan').hidden){$('#ckpan').hidden=true;Nav.sync()}else Cook.close()}});

/* ================= botón Atrás: cierra la capa abierta (cámara, ingredientes, modo cocinar, ficha) ================= */
const Nav={depth:0,ignore:0,t:0,
  layers(){return ['#scrim','#ck','#ckpan','#cam','#scan'].filter(s=>$(s)&&!$(s).hidden&&(s!=='#ckpan'||!$('#ck').hidden)).length},
  sync(){clearTimeout(this.t);this.t=setTimeout(()=>{const L=this.layers();
    while(this.depth<L){try{history.pushState({nam:1},'',location.href)}catch(e){return}this.depth++}
    if(this.depth>L){const k=this.depth-L;this.depth=L;if(history.state&&history.state.nam){this.ignore++;setTimeout(()=>{this.ignore=0},1000);history.go(-k)}}},0)}};
addEventListener('popstate',()=>{if(Nav.ignore>0){Nav.ignore--;return}if(Nav.depth<=0)return;Nav.depth--;
  if($('#scan')&&!$('#scan').hidden)Scan.close();else if(!$('#cam').hidden)Photo.close();else if(!$('#ck').hidden&&!$('#ckpan').hidden){$('#ckpan').hidden=true;if(Cook.i===0)Cook.render()}else if(!$('#ck').hidden)Cook.close();else if(!$('#scrim').hidden)closeSheet();
  Nav.sync()});
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&!$('#ck').hidden)Cook.wake()});

/* ================= sincronización con Google Drive ================= */
const FILE_NAME='NamNam-recetario.json',SCOPE='https://www.googleapis.com/auth/drive.file';
const Sync={state:'off',note:'',busy:false,timer:null,client:null,clientFor:'',pending:null,
  clientId(){return (CFG.googleClientId||'').trim()||LS.get('client','').trim()},
  connected(){return LS.get('drive')==='1'},
  token(){try{const t=JSON.parse(LS.get('tok','null'));if(t&&t.exp>Date.now()+60000)return t.v}catch(e){}return null},
  tokenLeft(){try{const t=JSON.parse(LS.get('tok','null'));return t?Math.max(0,t.exp-Date.now()):0}catch(e){return 0}},
  email(){return LS.get('email','')},
  gis(){if(window.google?.accounts?.oauth2)return Promise.resolve();return this._gis||(this._gis=new Promise((res,rej)=>{const s=document.createElement('script');s.src='https://accounts.google.com/gsi/client';s.async=true;s.onload=()=>res();s.onerror=()=>{this._gis=null;rej(new Error('gis'))};document.head.appendChild(s)}))},
  initClient(){const id=this.clientId();if(!window.google?.accounts?.oauth2||!id)return false;if(this.client&&this.clientFor===id)return true;
    this.client=google.accounts.oauth2.initTokenClient({client_id:id,scope:SCOPE,callback:r=>{const p=this.pending;this.pending=null;if(!p)return;
      if(r.error||!r.access_token){p.rej(new Error(r.error||'denied'));return}
      if(google.accounts.oauth2.hasGrantedAllScopes&&!google.accounts.oauth2.hasGrantedAllScopes(r,SCOPE)){p.rej(new Error('scope'));return}
      LS.set('tok',JSON.stringify({v:r.access_token,exp:Date.now()+(+r.expires_in||3500)*1000}));LS.set('drive','1');p.res(r.access_token)},
      error_callback:err=>{const p=this.pending;this.pending=null;p?.rej(new Error(err?.type||'popup'))}});this.clientFor=id;return true},
  async getToken(interactive){const t=this.token();if(t)return t;if(!interactive)return null;
    if(!this.initClient()){await this.gis();if(!this.initClient())throw new Error('noclient')}
    const opts={prompt:this.connected()?'':'consent'};if(this.email())opts.login_hint=this.email();
    return new Promise((res,rej)=>{this.pending={res,rej};this.client.requestAccessToken(opts)})},
  async whoami(tok){if(this.email()||this._who)return;this._who=true;try{const r=await this.api('https://www.googleapis.com/drive/v3/about?fields=user(emailAddress)',{},tok);const e=(await r.json()).user?.emailAddress;if(e)LS.set('email',e)}catch(x){}},
  async api(url,opt,tok){const r=await fetch(url,{...opt,headers:{...(opt?.headers||{}),Authorization:'Bearer '+tok}});
    if(r.status===401){LS.set('tok',null);const e=new Error('auth');e.auth=true;throw e}
    if(!r.ok){const e=new Error('http '+r.status);e.status=r.status;throw e}return r},
  async findFile(tok){const q=encodeURIComponent(`name='${FILE_NAME}' and trashed=false`);const r=await this.api(`https://www.googleapis.com/drive/v3/files?q=${q}&spaces=drive&fields=files(id,modifiedTime)&orderBy=modifiedTime%20desc&pageSize=5`,{},tok);return (await r.json()).files?.[0]?.id||null},
  async download(id,tok){const r=await this.api(`https://www.googleapis.com/drive/v3/files/${encodeURIComponent(id)}?alt=media`,{},tok);return r.json()},
  async upload(id,data,tok){const body=JSON.stringify(data);
    if(id){await this.api(`https://www.googleapis.com/upload/drive/v3/files/${encodeURIComponent(id)}?uploadType=media`,{method:'PATCH',headers:{'Content-Type':'application/json'},body},tok);return id}
    const b='namnam'+Math.random().toString(36).slice(2);const meta={name:FILE_NAME,mimeType:'application/json',description:'Ñam Ñam · tu recetario (no lo borres: es la copia que sincroniza tus dispositivos)'};
    const mp=`--${b}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify(meta)}\r\n--${b}\r\nContent-Type: application/json\r\n\r\n${body}\r\n--${b}--`;
    const r=await this.api('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id',{method:'POST',headers:{'Content-Type':'multipart/related; boundary='+b},body:mp},tok);return (await r.json()).id},
  set(s,note=''){this.state=s;this.note=note;this.ui()},
  ui(){const el=$('#sync');const txt={noconfig:'Activar Drive',off:'Conectar Drive',tap:store.meta.dirty?'Pendiente · toca':'Toca para sincronizar',busy:'Sincronizando…',ok:'Sincronizado',offline:'Sin conexión',error:'Reintentar'}[this.state]||'Drive';
    el.dataset.s=this.state==='ok'&&store.meta.dirty?'pending':this.state;$('#synctxt').textContent=this.state==='ok'&&store.meta.dirty?'Pendiente':txt;
    el.title=this.state==='ok'?`Última sincronización: ${ago(store.meta.lastSync)}`:this.note||'Sincronizar con Google Drive';
    const st=$('#drivestate');if(st)st.innerHTML=this.describe()},
  describe(){if(!this.clientId())return 'Falta el ID de cliente de Google (ver abajo).';if(!this.connected())return 'Sin conectar. Tus recetas están solo en este dispositivo.';
    const last=store.meta.lastSync?`Última sincronización: ${esc(ago(store.meta.lastSync))}.`:'Aún no se ha sincronizado.';
    return `<span class="ok-t">Conectado a Google Drive${this.email()?' como '+esc(this.email()):''}.</span> ${last}${store.meta.dirty?' Hay cambios pendientes de subir.':''}${this.note?' '+esc(this.note):''} La sincronización es automática: al abrir la app, tras cada cambio y cada pocos minutos. Google pide renovar el permiso cada hora; la app lo renueva sola en cuanto tocas la pantalla.`},
  schedule(ms=2500){store.meta.dirty=true;persist();if(!this.connected()){this.ui();return}clearTimeout(this.timer);this.timer=setTimeout(()=>this.run(false),ms);this.ui()},
  async run(interactive){
    if(this.busy)return;if(!this.clientId()){this.set('noconfig');return}
    if(!navigator.onLine){this.set('offline');return}
    let tok;try{tok=await this.getToken(interactive)}catch(e){this.set(this.connected()?'tap':'off',e.message==='popup'?'El navegador ha bloqueado la ventana de Google; vuelve a pulsar.':'No se ha completado el inicio de sesión de Google.');return}
    if(!tok){this.set(this.connected()?'tap':'off');return}
    this.busy=true;this.set('busy');const rev=store.meta.rev;this.whoami(tok);
    try{let id=store.meta.driveFileId||await this.findFile(tok),remote=null;
      if(id){try{remote=await this.download(id,tok)}catch(e){if(e.status===404){id=await this.findFile(tok);remote=id?await this.download(id,tok):null}else throw e}}
      let subir=!(remote&&remote.app==='namnam');
      if(!subir)subir=mergeAll(remote);
      for(const c of COLLS)if(pruneTomb(store[c]))subir=true;
      if(subir)id=await this.upload(id,snapshot(),tok);
      store.meta.driveFileId=id;store.meta.lastSync=Date.now();if(store.meta.rev===rev)store.meta.dirty=false;
      refresh();persist();render();this.busy=false;this.set('ok');if(store.meta.dirty)this.schedule()}
    catch(e){this.busy=false;if(e.auth)this.set('tap');else this.set('error',e.status===403?'Google ha denegado el acceso; revisa que la API de Drive esté habilitada.':'No se ha podido sincronizar.')}},
  disconnect(){const t=this.token();try{if(t&&window.google?.accounts?.oauth2)google.accounts.oauth2.revoke(t,()=>{})}catch(e){}
    LS.set('tok',null);LS.set('drive',null);LS.set('email',null);store.meta.driveFileId=null;persist();this.set(this.clientId()?'off':'noconfig')}};
$('#sync').addEventListener('click',()=>{if(!Sync.clientId())settingsSheet();else Sync.run(true)});
$('#gear').addEventListener('click',()=>settingsSheet());
addEventListener('online',()=>{if(Sync.connected())Sync.run(false)});
addEventListener('offline',()=>{if(Sync.connected())Sync.set('offline')});
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&Sync.connected()){if(Sync.token())Sync.run(false);else Sync.set('tap')}});
setInterval(()=>{if(document.visibilityState==='visible'&&Sync.connected()&&Sync.token()&&!Sync.busy)Sync.run(false)},180000);
let lastAutoAuth=0;
document.addEventListener('click',e=>{if(!Sync.connected()||!Sync.clientId()||Sync.busy||Sync.pending||!navigator.onLine)return;
  if(e.target.closest('#sync,input,label,select,textarea'))return;if(!$('#cam').hidden||!$('#ck').hidden)return;
  if(Sync.tokenLeft()>5*60000)return;if(Date.now()-lastAutoAuth<120000)return;lastAutoAuth=Date.now();Sync.run(true)},true);

/* ================= ajustes, copias e instalación ================= */
let installEvt=null;
addEventListener('beforeinstallprompt',e=>{e.preventDefault();installEvt=e;if(!LS.get('noinst'))$('#inst').hidden=false});
addEventListener('appinstalled',()=>{installEvt=null;$('#inst').hidden=true;toast('Ñam Ñam instalada')});
async function doInstall(){if(!installEvt)return false;installEvt.prompt();try{await installEvt.userChoice}catch(e){}installEvt=null;$('#inst').hidden=true;return true}
$('#instgo').addEventListener('click',doInstall);
$('#instno').addEventListener('click',()=>{$('#inst').hidden=true;LS.set('noinst','1')});
const standalone=()=>matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
async function readText(f){const buf=await f.arrayBuffer();try{return new TextDecoder('utf-8',{fatal:true}).decode(buf)}catch(e){return new TextDecoder('windows-1252').decode(buf)}}
function settingsSheet(){const cfgId=(CFG.googleClientId||'').trim(),cfgL=(CFG.lectorUrl||'').trim();
  openSheet(head('Ajustes')+`<div class="more">
  <section><h3>Sincronizar con Google Drive</h3><p id="drivestate">${Sync.describe()}</p>
    <p>La app guarda en tu Drive el archivo <b>${FILE_NAME}</b> con todas tus recetas y sus fotos. Solo puede ver lo que ella misma ha creado. Conéctala con la misma cuenta en el móvil y en el PC.</p>
    ${cfgId?'':`<label class="f" style="margin-bottom:10px"><span>ID de cliente de Google</span><input id="cid" value="${esc(Sync.clientId())}" placeholder="…apps.googleusercontent.com" autocomplete="off"></label>`}
    <div class="trow">${Sync.connected()?`<button type="button" class="btn pri" id="dsync">${ic('cloud')}Sincronizar ahora</button><button type="button" class="btn" id="doff">Desconectar</button>${store.meta.driveFileId?`<a class="btn" href="https://drive.google.com/file/d/${esc(store.meta.driveFileId)}/view" target="_blank" rel="noopener">Ver en Drive</a>`:''}`:`<button type="button" class="btn pri" id="don">${ic('cloud')}Conectar con Google Drive</button>`}</div></section>
  <section><h3>Lector de enlaces</h3>${lectorUrl()?`<p><span class="ok-t">Activado.</span> Las recetas de otras webs se leen a través de tu lector${cfgL?'':` (<span style="overflow-wrap:anywhere">${esc(lectorUrl())}</span>)`}.</p>`:`<p>Para leer recetas de otras webs, la app necesita un pequeño intermediario gratuito (un «Worker» de Cloudflare), porque el navegador no deja a una app leer otras páginas directamente. Cuando lo tengas, pega aquí su dirección.</p>`}
    ${cfgL?'':`<label class="f" style="margin-bottom:10px"><span>Dirección del lector</span><input id="lurlc" type="url" inputmode="url" value="${esc(LS.get('lector',''))}" placeholder="https://nam-nam-lector.….workers.dev" autocomplete="off"></label>`}
    <div class="trow">${cfgL?'':`<button type="button" class="btn" id="lsv">${ic('check')}Guardar</button>`}${lectorUrl()?`<button type="button" class="btn" id="ltest">Probar</button>`:''}</div><p class="amsg" id="lres" style="margin:10px 0 0"></p></section>
  <section><h3>Instalar la app</h3>${standalone()?'<p>Ya la estás usando instalada.</p>':installEvt?`<p>Instálala para abrirla con su icono, a pantalla completa y sin conexión. Así también aparecerá en el menú «Compartir» del móvil.</p><button type="button" class="btn pri" id="sinst">${ic('down')}Instalar Ñam Ñam</button>`:'<p>En Android, abre el menú ⋮ de Chrome y elige «Instalar aplicación». En el PC, pulsa el icono de instalar a la derecha de la barra de direcciones de Chrome o Edge. Instalada, aparece en el menú «Compartir» del móvil.</p>'}</section>
  <section><h3>Copia de seguridad</h3><p>Descarga todas tus recetas (con sus fotos) en un archivo, o recupéralas desde una copia. Al recuperar se combinan los datos; no se borra nada.</p>
    <div class="trow"><button type="button" class="btn" id="bjson">${ic('down')}Descargar copia</button><label class="btn">${ic('up')}Recuperar copia<input type="file" accept=".json,application/json" class="vh" id="rjson"></label></div></section>
  <section><p>Ñam Ñam ${VERSION} · ${plural(S.list.length,'receta','recetas')} en este dispositivo.</p></section></div>`,sh=>{
    const cid=sh.querySelector('#cid');const saveCid=()=>{if(!cid)return;LS.set('client',cid.value.trim());Sync.ui()};cid?.addEventListener('change',saveCid);
    sh.querySelector('#don')?.addEventListener('click',async()=>{saveCid();if(!Sync.clientId()){toast('Pega primero el ID de cliente de Google.');cid?.focus();return}await Sync.run(true);if(Sync.connected())settingsSheet()});
    sh.querySelector('#dsync')?.addEventListener('click',()=>Sync.run(true));
    sh.querySelector('#doff')?.addEventListener('click',()=>{Sync.disconnect();settingsSheet();toast('Desconectado. Tus recetas siguen en este dispositivo.')});
    sh.querySelector('#lsv')?.addEventListener('click',()=>{const v=sh.querySelector('#lurlc').value.trim();if(v&&!/^https:\/\//i.test(v)){sh.querySelector('#lres').innerHTML='<span class="err">La dirección tiene que empezar por https://</span>';return}LS.set('lector',v);toast(v?'Lector de enlaces guardado':'Lector de enlaces quitado');settingsSheet()});
    sh.querySelector('#ltest')?.addEventListener('click',async e=>{const out=sh.querySelector('#lres'),btn=e.currentTarget;btn.disabled=true;out.innerHTML='<span class="spin"></span>Probando…';
      try{const r=await viaLector('https://example.com/',12000);const t=await r.text();out.innerHTML=/<html/i.test(t)?'<span class="ok-t">Funciona.</span>':'<span class="err">Responde, pero no devuelve páginas.</span>'}catch(x){out.innerHTML=`<span class="err">${esc(x.code==='http'&&x.status===403?'El lector no acepta peticiones desde esta dirección.':errTxt(x))}</span>`}finally{btn.disabled=false}});
    sh.querySelector('#sinst')?.addEventListener('click',doInstall);
    sh.querySelector('#bjson').addEventListener('click',()=>download(`nam-nam-copia-${today()}.json`,JSON.stringify(snapshot()),'application/json'));
    sh.querySelector('#rjson').addEventListener('change',async ev=>{const f=ev.target.files[0];ev.target.value='';if(!f)return;
      try{const j=JSON.parse(await readText(f));if(j.app!=='namnam')throw new Error('fmt');const n=Object.values(j.recipes||{}).filter(r=>r&&!r.deleted).length;mergeAll(j);commit();toast(`Copia recuperada (${plural(n,'receta','recetas')})`)}catch(e){toast('Ese archivo no es una copia de Ñam Ñam.')}})})}

/* ================= navegación y arranque ================= */
/* Pestañas: cada módulo (menu.js, compra.js…) registra su vista, su cabecera y su botón + */
const VIEWS={recetas:()=>renderList()},TOPS={},FABS={recetas:{label:'Añadir receta',fn:()=>addSheet()}};
const TABS=['recetas','menu','compra','despensa','novedades'],ONTAB={},BOOT=[];
function render(){if(!S.loaded)return;(TOPS[S.tab]||renderTop)();(VIEWS[S.tab]||VIEWS.recetas)();fabUI()}
function fabUI(){const f=FABS[S.tab],b=$('#fab');b.hidden=!f;if(f){b.querySelector('span').textContent=f.label;b.setAttribute('aria-label',f.label);b.querySelector('use').setAttribute('href','#i-'+(f.icon||'plus'))}}
function setTab(t){if(!TABS.includes(t)||!$('#v-'+t))t='recetas';const ch=S.tab!==t;S.tab=t;$$('.view').forEach(v=>v.hidden=v.id!=='v-'+t);
  $$('[data-tab]').forEach(a=>a.dataset.tab===t?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current'));render();if(ch){window.scrollTo(0,0);ONTAB[t]?.()}}
function route(){if(!S.loaded)return;const h=location.hash.slice(1);
  if(h==='nueva'||h==='enlace'||h==='pegar'){history.replaceState(null,'',location.pathname+location.search+'#recetas');setTab('recetas');({nueva:()=>recipeForm(),enlace:()=>linkSheet(),pegar:()=>pasteSheet()})[h]();return}
  setTab(h||'recetas')}
addEventListener('hashchange',route);
function shared(){const p=new URLSearchParams(location.search);if(!['url','text','title'].some(k=>p.has(k)))return false;
  const raw=[p.get('url'),p.get('text')].filter(Boolean).join(' ');const url=(/https?:\/\/[^\s"'<>]+/i.exec(raw)||[''])[0].replace(/[).,;]+$/,'');
  const title=(p.get('title')||'').trim(),text=(p.get('text')||'').replace(url,'').trim();
  history.replaceState(null,'',location.pathname);
  if(text&&text.split('\n').length>4)pasteSheet(text+(url?'\n'+url:''));else if(url)linkSheet(url,{title,auto:true});else if(text)pasteSheet(text);return true}
addEventListener('DOMContentLoaded',async()=>{
  try{await KV.open()}catch(e){}
  try{const st=await KV.get('state');if(st&&typeof st==='object'){for(const c of COLLS)store[c]=st[c]||{};store.ajustes=st.ajustes||{};store.meta={rev:0,...(st.meta||{})}}}catch(e){banner('No he podido leer los datos guardados en este dispositivo.')}
  try{navigator.storage?.persist?.()}catch(e){}
  refresh();S.loaded=true;render();BOOT.forEach(f=>{try{f()}catch(e){}});
  if(!shared())route();
  if(!Sync.clientId())Sync.set('noconfig');else{Sync.set(Sync.connected()?(Sync.token()?'ok':'tap'):'off');Sync.gis().then(()=>Sync.initClient()).catch(()=>{});if(Sync.connected()&&Sync.token())Sync.run(false)}
  try{sessionStorage.removeItem('namnam-fix')}catch(e){}
  if('serviceWorker' in navigator&&(location.protocol==='https:'||location.hostname==='localhost')){const hadCtrl=!!navigator.serviceWorker.controller;try{const reg=await navigator.serviceWorker.register('sw.js');
    const offer=w=>{if(w&&navigator.serviceWorker.controller)toast('Hay una versión nueva de Ñam Ñam',{label:'Actualizar',keep:true,fn:()=>w.postMessage('skip')})};
    if(reg.waiting)offer(reg.waiting);else reg.update().catch(()=>{});
    reg.addEventListener('updatefound',()=>{const w=reg.installing;w?.addEventListener('statechange',()=>{if(w.state==='installed')offer(w)})});
    document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')reg.update().catch(()=>{})});
    let reloaded=false;navigator.serviceWorker.addEventListener('controllerchange',()=>{if(reloaded||!hadCtrl)return;reloaded=true;location.reload()})}catch(e){}}
});
