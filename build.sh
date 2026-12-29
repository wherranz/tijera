#!/bin/sh
# Prepara vendor/: librerías y trabajador de voz. Uso: sh build.sh <carpeta con node_modules>
set -e
N="$1/node_modules"; D="$(cd "$(dirname "$0")" && pwd)"
cp "$N/mediabunny/dist/bundles/mediabunny.min.mjs" "$D/vendor/mediabunny.js"
cp "$N/@mediabunny/aac-encoder/dist/bundles/mediabunny-aac-encoder.min.mjs" "$D/vendor/aac-encoder.js"
cp "$N/onnxruntime-web/dist/ort-wasm-simd-threaded.wasm" "$D/vendor/ort.wasm"
NODE_PATH="$N" "$N/.bin/esbuild" "$D/js/asr-worker.src.js" --bundle --minify --format=iife --define:import.meta.url=self.location.href --alias:onnxruntime-web/webgpu="$N/onnxruntime-web/dist/ort.wasm.bundle.min.mjs" --outfile="$D/vendor/asr-worker.js"
# models/caras.bin es YuNet (face_detection_yunet_2023mar.onnx, licencia MIT, github.com/opencv/opencv_zoo)
NODE_PATH="$N" "$N/.bin/esbuild" "$D/js/face-worker.src.js" --bundle --minify --format=iife --define:import.meta.url=self.location.href --alias:onnxruntime-web/webgpu="$N/onnxruntime-web/dist/ort.wasm.bundle.min.mjs" --outfile="$D/vendor/face-worker.js"
