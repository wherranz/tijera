#!/usr/bin/env python3
"""Parte los modelos Whisper (onnx-community/whisper-*_timestamped) en trozos servibles.
Uso: python3 pack-models.py <carpeta con base/ y small/>"""
import gzip, json, os, sys, shutil
src, out, CH = sys.argv[1], os.path.join(os.path.dirname(os.path.abspath(__file__)), 'models'), 24 * 2**20
wasm = os.path.getsize(os.path.join(os.path.dirname(out), 'vendor', 'ort.wasm'))
shutil.rmtree(out, ignore_errors=True)
ids = [m for m in ('base', 'small') if os.path.isdir(os.path.join(src, m))]
for m in ids:
    os.makedirs(os.path.join(out, m)); files = {}
    for root, _, fs in os.walk(os.path.join(src, m)):
        for f in fs:
            rel = os.path.relpath(os.path.join(root, f), os.path.join(src, m)); d = open(os.path.join(root, f), 'rb').read(); parts = []; gz = f.endswith('.onnx')
            if gz: d = gzip.compress(d, 9, mtime=0)                 # un 35 % menos de descarga
            flat = os.path.splitext(f)[0]
            for i in range(0, len(d), CH):
                n = f if f.endswith('.json') else f'{flat}.{i // CH}.bin'
                open(os.path.join(out, m, n), 'wb').write(d[i:i + CH]); parts.append(n)
            files[rel] = {'size': len(d), 'gz': gz, 'parts': parts}
    json.dump({'wasmSize': wasm, 'files': files}, open(os.path.join(out, m, 'manifest.json'), 'w'), indent=1)
json.dump(ids, open(os.path.join(out, 'index.json'), 'w'))
