// Configuración de Ñam Ñam.
// googleClientId: el «ID de cliente» de Google. Es el mismo que usa Ex Libris, porque las dos apps viven en
//   https://maestrobeerbrola-cyber.github.io y Google autoriza la dirección, no cada app por separado.
// lectorUrl: dirección del lector de enlaces (un Worker de Cloudflare, ver worker/README.md).
//   Si lo dejas vacío, se puede pegar en Ajustes dentro de la app.
window.NAMNAM_CONFIG = {
  googleClientId: '120970057101-90lb61o5f1uo92m425pe4judm4jcbjre.apps.googleusercontent.com',
  lectorUrl: 'https://nam-nam-lector.maestrobeerbrola.workers.dev'
};
