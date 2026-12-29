var N=Object.create;var V=Object.defineProperty;var j=Object.getOwnPropertyDescriptor;var I=Object.getOwnPropertyNames;var D=Object.getPrototypeOf,W=Object.prototype.hasOwnProperty;var H=(S,U)=>()=>{try{return U||S((U={exports:{}}).exports,U),U.exports}catch(O){throw U=0,O}};var q=(S,U,O,k)=>{if(U&&typeof U=="object"||typeof U=="function")for(let a of I(U))!W.call(S,a)&&a!==O&&V(S,a,{get:()=>U[a],enumerable:!(k=j(U,a))||k.enumerable});return S};var Y=(S,U,O)=>(O=S!=null?N(D(S)):{},q(U||!S||!S.__esModule?V(O,"default",{value:S,enumerable:!0}):O,S));var z=H((A,C)=>{(function(S,U){typeof A=="object"&&typeof C=="object"?C.exports=U():typeof define=="function"&&define.amd?define([],U):typeof A=="object"?A.WebSR=U():S.WebSR=U()})(self,()=>(()=>{"use strict";var S={82:(k,a,h)=>{Object.defineProperty(a,"__esModule",{value:!0});let p=h(5023);class b extends p.default{constructor(n,t,s){super(n,t,s),this.label="Anime4KConv16x4";let f=s.weights,u=s.bias;this.createUniform("kernel_offsets","array<vec4f, 9>"),this.createUniform("kernels","array<mat4x4f, 36>"),this.createUniform("bias","vec4f"),this.shader=this.createStandardShader(`
        
          @compute @workgroup_size(${this.num_work_groups}, ${this.num_work_groups}) fn main( @builtin(global_invocation_id) id: vec3<u32>) {
                if (id.x >= ${this.resolution.width}u || id.y >= ${this.resolution.height}u) { return; }
          
                let x = id.x;
                let y = id.y;
                
                let i = id.y*${this.resolution.width} + x;
                var result  = vec4f(0.0, 0.0, 0.0, 0.0);
                
                let coord = vec2<i32>( i32(x), i32(y));
                      
                 for(var i = 0u; i < 9; i++){
                   let pixel_loc = coord + vec2<i32>(kernel_offsets[i].xy);
                   if (pixel_loc.x >= 0 && pixel_loc.x < ${this.resolution.width} && pixel_loc.y >= 0 && pixel_loc.y < ${this.resolution.height}) {
                     let buff_ind = pixel_loc.y*${this.resolution.width} + pixel_loc.x;
                     let pix_val0 = inputBuffer0[buff_ind];
                     let pix_val1 = inputBuffer1[buff_ind];
                     result += kernels[i]*max(pix_val0, vec4f(0.0));
                     result += kernels[i+9]*max(pix_val1, vec4f(0.0));
                     result += kernels[i+18]*max(-1.0*pix_val0, vec4f(0.0));
                     result += kernels[i+27]*max(-1.0*pix_val1, vec4f(0.0));
                   }
                 }
                 

                    
                result += bias;
                
                outputBuffer[i] = result;
          }
        `),this.setUniform("kernel_offsets",new Float32Array([-1,-1,0,0,-1,0,0,0,-1,1,0,0,0,-1,0,0,0,0,0,0,0,1,0,0,1,-1,0,0,1,0,0,0,1,1,0,0])),this.setUniform("kernels",new Float32Array(f)),this.setUniform("bias",new Float32Array(u)),this.defaultSetup()}}a.default=b},991:(k,a,h)=>{Object.defineProperty(a,"__esModule",{value:!0});let p=h(5023);class b extends p.default{constructor(n,t,s){super(n,t,s),this.label="Anime4KConcat2",this.createUniform("bias","vec4f");let f=s.bias;this.shader=this.createStandardShader(`
        
          @compute @workgroup_size(${this.num_work_groups}, ${this.num_work_groups}) fn main( @builtin(global_invocation_id) id: vec3<u32>) {
                if (id.x >= ${this.resolution.width}u || id.y >= ${this.resolution.height}u) { return; }
          
                let x = id.x;
                let y = id.y;
                
                let i = id.y*${this.resolution.width} + x;
                var result  = vec4f(0.0, 0.0, 0.0, 0.0);
                
                let coord = vec2<i32>( i32(x), i32(y));
               
                let buff_ind = coord.y*${this.resolution.width} + coord.x;
               
                outputBuffer[buff_ind] = inputBuffer0[buff_ind] + inputBuffer1[buff_ind] + bias;
          }
        `),this.setUniform("bias",new Float32Array(f)),this.defaultSetup()}}a.default=b},1067:function(k,a,h){var p=this&&this.__awaiter||function(u,o,e,i){return new(e||(e=Promise))(function(r,d){function l(c){try{_(i.next(c))}catch(v){d(v)}}function x(c){try{_(i.throw(c))}catch(v){d(v)}}function _(c){var v;c.done?r(c.value):(v=c.value,v instanceof e?v:new e(function(m){m(v)})).then(l,x)}_((i=i.apply(u,o||[])).next())})};Object.defineProperty(a,"__esModule",{value:!0});let b=h(8200),g=h(5181),n=h(8548),t=h(1269),s=h(7471);class f extends g.default{constructor(o){super(o)}model(){let o=this.context,e=[],i=o.useF16(),r=i?2:4,d=o.buffer("x4v3_input",{channels:4,bitdepth:r}),l=o.buffer("x4v3_act_a",{channels:64,bitdepth:r}),x=o.buffer("x4v3_act_b",{channels:64,bitdepth:r}),_=o.buffer("x4v3_final",{channels:48,bitdepth:r}),c=this.weights.layers;e.push(new t.default(o.input,d,i));for(let $=0;$<c.length-1;$++){let y=c[$],P=$===0?d:$%2==1?l:x,B=$%2==0?l:x;e.push(new n.default(P,B,y,i))}let v=c.length-1,m=c[v],w=(v-1)%2==0?l:x;return e.push(new n.default(w,_,m,i)),e.push(new s.default([_,o.input],o.texture("output"),i)),e}feedForward(o,e){return p(this,void 0,void 0,function*(){this.context.input=o;let i=this.layers[0],r=this.layers[this.layers.length-1];i.inputs[0]=o,r.inputs[1]=o,i.lazyLoadSetup(),r instanceof b.default&&r.setOutput(e),r.lazyLoadSetup(),this.layers.forEach(d=>d.run())})}}a.default=f},1177:(k,a,h)=>{Object.defineProperty(a,"__esModule",{value:!0});let p=h(5023),b={same:0,s2:1,up:2};function g(s){let f=s?"vec4<f16>":"vec4f",u=s?"vec4<f16>(0.0h)":"vec4f(0.0)";return`${s?`enable f16;
`:""}
struct Params {
    out_w: u32, out_h: u32, in_w: u32, in_h: u32,
    in_stride: u32, in_offset: u32, in_vec4s: u32,
    out_stride: u32, out_offset: u32, out_vec4s: u32,
    crelu: u32, mode: u32,
}

@group(0) @binding(0) var<storage, read>       input: array<${f}>;
@group(0) @binding(1) var<storage, read_write> output: array<${f}>;
@group(0) @binding(2) var<storage, read>       kernels: array<${s?"mat4x4<f16>":"mat4x4f"}>;
@group(0) @binding(3) var<storage, read>       bias: array<${f}>;
@group(0) @binding(4) var<uniform>             p: Params;

// Input pixel index for tap (dx, dy) of output (ox, oy), or -1 when the tap reads padding.
fn src_index(ox: i32, oy: i32, dx: i32, dy: i32) -> i32 {
    var sx: i32; var sy: i32;
    if (p.mode == 1u) {                         // stride 2
        sx = ox * 2 + dx; sy = oy * 2 + dy;
        if (sx < 0 || sy < 0 || sx >= i32(p.in_w) || sy >= i32(p.in_h)) { return -1; }
    } else if (p.mode == 2u) {                  // fused nearest 2x upsample
        let ux = ox + dx; let uy = oy + dy;
        if (ux < 0 || uy < 0 || ux >= i32(p.out_w) || uy >= i32(p.out_h)) { return -1; }
        sx = i32((u32(ux) * p.in_w) / p.out_w);
        sy = i32((u32(uy) * p.in_h) / p.out_h);
    } else {
        sx = ox + dx; sy = oy + dy;
        if (sx < 0 || sy < 0 || sx >= i32(p.in_w) || sy >= i32(p.in_h)) { return -1; }
    }
    return sy * i32(p.in_w) + sx;
}

@compute @workgroup_size(16, 16)
fn main(@builtin(global_invocation_id) gid: vec3<u32>) {
    let ox = gid.x;
    let oy = gid.y;
    if (ox >= p.out_w || oy >= p.out_h) { return; }

    let IV = select(p.in_vec4s, p.in_vec4s * 2u, p.crelu != 0u);    // weight blocks per tap
    let OV = p.out_vec4s;

    for (var ob = 0u; ob < OV; ob = ob + 4u) {
        let h1 = (ob + 1u) < OV;
        let h2 = (ob + 2u) < OV;
        let h3 = (ob + 3u) < OV;
        let o0 = ob;
        let o1 = select(ob, ob + 1u, h1);       // clamp tail (no OOB weight read)
        let o2 = select(ob, ob + 2u, h2);
        let o3 = select(ob, ob + 3u, h3);
        var a0 = ${u}; var a1 = ${u}; var a2 = ${u}; var a3 = ${u};

        for (var ky = 0; ky < 3; ky = ky + 1) {
            for (var kx = 0; kx < 3; kx = kx + 1) {
                let s = src_index(i32(ox), i32(oy), kx - 1, ky - 1);
                if (s < 0) { continue; }
                let tap = u32(ky * 3 + kx);
                let px = u32(s) * p.in_stride + p.in_offset;
                for (var g = 0u; g < p.in_vec4s; g = g + 1u) {
                    let v = input[px + g];
                    if (p.crelu != 0u) {
                        let vp = max(v, ${u});
                        let vn = max(-v, ${u});
                        let bp = (tap * IV + g) * OV;
                        let bn = (tap * IV + g + p.in_vec4s) * OV;
                        a0 = a0 + kernels[bp + o0] * vp + kernels[bn + o0] * vn;
                        a1 = a1 + kernels[bp + o1] * vp + kernels[bn + o1] * vn;
                        a2 = a2 + kernels[bp + o2] * vp + kernels[bn + o2] * vn;
                        a3 = a3 + kernels[bp + o3] * vp + kernels[bn + o3] * vn;
                    } else {
                        let b = (tap * IV + g) * OV;
                        a0 = a0 + kernels[b + o0] * v;
                        a1 = a1 + kernels[b + o1] * v;
                        a2 = a2 + kernels[b + o2] * v;
                        a3 = a3 + kernels[b + o3] * v;
                    }
                }
            }
        }

        let base = (oy * p.out_w + ox) * p.out_stride + p.out_offset;
        output[base + o0] = a0 + bias[o0];
        if (h1) { output[base + o1] = a1 + bias[o1]; }
        if (h2) { output[base + o2] = a2 + bias[o2]; }
        if (h3) { output[base + o3] = a3 + bias[o3]; }
    }
}
`}let n=new WeakMap;class t extends p.default{constructor(f,u,o,e,i,r,d){super([u],o),this.label="UNetConv",this.label=`UNetConv-${f.name}`,this.geom=r,this.pipeline=(function(_,c){let v=n.get(_);v||(v=new Map,n.set(_,v));let m=v.get(c);return m||(m=_.createComputePipeline({label:"UNetConv-"+(c?"f16":"f32"),layout:"auto",compute:{module:_.createShaderModule({code:g(c)}),entryPoint:"main"}}),v.set(c,m)),m})(this.device,d);let l=new Uint32Array([r.out.width,r.out.height,r.in.width,r.in.height,r.inStride,f.in_offset,f.in_vec4s,r.outStride,f.out_offset,f.out_vec4s,f.crelu?1:0,b[f.mode]]),x=this.device.createBuffer({label:`${this.label}/params`,size:l.byteLength,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST});this.device.queue.writeBuffer(x,0,l),this.bindGroup=this.device.createBindGroup({label:`${this.label}-bg`,layout:this.pipeline.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:u}},{binding:1,resource:{buffer:o}},{binding:2,resource:{buffer:e}},{binding:3,resource:{buffer:i}},{binding:4,resource:{buffer:x}}]})}run(){let f=this.device.createCommandEncoder({label:this.label}),u=f.beginComputePass({label:this.label});u.setPipeline(this.pipeline),u.setBindGroup(0,this.bindGroup),u.dispatchWorkgroups(Math.ceil(this.geom.out.width/16),Math.ceil(this.geom.out.height/16)),u.end(),this.device.queue.submit([f.finish()])}}a.default=t},1269:(k,a,h)=>{Object.defineProperty(a,"__esModule",{value:!0});let p=h(5023);class b extends p.default{constructor(n,t,s=!1){super([n],t),this.label="RealESRGANIngest",this.num_work_groups=16,this.useF16=s}lazyLoadSetup(){let n=this.inputs[0]instanceof GPUExternalTexture;if(this.pipeline&&this._builtForExternal===n)return void(this.bindGroup=this.defaultBindGroup());this._builtForExternal=n;let t=n?"texture_external":"texture_2d<f32>",s=n?"textureLoad(inputTexture0, coord)":"textureLoad(inputTexture0, coord, 0)",f=this.useF16?"vec4<f16>":"vec4f",u=this.useF16?`enable f16;
`:"",o=this.useF16?"vec4<f16>(vec3<f16>(v.rgb), 0.0h)":"vec4f(v.rgb, 0.0)";this.shader=this.device.createShaderModule({label:`${this.label}-shader`,code:`${u}
          @group(0) @binding(0) var inputTexture0: ${t};
          @group(0) @binding(1) var<storage, read_write> outputBuffer: array<${f}>;

          @compute @workgroup_size(${this.num_work_groups}, ${this.num_work_groups})
          fn main(@builtin(global_invocation_id) id: vec3<u32>) {
              if (id.x >= ${this.resolution.width}u || id.y >= ${this.resolution.height}u) { return; }
              let coord = vec2<i32>(i32(id.x), i32(id.y));
              let v = ${s};
              let idx = id.y * ${this.resolution.width}u + id.x;
              outputBuffer[idx] = ${o};
          }
        `}),this.pipeline=this.device.createComputePipeline(this.defaultPipelineConfig()),this.bindGroup=this.defaultBindGroup()}}a.default=b},1844:(k,a,h)=>{Object.defineProperty(a,"__esModule",{value:!0});let p=h(5023);class b extends p.default{constructor(n,t,s){super(n,t,s),this.label="Anime4KConv3x4";let f=s.weights,u=s.bias;this.createUniform("kernel_offsets","array<vec4f, 9>"),this.createUniform("kernels","array<mat4x4f, 9>"),this.createUniform("bias","vec4f"),this.setUniform("kernel_offsets",new Float32Array([-1,-1,0,0,-1,0,0,0,-1,1,0,0,0,-1,0,0,0,0,0,0,0,1,0,0,1,-1,0,0,1,0,0,0,1,1,0,0])),this.setUniform("kernels",new Float32Array(f)),this.setUniform("bias",new Float32Array(u))}lazyLoadSetup(){let n=this.inputs[0]instanceof GPUExternalTexture;if(this.pipeline&&this._builtForExternal===n)return void(this.bindGroup=this.defaultBindGroup());this._builtForExternal=n;let t=n?"textureLoad(inputTexture0, coord + offset)":"textureLoad(inputTexture0, coord + offset, 0)";this.shader=this.createStandardShader(`
        
          @compute @workgroup_size(${this.num_work_groups}, ${this.num_work_groups}) fn main( @builtin(global_invocation_id) id: vec3<u32>) {
                if (id.x >= ${this.resolution.width}u || id.y >= ${this.resolution.height}u) { return; }
          
                let x = id.x;
                let y = id.y;
                
                let i = id.y*${this.resolution.width} + x;
                var result  = vec4f(0.0, 0.0, 0.0, 0.0);
                
                let coord = vec2<i32>( i32(x), i32(y));
                      
                 for(var i = 0u; i < 9; i++){
                   let offset = vec2<i32>(kernel_offsets[i].xy);
                   result += kernels[i]*vec4f(${t});
                 } 
                    
                result += bias;
                
                outputBuffer[i] = result;
          }
        `),this.pipeline=this.device.createComputePipeline(this.defaultPipelineConfig()),this.bindGroup=this.defaultBindGroup()}}a.default=b},1863:(k,a,h)=>{Object.defineProperty(a,"__esModule",{value:!0});let p=h(8200);class b extends p.default{constructor(n,t){super(n,t),this.label="Gaussian",this.createUniform("gaussian","array<vec3f, 3>"),this.createUniform("kernel_offsets","array<vec4f, 9>"),this.shader=this.createStandardShader(`
        
                  @fragment fn fragmentMain(input: VertexShaderOutput) -> @location(0) vec4f {
                  
                     var val  = 0.0;
                      
                     for(var i = 0u; i < 3; i++){
                     
                        let a = vec3f(
                            textureLoad(inputTexture0, vec2<i32>(input.tex_coord + kernel_offsets[i*3].xy), 0).x,
                            textureLoad(inputTexture0, vec2<i32>(input.tex_coord + kernel_offsets[i*3].xy), 0).x,
                            textureLoad(inputTexture0, vec2<i32>(input.tex_coord + kernel_offsets[i*3].xy), 0).x
                        );
                        
                        val += dot(a, gaussian[i]);
                      
                    } 
                  
                    
                    return vec4f(val, val, val, 1.0);
                  }                 
        `),this.setUniform("gaussian",new Float32Array([.0675,.125,.0675,0,.125,.25,.125,0,.0675,.125,.0675,0])),this.setUniform("kernel_offsets",new Float32Array([-1,-1,0,0,0,-1,0,0,1,-1,0,0,-1,0,0,0,0,0,0,0,1,0,0,0,-1,1,0,0,0,1,0,0,1,1,0,0])),this.defaultSetup()}}a.default=b},1964:function(k,a,h){var p=this&&this.__awaiter||function(f,u,o,e){return new(o||(o=Promise))(function(i,r){function d(_){try{x(e.next(_))}catch(c){r(c)}}function l(_){try{x(e.throw(_))}catch(c){r(c)}}function x(_){var c;_.done?i(_.value):(c=_.value,c instanceof o?c:new o(function(v){v(c)})).then(d,l)}x((e=e.apply(f,u||[])).next())})};Object.defineProperty(a,"__esModule",{value:!0});let b=h(5181),g=h(1844),n=h(82),t=h(8530);class s extends b.default{constructor(u){super(u)}model(){let u=[],o=this.weights.layers,e=this.context;u.push(new g.default([e.input],e.buffer("conv2d_tf"),o.conv2d_tf)),u.push(new g.default([e.input],e.buffer("conv2d_tf1"),o.conv2d_tf1));for(let r=1;r<4;r++){let d=r==1?"conv2d_tf":`conv2d_${r-1}_tf`;u.push(new n.default([e.buffer(d),e.buffer(d+"1")],e.buffer(`conv2d_${r}_tf`),o[`conv2d_${r}_tf`])),u.push(new n.default([e.buffer(d),e.buffer(d+"1")],e.buffer(`conv2d_${r}_tf1`),o[`conv2d_${r}_tf1`]))}u.push(new n.default([e.buffer("conv2d_3_tf"),e.buffer("conv2d_3_tf1")],e.buffer("conv2d_out_tf"),o.conv2d_out_tf));let i=new t.default([e.buffer("conv2d_out_tf"),e.input],e.texture("output"));return u.push(i),u}feedForward(u,o){return p(this,void 0,void 0,function*(){this.bindInput(u,o,[[0,0],[1,0],[-1,1]]),this.layers.forEach(function(e){e.run()})})}}a.default=s},2058:function(k,a){var h=this&&this.__awaiter||function(p,b,g,n){return new(g||(g=Promise))(function(t,s){function f(e){try{o(n.next(e))}catch(i){s(i)}}function u(e){try{o(n.throw(e))}catch(i){s(i)}}function o(e){var i;e.done?t(e.value):(i=e.value,i instanceof g?i:new g(function(r){r(i)})).then(f,u)}o((n=n.apply(p,b||[])).next())})};Object.defineProperty(a,"__esModule",{value:!0}),a.default=class{get inputFormat(){return this.outputFormat==="rgba16float"?"rgba16float":"rgba8unorm"}get resolution(){return this.processResolution}constructor(p,b,g,n,t,s,f,u,o){this.device=p,this.precision=u??"auto",this.outputFormat=o??navigator.gpu.getPreferredCanvasFormat(),this.canvas=n,this.processResolution=b,this.canvasResolution=g,this.outputResolution=f??{width:g.width*t,height:g.height*t},this.textures={},this.buffers={},this.destroyed=!1,this.scale=t,this.debug=s;let e=this.canvas.getContext("webgpu");if(!(e instanceof GPUCanvasContext))throw new Error("Unable to load WebGPU context");this.context=e,this.textureUsage=GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.COPY_DST|GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.COPY_SRC,this.bufferUsage=GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_SRC|GPUBufferUsage.COPY_DST,this.context.configure({device:this.device,format:this.outputFormat,usage:GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.COPY_DST}),this.debug&&(this.bufferUsage=this.bufferUsage|GPUBufferUsage.COPY_SRC),this.textures.output=this.context.getCurrentTexture()}readBuffer(p){return h(this,void 0,void 0,function*(){if(!this.buffers[p])throw new Error(`No buffer with name ${p}`);let b=this.device.createCommandEncoder({label:`Read ${p} buffer encoder`}),g=this.buffers[p],n=this.device.createBuffer({label:"result buffer",size:g.size,usage:GPUBufferUsage.MAP_READ|GPUBufferUsage.COPY_DST});b.copyBufferToBuffer(g,0,n,0,n.size),this.device.queue.submit([b.finish()]),yield n.mapAsync(GPUMapMode.READ);let t=n.getMappedRange();return new Float32Array(t)})}readTexture(p){return h(this,void 0,void 0,function*(){if(!this.textures[p])throw new Error(`No texture with name ${p}`);let b=this.device.createCommandEncoder({label:`Read ${p} texture encoder`}),g=this.textures[p],n=16;g.format==="rgba8unorm"&&(n=4),g.format==="bgra8unorm"&&(n=4),g.format==="r32float"&&(n=4);let t=this.device.createBuffer({label:"result buffer",size:g.width*g.height*n,usage:GPUBufferUsage.MAP_READ|GPUBufferUsage.COPY_DST});return b.copyTextureToBuffer({texture:this.textures[p]},{buffer:t,bytesPerRow:g.width*n},{width:g.width,height:g.height,depthOrArrayLayers:1}),this.device.queue.submit([b.finish()]),yield t.mapAsync(GPUMapMode.READ),g.format==="r32float"||g.format==="rgba32float"?new Float32Array(t.getMappedRange()):g.format==="rgba8unorm"||g.format==="bgra8unorm"?new Uint8ClampedArray(t.getMappedRange()):new Float32Array(0)})}cleanup(){for(let p of Object.keys(this.buffers))this.buffers[p].destroy(),delete this.buffers[p];for(let p of Object.keys(this.textures))this.textures[p].destroy(),delete this.textures[p]}destroy(){this.device.destroy(),this.destroyed=!0}useF16(){var p;let b=!!(!((p=this.device.features)===null||p===void 0)&&p.has("shader-f16"))&&typeof Float16Array<"u";if(this.precision==="f16"){if(!b)throw new Error("precision 'f16' requested but device lacks shader-f16 (or runtime lacks Float16Array)");return!0}return this.precision!=="f32"&&b}buffer(p,b){if(!this.buffers[p]){let g=(b=b||{}).width||this.processResolution.width,n=b.height||this.processResolution.height,t=b.channels||4,s=b.bitdepth||4;this.buffers[p]=this.device.createBuffer({label:p,size:g*n*t*s,usage:this.bufferUsage})}return this.buffers[p]}texture(p,b){return this.textures[p]||(b=b||{},this.textures[p]=this.device.createTexture({label:p,size:[b.width||this.processResolution.width,b.height||this.processResolution.height],format:b.format||"rgba32float",usage:this.textureUsage})),this.textures[p]}}},2535:(k,a,h)=>{Object.defineProperty(a,"__esModule",{value:!0});let p=h(5023);class b extends p.default{constructor(n,t,s){super(n,t,s),this.label="SR2XSStem";let f=s.weights,u=s.bias;this.createUniform("kernel_offsets","array<vec4f, 9>"),this.createUniform("kernels","array<mat4x4f, 36>"),this.createUniform("bias","array<vec4f, 4>"),this.setUniform("kernel_offsets",new Float32Array([-1,-1,0,0,-1,0,0,0,-1,1,0,0,0,-1,0,0,0,0,0,0,0,1,0,0,1,-1,0,0,1,0,0,0,1,1,0,0])),this.setUniform("kernels",new Float32Array(f)),this.setUniform("bias",new Float32Array(u))}lazyLoadSetup(){let n=this.inputs[0]instanceof GPUExternalTexture?"textureLoad(inputTexture0, coord + offset)":"textureLoad(inputTexture0, coord + offset, 0)";this.shader=this.createStandardShader(`
          @compute @workgroup_size(${this.num_work_groups}, ${this.num_work_groups})
          fn main(@builtin(global_invocation_id) id: vec3<u32>) {
                if (id.x >= ${this.resolution.width}u || id.y >= ${this.resolution.height}u) { return; }
                let x = id.x;
                let y = id.y;
                let coord = vec2<i32>(i32(x), i32(y));
                let pix_base = (y * ${this.resolution.width}u + x) * 4u;

                // Loop over 4 output groups (16 channels = 4 vec4 per pixel).
                for (var o = 0u; o < 4u; o++) {
                    var result = vec4f(0.0);
                    for (var k = 0u; k < 9u; k++) {
                        let offset = vec2<i32>(kernel_offsets[k].xy);
                        result += kernels[k * 4u + o] * ${n};
                    }
                    result += bias[o];
                    outputBuffer[pix_base + o] = result;
                }
          }
        `),this.pipeline=this.device.createComputePipeline(this.defaultPipelineConfig()),this.bindGroup=this.defaultBindGroup()}}a.default=b},3049:(k,a,h)=>{Object.defineProperty(a,"__esModule",{value:!0});let p=h(8200);class b extends p.default{constructor(n,t){super(n,t),this.label="DisplayLayer3C",this.vertexScale={width:1,height:1},this.sampler=this.device.createSampler({addressModeU:"clamp-to-edge",addressModeV:"clamp-to-edge",magFilter:"nearest",minFilter:"nearest"})}lazyLoadSetup(){let n=this.inputs[3]instanceof GPUExternalTexture;this.pipeline&&this._builtForExternal===n?this.bindGroup=this.defaultBindGroup():(this._builtForExternal=n,this.shader=this.device.createShaderModule({label:`${this.label}-shader`,code:`
                   ${this.defaultVertexShader()}
                   @group(0) @binding(0) var<storage, read_write> inputBuffer0: array<vec4f>;
                   @group(0) @binding(1) var<storage, read_write> inputBuffer1: array<vec4f>;
                   @group(0) @binding(2) var<storage, read_write> inputBuffer2: array<vec4f>;
                   @group(0) @binding(3) var inputTexture: ${n?"texture_external":"texture_2d<f32>"};
                   @group(0) @binding(4) var ourSampler: sampler;
                   
                   // Bicubic weight function (Catmull-Rom)
                   fn bicubic_weight(t: f32) -> f32 {
                        let abs_t = abs(t);
                        if (abs_t >= 2.0) {
                            return 0.0;
                        }
                        
                        let t2 = t * t;
                        let t3 = abs_t * t2;
                        
                        if (abs_t <= 1.0) {
                            return 1.5 * t3 - 2.5 * t2 + 1.0;
                        } else {
                            return -0.5 * t3 + 2.5 * t2 - 4.0 * abs_t + 2.0;
                        }
                   }
                   
                   // Bicubic sampling function
                   fn sampleBicubic(texture: ${n?"texture_external":"texture_2d<f32>"}, sampler: sampler, tex_coord: vec2<f32>) -> vec4<f32> {
                        let tex_size = vec2<f32>(textureDimensions(texture));
                        let pixel_coord = tex_coord * tex_size - 0.5;
                        let base_coord = floor(pixel_coord);
                        let fract_coord = pixel_coord - base_coord;
                        
                        var result = vec3<f32>(0.0);
                        var weight_sum = 0.0;
                        
                        // Sample 4x4 neighborhood for bicubic
                        for (var y = -1; y <= 2; y = y + 1) {
                            for (var x = -1; x <= 2; x = x + 1) {
                                let sample_coord = (base_coord + vec2<f32>(f32(x), f32(y)) + 0.5) / tex_size;
                                let sample_color = ${n?"textureSampleBaseClampToEdge(texture, sampler, sample_coord).rgb":"textureSample(texture, sampler, sample_coord).rgb"};
                                
                                let weight_x = bicubic_weight(fract_coord.x - f32(x));
                                let weight_y = bicubic_weight(fract_coord.y - f32(y));
                                let weight = weight_x * weight_y;
                                
                                result += sample_color * weight;
                                weight_sum += weight;
                            }
                        }
                        
                        // Normalize
                        if (weight_sum > 0.0) {
                            result = result / weight_sum;
                        }
                        
                        return vec4<f32>(result, 1.0);
                   }
                  
                   @fragment fn fragmentMain(input: VertexShaderOutput) -> @location(0) vec4f {
                      
                        let x = ${this.resolution.width}.0*(input.tex_coord.x);
                        let y = ${this.resolution.height}.0*(input.tex_coord.y);
                        
                        let y2 = u32(floor(y));
                        let x2 = u32(floor(x));
                        
                        let i = y2*${Math.floor(this.resolution.width)} +  x2;
                       
                        let x_floor  = u32(fract(x)*2.0);
                        let y_floor  = u32(fract(y)*2.0);
                        
                        //I don t know, I think this is right? I found this by trial and error
                        let c_index: u32 = x_floor + y_floor*2;  
        
                        let value = f32(inputBuffer0[i][c_index]);
                        let value1 = f32(inputBuffer1[i][c_index]);
                        let value2 = f32(inputBuffer2[i][c_index]);
                        
                        let bicubic = sampleBicubic(inputTexture, ourSampler, input.tex_coord);
                        
                        return vec4f(bicubic.rgb + vec3f(value, value1, value2), 1.0);
                    
                      }            
            `}),this.pipeline=this.device.createRenderPipeline(this.defaultPipelineConfig()),this.bindGroup=this.defaultBindGroup(),this.renderPassDescriptor=this.defaultRenderPassDescriptor())}defaultPipelineConfig(){return{label:`${this.label}-pipeline`,layout:"auto",vertex:{module:this.shader,entryPoint:"vertexMain"},fragment:{module:this.shader,entryPoint:"fragmentMain",targets:[{format:this.output.format}]}}}defaultBindGroup(){let n=[];return this.inputs.forEach(function(t,s){t instanceof GPUExternalTexture?n.push({binding:s,resource:t}):t instanceof GPUTexture?n.push({binding:s,resource:t.createView()}):t instanceof GPUBuffer&&n.push({binding:s,resource:{buffer:t}})}),n.push({binding:this.inputs.length,resource:this.sampler}),this.device.createBindGroup({layout:this.pipeline.getBindGroupLayout(0),entries:n})}}a.default=b},3168:function(k,a,h){var p=this&&this.__awaiter||function(r,d,l,x){return new(l||(l=Promise))(function(_,c){function v($){try{w(x.next($))}catch(y){c(y)}}function m($){try{w(x.throw($))}catch(y){c(y)}}function w($){var y;$.done?_($.value):(y=$.value,y instanceof l?y:new l(function(P){P(y)})).then(v,m)}w((x=x.apply(r,d||[])).next())})};Object.defineProperty(a,"__esModule",{value:!0}),a.levelResolution=e;let b=h(8200),g=h(5181),n=h(1269),t=h(1177),s=h(9098),f=h(9646),u=h(8704);class o extends n.default{run(){this.pipeline||this.lazyLoadSetup();let d=this.device.createCommandEncoder({label:this.label}),l=d.beginComputePass({label:this.label});l.setPipeline(this.pipeline),this.hasExternalTexture()&&(this.bindGroup=this.defaultBindGroup()),l.setBindGroup(0,this.bindGroup),l.dispatchWorkgroups(Math.ceil(this.resolution.width/16),Math.ceil(this.resolution.height/16)),l.end(),this.device.queue.submit([d.finish()])}}function e(r,d){let{width:l,height:x}=r;for(let _=0;_<d;_++)l=Math.ceil(l/2),x=Math.ceil(x/2);return{width:l,height:x}}class i extends g.default{constructor(d){super(d)}model(){if(!(0,u.isUNetWeights)(this.weights))throw new Error("UNetCNN needs weights from WebSR.parseUNetWeights()");let d=this.weights,l=d.meta,x=this.context,_=x.device,c=x.useF16(),v=c?2:4;this.weightsUNet=d,this.folds=[];let m={};for(let y of Object.keys(l.buffers)){let P=l.buffers[y],B=e(x.processResolution,P.level);m[y]=x.buffer(`unet_${y}`,{width:B.width,height:B.height,channels:4*P.vec4s,bitdepth:v})}let w=(y,P,B,G=0)=>{let E=B?new Float16Array(P):P,T=_.createBuffer({label:y,size:E.byteLength,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST|G});return _.queue.writeBuffer(T,0,E),x.buffers[y]=T,T};this.foldPipeline=_.createComputePipeline({label:"UNetFold",layout:"auto",compute:{module:_.createShaderModule({code:(0,f.foldShader)(c)}),entryPoint:"main"}}),this.alphaBuf=_.createBuffer({label:"unet-alpha",size:32,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),x.buffers.unetw_alpha=this.alphaBuf;let $=[];return $.push(new o(x.input,m.in,c)),l.layers.forEach(y=>{let P=d.tensor(y.weights),B=d.tensor(y.bias),G,E;y.banked?(G=this.bankedTensor(`unetw_${y.name}_k`,P,l.banks,c,w),E=this.bankedTensor(`unetw_${y.name}_b`,B,l.banks,c,w)):(G=w(`unetw_${y.name}_k`,P,c),E=w(`unetw_${y.name}_b`,B,c));let T=l.buffers[y.in_buf],F=l.buffers[y.out_buf];$.push(new t.default(y,m[y.in_buf],m[y.out_buf],G,E,{out:e(x.processResolution,y.level),in:e(x.processResolution,y.in_level),inStride:T.vec4s,outStride:F.vec4s},c))}),$.push(new s.default([m.out,x.input],x.texture("output"),c)),this.applyAlpha(new Float32Array(l.default_alpha)),$}bankedTensor(d,l,x,_,c){let v=this.context.device,m=l.length/x/4,w=c(`${d}_banks`,l,!1),$=c(d,l.subarray(0,4*m),_),y=v.createBuffer({size:16,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST});return v.queue.writeBuffer(y,0,new Uint32Array([m,x,0,0])),this.context.buffers[`${d}_params`]=y,this.folds.push({banks:w,out:$,params:y,len:m,bindGroup:v.createBindGroup({layout:this.foldPipeline.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:w}},{binding:1,resource:{buffer:$}},{binding:2,resource:{buffer:y}},{binding:3,resource:{buffer:this.alphaBuf}}]})}),$}get banks(){return this.weightsUNet.meta.banks}applyAlpha(d){if(d.length!==this.banks)throw new Error(`applyAlpha: expected ${this.banks} values, got ${d.length}`);let l=this.context.device,x=new Float32Array(8);x.set(d),l.queue.writeBuffer(this.alphaBuf,0,x);let _=l.createCommandEncoder({label:"UNetFold"}),c=_.beginComputePass();c.setPipeline(this.foldPipeline);for(let v of this.folds)c.setBindGroup(0,v.bindGroup),c.dispatchWorkgroups(Math.ceil(v.len/64));c.end(),l.queue.submit([_.finish()]),this.alpha=Float32Array.from(d)}calibrate(d){return p(this,void 0,void 0,function*(){let l=yield(0,f.runGate)(this.context.device,this.weightsUNet,d);return this.applyAlpha(l),l})}feedForward(d,l){return p(this,void 0,void 0,function*(){this.context.input=d;let x=this.layers[0],_=this.layers[this.layers.length-1];x.inputs[0]=d,_.inputs[1]=d,x.lazyLoadSetup(),_ instanceof b.default&&_.setOutput(l),_.lazyLoadSetup(),this.layers.forEach(c=>c.run())})}}a.default=i},3277:(k,a,h)=>{Object.defineProperty(a,"__esModule",{value:!0});let p=h(5023);class b extends p.default{constructor(n,t,s){super(n,t,s),this.label="Anime4KConv56x4";let f=s.weights,u=s.bias;this.createUniform("kernel_offsets","array<vec4f, 9>"),this.createUniform("kernels","array<mat4x4f, 126>"),this.createUniform("bias","vec4f"),this.shader=this.createStandardShader(`
        
          @compute @workgroup_size(${this.num_work_groups}, ${this.num_work_groups}) fn main( @builtin(global_invocation_id) id: vec3<u32>) {
                if (id.x >= ${this.resolution.width}u || id.y >= ${this.resolution.height}u) { return; }
          
                let x = id.x;
                let y = id.y;
                
                let i = id.y*${this.resolution.width} + x;
                var result  = vec4f(0.0, 0.0, 0.0, 0.0);
                
                let coord = vec2<i32>( i32(x), i32(y));
                      
                 for(var i = 0u; i < 9; i++){
                   let pixel_loc = coord + vec2<i32>(kernel_offsets[i].xy);
                   if (pixel_loc.x >= 0 && pixel_loc.x < ${this.resolution.width} && pixel_loc.y >= 0 && pixel_loc.y < ${this.resolution.height}) {
                     let buff_ind = pixel_loc.y*${this.resolution.width} + pixel_loc.x;
                     let pix_val0 = inputBuffer0[buff_ind];
                     let pix_val1 = inputBuffer1[buff_ind];
                     let pix_val2 = inputBuffer2[buff_ind];
                     let pix_val3 = inputBuffer3[buff_ind];
                     let pix_val4 = inputBuffer4[buff_ind];
                     let pix_val5 = inputBuffer5[buff_ind];
                     let pix_val6 = inputBuffer6[buff_ind];
                     result += kernels[i]*max(pix_val0, vec4f(0.0));
                     result += kernels[i+9]*max(pix_val1, vec4f(0.0));
                     result += kernels[i+18]*max(pix_val2, vec4f(0.0));
                     result += kernels[i+27]*max(pix_val3, vec4f(0.0));
                     result += kernels[i+36]*max(pix_val4, vec4f(0.0));
                     result += kernels[i+45]*max(pix_val5, vec4f(0.0));
                     result += kernels[i+54]*max(pix_val6, vec4f(0.0));
                     result += kernels[i+63]*max(-1.0*pix_val0, vec4f(0.0));
                     result += kernels[i+72]*max(-1.0*pix_val1, vec4f(0.0));
                     result += kernels[i+81]*max(-1.0*pix_val2, vec4f(0.0));
                     result += kernels[i+90]*max(-1.0*pix_val3, vec4f(0.0));
                     result += kernels[i+99]*max(-1.0*pix_val4, vec4f(0.0));
                     result += kernels[i+108]*max(-1.0*pix_val5, vec4f(0.0));
                     result += kernels[i+117]*max(-1.0*pix_val6, vec4f(0.0));
                   }
                 }
                 

                    
                result += bias;
                
                outputBuffer[i] = result;
          }
        `),this.setUniform("kernel_offsets",new Float32Array([-1,-1,0,0,-1,0,0,0,-1,1,0,0,0,-1,0,0,0,0,0,0,0,1,0,0,1,-1,0,0,1,0,0,0,1,1,0,0])),this.setUniform("kernels",new Float32Array(f)),this.setUniform("bias",new Float32Array(u)),this.defaultSetup()}}a.default=b},3386:(k,a,h)=>{Object.defineProperty(a,"__esModule",{value:!0}),a.NetworkTilePadding=a.NetworkTileAlign=a.NetworkMaxBufferBytesPerPixel=a.NetworkBytesPerPixel=a.NetworkBufferCounts=a.NetworkScales=a.NetworkList=a.NetworkNames=void 0,a.networkArchitecture=function(d){let l=Object.prototype.hasOwnProperty.call(a.NetworkNames,d)?a.NetworkNames[d]:void 0;if(!l)throw Error(`Network ${d} is not defined or implemented`);return l};let p=h(5505),b=h(6291),g=h(3892),n=h(5201),t=h(6728),s=h(1964),f=h(5035),u=h(5673),o=h(1067),e=h(3975),i=h(3168),r=h(8126);a.NetworkNames={"websr/cnn-xs":"sr2/cnn-2x-xs","websr/cnn-s":"anime4k/cnn-2x-l","websr/cnn-m":"anime4k/cnn-2x-16","websr/cnn-l":"anime4k/cnn-2x-28","websr/gan-s":"unet/u24","websr/gan-m":"unet/u32","realesrgan/x4v3":"realesrgan/x4v3","sr2/cnn-2x-xs":"sr2/cnn-2x-xs","anime4k/cnn-2x-s":"anime4k/cnn-2x-s","anime4k/cnn-2x-m":"anime4k/cnn-2x-m","anime4k/cnn-2x-l":"anime4k/cnn-2x-l","anime4k/cnn-2x-16":"anime4k/cnn-2x-16","anime4k/cnn-2x-28":"anime4k/cnn-2x-28","anime4k/cnn-restore-s":"anime4k/cnn-restore-s","anime4k/cnn-restore-m":"anime4k/cnn-restore-m","anime4k/cnn-restore-l":"anime4k/cnn-restore-l","sb2702/blur-poc":"sb2702/blur-poc"},a.NetworkList={"anime4k/cnn-2x-s":p.default,"anime4k/cnn-2x-m":b.default,"anime4k/cnn-2x-l":g.default,"anime4k/cnn-2x-16":n.default,"anime4k/cnn-2x-28":t.default,"anime4k/cnn-restore-s":u.default,"anime4k/cnn-restore-m":f.default,"anime4k/cnn-restore-l":s.default,"realesrgan/x4v3":o.default,"sr2/cnn-2x-xs":e.default,"unet/u24":i.default,"unet/u32":i.default,"sb2702/blur-poc":r.default},a.NetworkScales={"anime4k/cnn-2x-s":2,"anime4k/cnn-2x-m":2,"anime4k/cnn-2x-l":2,"anime4k/cnn-2x-16":2,"anime4k/cnn-2x-28":2,"anime4k/cnn-restore-s":1,"anime4k/cnn-restore-m":1,"anime4k/cnn-restore-l":1,"realesrgan/x4v3":4,"sr2/cnn-2x-xs":2,"unet/u24":2,"unet/u32":2,"sb2702/blur-poc":1},a.NetworkBufferCounts={"anime4k/cnn-2x-s":6,"anime4k/cnn-2x-m":12,"anime4k/cnn-2x-l":23,"anime4k/cnn-2x-16":43,"anime4k/cnn-2x-28":73,"anime4k/cnn-restore-s":6,"anime4k/cnn-restore-m":10,"anime4k/cnn-restore-l":11,"realesrgan/x4v3":8,"sr2/cnn-2x-xs":5,"unet/u24":1,"unet/u32":1,"sb2702/blur-poc":4},a.NetworkBytesPerPixel={"anime4k/cnn-2x-s":16,"anime4k/cnn-2x-m":16,"anime4k/cnn-2x-l":16,"anime4k/cnn-2x-16":16,"anime4k/cnn-2x-28":16,"anime4k/cnn-restore-s":16,"anime4k/cnn-restore-m":16,"anime4k/cnn-restore-l":16,"realesrgan/x4v3":512,"sr2/cnn-2x-xs":64,"unet/u24":544,"unet/u32":704,"sb2702/blur-poc":16},a.NetworkMaxBufferBytesPerPixel={"unet/u24":192,"unet/u32":256},a.NetworkTileAlign={"unet/u24":4,"unet/u32":4},a.NetworkTilePadding={"anime4k/cnn-2x-s":6,"anime4k/cnn-2x-m":12,"anime4k/cnn-2x-l":12,"anime4k/cnn-2x-16":12,"anime4k/cnn-2x-28":12,"anime4k/cnn-restore-s":6,"anime4k/cnn-restore-m":12,"anime4k/cnn-restore-l":12,"realesrgan/x4v3":34,"sr2/cnn-2x-xs":4,"unet/u24":36,"unet/u32":36,"sb2702/blur-poc":2}},3612:(k,a,h)=>{Object.defineProperty(a,"__esModule",{value:!0});let p=h(5023);class b extends p.default{constructor(n,t,s){super(n,t,s),this.label="Anime4KConcat7",this.createUniform("bias","vec4f");let f=s.bias;this.shader=this.createStandardShader(`
        
          @compute @workgroup_size(${this.num_work_groups}, ${this.num_work_groups}) fn main( @builtin(global_invocation_id) id: vec3<u32>) {
                if (id.x >= ${this.resolution.width}u || id.y >= ${this.resolution.height}u) { return; }
          
                let x = id.x;
                let y = id.y;
                
                let i = id.y*${this.resolution.width} + x;
                var result  = vec4f(0.0, 0.0, 0.0, 0.0);
                
                let coord = vec2<i32>( i32(x), i32(y));
               
                let buff_ind = coord.y*${this.resolution.width} + coord.x;
               
                outputBuffer[buff_ind] = inputBuffer0[buff_ind] + inputBuffer1[buff_ind] + inputBuffer2[buff_ind] + inputBuffer3[buff_ind] + inputBuffer4[buff_ind] + inputBuffer5[buff_ind] + inputBuffer6[buff_ind] + bias;
          }
        `),this.setUniform("bias",new Float32Array(f)),this.defaultSetup()}}a.default=b},3892:function(k,a,h){var p=this&&this.__awaiter||function(o,e,i,r){return new(i||(i=Promise))(function(d,l){function x(v){try{c(r.next(v))}catch(m){l(m)}}function _(v){try{c(r.throw(v))}catch(m){l(m)}}function c(v){var m;v.done?d(v.value):(m=v.value,m instanceof i?m:new i(function(w){w(m)})).then(x,_)}c((r=r.apply(o,e||[])).next())})};Object.defineProperty(a,"__esModule",{value:!0});let b=h(5181),g=h(1844),n=h(3049),t=h(82),s=h(6145),f=h(991);class u extends b.default{constructor(e){super(e)}model(){let e=[],i=this.weights.layers,r=this.context;e.push(new g.default([r.input],r.buffer("conv2d_tf"),i.conv2d_tf)),e.push(new g.default([r.input],r.buffer("conv2d_tf1"),i.conv2d_tf1));for(let l=1;l<7;l++){let x=l==1?"conv2d_tf":`conv2d_${l-1}_tf`;e.push(new t.default([r.buffer(x),r.buffer(x+"1")],r.buffer(`conv2d_${l}_tf`),i[`conv2d_${l}_tf`])),e.push(new t.default([r.buffer(x),r.buffer(x+"1")],r.buffer(`conv2d_${l}_tf1`),i[`conv2d_${l}_tf1`]))}for(let l=0;l<3;l++){let x=[],_=[];for(let v=0;v<7;v++){let m=v==0?"conv2d_tf":`conv2d_${v}_tf`;x.push(r.buffer(m)),_.push(r.buffer(m+"1"))}let c=l==0?"conv2d_last_tf":`conv2d_last_tf${l}`;e.push(new s.default(x,r.buffer(`conv2d_last_${l}_pt1`),i[c],!0)),e.push(new s.default(_,r.buffer(`conv2d_last_${l}_pt2`),i[c],!1)),e.push(new f.default([r.buffer(`conv2d_last_${l}_pt1`),r.buffer(`conv2d_last_${l}_pt2`)],r.buffer(c),i[c]))}let d=new n.default([r.buffer("conv2d_last_tf"),r.buffer("conv2d_last_tf1"),r.buffer("conv2d_last_tf2"),r.input],r.texture("output"));return e.push(d),e}feedForward(e,i){return p(this,void 0,void 0,function*(){this.bindInput(e,i,[[0,0],[1,0],[-1,3]]),this.layers.forEach(function(r){r.run()})})}}a.default=u},3975:function(k,a,h){var p=this&&this.__awaiter||function(o,e,i,r){return new(i||(i=Promise))(function(d,l){function x(v){try{c(r.next(v))}catch(m){l(m)}}function _(v){try{c(r.throw(v))}catch(m){l(m)}}function c(v){var m;v.done?d(v.value):(m=v.value,m instanceof i?m:new i(function(w){w(m)})).then(x,_)}c((r=r.apply(o,e||[])).next())})};Object.defineProperty(a,"__esModule",{value:!0});let b=h(8200),g=h(5181),n=h(2535),t=h(7889),s=h(5334),f=h(4038);class u extends g.default{constructor(e){super(e)}model(){let e=[],i=this.weights.layers,r=this.context,d=x=>r.buffer(x,{channels:16});e.push(new n.default([r.input],d("stem"),i.stem));let l="stem";for(let x=0;i[`block${x}_dw`];x++){let _=`block${x}_dw`,c=`block${x}_pw`;e.push(new t.default([d(l)],d(_),i[_])),e.push(new s.default([d(_)],d(c),i[c])),l=c}return i.projection&&(e.push(new s.default([d(l)],d("projection"),i.projection)),l="projection"),e.push(new f.default([d(l),r.input],r.texture("output"))),e}feedForward(e,i){return p(this,void 0,void 0,function*(){this.context.input=e;let r=this.layers[0],d=this.layers[this.layers.length-1];r.inputs[0]=e,d.inputs[1]=e,r.lazyLoadSetup(),d instanceof b.default&&d.setOutput(i),d.lazyLoadSetup(),this.layers.forEach(l=>l.run())})}}a.default=u},4038:(k,a,h)=>{Object.defineProperty(a,"__esModule",{value:!0});let p=h(8200);class b extends p.default{constructor(n,t){super(n,t),this.label="SR2XSDisplay",this.vertexScale={width:1,height:1},this.sampler=this.device.createSampler({addressModeU:"repeat",addressModeV:"repeat",magFilter:"linear",minFilter:"linear",mipmapFilter:"linear"})}lazyLoadSetup(){let n=this.inputs[1]instanceof GPUExternalTexture,t=n?"textureSampleBaseClampToEdge(inputTexture, ourSampler, input.tex_coord)":"textureSample(inputTexture, ourSampler, input.tex_coord)";this.shader=this.device.createShaderModule({label:`${this.label}-shader`,code:`
                ${this.defaultVertexShader()}
                @group(0) @binding(0) var<storage, read_write> inputBuffer0: array<vec4f>;
                @group(0) @binding(1) var inputTexture: ${n?"texture_external":"texture_2d<f32>"};
                @group(0) @binding(2) var ourSampler: sampler;

                @fragment fn fragmentMain(input: VertexShaderOutput) -> @location(0) vec4f {
                    let x = ${this.resolution.width}.0 * (input.tex_coord.x);
                    let y = ${this.resolution.height}.0 * (input.tex_coord.y);

                    let lr_x = u32(floor(x));
                    let lr_y = u32(floor(y));
                    let lr_idx = lr_y * ${Math.floor(this.resolution.width)}u + lr_x;

                    let x_floor = u32(fract(x) * 2.0);
                    let y_floor = u32(fract(y) * 2.0);
                    let sub: u32 = x_floor + y_floor * 2u;

                    let r_residual = inputBuffer0[lr_idx * 4u + 0u][sub];
                    let g_residual = inputBuffer0[lr_idx * 4u + 1u][sub];
                    let b_residual = inputBuffer0[lr_idx * 4u + 2u][sub];

                    let bilinear = ${t};
                    return bilinear + vec4f(r_residual, g_residual, b_residual, 0.0);
                }
            `}),this.pipeline=this.device.createRenderPipeline(this.defaultPipelineConfig()),this.bindGroup=this.defaultBindGroup(),this.renderPassDescriptor=this.defaultRenderPassDescriptor()}defaultBindGroup(){let n=[];return this.inputs.forEach((t,s)=>{t instanceof GPUExternalTexture?n.push({binding:s,resource:t}):t instanceof GPUTexture?n.push({binding:s,resource:t.createView()}):t instanceof GPUBuffer&&n.push({binding:s,resource:{buffer:t}})}),n.push({binding:this.inputs.length,resource:this.sampler}),this.device.createBindGroup({layout:this.pipeline.getBindGroupLayout(0),entries:n})}}a.default=b},4242:(k,a)=>{Object.defineProperty(a,"__esModule",{value:!0}),a.default=class{constructor(h,p){this.context=globalThis.context,this.device=this.context.device,this.sampler=this.device.createSampler({addressModeU:"clamp-to-edge",addressModeV:"clamp-to-edge",magFilter:"linear",minFilter:"linear"});let b=this.device.createShaderModule({label:"downscale-shader",code:`
                struct VertexShaderOutput {
                    @builtin(position) position: vec4f,
                    @location(0) tex_coord: vec2f,
                };

                @vertex
                fn vertexMain(@builtin(vertex_index) vertexIndex: u32) -> VertexShaderOutput {
                    let pos = array(
                        vec2f(-1.0, -1.0),
                        vec2f( 1.0, -1.0),
                        vec2f(-1.0,  1.0),
                        vec2f(-1.0,  1.0),
                        vec2f( 1.0, -1.0),
                        vec2f( 1.0,  1.0),
                    );

                    var vsOutput: VertexShaderOutput;
                    let xy = pos[vertexIndex];
                    vsOutput.position = vec4f(xy, 0.0, 1.0);
                    vsOutput.tex_coord = xy * 0.5 + 0.5;
                    vsOutput.tex_coord.y = 1.0 - vsOutput.tex_coord.y;
                    return vsOutput;
                }

                @group(0) @binding(0) var inputTexture: texture_2d<f32>;
                @group(0) @binding(1) var ourSampler: sampler;

                fn bicubic_weight(t: f32) -> f32 {
                    let abs_t = abs(t);
                    if (abs_t >= 2.0) {
                        return 0.0;
                    }
                    let t2 = t * t;
                    let t3 = abs_t * t2;
                    if (abs_t <= 1.0) {
                        return 1.5 * t3 - 2.5 * t2 + 1.0;
                    } else {
                        return -0.5 * t3 + 2.5 * t2 - 4.0 * abs_t + 2.0;
                    }
                }

                @fragment
                fn fragmentMain(input: VertexShaderOutput) -> @location(0) vec4f {
                    let tex_size = vec2<f32>(textureDimensions(inputTexture));
                    let pixel_coord = input.tex_coord * tex_size - 0.5;
                    let base_coord = floor(pixel_coord);
                    let fract_coord = pixel_coord - base_coord;

                    var result = vec3<f32>(0.0);
                    var weight_sum = 0.0;

                    for (var y = -1; y <= 2; y = y + 1) {
                        for (var x = -1; x <= 2; x = x + 1) {
                            let sample_coord = (base_coord + vec2<f32>(f32(x), f32(y)) + 0.5) / tex_size;
                            let sample_color = textureSample(inputTexture, ourSampler, sample_coord).rgb;

                            let weight_x = bicubic_weight(fract_coord.x - f32(x));
                            let weight_y = bicubic_weight(fract_coord.y - f32(y));
                            let weight = weight_x * weight_y;

                            result += sample_color * weight;
                            weight_sum += weight;
                        }
                    }

                    if (weight_sum > 0.0) {
                        result = result / weight_sum;
                    }

                    return vec4f(result, 1.0);
                }
            `});this.pipeline=this.device.createRenderPipeline({label:"downscale-pipeline",layout:"auto",vertex:{module:b,entryPoint:"vertexMain"},fragment:{module:b,entryPoint:"fragmentMain",targets:[{format:p.format}]}}),this.bindGroup=this.device.createBindGroup({layout:this.pipeline.getBindGroupLayout(0),entries:[{binding:0,resource:h.createView()},{binding:1,resource:this.sampler}]}),this.renderPassDescriptor={label:"downscale-render-pass",colorAttachments:[{view:p.createView(),clearValue:[0,0,0,1],loadOp:"clear",storeOp:"store"}]}}setOutput(h){this.renderPassDescriptor={label:"downscale-render-pass",colorAttachments:[{view:h.createView(),clearValue:[0,0,0,1],loadOp:"clear",storeOp:"store"}]}}run(){let h=this.device.createCommandEncoder({label:"downscale"}),p=h.beginRenderPass(this.renderPassDescriptor);p.setPipeline(this.pipeline),p.setBindGroup(0,this.bindGroup),p.draw(6),p.end(),this.device.queue.submit([h.finish()])}}},4541:(k,a,h)=>{Object.defineProperty(a,"__esModule",{value:!0});let p=h(5023);class b extends p.default{constructor(n,t,s){super(n,t,s),this.label="Anime4KConcat4",this.createUniform("bias","vec4f");let f=s.bias;this.shader=this.createStandardShader(`
        
          @compute @workgroup_size(${this.num_work_groups}, ${this.num_work_groups}) fn main( @builtin(global_invocation_id) id: vec3<u32>) {
                if (id.x >= ${this.resolution.width}u || id.y >= ${this.resolution.height}u) { return; }
          
                let x = id.x;
                let y = id.y;
                
                let i = id.y*${this.resolution.width} + x;
                var result  = vec4f(0.0, 0.0, 0.0, 0.0);
                
                let coord = vec2<i32>( i32(x), i32(y));
               
                let buff_ind = coord.y*${this.resolution.width} + coord.x;
               
                outputBuffer[buff_ind] = inputBuffer0[buff_ind] + inputBuffer1[buff_ind] + inputBuffer2[buff_ind] + inputBuffer3[buff_ind] + bias;
          }
        `),this.setUniform("bias",new Float32Array(f)),this.defaultSetup()}}a.default=b},5023:(k,a,h)=>{Object.defineProperty(a,"__esModule",{value:!0});let p=h(9297);class b extends p.default{constructor(n,t,s){super(n,t,s),this.num_work_groups=8}createStandardShader(n){return this.device.createShaderModule({label:`${this.label}-shader`,code:`
              
              ${this.computeShaderInputs()}
              
              ${n}
        `})}computeShaderInputs(){let n=[];for(let t=0;t<this.inputs.length;t++)if(this.inputs[t]instanceof GPUTexture)n.push(`@group(0) @binding(${t}) var inputTexture${t}: texture_2d<f32>;`);else if(this.inputs[t]instanceof GPUExternalTexture)n.push(`@group(0) @binding(${t}) var inputTexture${t}: texture_external;`);else{if(!(this.inputs[t]instanceof GPUBuffer))throw console.log(this.inputs[t]),new Error("Input is undefined or non of the correct input type");n.push(`@group(0) @binding(${t}) var<storage, read_write> inputBuffer${t}: array<vec4f>;`)}return this.uniforms.forEach((t,s)=>{n.push(`@group(0) @binding(${s+this.inputs.length}) var <uniform> ${t.name}: ${t.type};`)}),n.push(`@group(0) @binding(${this.inputs.length+this.uniforms.length}) var <storage, read_write> outputBuffer: array<vec4f>;`),n.join(`
`)}defaultPipelineConfig(){return{label:`${this.label}-pipeline`,layout:"auto",compute:{module:this.shader,entryPoint:"main"}}}defaultSetup(){this.pipeline=this.device.createComputePipeline(this.defaultPipelineConfig()),this.bindGroup=this.defaultBindGroup()}lazyLoadSetup(){}run(){let n=this.device.createCommandEncoder({label:this.label});this.pipeline||this.lazyLoadSetup();let t=n.beginComputePass({label:this.label});t.setPipeline(this.pipeline),this.hasExternalTexture()&&(this.bindGroup=this.defaultBindGroup()),this.bindGroup&&t.setBindGroup(0,this.bindGroup),t.dispatchWorkgroups(Math.ceil(this.resolution.width/this.num_work_groups),Math.ceil(this.resolution.height/this.num_work_groups)),t.end(),this.device.queue.submit([n.finish()])}}a.default=b},5035:function(k,a,h){var p=this&&this.__awaiter||function(u,o,e,i){return new(e||(e=Promise))(function(r,d){function l(c){try{_(i.next(c))}catch(v){d(v)}}function x(c){try{_(i.throw(c))}catch(v){d(v)}}function _(c){var v;c.done?r(c.value):(v=c.value,v instanceof e?v:new e(function(m){m(v)})).then(l,x)}_((i=i.apply(u,o||[])).next())})};Object.defineProperty(a,"__esModule",{value:!0});let b=h(5181),g=h(1844),n=h(5301),t=h(9014),s=h(8530);class f extends b.default{constructor(o){super(o)}model(){let o=[],e=this.weights.layers,i=this.context,r=new g.default([i.input],i.buffer("conv2d_tf"),e.conv2d_tf),d=new n.default([i.buffer("conv2d_tf")],i.buffer("conv2d_1_tf"),e.conv2d_1_tf),l=new n.default([i.buffer("conv2d_1_tf")],i.buffer("conv2d_2_tf"),e.conv2d_2_tf),x=new n.default([i.buffer("conv2d_2_tf")],i.buffer("conv2d_3_tf"),e.conv2d_3_tf),_=new n.default([i.buffer("conv2d_3_tf")],i.buffer("conv2d_4_tf"),e.conv2d_4_tf),c=new n.default([i.buffer("conv2d_4_tf")],i.buffer("conv2d_5_tf"),e.conv2d_5_tf),v=new n.default([i.buffer("conv2d_5_tf")],i.buffer("conv2d_6_tf"),e.conv2d_6_tf),m=new t.default([i.buffer("conv2d_tf"),i.buffer("conv2d_1_tf"),i.buffer("conv2d_2_tf"),i.buffer("conv2d_3_tf"),i.buffer("conv2d_4_tf"),i.buffer("conv2d_5_tf"),i.buffer("conv2d_6_tf")],i.buffer("conv2d_out_tf"),e.conv2d_out_tf),w=new s.default([i.buffer("conv2d_out_tf"),i.input],i.texture("output"));return o.push(r,d,l,x,_,c,v,m,w),o}feedForward(o,e){return p(this,void 0,void 0,function*(){this.bindInput(o,e,[[0,0],[-1,1]]),this.layers.forEach(function(i){i.run()})})}}a.default=f},5181:function(k,a,h){var p=this&&this.__awaiter||function(g,n,t,s){return new(t||(t=Promise))(function(f,u){function o(r){try{i(s.next(r))}catch(d){u(d)}}function e(r){try{i(s.throw(r))}catch(d){u(d)}}function i(r){var d;r.done?f(r.value):(d=r.value,d instanceof t?d:new t(function(l){l(d)})).then(o,e)}i((s=s.apply(g,n||[])).next())})};Object.defineProperty(a,"__esModule",{value:!0});let b=h(8200);a.default=class{constructor(g){this.weights=g,this.context=globalThis.context,this.layers=this.model()}model(){return[]}lastLayer(){return this.layers[this.layers.length-1]}bindInput(g,n,t){this.context.input=g;let s=u=>u<0?this.layers.length+u:u;for(let[u,o]of t)this.layers[s(u)].inputs[o]=g;let f=this.lastLayer();f instanceof b.default&&f.setOutput(n);for(let u of new Set(t.map(([o])=>s(o))))this.layers[u].lazyLoadSetup()}feedForward(g,n){return p(this,void 0,void 0,function*(){this.bindInput(g,n,[]),this.layers.forEach(t=>{t.run()})})}}},5201:function(k,a,h){var p=this&&this.__awaiter||function(o,e,i,r){return new(i||(i=Promise))(function(d,l){function x(v){try{c(r.next(v))}catch(m){l(m)}}function _(v){try{c(r.throw(v))}catch(m){l(m)}}function c(v){var m;v.done?d(v.value):(m=v.value,m instanceof i?m:new i(function(w){w(m)})).then(x,_)}c((r=r.apply(o,e||[])).next())})};Object.defineProperty(a,"__esModule",{value:!0});let b=h(5181),g=h(1844),n=h(3049),t=h(5244),s=h(4541),f=h(5461);class u extends b.default{constructor(e){super(e)}model(){let e=[],i=this.weights.layers,r=this.context;e.push(new g.default([r.input],r.buffer("conv2d_tf"),i.conv2d_tf)),e.push(new g.default([r.input],r.buffer("conv2d_tf1"),i.conv2d_tf1)),e.push(new g.default([r.input],r.buffer("conv2d_tf2"),i.conv2d_tf2)),e.push(new g.default([r.input],r.buffer("conv2d_tf3"),i.conv2d_tf3));for(let l=1;l<7;l++){let x=l==1?"conv2d_tf":`conv2d_${l-1}_tf`,_=[];for(let c=0;c<4;c++)c==0?_.push(r.buffer(x)):_.push(r.buffer(x+`${c}`));for(let c=0;c<4;c++)c==0?e.push(new t.default(_,r.buffer(`conv2d_${l}_tf`),i[`conv2d_${l}_tf`])):e.push(new t.default(_,r.buffer(`conv2d_${l}_tf${c}`),i[`conv2d_${l}_tf${c}`]))}for(let l=0;l<3;l++){let x=[],_=[],c=[],v=[];for(let w=0;w<7;w++){let $=w==0?"conv2d_tf":`conv2d_${w}_tf`;x.push(r.buffer($)),_.push(r.buffer($+"1")),c.push(r.buffer($+"2")),v.push(r.buffer($+"3"))}let m=l==0?"conv2d_last_tf":`conv2d_last_tf${l}`;e.push(new f.default(x,r.buffer(`conv2d_last_${l}_pt1`),i[m],0)),e.push(new f.default(_,r.buffer(`conv2d_last_${l}_pt2`),i[m],1)),e.push(new f.default(c,r.buffer(`conv2d_last_${l}_pt3`),i[m],2)),e.push(new f.default(v,r.buffer(`conv2d_last_${l}_pt4`),i[m],3)),e.push(new s.default([r.buffer(`conv2d_last_${l}_pt1`),r.buffer(`conv2d_last_${l}_pt2`),r.buffer(`conv2d_last_${l}_pt3`),r.buffer(`conv2d_last_${l}_pt4`)],r.buffer(m),i[m]))}let d=new n.default([r.buffer("conv2d_last_tf"),r.buffer("conv2d_last_tf1"),r.buffer("conv2d_last_tf2"),r.input],r.texture("output"));return e.push(d),e}feedForward(e,i){return p(this,void 0,void 0,function*(){this.bindInput(e,i,[[0,0],[1,0],[2,0],[3,0],[-1,3]]),this.layers.forEach(function(r){r.run()})})}}a.default=u},5244:(k,a,h)=>{Object.defineProperty(a,"__esModule",{value:!0});let p=h(5023);class b extends p.default{constructor(n,t,s){super(n,t,s),this.label="Anime4KConv32x4";let f=s.weights,u=s.bias;this.createUniform("kernel_offsets","array<vec4f, 9>"),this.createUniform("kernels","array<mat4x4f, 72>"),this.createUniform("bias","vec4f"),this.shader=this.createStandardShader(`
        
          @compute @workgroup_size(${this.num_work_groups}, ${this.num_work_groups}) fn main( @builtin(global_invocation_id) id: vec3<u32>) {
                if (id.x >= ${this.resolution.width}u || id.y >= ${this.resolution.height}u) { return; }
          
                let x = id.x;
                let y = id.y;
                
                let i = id.y*${this.resolution.width} + x;
                var result  = vec4f(0.0, 0.0, 0.0, 0.0);
                
                let coord = vec2<i32>( i32(x), i32(y));
                      
                 for(var i = 0u; i < 9; i++){
                   let pixel_loc = coord + vec2<i32>(kernel_offsets[i].xy);
                   if (pixel_loc.x >= 0 && pixel_loc.x < ${this.resolution.width} && pixel_loc.y >= 0 && pixel_loc.y < ${this.resolution.height}) {
                     let buff_ind = pixel_loc.y*${this.resolution.width} + pixel_loc.x;
                     let pix_val0 = inputBuffer0[buff_ind];
                     let pix_val1 = inputBuffer1[buff_ind];
                     let pix_val2 = inputBuffer2[buff_ind];
                     let pix_val3 = inputBuffer3[buff_ind];
                     result += kernels[i]*max(pix_val0, vec4f(0.0));
                     result += kernels[i+9]*max(pix_val1, vec4f(0.0));
                     result += kernels[i+18]*max(pix_val2, vec4f(0.0));
                     result += kernels[i+27]*max(pix_val3, vec4f(0.0));
                     result += kernels[i+36]*max(-1.0*pix_val0, vec4f(0.0));
                     result += kernels[i+45]*max(-1.0*pix_val1, vec4f(0.0));
                     result += kernels[i+54]*max(-1.0*pix_val2, vec4f(0.0));
                     result += kernels[i+63]*max(-1.0*pix_val3, vec4f(0.0));
                   }
                 }
                 

                    
                result += bias;
                
                outputBuffer[i] = result;
          }
        `),this.setUniform("kernel_offsets",new Float32Array([-1,-1,0,0,-1,0,0,0,-1,1,0,0,0,-1,0,0,0,0,0,0,0,1,0,0,1,-1,0,0,1,0,0,0,1,1,0,0])),this.setUniform("kernels",new Float32Array(f)),this.setUniform("bias",new Float32Array(u)),this.defaultSetup()}}a.default=b},5301:(k,a,h)=>{Object.defineProperty(a,"__esModule",{value:!0});let p=h(5023);class b extends p.default{constructor(n,t,s){super(n,t,s),this.label="Anime4KConv8x4";let f=s.weights,u=s.bias;this.createUniform("kernel_offsets","array<vec4f, 9>"),this.createUniform("kernels","array<mat4x4f, 18>"),this.createUniform("bias","vec4f"),this.shader=this.createStandardShader(`
        
          @compute @workgroup_size(${this.num_work_groups}, ${this.num_work_groups}) fn main( @builtin(global_invocation_id) id: vec3<u32>) {
                if (id.x >= ${this.resolution.width}u || id.y >= ${this.resolution.height}u) { return; }
          
                let x = id.x;
                let y = id.y;
                
                let i = id.y*${this.resolution.width} + x;
                var result  = vec4f(0.0, 0.0, 0.0, 0.0);
                
                let coord = vec2<i32>( i32(x), i32(y));
                      
                 for(var i = 0u; i < 9; i++){
                   let pixel_loc = coord + vec2<i32>(kernel_offsets[i].xy);
                   let buff_ind = pixel_loc.y*${this.resolution.width} + pixel_loc.x;
                   
                   let pix_val = inputBuffer0[buff_ind];
                  
                   result += kernels[i]*max(pix_val, vec4f(0.0));
                   result += kernels[i+9]*max(-1.0*pix_val, vec4f(0.0));
                 } 
                    
                result += bias;
                
                outputBuffer[i] = result;
          }
        `),this.setUniform("kernel_offsets",new Float32Array([-1,-1,0,0,-1,0,0,0,-1,1,0,0,0,-1,0,0,0,0,0,0,0,1,0,0,1,-1,0,0,1,0,0,0,1,1,0,0])),this.setUniform("kernels",new Float32Array(f)),this.setUniform("bias",new Float32Array(u)),this.defaultSetup()}}a.default=b},5334:(k,a,h)=>{Object.defineProperty(a,"__esModule",{value:!0});let p=h(5023);class b extends p.default{constructor(n,t,s){super(n,t,s),this.label="SR2XSPointwise";let f=s.weights,u=s.bias;this.createUniform("kernels","array<mat4x4f, 32>"),this.createUniform("bias","array<vec4f, 4>"),this.setUniform("kernels",new Float32Array(f)),this.setUniform("bias",new Float32Array(u))}lazyLoadSetup(){let n=this.resolution.width;this.shader=this.createStandardShader(`
          @compute @workgroup_size(${this.num_work_groups}, ${this.num_work_groups})
          fn main(@builtin(global_invocation_id) id: vec3<u32>) {
                if (id.x >= ${this.resolution.width}u || id.y >= ${this.resolution.height}u) { return; }
                let x = id.x;
                let y = id.y;
                let pix_base = (y * ${n}u + x) * 4u;

                for (var o = 0u; o < 4u; o++) {
                    var result = vec4f(0.0);
                    for (var i = 0u; i < 4u; i++) {
                        let pix = inputBuffer0[pix_base + i];
                        result += kernels[o * 4u + i]        * max( pix, vec4f(0.0));
                        result += kernels[16u + o * 4u + i]  * max(-pix, vec4f(0.0));
                    }
                    result += bias[o];
                    outputBuffer[pix_base + o] = result;
                }
          }
        `),this.pipeline=this.device.createComputePipeline(this.defaultPipelineConfig()),this.bindGroup=this.defaultBindGroup()}}a.default=b},5461:(k,a,h)=>{Object.defineProperty(a,"__esModule",{value:!0});let p=h(5023);class b extends p.default{constructor(n,t,s,f){super(n,t,s),this.label="Anime4KConv224x4";let u=s.weights;this.createUniform("kernels","array<mat4x4f, 56>");let o="";for(let e=0;e<7;e++)f==0?o+=`
                let pixel_val${e} = inputBuffer${e}[buff_ind];
                result += kernels[${8*e}]*max(pixel_val${e}, vec4f(0.0));
                result += kernels[${8*e+4}]*max(-1.0*pixel_val${e}, vec4f(0.0));
            `:f==1?o+=`
                let pixel_val${e} = inputBuffer${e}[buff_ind];
                result += kernels[${8*e+1}]*max(pixel_val${e}, vec4f(0.0));
                result += kernels[${8*e+5}]*max(-1.0*pixel_val${e}, vec4f(0.0));`:f==2?o+=`
                let pixel_val${e} = inputBuffer${e}[buff_ind];
                result += kernels[${8*e+2}]*max(pixel_val${e}, vec4f(0.0));
                result += kernels[${8*e+6}]*max(-1.0*pixel_val${e}, vec4f(0.0));`:f==3&&(o+=`
                let pixel_val${e} = inputBuffer${e}[buff_ind];
                result += kernels[${8*e+3}]*max(pixel_val${e}, vec4f(0.0));
                result += kernels[${8*e+7}]*max(-1.0*pixel_val${e}, vec4f(0.0));`);this.shader=this.createStandardShader(`
        
          @compute @workgroup_size(${this.num_work_groups}, ${this.num_work_groups}) fn main( @builtin(global_invocation_id) id: vec3<u32>) {
                if (id.x >= ${this.resolution.width}u || id.y >= ${this.resolution.height}u) { return; }
          
                let x = id.x;
                let y = id.y;
                
                let i = id.y*${this.resolution.width} + x;
                var result  = vec4f(0.0, 0.0, 0.0, 0.0);
                
                let coord = vec2<i32>( i32(x), i32(y));
               
                let buff_ind = coord.y*${this.resolution.width} + coord.x;
                ${o}
                
                outputBuffer[i] = result;
          }
        `),this.setUniform("kernels",new Float32Array(u)),this.defaultSetup()}defaultPipelineConfig(){return{label:`${this.label}-pipeline`,layout:"auto",compute:{module:this.shader,entryPoint:"main"}}}defaultBindGroup(){let n=[];return this.inputs.forEach(function(t,s){t instanceof GPUExternalTexture?n.push({binding:s,resource:t}):t instanceof GPUTexture?n.push({binding:s,resource:t.createView()}):t instanceof GPUBuffer&&n.push({binding:s,resource:{buffer:t}})}),this.uniforms.forEach((t,s)=>{n.push({binding:s+this.inputs.length,resource:{buffer:this.buffers[t.name]}})}),this.output instanceof GPUBuffer&&n.push({binding:this.inputs.length+this.uniforms.length,resource:{buffer:this.output}}),n.length===0?null:this.device.createBindGroup({layout:this.pipeline.getBindGroupLayout(0),entries:n})}}a.default=b},5505:function(k,a,h){var p=this&&this.__awaiter||function(f,u,o,e){return new(o||(o=Promise))(function(i,r){function d(_){try{x(e.next(_))}catch(c){r(c)}}function l(_){try{x(e.throw(_))}catch(c){r(c)}}function x(_){var c;_.done?i(_.value):(c=_.value,c instanceof o?c:new o(function(v){v(c)})).then(d,l)}x((e=e.apply(f,u||[])).next())})};Object.defineProperty(a,"__esModule",{value:!0});let b=h(5181),g=h(1844),n=h(5301),t=h(6024);class s extends b.default{constructor(u){super(u)}model(){let u=[],o=this.weights.layers,e=this.context,i=new g.default([e.input],e.buffer("conv2d_tf"),o.conv2d_tf),r=new n.default([e.buffer("conv2d_tf")],e.buffer("conv2d_1_tf"),o.conv2d_1_tf),d=new n.default([e.buffer("conv2d_1_tf")],e.buffer("conv2d_2_tf"),o.conv2d_2_tf),l=new n.default([e.buffer("conv2d_2_tf")],e.buffer("conv2d_last_tf"),o.conv2d_last_tf),x=new t.default([e.buffer("conv2d_last_tf"),e.input],e.texture("output"));return u.push(i,r,d,l,x),u}feedForward(u,o){return p(this,void 0,void 0,function*(){this.bindInput(u,o,[[0,0],[-1,1]]),this.layers.forEach(function(e){e.run()})})}}a.default=s},5673:function(k,a,h){var p=this&&this.__awaiter||function(f,u,o,e){return new(o||(o=Promise))(function(i,r){function d(_){try{x(e.next(_))}catch(c){r(c)}}function l(_){try{x(e.throw(_))}catch(c){r(c)}}function x(_){var c;_.done?i(_.value):(c=_.value,c instanceof o?c:new o(function(v){v(c)})).then(d,l)}x((e=e.apply(f,u||[])).next())})};Object.defineProperty(a,"__esModule",{value:!0});let b=h(5181),g=h(1844),n=h(5301),t=h(8530);class s extends b.default{constructor(u){super(u)}model(){let u=[],o=this.weights.layers,e=this.context,i=new g.default([e.input],e.buffer("conv2d_tf"),o.conv2d_tf),r=new n.default([e.buffer("conv2d_tf")],e.buffer("conv2d_1_tf"),o.conv2d_1_tf),d=new n.default([e.buffer("conv2d_1_tf")],e.buffer("conv2d_2_tf"),o.conv2d_2_tf),l=new n.default([e.buffer("conv2d_2_tf")],e.buffer("conv2d_out_tf"),o.conv2d_out_tf),x=new t.default([e.buffer("conv2d_out_tf"),e.input],e.texture("output"));return u.push(i,r,d,l,x),u}feedForward(u,o){return p(this,void 0,void 0,function*(){this.bindInput(u,o,[[0,0],[-1,1]]),this.layers.forEach(function(e){e.run()})})}}a.default=s},6024:(k,a,h)=>{Object.defineProperty(a,"__esModule",{value:!0});let p=h(8200);class b extends p.default{constructor(n,t){super(n,t),this.label="DisplayLayer",this.vertexScale={width:1,height:1},this.sampler=this.device.createSampler({addressModeU:"repeat",addressModeV:"repeat",magFilter:"linear",minFilter:"linear",mipmapFilter:"linear"})}lazyLoadSetup(){let n=this.inputs[1]instanceof GPUExternalTexture;if(this.pipeline&&this._builtForExternal===n)return void(this.bindGroup=this.defaultBindGroup());this._builtForExternal=n;let t=n?"textureSampleBaseClampToEdge(inputTexture, ourSampler, input.tex_coord)":"textureSample(inputTexture, ourSampler, input.tex_coord)";this.shader=this.device.createShaderModule({label:`${this.label}-shader`,code:`
                
                   ${this.defaultVertexShader()}
                   @group(0) @binding(0) var<storage, read_write> inputBuffer0: array<vec4f>;
                   @group(0) @binding(1) var inputTexture: ${n?"texture_external":"texture_2d<f32>"};
                   @group(0) @binding(2) var ourSampler: sampler;
                  
                   @fragment fn fragmentMain(input: VertexShaderOutput) -> @location(0) vec4f {
                      
                        let x = ${this.resolution.width}.0*(input.tex_coord.x);
                        let y = ${this.resolution.height}.0*(input.tex_coord.y);
                        
                        let y2 = u32(floor(y));
                        let x2 = u32(floor(x));
                        
                        let i = y2*${Math.floor(this.resolution.width)} +  x2;
                       
                        let x_floor  = u32(fract(x)*2.0);
                        let y_floor  = u32(fract(y)*2.0);
                        
                        //I don t know, I think this is right? I found this by trial and error
                        let c_index: u32 = x_floor + y_floor*2;  
        
                        let value = inputBuffer0[i][c_index];
                        
                        let bicubic = ${t};
                        
                        return vec4f(bicubic.rgb + value, 1.0);
                    
                      }            
            `}),this.pipeline=this.device.createRenderPipeline(this.defaultPipelineConfig()),this.bindGroup=this.defaultBindGroup(),this.renderPassDescriptor=this.defaultRenderPassDescriptor()}defaultBindGroup(){let n=[];return this.inputs.forEach(function(t,s){t instanceof GPUExternalTexture?n.push({binding:s,resource:t}):t instanceof GPUTexture?n.push({binding:s,resource:t.createView()}):t instanceof GPUBuffer&&n.push({binding:s,resource:{buffer:t}})}),n.push({binding:this.inputs.length,resource:this.sampler}),this.device.createBindGroup({layout:this.pipeline.getBindGroupLayout(0),entries:n})}}a.default=b},6116:(k,a)=>{function h(t){return typeof HTMLVideoElement<"u"&&t instanceof HTMLVideoElement}function p(t){return typeof HTMLImageElement<"u"&&t instanceof HTMLImageElement}function b(t){return typeof ImageBitmap<"u"&&t instanceof ImageBitmap}function g(t){return typeof VideoFrame<"u"&&t instanceof VideoFrame}Object.defineProperty(a,"__esModule",{value:!0}),a.isHTMLVideoElement=h,a.isHTMLImageElement=p,a.isImageBitmap=b,a.isVideoFrame=g,a.isMainThread=function(){return typeof HTMLVideoElement<"u"},a.isVideoSource=function(t){return h(t)||g(t)},a.isImageSource=function(t){return p(t)||b(t)},a.getSourceWidth=function(t){return h(t)?t.videoWidth:p(t)?t.naturalWidth:g(t)?t.displayWidth:b(t)?t.width:0},a.getGPUTier=function(t){if(!t)return 1;let s=t.tier;return s?(t.isMobile&&(s=Math.max(s-1,1)),s):1},a.getSourceHeight=function(t){return h(t)?t.videoHeight:p(t)?t.naturalHeight:g(t)?t.displayHeight:b(t)?t.height:0},a.externalTexturesSupported=function(t,s){let f=n.get(t);if(f===void 0){try{t.importExternalTexture({source:s}),f=!0}catch{f=!1}n.set(t,f)}return f};let n=new WeakMap},6145:(k,a,h)=>{Object.defineProperty(a,"__esModule",{value:!0});let p=h(5023);class b extends p.default{constructor(n,t,s,f){super(n,t,s),this.label="Anime4KConv112x4";let u=s.weights;this.createUniform("kernels","array<mat4x4f, 28>");let o="";for(let e=0;e<7;e++)o+=f?`
                let pixel_val${e} = inputBuffer${e}[buff_ind];
                result += kernels[${4*e}]*max(pixel_val${e}, vec4f(0.0));
                result += kernels[${4*e+2}]*max(-1.0*pixel_val${e}, vec4f(0.0));
            `:`
                let pixel_val${e} = inputBuffer${e}[buff_ind];
                result += kernels[${4*e+1}]*max(pixel_val${e}, vec4f(0.0));
                result += kernels[${4*e+3}]*max(-1.0*pixel_val${e}, vec4f(0.0));`;this.shader=this.createStandardShader(`
        
          @compute @workgroup_size(${this.num_work_groups}, ${this.num_work_groups}) fn main( @builtin(global_invocation_id) id: vec3<u32>) {
                if (id.x >= ${this.resolution.width}u || id.y >= ${this.resolution.height}u) { return; }
          
                let x = id.x;
                let y = id.y;
                
                let i = id.y*${this.resolution.width} + x;
                var result  = vec4f(0.0, 0.0, 0.0, 0.0);
                
                let coord = vec2<i32>( i32(x), i32(y));
               
                let buff_ind = coord.y*${this.resolution.width} + coord.x;
                ${o}
                
                outputBuffer[i] = result;
          }
        `),this.setUniform("kernels",new Float32Array(u)),this.defaultSetup()}defaultPipelineConfig(){return{label:`${this.label}-pipeline`,layout:"auto",compute:{module:this.shader,entryPoint:"main"}}}defaultBindGroup(){let n=[];return this.inputs.forEach(function(t,s){t instanceof GPUExternalTexture?n.push({binding:s,resource:t}):t instanceof GPUTexture?n.push({binding:s,resource:t.createView()}):t instanceof GPUBuffer&&n.push({binding:s,resource:{buffer:t}})}),this.uniforms.forEach((t,s)=>{n.push({binding:s+this.inputs.length,resource:{buffer:this.buffers[t.name]}})}),this.output instanceof GPUBuffer&&n.push({binding:this.inputs.length+this.uniforms.length,resource:{buffer:this.output}}),n.length===0?null:this.device.createBindGroup({layout:this.pipeline.getBindGroupLayout(0),entries:n})}}a.default=b},6291:function(k,a,h){var p=this&&this.__awaiter||function(u,o,e,i){return new(e||(e=Promise))(function(r,d){function l(c){try{_(i.next(c))}catch(v){d(v)}}function x(c){try{_(i.throw(c))}catch(v){d(v)}}function _(c){var v;c.done?r(c.value):(v=c.value,v instanceof e?v:new e(function(m){m(v)})).then(l,x)}_((i=i.apply(u,o||[])).next())})};Object.defineProperty(a,"__esModule",{value:!0});let b=h(5181),g=h(1844),n=h(5301),t=h(9014),s=h(3049);class f extends b.default{constructor(o){super(o)}model(){let o=[],e=this.weights.layers,i=this.context,r=new g.default([i.input],i.buffer("conv2d_tf"),e.conv2d_tf),d=new n.default([i.buffer("conv2d_tf")],i.buffer("conv2d_1_tf"),e.conv2d_1_tf),l=new n.default([i.buffer("conv2d_1_tf")],i.buffer("conv2d_2_tf"),e.conv2d_2_tf),x=new n.default([i.buffer("conv2d_2_tf")],i.buffer("conv2d_3_tf"),e.conv2d_3_tf),_=new n.default([i.buffer("conv2d_3_tf")],i.buffer("conv2d_4_tf"),e.conv2d_4_tf),c=new n.default([i.buffer("conv2d_4_tf")],i.buffer("conv2d_5_tf"),e.conv2d_5_tf),v=new n.default([i.buffer("conv2d_5_tf")],i.buffer("conv2d_6_tf"),e.conv2d_6_tf),m=new t.default([i.buffer("conv2d_tf"),i.buffer("conv2d_1_tf"),i.buffer("conv2d_2_tf"),i.buffer("conv2d_3_tf"),i.buffer("conv2d_4_tf"),i.buffer("conv2d_5_tf"),i.buffer("conv2d_6_tf")],i.buffer("conv2d_7_tf"),e.conv2d_7_tf),w=new t.default([i.buffer("conv2d_tf"),i.buffer("conv2d_1_tf"),i.buffer("conv2d_2_tf"),i.buffer("conv2d_3_tf"),i.buffer("conv2d_4_tf"),i.buffer("conv2d_5_tf"),i.buffer("conv2d_6_tf")],i.buffer("conv2d_7_tf1"),e.conv2d_7_tf1),$=new t.default([i.buffer("conv2d_tf"),i.buffer("conv2d_1_tf"),i.buffer("conv2d_2_tf"),i.buffer("conv2d_3_tf"),i.buffer("conv2d_4_tf"),i.buffer("conv2d_5_tf"),i.buffer("conv2d_6_tf")],i.buffer("conv2d_7_tf2"),e.conv2d_7_tf2),y=new s.default([i.buffer("conv2d_7_tf"),i.buffer("conv2d_7_tf1"),i.buffer("conv2d_7_tf2"),i.input],i.texture("output"));return o.push(r,d,l,x,_,c,v,m,w,$,y),o}feedForward(o,e){return p(this,void 0,void 0,function*(){this.bindInput(o,e,[[0,0],[-1,3]]),this.layers.forEach(function(i){i.run()})})}}a.default=f},6728:function(k,a,h){var p=this&&this.__awaiter||function(o,e,i,r){return new(i||(i=Promise))(function(d,l){function x(v){try{c(r.next(v))}catch(m){l(m)}}function _(v){try{c(r.throw(v))}catch(m){l(m)}}function c(v){var m;v.done?d(v.value):(m=v.value,m instanceof i?m:new i(function(w){w(m)})).then(x,_)}c((r=r.apply(o,e||[])).next())})};Object.defineProperty(a,"__esModule",{value:!0});let b=h(5181),g=h(1844),n=h(3049),t=h(3277),s=h(9403),f=h(3612);class u extends b.default{constructor(e){super(e)}model(){let e=[],i=this.weights.layers,r=this.context;e.push(new g.default([r.input],r.buffer("conv2d_tf"),i.conv2d_tf)),e.push(new g.default([r.input],r.buffer("conv2d_tf1"),i.conv2d_tf1)),e.push(new g.default([r.input],r.buffer("conv2d_tf2"),i.conv2d_tf2)),e.push(new g.default([r.input],r.buffer("conv2d_tf3"),i.conv2d_tf3)),e.push(new g.default([r.input],r.buffer("conv2d_tf4"),i.conv2d_tf4)),e.push(new g.default([r.input],r.buffer("conv2d_tf5"),i.conv2d_tf5)),e.push(new g.default([r.input],r.buffer("conv2d_tf6"),i.conv2d_tf6));for(let l=1;l<7;l++){let x=l==1?"conv2d_tf":`conv2d_${l-1}_tf`,_=[];for(let c=0;c<7;c++)c==0?_.push(r.buffer(x)):_.push(r.buffer(x+`${c}`));for(let c=0;c<7;c++)c==0?e.push(new t.default(_,r.buffer(`conv2d_${l}_tf`),i[`conv2d_${l}_tf`])):e.push(new t.default(_,r.buffer(`conv2d_${l}_tf${c}`),i[`conv2d_${l}_tf${c}`]))}for(let l=0;l<3;l++){let x=[],_=[],c=[],v=[],m=[],w=[],$=[];for(let P=0;P<7;P++){let B=P==0?"conv2d_tf":`conv2d_${P}_tf`;x.push(r.buffer(B)),_.push(r.buffer(B+"1")),c.push(r.buffer(B+"2")),v.push(r.buffer(B+"3")),m.push(r.buffer(B+"4")),w.push(r.buffer(B+"5")),$.push(r.buffer(B+"6"))}let y=l==0?"conv2d_last_tf":`conv2d_last_tf${l}`;e.push(new s.default(x,r.buffer(`conv2d_last_${l}_pt1`),i[y],0)),e.push(new s.default(_,r.buffer(`conv2d_last_${l}_pt2`),i[y],1)),e.push(new s.default(c,r.buffer(`conv2d_last_${l}_pt3`),i[y],2)),e.push(new s.default(v,r.buffer(`conv2d_last_${l}_pt4`),i[y],3)),e.push(new s.default(m,r.buffer(`conv2d_last_${l}_pt5`),i[y],4)),e.push(new s.default(w,r.buffer(`conv2d_last_${l}_pt6`),i[y],5)),e.push(new s.default($,r.buffer(`conv2d_last_${l}_pt7`),i[y],6)),e.push(new f.default([r.buffer(`conv2d_last_${l}_pt1`),r.buffer(`conv2d_last_${l}_pt2`),r.buffer(`conv2d_last_${l}_pt3`),r.buffer(`conv2d_last_${l}_pt4`),r.buffer(`conv2d_last_${l}_pt5`),r.buffer(`conv2d_last_${l}_pt6`),r.buffer(`conv2d_last_${l}_pt7`)],r.buffer(y),i[y]))}let d=new n.default([r.buffer("conv2d_last_tf"),r.buffer("conv2d_last_tf1"),r.buffer("conv2d_last_tf2"),r.input],r.texture("output"));return e.push(d),e}feedForward(e,i){return p(this,void 0,void 0,function*(){this.bindInput(e,i,[[0,0],[1,0],[2,0],[3,0],[4,0],[5,0],[6,0],[-1,3]]),this.layers.forEach(function(r){r.run()})})}}a.default=u},7471:(k,a,h)=>{Object.defineProperty(a,"__esModule",{value:!0});let p=h(8200);class b extends p.default{constructor(n,t,s=!1){super(n,t),this.label="RealESRGANOutputX4",this.useF16=s,this.vertexScale={width:1,height:1},this.sampler=this.device.createSampler({addressModeU:"clamp-to-edge",addressModeV:"clamp-to-edge",magFilter:"nearest",minFilter:"nearest"})}lazyLoadSetup(){let n=this.inputs[1]instanceof GPUExternalTexture;if(this.pipeline&&this._builtForExternal===n)return void(this.bindGroup=this.defaultBindGroup());this._builtForExternal=n;let t=n?"texture_external":"texture_2d<f32>",s=n?"textureSampleBaseClampToEdge(inputTexture, ourSampler, in.tex_coord)":"textureSample(inputTexture, ourSampler, in.tex_coord)",f=this.useF16?`enable f16;
`:"",u=this.useF16?"vec4<f16>":"vec4f",o=this.useF16?"f32(":"",e=this.useF16?")":"";this.shader=this.device.createShaderModule({label:`${this.label}-shader`,code:`${f}
              ${this.defaultVertexShader()}

              @group(0) @binding(0) var<storage, read> inputBuffer0: array<${u}>;
              @group(0) @binding(1) var inputTexture: ${t};
              @group(0) @binding(2) var ourSampler: sampler;

              @fragment fn fragmentMain(in: VertexShaderOutput) -> @location(0) vec4f {
                  // tex_coord \u2208 [0,1] across output; map to input-pixel coords.
                  let x = ${this.resolution.width}.0 * in.tex_coord.x;
                  let y = ${this.resolution.height}.0 * in.tex_coord.y;
                  let ix = u32(floor(x));
                  let iy = u32(floor(y));
                  let sub_x = u32(floor(fract(x) * 4.0));
                  let sub_y = u32(floor(fract(y) * 4.0));

                  // PixelShuffle \xD74: 12 vec4 per input pixel (48 channels).
                  // c=0 \u2192 in_vec4 = sub_y;     c=1 \u2192 in_vec4 = 4 + sub_y;  c=2 \u2192 in_vec4 = 8 + sub_y.
                  // Component within vec4 = sub_x.
                  let pixel_base = (iy * ${this.resolution.width}u + ix) * 12u;
                  let r = ${o}inputBuffer0[pixel_base + sub_y][sub_x]${e};
                  let g = ${o}inputBuffer0[pixel_base + 4u  + sub_y][sub_x]${e};
                  let b = ${o}inputBuffer0[pixel_base + 8u  + sub_y][sub_x]${e};

                  // Nearest-neighbour residual from the original input.
                  let res = ${s};

                  return vec4f(r + res.r, g + res.g, b + res.b, 1.0);
              }
            `}),this.pipeline=this.device.createRenderPipeline(this.defaultPipelineConfig()),this.bindGroup=this.defaultBindGroup(),this.renderPassDescriptor=this.defaultRenderPassDescriptor()}defaultBindGroup(){let n=[];return this.inputs.forEach((t,s)=>{t instanceof GPUExternalTexture?n.push({binding:s,resource:t}):t instanceof GPUTexture?n.push({binding:s,resource:t.createView()}):t instanceof GPUBuffer&&n.push({binding:s,resource:{buffer:t}})}),n.push({binding:this.inputs.length,resource:this.sampler}),this.device.createBindGroup({label:`${this.label}-bg`,layout:this.pipeline.getBindGroupLayout(0),entries:n})}}a.default=b},7518:function(k,a,h){var p=this&&this.__awaiter||function(t,s,f,u){return new(f||(f=Promise))(function(o,e){function i(l){try{d(u.next(l))}catch(x){e(x)}}function r(l){try{d(u.throw(l))}catch(x){e(x)}}function d(l){var x;l.done?o(l.value):(x=l.value,x instanceof f?x:new f(function(_){_(x)})).then(i,r)}d((u=u.apply(t,s||[])).next())})};Object.defineProperty(a,"__esModule",{value:!0});let b=h(4242),g=h(9968),n=h(6116);a.default=class{constructor(t,s,f=12,u){if(this.context=globalThis.context,this.network=t,this.source=u,this.active=!1,this.nominalTileResolution=s??this.context.processResolution,this.tilePadding=f,this.tiles=this.calculateTileGrid(),this.needsDownscale()){let o=this.context.scale,e=this.context.canvasResolution.width*o,i=this.context.canvasResolution.height*o,r=this.context.texture("upscaled_intermediate",{width:e,height:i,format:this.context.outputFormat}),d=this.context.context.getCurrentTexture();this.downscaleLayer=new b.default(r,d)}console.log(`[WebGPU Renderer]: Configured with ${this.tiles.length} tiles`)}switchNetwork(t){this.network=t}start(){return p(this,void 0,void 0,function*(){if(this.context.destroyed)throw new Error("WebSR instance was destroyed");this.active=!0,yield this.renderStep()})}stop(){return p(this,void 0,void 0,function*(){this.active=!1,this.vfc&&this.source&&(0,n.isHTMLVideoElement)(this.source)&&this.source.cancelVideoFrameCallback(this.vfc)})}renderStep(){return p(this,void 0,void 0,function*(){yield this.render(),this.active&&this.source&&(0,n.isHTMLVideoElement)(this.source)&&(this.vfc=this.source.requestVideoFrameCallback(this.renderStep.bind(this)))})}needsDownscale(){let t=this.context.scale,s=this.context.outputResolution;return s.width!==this.context.canvasResolution.width*t||s.height!==this.context.canvasResolution.height*t}isTiling(){return this.tiles.length>1}calculateTileGrid(){let t=[],s=this.context.scale,f=this.nominalTileResolution.width,u=this.nominalTileResolution.height,o=this.context.canvasResolution.width,e=this.context.canvasResolution.height;for(let i=0;i<e;i+=u)for(let r=0;r<o;r+=f){let d=Math.min(f,o-r),l=Math.min(u,e-i),x=Math.min(this.tilePadding,r),_=Math.min(this.tilePadding,i),c=Math.min(this.tilePadding,o-(r+d)),v=Math.min(this.tilePadding,e-(i+l));t.push({srcX:r-x,srcY:i-_,srcW:d+x+c,srcH:l+_+v,cropX:x*s,cropY:_*s,dstX:r*s,dstY:i*s,dstW:d*s,dstH:l*s})}return t}materializeInput(t){return p(this,void 0,void 0,function*(){let s=(0,n.getSourceWidth)(t),f=(0,n.getSourceHeight)(t);if((0,n.isVideoFrame)(t)||(0,n.isHTMLVideoElement)(t))return this.resampler().run(t,s,f,s,f);let u=this.context.texture("full_input",{width:s,height:f,format:this.context.inputFormat}),o;o=(0,n.isImageBitmap)(t)?t:yield createImageBitmap(t);try{this.context.device.queue.copyExternalImageToTexture({source:o},{texture:u},[s,f])}catch(e){console.log("[WebGPU Renderer]: Error copying texture"),console.log(e)}return u})}render(t,s,f){return p(this,void 0,void 0,function*(){let u,o=t??this.source;if(!o)throw new Error("render() requires a source");f&&this.checkOutput(f),!(0,n.isVideoFrame)(o)&&!(0,n.isHTMLVideoElement)(o)||(0,n.externalTexturesSupported)(this.context.device,o)||(o=u=yield createImageBitmap(o));try{let e=this.resampleIfNeeded(o);this.isTiling()?yield this.renderTiled(o,s,e,f):yield this.renderSingle(o,s,e,f),this.downscaleLayer&&(this.downscaleLayer.setOutput(f??this.context.context.getCurrentTexture()),this.downscaleLayer.run())}finally{u?.close()}})}checkOutput(t){let{width:s,height:f}=this.context.outputResolution;if(t.width!==s||t.height!==f)throw new Error(`output texture is ${t.width}x${t.height}, expected ${s}x${f}`);if(t.format!==this.context.outputFormat)throw new Error(`output texture is ${t.format}, expected ${this.context.outputFormat} (set the outputFormat option)`);let u=GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.COPY_DST;if((t.usage&u)!==u)throw new Error("output texture needs RENDER_ATTACHMENT and COPY_DST usage")}resampleIfNeeded(t){let s=(0,n.getSourceWidth)(t),f=(0,n.getSourceHeight)(t),{width:u,height:o}=this.context.canvasResolution;if(s!==u||f!==o){if(!((0,n.isHTMLVideoElement)(t)||(0,n.isVideoFrame)(t)||(0,n.isImageBitmap)(t)))throw new Error("inputScale needs a VideoFrame, HTMLVideoElement or ImageBitmap source");return this.resampler().run(t,s,f,u,o)}}resampler(){return this.resampleLayer||(this.resampleLayer=new g.default),this.resampleLayer}renderSingle(t,s,f,u){return p(this,void 0,void 0,function*(){let o;if(f)o=f;else if((0,n.isHTMLVideoElement)(t)||(0,n.isVideoFrame)(t))o=this.context.device.importExternalTexture({source:t});else{let e=(0,n.isImageBitmap)(t)?t:yield createImageBitmap(t),i=(0,n.getSourceWidth)(t),r=(0,n.getSourceHeight)(t);this.context.device.queue.copyExternalImageToTexture({source:e},{texture:this.context.texture("input",{format:this.context.inputFormat})},[i,r]),o=this.context.texture("input")}this.downscaleLayer?yield this.network.feedForward(o,this.context.texture("upscaled_intermediate")):yield this.network.feedForward(o,u??this.context.context.getCurrentTexture()),s&&(yield this.context.device.queue.onSubmittedWorkDone(),s(1,1))})}renderTiled(t,s,f,u){return p(this,void 0,void 0,function*(){let o=f??(yield this.materializeInput(t)),e=this.context.scale,i=!u&&!this.downscaleLayer&&!!s,r=this.downscaleLayer?this.context.texture("upscaled_intermediate"):i?this.context.texture("stitched_output",{width:this.context.canvasResolution.width*e,height:this.context.canvasResolution.height*e,format:this.context.outputFormat}):u??this.context.context.getCurrentTexture(),d=this.context.texture("input",{format:this.context.inputFormat}),l=this.context.processResolution.width*e,x=this.context.processResolution.height*e,_=this.context.texture("tile_output",{width:l,height:x,format:this.context.outputFormat});for(let c=0;c<this.tiles.length;c++){let v=this.tiles[c],m=this.context.device.createCommandEncoder();m.beginRenderPass({colorAttachments:[{view:d.createView(),clearValue:[0,0,0,0],loadOp:"clear",storeOp:"store"}]}).end(),m.copyTextureToTexture({texture:o,origin:{x:v.srcX,y:v.srcY}},{texture:d},{width:v.srcW,height:v.srcH}),this.context.device.queue.submit([m.finish()]),yield this.network.feedForward(d,_);let w=this.context.device.createCommandEncoder();w.copyTextureToTexture({texture:_,origin:{x:v.cropX,y:v.cropY}},{texture:r,origin:{x:v.dstX,y:v.dstY}},{width:v.dstW,height:v.dstH}),this.context.device.queue.submit([w.finish()]),s&&(yield this.context.device.queue.onSubmittedWorkDone(),s(c+1,this.tiles.length))}if(i){let c=this.context.context.getCurrentTexture(),v=this.context.device.createCommandEncoder();v.copyTextureToTexture({texture:r},{texture:c},{width:this.context.canvasResolution.width*e,height:this.context.canvasResolution.height*e}),this.context.device.queue.submit([v.finish()])}})}destroy(){return p(this,void 0,void 0,function*(){this.context.destroy()})}}},7831:(k,a,h)=>{Object.defineProperty(a,"__esModule",{value:!0});let p=h(8200);class b extends p.default{constructor(n,t){super(n,t),this.label="RGB2YUV",this.createUniform("rgb2yuv","mat3x3f"),this.setUniform("rgb2yuv",new Float32Array([.299,-.1473,.615,1,.587,-.2886,-.51499,1,.114,.436,-.1001,1]))}lazyLoadSetup(){let n=this.inputs[0]instanceof GPUExternalTexture;if(this.pipeline&&this._builtForExternal===n)return void(this.bindGroup=this.defaultBindGroup());this._builtForExternal=n;let t=n?"textureLoad(inputTexture0, vec2<i32>(input.tex_coord))":"textureLoad(inputTexture0, vec2<i32>(input.tex_coord), 0)";this.shader=this.createStandardShader(`

               @fragment fn fragmentMain(input: VertexShaderOutput) -> @location(0) vec4f {

                    let color = ${t};
                    let yuv = rgb2yuv*color.xyz;

                return vec4f(yuv, 1.0);
              }
        `),this.defaultSetup()}}a.default=b},7889:(k,a,h)=>{Object.defineProperty(a,"__esModule",{value:!0});let p=h(5023);class b extends p.default{constructor(n,t,s){super(n,t,s),this.label="SR2XSDepthwise";let f=s.weights,u=s.bias;this.createUniform("kernel_offsets","array<vec4f, 9>"),this.createUniform("kernels","array<vec4f, 72>"),this.createUniform("bias","array<vec4f, 4>"),this.setUniform("kernel_offsets",new Float32Array([-1,-1,0,0,-1,0,0,0,-1,1,0,0,0,-1,0,0,0,0,0,0,0,1,0,0,1,-1,0,0,1,0,0,0,1,1,0,0])),this.setUniform("kernels",new Float32Array(f)),this.setUniform("bias",new Float32Array(u))}lazyLoadSetup(){let n=this.resolution.width,t=this.resolution.height;this.shader=this.createStandardShader(`
          @compute @workgroup_size(${this.num_work_groups}, ${this.num_work_groups})
          fn main(@builtin(global_invocation_id) id: vec3<u32>) {
                if (id.x >= ${this.resolution.width}u || id.y >= ${this.resolution.height}u) { return; }
                let x = id.x;
                let y = id.y;
                let coord = vec2<i32>(i32(x), i32(y));
                let pix_base = (y * ${n}u + x) * 4u;

                for (var g = 0u; g < 4u; g++) {
                    var result = vec4f(0.0);
                    for (var k = 0u; k < 9u; k++) {
                        let p = coord + vec2<i32>(kernel_offsets[k].xy);
                        if (p.x < 0 || p.y < 0 || p.x >= ${n} || p.y >= ${t}) { continue; }
                        let in_idx = (u32(p.y) * ${n}u + u32(p.x)) * 4u + g;
                        let pix = inputBuffer0[in_idx];

                        result += kernels[k * 4u + g]        * max( pix, vec4f(0.0));
                        result += kernels[36u + k * 4u + g]  * max(-pix, vec4f(0.0));
                    }
                    result += bias[g];
                    outputBuffer[pix_base + g] = result;
                }
          }
        `),this.pipeline=this.device.createComputePipeline(this.defaultPipelineConfig()),this.bindGroup=this.defaultBindGroup()}}a.default=b},8126:function(k,a,h){var p=this&&this.__awaiter||function(s,f,u,o){return new(u||(u=Promise))(function(e,i){function r(x){try{l(o.next(x))}catch(_){i(_)}}function d(x){try{l(o.throw(x))}catch(_){i(_)}}function l(x){var _;x.done?e(x.value):(_=x.value,_ instanceof u?_:new u(function(c){c(_)})).then(r,d)}l((o=o.apply(s,f||[])).next())})};Object.defineProperty(a,"__esModule",{value:!0});let b=h(5181),g=h(7831),n=h(1863);class t extends b.default{constructor(f){super(f)}model(){let f=[],u=this.context;return f.push(new g.default([u.input],u.texture("yuv"))),f.push(new n.default([u.texture("yuv")],u.texture("output"))),f}feedForward(f,u){return p(this,void 0,void 0,function*(){this.bindInput(f,u,[[0,0]]),this.layers.forEach(o=>o.run())})}}a.default=t},8200:(k,a,h)=>{Object.defineProperty(a,"__esModule",{value:!0});let p=h(9297);class b extends p.default{constructor(n,t,s){super(n,t,s),this.vertexScale=this.context.processResolution}defaultVertexShader(){return`
        
             struct VertexShaderOutput {
                @builtin(position) position: vec4f,
                @location(0) tex_coord: vec2f,
              };

            @vertex
            fn vertexMain( @builtin(vertex_index) vertexIndex : u32) ->  VertexShaderOutput{
                let pos = array(
                // 1st triangle
                vec2f( -1.0,  -1.0),  // center
                vec2f( 1.0,  -1.0),  // right, center
                vec2f( -1.0,  1.0),  // center, top
             
                // 2st triangle
                vec2f( -1.0,  1.0),  // center, top
                vec2f( 1.0,  -1.0),  // right, center
                vec2f( 1.0,  1.0),  // right, top
              );
             
              var vsOutput: VertexShaderOutput;
              let xy = pos[vertexIndex];
              vsOutput.position = vec4f(xy, 0.0, 1.0);
              vsOutput.tex_coord = xy*0.5 + 0.5;
              vsOutput.tex_coord.y = - 1.0* vsOutput.tex_coord.y  + 1.0;
               vsOutput.tex_coord.x =  vsOutput.tex_coord.x*${this.vertexScale.width};
               vsOutput.tex_coord.y =  vsOutput.tex_coord.y*${this.vertexScale.height};
              return vsOutput;
            }
        `}defaultPipelineConfig(){return{label:`${this.label}-pipeline`,layout:"auto",vertex:{module:this.shader,entryPoint:"vertexMain"},fragment:{module:this.shader,entryPoint:"fragmentMain",targets:[{format:this.output.format}]}}}defaultSetup(){this.pipeline=this.device.createRenderPipeline(this.defaultPipelineConfig()),this.bindGroup=this.defaultBindGroup(),this.renderPassDescriptor=this.defaultRenderPassDescriptor()}defaultRenderPassDescriptor(){return{label:`${this.label}-render-pass`,colorAttachments:[{view:this.output.createView(),clearValue:[0,0,0,1],loadOp:"clear",storeOp:"store"}]}}createStandardShader(n){return this.device.createShaderModule({label:`${this.label}-shader`,code:`
          
              ${this.defaultVertexShader()}
              
              ${this.fragmentShaderInputs()}
              
              ${n}
        `})}fragmentShaderInputs(){let n=[];for(let t=0;t<this.inputs.length;t++){let s=this.inputs[t]instanceof GPUTexture?"texture_2d<f32>":"texture_external";n.push(`@group(0) @binding(0) var inputTexture${t}: ${s};`)}return this.uniforms.forEach((t,s)=>{n.push(`@group(0) @binding(${s+this.inputs.length}) var <uniform> ${t.name}: ${t.type};`)}),n.join(`
`)}run(){let n=this.device.createCommandEncoder({label:this.label});this.pipeline||this.lazyLoadSetup();let t=n.beginRenderPass(this.renderPassDescriptor);t.setPipeline(this.pipeline),this.hasExternalTexture()&&(this.bindGroup=this.defaultBindGroup()),this.bindGroup&&t.setBindGroup(0,this.bindGroup),t.draw(6),t.end(),this.device.queue.submit([n.finish()])}setOutput(n){this.output=n,this.renderPassDescriptor=this.defaultRenderPassDescriptor()}}a.default=b},8530:(k,a,h)=>{Object.defineProperty(a,"__esModule",{value:!0});let p=h(8200);class b extends p.default{constructor(n,t){super(n,t),this.label="DisplayLayer",this.vertexScale={width:1,height:1},this.sampler=this.device.createSampler({addressModeU:"repeat",addressModeV:"repeat",magFilter:"linear",minFilter:"linear",mipmapFilter:"linear"})}lazyLoadSetup(){let n=this.inputs[1]instanceof GPUExternalTexture;if(this.pipeline&&this._builtForExternal===n)return void(this.bindGroup=this.defaultBindGroup());this._builtForExternal=n;let t=n?"textureSampleBaseClampToEdge(inputTexture, ourSampler, input.tex_coord)":"textureSample(inputTexture, ourSampler, input.tex_coord)";this.shader=this.device.createShaderModule({label:`${this.label}-shader`,code:`
                
                   ${this.defaultVertexShader()}
                   @group(0) @binding(0) var<storage, read_write> inputBuffer0: array<vec4f>;
                   @group(0) @binding(1) var inputTexture: ${n?"texture_external":"texture_2d<f32>"};
                   @group(0) @binding(2) var ourSampler: sampler;
                  
                   @fragment fn fragmentMain(input: VertexShaderOutput) -> @location(0) vec4f {
                      
                        let x = ${this.resolution.width}.0*(input.tex_coord.x);
                        let y = ${this.resolution.height}.0*(input.tex_coord.y);
                        
                        let y2 = u32(floor(y));
                        let x2 = u32(floor(x));
                        
                        let i = y2*${Math.floor(this.resolution.width)} +  x2;
      
                        let bicubic = ${t};
                        
                        return vec4f(bicubic.rgb + inputBuffer0[i].rgb, 1.0);
                    
                      }            
            `}),this.pipeline=this.device.createRenderPipeline(this.defaultPipelineConfig()),this.bindGroup=this.defaultBindGroup(),this.renderPassDescriptor=this.defaultRenderPassDescriptor()}defaultBindGroup(){let n=[];return this.inputs.forEach(function(t,s){t instanceof GPUExternalTexture?n.push({binding:s,resource:t}):t instanceof GPUTexture?n.push({binding:s,resource:t.createView()}):t instanceof GPUBuffer&&n.push({binding:s,resource:{buffer:t}})}),n.push({binding:this.inputs.length,resource:this.sampler}),this.device.createBindGroup({layout:this.pipeline.getBindGroupLayout(0),entries:n})}}a.default=b},8548:(k,a,h)=>{Object.defineProperty(a,"__esModule",{value:!0});let p=h(5023);function b(s){let f=s?"vec4<f16>":"vec4f",u=s?"vec4<f16>(0.0)":"vec4f(0.0)";return`${s?`enable f16;
`:""}
struct Params {
    width: u32,
    height: u32,
    in_vec4s: u32,
    out_vec4s: u32,
    apply_prelu: u32,
}

@group(0) @binding(0) var<storage, read>       input: array<${f}>;
@group(0) @binding(1) var<storage, read_write> output: array<${f}>;
@group(0) @binding(2) var<storage, read>       kernels: array<${s?"mat4x4<f16>":"mat4x4f"}>;
@group(0) @binding(3) var<storage, read>       bias: array<${f}>;
@group(0) @binding(4) var<storage, read>       prelu_alpha: array<${f}>;
@group(0) @binding(5) var<uniform>             params: Params;

fn act(v: ${f}, ov: u32) -> ${f} {
    var r = v + bias[ov];
    if (params.apply_prelu != 0u) {
        let s = prelu_alpha[ov];
        r = max(r, ${u}) + s * min(r, ${u});
    }
    return r;
}

@compute @workgroup_size(16, 16)
fn main(@builtin(global_invocation_id) gid: vec3<u32>) {
    let ox = gid.x;
    let oy = gid.y;
    if (ox >= params.width || oy >= params.height) {
        return;
    }
    let IO = params.in_vec4s * params.out_vec4s;

    for (var ob = 0u; ob < params.out_vec4s; ob = ob + 4u) {
        let h1 = (ob + 1u) < params.out_vec4s;
        let h2 = (ob + 2u) < params.out_vec4s;
        let h3 = (ob + 3u) < params.out_vec4s;
        let o0 = ob;
        let o1 = select(ob, ob + 1u, h1);   // clamp tail (no OOB weight read)
        let o2 = select(ob, ob + 2u, h2);
        let o3 = select(ob, ob + 3u, h3);

        var a0 = ${u};
        var a1 = ${u};
        var a2 = ${u};
        var a3 = ${u};

        for (var in_vec = 0u; in_vec < params.in_vec4s; in_vec = in_vec + 1u) {
            for (var ky = 0u; ky < 3u; ky = ky + 1u) {
                for (var kx = 0u; kx < 3u; kx = kx + 1u) {
                    let gx = i32(ox) + i32(kx) - 1;
                    let gy = i32(oy) + i32(ky) - 1;
                    var v = ${u};
                    if (gx >= 0 && gx < i32(params.width) &&
                        gy >= 0 && gy < i32(params.height)) {
                        v = input[(u32(gy) * params.width + u32(gx)) * params.in_vec4s + in_vec];
                    }
                    let base = (ky * 3u + kx) * IO + in_vec * params.out_vec4s;
                    a0 = a0 + kernels[base + o0] * v;   // v loaded once, reused \xD74
                    a1 = a1 + kernels[base + o1] * v;
                    a2 = a2 + kernels[base + o2] * v;
                    a3 = a3 + kernels[base + o3] * v;
                }
            }
        }

        let rowBase = (oy * params.width + ox) * params.out_vec4s;
        output[rowBase + o0] = act(a0, o0);
        if (h1) { output[rowBase + o1] = act(a1, o1); }
        if (h2) { output[rowBase + o2] = act(a2, o2); }
        if (h3) { output[rowBase + o3] = act(a3, o3); }
    }
}
`}function g(s){return s instanceof Float32Array?s:Array.isArray(s)&&s.length>0&&Array.isArray(s[0])?new Float32Array([].concat.apply([],s)):new Float32Array(s)}function n(s,f){return f?new Float16Array(s):s}class t extends p.default{constructor(f,u,o,e=!1){super([f],u,o),this.label="RealESRGANConv2DPReLU",this.num_work_groups=16,this.inputBuf=f,this.outBuf=u,this.inVec4s=o.in_vec4s,this.outVec4s=o.out_vec4s,this.applyPReLU=o.type==="conv_prelu";let i=n(g(o.matrices),e);this.kernelsBuf=this.device.createBuffer({label:`${o.name}/kernels`,size:i.byteLength,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST}),this.device.queue.writeBuffer(this.kernelsBuf,0,i);let r=n(g(o.bias),e);this.biasBuf=this.device.createBuffer({label:`${o.name}/bias`,size:r.byteLength,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST}),this.device.queue.writeBuffer(this.biasBuf,0,r);let d=n(this.applyPReLU?g(o.alpha):new Float32Array(4*this.outVec4s),e);this.alphaBuf=this.device.createBuffer({label:`${o.name}/alpha`,size:d.byteLength,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST}),this.device.queue.writeBuffer(this.alphaBuf,0,d);let l=new Uint32Array([this.resolution.width,this.resolution.height,this.inVec4s,this.outVec4s,this.applyPReLU?1:0]);this.paramsBuf=this.device.createBuffer({label:`${o.name}/params`,size:l.byteLength,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),this.device.queue.writeBuffer(this.paramsBuf,0,l),this.shader=this.device.createShaderModule({label:`${this.label}-shader`,code:b(e)}),this.pipeline=this.device.createComputePipeline({label:`${this.label}-pipeline`,layout:"auto",compute:{module:this.shader,entryPoint:"main"}}),this.bindGroup=this.device.createBindGroup({label:`${this.label}-bg`,layout:this.pipeline.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:this.inputBuf}},{binding:1,resource:{buffer:this.outBuf}},{binding:2,resource:{buffer:this.kernelsBuf}},{binding:3,resource:{buffer:this.biasBuf}},{binding:4,resource:{buffer:this.alphaBuf}},{binding:5,resource:{buffer:this.paramsBuf}}]})}}a.default=t},8704:(k,a)=>{Object.defineProperty(a,"__esModule",{value:!0}),a.parseAnime4KWeights=p,a.parseBinaryWeights=function(s){if(s.byteLength<4)throw new Error("parseBinaryWeights: file too short");let f=new DataView(s).getUint32(0,!0);if(f===h)return p(s);if(f===n)return t(s);if(f===b)return g(s);throw new Error(`parseBinaryWeights: unknown magic 0x${f.toString(16)} (expected A4K, X4V or UNT)`)},a.parseX4VWeights=g,a.isUNetWeights=function(s){return!!s&&s.format==="unet"},a.parseUNetWeights=t;let h=4928577;function p(s){let f=new DataView(s),u=f.getUint32(0,!0);if(u!==h)throw new Error(`parseAnime4KWeights: unknown magic 0x${u.toString(16)} (expected A4K\\0)`);let o=f.getUint32(4,!0);if(o!==1)throw new Error(`parseAnime4KWeights: unsupported version ${o}`);let e=f.getUint32(8,!0),i=new TextDecoder,r={},d=12;for(let l=0;l<e;l++){let x=f.getUint32(d,!0);d+=4;let _=i.decode(new Uint8Array(s,d,x));d+=x;let c=f.getUint32(d,!0);d+=4;let v=f.getUint32(d,!0);d+=4;let m=new Float32Array(s.slice(d,d+4*c));d+=4*c;let w=new Float32Array(s.slice(d,d+4*v));d+=4*v,r[_]={weights:m,bias:w}}return{name:"",layers:r}}let b=5649496;function g(s){let f=new DataView(s),u=0,o=f.getUint32(u,!0);if(u+=4,o!==b)throw new Error(`parseX4VWeights: unknown magic 0x${o.toString(16)} (expected X4V\\0)`);let e=f.getUint32(u,!0);if(u+=4,e!==1)throw new Error(`parseX4VWeights: unsupported version ${e}`);let i=f.getUint32(u,!0);u+=4,u+=4;let r=new TextDecoder,d=[];for(let l=0;l<i;l++){let x=f.getUint32(u,!0);u+=4;let _=r.decode(new Uint8Array(s,u,x));u+=x;let c=f.getUint32(u,!0);u+=4;let v=f.getUint32(u,!0);u+=4;let m=f.getUint32(u,!0);u+=4;let w=f.getUint32(u,!0);u+=4;let $=f.getUint32(u,!0);u+=4;let y=f.getUint32(u,!0);u+=4;let P=new Float32Array(s.slice(u,u+4*w));u+=4*w;let B=new Float32Array(s.slice(u,u+4*$));u+=4*$;let G=y>0?new Float32Array(s.slice(u,u+4*y)):void 0;u+=4*y,d.push({name:_,type:c===1?"conv_prelu":"conv",in_channels:v,out_channels:m,in_vec4s:Math.ceil(v/4),out_vec4s:Math.ceil(m/4),matrices:P,bias:B,alpha:G})}return{version:e,layers:d}}let n=5525077;function t(s){let f=new DataView(s),u=f.getUint32(0,!0);if(u!==n)throw new Error(`parseUNetWeights: unknown magic 0x${u.toString(16)} (expected UNT\\0)`);let o=f.getUint32(4,!0);if(o!==1)throw new Error(`parseUNetWeights: unsupported version ${o}`);let e=f.getUint32(8,!0),i=JSON.parse(new TextDecoder().decode(new Uint8Array(s,12,e))),r=new Float32Array(s,12+e);return{format:"unet",meta:i,tensor:d=>r.subarray(d.offset,d.offset+d.count)}}},9014:(k,a,h)=>{Object.defineProperty(a,"__esModule",{value:!0});let p=h(5023);class b extends p.default{constructor(n,t,s){super(n,t,s),this.label="Anime4KConv56x4";let f=s.weights,u=s.bias;this.createUniform("kernels","array<mat4x4f, 14>"),this.createUniform("bias","vec4f");let o="";for(let e=0;e<7;e++)o+=`
            let pixel_val${e} = inputBuffer${e}[buff_ind];
            result += kernels[${2*e}]*max(pixel_val${e}, vec4f(0.0));
            result += kernels[${2*e+1}]*max(-1.0*pixel_val${e}, vec4f(0.0));
            `;this.shader=this.createStandardShader(`
        
          @compute @workgroup_size(${this.num_work_groups}, ${this.num_work_groups}) fn main( @builtin(global_invocation_id) id: vec3<u32>) {
                if (id.x >= ${this.resolution.width}u || id.y >= ${this.resolution.height}u) { return; }
          
                let x = id.x;
                let y = id.y;
                
                let i = id.y*${this.resolution.width} + x;
                var result  = vec4f(0.0, 0.0, 0.0, 0.0);
                
                let coord = vec2<i32>( i32(x), i32(y));
               
                let buff_ind = coord.y*${this.resolution.width} + coord.x;
                ${o}
                      
                result += bias;
                
                outputBuffer[buff_ind] = result;
          }
        `),this.setUniform("kernels",new Float32Array(f)),this.setUniform("bias",new Float32Array(u)),this.defaultSetup()}defaultPipelineConfig(){return{label:`${this.label}-pipeline`,layout:"auto",compute:{module:this.shader,entryPoint:"main"}}}defaultBindGroup(){let n=[];return this.inputs.forEach(function(t,s){t instanceof GPUExternalTexture?n.push({binding:s,resource:t}):t instanceof GPUTexture?n.push({binding:s,resource:t.createView()}):t instanceof GPUBuffer&&n.push({binding:s,resource:{buffer:t}})}),this.uniforms.forEach((t,s)=>{n.push({binding:s+this.inputs.length,resource:{buffer:this.buffers[t.name]}})}),this.output instanceof GPUBuffer&&n.push({binding:this.inputs.length+this.uniforms.length,resource:{buffer:this.output}}),n.length===0?null:this.device.createBindGroup({layout:this.pipeline.getBindGroupLayout(0),entries:n})}}a.default=b},9098:(k,a,h)=>{Object.defineProperty(a,"__esModule",{value:!0});let p=h(8200);class b extends p.default{constructor(n,t,s=!1){super(n,t),this.label="UNetOutput",this.useF16=s}lazyLoadSetup(){let n=this.inputs[1]instanceof GPUExternalTexture;if(this.pipeline&&this._builtForExternal===n)return void(this.bindGroup=this.defaultBindGroup());this._builtForExternal=n;let t=this.resolution.width,s=this.resolution.height,f=n?"texture_external":"texture_2d<f32>",u=n?"textureLoad(inputTexture, c)":"textureLoad(inputTexture, c, 0)",o=this.useF16?"vec4<f16>":"vec4f",e=this.useF16?"vec4f":"";this.shader=this.device.createShaderModule({label:`${this.label}-shader`,code:`${this.useF16?`enable f16;
`:""}
              ${this.defaultVertexShader()}

              @group(0) @binding(0) var<storage, read> outBuf: array<${o}>;
              @group(0) @binding(1) var inputTexture: ${f};

              fn cr_weight(t: f32) -> f32 {           // Catmull-Rom, a = -0.5
                  let a = abs(t);
                  if (a <= 1.0) { return 1.5 * a * a * a - 2.5 * a * a + 1.0; }
                  if (a < 2.0)  { return -0.5 * a * a * a + 2.5 * a * a - 4.0 * a + 2.0; }
                  return 0.0;
              }

              fn src(x: i32, y: i32) -> vec3f {
                  let c = vec2<i32>(clamp(x, 0, ${t-1}), clamp(y, 0, ${s-1}));
                  return ${u}.rgb;
              }

              @fragment fn fragmentMain(@builtin(position) pos: vec4f) -> @location(0) vec4f {
                  let ox = u32(pos.x);
                  let oy = u32(pos.y);
                  let lx = ox / 2u;
                  let ly = oy / 2u;
                  let sub = (oy % 2u) * 2u + (ox % 2u);
                  let base = (ly * ${t}u + lx) * 3u;
                  let r = ${e}(outBuf[base + 0u])[sub];
                  let g = ${e}(outBuf[base + 1u])[sub];
                  let b = ${e}(outBuf[base + 2u])[sub];

                  // Catmull-Rom residual sampled at the output pixel centre (2x, half-pixel).
                  let px = (f32(ox) + 0.5) * 0.5 - 0.5;
                  let py = (f32(oy) + 0.5) * 0.5 - 0.5;
                  let bx = floor(px);
                  let by = floor(py);
                  let fx = px - bx;
                  let fy = py - by;
                  var acc = vec3f(0.0);
                  var wsum = 0.0;
                  for (var j = -1; j <= 2; j = j + 1) {
                      let wy = cr_weight(fy - f32(j));
                      for (var i = -1; i <= 2; i = i + 1) {
                          let w = cr_weight(fx - f32(i)) * wy;
                          acc = acc + src(i32(bx) + i, i32(by) + j) * w;
                          wsum = wsum + w;
                      }
                  }
                  return vec4f(vec3f(r, g, b) + acc / wsum, 1.0);
              }
            `}),this.pipeline=this.device.createRenderPipeline(this.defaultPipelineConfig()),this.bindGroup=this.defaultBindGroup(),this.renderPassDescriptor=this.defaultRenderPassDescriptor()}defaultBindGroup(){let n=[];return this.inputs.forEach((t,s)=>{t instanceof GPUExternalTexture?n.push({binding:s,resource:t}):t instanceof GPUTexture?n.push({binding:s,resource:t.createView()}):t instanceof GPUBuffer&&n.push({binding:s,resource:{buffer:t}})}),this.device.createBindGroup({label:`${this.label}-bg`,layout:this.pipeline.getBindGroupLayout(0),entries:n})}}a.default=b},9297:(k,a)=>{Object.defineProperty(a,"__esModule",{value:!0}),a.default=class{constructor(h,p,b){this.context=globalThis.context,this.device=this.context.device,this.resolution=this.context.processResolution,this.inputs=h,this.output=p,this.uniforms=[],this.buffers={},this.weights=b}createUniform(h,p){this.uniforms.push({name:h,type:p})}setUniform(h,p){let b=this.device.createBuffer({label:`layer-${this.label}-buffer-${h}`,size:p.byteLength,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST});this.device.queue.writeBuffer(b,0,p),this.buffers[h]=b}defaultBindGroup(){let h=[];return this.inputs.forEach(function(p,b){p instanceof GPUExternalTexture?h.push({binding:b,resource:p}):p instanceof GPUTexture?h.push({binding:b,resource:p.createView()}):p instanceof GPUBuffer&&h.push({binding:b,resource:{buffer:p}})}),this.uniforms.forEach((p,b)=>{h.push({binding:b+this.inputs.length,resource:{buffer:this.buffers[p.name]}})}),this.output instanceof GPUBuffer&&h.push({binding:this.inputs.length+this.uniforms.length,resource:{buffer:this.output}}),h.length===0?null:this.device.createBindGroup({layout:this.pipeline.getBindGroupLayout(0),entries:h})}hasExternalTexture(){for(let h of this.inputs)if(h instanceof GPUExternalTexture)return!0;return!1}lazyLoadSetup(){}run(){}}},9403:(k,a,h)=>{Object.defineProperty(a,"__esModule",{value:!0});let p=h(5023);class b extends p.default{constructor(n,t,s,f){super(n,t,s),this.label="Anime4KConv392x4";let u=s.weights;this.createUniform("kernels","array<mat4x4f, 98>");let o="";for(let e=0;e<7;e++)f==0?o+=`
                let pixel_val${e} = inputBuffer${e}[buff_ind];
                result += kernels[${14*e}]*max(pixel_val${e}, vec4f(0.0));
                result += kernels[${14*e+7}]*max(-1.0*pixel_val${e}, vec4f(0.0));
            `:f==1?o+=`
                let pixel_val${e} = inputBuffer${e}[buff_ind];
                result += kernels[${14*e+1}]*max(pixel_val${e}, vec4f(0.0));
                result += kernels[${14*e+8}]*max(-1.0*pixel_val${e}, vec4f(0.0));`:f==2?o+=`
                let pixel_val${e} = inputBuffer${e}[buff_ind];
                result += kernels[${14*e+2}]*max(pixel_val${e}, vec4f(0.0));
                result += kernels[${14*e+9}]*max(-1.0*pixel_val${e}, vec4f(0.0));`:f==3?o+=`
                let pixel_val${e} = inputBuffer${e}[buff_ind];
                result += kernels[${14*e+3}]*max(pixel_val${e}, vec4f(0.0));
                result += kernels[${14*e+10}]*max(-1.0*pixel_val${e}, vec4f(0.0));`:f==4?o+=`
                let pixel_val${e} = inputBuffer${e}[buff_ind];
                result += kernels[${14*e+4}]*max(pixel_val${e}, vec4f(0.0));
                result += kernels[${14*e+11}]*max(-1.0*pixel_val${e}, vec4f(0.0));`:f==5?o+=`
                let pixel_val${e} = inputBuffer${e}[buff_ind];
                result += kernels[${14*e+5}]*max(pixel_val${e}, vec4f(0.0));
                result += kernels[${14*e+12}]*max(-1.0*pixel_val${e}, vec4f(0.0));`:f==6&&(o+=`
                let pixel_val${e} = inputBuffer${e}[buff_ind];
                result += kernels[${14*e+6}]*max(pixel_val${e}, vec4f(0.0));
                result += kernels[${14*e+13}]*max(-1.0*pixel_val${e}, vec4f(0.0));`);this.shader=this.createStandardShader(`
        
          @compute @workgroup_size(${this.num_work_groups}, ${this.num_work_groups}) fn main( @builtin(global_invocation_id) id: vec3<u32>) {
                if (id.x >= ${this.resolution.width}u || id.y >= ${this.resolution.height}u) { return; }
          
                let x = id.x;
                let y = id.y;
                
                let i = id.y*${this.resolution.width} + x;
                var result  = vec4f(0.0, 0.0, 0.0, 0.0);
                
                let coord = vec2<i32>( i32(x), i32(y));
               
                let buff_ind = coord.y*${this.resolution.width} + coord.x;
                ${o}
                
                outputBuffer[i] = result;
          }
        `),this.setUniform("kernels",new Float32Array(u)),this.defaultSetup()}defaultPipelineConfig(){return{label:`${this.label}-pipeline`,layout:"auto",compute:{module:this.shader,entryPoint:"main"}}}defaultBindGroup(){let n=[];return this.inputs.forEach(function(t,s){t instanceof GPUExternalTexture?n.push({binding:s,resource:t}):t instanceof GPUTexture?n.push({binding:s,resource:t.createView()}):t instanceof GPUBuffer&&n.push({binding:s,resource:{buffer:t}})}),this.uniforms.forEach((t,s)=>{n.push({binding:s+this.inputs.length,resource:{buffer:this.buffers[t.name]}})}),this.output instanceof GPUBuffer&&n.push({binding:this.inputs.length+this.uniforms.length,resource:{buffer:this.output}}),n.length===0?null:this.device.createBindGroup({layout:this.pipeline.getBindGroupLayout(0),entries:n})}}a.default=b},9540:function(k,a,h){var p=this&&this.__awaiter||function(e,i,r,d){return new(r||(r=Promise))(function(l,x){function _(m){try{v(d.next(m))}catch(w){x(w)}}function c(m){try{v(d.throw(m))}catch(w){x(w)}}function v(m){var w;m.done?l(m.value):(w=m.value,w instanceof r?w:new r(function($){$(w)})).then(_,c)}v((d=d.apply(e,i||[])).next())})};Object.defineProperty(a,"__esModule",{value:!0});let b=h(2058),g=h(7518),n=h(3386),t=h(6116),s=h(8704),f=h(3168),u=h(9646);class o{constructor(i){var r;this.initialized=!1,this.alphaCache=new WeakMap;let d=(0,n.networkArchitecture)(i.network_name);this.params=i,this.canvas=(r=i.canvas)!==null&&r!==void 0?r:new OffscreenCanvas(1,1),this.scale=n.NetworkScales[d],this.debug=i.debug,this.tier=(0,t.getGPUTier)(i.tier),i.resolution&&this.setup(this.networkInputResolution(i.resolution.width,i.resolution.height))}get resolution(){return this.canvasResolution}networkInputResolution(i,r){let d=this.params.inputScale&&this.params.inputScale>0?this.params.inputScale:1;return{width:Math.max(1,Math.round(i/d)),height:Math.max(1,Math.round(r/d))}}setup(i){this.context&&this.context.cleanup(),this.canvasResolution=i,this.planTiles(i.width,i.height),this.initialize()}initialize(){var i;if(!this.processResolution||!this.canvasResolution)throw new Error("Cannot initialize without resolution");let r=(i=this.params.outputResolution)!==null&&i!==void 0?i:{width:this.canvasResolution.width*this.scale,height:this.canvasResolution.height*this.scale};this.canvas.width=r.width,this.canvas.height=r.height,this.context=new b.default(this.params.gpu,this.processResolution,this.canvasResolution,this.canvas,this.scale,this.debug,r,this.params.precision,this.params.outputFormat),globalThis.context=this.context;let d=(0,n.networkArchitecture)(this.params.network_name);if(this.network=new n.NetworkList[d](this.params.weights),this.renderer=new g.default(this.network,this.nominalTileResolution,n.NetworkTilePadding[d]),this.network instanceof f.default&&this.thumbs){let l=this.params.weights,x=this.alphaCache.get(l);x?this.network.applyAlpha(x):this.pendingCalibration=this.network.calibrate(this.thumbs).then(_=>{this.alphaCache.set(l,_)})}this.initialized=!0}switchNetwork(i,r){let d=(0,n.networkArchitecture)(i);this.params=Object.assign(Object.assign({},this.params),{network_name:i,weights:r}),this.scale=n.NetworkScales[d],this.canvasResolution&&this.setup(this.canvasResolution)}planTiles(i,r){var d;let l=(0,n.networkArchitecture)(this.params.network_name),x=n.NetworkTilePadding[l],_=(d=n.NetworkTileAlign[l])!==null&&d!==void 0?d:1,c=n.NetworkMaxBufferBytesPerPixel[l],v=this.params.gpu.limits.maxStorageBufferBindingSize,m=o.computeMaxTilePixels(l,this.tier,v);for(let w=0;;w++){let $=o.computeOptimalGrid(i,r,m),y=$.width<i||$.height<r;y&&_>1&&($={width:Math.ceil($.width/_)*_,height:Math.ceil($.height/_)*_});let P=y?{width:$.width+2*x,height:$.height+2*x}:$;if(!c||P.width*P.height*c<=v||w>=12)return this.nominalTileResolution=$,void(this.processResolution=P);m=Math.floor(.85*m)}}calibrate(i){return p(this,void 0,void 0,function*(){this.thumbs=yield(0,u.computeThumbnails)(this.params.gpu,i),this.alphaCache=new WeakMap,this.pendingCalibration=void 0;let r=this.params.weights;if(!(0,s.isUNetWeights)(r))return null;let d=this.network instanceof f.default?yield this.network.calibrate(this.thumbs):yield(0,u.runGate)(this.params.gpu,r,this.thumbs);return this.alphaCache.set(r,d),d})}get calibrationThumbnails(){return this.thumbs}setInputScale(i){this.params=Object.assign(Object.assign({},this.params),{inputScale:i}),this.initialized=!1}setOutputResolution(i){this.params=Object.assign(Object.assign({},this.params),{outputResolution:i}),this.canvasResolution&&this.setup(this.canvasResolution)}static initWebGPU(){return p(this,void 0,void 0,function*(){if(!navigator.gpu)return!1;let i=yield navigator.gpu.requestAdapter();if(!i)return!1;let r=i.features.has("shader-f16")?["shader-f16"]:[];return(yield i.requestDevice({requiredFeatures:r}))||!1})}static computeMaxTilePixels(i,r=1,d=134217728){let l=n.NetworkBufferCounts[i],x=n.NetworkBytesPerPixel[i],_=1e8;_=r==3?1e9:r==2?25e7:r==1?1e8:5e7;let c=Math.floor(_/(l*x)),v=n.NetworkMaxBufferBytesPerPixel[i];return v&&(c=Math.min(c,Math.floor(d/v))),c}static computeOptimalGrid(i,r,d){if(i*r<=d)return{width:i,height:r};let l=i,x=r;for(let _=1;_<=i;_++){let c=Math.ceil(i/_),v=Math.floor(d/c);if(v<=0)break;let m=Math.ceil(r/v);if(c*Math.ceil(r/m)<=d&&_*m<l*x&&(l=_,x=m),m===1)break}return{width:Math.ceil(i/l),height:Math.ceil(r/x)}}render(i,r){return p(this,void 0,void 0,function*(){var d,l;let{output:x,onTileProgress:_}=typeof r=="function"?{output:void 0,onTileProgress:r}:r??{};if(!x&&!this.params.canvas)throw new Error("render() needs an output texture when WebSR has no canvas");if(!i)throw new Error("render() requires a source parameter");let c=this.networkInputResolution((0,t.getSourceWidth)(i),(0,t.getSourceHeight)(i));this.initialized&&this.canvasResolution&&c.width===this.canvasResolution.width&&c.height===this.canvasResolution.height||(this.initialized&&console.log(`Resolution changed from ${(d=this.canvasResolution)===null||d===void 0?void 0:d.width}x${(l=this.canvasResolution)===null||l===void 0?void 0:l.height} to ${c.width}x${c.height}`),this.setup(c)),this.pendingCalibration&&(yield this.pendingCalibration,this.pendingCalibration=void 0),yield this.renderer.render(i,_,x)})}destroy(){return p(this,void 0,void 0,function*(){this.context&&this.context.destroy()})}}o.parseBinaryWeights=s.parseBinaryWeights,o.parseAnime4KWeights=s.parseAnime4KWeights,o.parseX4VWeights=s.parseX4VWeights,o.parseUNetWeights=s.parseUNetWeights,a.default=o},9646:function(k,a,h){var p=this&&this.__awaiter||function(u,o,e,i){return new(e||(e=Promise))(function(r,d){function l(c){try{_(i.next(c))}catch(v){d(v)}}function x(c){try{_(i.throw(c))}catch(v){d(v)}}function _(c){var v;c.done?r(c.value):(v=c.value,v instanceof e?v:new e(function(m){m(v)})).then(l,x)}_((i=i.apply(u,o||[])).next())})};Object.defineProperty(a,"__esModule",{value:!0}),a.MAX_THUMBNAILS=a.THUMB=void 0,a.thumbShader=n,a.computeThumbnails=function(u,o){return p(this,void 0,void 0,function*(){if(o.length===0)throw new Error("calibrate: no frames");o.length>a.MAX_THUMBNAILS&&(o=o.slice(0,a.MAX_THUMBNAILS));let e=o.length,i=u.createBuffer({label:"unet-thumbs",size:e*g*4,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_SRC}),r={},d=c=>{var v,m;return(v=r[m=String(c)])!==null&&v!==void 0?v:r[m]=u.createComputePipeline({label:"unet-thumb-"+(c?"ext":"tex"),layout:"auto",compute:{module:u.createShaderModule({code:n(c)}),entryPoint:"main"}})},l=[],x=[];for(let c=0;c<e;c++){let v=o[c],[m,w]=t(v),$=typeof VideoFrame<"u"&&v instanceof VideoFrame,y=$&&!(0,b.externalTexturesSupported)(u,v)?yield createImageBitmap(v):null,P;if(y&&($=!1),$)P=u.importExternalTexture({source:v});else{let F=u.createTexture({size:[m,w],format:"rgba8unorm",usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.COPY_DST|GPUTextureUsage.RENDER_ATTACHMENT});u.queue.copyExternalImageToTexture({source:y??v},{texture:F},[m,w]),y?.close(),x.push(F),P=F.createView()}let B=u.createBuffer({size:16,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST});u.queue.writeBuffer(B,0,new Uint32Array([m,w,c,0])),l.push(B);let G=d($),E=u.createCommandEncoder({label:"unet-thumb"}),T=E.beginComputePass();T.setPipeline(G),T.setBindGroup(0,u.createBindGroup({layout:G.getBindGroupLayout(0),entries:[{binding:0,resource:P},{binding:1,resource:{buffer:B}},{binding:2,resource:{buffer:i}}]})),T.dispatchWorkgroups(a.THUMB/8,a.THUMB/8),T.end(),u.queue.submit([E.finish()])}let _=yield s(u,i,e*g*4);return i.destroy(),l.forEach(c=>c.destroy()),x.forEach(c=>c.destroy()),_})},a.runGate=function(u,o,e){return p(this,void 0,void 0,function*(){let i=o.meta.gate,r=o.meta.banks,d=e.length/g;if(r>8)throw new Error("runGate: more than 8 banks is not supported");let l=["conv1_w","conv1_b","conv2_w","conv2_b","fc_w","fc_b"],x={},_=0;for(let M of l)x[M]=_,_+=i[M].count;let c=new Float32Array(_);for(let M of l)c.set(o.tensor(i[M]),x[M]);let v=GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST,m=(M,R)=>u.createBuffer({size:M,usage:R}),w=m(c.byteLength,v),$=m(e.byteLength,v),y=m(d*i.feat*256*4,GPUBufferUsage.STORAGE),P=m(d*r*4,GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_SRC),B=m(16,GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST);u.queue.writeBuffer(w,0,c),u.queue.writeBuffer($,0,e),u.queue.writeBuffer(B,0,new Uint32Array([d,0,0,0]));let G=u.createComputePipeline({label:"unet-gate",layout:"auto",compute:{module:u.createShaderModule({code:f(o,x)}),entryPoint:"main"}}),E=u.createCommandEncoder({label:"unet-gate"}),T=E.beginComputePass();T.setPipeline(G),T.setBindGroup(0,u.createBindGroup({layout:G.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:$}},{binding:1,resource:{buffer:w}},{binding:2,resource:{buffer:y}},{binding:3,resource:{buffer:P}},{binding:4,resource:{buffer:B}}]})),T.dispatchWorkgroups(Math.ceil(d/64)),T.end(),u.queue.submit([E.finish()]);let F=yield s(u,P,d*r*4);[w,$,y,P,B].forEach(M=>M.destroy());let L=new Float32Array(r);for(let M=0;M<d;M++)for(let R=0;R<r;R++)L[R]+=F[M*r+R]/d;return L})},a.foldShader=function(u){return`${u?`enable f16;
`:""}
struct P { len: u32, banks: u32, _a: u32, _b: u32 }
@group(0) @binding(0) var<storage, read> banks: array<vec4f>;
@group(0) @binding(1) var<storage, read_write> out: array<${u?"vec4<f16>":"vec4f"}>;
@group(0) @binding(2) var<uniform> p: P;
@group(0) @binding(3) var<uniform> alpha: array<vec4f, 2>;

@compute @workgroup_size(64)
fn main(@builtin(global_invocation_id) gid: vec3<u32>) {
    let i = gid.x;
    if (i >= p.len) { return; }
    var acc = vec4f(0.0);
    for (var b = 0u; b < p.banks; b = b + 1u) {
        acc = acc + alpha[b / 4u][b % 4u] * banks[b * p.len + i];
    }
    out[i] = ${u?"vec4<f16>(acc)":"acc"};
}`};let b=h(6116);a.THUMB=32;let g=3*a.THUMB*a.THUMB;function n(u){let o=u?"textureLoad(frame, vec2<u32>(x, y))":"textureLoad(frame, vec2<u32>(x, y), 0)";return`
struct P { w: u32, h: u32, slot: u32, _pad: u32 }
@group(0) @binding(0) var frame: ${u?"texture_external":"texture_2d<f32>"};
@group(0) @binding(1) var<uniform> p: P;
@group(0) @binding(2) var<storage, read_write> thumbs: array<f32>;

@compute @workgroup_size(8, 8)
fn main(@builtin(global_invocation_id) gid: vec3<u32>) {
    let j = gid.x;   // column bin
    let i = gid.y;   // row bin
    if (i >= ${a.THUMB}u || j >= ${a.THUMB}u) { return; }
    let y0 = (i * p.h) / ${a.THUMB}u;
    let y1 = ((i + 1u) * p.h + ${a.THUMB-1}u) / ${a.THUMB}u;
    let x0 = (j * p.w) / ${a.THUMB}u;
    let x1 = ((j + 1u) * p.w + ${a.THUMB-1}u) / ${a.THUMB}u;
    var acc = vec3f(0.0);
    for (var y = y0; y < y1; y = y + 1u) {
        for (var x = x0; x < x1; x = x + 1u) {
            acc = acc + ${o}.rgb;
        }
    }
    let m = acc / f32((y1 - y0) * (x1 - x0));
    let base = p.slot * ${g}u + i * ${a.THUMB}u + j;      // CHW
    thumbs[base] = m.r;
    thumbs[base + ${a.THUMB*a.THUMB}u] = m.g;
    thumbs[base + ${2*a.THUMB*a.THUMB}u] = m.b;
}`}function t(u){return typeof VideoFrame<"u"&&u instanceof VideoFrame?[u.displayWidth,u.displayHeight]:[u.width,u.height]}function s(u,o,e){return p(this,void 0,void 0,function*(){let i=u.createBuffer({size:e,usage:GPUBufferUsage.MAP_READ|GPUBufferUsage.COPY_DST}),r=u.createCommandEncoder();r.copyBufferToBuffer(o,0,i,0,e),u.queue.submit([r.finish()]),yield i.mapAsync(GPUMapMode.READ);let d=new Float32Array(i.getMappedRange().slice(0));return i.unmap(),i.destroy(),d})}function f(u,o){let e=u.meta.gate,i=e.feat,r=u.meta.banks,d=l=>`select(${e.slope} * ${l}, ${l}, ${l} > 0.0)`;return`
@group(0) @binding(0) var<storage, read> thumbs: array<f32>;
@group(0) @binding(1) var<storage, read> gw: array<f32>;
@group(0) @binding(2) var<storage, read_write> scratch: array<f32>;     // conv1 out, ${i}x16x16 per thumbnail
@group(0) @binding(3) var<storage, read_write> alphas: array<f32>;
@group(0) @binding(4) var<uniform> num: vec4<u32>;

@compute @workgroup_size(64)
fn main(@builtin(global_invocation_id) gid: vec3<u32>) {
    let n = gid.x;
    if (n >= num.x) { return; }
    let t0 = n * ${g}u;
    let s0 = n * ${256*i}u;
    // conv1: 3 -> F, 3x3 stride 2 pad 1, 32x32 -> 16x16, LeakyReLU
    for (var oc = 0u; oc < ${i}u; oc = oc + 1u) {
        for (var y = 0u; y < 16u; y = y + 1u) {
            for (var x = 0u; x < 16u; x = x + 1u) {
                var v = gw[${o.conv1_b}u + oc];
                for (var ic = 0u; ic < 3u; ic = ic + 1u) {
                    for (var ky = 0u; ky < 3u; ky = ky + 1u) {
                        let iy = i32(y * 2u + ky) - 1;
                        if (iy < 0 || iy >= 32) { continue; }
                        for (var kx = 0u; kx < 3u; kx = kx + 1u) {
                            let ix = i32(x * 2u + kx) - 1;
                            if (ix < 0 || ix >= 32) { continue; }
                            v = v + gw[${o.conv1_w}u + ((oc * 3u + ic) * 3u + ky) * 3u + kx]
                                  * thumbs[t0 + (ic * 32u + u32(iy)) * 32u + u32(ix)];
                        }
                    }
                }
                scratch[s0 + (oc * 16u + y) * 16u + x] = ${d("v")};
            }
        }
    }
    // conv2: F -> F, stride 2, 16x16 -> 8x8, LeakyReLU, then the global mean
    var h: array<f32, ${i}>;
    for (var oc = 0u; oc < ${i}u; oc = oc + 1u) {
        var s = 0.0;
        for (var y = 0u; y < 8u; y = y + 1u) {
            for (var x = 0u; x < 8u; x = x + 1u) {
                var v = gw[${o.conv2_b}u + oc];
                for (var ic = 0u; ic < ${i}u; ic = ic + 1u) {
                    for (var ky = 0u; ky < 3u; ky = ky + 1u) {
                        let iy = i32(y * 2u + ky) - 1;
                        if (iy < 0 || iy >= 16) { continue; }
                        for (var kx = 0u; kx < 3u; kx = kx + 1u) {
                            let ix = i32(x * 2u + kx) - 1;
                            if (ix < 0 || ix >= 16) { continue; }
                            v = v + gw[${o.conv2_w}u + ((oc * ${i}u + ic) * 3u + ky) * 3u + kx]
                                  * scratch[s0 + (ic * 16u + u32(iy)) * 16u + u32(ix)];
                        }
                    }
                }
                s = s + ${d("v")};
            }
        }
        h[oc] = s / 64.0;
    }
    // linear + softmax(z / T)
    var z: array<f32, ${r}>;
    var zmax = -1e30;
    for (var b = 0u; b < ${r}u; b = b + 1u) {
        var v = gw[${o.fc_b}u + b];
        for (var k = 0u; k < ${i}u; k = k + 1u) { v = v + gw[${o.fc_w}u + b * ${i}u + k] * h[k]; }
        z[b] = v / ${e.temperature.toFixed(6)};
        zmax = max(zmax, z[b]);
    }
    var den = 0.0;
    for (var b = 0u; b < ${r}u; b = b + 1u) { z[b] = exp(z[b] - zmax); den = den + z[b]; }
    for (var b = 0u; b < ${r}u; b = b + 1u) { alphas[n * ${r}u + b] = z[b] / den; }
}`}a.MAX_THUMBNAILS=64},9968:(k,a)=>{function h(p){return`
        struct Params { scale: f32, srcLen: i32, axis: u32, _pad: u32 };

        @group(0) @binding(0) var src: ${p?"texture_external":"texture_2d<f32>"};
        @group(0) @binding(1) var<uniform> p: Params;

        @vertex
        fn vertexMain(@builtin(vertex_index) i: u32) -> @builtin(position) vec4f {
            // Fullscreen triangle.
            let xy = vec2f(f32((i << 1u) & 2u), f32(i & 2u));
            return vec4f(xy * 2.0 - 1.0, 0.0, 1.0);
        }

        fn catmullRom(x: f32) -> f32 {
            let t = abs(x);
            if (t >= 2.0) { return 0.0; }
            let t2 = t * t;
            let t3 = t2 * t;
            if (t <= 1.0) { return 1.5 * t3 - 2.5 * t2 + 1.0; }
            return -0.5 * t3 + 2.5 * t2 - 4.0 * t + 2.0;
        }

        fn load(c: vec2i) -> vec3f {
            return textureLoad(src, c${p?"":", 0"}).rgb;
        }

        @fragment
        fn fragmentMain(@builtin(position) pos: vec4f) -> @location(0) vec4f {
            let o = vec2i(floor(pos.xy));
            let stretch = max(p.scale, 1.0);
            let along = select(o.x, o.y, p.axis == 1u);
            let center = (f32(along) + 0.5) * p.scale;
            let lo = i32(floor(center - 2.0 * stretch));
            let hi = i32(ceil(center + 2.0 * stretch));

            var acc = vec3f(0.0);
            var wsum = 0.0;
            for (var i = lo; i <= hi; i = i + 1) {
                let w = catmullRom((f32(i) + 0.5 - center) / stretch);
                if (w == 0.0) { continue; }
                let c = clamp(i, 0, p.srcLen - 1);
                acc += load(select(vec2i(c, o.y), vec2i(o.x, c), p.axis == 1u)) * w;
                wsum += w;
            }
            return vec4f(acc / wsum, 1.0);
        }
    `}Object.defineProperty(a,"__esModule",{value:!0}),a.default=class{constructor(){this.pipelines={},this.context=globalThis.context,this.device=this.context.device,this.params=[0,1].map(()=>this.device.createBuffer({size:16,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}))}pipeline(p,b){let g=`${p}-${b}`;if(!this.pipelines[g]){let n=this.device.createShaderModule({label:"input-resample",code:h(p)});this.pipelines[g]=this.device.createRenderPipeline({label:`input-resample-${g}`,layout:"auto",vertex:{module:n,entryPoint:"vertexMain"},fragment:{module:n,entryPoint:"fragmentMain",targets:[{format:b}]},primitive:{topology:"triangle-list"}})}return this.pipelines[g]}run(p,b,g,n,t){let s=this.context,f=this.device,u,o=!(p instanceof ImageBitmap);o?u=f.importExternalTexture({source:p}):(u=s.texture(`resample_src_${b}x${g}`,{width:b,height:g,format:s.inputFormat}),f.queue.copyExternalImageToTexture({source:p},{texture:u},[b,g]));let e=s.texture(`resample_tmp_${n}x${g}`,{width:n,height:g,format:"rgba16float"}),i=s.texture(`resample_out_${n}x${t}`,{width:n,height:t,format:s.inputFormat}),r=[[u,e,o,b,b/n,"rgba16float"],[e,i,!1,g,g/t,s.inputFormat]],d=f.createCommandEncoder({label:"input-resample"});return r.forEach(([l,x,_,c,v,m],w)=>{let $=new ArrayBuffer(16);new Float32Array($,0,1)[0]=v,new Int32Array($,4,1)[0]=c,new Uint32Array($,8,1)[0]=w,f.queue.writeBuffer(this.params[w],0,$);let y=this.pipeline(_,m),P=f.createBindGroup({layout:y.getBindGroupLayout(0),entries:[{binding:0,resource:_?l:l.createView()},{binding:1,resource:{buffer:this.params[w]}}]}),B=d.beginRenderPass({colorAttachments:[{view:x.createView(),loadOp:"clear",storeOp:"store",clearValue:[0,0,0,1]}]});B.setPipeline(y),B.setBindGroup(0,P),B.draw(3),B.end()}),f.queue.submit([d.finish()]),i}}}},U={},O=(function k(a){var h=U[a];if(h!==void 0)return h.exports;var p=U[a]={exports:{}};return S[a].call(p.exports,p,p.exports,k),p.exports})(9540);return O.default})())});var X=Y(z());var export_default=X.default;export{export_default as default};
