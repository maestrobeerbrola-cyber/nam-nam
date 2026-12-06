# Ñam Ñam · Mi recetario

App web instalable (PWA) para guardar recetas en el móvil y en el PC, con sincronización en tu Google Drive.

**Dirección:** https://maestrobeerbrola-cyber.github.io/nam-nam/

## Qué hace (fase 1)

- **Recetario**: fichas con foto, raciones, tiempos, dificultad, categoría, etiquetas, origen, valoración, favoritas, «por probar», notas y «la próxima vez…». Búsqueda por nombre, ingrediente o etiqueta.
- **Raciones que se recalculan**: cambia de 4 a 2 raciones y las cantidades de los ingredientes se ajustan solas.
- **Modo cocinar**: pasos a pantalla completa, pantalla siempre encendida, lista de ingredientes para ir marcando y temporizadores que salen solos cuando un paso dice «hornea 20 minutos».
- **Añadir recetas** escribiéndolas, pegando el texto o desde un enlace (lee los datos de receta que publican casi todas las webs de cocina). Instalada en Android, aparece en el menú **Compartir**.
- **Sincronización con Google Drive** en un único archivo, `NamNam-recetario.json`.

## Próximas fases

2. Menú semanal y lista de la compra.
3. Despensa con escáner de códigos de barras.
4. Foto de una página (de un libro o una receta a mano) y novedades de webs de cocina.

## Puesta en marcha

1. **GitHub Pages**: *Settings → Pages → Source: GitHub Actions*. Cada cambio en `main` se publica solo.
2. **Google Drive**: usa el mismo ID de cliente que Ex Libris (`config.js`), porque las dos apps están en `https://maestrobeerbrola-cyber.github.io`.
3. **Lector de enlaces**: ver [`worker/README.md`](worker/README.md).
4. **Instalar**: abre la web en Chrome (Android) o Chrome/Edge (PC) y elige *Instalar aplicación*.

## Notas

- Comparte dominio con Ex Libris y Farma·Lab. Por eso el manifiesto lleva un `id` propio (`/nam-nam/`), el service worker solo toca cachés que empiezan por `namnam-` y los datos locales usan nombres con prefijo `namnam`. No borres los datos del sitio desde el navegador: afectaría a todas las apps del dominio.
- Los datos viven en cada dispositivo (IndexedDB) y se fusionan con el archivo de Drive receta a receta; gana el cambio más reciente.
- Para publicar una versión nueva, cambia `VERSION` en `sw.js` y en `app.js` (y el `?v=` de `index.html`).
