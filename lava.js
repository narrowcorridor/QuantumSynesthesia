/* Lava Lamp: live WebGL metaballs, black and white with optional color.
   Lava.start(canvas, getState); state = {count 1..12, minSize, maxSize (percent of screen height), speed, color 0..1, hue -180..180} */
(function (root) {
  var VS = "attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}";
  var FS = [
    "#ifdef GL_FRAGMENT_PRECISION_HIGH","precision highp float;","#else","precision mediump float;","#endif",
    "uniform vec2 res;uniform vec3 blobs[14];uniform float color;uniform float hue;",
    "vec3 hsv(float h){vec3 k=mod(vec3(5.,3.,1.)+h*6.,6.);return 1.-clamp(min(k,4.-k),0.,1.);}",
    "void main(){",
    " vec2 uv=gl_FragCoord.xy/res; float asp=res.x/res.y; vec2 q=vec2(uv.x*asp,uv.y);",
    " float f=0.;",
    " for(int i=0;i<14;i++){ vec2 d=q-blobs[i].xy; float r=blobs[i].z; f+=r*r/(dot(d,d)+1e-4); }",
    " float bgv=0.10*pow(1.-uv.y,1.5);",
    " float glow=0.16*smoothstep(0.15,1.0,f)*(1.-smoothstep(1.0,1.2,f));",
    " float edge=smoothstep(0.96,1.04,f);",
    " float core=clamp((f-1.)*0.6,0.,1.);",
    " float g=mix(bgv+glow, 0.72+0.28*core, edge);",
    " vec3 tint=hsv(fract(hue/6.28318));",
    " vec3 dark=tint*0.22; vec3 light=mix(tint,vec3(1.),0.55);",
    " vec3 cc=g<0.5? mix(dark*0.35,tint,g*2.) : mix(tint,light,(g-0.5)*2.);",
    " gl_FragColor=vec4(mix(vec3(g),cc,color),1.);",
    "}"
  ].join("\n");
  // per-blob spread 0..1 (0 = smallest, 1 = biggest); fixed so adding blobs never reshuffles the others
  var T = [1.0, 0.8, 0.3, 0.0, 0.15, 0.55, 0.9, 0.05, 0.4, 0.7, 0.2, 0.6];
  var MAXN = 12;
  function sh(gl, type, src) {
    var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
    return s;
  }
  function start(canvas, getState) {
    var gl = canvas.getContext("webgl", { antialias: false, alpha: false }) || canvas.getContext("experimental-webgl");
    if (!gl) { canvas.parentNode.insertAdjacentHTML("beforeend", "<p style='color:#fff;padding:20px'>This browser can't show the lava lamp.</p>"); return { stop: function () {} }; }
    var pr = gl.createProgram();
    gl.attachShader(pr, sh(gl, gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl, gl.FRAGMENT_SHADER, FS));
    gl.linkProgram(pr); gl.useProgram(pr);
    var buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1, 1,-1, -1,1, 1,1]), gl.STATIC_DRAW);
    var loc = gl.getAttribLocation(pr, "p"); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    var U = {}; ["res","blobs","color","hue"].forEach(function (n) { U[n] = gl.getUniformLocation(pr, n); });
    var st = T.map(function (t, i) { return { ph: i * 2.399, rate: 1, x: 0, y: 0, r: 0 }; });
    var out = new Float32Array(42), last = 0, raf = 0, stopped = false;
    function frame(now) {
      if (stopped) return;
      raf = requestAnimationFrame(frame);
      var s = getState() || {}, dt = last ? Math.min((now - last) / 1000, 0.1) : 0; last = now;
      var speed = s.speed == null ? 1 : s.speed;
      var n = Math.max(1, Math.min(MAXN, Math.round(s.count == null ? 6 : s.count)));
      var mn = (s.minSize == null ? 2.6 : s.minSize) / 100, mx = Math.max(mn, (s.maxSize == null ? 9.5 : s.maxSize) / 100);
      var dpr = Math.min(root.devicePixelRatio || 1, 2);
      var w = Math.round((canvas.clientWidth || root.innerWidth) * dpr), h = Math.round((canvas.clientHeight || root.innerHeight) * dpr);
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
      gl.viewport(0, 0, w, h);
      var asp = w / h, i, j;
      for (i = 0; i < n; i++) {
        var o = st[i];
        o.ph += dt * speed * (0.16 + 0.20 * (1 - T[i])) * o.rate;
        o.r = mn + (mx - mn) * T[i];
        o.y = 0.5 + 0.40 * Math.sin(o.ph);
        o.x = asp * (0.5 + 0.20 * Math.sin(o.ph * 0.7 + i * 1.9) + 0.06 * Math.sin(o.ph * 0.37 + i));
      }
      // blobs that are close together move slowly (smoothly eased)
      for (i = 0; i < n; i++) {
        var c = 0;
        for (j = 0; j < n; j++) {
          if (j === i) continue;
          var dx = st[i].x - st[j].x, dy = st[i].y - st[j].y, d = Math.sqrt(dx * dx + dy * dy), t = st[i].r + st[j].r;
          var u = Math.min(Math.max((d - t * 0.9) / (t * 0.9), 0), 1);
          c = Math.max(c, 1 - u * u * (3 - 2 * u));
        }
        st[i].rate += ((1 - 0.8 * c) - st[i].rate) * (1 - Math.exp(-dt * 2));
      }
      for (i = 0; i < MAXN; i++) {
        out[i*3] = st[i].x; out[i*3+1] = st[i].y; out[i*3+2] = i < n ? st[i].r : 0;
      }
      var pr2 = mx * 1.25;
      out[36] = asp * 0.5; out[37] = -0.10; out[38] = pr2;
      out[39] = asp * 0.5; out[40] = 1.10; out[41] = pr2;
      gl.uniform2f(U.res, w, h); gl.uniform3fv(U.blobs, out);
      gl.uniform1f(U.color, s.color || 0); gl.uniform1f(U.hue, ((s.hue || 0) + 360) % 360 * Math.PI / 180);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
    raf = requestAnimationFrame(frame);
    return { stop: function () { stopped = true; cancelAnimationFrame(raf); } };
  }
  root.Lava = { start: start, defaults: { count: 6, minSize: 2.6, maxSize: 9.5, speed: 1, color: 0, hue: 0 } };
})(window);
