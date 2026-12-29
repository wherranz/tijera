# Tijera

Editor de video multipista que funciona en el navegador: cortes, audio separado, transiciones, subtítulos por voz, títulos, filtros y exportación a MP4. Los videos se procesan en el propio dispositivo.

## Abrirlo en local

```bash
python3 -m http.server 8000
```

Luego abre http://localhost:8000 en Chrome o Edge. No hace falta compilar nada.

## Estructura

- `js/model.js`: proyecto, pistas, cortes, historial y subtítulos
- `js/engine.js`, `js/transitions.js`: composición de cada fotograma
- `js/media.js`: importación, reproducción y mezcla de audio
- `js/export.js`: exportación con WebCodecs
- `js/speech.js`, `js/asr-worker.src.js`: silencios y transcripción
- `js/ui.js`, `js/panels.js`: interfaz
- `vendor/`: mediabunny, codificador AAC y motor de voz (se regenera con `build.sh`)
- `models/`: Whisper base y small, comprimidos y partidos (se regenera con `pack-models.py`)

Las funciones que usan Claude solo aparecen cuando la página se abre en claude.ai.

## Dependencias de `build.sh`

`mediabunny` 1.66.8, `@mediabunny/aac-encoder` 1.66.8, `@huggingface/transformers` 4.3.2 y `esbuild`. Los modelos vienen de `onnx-community/whisper-base_timestamped` y `whisper-small_timestamped`.

## Reencuadre

`js/layout.js` calcula qué parte del original va en cada panel, `js/crop.js` es la ventana para elegirlo y `js/reframe.js` busca caras, cambios de plano y objetos. La detección de caras usa YuNet (`models/caras.bin`, licencia MIT, opencv/opencv_zoo) y corre en el navegador: el video no se sube.

## Proyectos

`js/projects.js` guarda todos los proyectos en IndexedDB, en este navegador. Los proyectos comparten archivos por su id, y un archivo solo se borra cuando ningún proyecto lo usa.
