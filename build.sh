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
# Mejora de imagen: @websr/websr 0.2.0 (MIT). models/hd: websr/cnn-l, websr/gan-s y realesr-general-x4v3 (Real-ESRGAN, BSD-3-Clause), de github.com/sb2702/websr v0.1.0
# Mejora de voz: @shiguredo/rnnoise-wasm 2025.1.5 (Apache-2.0; RNNoise, BSD-3-Clause)
if [ -d "$N/@websr/websr" ]; then echo "export { default } from '@websr/websr';" | NODE_PATH="$N" "$N/.bin/esbuild" --bundle --minify --format=esm --outfile="$D/vendor/websr.js"; fi
# Misma mejora para navegadores sin WebGPU: @websr/webgl (MIT), con websr/cnn-m, websr/cnn-s y Real-ESRGAN
if [ -d "$N/@websr/webgl" ]; then echo "export { default } from '@websr/webgl';" | NODE_PATH="$N" "$N/.bin/esbuild" --bundle --minify --format=esm --outfile="$D/vendor/websr-gl.js"; fi
if [ -d "$N/@shiguredo/rnnoise-wasm" ]; then NODE_PATH="$N" "$N/.bin/esbuild" "$D/js/voice-worker.src.js" --bundle --minify --format=iife --define:import.meta.url=self.location.href --define:window=self --outfile="$D/vendor/voice-worker.js"; fi
