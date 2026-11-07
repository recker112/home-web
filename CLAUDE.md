# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

Hub y portfolio personal de reckernode.dev: enlaces a los servicios del homelab,
skills, proyectos y un arcade jugable, todo en estética pixel art.

**La interfaz, los comentarios y la documentación están en español.** Mantén ese
idioma al añadir código o textos.

## Dónde se trabaja

Todo el código vive en `frontend/`: no hay backend, ni base de datos, ni API. Es
una SPA estática. En `docker/` solo está lo del despliegue —la configuración de
nginx y el script de arranque del contenedor—, que se usa desde `Dockerfile.prod`.

```bash
cd frontend
npm install
npm run dev            # servidor de desarrollo (puerto 5173 por defecto)
npm run build          # check:tracks + tsc -b + vite build
npm run lint           # oxlint
npm run check:tracks   # valida los presets del secuenciador
npm run preview        # sirve dist/
npm run icon           # regenera los PNG del icono desde public/favicon.svg
```

El usuario suele tener su propio `npm run dev` abierto desde VS Code. Si
necesitas levantar el servidor para comprobar algo, **usa otro puerto**
(`npm run dev -- --port 5178`) y ciérralo al terminar.

## Verificación: no hay tests

No hay test runner ni suite de pruebas, así que "ejecutar un test" no aplica. Lo
que sí funciona para verificar cambios sin navegador:

- `npm run build` cubre los tipos; `npm run lint` no debe dejar avisos.
- **Smoke test por render**: compila una entrada temporal con
  `npx vite build --ssr <entry>.tsx --outDir dist-ssr` y ejecútala con Node
  pasando shims mínimos (`window.matchMedia`, `document.documentElement.dataset`,
  `localStorage`). `renderToStaticMarkup(<App />)` recorre todos los componentes
  y delata errores de render. Para probar un estado concreto, monta el contexto a
  mano (`<AreaContext.Provider value={{ area, setArea: () => {} }}>`) en lugar de
  usar el provider real. Borra la entrada y `dist-ssr` al acabar.
- **Pixel art**: los sprites se pueden volcar a PNG y mirarlos. Es la única forma
  de saber si un dibujo se lee; varios iconos parecían correctos en ASCII y no lo
  eran.

## Arquitectura

### El contenido está separado del código

`src/data/site.ts` (perfil, servicios, skills, proyectos, intereses, enlaces,
navegación) y `src/data/tracks.ts` (presets del secuenciador) concentran todo el
texto y los datos. Cambiar contenido no debería obligar a tocar componentes: si
te ves editando un `.tsx` para cambiar una frase, probablemente falte un campo en
`site.ts`.

`profile.availability` es la excepción: cambia demasiado a menudo como para
recompilar cada vez, así que se resuelve al cargar la página con
`runtimeText()` de `data/runtime.ts`. Manda `window.__RN_CONFIG__` —que el
contenedor reescribe en `config.js` al arrancar, a partir de `RN_AVAILABILITY`
(`docker/40-runtime-config.sh`)—, luego `VITE_RN_AVAILABILITY` de un `.env` para
desarrollo, y si no hay nada, el texto de `site.ts`.

Dos cosas se rompen con facilidad aquí: **`config.js` se carga en `index.html`
antes del módulo** y sin caché en nginx (si se cachea, la disponibilidad se queda
congelada), y el script de arranque **escribe con `printf`, no con `echo`**,
porque el `echo` de ash deshace el escapado de comillas y barras. Para añadir
otro texto configurable hay que tocar `FROM_ENV` en `runtime.ts` y el script.

### Rutas: una portada y un 404

React Router (`BrowserRouter` en `main.tsx`) solo tiene dos rutas en `App.tsx`:
`/` monta `pages/Home.tsx` (todas las secciones y el footer) y `*` monta
`pages/NotFound.tsx`, cuyos textos están en `notFound` de `site.ts`. Navbar,
fondo, cursor, reproductor y `MusicDock` viven fuera de `<Routes>`, así que la
música no se corta al cambiar de ruta.

