# Tijera

Editor de video multipista que funciona en el navegador: cortes, audio separado, transiciones, subtítulos por voz, títulos, filtros y exportación a MP4. Los videos se procesan en el propio dispositivo.

## Abrirlo en local

```bash
python3 -m http.server 8000
```

Luego abre http://localhost:8000 en tu navegador. No hace falta compilar nada.

## Estructura

- `js/model.js`: proyecto, pistas, cortes, historial y subtítulos
- `js/engine.js`, `js/transitions.js`: composición de cada fotograma
- `js/media.js`: importación, reproducción y mezcla de audio
- `js/export.js`: exportación con WebCodecs
- `js/speech.js`, `js/asr-worker.src.js`: silencios y transcripción
- `js/ui.js`, `js/panels.js`: interfaz
- `vendor/`: mediabunny, codificador AAC y motor de voz (se regenera con `build.sh`)
- `models/`: Whisper base y small, comprimidos y partidos (se regenera con `pack-models.py`)


## Dependencias de `build.sh`

`mediabunny` 1.66.8, `@mediabunny/aac-encoder` 1.66.8, `@huggingface/transformers` 4.3.2 y `esbuild`. Los modelos vienen de `onnx-community/whisper-base_timestamped` y `whisper-small_timestamped`.

## Reencuadre

`js/layout.js` calcula qué parte del original va en cada panel, `js/crop.js` es la ventana para elegirlo y `js/reframe.js` busca caras, cambios de plano y objetos. La detección de caras usa YuNet (`models/caras.bin`, licencia MIT, opencv/opencv_zoo) y corre en el navegador: el video no se sube.

## Proyectos

`js/projects.js` guarda todos los proyectos en IndexedDB, en este navegador. Los proyectos comparten archivos por su id, y un archivo solo se borra cuando ningún proyecto lo usa.

## Mejora de voz e imagen

- **Voz** (`js/voice.js`, `js/voice-worker.src.js`): RNNoise quita el ruido y después se ecualiza, comprime e iguala el volumen a unos −16 LUFS. Crea una pista aparte, solo con los tramos que suenan en la línea de tiempo, y no toca el original.
- **Imagen** (`js/hd.js`, `js/enhance.js`): sube los videos a 1080p o 4K, o limpia los que ya son HD, en la tarjeta gráfica: con WebGPU si existe, y si no con WebGL (`vendor/websr-gl.js`). «Básica» no usa IA y funciona en cualquier equipo. «Rápida» usa `websr/cnn-l`, «Equilibrada» usa `websr/gan-s` (derivada de Real-ESRGAN) y «Máxima» usa `realesr-general-x4v3` de Real-ESRGAN. Solo procesa el trozo usado y permite volver al original. La IA reconstruye detalle probable; no recupera lo que la cámara no grabó.

Licencias: WebSR y WebSR WebGL (MIT), Real-ESRGAN (BSD-3-Clause), rnnoise-wasm (Apache-2.0) y RNNoise (BSD-3-Clause). Los textos están en `vendor/licencias/`.

## Navegadores

Todo funciona en el navegador, sin cuentas ni servicios externos, en las versiones actuales de Chrome, Edge, Firefox y Safari. `js/moments.js` busca los mejores momentos con reglas locales sobre la transcripción. Si el navegador no descodifica audio por partes (Safari anterior al 26), se descodifica el archivo entero.

## Temas

`js/theme.js` cambia los colores de la interfaz y recuerda la elección en este navegador. Cada tema es una línea de variables en `css/app.css`; para añadir otro, copia una y ponle nombre en `THEMES`.

## Respaldos y uso sin internet

`js/backup.js` guarda un proyecto con todos sus archivos en un `.tijera` y lo vuelve a abrir en cualquier computador. `sw.js` conserva una copia de la aplicación para abrirla sin conexión; si añades un archivo a `js/`, ponlo también en su lista `APP`.

## Transcripción

`js/speech.js` parte el audio por las pausas y reparte los trozos entre varios trabajadores según los núcleos y la memoria del equipo. El audio se guarda en trozos de un minuto, así que un video de varias horas no se carga entero en memoria.

## Iglesia

- `js/biblia.js` entiende citas escritas («1 Co 13:4-7») y dichas («primera de Corintios trece, del cuatro al siete»). `js/cards.js` dibuja versículos, nombre y portadas; `js/iglesia.js` guarda la marca y la pone en el video. `syncMarca()` en `js/model.js` mantiene la entrada, el logo y el cierre en su sitio cuando cambia el contenido.
- `models/biblia/rv1909.bin`: Reina-Valera 1909, dominio público. Se quitaron los títulos de los salmos del primer versículo y se actualizaron las tildes («fué» → «fue», «á» → «a»).
- `models/biblia/vbl.bin`: Versión Biblia Libre, © Jonathan Gallagher 2022, licencia [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). El texto no se cambió, solo el formato del archivo; ese archivo conserva la misma licencia.
- Los dos textos vienen de [open-bibles](https://github.com/seven1m/open-bibles) (eBible.org) y se preparan con `pack-biblia.py`.

## Clips y exportación

- `js/clips.js` busca fragmentos con `js/moments.js`, deja editar su título y sus límites, y los exporta en serie o los guarda como proyectos. Trabaja sobre una copia del proyecto (`S.lock` evita que se guarde a medias). `js/zip.js` los junta en un ZIP.
- `startOpts()` y `outInfo()` en `js/export.js` eligen resolución, fotogramas y bitrate según el video de origen, para no exportar por debajo de su calidad.

## Edición fina

- **Movimiento animado**: `c.kf` guarda posiciones en el tiempo del archivo; `posed()` en `js/model.js` calcula la de cada momento.
- **Música**: `c.duck` es cuánto baja. `duckBuild()` en `js/media.js` saca de la onda de los demás clips cuándo se habla; la vista previa y la exportación usan la misma curva.
- **Emojis**: se guardan en la palabra (`w.e`), en `js/emojis.js`. Los dibuja la tipografía de emojis de cada sistema.
- **Fondo**: `js/fondo.js` recorta personas con PP-HumanSeg (Apache-2.0, [opencv_zoo](https://github.com/opencv/opencv_zoo)). `models/persona.bin` se prepara con `pack-persona.py`, que redondea los pesos a 7 bits para que ocupe menos.

## Comodidad

- **Varios clips**: `S.many` guarda la selección y `Mo.sels()` la devuelve. Las acciones comunes están en `js/grupo.js`.
- **Exportar**: `js/salida.js` es la ventana. `P.range` es el tramo marcado; `exportVideo`, `exportAudio`, `toSRT` y `toText` aceptan inicio y final.
- **Ayuda**: la lista de atajos y el recorrido están en `js/guia.js`. Al añadir un atajo en `js/ui.js`, añádelo también a `KEYS`.

## Recetas, pausas, buscar y alargar

- **Recetas** (`js/recetas.js`): se guardan en `kv 'recetas'`. Los pasos se hacen sobre una copia (`S.lock`) y quedan como un solo cambio.
- **Entrada y cierre propios**: el archivo está en `files 'marca:entrada'` y `'marca:cierre'`; la limpieza de archivos no los toca.
- **Pausas**: `quiet()` en `js/media.js` busca el silencio real en la onda antes de cortar.
- **Alargar** (`js/alargar.js`): `cutRange` guarda en `P.extra` las palabras cortadas, en el tiempo del archivo, y `extend()` las devuelve.
