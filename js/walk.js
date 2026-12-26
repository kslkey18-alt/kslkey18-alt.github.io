/* 湖边山谷的底片都是作品自己的引擎拍的，每张带着每一点的远近。
   这里把底片按远近立起来，镜头就能在相邻两张之间真的往前走；水面、枝叶、瀑布另有记号，会自己动。
   换一处风景时由远到近地化开。花瓣、落叶、雨雪是现场算的，会被树和房子挡住。WebGL 2，没有用别的库 */
window.Walk = (() => {
  const HEAD = '#version 300 es\nprecision highp float;precision highp int;precision highp sampler2D;\n', D = Math.PI / 180;
  const MESH_V = HEAD + `uniform sampler2D uD;uniform ivec4 uG;uniform vec3 uKc,uVc;uniform mat3 uKr,uVr;uniform vec4 uT,uJ;out vec2 q;out vec2 zz;
void main(){int n=uG.x+2;ivec2 c=ivec2(gl_VertexID%n,gl_VertexID/n)-1,k=clamp(c,ivec2(0),uG.xy-1);float d=texelFetch(uD,ivec2(k.x+uG.z,k.y),0).r;
  q=(vec2(k)+.5)/vec2(uG.xy);if(c.x<0)q.x=-.2;else if(c.x>=uG.x)q.x=1.2;if(c.y<0)q.y=-.2;else if(c.y>=uG.y)q.y=1.2;
  vec3 r=normalize(vec3((q.x*2.-1.)*uT.x+uJ.x,(1.-q.y*2.)*uT.y+uJ.y,1.)),e;float s=min(1.2/max(d*d,1e-7),6000.);e=(uKc+uKr*r*s-uVc)*uVr;zz=vec2(r.z*s,e.z);
  gl_Position=vec4((e.x-uJ.z*e.z)/uT.z,(e.y-uJ.w*e.z)/uT.w,e.z*1.00001-.2,e.z);}`;
  const MESH_F = HEAD + `uniform sampler2D uC,uD;uniform ivec4 uG;uniform vec4 uS;in vec2 q,zz;layout(location=0)out vec4 c;layout(location=1)out vec4 m;
float at(vec2 u){return texture(uD,(clamp(u*vec2(uG.xy),vec2(.5),vec2(uG.xy)-.5)+vec2(uG.z,0.))/vec2(textureSize(uD,0))).r;}
void main(){vec2 x=dFdx(q)*uS.xy,y=dFdy(q)*uS.xy,e=uS.zw;float a=dot(x,x),b=dot(y,y),g=dot(x,y),s=sqrt(max(0.,(a+b)*.5-sqrt((a-b)*(a-b)*.25+g*g)))*zz.x/max(zz.y,.05); // s：这一点被拉伸了多少
  float k=smoothstep(.30,.80,s),k2=smoothstep(.10,.40,s);vec2 g2=vec2(uG.xy)*.5,z=vec2(textureSize(uD,0)),p=q;
  if(k2<.95){vec2 t=1./vec2(uG.xy);vec2 v=vec2(at(q+vec2(t.x*2.,0.))-at(q-vec2(t.x*2.,0.)),at(q+vec2(0.,t.y*2.))-at(q-vec2(0.,t.y*2.)));p-=v/max(length(v),1e-4)*t*4.*(1.-k2)*step(.004,length(v));} // 被近处的东西挡过、两张都没拍到的缝，用后面的景补；缝很窄时直接拉过去，看不出来
  vec4 oa=texture(uC,p);vec3 o=oa.rgb,n=texture(uC,p+vec2(e.x,0.)).rgb+texture(uC,p-vec2(e.x,0.)).rgb+texture(uC,p+vec2(0.,e.y)).rgb+texture(uC,p-vec2(0.,e.y)).rgb;o=clamp(o+(o*4.-n)*.16,0.,1.);
  vec2 h=clamp(q,vec2(0.),vec2(1.))*(g2-1.)+.5;float w=texture(uD,(h+vec2(uG.z+uG.x,0.))/z).r,l=texture(uD,(h+vec2(uG.z+uG.x,uG.y/2))/z).r;vec2 b2=min(q,1.-q);float r=smoothstep(0.,.03,min(b2.x,b2.y));
  c=vec4(o,(.004+.996*r)*(.02+.98*k));m=vec4(sqrt(clamp(1.2/zz.y,0.,1.)),w,l,uG.w>0?0.:oa.a*r);}`;
  const FULL_V = HEAD + `out vec2 uv;void main(){uv=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(uv*2.-1.,0.,1.);}`;
  const COMP_F = HEAD + `uniform sampler2D uA,uB,uC,uD,uAm,uBm,uCm,uDm;uniform vec4 uP,uV,uF0,uF1,uK,uR;uniform float uL,uN;in vec2 uv;out vec4 o;
float h1(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1.,0.)),f.x),mix(h1(i+vec2(0.,1.)),h1(i+vec2(1.,1.)),f.x),f.y);}
vec3 scene(sampler2D a,sampler2D b,sampler2D am,sampler2D bm,float t,vec4 F,out float z,out float h0){t=clamp(t,.06,.94);float T=uP.w,qa=texture(a,uv).a*(1.-t),qb=texture(b,uv).a*t,w=smoothstep(.12,.88,qb/max(qa+qb,1e-5));vec4 m=mix(texture(am,uv),texture(bm,uv),w);
  z=m.r;h0=m.a;float d=min(1.2/max(z*z,1e-6),900.);vec2 p=vec2((uv.x-.5)*2.*uV.x*d,d),f=vec2(0.);
  float k=smoothstep(.5,.6,m.g)*F.x;if(k>0.)f+=vec2(sin(p.x*2.1+p.y*1.3+T*1.7)+sin(p.y*2.9-p.x*1.3-T*2.1)+vn(p*1.7+T*.6)*2.-1.,(sin(p.y*3.7-T*2.6+p.x*.8)+vn(p*2.3-T*.7)*2.-1.)*1.3)*k*.0022/(1.+d*.05); // 水面
  f.x+=((sin(T*1.9+p.x*1.1+p.y*.6)*.55+sin(T*3.7+p.x*2.7)*.25)+vn(p*.12-vec2(T*.42,T*.17))*2.-1.)*m.b*F.y*.0030*(.22+z*1.5); // 一阵阵的风
  vec3 c;if(F.w>1.5){vec3 e=mix(texture(a,uv).rgb,texture(b,uv).rgb,w);float hot=smoothstep(.72,.98,e.r)*smoothstep(.12,.4,e.r-e.b);f+=vec2(vn(vec2(uv.x*70.,uv.y*46.-T*3.4))-.5,vn(vec2(uv.x*52.+9.,uv.y*40.-T*4.2))-.5)*.011*hot;}
  c=mix(texture(a,uv+f).rgb,texture(b,uv+f).rgb,w);
  if(F.w>.5&&F.w<1.5){float v=smoothstep(.18,.30,m.g)*(1.-smoothstep(.44,.52,m.g));if(v>0.){float h=T*1.15;vec2 g=vec2(fract(h),fract(h+.5));vec3 s=vec3(0.);for(int i=0;i<2;i++){float r=i==0?g.x:g.y;vec2 u=uv+vec2((vn(vec2(uv.x*60.,uv.y*22.+T*3.))-.5)*.004,(r-.5)*.055);float n=mix(texture(am,u).g,texture(bm,u).g,w);n=smoothstep(.18,.30,n)*(1.-smoothstep(.44,.52,n));s+=mix(c,mix(texture(a,u).rgb,texture(b,u).rgb,w),n)*(1.-abs(r*2.-1.));}c=mix(c,s,v);}} // 瀑布一直往下淌
if(F.z>0.){vec2 r=vec2((uv.x-.5)*uV.x*22.,uv.y);float n=vn(vec2(r.x+T*.16,r.y*9.-T*.03))*.6+vn(vec2(r.x*2.3-T*.12,r.y*21.))*.4;c=mix(c,vec3(.68,.80,.83),smoothstep(.36,.84,n)*smoothstep(.34,.44,r.y)*smoothstep(.66,.52,r.y)*F.z*smoothstep(.24,.13,z));} // 湖上的雾
  if(F.w>1.5){float g=vn(vec2(T*6.5,3.))*.62+vn(vec2(T*15.,9.))*.38-.5;c*=1.+g*(F.w>2.5?.05:.34)*clamp((c.r-c.b)*2.2,0.,1.);if(F.w<2.5&&z<.012)c*=1.+(h1(floor(gl_FragCoord.xy/3.)+floor(T*7.))-.5)*.7*smoothstep(.45,.75,c.b);} // 火光和星星
  return c;}
void main(){float z,y,h0,h1_,al=1.-uN;vec3 c=scene(uA,uB,uAm,uBm,uP.x,uF0,z,h0);c=c*(1.+uL*1.5)+uL*vec3(.09,.10,.14)*(z<.012?1.:.35);
  if(uP.z>0.){vec3 d=scene(uC,uD,uCm,uDm,uP.y,uF1,y,h1_);float h=.06+.66*smoothstep(0.,.8,max(z*(1.-uN),y))+(vn(uv*vec2(7.,7.*uV.w))*.55+vn(uv*vec2(24.,24.*uV.w))*.45)*.24,e=smoothstep(h-.07,h+.07,uP.z*1.12);c=mix(mix(c,d,e),d,uN)+vec3(1.,.84,.55)*e*(1.-e)*mix(.55,1.3,uN);h0=mix(h0,h1_,max(e,uN));al=mix(1.,e,uN);}
  if(uK.z>0.){vec2 p=gl_FragCoord.xy*uR.zw,g=(uK.zw-uK.xy)*.5-uR.x,q=abs(p-(uK.xy+uK.zw)*.5)-g;float f=length(max(q,0.))+min(max(q.x,q.y),0.)-uR.x,k=smoothstep(.6,-.6,f),s=smoothstep(0.,uR.y,min(p.x-uK.x,uK.z-p.x))*step(uK.y+uR.x,p.y);al*=max(k,h0*s);} // 放在卡片里：圆角以内照画，上沿以外只留近处的树冠和屋顶
  o=vec4(c+(h1(gl_FragCoord.xy+T0())-.5)/255.,1.)*al;}`.replace('T0()', 'fract(uP.w)*61.');
  const BIT_V = HEAD + `uniform vec4 uB,uQ,uW;uniform vec3 uVc,uO,uC0,uC1;uniform mat3 uVr;uniform vec4 uT,uJ;uniform sampler2D uZ;out vec4 k;out vec3 j;
void main(){float i=float(gl_VertexID),T=uB.w;vec3 q=fract(vec3(i*.1031+.17,i*.1030+.31,i*.0973+.73));q+=dot(q,q.yxz+33.33);vec4 h=fract(vec4((q.xxy+q.yzz)*q.zyx,(q.x+q.y)*q.z*3.7));vec3 p,b=uB.xyz;float a=uW.w;
  if(uO.y>-900.){float u=fract(h.y+T*uW.y*(.6+h.w*.8)/b.y);p=uO+vec3((h.x-.5)*b.x*(1.+u*2.),u*b.y,(h.z-.5)*b.z*(1.+u*2.))+vec3(sin(T*1.3+h.x*40.),0.,cos(T*1.1+h.z*40.))*uQ.z*u;a*=(1.-u)*smoothstep(0.,.12,u);} // 从一处冒出来：火星、水汽
  else{p=h.xyz*b+uW.xyz*(.6+h.w*.8)*T+vec3(sin(T*1.1+h.x*40.),sin(T*.7+h.w*30.)*.3,cos(T*.9+h.y*40.))*uQ.z;vec3 f=fract((p-uVc)/b+.5)-.5;p=uVc+f*b;f=abs(f)*2.;a*=smoothstep(1.,.75,max(f.x,max(f.y,f.z)));} // 满天飘的：绕着镜头循环，人往前走它不跟着走
  vec3 e=(p-uVc)*uVr;if(e.z<.4){gl_Position=vec4(2.,2.,2.,1.);gl_PointSize=1.;k=vec4(0.);j=vec3(0.);return;}
  vec2 n=(e.xy/e.z-uJ.zw)/uT.xy;float s=uQ.y*(.7+h.x*.6)/e.z/uT.y*.5*uT.z;a*=smoothstep(-.012,.012,sqrt(min(1.2/length(e),1.))-texture(uZ,n*.5+.5).r)*smoothstep(.4,1.,e.z);gl_Position=vec4(n,0.,1.);gl_PointSize=clamp(s,2.,300.);a*=min(1.,s/2.);if(uQ.w>0.){vec2 f=1.-abs(n);a*=smoothstep(0.,.10,f.x)*smoothstep(0.,.12,f.y);} // 卡片里：飘到画布边上之前先淡掉
  k=vec4(mix(uC0,uC1,h.z),a);j=vec3(uQ.x,h.w*6.28+T*(1.+h.x*2.2)*(h.y>.5?1.:-1.),T*(1.4+h.z*2.4)+h.x*6.28);}`;
  const BIT_F = HEAD + `in vec4 k;in vec3 j;out vec4 o;void main(){vec2 p=gl_PointCoord*2.-1.;float a,l=1.;
  if(j.x<.5){float c=cos(j.y),s=sin(j.y),t=cos(j.z);p=vec2(p.x*c-p.y*s,p.x*s+p.y*c);p.x/=.62*max(abs(t),.16);p.y/=.92;a=1.-smoothstep(.72,1.,length(p));l=.74+.34*t*t;}
  else if(j.x<1.5)a=exp(-dot(p,p)*3.2)*step(length(p),1.);else if(j.x<2.5)a=smoothstep(.055,.0,abs(p.x+p.y*.06))*(1.-p.y*p.y);
  else{a=exp(-dot(p,p)*5.)*step(length(p),1.);o=vec4(k.rgb*k.a*a*(j.x>3.5?1.:.55+.45*sin(j.z*2.)),0.);return;}
  a*=k.a;o=vec4(k.rgb*l*a,a);}`;
  const basis = (yaw, pitch) => { const y = yaw * D, p = pitch * D, s = Math.sin(y), c = Math.cos(y), a = Math.sin(p), b = Math.cos(p); return [c, 0, s, -s * a, b, c * a, s * b, a, -c * b]; };
  return class {
    constructor(cv, { alpha = false, ...S }) {
      this.cv = cv; const g = this.g = cv.getContext('webgl2', { alpha, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance', preserveDrawingBuffer: !!window.__KEEP }); if (!g) throw Error('没有 WebGL 2');
      const par = g.getExtension('KHR_parallel_shader_compile'), P = (v, f) => { const p = g.createProgram(), hs = [[g.VERTEX_SHADER, v], [g.FRAGMENT_SHADER, f]].map(([t, s]) => { const h = g.createShader(t); g.shaderSource(h, s); g.compileShader(h); g.attachShader(p, h); return h; }); g.linkProgram(p); return { p, hs, u: null }; };
      this.mesh = P(MESH_V, MESH_F); this.comp = P(FULL_V, COMP_F); this.bit = P(BIT_V, BIT_F);
      // 着色器在后台编译，编译期间页面照常能滑
      this.ready = (async () => { for (const o of [this.mesh, this.comp, this.bit]) { while (par && !g.isContextLost() && !g.getProgramParameter(o.p, par.COMPLETION_STATUS_KHR)) await new Promise(f => setTimeout(f, 20)); if (!g.getProgramParameter(o.p, g.LINK_STATUS)) throw Error(o.hs.map(h => g.getShaderInfoLog(h)).join('') + g.getProgramInfoLog(o.p)); o.u = {}; for (let i = g.getProgramParameter(o.p, g.ACTIVE_UNIFORMS) - 1; i >= 0; i--) { const n = g.getActiveUniform(o.p, i).name; o.u[n] = g.getUniformLocation(o.p, n); } } return this; })();
      this.empty = g.createVertexArray(); this.ft = []; this.shape(S);
    }
    shape(o) { if (this.s) { this.g.deleteVertexArray(this.s.vao); this.g.deleteBuffer(this.s.ib); } this.s = this.grid(o); this.fw = 0; }
    grid({ W, H, tan, win }) { // 底片的尺寸和视角定了，网格就定了：4 像素一格，外面多一圈。win：裁过的底片，左右上下四条边的正切
      const g = this.g, vao = g.createVertexArray(), GW = W / 4, GH = H / 4, n = GW + 2, m = GH + 2, ix = new Uint32Array((n - 1) * (m - 1) * 6); let k = 0; for (let j = 0; j < m - 1; j++) for (let i = 0; i < n - 1; i++) { const a = j * n + i; ix[k++] = a; ix[k++] = a + n; ix[k++] = a + 1; ix[k++] = a + 1; ix[k++] = a + n; ix[k++] = a + n + 1; }
      const ib = g.createBuffer(); g.bindVertexArray(vao); g.bindBuffer(g.ELEMENT_ARRAY_BUFFER, ib); g.bufferData(g.ELEMENT_ARRAY_BUFFER, ix, g.STATIC_DRAW); g.bindVertexArray(null); return { W, H, GW, GH, vao, ib, count: ix.length, tx: tan * W / H, ty: tan, px: 0, py: 0 };
    }
    tex(src, one) { const g = this.g, t = g.createTexture(); g.bindTexture(g.TEXTURE_2D, t); g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); g.pixelStorei(g.UNPACK_COLORSPACE_CONVERSION_WEBGL, g.NONE); one ? g.texImage2D(g.TEXTURE_2D, 0, g.R8, g.RED, g.UNSIGNED_BYTE, src) : g.texImage2D(g.TEXTURE_2D, 0, g.RGBA8, g.RGBA, g.UNSIGNED_BYTE, src); for (const k of [g.TEXTURE_MIN_FILTER, g.TEXTURE_MAG_FILTER]) g.texParameteri(g.TEXTURE_2D, k, g.LINEAR); for (const k of [g.TEXTURE_WRAP_S, g.TEXTURE_WRAP_T]) g.texParameteri(g.TEXTURE_2D, k, g.CLAMP_TO_EDGE); return t; }
    free(t) { this.g.deleteTexture(t); }
    size(w, h, k = 1) { // k：底片画布比屏幕画布小多少
      const g = this.g; if (this.cv.width !== w || this.cv.height !== h) { this.cv.width = w; this.cv.height = h; } this.cover(w / h);
      const fw = Math.max(2, Math.round(w * k)), fh = Math.max(2, Math.round(h * k)); if (this.fw === fw && this.fh === fh) return; this.fw = fw; this.fh = fh; for (const f of this.ft) if (f) { g.deleteFramebuffer(f.f); f.t.forEach(t => g.deleteTexture(t)); g.deleteRenderbuffer(f.d); } this.ft = [];
    }
    cover(a) { const { W, H, tx, ty } = this.s, b = W / H, f = Walk.OVER; this.lens(a > b ? tx * f : ty * f * a, a > b ? tx * f / a : ty * f); } // 铺满，四边留一点余量给镜头晃动
    lens(vx, vy, ox = 0, oy = 0) { this.vx = vx; this.vy = vy; this.ox = ox; this.oy = oy; }
    target(i) {
      const g = this.g; if (this.ft[i]) return this.ft[i]; const f = g.createFramebuffer(), t = [0, 1].map(() => { const t = g.createTexture(); g.bindTexture(g.TEXTURE_2D, t); g.texStorage2D(g.TEXTURE_2D, 1, g.RGBA8, this.fw, this.fh); for (const n of [g.TEXTURE_MIN_FILTER, g.TEXTURE_MAG_FILTER]) g.texParameteri(g.TEXTURE_2D, n, g.LINEAR); for (const n of [g.TEXTURE_WRAP_S, g.TEXTURE_WRAP_T]) g.texParameteri(g.TEXTURE_2D, n, g.CLAMP_TO_EDGE); return t; }), d = g.createRenderbuffer();
      g.bindFramebuffer(g.FRAMEBUFFER, f); t.forEach((t, k) => g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0 + k, g.TEXTURE_2D, t, 0)); g.drawBuffers([g.COLOR_ATTACHMENT0, g.COLOR_ATTACHMENT1]); g.bindRenderbuffer(g.RENDERBUFFER, d); g.renderbufferStorage(g.RENDERBUFFER, g.DEPTH_COMPONENT24, this.fw, this.fh); g.framebufferRenderbuffer(g.FRAMEBUFFER, g.DEPTH_ATTACHMENT, g.RENDERBUFFER, d); return this.ft[i] = { f, t, d };
    }
    bind(u, unit, t) { const g = this.g; if (!u) return; g.activeTexture(g.TEXTURE0 + unit); g.bindTexture(g.TEXTURE_2D, t); g.uniform1i(u, unit); }
    plate(i, k, cam) { // 底片 k（颜色 c、远近 m、排在第 i 格、拍摄位置 cam），从镜头 cam 看过去，画进第 i 块画布
      const g = this.g, f = this.target(i), { u } = this.mesh, s = k.s || this.s; g.bindFramebuffer(g.FRAMEBUFFER, f.f); g.viewport(0, 0, this.fw, this.fh); g.enable(g.DEPTH_TEST); g.depthFunc(g.LEQUAL); g.disable(g.BLEND); g.clearColor(0, 0, 0, 0); g.clear(g.COLOR_BUFFER_BIT | g.DEPTH_BUFFER_BIT);
      g.useProgram(this.mesh.p); this.bind(u.uC, 0, k.c); this.bind(u.uD, 1, k.m); g.uniform4i(u.uG, s.GW, s.GH, k.i * s.GW * 1.5, k.flat ? 1 : 0); const c = k.cam; g.uniform3f(u.uKc, c[0], c[1], c[2]); g.uniform3f(u.uVc, cam[0], cam[1], cam[2]); g.uniformMatrix3fv(u.uKr, false, basis(c[3], c[4])); g.uniformMatrix3fv(u.uVr, false, basis(cam[3], cam[4]));
      g.uniform4f(u.uT, k.tx || s.tx, k.ty || s.ty, this.vx, this.vy); g.uniform4f(u.uJ, k.px || 0, k.py || 0, this.ox, this.oy); g.uniform4f(u.uS, this.fw * (k.tx || s.tx) / this.vx, this.fh * (k.ty || s.ty) / this.vy, .8 / s.W, .8 / s.H); g.bindVertexArray(s.vao); g.drawElements(g.TRIANGLES, s.count, g.UNSIGNED_INT, 0); g.disable(g.DEPTH_TEST); return f;
    }
    /* s0、s1：{a,b 两块画布, t 在两张之间的位置, f 效果 [水,风,雾,特别]}；d：换到 s1 的进度；flash：闪电
       card：放在卡片里时用，box 卡片在画布里的左下右上，r 圆角，side 两头淡掉多宽，w h 画布多大（都是网页像素），fresh 从一片透明里显出来 */
    show(s0, s1, d, time, flash = 0, card = null) {
      const g = this.g, { u } = this.comp, f0 = s0.f || [0, 0, 0, 0], s = s1 || s0, f1 = s.f || f0; g.bindFramebuffer(g.FRAMEBUFFER, null); g.viewport(0, 0, this.cv.width, this.cv.height); g.disable(g.BLEND); g.useProgram(this.comp.p);
      [s0.a.t[0], s0.b.t[0], s.a.t[0], s.b.t[0], s0.a.t[1], s0.b.t[1], s.a.t[1], s.b.t[1]].forEach((t, i) => this.bind(u[['uA', 'uB', 'uC', 'uD', 'uAm', 'uBm', 'uCm', 'uDm'][i]], i, t)); g.uniform4f(u.uP, s0.t, s.t, s1 ? d : 0, time); g.uniform4f(u.uV, this.vx, this.vy, 0, this.cv.height / this.cv.width); g.uniform4fv(u.uF0, f0); g.uniform4fv(u.uF1, f1); g.uniform1f(u.uL, flash); g.uniform1f(u.uN, card?.fresh ? 1 : 0); g.uniform4fv(u.uK, card ? card.box : [0, 0, 0, 0]); g.uniform4f(u.uR, card?.r || 0, card?.side || 1, card ? card.w / this.cv.width : 1, card ? card.h / this.cv.height : 1); g.bindVertexArray(this.empty); g.drawArrays(g.TRIANGLES, 0, 3);
    }
    /* 一群飘着的东西。o：n 个数 kind 种类 size 大小(米) v 速度 sway 摆幅 box 范围 c0 c1 颜色 at 冒出来的地方 */
    bits(o, cam, z, time, alpha, card = 0) {
      if (alpha < .01) return; const g = this.g, { u } = this.bit; g.bindFramebuffer(g.FRAMEBUFFER, null); g.viewport(0, 0, this.cv.width, this.cv.height); g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA); g.useProgram(this.bit.p); this.bind(u.uZ, 0, z);
      g.uniform4f(u.uB, ...(o.box || [14, 8, 14]), time); g.uniform4f(u.uQ, o.kind, o.size, o.sway || 0, card); g.uniform4f(u.uW, ...o.v, alpha * (o.a ?? 1)); g.uniform3f(u.uVc, cam[0], cam[1], cam[2]); g.uniform3fv(u.uO, o.at || [0, -999, 0]); g.uniform3fv(u.uC0, o.c0); g.uniform3fv(u.uC1, o.c1 || o.c0); g.uniformMatrix3fv(u.uVr, false, basis(cam[3], cam[4])); g.uniform4f(u.uT, this.vx, this.vy, this.cv.height, 0); g.uniform4f(u.uJ, 0, 0, this.ox, this.oy); g.bindVertexArray(this.empty); g.drawArrays(g.POINTS, 0, o.n); g.disable(g.BLEND);
    }
  };
})();
Walk.OVER = .955;