- Las secciones siguen siendo anclas con `scrollIntoView`, no rutas. Fuera de
  la portada, `Navbar` y `MusicDock` navegan a `/#seccion` y `Home` salta al
  ancla al montarse: el navegador solo lo hace en la carga inicial.
- `MusicDock` vuelve a buscar `#musica` en cada cambio de ruta; el nodo es
  nuevo al regresar a la portada.
- nginx responde **404 de verdad** a cualquier ruta que no sea `/` ni un
  archivo, con `index.html` de cuerpo (`error_page` dentro de `location /`,
  no en `server`, para que un asset ausente de `/assets/` no devuelva la SPA). Si se añade
  una ruta nueva en React, hay que darla de alta también en `nginx.conf` o
  llegará con estado 404.

### Pixel art: mapas ASCII, no imágenes ni librerías de iconos

`components/pixelRuntime.ts` convierte mapas de caracteres en `<rect>` de SVG,
comprimiendo cada fila en tramos del mismo color y cacheando por cadena.

- `PixelIcon.tsx`: sprites de **16x16** con una paleta compartida (`#` es
  `currentColor`, los dígitos son colores del tema).
- `ServerRack.tsx`: sprite de **24x24** con su propia paleta.

Para añadir o editar un icono se pinta el mapa ASCII. **Todas las filas deben
tener exactamente la misma longitud**; un carácter de más rompe la rejilla en
silencio. Los colores salen de variables CSS, así que los sprites cambian con el
tema. A 16x16 hay formas que simplemente no caben — no insistas en dibujos
demasiado detallados.

### Sin librería de UI: CSS plano con variables

No hay MUI, Tailwind ni CSS-in-JS, y es deliberado: Material Design y el pixel
art se llevan mal. Cada componente tiene su `.css` al lado con clases
prefijadas.

Los tokens viven en `src/styles/base.css`, en `:root` y `:root[data-theme='light']`.
**Usa siempre las variables**, nunca colores literales, o el tema claro se rompe.
El lenguaje visual es: bordes duros de 2-4 px, `box-shadow` sólido y desplazado
(nunca difuminado), cero `border-radius` y transiciones con `steps()`.

El tema se aplica en un script inline de `index.html` **antes del primer paint**;
`useTheme` lo lee del `dataset` en vez de recalcularlo. Si eso se cambia, vuelve
el parpadeo de color al cargar.

### Providers y contextos van en archivos separados

`audio/context.ts` + `audio/SoundProvider.tsx`, `state/areaContext.ts` +
`state/AreaProvider.tsx`. El contexto y su hook en un `.ts`, el componente
provider en un `.tsx`. No es estético: oxlint avisa con
`react(only-export-components)` si un módulo exporta a la vez componentes y otras
cosas, y eso rompe el refresco en caliente. Sigue el patrón al añadir contextos.

### Skills y Proyectos comparten un único filtro

`AreaProvider` envuelve a ambas secciones en `App.tsx`. Los proyectos declaran
`areas: SkillCategory[]`, las mismas categorías que las skills, y eso es lo que
une las dos secciones. **La lógica de qué se ve con cada área vive solo en
`state/areaSelectors.ts`**; estaba duplicada en tres sitios y es cuestión de
tiempo que discrepen. Si una categoría se queda sin proyectos, Proyectos muestra
un estado vacío en vez de una sección en blanco.

### Audio: todo generado, ningún archivo

Los efectos y los instrumentos se sintetizan con Web Audio. `ensureContext()`
crea el `AudioContext` de forma perezosa y lo reanuda (Safari e iOS arrancan
suspendidos). Los SFX de interfaz **salen silenciados** y el usuario los activa
en la barra superior; el secuenciador suena igual, porque sonar es su función.

### El reproductor de música

`music/context.ts` + `music/MusicProvider.tsx`, y la interfaz en
`components/MusicPlayer.tsx` (incrustado en la sección) y
`components/MusicDock.tsx` (flotante). Las canciones son MP3 de `public/`
declarados en `src/data/music.ts`.

