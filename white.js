/* Bright white light. White.start(canvas, getState)
   state = {brightness 0.1..1, warmth -1 (cool) .. 1 (warm), breathe 0..1 (slow gentle pulse)} */
(function (root) {
  function start(canvas, getState) {
    var ctx = canvas.getContext("2d"), raf = 0, stopped = false, t0 = 0, key = "";
    function frame(now) {
      if (stopped) return;
      raf = requestAnimationFrame(frame);
      var s = getState() || {};
      var b = s.brightness == null ? 1 : s.brightness, w = s.warmth || 0, br = s.breathe || 0;
      if (!t0) t0 = now;
      var pulse = br * 0.5 * (1 - Math.cos((now - t0) / 1000 * 2 * Math.PI / 7));   // one slow breath every 7 seconds
      var lvl = b * (1 - 0.6 * pulse);
      var r = 255, g = 255, bl = 255;
      if (w > 0) { g = 255 - 22 * w; bl = 255 - 95 * w; }            // warmer: less blue
      else if (w < 0) { r = 255 + 28 * w; g = 255 + 10 * w; }         // cooler: less red
      var c = "rgb(" + Math.round(r * lvl) + "," + Math.round(g * lvl) + "," + Math.round(bl * lvl) + ")";
      if (c !== key || canvas.width < 2) {
        key = c;
        if (canvas.width < 2) { canvas.width = 2; canvas.height = 2; }
        ctx.fillStyle = c; ctx.fillRect(0, 0, canvas.width, canvas.height);
      }
    }
    raf = requestAnimationFrame(frame);
    return { stop: function () { stopped = true; cancelAnimationFrame(raf); } };
  }
  root.White = { start: start, defaults: { brightness: 1, warmth: 0, breathe: 0 } };
})(window);
