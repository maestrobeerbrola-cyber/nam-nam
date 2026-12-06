/* Lector de enlaces de Ñam Ñam (Cloudflare Worker).
   El navegador no deja que una app lea páginas de otras webs. Este pequeño intermediario descarga la página
   (o la foto) que le pide Ñam Ñam y se la devuelve con permiso para leerla. No guarda nada.
   Solo atiende peticiones que vienen de tus apps de GitHub Pages, para que nadie más lo use. */
const PERMITIDOS = ['https://maestrobeerbrola-cyber.github.io'];
const MAX = 8 * 1024 * 1024; // 8 MB

export default {
  async fetch(request) {
    const origin = request.headers.get('Origin') || '';
    const ok = PERMITIDOS.includes(origin);
    const cors = {
      'Access-Control-Allow-Origin': ok ? origin : PERMITIDOS[0],
      'Access-Control-Allow-Methods': 'GET, OPTIONS',
      'Access-Control-Expose-Headers': 'X-Final-Url',
      'Vary': 'Origin'
    };
    const fallo = (status, msg) => new Response(JSON.stringify({ error: msg }), { status, headers: { ...cors, 'Content-Type': 'application/json; charset=utf-8' } });
    if (request.method === 'OPTIONS') return new Response(null, { headers: cors });
    if (request.method !== 'GET') return fallo(405, 'Solo GET');
    if (!ok) return fallo(403, 'Origen no permitido');

    const pedido = new URL(request.url).searchParams.get('url') || '';
    let destino;
    try { destino = new URL(pedido); } catch (e) { return fallo(400, 'Dirección no válida'); }
    if (!/^https?:$/.test(destino.protocol)) return fallo(400, 'Solo direcciones web');

    let r;
    try {
      r = await fetch(destino.href, {
        redirect: 'follow',
        headers: {
          'User-Agent': 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36',
          'Accept': 'text/html,application/xhtml+xml,image/avif,image/webp,image/*;q=0.9,*/*;q=0.8',
          'Accept-Language': 'es-ES,es;q=0.9,en;q=0.6'
        },
        cf: { cacheTtl: 3600, cacheEverything: true }
      });
    } catch (e) {
      return fallo(502, 'No se ha podido conectar con la web');
    }
    const tipo = r.headers.get('Content-Type') || '';
    if (!/^(text\/html|application\/xhtml\+xml|text\/plain|image\/)/i.test(tipo)) return fallo(415, 'No es una página ni una imagen');
    const largo = +(r.headers.get('Content-Length') || 0);
    if (largo > MAX) return fallo(413, 'Demasiado grande');

    return new Response(r.body, {
      status: r.status,
      headers: { ...cors, 'Content-Type': tipo, 'X-Final-Url': r.url || destino.href, 'Cache-Control': 'private, max-age=600' }
    });
  }
};
