/* Digital rain: live canvas drawing. Rain.start(canvas, getState)
   state = {speed, size 0..1 (glyph size), density 0..1, trail 0..1, flicker 0..1, color 0..1, hue -180..180} */
(function (root) {
  var GLYPHS = "ｱｲｳｴｵｶｷｸｹｺｻｼｽｾｿﾀﾁﾂﾃﾄﾅﾆﾇﾈﾉﾊﾋﾌﾍﾎﾏﾐﾑﾒﾓﾔﾕﾖﾗﾘﾙﾚﾛﾜﾝ0123456789:.=*+-<>|".split("");
  function hash(x) { var s = Math.sin(x * 12.9898) * 43758.5453; return s - Math.floor(s); }
  function hsv(h) { h = ((h % 1) + 1) % 1; var k = function (n) { var v = (n + h * 6) % 6; return 1 - Math.max(0, Math.min(v, 4 - v, 1)); }; return [k(5), k(3), k(1)]; }
  function start(canvas, getState) {
    var ctx = canvas.getContext("2d"), atlas = null, gw = 0, gh = 0;
    var cols = 0, rows = 0, W = 0, H = 0, cellW = 0, cellH = 0, C = [];
    var t = 0, last = 0, raf = 0, stopped = false, seedN = 1;
    function rnd() { seedN = (seedN * 16807) % 2147483647; return seedN / 2147483647; }
    function layout(nc) {
      cols = nc; cellW = W / cols; cellH = cellW * 1.3; rows = Math.ceil(H / cellH) + 1;
      gw = Math.max(4, Math.ceil(cellW)); gh = Math.max(4, Math.ceil(cellH));
      atlas = document.createElement("canvas"); atlas.width = gw * GLYPHS.length; atlas.height = gh;
      var a = atlas.getContext("2d"); a.fillStyle = "#fff"; a.textAlign = "center"; a.textBaseline = "middle";
      a.font = Math.round(gh * 0.8) + "px 'Hiragino Kaku Gothic ProN','Hiragino Sans','Noto Sans CJK JP','Yu Gothic',monospace";
      for (var i = 0; i < GLYPHS.length; i++) a.fillText(GLYPHS[i], i * gw + gw / 2, gh / 2 + 1);
      C = [];
      for (var c = 0; c < cols; c++) C.push({ head: -rnd() * rows, v: 0.18 + rnd() * 0.25, len: 0.6 + rnd() * 0.8, wait: rnd() * 2, h: hash(c * 7.77 + 1.3) });
    }
    function frame(now) {
      if (stopped) return;
      raf = requestAnimationFrame(frame);
      var s = getState() || {}, dt = last ? Math.min((now - last) / 1000, 0.1) : 0; last = now;
      var speed = s.speed == null ? 1 : s.speed; t += dt * speed;
      var size = s.size == null ? 0.5 : s.size, dens = s.density == null ? 0.6 : s.density, trail = s.trail == null ? 0.5 : s.trail, flick = s.flicker == null ? 0.5 : s.flicker;
      var dpr = Math.min(root.devicePixelRatio || 1, 2);
      var w = Math.round((canvas.clientWidth || root.innerWidth) * dpr), h = Math.round((canvas.clientHeight || root.innerHeight) * dpr);
      var nc = Math.round(52 - size * 38);
      if (canvas.width !== w || canvas.height !== h || nc !== cols) { canvas.width = w; canvas.height = h; W = w; H = h; layout(nc); }
      ctx.globalCompositeOperation = "source-over"; ctx.globalAlpha = 1; ctx.fillStyle = "#000"; ctx.fillRect(0, 0, W, H);
      var heads = [], n = GLYPHS.length, fr = 0.5 + flick * 8, baseLen = rows * (0.15 + 0.6 * trail);
      for (var c = 0; c < cols; c++) {
        var q = C[c];
        if (q.wait > 0) { q.wait -= dt * speed; continue; }
        q.head += q.v * rows * speed * dt;
        var len = Math.max(4, baseLen * q.len);
        if (q.head - len > rows) { q.wait = rnd() * 2; q.head = -rnd() * 3; q.v = 0.18 + rnd() * 0.25; q.len = 0.6 + rnd() * 0.8; continue; }
        if (q.h > dens) continue;
        var r0 = Math.max(0, Math.floor(q.head - len)), r1 = Math.min(rows - 1, Math.ceil(q.head));
        for (var r = r0; r <= r1; r++) {
          var d = q.head - r; if (d < 0) continue;
          var a = Math.min(1, d / 0.6) * Math.pow(Math.max(0, 1 - d / len), 1.4);
          if (a <= 0.01) continue;
          var gi = Math.floor(hash(c * 131 + r * 17 + Math.floor(t * fr * (0.5 + hash(c + r * 3.1))) * 7.7) * n);
          if (d < 1.2) { heads.push(c, r, d, Math.floor(hash(c * 31 + r + Math.floor(t * 14) * 3.3) * n)); }
          ctx.globalAlpha = a; ctx.drawImage(atlas, gi * gw, 0, gw, gh, c * cellW, r * cellH, gw, gh);
        }
      }
      // tint: white glyphs become the chosen color (0 = stays white)
      var cm = s.color || 0;
      if (cm > 0) {
        var tc = hsv((s.hue || 0) / 360 + 1 / 3), mx = function (v) { return Math.round(255 * (1 - cm + cm * v)); };
        ctx.globalAlpha = 1; ctx.globalCompositeOperation = "multiply";
        ctx.fillStyle = "rgb(" + mx(tc[0]) + "," + mx(tc[1]) + "," + mx(tc[2]) + ")"; ctx.fillRect(0, 0, W, H);
        ctx.globalCompositeOperation = "source-over";
      }
      // bright white heads
      for (var i = 0; i < heads.length; i += 4) {
        ctx.globalAlpha = Math.max(0, 1 - heads[i + 2] / 1.2);
        ctx.drawImage(atlas, heads[i + 3] * gw, 0, gw, gh, heads[i] * cellW, heads[i + 1] * cellH, gw, gh);
      }
      ctx.globalAlpha = 1;
    }
    raf = requestAnimationFrame(frame);
    return { stop: function () { stopped = true; cancelAnimationFrame(raf); } };
  }
  root.Rain = { start: start, defaults: { speed: 1, size: 0.5, density: 0.6, trail: 0.5, flicker: 0.5, color: 0, hue: 0 } };
})(window);
