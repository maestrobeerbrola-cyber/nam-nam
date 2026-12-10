// Recoge recetas nuevas de las webs de fuentes.json y escribe novedades.json.
// Se ejecuta a diario desde GitHub Actions (Node 20, sin dependencias). Las fuentes que fallan se anotan y se saltan.
import fs from 'node:fs/promises';

const MAX_DIAS = 21, MAX_POR_FUENTE = 10, MAX_TOTAL = 90;
const cfg = JSON.parse(await fs.readFile('fuentes.json', 'utf8'));
const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', laquo: '«', raquo: '»', ndash: '–', mdash: '—', hellip: '…', iexcl: '¡', iquest: '¿', rsquo: '’', lsquo: '‘', ldquo: '“', rdquo: '”', ntilde: 'ñ', aacute: 'á', eacute: 'é', iacute: 'í', oacute: 'ó', uacute: 'ú' };
const decode = s => String(s ?? '')
  .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
  .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
  .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(+d))
  .replace(/&([a-z]+);/gi, (m, n) => ENT[n.toLowerCase()] ?? m);
const strip = s => decode(decode(s).replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();
const tag = (xml, name) => { const m = new RegExp(`<${name}(?:\\s[^>]*)?>([\\s\\S]*?)</${name}>`, 'i').exec(xml); return m ? m[1] : ''; };
const attr = (xml, name, a) => { const m = new RegExp(`<${name}[^>]*\\s${a}="([^"]*)"`, 'i').exec(xml); return m ? decode(m[1]) : ''; };
const corta = (s, n) => s.length <= n ? s : s.slice(0, Math.max(s.lastIndexOf(' ', n - 1), n * 0.6)) + '…';
function imagen(b) {
  const c = attr(b, 'media:content', 'url') || attr(b, 'media:thumbnail', 'url') || (/image\//i.test(attr(b, 'enclosure', 'type')) ? attr(b, 'enclosure', 'url') : '');
  if (c) return c;
  const html = decode(tag(b, 'content:encoded') || tag(b, 'description') || tag(b, 'content'));
  const m = /<img[^>]+src="([^"]+)"/i.exec(html); return m ? decode(m[1]) : '';
}
function parse(xml) {
  const blocks = xml.match(/<item[\s>][\s\S]*?<\/item>/gi) || xml.match(/<entry[\s>][\s\S]*?<\/entry>/gi) || [];
  return blocks.map(b => {
    const fecha = strip(tag(b, 'pubDate') || tag(b, 'published') || tag(b, 'updated') || tag(b, 'dc:date'));
    return { titulo: strip(tag(b, 'title')), url: strip(tag(b, 'link')) || attr(b, 'link', 'href'), fecha: fecha ? new Date(fecha) : null,
      resumen: corta(strip(tag(b, 'description') || tag(b, 'summary')), 200), imagen: imagen(b) };
  });
}
async function get(url) {
  const c = new AbortController(); const t = setTimeout(() => c.abort(), 20000);
  try {
    const r = await fetch(url, { signal: c.signal, redirect: 'follow', headers: { 'User-Agent': 'Mozilla/5.0 (NamNam; lector de recetas personal)', 'Accept': 'application/rss+xml, application/atom+xml, application/xml, text/xml;q=0.9, */*;q=0.5' } });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    return await r.text();
  } finally { clearTimeout(t); }
}
const lim = Date.now() - MAX_DIAS * 864e5;
const todos = [], estado = [], vistos = new Set(), conDatos = new Set();
for (const f of cfg.fuentes) {
  if (conDatos.has(f.nombre)) { estado.push({ nombre: f.nombre, rss: f.rss, ok: true, n: 0, nota: 'ya cubierta por otra dirección' }); continue; }
  try {
    const items = parse(await get(f.rss));
    let n = 0;
    for (const it of items) {
      if (n >= MAX_POR_FUENTE) break;
      if (!it.titulo || !/^https:\/\//.test(it.url) || vistos.has(it.url)) continue;
      if (it.fecha && (isNaN(it.fecha) || it.fecha < lim)) continue;
      if (f.filtro && !it.url.toLowerCase().includes(f.filtro.toLowerCase()) && !it.titulo.toLowerCase().includes(f.filtro.toLowerCase())) continue;
      vistos.add(it.url);
      todos.push({ titulo: it.titulo, url: it.url, fuente: f.nombre, fecha: it.fecha && !isNaN(it.fecha) ? it.fecha.toISOString() : '', imagen: /^https:\/\//.test(it.imagen) ? it.imagen : '', resumen: it.resumen });
      n++;
    }
    if (n) conDatos.add(f.nombre);
    estado.push({ nombre: f.nombre, rss: f.rss, ok: true, n });
    console.log(`✓ ${f.nombre} (${f.rss}): ${items.length} entradas, ${n} recetas`);
  } catch (e) {
    estado.push({ nombre: f.nombre, rss: f.rss, ok: false, error: String(e.message || e) });
    console.log(`✗ ${f.nombre} (${f.rss}): ${e.message || e}`);
  }
}
todos.sort((a, b) => (b.fecha || '').localeCompare(a.fecha || ''));
const out = { actualizado: new Date().toISOString(), items: todos.slice(0, MAX_TOTAL), fuentes: estado };
await fs.writeFile('novedades.json', JSON.stringify(out, null, 1));
console.log(`Total: ${out.items.length} recetas de ${conDatos.size} webs`);
