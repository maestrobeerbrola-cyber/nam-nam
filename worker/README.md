# Lector de enlaces de Ñam Ñam

Un Worker de Cloudflare gratuito que permite a Ñam Ñam leer recetas de otras webs (el navegador, por seguridad, no deja que una app lo haga directamente). El plan gratuito permite 100.000 lecturas al día, de sobra para un recetario.

## Ponerlo en marcha (una sola vez, unos 5 minutos, mejor desde el PC)

1. Crea una cuenta gratuita en <https://dash.cloudflare.com/sign-up>.
2. En el panel, entra en **Workers & Pages → Create → Create Worker** (o «Start with Hello World!»).
3. Ponle de nombre `nam-nam-lector` y pulsa **Deploy**.
4. Pulsa **Edit code**, borra todo lo que hay y pega el contenido de [`lector.js`](lector.js). Pulsa **Deploy**.
5. Copia la dirección del Worker (algo como `https://nam-nam-lector.TU-NOMBRE.workers.dev`).
6. Pégala en `config.js` (`lectorUrl`) o, en la app, en **Ajustes → Lector de enlaces**, y pulsa **Probar**.

Solo atiende peticiones que llegan desde `https://maestrobeerbrola-cyber.github.io`, así que nadie más puede usarlo. No guarda nada de lo que lee.
