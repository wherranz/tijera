var N=Object.create;var $=Object.defineProperty;var V=Object.getOwnPropertyDescriptor;var Y=Object.getOwnPropertyNames;var H=Object.getPrototypeOf,z=Object.prototype.hasOwnProperty;var j=(F,b)=>()=>{try{return b||F((b={exports:{}}).exports,b),b.exports}catch(U){throw b=0,U}};var K=(F,b,U,B)=>{if(b&&typeof b=="object"||typeof b=="function")for(let v of Y(b))!z.call(F,v)&&v!==U&&$(F,v,{get:()=>b[v],enumerable:!(B=V(b,v))||B.enumerable});return F};var q=(F,b,U)=>(U=F!=null?N(H(F)):{},K(b||!F||!F.__esModule?$(U,"default",{value:F,enumerable:!0}):U,F));var G=j((O,W)=>{(function(F,b){typeof O=="object"&&typeof W=="object"?W.exports=b():typeof define=="function"&&define.amd?define([],b):typeof O=="object"?O.WebSRWebGL=b():F.WebSRWebGL=b()})(O,()=>(()=>{"use strict";var F={311(v,f){f.default=class{get resolution(){return this.processResolution}constructor(c,u,i,h,t,e,r){this.gl=c,this.canvas=h,this.processResolution=u,this.canvasResolution=i,this.activeTileResolution=u,this.scale=t,this.textures={},this.framebuffers={},this.debug=e,this.outputResolution=r??{width:i.width*t,height:i.height*t},h.width=this.outputResolution.width,h.height=this.outputResolution.height}texture(c,u){if(!this.textures[c]){let i=this.gl,h=(u=u||{}).width||this.processResolution.width,t=u.height||this.processResolution.height,e=u.format!==void 0?u.format:i.RGBA32F,r=u.filter!==void 0?u.filter:i.NEAREST,n=i.createTexture();if(!n)throw new Error(`Failed to create texture: ${c}`);if(i.bindTexture(i.TEXTURE_2D,n),e===i.RGBA32F)i.texImage2D(i.TEXTURE_2D,0,i.RGBA32F,h,t,0,i.RGBA,i.FLOAT,null);else if(e===i.R32F)i.texImage2D(i.TEXTURE_2D,0,i.R32F,h,t,0,i.RED,i.FLOAT,null);else{if(e!==i.RGBA)throw new Error(`Unsupported texture format: ${e}`);i.texImage2D(i.TEXTURE_2D,0,i.RGBA,h,t,0,i.RGBA,i.UNSIGNED_BYTE,null)}i.texParameteri(i.TEXTURE_2D,i.TEXTURE_WRAP_S,i.CLAMP_TO_EDGE),i.texParameteri(i.TEXTURE_2D,i.TEXTURE_WRAP_T,i.CLAMP_TO_EDGE),i.texParameteri(i.TEXTURE_2D,i.TEXTURE_MIN_FILTER,r),i.texParameteri(i.TEXTURE_2D,i.TEXTURE_MAG_FILTER,r),this.textures[c]=n}return this.textures[c]}createTextureFromImage(c,u){let i=this.gl,h=this.textures[c];if(!h){if(h=i.createTexture(),!h)throw new Error(`Failed to create texture from image: ${c}`);this.textures[c]=h}return i.bindTexture(i.TEXTURE_2D,h),i.texImage2D(i.TEXTURE_2D,0,i.RGBA,i.RGBA,i.UNSIGNED_BYTE,u),i.texParameteri(i.TEXTURE_2D,i.TEXTURE_WRAP_S,i.CLAMP_TO_EDGE),i.texParameteri(i.TEXTURE_2D,i.TEXTURE_WRAP_T,i.CLAMP_TO_EDGE),i.texParameteri(i.TEXTURE_2D,i.TEXTURE_MIN_FILTER,i.LINEAR),i.texParameteri(i.TEXTURE_2D,i.TEXTURE_MAG_FILTER,i.LINEAR),h}createTextureFromSource(c,u,i,h){let t=this.gl,e=this.textures[c];if(!e){if(e=t.createTexture(),!e)throw new Error(`Failed to create texture from source: ${c}`);this.textures[c]=e}return t.bindTexture(t.TEXTURE_2D,e),t.texImage2D(t.TEXTURE_2D,0,t.RGBA,t.RGBA,t.UNSIGNED_BYTE,u),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_WRAP_S,t.CLAMP_TO_EDGE),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_WRAP_T,t.CLAMP_TO_EDGE),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MIN_FILTER,t.NEAREST),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MAG_FILTER,t.NEAREST),e}framebuffer(c,u){if(!this.framebuffers[c]){let i=this.gl,h=i.createFramebuffer();if(!h)throw new Error(`Failed to create framebuffer: ${c}`);i.bindFramebuffer(i.FRAMEBUFFER,h);for(let e=0;e<u.length;e++){let r=this.textures[u[e]];if(!r)throw new Error(`Texture not found: ${u[e]}`);i.framebufferTexture2D(i.FRAMEBUFFER,i.COLOR_ATTACHMENT0+e,i.TEXTURE_2D,r,0)}let t=i.checkFramebufferStatus(i.FRAMEBUFFER);if(t!==i.FRAMEBUFFER_COMPLETE)throw new Error(`Framebuffer incomplete: ${c}, status: ${t}`);this.framebuffers[c]=h}return this.framebuffers[c]}cleanup(){let c=this.gl;for(let u in this.textures)c.deleteTexture(this.textures[u]);this.textures={};for(let u in this.framebuffers)c.deleteFramebuffer(this.framebuffers[u]);this.framebuffers={}}async readTexture(c){let u=this.gl,i=this.textures[c];if(!i)throw new Error(`Texture not found: ${c}`);let h=u.createFramebuffer();u.bindFramebuffer(u.FRAMEBUFFER,h),u.framebufferTexture2D(u.FRAMEBUFFER,u.COLOR_ATTACHMENT0,u.TEXTURE_2D,i,0);let t=this.processResolution.width,e=this.processResolution.height;(c.includes("pixel_shuffle")||c.includes("output"))&&(t=2*this.processResolution.width,e=2*this.processResolution.height);let r=new Float32Array(t*e*4);return u.readPixels(0,0,t,e,u.RGBA,u.FLOAT,r),u.deleteFramebuffer(h),r}}},51(v,f,c){let u=c(12);class i extends u.default{constructor(t,e,r){super(t,e,r),this.label="Concat2"}vertexShader(){return`#version 300 es
        in vec2 a_position;
        in vec2 a_texCoord;
        out vec2 v_texCoord;

        void main() {
            gl_Position = vec4(a_position, 0.0, 1.0);
            // No Y-flip to match DisplayLayer3C expectations
            v_texCoord = a_texCoord;
        }`}fragmentShader(){return`#version 300 es
        precision highp float;

        in vec2 v_texCoord;
        out vec4 outColor;

        uniform sampler2D u_input0;
        uniform sampler2D u_input1;
        uniform vec2 u_inputSize;
        uniform vec4 u_bias;

        void main() {
            // Input textures were written with Y-flip, so flip when reading
            vec2 flippedCoord = vec2(v_texCoord.x, 1.0 - v_texCoord.y);
            ivec2 pixelCoord = ivec2(flippedCoord * u_inputSize);

            // Simple element-wise addition
            vec4 val0 = texelFetch(u_input0, pixelCoord, 0);
            vec4 val1 = texelFetch(u_input1, pixelCoord, 0);

            outColor = val0 + val1 + u_bias;
        }`}setupUniforms(){let t=this.gl,e=t.getUniformLocation(this.program,"u_inputSize");t.uniform2f(e,this.resolution.width,this.resolution.height);let r=t.getUniformLocation(this.program,"u_bias");t.uniform4fv(r,new Float32Array(this.weights.bias)),t.activeTexture(t.TEXTURE0),t.bindTexture(t.TEXTURE_2D,this.inputTextures[0]);let n=t.getUniformLocation(this.program,"u_input0");t.uniform1i(n,0),t.activeTexture(t.TEXTURE1),t.bindTexture(t.TEXTURE_2D,this.inputTextures[1]);let o=t.getUniformLocation(this.program,"u_input1");t.uniform1i(o,1),t.viewport(0,0,this.resolution.width,this.resolution.height)}}f.default=i},225(v,f,c){let u=c(12);class i extends u.default{constructor(t,e,r){super(t,e,r),this.label="Concat4"}vertexShader(){return`#version 300 es
        in vec2 a_position;
        in vec2 a_texCoord;
        out vec2 v_texCoord;

        void main() {
            gl_Position = vec4(a_position, 0.0, 1.0);
            // No Y-flip to match DisplayLayer3C expectations
            v_texCoord = a_texCoord;
        }`}fragmentShader(){return`#version 300 es
        precision highp float;

        in vec2 v_texCoord;
        out vec4 outColor;

        uniform sampler2D u_input0;
        uniform sampler2D u_input1;
        uniform sampler2D u_input2;
        uniform sampler2D u_input3;
        uniform vec2 u_inputSize;
        uniform vec4 u_bias;

        void main() {
            // Input textures were written with Y-flip, so flip when reading
            vec2 flippedCoord = vec2(v_texCoord.x, 1.0 - v_texCoord.y);
            ivec2 pixelCoord = ivec2(flippedCoord * u_inputSize);

            // Simple element-wise addition of all four inputs
            vec4 val0 = texelFetch(u_input0, pixelCoord, 0);
            vec4 val1 = texelFetch(u_input1, pixelCoord, 0);
            vec4 val2 = texelFetch(u_input2, pixelCoord, 0);
            vec4 val3 = texelFetch(u_input3, pixelCoord, 0);

            outColor = val0 + val1 + val2 + val3 + u_bias;
        }`}setupUniforms(){let t=this.gl,e=t.getUniformLocation(this.program,"u_inputSize");t.uniform2f(e,this.resolution.width,this.resolution.height);let r=t.getUniformLocation(this.program,"u_bias");t.uniform4fv(r,new Float32Array(this.weights.bias));for(let n=0;n<4;n++){t.activeTexture(t.TEXTURE0+n),t.bindTexture(t.TEXTURE_2D,this.inputTextures[n]);let o=t.getUniformLocation(this.program,`u_input${n}`);t.uniform1i(o,n)}t.viewport(0,0,this.resolution.width,this.resolution.height)}}f.default=i},232(v,f,c){let u=c(12);class i extends u.default{constructor(t,e,r,n){super(t,e,r),this.label="Conv2D112x4",this.first=n}fragmentShader(){let t=[];for(let e=0;e<7;e++){let r=e;this.first?t.push(`
                vec4 pixel_val${e} = texelFetch(u_input${r}, pixelCoord, 0);
                result += u_kernels[${4*e}] * max(pixel_val${e}, vec4(0.0));
                result += u_kernels[${4*e+2}] * max(-pixel_val${e}, vec4(0.0));`):t.push(`
                vec4 pixel_val${e} = texelFetch(u_input${r}, pixelCoord, 0);
                result += u_kernels[${4*e+1}] * max(pixel_val${e}, vec4(0.0));
                result += u_kernels[${4*e+3}] * max(-pixel_val${e}, vec4(0.0));`)}return`#version 300 es
        precision highp float;

        in vec2 v_texCoord;
        out vec4 outColor;

        uniform sampler2D u_input0;
        uniform sampler2D u_input1;
        uniform sampler2D u_input2;
        uniform sampler2D u_input3;
        uniform sampler2D u_input4;
        uniform sampler2D u_input5;
        uniform sampler2D u_input6;
        uniform vec2 u_inputSize;
        uniform mat4 u_kernels[28];

        void main() {
            vec4 result = vec4(0.0);
            ivec2 pixelCoord = ivec2(v_texCoord * u_inputSize);

            // Process all 7 inputs with CReLU
            ${t.join(`
            `)}

            outColor = result;
        }`}setupUniforms(){let t=this.gl,e=t.getUniformLocation(this.program,"u_inputSize");t.uniform2f(e,this.resolution.width,this.resolution.height);for(let r=0;r<28;r++){let n=t.getUniformLocation(this.program,`u_kernels[${r}]`),o=this.weights.weights.slice(16*r,16*(r+1));t.uniformMatrix4fv(n,!1,new Float32Array(o))}for(let r=0;r<7;r++){t.activeTexture(t.TEXTURE0+r),t.bindTexture(t.TEXTURE_2D,this.inputTextures[r]);let n=t.getUniformLocation(this.program,`u_input${r}`);t.uniform1i(n,r)}t.viewport(0,0,this.resolution.width,this.resolution.height)}}f.default=i},261(v,f,c){let u=c(12);class i extends u.default{constructor(t,e,r){super(t,e,r),this.label="Conv2D16x4"}fragmentShader(){return`#version 300 es
        precision highp float;

        in vec2 v_texCoord;
        out vec4 outColor;

        uniform sampler2D u_input0;
        uniform sampler2D u_input1;
        uniform vec2 u_inputSize;
        uniform mat4 u_kernels[36];
        uniform vec4 u_bias;

        void main() {
            // 3\xD73 convolution offsets
            vec2 offsets[9] = vec2[9](
                vec2(-1.0, -1.0), vec2(-1.0, 0.0), vec2(-1.0, 1.0),
                vec2(0.0, -1.0),  vec2(0.0, 0.0),  vec2(0.0, 1.0),
                vec2(1.0, -1.0),  vec2(1.0, 0.0),  vec2(1.0, 1.0)
            );

            vec4 result = vec4(0.0);
            ivec2 pixelCoord = ivec2(v_texCoord * u_inputSize);

            // Process both inputs with CReLU
            for (int i = 0; i < 9; i++) {
                ivec2 sampleCoord = pixelCoord + ivec2(offsets[i]);

                vec4 pix0 = texelFetch(u_input0, sampleCoord, 0);
                vec4 pix1 = texelFetch(u_input1, sampleCoord, 0);

                // CReLU: positive parts
                result += u_kernels[i] * max(pix0, vec4(0.0));
                result += u_kernels[i + 9] * max(pix1, vec4(0.0));

                // CReLU: negative parts
                result += u_kernels[i + 18] * max(-pix0, vec4(0.0));
                result += u_kernels[i + 27] * max(-pix1, vec4(0.0));
            }

            result += u_bias;
            outColor = result;
        }`}setupUniforms(){let t=this.gl,e=t.getUniformLocation(this.program,"u_inputSize");t.uniform2f(e,this.resolution.width,this.resolution.height);let r=t.getUniformLocation(this.program,"u_bias");t.uniform4fv(r,new Float32Array(this.weights.bias));for(let s=0;s<36;s++){let l=t.getUniformLocation(this.program,`u_kernels[${s}]`),a=this.weights.weights.slice(16*s,16*(s+1));t.uniformMatrix4fv(l,!1,new Float32Array(a))}t.activeTexture(t.TEXTURE0),t.bindTexture(t.TEXTURE_2D,this.inputTextures[0]);let n=t.getUniformLocation(this.program,"u_input0");t.uniform1i(n,0),t.activeTexture(t.TEXTURE1),t.bindTexture(t.TEXTURE_2D,this.inputTextures[1]);let o=t.getUniformLocation(this.program,"u_input1");t.uniform1i(o,1),t.viewport(0,0,this.resolution.width,this.resolution.height)}}f.default=i},768(v,f,c){let u=c(12);class i extends u.default{constructor(t,e,r,n){super(t,e,r),this.label="Conv2D224x4",this.index=n}fragmentShader(){let t=[];for(let e=0;e<7;e++){let r=e,n=8*e+this.index,o=8*e+this.index+4;t.push(`
            vec4 pixel_val${e} = texelFetch(u_input${r}, pixelCoord, 0);
            result += u_kernels[${n}] * max(pixel_val${e}, vec4(0.0));
            result += u_kernels[${o}] * max(-pixel_val${e}, vec4(0.0));`)}return`#version 300 es
        precision highp float;

        in vec2 v_texCoord;
        out vec4 outColor;

        uniform sampler2D u_input0;
        uniform sampler2D u_input1;
        uniform sampler2D u_input2;
        uniform sampler2D u_input3;
        uniform sampler2D u_input4;
        uniform sampler2D u_input5;
        uniform sampler2D u_input6;
        uniform vec2 u_inputSize;
        uniform mat4 u_kernels[56];

        void main() {
            vec4 result = vec4(0.0);
            ivec2 pixelCoord = ivec2(v_texCoord * u_inputSize);

            // Process all 7 inputs with CReLU (partial based on index)
            ${t.join(`
            `)}

            outColor = result;
        }`}setupUniforms(){let t=this.gl,e=t.getUniformLocation(this.program,"u_inputSize");t.uniform2f(e,this.resolution.width,this.resolution.height);for(let r=0;r<56;r++){let n=t.getUniformLocation(this.program,`u_kernels[${r}]`),o=this.weights.weights.slice(16*r,16*(r+1));t.uniformMatrix4fv(n,!1,new Float32Array(o))}for(let r=0;r<7;r++){t.activeTexture(t.TEXTURE0+r),t.bindTexture(t.TEXTURE_2D,this.inputTextures[r]);let n=t.getUniformLocation(this.program,`u_input${r}`);t.uniform1i(n,r)}t.viewport(0,0,this.resolution.width,this.resolution.height)}}f.default=i},27(v,f,c){let u=c(12);class i extends u.default{constructor(t,e,r){super(t,e,r),this.label="Conv2D32x4"}fragmentShader(){return`#version 300 es
        precision highp float;

        in vec2 v_texCoord;
        out vec4 outColor;

        uniform sampler2D u_input0;
        uniform sampler2D u_input1;
        uniform sampler2D u_input2;
        uniform sampler2D u_input3;
        uniform vec2 u_inputSize;
        uniform mat4 u_kernels[72];
        uniform vec4 u_bias;

        void main() {
            // 3\xD73 convolution offsets
            vec2 offsets[9] = vec2[9](
                vec2(-1.0, -1.0), vec2(-1.0, 0.0), vec2(-1.0, 1.0),
                vec2(0.0, -1.0),  vec2(0.0, 0.0),  vec2(0.0, 1.0),
                vec2(1.0, -1.0),  vec2(1.0, 0.0),  vec2(1.0, 1.0)
            );

            vec4 result = vec4(0.0);
            ivec2 pixelCoord = ivec2(v_texCoord * u_inputSize);

            // Process all four inputs with CReLU
            for (int i = 0; i < 9; i++) {
                ivec2 sampleCoord = pixelCoord + ivec2(offsets[i]);

                vec4 pix0 = texelFetch(u_input0, sampleCoord, 0);
                vec4 pix1 = texelFetch(u_input1, sampleCoord, 0);
                vec4 pix2 = texelFetch(u_input2, sampleCoord, 0);
                vec4 pix3 = texelFetch(u_input3, sampleCoord, 0);

                // CReLU: positive parts
                result += u_kernels[i] * max(pix0, vec4(0.0));
                result += u_kernels[i + 9] * max(pix1, vec4(0.0));
                result += u_kernels[i + 18] * max(pix2, vec4(0.0));
                result += u_kernels[i + 27] * max(pix3, vec4(0.0));

                // CReLU: negative parts
                result += u_kernels[i + 36] * max(-pix0, vec4(0.0));
                result += u_kernels[i + 45] * max(-pix1, vec4(0.0));
                result += u_kernels[i + 54] * max(-pix2, vec4(0.0));
                result += u_kernels[i + 63] * max(-pix3, vec4(0.0));
            }

            result += u_bias;
            outColor = result;
        }`}setupUniforms(){let t=this.gl,e=t.getUniformLocation(this.program,"u_inputSize");t.uniform2f(e,this.resolution.width,this.resolution.height);let r=t.getUniformLocation(this.program,"u_bias");t.uniform4fv(r,new Float32Array(this.weights.bias));for(let n=0;n<72;n++){let o=t.getUniformLocation(this.program,`u_kernels[${n}]`),s=this.weights.weights.slice(16*n,16*(n+1));t.uniformMatrix4fv(o,!1,new Float32Array(s))}for(let n=0;n<4;n++){t.activeTexture(t.TEXTURE0+n),t.bindTexture(t.TEXTURE_2D,this.inputTextures[n]);let o=t.getUniformLocation(this.program,`u_input${n}`);t.uniform1i(o,n)}t.viewport(0,0,this.resolution.width,this.resolution.height)}}f.default=i},805(v,f,c){let u=c(12);class i extends u.default{constructor(t,e,r){super(t,e,r),this.label="Conv2D3x4"}fragmentShader(){return`#version 300 es
        precision highp float;

        in vec2 v_texCoord;
        out vec4 outColor;

        uniform sampler2D u_input;
        uniform vec2 u_inputSize;
        uniform mat4 u_kernels[9];
        uniform vec4 u_bias;

        void main() {
            // 3\xD73 convolution offsets
            vec2 offsets[9] = vec2[9](
                vec2(-1.0, -1.0), vec2(-1.0, 0.0), vec2(-1.0, 1.0),
                vec2(0.0, -1.0),  vec2(0.0, 0.0),  vec2(0.0, 1.0),
                vec2(1.0, -1.0),  vec2(1.0, 0.0),  vec2(1.0, 1.0)
            );

            vec4 result = vec4(0.0);
            ivec2 pixelCoord = ivec2(v_texCoord * u_inputSize);

            for (int i = 0; i < 9; i++) {
                ivec2 sampleCoord = pixelCoord + ivec2(offsets[i]);
                vec4 texel = texelFetch(u_input, sampleCoord, 0);
                result += u_kernels[i] * texel;
            }

            result += u_bias;
            outColor = result;
        }`}setupUniforms(){let t=this.gl,e=t.getUniformLocation(this.program,"u_inputSize");t.uniform2f(e,this.resolution.width,this.resolution.height);let r=t.getUniformLocation(this.program,"u_bias");t.uniform4fv(r,new Float32Array(this.weights.bias));for(let o=0;o<9;o++){let s=t.getUniformLocation(this.program,`u_kernels[${o}]`),l=this.weights.weights.slice(16*o,16*(o+1));t.uniformMatrix4fv(s,!1,new Float32Array(l))}t.activeTexture(t.TEXTURE0),t.bindTexture(t.TEXTURE_2D,this.inputTextures[0]);let n=t.getUniformLocation(this.program,"u_input");t.uniform1i(n,0),t.viewport(0,0,this.resolution.width,this.resolution.height)}}f.default=i},300(v,f,c){let u=c(12);class i extends u.default{constructor(t,e){super(t,e),this.label="DisplayLayer3C"}fragmentShader(){return`#version 300 es
        precision highp float;

        in vec2 v_texCoord;
        out vec4 outColor;

        uniform sampler2D u_channel0;  // Upscaled R channel (256\xD7256, 4 values per pixel)
        uniform sampler2D u_channel1;  // Upscaled G channel (256\xD7256, 4 values per pixel)
        uniform sampler2D u_channel2;  // Upscaled B channel (256\xD7256, 4 values per pixel)
        uniform sampler2D u_original;  // Original image (256\xD7256)
        uniform vec2 u_inputSize;      // 256\xD7256

        // Bicubic weight function (Catmull-Rom)
        float bicubic_weight(float t) {
            float abs_t = abs(t);
            if (abs_t >= 2.0) {
                return 0.0;
            }

            float t2 = t * t;
            float t3 = abs_t * t2;

            if (abs_t <= 1.0) {
                return 1.5 * t3 - 2.5 * t2 + 1.0;
            } else {
                return -0.5 * t3 + 2.5 * t2 - 4.0 * abs_t + 2.0;
            }
        }

        // Bicubic sampling function
        vec3 sampleBicubic(sampler2D tex, vec2 tex_coord) {
            vec2 tex_size = u_inputSize;
            vec2 pixel_coord = tex_coord * tex_size - 0.5;
            vec2 base_coord = floor(pixel_coord);
            vec2 fract_coord = pixel_coord - base_coord;

            vec3 result = vec3(0.0);
            float weight_sum = 0.0;

            // Sample 4\xD74 neighborhood for bicubic
            for (int y = -1; y <= 2; y++) {
                for (int x = -1; x <= 2; x++) {
                    vec2 sample_coord = (base_coord + vec2(float(x), float(y)) + 0.5) / tex_size;
                    vec3 sample_color = texture(tex, sample_coord).rgb;

                    float weight_x = bicubic_weight(fract_coord.x - float(x));
                    float weight_y = bicubic_weight(fract_coord.y - float(y));
                    float weight = weight_x * weight_y;

                    result += sample_color * weight;
                    weight_sum += weight;
                }
            }

            // Normalize
            if (weight_sum > 0.0) {
                result = result / weight_sum;
            }

            return result;
        }

        void main() {

            vec2 inputCoord = v_texCoord * u_inputSize;

            // Output coordinates (512\xD7512)
            vec2 outputCoord = inputCoord * 2.0;

            // Determine which channel to read based on 2\xD72 block position
            float x = inputCoord.x;
            float y = inputCoord.y;

            uint x_floor = uint(fract(x) * 2.0);
            uint y_floor = uint(fract(y) * 2.0);
            uint c_index = x_floor + y_floor * 2u;

            // Integer version for texelFetch
            ivec2 inputCoordU = ivec2(inputCoord);

            // Read pixel shuffle values from all three channels
            vec4 pixel0 = texelFetch(u_channel0, inputCoordU, 0);
            vec4 pixel1 = texelFetch(u_channel1, inputCoordU, 0);
            vec4 pixel2 = texelFetch(u_channel2, inputCoordU, 0);

            float value0 = pixel0[c_index];
            float value1 = pixel1[c_index];
            float value2 = pixel2[c_index];

            // Bicubic sample the original image
            vec3 bicubic = sampleBicubic(u_original, v_texCoord);

            // Combine: bicubic + neural network enhancement
            outColor = vec4(bicubic+ vec3(value0, value1, value2), 1.0);
        }`}setupUniforms(){let t=this.gl,e=t.getUniformLocation(this.program,"u_inputSize");t.uniform2f(e,this.resolution.width,this.resolution.height),t.activeTexture(t.TEXTURE0),t.bindTexture(t.TEXTURE_2D,this.inputTextures[0]);let r=t.getUniformLocation(this.program,"u_channel0");t.uniform1i(r,0),t.activeTexture(t.TEXTURE1),t.bindTexture(t.TEXTURE_2D,this.inputTextures[1]);let n=t.getUniformLocation(this.program,"u_channel1");t.uniform1i(n,1),t.activeTexture(t.TEXTURE2),t.bindTexture(t.TEXTURE_2D,this.inputTextures[2]);let o=t.getUniformLocation(this.program,"u_channel2");t.uniform1i(o,2),t.activeTexture(t.TEXTURE3),t.bindTexture(t.TEXTURE_2D,this.inputTextures[3]),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MIN_FILTER,t.LINEAR),t.texParameteri(t.TEXTURE_2D,t.TEXTURE_MAG_FILTER,t.LINEAR);let s=t.getUniformLocation(this.program,"u_original");t.uniform1i(s,3),t.viewport(0,0,2*this.resolution.width,2*this.resolution.height)}run(){let t=this.gl;t.useProgram(this.program),t.bindVertexArray(this.vao),t.bindFramebuffer(t.FRAMEBUFFER,this.framebuffer),t.viewport(0,0,2*this.resolution.width,2*this.resolution.height),t.clearColor(0,0,0,0),t.clear(t.COLOR_BUFFER_BIT),this.setupUniforms(),t.drawArrays(t.TRIANGLES,0,6)}}f.default=i},12(v,f,c){let u=c(676);f.default=class{constructor(i,h,t){this.buffers=[],this.context=(0,u.getRuntimeContext)(),this.gl=this.context.gl,this.resolution=this.context.resolution,this.inputTextures=i,this.outputTexture=h,this.weights=t}vertexShader(){return`#version 300 es
        in vec2 a_position;
        in vec2 a_texCoord;
        out vec2 v_texCoord;

        void main() {
            gl_Position = vec4(a_position, 0.0, 1.0);
            // Flip Y axis (WebGL Y=0 at bottom, textures Y=0 at top)
            v_texCoord = vec2(a_texCoord.x, 1.0 - a_texCoord.y);
        }`}fragmentShader(){throw new Error("fragmentShader() must be implemented by subclass")}compileShader(i,h){let t=this.gl,e=t.createShader(i);if(!e)throw new Error(`Failed to create shader for ${this.label}`);if(t.shaderSource(e,h),t.compileShader(e),!t.getShaderParameter(e,t.COMPILE_STATUS)){let r=t.getShaderInfoLog(e);throw new Error(`Shader compile error in ${this.label}: ${r}

Source:
${h}`)}return e}createProgram(){let i=this.gl,h=this.compileShader(i.VERTEX_SHADER,this.vertexShader()),t=this.compileShader(i.FRAGMENT_SHADER,this.fragmentShader()),e=i.createProgram();if(!e)throw new Error(`Failed to create program for ${this.label}`);if(i.attachShader(e,h),i.attachShader(e,t),i.linkProgram(e),!i.getProgramParameter(e,i.LINK_STATUS)){let r=i.getProgramInfoLog(e);throw new Error(`Program link error in ${this.label}: ${r}`)}this.program=e,i.deleteShader(h),i.deleteShader(t)}setupGeometry(){let i=this.gl,h=i.createVertexArray();if(!h)throw new Error(`Failed to create VAO for ${this.label}`);i.bindVertexArray(h);let t=new Float32Array([-1,-1,1,-1,-1,1,-1,1,1,-1,1,1]),e=i.createBuffer();this.buffers.push(e),i.bindBuffer(i.ARRAY_BUFFER,e),i.bufferData(i.ARRAY_BUFFER,t,i.STATIC_DRAW);let r=i.getAttribLocation(this.program,"a_position");i.enableVertexAttribArray(r),i.vertexAttribPointer(r,2,i.FLOAT,!1,0,0);let n=new Float32Array([0,1,1,1,0,0,0,0,1,1,1,0]),o=i.createBuffer();this.buffers.push(o),i.bindBuffer(i.ARRAY_BUFFER,o),i.bufferData(i.ARRAY_BUFFER,n,i.STATIC_DRAW);let s=i.getAttribLocation(this.program,"a_texCoord");i.enableVertexAttribArray(s),i.vertexAttribPointer(s,2,i.FLOAT,!1,0,0),this.vao=h}defaultSetup(){this.createProgram(),this.setupGeometry()}setupUniforms(){throw new Error("setupUniforms() must be implemented by subclass")}run(){let i=this.gl;i.useProgram(this.program),i.bindVertexArray(this.vao),i.bindFramebuffer(i.FRAMEBUFFER,this.framebuffer),this.framebuffer===null?i.viewport(0,0,this.context.canvas.width,this.context.canvas.height):i.viewport(0,0,this.resolution.width,this.resolution.height),i.clearColor(0,0,0,0),i.clear(i.COLOR_BUFFER_BIT),this.setupUniforms(),i.drawArrays(i.TRIANGLES,0,6)}destroy(){let i=this.gl;this.program&&i.deleteProgram(this.program),this.vao&&i.deleteVertexArray(this.vao),this.buffers.forEach(h=>i.deleteBuffer(h)),this.buffers=[],this.program=null,this.vao=null}}},737(v,f,c){let u=c(12);class i extends u.default{constructor(t,e=!1){super([t],null),this.label="Passthrough",this.framebuffer=null,this.flipY=e}vertexShader(){return`#version 300 es
        in vec2 a_position;
        in vec2 a_texCoord;
        out vec2 v_texCoord;
        uniform float u_flipY;

        void main() {
            gl_Position = vec4(a_position, 0.0, 1.0);
            v_texCoord = vec2(a_texCoord.x, mix(a_texCoord.y, 1.0 - a_texCoord.y, u_flipY));
        }`}fragmentShader(){return`#version 300 es
        precision highp float;

        in vec2 v_texCoord;
        out vec4 outColor;

        uniform sampler2D u_input;

        void main() {
            outColor = texture(u_input, v_texCoord);
        }`}setupUniforms(){let t=this.gl;t.activeTexture(t.TEXTURE0),t.bindTexture(t.TEXTURE_2D,this.inputTextures[0]);let e=t.getUniformLocation(this.program,"u_input");t.uniform1i(e,0);let r=t.getUniformLocation(this.program,"u_flipY");t.uniform1f(r,this.flipY?1:0)}}f.default=i},811(v,f){function c(i){let h=Math.ceil(i/4),t=Math.min(4,h);return{nBlocks:h,gridW:t,gridH:Math.ceil(h/t)}}function u(i){let h=9*i.in_vec4s*i.out_vec4s,t=4*h,e=t+i.out_vec4s,r=e+i.out_vec4s,n=f.WEIGHT_TEX_WIDTH;return{nMat:h,biasBase:t,alphaBase:e,totalTexels:r,width:n,height:Math.ceil(r/n)}}f.WEIGHT_TEX_WIDTH=void 0,f.atlasGrid=c,f.atlasDims=function(i,h,t){let{gridW:e,gridH:r}=c(t);return{width:e*i,height:r*h}},f.weightLayout=u,f.encodeWeightTexture=function(i){let{nMat:h,biasBase:t,alphaBase:e,width:r,height:n}=u(i),o=new Float32Array(r*n*4);if(ArrayBuffer.isView(i.matrices))o.set(i.matrices.subarray(0,16*h),0);else for(let s=0;s<h;s++){let l=i.matrices[s];for(let a=0;a<4;a++){let m=4*(4*s+a);o[m+0]=l[4*a+0],o[m+1]=l[4*a+1],o[m+2]=l[4*a+2],o[m+3]=l[4*a+3]}}for(let s=0;s<i.out_vec4s;s++){let l=4*(t+s);for(let a=0;a<4;a++)o[l+a]=i.bias[4*s+a]}if(i.alpha)for(let s=0;s<i.out_vec4s;s++){let l=4*(e+s);for(let a=0;a<4;a++)o[l+a]=i.alpha[4*s+a]}return o},f.WEIGHT_TEX_WIDTH=1024},209(v,f,c){let u=c(12);class i extends u.default{constructor(t,e,r){super(t,e,r)}activeTile(){var t;return(t=this.context.activeTileResolution)!==null&&t!==void 0?t:this.context.processResolution}vertexShader(){return`#version 300 es
        in vec2 a_position;
        void main() {
            gl_Position = vec4(a_position, 0.0, 1.0);
        }`}setupGeometry(){let t=this.gl,e=t.createVertexArray();if(!e)throw new Error(`Failed to create VAO for ${this.label}`);t.bindVertexArray(e);let r=new Float32Array([-1,-1,1,-1,-1,1,-1,1,1,-1,1,1]),n=t.createBuffer();this.buffers.push(n),t.bindBuffer(t.ARRAY_BUFFER,n),t.bufferData(t.ARRAY_BUFFER,r,t.STATIC_DRAW);let o=t.getAttribLocation(this.program,"a_position");t.enableVertexAttribArray(o),t.vertexAttribPointer(o,2,t.FLOAT,!1,0,0),this.vao=e}bindOutputViewport(){let t=this.outputDims(this.activeTile());this.gl.viewport(0,0,t.width,t.height)}}f.default=i},691(v,f,c){let u=c(209),i=c(811);class h extends u.default{constructor(e,r,n){super(e,r,n),this.weightTexture=null,this.label=`RealESRGANConv2DPReLU(${n.name})`}outputDims(e){return(0,i.atlasDims)(e.width,e.height,this.weights.out_channels)}fragmentShader(){return`#version 300 es
        precision highp float;
        precision highp int;
        precision highp sampler2D;

        uniform sampler2D u_input;
        uniform sampler2D u_weights;
        uniform int u_W;
        uniform int u_H;
        uniform int u_inVec4s;
        uniform int u_outVec4s;
        uniform int u_gridWIn;
        uniform int u_gridWOut;
        uniform int u_applyPrelu;

        out vec4 outColor;

        const int WTW = ${i.WEIGHT_TEX_WIDTH};

        vec4 fetchW(int t) {
            return texelFetch(u_weights, ivec2(t % WTW, t / WTW), 0);
        }

        void main() {
            int ax = int(gl_FragCoord.x);
            int ay = int(gl_FragCoord.y);
            int x  = ax % u_W;
            int bx = ax / u_W;
            int y  = ay % u_H;
            int by = ay / u_H;
            int ov = by * u_gridWOut + bx;

            if (ov >= u_outVec4s) {
                outColor = vec4(0.0);
                return;
            }

            int nMat = 9 * u_inVec4s * u_outVec4s;
            vec4 acc = fetchW(nMat * 4 + ov);   // bias

            for (int iv = 0; iv < u_inVec4s; iv++) {
                int ibx = (iv % u_gridWIn) * u_W;
                int iby = (iv / u_gridWIn) * u_H;
                for (int ky = 0; ky < 3; ky++) {
                    int sy = y + ky - 1;
                    if (sy < 0 || sy >= u_H) continue;
                    for (int kx = 0; kx < 3; kx++) {
                        int sx = x + kx - 1;
                        if (sx < 0 || sx >= u_W) continue;
                        vec4 v = texelFetch(u_input, ivec2(ibx + sx, iby + sy), 0);
                        int m = ((ky * 3 + kx) * u_inVec4s + iv) * u_outVec4s + ov;
                        mat4 M = mat4(fetchW(m * 4 + 0), fetchW(m * 4 + 1),
                                      fetchW(m * 4 + 2), fetchW(m * 4 + 3));
                        acc += M * v;
                    }
                }
            }

            if (u_applyPrelu == 1) {
                vec4 alpha = fetchW(nMat * 4 + u_outVec4s + ov);
                acc = max(acc, vec4(0.0)) + alpha * min(acc, vec4(0.0));
            }

            outColor = acc;
        }`}defaultSetup(){super.defaultSetup(),this.createWeightTexture()}createWeightTexture(){let e=this.gl,{width:r,height:n}=(0,i.weightLayout)(this.weights),o=e.createTexture();if(!o)throw new Error(`Failed to create weight texture for ${this.label}`);e.bindTexture(e.TEXTURE_2D,o),e.pixelStorei(e.UNPACK_ALIGNMENT,1),e.texImage2D(e.TEXTURE_2D,0,e.RGBA32F,r,n,0,e.RGBA,e.FLOAT,(0,i.encodeWeightTexture)(this.weights)),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.NEAREST),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MAG_FILTER,e.NEAREST),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_S,e.CLAMP_TO_EDGE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_T,e.CLAMP_TO_EDGE),this.weightTexture=o}destroy(){this.weightTexture&&this.gl.deleteTexture(this.weightTexture),this.weightTexture=null,super.destroy()}setupUniforms(){let e=this.gl,r=this.weights,n=this.activeTile();e.activeTexture(e.TEXTURE0),e.bindTexture(e.TEXTURE_2D,this.inputTextures[0]),e.uniform1i(e.getUniformLocation(this.program,"u_input"),0),e.activeTexture(e.TEXTURE1),e.bindTexture(e.TEXTURE_2D,this.weightTexture),e.uniform1i(e.getUniformLocation(this.program,"u_weights"),1),e.uniform1i(e.getUniformLocation(this.program,"u_W"),n.width),e.uniform1i(e.getUniformLocation(this.program,"u_H"),n.height),e.uniform1i(e.getUniformLocation(this.program,"u_inVec4s"),r.in_vec4s),e.uniform1i(e.getUniformLocation(this.program,"u_outVec4s"),r.out_vec4s),e.uniform1i(e.getUniformLocation(this.program,"u_gridWIn"),(0,i.atlasGrid)(r.in_channels).gridW),e.uniform1i(e.getUniformLocation(this.program,"u_gridWOut"),(0,i.atlasGrid)(r.out_channels).gridW),e.uniform1i(e.getUniformLocation(this.program,"u_applyPrelu"),r.type==="conv_prelu"?1:0),this.bindOutputViewport()}}f.default=h},201(v,f,c){let u=c(209),i=c(811);class h extends u.default{constructor(){super(...arguments),this.label="RealESRGANIngest"}outputDims(e){return(0,i.atlasDims)(e.width,e.height,3)}fragmentShader(){return`#version 300 es
        precision highp float;
        uniform sampler2D u_src;
        out vec4 outColor;
        void main() {
            vec4 px = texelFetch(u_src, ivec2(gl_FragCoord.xy), 0);
            outColor = vec4(px.rgb, 0.0);
        }`}setupUniforms(){let e=this.gl;e.activeTexture(e.TEXTURE0),e.bindTexture(e.TEXTURE_2D,this.inputTextures[0]),e.uniform1i(e.getUniformLocation(this.program,"u_src"),0),this.bindOutputViewport()}}f.default=h},38(v,f,c){let u=c(209),i=c(811);class h extends u.default{constructor(){super(...arguments),this.label="RealESRGANOutputX4"}outputDims(e){return{width:4*e.width,height:4*e.height}}fragmentShader(){return`#version 300 es
        precision highp float;
        precision highp int;
        precision highp sampler2D;

        uniform sampler2D u_final;   // 48ch final-conv atlas
        uniform sampler2D u_image;   // RGBA8 source (residual)
        uniform int u_W;
        uniform int u_H;
        uniform int u_gridWFinal;

        out vec4 outColor;

        float fetchChannel(int ic, int x, int y) {
            int b  = ic / 4;
            int k  = ic % 4;
            int bx = (b % u_gridWFinal) * u_W;
            int by = (b / u_gridWFinal) * u_H;
            vec4 t = texelFetch(u_final, ivec2(bx + x, by + y), 0);
            return k == 0 ? t.x : k == 1 ? t.y : k == 2 ? t.z : t.w;
        }

        void main() {
            int ox = int(gl_FragCoord.x);
            int oy = int(gl_FragCoord.y);
            int x  = ox / 4;
            int dx = ox % 4;
            int y  = oy / 4;
            int dy = oy % 4;

            int sub = dy * 4 + dx;
            vec3 ps = vec3(fetchChannel(0 * 16 + sub, x, y),
                           fetchChannel(1 * 16 + sub, x, y),
                           fetchChannel(2 * 16 + sub, x, y));

            vec3 nn = texelFetch(u_image, ivec2(x, y), 0).rgb;

            outColor = vec4(ps + nn, 1.0);
        }`}setupUniforms(){let e=this.gl,r=this.activeTile();e.activeTexture(e.TEXTURE0),e.bindTexture(e.TEXTURE_2D,this.inputTextures[0]),e.uniform1i(e.getUniformLocation(this.program,"u_final"),0),e.activeTexture(e.TEXTURE1),e.bindTexture(e.TEXTURE_2D,this.inputTextures[1]),e.uniform1i(e.getUniformLocation(this.program,"u_image"),1),e.uniform1i(e.getUniformLocation(this.program,"u_W"),r.width),e.uniform1i(e.getUniformLocation(this.program,"u_H"),r.height),e.uniform1i(e.getUniformLocation(this.program,"u_gridWFinal"),(0,i.atlasGrid)(48).gridW),this.bindOutputViewport()}}f.default=h},381(v,f,c){let u=c(12);class i extends u.default{constructor(t,e,r,n=!1){super([t],null),this.label="BicubicDownscale",this.framebuffer=null,this.inputWidth=e,this.inputHeight=r,this.flipY=n}vertexShader(){return`#version 300 es
        in vec2 a_position;
        in vec2 a_texCoord;
        out vec2 v_texCoord;
        uniform float u_flipY;

        void main() {
            gl_Position = vec4(a_position, 0.0, 1.0);
            v_texCoord = vec2(a_texCoord.x, mix(a_texCoord.y, 1.0 - a_texCoord.y, u_flipY));
        }`}fragmentShader(){return`#version 300 es
        precision highp float;

        in vec2 v_texCoord;
        out vec4 outColor;

        uniform sampler2D u_input;
        uniform vec2 u_inputSize;

        float bicubic_weight(float t) {
            float abs_t = abs(t);
            if (abs_t >= 2.0) {
                return 0.0;
            }
            float t2 = t * t;
            float t3 = abs_t * t2;
            if (abs_t <= 1.0) {
                return 1.5 * t3 - 2.5 * t2 + 1.0;
            } else {
                return -0.5 * t3 + 2.5 * t2 - 4.0 * abs_t + 2.0;
            }
        }

        void main() {
            vec2 pixel_coord = v_texCoord * u_inputSize - 0.5;
            vec2 base_coord = floor(pixel_coord);
            vec2 fract_coord = pixel_coord - base_coord;

            vec3 result = vec3(0.0);
            float weight_sum = 0.0;

            for (int y = -1; y <= 2; y++) {
                for (int x = -1; x <= 2; x++) {
                    vec2 sample_coord = (base_coord + vec2(float(x), float(y)) + 0.5) / u_inputSize;
                    vec3 sample_color = texture(u_input, sample_coord).rgb;

                    float weight_x = bicubic_weight(fract_coord.x - float(x));
                    float weight_y = bicubic_weight(fract_coord.y - float(y));
                    float weight = weight_x * weight_y;

                    result += sample_color * weight;
                    weight_sum += weight;
                }
            }

            if (weight_sum > 0.0) {
                result = result / weight_sum;
            }

            outColor = vec4(result, 1.0);
        }`}setupUniforms(){let t=this.gl;t.activeTexture(t.TEXTURE0),t.bindTexture(t.TEXTURE_2D,this.inputTextures[0]);let e=t.getUniformLocation(this.program,"u_input");t.uniform1i(e,0);let r=t.getUniformLocation(this.program,"u_inputSize");t.uniform2f(r,this.inputWidth,this.inputHeight);let n=t.getUniformLocation(this.program,"u_flipY");t.uniform1f(n,this.flipY?1:0)}}f.default=i},959(v,f){f.default=class{constructor(c){this.context=c;let u=this.gl=this.context.gl,i=(t,e)=>{let r=u.createShader(t);if(u.shaderSource(r,e),u.compileShader(r),!u.getShaderParameter(r,u.COMPILE_STATUS))throw new Error(`[InputResampler] shader compile failed: ${u.getShaderInfoLog(r)}`);return r},h=u.createProgram();if(u.attachShader(h,i(u.VERTEX_SHADER,`#version 300 es
void main() {
    // Fullscreen triangle from gl_VertexID \u2014 no attributes.
    vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
    gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`)),u.attachShader(h,i(u.FRAGMENT_SHADER,`#version 300 es
precision highp float;
precision highp int;

uniform sampler2D u_src;
uniform int u_axis;        // 0 = horizontal, 1 = vertical
uniform int u_srcLen;      // source length along the axis
uniform float u_scale;     // source px per output px along the axis
out vec4 outColor;

float catmullRom(float t) {
    t = abs(t);
    if (t >= 2.0) return 0.0;
    float t2 = t * t, t3 = t2 * t;
    return t <= 1.0 ? 1.5 * t3 - 2.5 * t2 + 1.0 : -0.5 * t3 + 2.5 * t2 - 4.0 * t + 2.0;
}

void main() {
    ivec2 o = ivec2(gl_FragCoord.xy);
    float stretch = max(u_scale, 1.0);
    float center = (float(u_axis == 0 ? o.x : o.y) + 0.5) * u_scale;
    int lo = int(floor(center - 2.0 * stretch));
    int n = int(ceil(center + 2.0 * stretch)) - lo + 1;

    vec3 acc = vec3(0.0);
    float wsum = 0.0;
    for (int j = 0; j < 96; j++) {
        if (j >= n) break;
        int i = lo + j;
        float w = catmullRom((float(i) + 0.5 - center) / stretch);
        if (w == 0.0) continue;
        int c = clamp(i, 0, u_srcLen - 1);
        ivec2 p = u_axis == 0 ? ivec2(c, o.y) : ivec2(o.x, c);
        acc += texelFetch(u_src, p, 0).rgb * w;
        wsum += w;
    }
    outColor = vec4(acc / wsum, 1.0);
}`)),u.linkProgram(h),!u.getProgramParameter(h,u.LINK_STATUS))throw new Error(`[InputResampler] program link failed: ${u.getProgramInfoLog(h)}`);this.program=h,this.vao=u.createVertexArray(),this.fbo=u.createFramebuffer(),this.loc={src:u.getUniformLocation(h,"u_src"),axis:u.getUniformLocation(h,"u_axis"),srcLen:u.getUniformLocation(h,"u_srcLen"),scale:u.getUniformLocation(h,"u_scale")}}run(c,u,i){let h=this.gl,t=this.context,e=c.width,r=c.height,n=t.createTextureFromSource("resample_src",c,e,r),o=t.texture(`resample_tmp_${u}x${r}`,{width:u,height:r,format:h.RGBA32F}),s=t.texture(`resample_out_${u}x${i}`,{width:u,height:i,format:h.RGBA});return h.useProgram(this.program),h.bindVertexArray(this.vao),h.bindFramebuffer(h.FRAMEBUFFER,this.fbo),h.activeTexture(h.TEXTURE0),h.uniform1i(this.loc.src,0),this.pass(n,o,u,r,0,e,e/u),this.pass(o,s,u,i,1,r,r/i),h.bindFramebuffer(h.FRAMEBUFFER,null),h.bindVertexArray(null),s}pass(c,u,i,h,t,e,r){let n=this.gl;n.framebufferTexture2D(n.FRAMEBUFFER,n.COLOR_ATTACHMENT0,n.TEXTURE_2D,u,0),n.viewport(0,0,i,h),n.bindTexture(n.TEXTURE_2D,c),n.uniform1i(this.loc.axis,t),n.uniform1i(this.loc.srcLen,e),n.uniform1f(this.loc.scale,r),n.drawArrays(n.TRIANGLES,0,3)}cleanup(){let c=this.gl;c.deleteProgram(this.program),c.deleteVertexArray(this.vao),c.deleteFramebuffer(this.fbo)}}},582(v,f,c){let u=c(472),i=c(805),h=c(27),t=c(768),e=c(225),r=c(300);class n extends u.default{constructor(s){super(s)}model(){let s=[],l=this.weights.layers,a=this.context,m=a.gl,x=a.texture("input",{format:m.RGBA});for(let p=0;p<4;p++){let d=p===0?"conv2d_tf":`conv2d_tf${p}`,_=new i.default([x],a.texture(d,{format:m.RGBA32F}),l[d]);_.framebuffer=a.framebuffer(`${d}_fb`,[d]),s.push(_)}for(let p=1;p<7;p++){let d=p===1?"conv2d_tf":`conv2d_${p-1}_tf`,_=[];for(let T=0;T<4;T++)T===0?_.push(a.texture(d)):_.push(a.texture(d+`${T}`));for(let T=0;T<4;T++){let R=T===0?`conv2d_${p}_tf`:`conv2d_${p}_tf${T}`,E=new h.default(_,a.texture(R,{format:m.RGBA32F}),l[R]);E.framebuffer=a.framebuffer(`${R}_fb`,[R]),s.push(E)}}for(let p=0;p<3;p++){let d=[],_=[],T=[],R=[];for(let k=0;k<7;k++){let A=k===0?"conv2d_tf":`conv2d_${k}_tf`;d.push(a.texture(A)),_.push(a.texture(A+"1")),T.push(a.texture(A+"2")),R.push(a.texture(A+"3"))}let E=p===0?"conv2d_last_tf":`conv2d_last_tf${p}`,C=new t.default(d,a.texture(`conv2d_last_${p}_pt1`,{format:m.RGBA32F}),l[E],0);C.framebuffer=a.framebuffer(`conv2d_last_${p}_pt1_fb`,[`conv2d_last_${p}_pt1`]),s.push(C);let y=new t.default(_,a.texture(`conv2d_last_${p}_pt2`,{format:m.RGBA32F}),l[E],1);y.framebuffer=a.framebuffer(`conv2d_last_${p}_pt2_fb`,[`conv2d_last_${p}_pt2`]),s.push(y);let L=new t.default(T,a.texture(`conv2d_last_${p}_pt3`,{format:m.RGBA32F}),l[E],2);L.framebuffer=a.framebuffer(`conv2d_last_${p}_pt3_fb`,[`conv2d_last_${p}_pt3`]),s.push(L);let D=new t.default(R,a.texture(`conv2d_last_${p}_pt4`,{format:m.RGBA32F}),l[E],3);D.framebuffer=a.framebuffer(`conv2d_last_${p}_pt4_fb`,[`conv2d_last_${p}_pt4`]),s.push(D);let S=new e.default([a.texture(`conv2d_last_${p}_pt1`),a.texture(`conv2d_last_${p}_pt2`),a.texture(`conv2d_last_${p}_pt3`),a.texture(`conv2d_last_${p}_pt4`)],a.texture(E,{format:m.RGBA32F}),l[E]);S.framebuffer=a.framebuffer(`${E}_fb`,[E]),s.push(S)}let g=a.texture("output",{format:m.RGBA,width:2*a.resolution.width,height:2*a.resolution.height}),w=new r.default([a.texture("conv2d_last_tf"),a.texture("conv2d_last_tf1"),a.texture("conv2d_last_tf2"),x],g);return w.framebuffer=a.framebuffer("output_fb",["output"]),s.push(w),s}async feedForward(s){await super.feedForward(s),this.layers.length>0&&(this.layers[this.layers.length-1].inputTextures[3]=this.context.input),this.layers.length>3&&(this.layers[0].inputTextures[0]=this.context.input,this.layers[1].inputTextures[0]=this.context.input,this.layers[2].inputTextures[0]=this.context.input,this.layers[3].inputTextures[0]=this.context.input)}}f.default=n},749(v,f,c){let u=c(472),i=c(805),h=c(261),t=c(232),e=c(51),r=c(300);class n extends u.default{constructor(s){super(s)}model(){let s=[],l=this.weights.layers,a=this.context,m=a.gl,x=a.texture("input",{format:m.RGBA}),g=new i.default([x],a.texture("conv2d_tf",{format:m.RGBA32F}),l.conv2d_tf);g.framebuffer=a.framebuffer("conv2d_tf_fb",["conv2d_tf"]),s.push(g);let w=new i.default([x],a.texture("conv2d_tf1",{format:m.RGBA32F}),l.conv2d_tf1);w.framebuffer=a.framebuffer("conv2d_tf1_fb",["conv2d_tf1"]),s.push(w);for(let _=1;_<7;_++){let T=_===1?"conv2d_tf":`conv2d_${_-1}_tf`,R=new h.default([a.texture(T),a.texture(T+"1")],a.texture(`conv2d_${_}_tf`,{format:m.RGBA32F}),l[`conv2d_${_}_tf`]);R.framebuffer=a.framebuffer(`conv2d_${_}_tf_fb`,[`conv2d_${_}_tf`]),s.push(R);let E=new h.default([a.texture(T),a.texture(T+"1")],a.texture(`conv2d_${_}_tf1`,{format:m.RGBA32F}),l[`conv2d_${_}_tf1`]);E.framebuffer=a.framebuffer(`conv2d_${_}_tf1_fb`,[`conv2d_${_}_tf1`]),s.push(E)}for(let _=0;_<3;_++){let T=[],R=[];for(let D=0;D<7;D++){let S=D===0?"conv2d_tf":`conv2d_${D}_tf`;T.push(a.texture(S)),R.push(a.texture(S+"1"))}let E=_===0?"conv2d_last_tf":`conv2d_last_tf${_}`,C=new t.default(T,a.texture(`conv2d_last_${_}_pt1`,{format:m.RGBA32F}),l[E],!0);C.framebuffer=a.framebuffer(`conv2d_last_${_}_pt1_fb`,[`conv2d_last_${_}_pt1`]),s.push(C);let y=new t.default(R,a.texture(`conv2d_last_${_}_pt2`,{format:m.RGBA32F}),l[E],!1);y.framebuffer=a.framebuffer(`conv2d_last_${_}_pt2_fb`,[`conv2d_last_${_}_pt2`]),s.push(y);let L=new e.default([a.texture(`conv2d_last_${_}_pt1`),a.texture(`conv2d_last_${_}_pt2`)],a.texture(E,{format:m.RGBA32F}),l[E]);L.framebuffer=a.framebuffer(`${E}_fb`,[E]),s.push(L)}let p=a.texture("output",{format:m.RGBA,width:2*a.resolution.width,height:2*a.resolution.height}),d=new r.default([a.texture("conv2d_last_tf"),a.texture("conv2d_last_tf1"),a.texture("conv2d_last_tf2"),x],p);return d.framebuffer=a.framebuffer("output_fb",["output"]),s.push(d),s}async feedForward(s){await super.feedForward(s),this.layers.length>0&&(this.layers[this.layers.length-1].inputTextures[3]=this.context.input),this.layers.length>1&&(this.layers[0].inputTextures[0]=this.context.input,this.layers[1].inputTextures[0]=this.context.input)}}f.default=n},472(v,f,c){let u=c(676);f.default=class{constructor(i){this.weights=i,this.context=(0,u.getRuntimeContext)(),this.layers=this.model()}model(){return[]}destroy(){this.layers.forEach(i=>i.destroy()),this.layers=[]}lastLayer(){return this.layers[this.layers.length-1]}async feedForward(i){if(this.context.gl,i){let h=i instanceof ImageBitmap?i:await createImageBitmap(i);this.context.input=this.context.createTextureFromImage("input",h),this.layers.length>0&&(this.layers[0].inputTextures[0]=this.context.input)}this.layers.forEach(h=>{h.run()})}}},791(v,f,c){f.NetworkTilePadding=f.NetworkBytesPerPixel=f.NetworkFragmentUniformVectors=f.NetworkScales=f.NetworkList=f.N_=f.HY=void 0,f.networkArchitecture=function(t){if(Object.prototype.hasOwnProperty.call(f.HY,t))return f.HY[t];throw f.N_.includes(t)?new Error(`Network ${t} is not supported on WebGL; use @websr/websr with WebGPU`):new Error(`Network ${t} is not defined or implemented`)};let u=c(749),i=c(582),h=c(560);f.HY={"websr/cnn-s":"anime4k/cnn-2x-l","websr/cnn-m":"anime4k/cnn-2x-16","realesrgan/x4v3":"realesrgan/x4v3","anime4k/cnn-2x-l":"anime4k/cnn-2x-l","anime4k/cnn-2x-16":"anime4k/cnn-2x-16"},f.N_=["websr/cnn-xs","websr/cnn-l","websr/gan-s","websr/gan-m","sr2/cnn-2x-xs","anime4k/cnn-2x-s","anime4k/cnn-2x-m","anime4k/cnn-2x-28","anime4k/cnn-restore-s","anime4k/cnn-restore-m","anime4k/cnn-restore-l","sb2702/blur-poc"],f.NetworkList={"anime4k/cnn-2x-l":u.default,"anime4k/cnn-2x-16":i.default,"realesrgan/x4v3":h.default},f.NetworkScales={"anime4k/cnn-2x-l":2,"anime4k/cnn-2x-16":2,"realesrgan/x4v3":4},f.NetworkFragmentUniformVectors={"anime4k/cnn-2x-l":146,"anime4k/cnn-2x-16":290,"realesrgan/x4v3":16},f.NetworkBytesPerPixel={"anime4k/cnn-2x-l":368,"anime4k/cnn-2x-16":688,"realesrgan/x4v3":1024},f.NetworkTilePadding={"anime4k/cnn-2x-l":12,"anime4k/cnn-2x-16":12,"realesrgan/x4v3":34}},560(v,f,c){let u=c(472),i=c(201),h=c(691),t=c(38),e=c(811);class r extends u.default{model(){let o=this.context,s=o.gl,l=[],a=o.resolution.width,m=o.resolution.height,x=this.weights.layers,g=o.texture("input",{format:s.RGBA}),w=(0,e.atlasDims)(a,m,3),p=(0,e.atlasDims)(a,m,64),d=(0,e.atlasDims)(a,m,48),_=o.texture("x4v3_input",{width:w.width,height:w.height}),T=o.texture("x4v3_act_a",{width:p.width,height:p.height}),R=o.texture("x4v3_act_b",{width:p.width,height:p.height}),E=o.texture("x4v3_final",{width:d.width,height:d.height}),C=o.texture("output",{width:4*a,height:4*m}),y=new i.default([g],_);y.framebuffer=o.framebuffer("x4v3_input_fb",["x4v3_input"]),l.push(y);for(let A=0;A<x.length-1;A++){let I=A===0?_:A%2==1?T:R,P=A%2==0?T:R,X=A%2==0?"x4v3_act_a":"x4v3_act_b",M=new h.default([I],P,x[A]);M.framebuffer=o.framebuffer(`${X}_fb`,[X]),l.push(M)}let L=x.length-1,D=(L-1)%2==0?T:R,S=new h.default([D],E,x[L]);S.framebuffer=o.framebuffer("x4v3_final_fb",["x4v3_final"]),l.push(S);let k=new t.default([E,g],C);return k.framebuffer=o.framebuffer("output_fb",["output"]),l.push(k),l}async feedForward(o){await super.feedForward(o),this.layers.length>0&&this.context.input&&(this.layers[0].inputTextures[0]=this.context.input,this.lastLayer().inputTextures[1]=this.context.input)}}f.default=r},697(v,f,c){let u=c(676),i=c(381),h=c(737),t=c(959),e=c(185);f.default=class{constructor(r,n=!1,o,s=0){if(this.context=(0,u.getRuntimeContext)(),this.network=r,this.flipY=n,this.nominalTile=o??this.context.processResolution,this.padding=s,this.tiles=this.calculateTileGrid(),this.needsDownscale()){let l=this.context.scale,a=this.context.canvasResolution.width*l,m=this.context.canvasResolution.height*l,x=this.context.texture("upscaled_intermediate",{width:a,height:m,format:this.stitchFormat()});this.downscaleLayer=new i.default(x,a,m,n),this.downscaleLayer.defaultSetup()}console.log(`[WebSRWebGL]: Configured with ${this.tiles.length} tile(s)`)}setFlipY(r){this.flipY=r,this.passthrough&&(this.passthrough.flipY=r),this.downscaleLayer&&(this.downscaleLayer.flipY=r)}needsDownscale(){let r=this.context.scale,n=this.context.outputResolution;return n.width!==this.context.canvasResolution.width*r||n.height!==this.context.canvasResolution.height*r}needsResample(r){return(0,e.getSourceWidth)(r)!==this.context.canvasResolution.width||(0,e.getSourceHeight)(r)!==this.context.canvasResolution.height}isTiling(){return this.tiles.length>1}stitchFormat(){let r=this.context.gl;return this.padding>0?r.RGBA32F:r.RGBA}calculateTileGrid(){let r=[],n=this.nominalTile.width,o=this.nominalTile.height,s=this.context.canvasResolution.width,l=this.context.canvasResolution.height,a=this.padding,m=Math.min(this.context.processResolution.width,s),x=Math.min(this.context.processResolution.height,l);for(let g=0;g<l;g+=o)for(let w=0;w<s;w+=n){let p=Math.min(n,s-w),d=Math.min(o,l-g),_=Math.min(Math.max(0,w-a),s-m),T=Math.min(Math.max(0,g-a),l-x);r.push({srcX:w,srcY:g,dstX:w,dstY:g,width:p,height:d,pSrcX:_,pSrcY:T,pWidth:m,pHeight:x,innerX:w-_,innerY:g-T})}return r}async render(r,n){this.needsResample(r)||this.isTiling()?await this.renderTiled(r,n):await this.renderSingle(r,n),this.downscaleLayer&&this.downscaleLayer.run()}gpuDone(){let r=this.context.gl,n=r.fenceSync(r.SYNC_GPU_COMMANDS_COMPLETE,0);return n?(r.flush(),new Promise(o=>{let s=()=>{let l=r.clientWaitSync(n,0,0);l===r.ALREADY_SIGNALED||l===r.CONDITION_SATISFIED||l===r.WAIT_FAILED?(r.deleteSync(n),o()):setTimeout(s,4)};s()})):Promise.resolve()}async renderSingle(r,n){let o=r instanceof ImageBitmap?r:await createImageBitmap(r);this.context.activeTileResolution=this.context.processResolution,await this.network.feedForward(o);let s=this.context.textures.output;this.downscaleLayer?this.blitToIntermediate(s):(this.passthrough||(this.passthrough=(0,u.withContext)(this.context,()=>new h.default(s,this.flipY)),this.passthrough.defaultSetup()),this.passthrough.inputTextures[0]=s,this.passthrough.run()),n&&(await this.gpuDone(),n(1,1))}async renderTiled(r,n){let o=this.context.gl,s=this.context.scale,l=r instanceof ImageBitmap?r:await createImageBitmap(r),a=this.context.canvasResolution.width,m=this.context.canvasResolution.height,x;this.needsResample(l)?(this.resampler||(this.resampler=new t.default(this.context)),x=this.resampler.run(l,a,m)):x=this.context.createTextureFromSource("full_input",l,a,m),this.fullInputFBO||(this.fullInputFBO=o.createFramebuffer()),o.bindFramebuffer(o.FRAMEBUFFER,this.fullInputFBO),o.framebufferTexture2D(o.FRAMEBUFFER,o.COLOR_ATTACHMENT0,o.TEXTURE_2D,x,0);let g=this.context.texture("input",{format:o.RGBA}),w;this.tileInputFBO||(this.tileInputFBO=o.createFramebuffer()),o.bindFramebuffer(o.FRAMEBUFFER,this.tileInputFBO),o.framebufferTexture2D(o.FRAMEBUFFER,o.COLOR_ATTACHMENT0,o.TEXTURE_2D,g,0),w=this.downscaleLayer?this.context.textures.upscaled_intermediate:this.context.texture("stitched_output",{width:a*s,height:m*s,format:this.stitchFormat()}),this.stitchTargetFBO||(this.stitchTargetFBO=o.createFramebuffer()),o.bindFramebuffer(o.FRAMEBUFFER,this.stitchTargetFBO),o.framebufferTexture2D(o.FRAMEBUFFER,o.COLOR_ATTACHMENT0,o.TEXTURE_2D,w,0),this.tileOutputFBO||(this.tileOutputFBO=o.createFramebuffer());for(let p=0;p<this.tiles.length;p++){let d=this.tiles[p];o.bindFramebuffer(o.READ_FRAMEBUFFER,this.fullInputFBO),o.bindFramebuffer(o.DRAW_FRAMEBUFFER,this.tileInputFBO),o.blitFramebuffer(d.pSrcX,d.pSrcY,d.pSrcX+d.pWidth,d.pSrcY+d.pHeight,0,0,d.pWidth,d.pHeight,o.COLOR_BUFFER_BIT,o.NEAREST),this.context.input=g,this.context.activeTileResolution={width:d.pWidth,height:d.pHeight},await this.network.feedForward();let _=this.context.textures.output;o.bindFramebuffer(o.FRAMEBUFFER,this.tileOutputFBO),o.framebufferTexture2D(o.FRAMEBUFFER,o.COLOR_ATTACHMENT0,o.TEXTURE_2D,_,0),o.bindFramebuffer(o.READ_FRAMEBUFFER,this.tileOutputFBO),o.bindFramebuffer(o.DRAW_FRAMEBUFFER,this.stitchTargetFBO),o.blitFramebuffer(d.innerX*s,d.innerY*s,(d.innerX+d.width)*s,(d.innerY+d.height)*s,d.dstX*s,d.dstY*s,(d.dstX+d.width)*s,(d.dstY+d.height)*s,o.COLOR_BUFFER_BIT,o.NEAREST),n&&(await this.gpuDone(),n(p+1,this.tiles.length))}this.downscaleLayer||(this.passthrough||(this.passthrough=(0,u.withContext)(this.context,()=>new h.default(w,this.flipY)),this.passthrough.defaultSetup()),this.passthrough.inputTextures[0]=w,this.passthrough.run())}cleanup(){let r=this.context.gl;this.fullInputFBO&&r.deleteFramebuffer(this.fullInputFBO),this.tileInputFBO&&r.deleteFramebuffer(this.tileInputFBO),this.tileOutputFBO&&r.deleteFramebuffer(this.tileOutputFBO),this.stitchTargetFBO&&r.deleteFramebuffer(this.stitchTargetFBO),this.fullInputFBO=void 0,this.tileInputFBO=void 0,this.tileOutputFBO=void 0,this.stitchTargetFBO=void 0,this.resampler&&this.resampler.cleanup(),this.resampler=void 0,this.passthrough&&this.passthrough.destroy(),this.passthrough=void 0,this.downscaleLayer&&this.downscaleLayer.destroy(),this.downscaleLayer=void 0}blitToIntermediate(r){let n=this.context.gl,o=this.context.scale,s=this.context.canvasResolution.width*o,l=this.context.canvasResolution.height*o;this.tileOutputFBO||(this.tileOutputFBO=n.createFramebuffer()),n.bindFramebuffer(n.FRAMEBUFFER,this.tileOutputFBO),n.framebufferTexture2D(n.FRAMEBUFFER,n.COLOR_ATTACHMENT0,n.TEXTURE_2D,r,0),this.stitchTargetFBO||(this.stitchTargetFBO=n.createFramebuffer());let a=this.context.textures.upscaled_intermediate;n.bindFramebuffer(n.FRAMEBUFFER,this.stitchTargetFBO),n.framebufferTexture2D(n.FRAMEBUFFER,n.COLOR_ATTACHMENT0,n.TEXTURE_2D,a,0),n.bindFramebuffer(n.READ_FRAMEBUFFER,this.tileOutputFBO),n.bindFramebuffer(n.DRAW_FRAMEBUFFER,this.stitchTargetFBO),n.blitFramebuffer(0,0,s,l,0,0,s,l,n.COLOR_BUFFER_BIT,n.NEAREST)}}},676(v,f){let c;f.withContext=function(u,i){let h=c;c=u;try{return i()}finally{c=h}},f.getRuntimeContext=function(){if(!c)throw new Error("WebSRWebGL: layers must be constructed inside withContext()");return c}},185(v,f){function c(t){return typeof HTMLVideoElement<"u"&&t instanceof HTMLVideoElement}function u(t){return typeof HTMLImageElement<"u"&&t instanceof HTMLImageElement}function i(t){return typeof ImageBitmap<"u"&&t instanceof ImageBitmap}function h(t){return typeof VideoFrame<"u"&&t instanceof VideoFrame}f.getGPUTier=function(t){if(!t)return 1;let e=t.tier;return e?(t.isMobile&&(e=Math.max(e-1,1)),e):1},f.getSourceWidth=function(t){return c(t)?t.videoWidth:u(t)?t.naturalWidth:h(t)?t.displayWidth:i(t)?t.width:0},f.getSourceHeight=function(t){return c(t)?t.videoHeight:u(t)?t.naturalHeight:h(t)?t.displayHeight:i(t)?t.height:0}},849(v,f){f.parseAnime4KWeights=i,f.parseX4VWeights=h,f.parseBinaryWeights=function(t){if(t.byteLength<4)throw new Error("parseBinaryWeights: file too short");let e=new DataView(t).getUint32(0,!0);if(e===c)return i(t);if(e===u)return h(t);throw e===5525077?new Error("parseBinaryWeights: UNT weights (websr/gan-*) are not supported on WebGL; use @websr/websr with WebGPU"):new Error(`parseBinaryWeights: unknown magic 0x${e.toString(16)} (expected A4K or X4V)`)};let c=4928577,u=5649496;function i(t){let e=new DataView(t),r=e.getUint32(0,!0);if(r!==c)throw new Error(`parseAnime4KWeights: unknown magic 0x${r.toString(16)} (expected A4K\\0)`);let n=e.getUint32(4,!0);if(n!==1)throw new Error(`parseAnime4KWeights: unsupported version ${n}`);let o=e.getUint32(8,!0),s=new TextDecoder,l={},a=12;for(let m=0;m<o;m++){let x=e.getUint32(a,!0);a+=4;let g=s.decode(new Uint8Array(t,a,x));a+=x;let w=e.getUint32(a,!0);a+=4;let p=e.getUint32(a,!0);a+=4;let d=new Float32Array(t.slice(a,a+4*w));a+=4*w;let _=new Float32Array(t.slice(a,a+4*p));a+=4*p,l[g]={weights:d,bias:_}}return{name:"",layers:l}}function h(t){let e=new DataView(t),r=0,n=e.getUint32(r,!0);if(r+=4,n!==u)throw new Error(`parseX4VWeights: unknown magic 0x${n.toString(16)} (expected X4V\\0)`);let o=e.getUint32(r,!0);if(r+=4,o!==1)throw new Error(`parseX4VWeights: unsupported version ${o}`);let s=e.getUint32(r,!0);r+=4,r+=4;let l=new TextDecoder,a=[];for(let m=0;m<s;m++){let x=e.getUint32(r,!0);r+=4;let g=l.decode(new Uint8Array(t,r,x));r+=x;let w=e.getUint32(r,!0);r+=4;let p=e.getUint32(r,!0);r+=4;let d=e.getUint32(r,!0);r+=4;let _=e.getUint32(r,!0);r+=4;let T=e.getUint32(r,!0);r+=4;let R=e.getUint32(r,!0);r+=4;let E=new Float32Array(t.slice(r,r+4*_));r+=4*_;let C=new Float32Array(t.slice(r,r+4*T));r+=4*T;let y=R>0?new Float32Array(t.slice(r,r+4*R)):void 0;r+=4*R,a.push({name:g,type:w===1?"conv_prelu":"conv",in_channels:p,out_channels:d,in_vec4s:Math.ceil(p/4),out_vec4s:Math.ceil(d/4),matrices:E,bias:C,alpha:y})}return{version:o,layers:a}}}};let b={};function U(v){let f=b[v];if(f!==void 0)return f.exports;let c=b[v]={exports:{}};return F[v](c,c.exports,U),c.exports}let B={};return(()=>{let v=B,f=U(311),c=U(697),u=U(791),i=U(185),h=U(849),t=U(676);class e{constructor(n){var o;this.tilePadding=0,this.initialized=!1;let s=(0,u.networkArchitecture)(n.network_name),l=(o=n.gl)!==null&&o!==void 0?o:e.initWebGL(n.canvas);if(!l)throw new Error("WebSRWebGL: WebGL2 with EXT_color_buffer_float is not available");if(n.gl&&n.gl.canvas!==n.canvas)throw new Error("WebSRWebGL: `gl` must be the WebGL2 context of `canvas` (use WebSRWebGL.initWebGL(canvas))");if(!l.getExtension("EXT_color_buffer_float"))throw new Error("WebSRWebGL: EXT_color_buffer_float is not available");e.checkNetwork(l,n.network_name,s),e.checkWeights(n.network_name,s,n.weights),this.params=Object.assign(Object.assign({},n),{gl:l}),this.gl=l,this.canvas=n.canvas,this.tier=(0,i.getGPUTier)(n.tier),this.scale=u.NetworkScales[s],n.resolution&&this.setup(this.networkInputResolution(n.resolution.width,n.resolution.height))}get resolution(){return this.canvasResolution}get architecture(){return(0,u.networkArchitecture)(this.params.network_name)}networkInputResolution(n,o){let s=this.params.inputScale&&this.params.inputScale>0?this.params.inputScale:1;return{width:Math.max(1,Math.round(n/s)),height:Math.max(1,Math.round(o/s))}}setup(n){this.cleanupAll(),this.canvasResolution=n,this.planTiles(n),this.initialize()}initialize(){var n;if(!this.processResolution||!this.canvasResolution)throw new Error("Cannot initialize without resolution");let o=this.architecture,s=this.context=new f.default(this.gl,this.processResolution,this.canvasResolution,this.canvas,this.scale,(n=this.params.debug)!==null&&n!==void 0&&n,this.params.outputResolution);this.network=(0,t.withContext)(s,()=>new u.NetworkList[o](this.params.weights)),this.network.layers.forEach(l=>{l.defaultSetup()}),this.renderer=(0,t.withContext)(s,()=>{var l;return new c.default(this.network,(l=this.params.flipY)!==null&&l!==void 0&&l,this.nominalTileResolution,this.tilePadding)}),this.initialized=!0}planTiles(n){let o=this.architecture,s=e.computeMaxTilePixels(o,this.tier),l=this.gl.getParameter(this.gl.MAX_TEXTURE_SIZE),a=Math.floor(l/this.scale),m=e.computeOptimalGrid(n.width,n.height,s,a),x=u.NetworkTilePadding[o],g=m,w=m,p=d=>d.width<n.width||d.height<n.height;if(x>0&&p(g)){let d=T=>Math.min(T.width+2*x,n.width)*Math.min(T.height+2*x,n.height),_=g.width*g.height/d(g);g=e.computeOptimalGrid(n.width,n.height,Math.max(1,Math.floor(s*_)),Math.max(1,a-2*x)),w=p(g)?{width:Math.min(g.width+2*x,n.width),height:Math.min(g.height+2*x,n.height)}:g}this.nominalTileResolution=g,this.tilePadding=x,this.processResolution=w}static initWebGL(n){let o;if(n)o=n;else if(typeof OffscreenCanvas<"u")o=new OffscreenCanvas(1,1);else{if(typeof document>"u")return!1;o=document.createElement("canvas")}let s=o.getContext("webgl2",{preserveDrawingBuffer:!0});return!!s&&!!s.getExtension("EXT_color_buffer_float")&&s}static supportsNetwork(n,o){try{let s=(0,u.networkArchitecture)(n),l=o??e.initWebGL();return!!l&&(e.checkNetwork(l,n,s),!0)}catch{return!1}}static checkNetwork(n,o,s){let l=u.NetworkFragmentUniformVectors[s],a=n.getParameter(n.MAX_FRAGMENT_UNIFORM_VECTORS);if(a<l)throw new Error(`Network ${o} needs ${l} fragment uniform vectors but this GPU's WebGL2 allows ${a} (MAX_FRAGMENT_UNIFORM_VECTORS); use a smaller network such as websr/cnn-s, or @websr/websr with WebGPU`)}static checkWeights(n,o,s){let l=s&&s.layers,a=!1,m="";if(o==="realesrgan/x4v3")a=Array.isArray(l)&&l.length>0,m="X4V weights (weights/realesrgan/x4v3.bin, via WebSRWebGL.parseBinaryWeights)";else{let x=o==="anime4k/cnn-2x-l"?576:1152,g=l&&!Array.isArray(l)&&l.conv2d_1_tf;a=!!g&&!!g.weights&&g.weights.length===x,m=o==="anime4k/cnn-2x-l"?"Anime4K-format weights for the CNN-2x-L architecture (weights/websr/cnn-s.bin or weights/anime4k/cnn-2x-l-*.json)":"Anime4K-format weights for the 16-channel architecture (weights/websr/cnn-m.bin)"}if(!a)throw new Error(`Weights don't match network ${n}: expected ${m}`)}static computeMaxTilePixels(n,o=1){let s=u.NetworkBytesPerPixel[n],l=1e8;return l=o==3?1e9:o==2?25e7:o==1?1e8:5e7,Math.floor(l/s)}static computeOptimalGrid(n,o,s,l=1/0){if(n*o<=s&&n<=l&&o<=l)return{width:n,height:o};let a=n,m=o;for(let x=1;x<=n;x++){let g=Math.ceil(n/x);if(g>l)continue;let w=Math.min(Math.floor(s/g),l);if(w<=0)break;let p=Math.ceil(o/w),d=Math.ceil(o/p);if(g*d<=s&&d<=l&&x*p<a*m&&(a=x,m=p),p===1)break}return{width:Math.ceil(n/a),height:Math.ceil(o/m)}}async render(n,o){if(!n)throw new Error("render() requires a source parameter");let s=this.networkInputResolution((0,i.getSourceWidth)(n),(0,i.getSourceHeight)(n));this.initialized&&this.canvasResolution&&s.width===this.canvasResolution.width&&s.height===this.canvasResolution.height||this.setup(s),await this.renderer.render(n,o)}cleanupAll(){this.renderer&&(this.renderer.cleanup(),this.renderer=void 0),this.network&&(this.network.destroy(),this.network=void 0),this.context&&(this.context.cleanup(),this.context=void 0),this.initialized=!1}switchNetwork(n,o){let s=(0,u.networkArchitecture)(n);e.checkNetwork(this.gl,n,s),e.checkWeights(n,s,o),this.params=Object.assign(Object.assign({},this.params),{network_name:n,weights:o}),this.scale=u.NetworkScales[s],this.canvasResolution&&this.setup(this.canvasResolution)}setOutputResolution(n){this.params=Object.assign(Object.assign({},this.params),{outputResolution:n}),this.canvasResolution&&this.setup(this.canvasResolution)}setInputScale(n){this.params=Object.assign(Object.assign({},this.params),{inputScale:n}),this.cleanupAll()}setFlipY(n){this.params=Object.assign(Object.assign({},this.params),{flipY:n}),this.renderer&&this.renderer.setFlipY(n)}readPixels(){let n=this.gl,o=this.canvas.width,s=this.canvas.height;n.bindFramebuffer(n.FRAMEBUFFER,null);let l=new Uint8Array(o*s*4);return n.readPixels(0,0,o,s,n.RGBA,n.UNSIGNED_BYTE,l),l}async destroy(){this.cleanupAll()}}e.parseBinaryWeights=h.parseBinaryWeights,e.parseAnime4KWeights=h.parseAnime4KWeights,e.parseX4VWeights=h.parseX4VWeights,v.default=e})(),B=B.default,B})())});var Z=q(G());var export_default=Z.default;export{export_default as default};
