/* Ñam Ñam · importar recetas desde un PDF
   El PDF se lee en el propio dispositivo con pdf.js (no se sube a ningún sitio). Se separan las recetas buscando sus apartados
   «Ingredientes», el tamaño de letra de los títulos y los saltos de página, y se enseñan para elegir cuáles guardar. */
'use strict';
let pdfLibP=null;
function loadPdf(){return pdfLibP||(pdfLibP=import(new URL('vendor/pdfjs-4.10.38/pdf.min.js',location.href).href).then(L=>{L.GlobalWorkerOptions.workerSrc=new URL('vendor/pdfjs-4.10.38/pdf.worker.min.js',location.href).href;return L}).catch(e=>{pdfLibP=null;throw new Error('pdf')}))}
/* Texto del PDF en líneas, con su tamaño de letra y su página */
async function pdfLines(file,onPage){const L=await loadPdf();const data=new Uint8Array(await file.arrayBuffer());
  const doc=await L.getDocument({data,cMapUrl:new URL('vendor/pdfjs-4.10.38/cmaps/',location.href).href,cMapPacked:true,isEvalSupported:false}).promise;
  const N=Math.min(doc.numPages,400),out=[];
  for(let p=1;p<=N;p++){onPage?.(p,N);const page=await doc.getPage(p);const tc=await page.getTextContent();const rows=[];
    for(const it of tc.items){if(typeof it.str!=='string'||!it.str.trim())continue;const tr=it.transform,y=tr[5],x=tr[4],h=Math.hypot(tr[2],tr[3])||it.height||10;
      let r=rows.find(r=>Math.abs(r.y-y)<Math.max(2,Math.min(r.h,h)*.5));if(!r){r={y,h,parts:[]};rows.push(r)}r.parts.push({x,s:it.str,w:it.width||0,h});r.h=Math.max(r.h,h)}
    rows.sort((a,b)=>b.y-a.y);
    for(const r of rows){r.parts.sort((a,b)=>a.x-b.x);let t='',end=null;for(const q of r.parts){if(end!=null&&q.x-end>q.h*.2&&!/\s$/.test(t)&&!/^\s/.test(q.s))t+=' ';t+=q.s;end=q.x+q.w}
      t=t.replace(/\s+/g,' ').trim();const hs=r.parts.map(q=>q.h).sort((a,b)=>a-b);if(t)out.push({t,h:Math.round(hs[Math.floor(hs.length/2)]*10)/10,p})}
    page.cleanup()}
  const pages=doc.numPages;await doc.destroy();return {lines:out,pages,leidas:N}}