- El elemento `<audio>` vive en el proveedor, que envuelve toda la
  aplicación. Es lo que permite que el mando pase de flotar a incrustarse
  sin cortar la canción: se monta y desmonta la interfaz, nunca el audio.
- **Van dos contextos a propósito.** `MusicContext` cambia poco;
  `MusicTimeContext` lleva solo el tiempo, que avanza unas cuatro veces por
  segundo. Si viajaran juntos, cada tic arrastraría al secuenciador y a
  todo lo que escuche al reproductor. Solo las barras de progreso usan
  `useMusicTime`.
- El mando flotante se aparta con un `IntersectionObserver` sobre
  `#musica`. Nunca reproduce solo: además de ser lo buscado, los
  navegadores lo bloquean sin un gesto previo.
- La ruta del MP3 pasa por `encodeURI`: los nombres de archivo llevan
  espacios.

### El secuenciador es la parte delicada

`components/arcade/Sequencer.tsx` y `arcade/notes.ts`:

- El patrón es un `Record<nota, string>` de `'x'` y `'.'`. Ese formato es el
  mismo que usan los presets, hace barata la memoización por fila y permite
  conservar los pasos al reducir la longitud del patrón.
- `notes.ts` genera C3–B5 cromático por fórmula MIDI. `normalizeRowId` acepta
  bemoles, minúsculas y espacios; devuelve `null` fuera de rango.
- El tiempo lo marca el **reloj del `AudioContext`** con planificación por
  adelantado, no `setInterval` a secas, que se desviaría. El scheduler lee
  `patternRef` / `bpmRef` / `stepsRef` para no reiniciarse cuando editas.
- Rendimiento: filas memoizadas y cabezal de reproducción como elemento aparte.
  Con 64 pasos hay ~2500 celdas y sin eso va a tirones.
- `--cell` y `--gap` se inyectan desde JS al CSS: es la única forma de que el
  cabezal no se desalinee de las celdas.

Los presets se escriben a mano en `src/data/tracks.ts`; `npm run check:tracks`
detecta notas fuera de rango y cadenas con pasos de más o de menos, y el build lo
ejecuta antes de compilar.

### Estado persistido

Claves `rn.*` en `localStorage`: `rn.theme`, `rn.a11y`, `rn.sound`,
`rn.aim.best`, `rn.canvas`, `rn.track`. `useLocalStorage` no escribe si el valor no cambia
(pintar arrastrando provocaría una escritura por fotograma).

### Movimiento y accesibilidad

`prefers-reduced-motion` se respeta de verdad: el fondo se dibuja quieto, el
cursor de mira no aparece y los efectos de tecleo se saltan la animación. Al
añadir animación, compruébalo.

Aparte está el **modo de accesibilidad** para baja visión, que se enciende con
el botón del ojo de la barra superior. Lo lleva `state/a11y.ts`: un store
diminuto con `useSyncExternalStore` en vez de un contexto, porque lo consultan
sitios que no cuelgan de un proveedor común (`useTypewriter` entre ellos).
Marca `data-a11y='on'` en el `<html>` —lo aplica el script inline de
`index.html` antes del primer paint, igual que el tema— y `styles/a11y.css`
cuelga de ahí: fuente de palo en lugar de la pixel, raíz al 140 %, tokens de
contraste alto y animaciones apagadas. `App.tsx` además no monta `Backdrop` ni
`Cursor`.

Dos avisos al tocarlo. Los tamaños en `rem` de la web son diminutos (0.4–0.55)
porque Press Start 2P llena todo el em; con una fuente normal serían 6 px, así
que `a11y.css` lleva una **lista explícita de clases con un suelo de tamaño**:
si creas una etiqueta pequeña nueva, añádela ahí. Y las reglas del modo se
apoyan en la especificidad de `:root[data-a11y='on']`, no en el orden del
archivo.

## Scripts propios

`scripts/check-tracks.ts` y `scripts/make-icon.mjs` no usan dependencias. Node
ejecuta el TypeScript directamente, sin flags. `make-icon.mjs` escribe el PNG a
mano con `zlib` y ajusta el tamaño al múltiplo que toque para que los píxeles
queden exactos.
