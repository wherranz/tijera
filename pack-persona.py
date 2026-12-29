# Redondea los pesos de PPHumanSeg para que comprimido ocupe menos; la estructura no cambia. Uso: low.py entrada.onnx salida.bin bits
import sys,gzip,onnx,numpy as np
from onnx import numpy_helper as nh
m=onnx.load(sys.argv[1]);bits=int(sys.argv[3]);n=0
def low(a):
    f,e=np.frexp(a);return np.ldexp(np.round(f*2**bits)/2**bits,e).astype(np.float32)
for t in m.graph.initializer:
    if t.data_type==1:
        a=nh.to_array(t);n+=a.size
        if a.size>64:t.CopyFrom(nh.from_array(low(a),t.name))
for nd in m.graph.node:
    for at in nd.attribute:
        if at.name=='value' and at.t.data_type==1:
            a=nh.to_array(at.t);n+=a.size
            if a.size>64:at.t.CopyFrom(nh.from_array(low(a),at.t.name))
b=m.SerializeToString();z=gzip.compress(b,9,mtime=0);open(sys.argv[2],'wb').write(z);open(sys.argv[2]+'.onnx','wb').write(b);print(bits,n,len(b),len(z))