const pkey=s=>norm(s).replace(/[^a-z ]/g,'').trim();
const isIngH=s=>s.length<48&&/^(ingredientes?|ingredients|necesitas|lo que necesitas)\b/.test(pkey(s));
const isStepH=s=>s.length<45&&/^(elaboracion|preparacion|pasos|instrucciones|modo de (preparacion|hacerlo|elaboracion)|procedimiento|como se hace|como hacerlo|paso a paso|metodo)\b/.test(pkey(s));
const isMetaL=s=>s.length<70&&/^(para\s+\d+|\d+\s*(personas|raciones|comensales|porciones)|(raciones|porciones|comensales|personas|tiempo|dificultad|preparacion|coccion|calorias)\s*:)/.test(norm(s).replace(/^[^a-z0-9]+/,''));
function splitRecipes(all,pages){
  /* fuera números de página y cabeceras o pies que se repiten en muchas páginas */
  const byP=new Map();for(const l of all){if(!byP.has(l.p))byP.set(l.p,[]);byP.get(l.p).push(l)}
  for(const ls of byP.values())ls.forEach((l,i)=>{l.edge=i<2||i>=ls.length-2});
  const seen=new Map();for(const l of all){if(!l.edge)continue;const k=norm(l.t);if(!seen.has(k))seen.set(k,new Set());seen.get(k).add(l.p)}
  const rep=Math.max(2,Math.ceil(Math.min(pages,400)*.4));
  const lines=all.filter(l=>!/^\s*(p[aá]g(ina)?\.?\s*)?\d{1,4}\s*$/i.test(l.t)&&!(l.edge&&l.t.length<80&&(seen.get(norm(l.t))?.size||0)>=rep));
  if(!lines.length)return [];
  const hs=lines.map(l=>l.h).sort((a,b)=>a-b),body=hs[Math.floor(hs.length/2)];const big=l=>l.h>body*1.12;
  const heads=lines.map((l,i)=>isIngH(l.t)?i:-1).filter(i=>i>=0);
  let starts=[];
  if(heads.length){let prevEnd=0;
    for(const hi of heads){const lo=Math.max(prevEnd,hi-14);let st=-1;
      for(let k=hi-1;k>=lo;k--){const l=lines[k];if(isMetaL(l.t)||isStepH(l.t))continue;if(big(l)){st=k;while(st-1>=lo&&Math.abs(lines[st-1].h-l.h)<.6&&!isMetaL(lines[st-1].t))st--;break}}
      if(st<0){let ps=hi;while(ps-1>=lo&&lines[ps-1].p===lines[hi].p)ps--;if(ps>lo||(lo===0&&ps===0))st=ps}
      if(st<0)for(let k=hi-1;k>=lo;k--){const t=lines[k].t;if(isMetaL(t))continue;if(t.length<=80&&!/[.;,]$/.test(t)){st=k;break}}
      if(st<0)st=hi;starts.push(st);prevEnd=hi+1}}
  else if(pages>1){let last=-1;lines.forEach((l,i)=>{if(l.p!==last){starts.push(i);last=l.p}})}
  else starts=[0];
  starts=[...new Set(starts)].sort((a,b)=>a-b);
  return starts.map((s,i)=>{const ch=lines.slice(s,i+1<starts.length?starts[i+1]:lines.length);if(!ch.length)return null;
    let title=ch[0].t,j=1;if(big(ch[0]))while(j<ch.length&&Math.abs(ch[j].h-ch[0].h)<.6&&!isIngH(ch[j].t)&&title.length<120){title+=' '+ch[j].t;j++}
    const rec=parseRecipeText([title,...ch.slice(j).map(l=>l.t)].join('\n'),{wrapped:true});rec.pagina=ch[0].p;return rec}).filter(r=>r&&(r.ingredientes.length||r.pasos.length))}

/* ---------- hoja de importación ---------- */
function pdfSheet(){
  openSheet(head('Recetas desde un PDF')+`<div id="pdfbox"><p class="hint" style="font-size:15px;margin:-4px 0 16px">Elige un PDF con una o varias recetas. Lo leo aquí mismo, sin subirlo a ningún sitio, y te enseño las recetas que encuentre para que elijas cuáles guardar.</p>
    <label class="btn pri big" style="width:100%">${ic('file')}Elegir un PDF<input type="file" accept="application/pdf,.pdf" class="vh" id="pdff"></label>
    <p class="amsg" id="pdfmsg" aria-live="polite" style="margin:14px 0 0"></p></div>`,sh=>{
    sh.querySelector('#pdff').addEventListener('change',async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;const msg=sh.querySelector('#pdfmsg');
      if(!/pdf$/i.test(f.type)&&!/\.pdf$/i.test(f.name)){msg.innerHTML='<span class="err">Ese archivo no es un PDF.</span>';return}
      sheetBusy=true;msg.innerHTML='<span class="spin"></span>Abriendo el PDF…';let res;
      try{res=await pdfLines(f,(p,n)=>{msg.innerHTML=`<span class="spin"></span>Leyendo la página ${p} de ${n}…`})}
      catch(x){sheetBusy=false;msg.innerHTML=`<span class="err">${x?.name==='PasswordException'?'Ese PDF tiene contraseña y no puedo abrirlo.':x?.message==='pdf'?'No he podido cargar el lector de PDF. ¿Tienes conexión?':'No he podido abrir ese PDF.'}</span>`;return}
      sheetBusy=false;const chars=res.lines.reduce((s,l)=>s+l.t.length,0);
      if(chars<40){msg.innerHTML='<span class="note" style="display:block">Este PDF no tiene texto que pueda leer: parece una imagen escaneada. Para eso hará falta pasar la imagen a texto, la parte de «foto de una página» que aún no está hecha.</span>';return}
      const recs=splitRecipes(res.lines,res.pages);
      if(!recs.length){msg.innerHTML='<span class="note" style="display:block">He leído el PDF pero no encuentro recetas con ingredientes y pasos. Puedes copiar el texto y usar «Pegar el texto».</span>';return}
      pdfReview(recs,f.name.replace(/\.pdf$/i,''),res)})})}
