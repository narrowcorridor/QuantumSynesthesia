// Live "Pixel Towers": draws the towers in the browser (no video). Needs noise4.js.
(function (root) {
  var CAM = { x: 0.189, y: 0.031, z: 127.913, tHalfW: 0.125 * 1080 / 1920 };   // same camera as the Blender scene
  var CELL = 0.5, BLOCK = 0.42, BASE_H = 0.15, STEP_H = 0.9, LEVELS = 11;
  var THRESH = 0.28, CONTRAST = 1.97, RADIUS = 1.48, FREQ = 0.16 * 0.6, GAIN = 1.1, LOOP_SECONDS = 10;

  var PALETTES = {
    original: [[48,61,179],[93,92,151],[120,113,115],[142,129,44],[132,111,38],[120,86,31],[108,52,25],[102,90,111],[110,159,191],[120,200,210],[135,240,215]],
    sunset: stops(["#2a0a4a","#7a1a6a","#d6336c","#ff7a3d","#ffd25a","#fff3c4"]),
    ocean:  stops(["#04162e","#0a4a7a","#1190b5","#3ed0d0","#b8f5ee"]),
    forest: stops(["#0b2a1a","#1f6a3a","#5fae3a","#d4e04a","#fff2a0"]),
    neon:   stops(["#2a0a6a","#7a1aff","#ff2fb0","#ffd02f","#2fffd0"]),
    ice:    stops(["#070b2a","#2a3a8a","#6f8fe0","#bcd4ff","#ffffff"])
  };
  function hex(h) { return [parseInt(h.substr(1,2),16), parseInt(h.substr(3,2),16), parseInt(h.substr(5,2),16)]; }
  function stops(list) {
    var cols = list.map(hex), out = [];
    for (var k = 0; k < LEVELS; k++) {
      var t = k / (LEVELS - 1) * (cols.length - 1), i = Math.min(Math.floor(t), cols.length - 2), f = t - i;
      out.push([0,1,2].map(function (c) { return cols[i][c] + (cols[i+1][c] - cols[i][c]) * f; }));
    }
    return out;
  }
  function hueShift(rgb, deg) {
    if (!deg) return rgb;
    var r = rgb[0]/255, g = rgb[1]/255, b = rgb[2]/255, mx = Math.max(r,g,b), mn = Math.min(r,g,b), d = mx - mn, h = 0, l = (mx+mn)/2;
    var s = d === 0 ? 0 : d / (1 - Math.abs(2*l - 1));
    if (d) { if (mx === r) h = ((g-b)/d) % 6; else if (mx === g) h = (b-r)/d + 2; else h = (r-g)/d + 4; }
    h = ((h*60 + deg) % 360 + 360) % 360;
    var c = (1 - Math.abs(2*l - 1)) * s, x = c * (1 - Math.abs((h/60) % 2 - 1)), m = l - c/2, o;
    if (h < 60) o=[c,x,0]; else if (h < 120) o=[x,c,0]; else if (h < 180) o=[0,c,x]; else if (h < 240) o=[0,x,c]; else if (h < 300) o=[x,0,c]; else o=[c,0,x];
    return [(o[0]+m)*255, (o[1]+m)*255, (o[2]+m)*255];
  }
  function css(rgb, mul) { return "rgb(" + Math.round(Math.min(255, rgb[0]*mul)) + "," + Math.round(Math.min(255, rgb[1]*mul)) + "," + Math.round(Math.min(255, rgb[2]*mul)) + ")"; }

  function start(canvas, getState) {
    var ctx = canvas.getContext("2d", { alpha: false });
    var W = 0, H = 0, kk = 0, cells = [], buckets = [], raf = 0, last = 0, ang = 0, stopped = false;
    var palKey = "", topCol = [], sideA = [], sideB = [];
    var h = [], zt = [], zb = [], dt = [], db = [];
    for (var k = 0; k < LEVELS; k++) {
      var hh = BASE_H + STEP_H * k, zc = hh * hh / 2;       // same height rule as the Blender nodes
      h[k] = hh; zt[k] = zc + hh/2; zb[k] = zc - hh/2; dt[k] = CAM.z - zt[k]; db[k] = CAM.z - zb[k];
      buckets.push(new Int32Array(1));
    }
    function resize() {
      var dpr = Math.min(root.devicePixelRatio || 1, 2), w = root.innerWidth * dpr, hgt = root.innerHeight * dpr;
      var f = Math.min(1, Math.sqrt(1.6e6 / (w * hgt)));
      W = canvas.width = Math.round(w * f); H = canvas.height = Math.round(hgt * f);
      kk = (W / 2) / CAM.tHalfW;                              // pixels per (world unit / distance)
      var ex = (H / 2) / kk * CAM.z + 2.5, ey = (W / 2) / kk * CAM.z + 2.5;
      var i0 = Math.floor((CAM.x - ex) / CELL), i1 = Math.ceil((CAM.x + ex) / CELL);
      var j0 = Math.floor((CAM.y - ey) / CELL), j1 = Math.ceil((CAM.y + ey) / CELL);
      cells = [];
      for (var i = i0; i <= i1; i++) for (var j = j0; j <= j1; j++) cells.push(i * CELL, j * CELL);
      buckets = []; for (var q = 0; q < LEVELS; q++) buckets.push(new Int32Array(cells.length / 2));
    }
    function palette(st) {
      var key = st.palette + "|" + st.hue;
      if (key === palKey) return; palKey = key;
      var base = PALETTES[st.palette] || PALETTES.original;
      for (var k = 0; k < LEVELS; k++) { var c = hueShift(base[k], st.hue || 0); topCol[k] = css(c, 1); sideA[k] = css(c, 0.5); sideB[k] = css(c, 0.7); }
    }
    function frame(now) {
      if (stopped) return;
      raf = root.requestAnimationFrame(frame);
      if (now - last < 30) return;                            // about 30 frames per second
      var dtSec = last ? Math.min((now - last) / 1000, 0.1) : 0; last = now;
      var st = getState(); palette(st);
      ang += dtSec * (st.speed || 0) * 2 * Math.PI / LOOP_SECONDS;
      var f = FREQ / (st.scale || 1), zN = RADIUS * Math.cos(ang), wN = RADIUS * Math.sin(ang);
      var counts = new Array(LEVELS).fill(0), n = cells.length / 2, ks = new Uint8Array(n);
      for (var c = 0; c < n; c++) {
        var X = cells[2*c], Y = cells[2*c+1];
        var fac = root.Noise4.fac(X * f + 13.37 * 0.6, Y * f + 7.11 * 0.6, zN, wN, GAIN);
        var v = Math.min(Math.max((fac - THRESH) * CONTRAST, 0), 0.999), lv = Math.floor(v * LEVELS);
        ks[c] = lv; buckets[lv][counts[lv]++] = c;
      }
      ctx.fillStyle = "#05050d"; ctx.fillRect(0, 0, W, H);
      var mx = W / 2, my = H / 2;
      for (var lv2 = 0; lv2 < LEVELS; lv2++) {                // low towers first, tall ones on top
        var list = buckets[lv2], cnt = counts[lv2];
        var ht = 0.5 * kk * BLOCK / dt[lv2], hb = 0.5 * kk * BLOCK / db[lv2];
        for (var t = 0; t < cnt; t++) {
          var ci = list[t], X2 = cells[2*ci], Y2 = cells[2*ci+1];
          var ptx = mx - kk * (Y2 - CAM.y) / dt[lv2], pty = my - kk * (X2 - CAM.x) / dt[lv2];
          if (ptx < -60 || ptx > W + 60 || pty < -60 || pty > H + 60) continue;
          var pbx = mx - kk * (Y2 - CAM.y) / db[lv2], pby = my - kk * (X2 - CAM.x) / db[lv2];
          var sx = ptx > mx ? -1 : 1, sy = pty > my ? -1 : 1;  // sides that face the middle of the picture are the visible ones
          ctx.fillStyle = sideA[lv2]; ctx.beginPath();
          ctx.moveTo(ptx + sx*ht, pty - ht); ctx.lineTo(ptx + sx*ht, pty + ht);
          ctx.lineTo(pbx + sx*hb, pby + hb); ctx.lineTo(pbx + sx*hb, pby - hb); ctx.fill();
          ctx.fillStyle = sideB[lv2]; ctx.beginPath();
          ctx.moveTo(ptx - ht, pty + sy*ht); ctx.lineTo(ptx + ht, pty + sy*ht);
          ctx.lineTo(pbx + hb, pby + sy*hb); ctx.lineTo(pbx - hb, pby + sy*hb); ctx.fill();
          ctx.fillStyle = topCol[lv2]; ctx.fillRect(ptx - ht, pty - ht, 2*ht, 2*ht);
        }
      }
    }
    root.addEventListener("resize", resize);
    resize(); raf = root.requestAnimationFrame(frame);
    return { stop: function () { stopped = true; root.cancelAnimationFrame(raf); root.removeEventListener("resize", resize); },
             palettes: Object.keys(PALETTES) };
  }
  root.Towers = { start: start, PALETTES: PALETTES, defaults: { scale: 1, speed: 1, palette: "original", hue: 0 } };
})(window);
