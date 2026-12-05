/* Black and white waves: live WebGL. Waves.start(canvas, getState)
   state = {speed (animation), travel (-3..3, how fast the waves pass across; negative = backwards), dir (0..360 degrees, direction they travel),
   freq 0..1, soft 0..1 (sharp .. gradient), noise 0..2 (overall noise multiplier), size 0..1 (wiggle), jitter 0..1, color 0..1, hue -180..180} */
(function (root) {
  var VS = "attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}";
  var FS = [
    "#ifdef GL_FRAGMENT_PRECISION_HIGH","precision highp float;","#else","precision mediump float;","#endif",
    "uniform vec2 res;uniform float t;uniform float tj;uniform float tw;uniform float ang;uniform float W;uniform float G;uniform float nm;uniform float F;uniform float A;uniform float jit;uniform float color;uniform float hue;",
    "float h21(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}",
    "float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);",
    " return mix(mix(h21(i),h21(i+vec2(1.,0.)),f.x),mix(h21(i+vec2(0.,1.)),h21(i+vec2(1.,1.)),f.x),f.y);}",
    "vec3 hsv(float h){vec3 k=mod(vec3(5.,3.,1.)+h*6.,6.);return 1.-clamp(min(k,4.-k),0.,1.);}",
    "void main(){",
    " vec2 uv=gl_FragCoord.xy/res; float asp=res.x/res.y; vec2 p=(uv-0.5)*vec2(asp,1.);",
    " vec2 dv=vec2(cos(ang),sin(ang)); float sc=dot(p,dv); float qc=dot(p,vec2(-dv.y,dv.x));",
    " float ph=sc*F*6.28318-tw*1.2;",
    " float wig=A*(sin(qc*5.+t*0.6)+0.6*sin(qc*9.3-t*0.4+sc*3.)+0.4*sin(qc*2.1+sc*7.+t*0.3));",
    " float warp=(vn(vec2(qc*2.5+t*0.15,sc*1.5-t*0.10))*0.65+vn(vec2(qc*5.+t*0.2,sc*3.+t*0.12))*0.35-0.5)*A*2.8;",
    // jitter: line-boil. Noise re-rolls in small steps over time, so the lines tremble. 0 = off.
    " float boil=vn(vec2(qc*22.,sc*26.)+tj*vec2(7.3,3.1));",
    " float jt=jit*2.2*(boil-0.5)+jit*0.6*(vn(vec2(qc*90.,sc*4.)+tj*vec2(3.7,9.1))-0.5);",
    " ph+=nm*(wig+warp+jt);",
    " float sn=sin(ph); float v=mix(smoothstep(-W,W,sn),0.5+0.5*sn,G);",
    " float idx=floor(ph/3.14159);",
    " vec3 tint=hsv(fract(hue+0.04*mod(idx,6.)));",
    " vec3 cc=mix(tint*0.12,mix(tint,vec3(1.),0.5),v);",
    " gl_FragColor=vec4(mix(vec3(v),cc,color),1.);",
    "}"
  ].join("\n");
  function sh(gl, type, src) {
    var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
    return s;
  }
  function start(canvas, getState) {
    var gl = canvas.getContext("webgl", { antialias: false, alpha: false }) || canvas.getContext("experimental-webgl");
    if (!gl) { canvas.parentNode.insertAdjacentHTML("beforeend", "<p style='color:#fff;padding:20px'>This browser can't show this animation.</p>"); return { stop: function () {} }; }
    var pr = gl.createProgram();
    gl.attachShader(pr, sh(gl, gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl, gl.FRAGMENT_SHADER, FS));
    gl.linkProgram(pr); gl.useProgram(pr);
    var buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1, 1,-1, -1,1, 1,1]), gl.STATIC_DRAW);
    var loc = gl.getAttribLocation(pr, "p"); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    var U = {}; ["res","t","tj","tw","ang","W","G","nm","F","A","jit","color","hue"].forEach(function (n) { U[n] = gl.getUniformLocation(pr, n); });
    var t = 0, tw = 0, last = 0, raf = 0, stopped = false;
    function frame(now) {
      if (stopped) return;
      raf = requestAnimationFrame(frame);
      var s = getState() || {}, dt = last ? Math.min((now - last) / 1000, 0.1) : 0; last = now;
      t += dt * (s.speed == null ? 1 : s.speed);
      tw += dt * (s.travel == null ? 1 : s.travel);
      var dpr = Math.min(root.devicePixelRatio || 1, 2);
      var w = Math.round((canvas.clientWidth || root.innerWidth) * dpr), h = Math.round((canvas.clientHeight || root.innerHeight) * dpr);
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
      gl.viewport(0, 0, w, h);
      var fr = s.freq == null ? 0.5 : s.freq, sz = s.size == null ? 0.5 : s.size;
      gl.uniform2f(U.res, w, h); gl.uniform1f(U.t, t); gl.uniform1f(U.tw, tw);
      gl.uniform1f(U.ang, (s.dir == null ? 90 : s.dir) * Math.PI / 180);
      var sf = s.soft == null ? 0.6 : s.soft;
      gl.uniform1f(U.W, 0.05 + sf * 0.95); gl.uniform1f(U.G, Math.min(1, Math.max(0, (sf - 0.55) / 0.45)));
      gl.uniform1f(U.nm, s.noise == null ? 1 : s.noise); gl.uniform1f(U.tj, Math.floor(t * 10));
      gl.uniform1f(U.F, 2 + fr * 18); gl.uniform1f(U.A, sz * 3);
      gl.uniform1f(U.jit, s.jitter == null ? 0.2 : s.jitter);
      gl.uniform1f(U.color, s.color || 0); gl.uniform1f(U.hue, (s.hue || 0) / 360);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
    raf = requestAnimationFrame(frame);
    return { stop: function () { stopped = true; cancelAnimationFrame(raf); } };
  }
  root.Waves = { start: start, defaults: { speed: 1, travel: 1, dir: 90, freq: 0.5, soft: 0.6, noise: 1, size: 0.5, jitter: 0.2, color: 0, hue: 0 } };
})(window);