function pdfReview(recs,nombre,res){const have=new Set(S.list.map(r=>norm(r.titulo)));
  recs.forEach((r,i)=>{if(!r.titulo)r.titulo=`Receta ${i+1}`;r._dup=have.has(norm(r.titulo))});
  const count=sh=>{const n=sh.querySelectorAll('[data-pi]:checked').length;const b=sh.querySelector('#pgo');b.disabled=!n;b.lastChild.textContent=n?`Guardar ${plural(n,'receta','recetas')}`:'Guardar'};
  openSheet(head(plural(recs.length,'receta encontrada','recetas encontradas'))+`<p class="hint" style="font-size:15px;margin:-4px 0 12px">En «${esc(nombre)}»${res.leidas<res.pages?` (he leído las primeras ${res.leidas} páginas de ${res.pages})`:''}. Revisa los nombres y desmarca lo que no quieras. Se guardan como «por probar» y luego puedes editarlas y ponerles foto.</p>
    <div class="trow" style="margin-bottom:8px"><button type="button" class="btn sm" id="pall">Marcar todas</button><button type="button" class="btn sm" id="pnone">Ninguna</button></div>
    <ul class="pdfl">${recs.map((r,i)=>{const warn=!r.ingredientes.length?'sin ingredientes':!r.pasos.length?'sin pasos':'';return `<li class="pdi"><input type="checkbox" class="cbx" data-pi="${i}" ${r._dup?'':'checked'} aria-label="Guardar ${esc(r.titulo)}">
      <div class="pdb"><label class="vh" for="pt${i}">Nombre</label><input id="pt${i}" class="ptit" data-ti="${i}" value="${esc(r.titulo)}" maxlength="160">
      <small>${[plural(r.ingredientes.length,'ingrediente','ingredientes'),plural(r.pasos.length,'paso','pasos'),r.categoria||'',r.raciones?plural(r.raciones,'ración','raciones'):'','pág. '+r.pagina].filter(Boolean).map(esc).join(' · ')}${warn?` · <b class="warn-t">${warn}</b>`:''}${r._dup?' · <b class="warn-t">ya la tienes</b>':''}</small>
      <details><summary>Ver la receta</summary>${r.ingredientes.length?`<p class="lbl">Ingredientes</p><ul>${r.ingredientes.map(s=>`<li>${esc(s)}</li>`).join('')}</ul>`:''}${r.pasos.length?`<p class="lbl">Preparación</p><ol>${r.pasos.map(s=>`<li>${esc(s)}</li>`).join('')}</ol>`:''}</details></div></li>`}).join('')}</ul>
    <div class="sh-foot"><button type="button" class="btn" id="pback">Otro PDF</button><span class="sp"></span><button type="button" class="btn pri" id="pgo">${ic('check')}<span>Guardar</span></button></div>`,sh=>{
    count(sh);sh.querySelector('.pdfl').addEventListener('change',()=>count(sh));
    sh.querySelector('#pall').addEventListener('click',()=>{sh.querySelectorAll('[data-pi]').forEach(c=>c.checked=true);count(sh)});
    sh.querySelector('#pnone').addEventListener('click',()=>{sh.querySelectorAll('[data-pi]').forEach(c=>c.checked=false);count(sh)});
    sh.querySelector('#pback').addEventListener('click',pdfSheet);
    sh.querySelector('#pgo').addEventListener('click',()=>{const ids=[...sh.querySelectorAll('[data-pi]:checked')].map(c=>+c.dataset.pi);const now=Date.now();
      ids.forEach((i,k)=>{const r=recs[i];const t=sh.querySelector(`[data-ti="${i}"]`).value.trim()||r.titulo;const {_dup,pagina,...rest}=r;
        putIn('recipes',{...rest,titulo:t,categoria:rest.categoria||guessCat(t),etiquetas:[],origen:{tipo:'otro',nombre:nombre.slice(0,120),url:''},estado:'probar',pendiente:!(r.ingredientes.length&&r.pasos.length),hechas:[],favorita:false,valoracion:0,creado:now-k})});
      commit();closeSheet(true);S.fil='all';S.sort='reciente';S.q='';$('#q').value='';goTab('recetas');renderList();
      toast(`${plural(ids.length,'receta añadida','recetas añadidas')} a tu recetario`)})})}
